import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { AircraftCatalogEntry, AircraftLivery } from '../../types/aircraft';
import { isAircraftModelVerifiedReady } from '../../data/aircraftCatalogue';
import { getDefaultLiveryForAircraft } from '../../data/aircraftLiveries';
import {
  AircraftAssetLoader,
  DEFAULT_DRACO_DECODER_PATH,
  disposeThreeObject,
  isAbortError,
  LoadedAircraftModel,
  ModelLoadProgress,
} from './assetLoader';
import { applyLiveryToAircraftModel } from './liveryEngine';
import {
  attachContextLossHandlers,
  createProtectedWebGLRenderer,
  createStudioEnvironment,
  scheduleAfterSoftwareDraw,
} from './webglGuard';

export type AircraftCameraPresetId = 'front' | 'side' | 'rear' | 'top' | 'isometric';

export interface AircraftCameraPreset {
  id: AircraftCameraPresetId;
  label: string;
  /** Unit direction vector from target toward camera; scaled dynamically to fit loaded airframe */
  direction: [number, number, number];
  distanceMultiplier: number;
}

export const AIRCRAFT_CAMERA_PRESETS: readonly AircraftCameraPreset[] = [
  {
    id: 'front',
    label: 'Front View',
    direction: [0, 0.2, 1],
    distanceMultiplier: 1.05,
  },
  {
    id: 'side',
    label: 'Side View',
    direction: [-1, 0.16, 0.04],
    distanceMultiplier: 1.08,
  },
  {
    id: 'rear',
    label: 'Rear View',
    direction: [0.06, 0.24, -1],
    distanceMultiplier: 1.08,
  },
  {
    id: 'top',
    label: 'Top View',
    direction: [0.0, 1.0, 0.2],
    distanceMultiplier: 1.22,
  },
  {
    id: 'isometric',
    label: 'Isometric View',
    direction: [0.76, 0.42, 0.78],
    distanceMultiplier: 1.02,
  },
];

export type HangarViewportStatus =
  | 'idle'
  | 'placeholder'
  | 'loading'
  | 'ready'
  | 'error'
  | 'webgl-unavailable'
  | 'context-lost';

export interface HangarViewportCallbacks {
  onStatusChange?: (status: HangarViewportStatus, detail?: string) => void;
  onProgress?: (progress: ModelLoadProgress) => void;
  onModelLoaded?: (stats: LoadedAircraftModel['stats']) => void;
  onUserOrbit?: () => void;
  onUserZoom?: () => void;
}

export interface AircraftHangarViewportController {
  loadAircraft: (aircraft: AircraftCatalogEntry, initialLivery?: AircraftLivery) => Promise<void>;
  setLivery: (livery: AircraftLivery) => void;
  cancelLoading: () => void;
  setCameraPreset: (presetId: AircraftCameraPresetId) => void;
  zoomBy: (factor: number) => void;
  rotateBy: (deltaAzimuthRad: number) => void;
  setAutoRotate: (enabled: boolean) => void;
  resetView: () => void;
  dispose: () => void;
}

function isWebGLSupported(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function createHangarApronTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#0c1829';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, 496, 496);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildHangarEnvironmentGroup(enableShadows: boolean): THREE.Group {
  const hangar = new THREE.Group();
  hangar.name = 'cinematic-hangar-bay';

  const apronTexture = createHangarApronTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    map: apronTexture,
    roughness: 0.72,
    metalness: 0.18,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(28, 64), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = enableShadows;
  hangar.add(floor);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(6.1, 6.25, 72),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.012;
  hangar.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.28, 64),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.014;
  hangar.add(innerRing);

  // Procedural structural hangar portal arches (framing only; zero aircraft geometry)
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x162840,
    roughness: 0.52,
    metalness: 0.75,
  });
  const lightStripMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  for (const zPos of [-15, -6, 6, 15]) {
    for (const xSide of [-1, 1]) {
      const column = new THREE.Mesh(new THREE.BoxGeometry(0.45, 11, 0.55), steelMat);
      column.position.set(xSide * 17.5, 5.5, zPos);
      hangar.add(column);
    }
    const truss = new THREE.Mesh(new THREE.BoxGeometry(35.4, 0.45, 0.55), steelMat);
    truss.position.set(0, 11.2, zPos);
    hangar.add(truss);

    const overheadBar = new THREE.Mesh(new THREE.BoxGeometry(10, 0.12, 0.2), lightStripMat);
    overheadBar.position.set(0, 10.85, zPos);
    hangar.add(overheadBar);
  }

  return hangar;
}

export function createAircraftHangarViewport(
  container: HTMLElement,
  callbacks: HangarViewportCallbacks = {}
): AircraftHangarViewportController {
  if (!isWebGLSupported()) {
    callbacks.onStatusChange?.(
      'webgl-unavailable',
      'WebGL is unavailable on this browser/device. Neutral technical specifications and verified exterior photography remain accessible.'
    );
    return {
      loadAircraft: async (aircraft) => {
        if (!isAircraftModelVerifiedReady(aircraft)) {
          callbacks.onStatusChange?.('placeholder', aircraft.assetProvenance.verificationNotes);
        } else {
          callbacks.onStatusChange?.(
            'webgl-unavailable',
            'WebGL is unavailable on this browser/device.'
          );
        }
      },
      setLivery: () => {},
      cancelLoading: () => {},
      setCameraPreset: () => {},
      zoomBy: () => {},
      rotateBy: () => {},
      setAutoRotate: () => {},
      resetView: () => {},
      dispose: () => {},
    };
  }

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 480;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x071324);
  scene.fog = new THREE.FogExp2(0x071324, 0.016);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.15, 180);
  camera.up.set(0, 1, 0);

  const { renderer, profile, disposeRenderer } = createProtectedWebGLRenderer({
    width,
    height,
    toneMappingExposure: 1.12,
  });

  // Ensure touch gestures exclusively control 3D orbit/pinch without scrolling page
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const disposeStudioEnv = createStudioEnvironment(renderer, scene);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x091322, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff6ea, 2.3);
  keyLight.position.set(10, 14, 10);
  keyLight.castShadow = profile.enableShadows;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -10;
  keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 10;
  keyLight.shadow.camera.bottom = -10;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.95);
  rimLight.position.set(-10, 6, -9);
  scene.add(rimLight);

  const hangarGroup = buildHangarEnvironmentGroup(profile.enableShadows);
  scene.add(hangarGroup);

  // OrbitControls tuned for smooth, predictable 360° inspection with zero accidental roll
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !profile.isSoftwareGl;
  controls.dampingFactor = 0.08;
  controls.rotateSpeed = 0.68;
  controls.zoomSpeed = 0.78;
  controls.enablePan = false;
  controls.minDistance = 4.2;
  controls.maxDistance = 28;
  controls.minPolarAngle = 0.14;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.9;
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_ROTATE,
  };

  let focusCenter = new THREE.Vector3(0, 1.35, 0);
  let baseFitDistance = 13.5;

  const computePresetVectors = (presetId: AircraftCameraPresetId) => {
    const preset =
      AIRCRAFT_CAMERA_PRESETS.find((p) => p.id === presetId) ?? AIRCRAFT_CAMERA_PRESETS[4];
    const dir = new THREE.Vector3(...preset.direction).normalize();
    const dist = THREE.MathUtils.clamp(
      baseFitDistance * preset.distanceMultiplier,
      controls.minDistance,
      controls.maxDistance
    );
    const pos = focusCenter.clone().addScaledVector(dir, dist);
    return { pos, target: focusCenter.clone() };
  };

  const initialIso = computePresetVectors('isometric');
  camera.position.copy(initialIso.pos);
  controls.target.copy(initialIso.target);
  controls.update();

  const loader = new AircraftAssetLoader(DEFAULT_DRACO_DECODER_PATH);
  let activeModel: LoadedAircraftModel | null = null;
  let activeAircraftEntry: AircraftCatalogEntry | null = null;
  let activeLivery: AircraftLivery | null = null;
  let disposed = false;
  let frameHandle = 0;
  let isSoftwareLoopTimeout = false;
  let needsRender = true;
  let lastTimestamp = typeof performance !== 'undefined' ? performance.now() : Date.now();

  // Smooth damped camera transition targets (cancelled immediately if user drags/zooms)
  let tweenTargetPos: THREE.Vector3 | null = null;
  let tweenLookAt: THREE.Vector3 | null = null;

  let isUserInteracting = false;
  let lastWheelAt = 0;
  let lastOrbitAudioAt = 0;
  let lastZoomAudioAt = 0;
  const _audioOffset = new THREE.Vector3();
  const _audioSpherical = new THREE.Spherical();
  let prevAudioDist = camera.position.distanceTo(controls.target);
  _audioSpherical.setFromVector3(_audioOffset.copy(camera.position).sub(controls.target));
  let prevAudioTheta = _audioSpherical.theta;
  let prevAudioPhi = _audioSpherical.phi;

  const syncAudioSnapshot = () => {
    _audioOffset.copy(camera.position).sub(controls.target);
    _audioSpherical.setFromVector3(_audioOffset);
    prevAudioDist = _audioSpherical.radius;
    prevAudioTheta = _audioSpherical.theta;
    prevAudioPhi = _audioSpherical.phi;
  };

  const requestRender = () => {
    needsRender = true;
  };

  const onControlsStart = () => {
    // Never fight manual user drag/pinch/wheel gestures
    isUserInteracting = true;
    tweenTargetPos = null;
    tweenLookAt = null;
    syncAudioSnapshot();
    requestRender();
  };

  const onControlsEnd = () => {
    isUserInteracting = false;
    syncAudioSnapshot();
  };

  const onDomWheel = () => {
    lastWheelAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  };

  const onControlsChange = () => {
    requestRender();
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const userDriven = isUserInteracting || now - lastWheelAt < 280;
    if (!userDriven || tweenTargetPos || !activeModel) {
      syncAudioSnapshot();
      return;
    }

    _audioOffset.copy(camera.position).sub(controls.target);
    _audioSpherical.setFromVector3(_audioOffset);
    const distDelta = Math.abs(_audioSpherical.radius - prevAudioDist);
    let thetaDelta = Math.abs(_audioSpherical.theta - prevAudioTheta);
    if (thetaDelta > Math.PI) thetaDelta = Math.PI * 2 - thetaDelta;
    const phiDelta = Math.abs(_audioSpherical.phi - prevAudioPhi);
    const angleDelta = Math.max(thetaDelta, phiDelta);

    if (distDelta > 0.28 && now - lastZoomAudioAt >= 200) {
      lastZoomAudioAt = now;
      prevAudioDist = _audioSpherical.radius;
      callbacks.onUserZoom?.();
    }
    if (angleDelta > 0.14 && now - lastOrbitAudioAt >= 180) {
      lastOrbitAudioAt = now;
      prevAudioTheta = _audioSpherical.theta;
      prevAudioPhi = _audioSpherical.phi;
      callbacks.onUserOrbit?.();
    }
  };

  controls.addEventListener('start', onControlsStart);
  controls.addEventListener('end', onControlsEnd);
  controls.addEventListener('change', onControlsChange);
  renderer.domElement.addEventListener('wheel', onDomWheel, { passive: true });

  const detachContextLoss = attachContextLossHandlers(renderer.domElement, {
    onContextLost: () => {
      callbacks.onStatusChange?.(
        'context-lost',
        '3D graphics context was interrupted by the device. Reload or switch view to restore.'
      );
    },
    onContextRestored: () => {
      requestRender();
      callbacks.onStatusChange?.(activeModel ? 'ready' : 'idle');
    },
  });

  const handleResize = () => {
    if (disposed) return;
    const nextW = container.clientWidth || 800;
    const nextH = container.clientHeight || 480;
    camera.aspect = nextW / nextH;
    camera.updateProjectionMatrix();
    renderer.setSize(nextW, nextH);
    requestRender();
  };

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
  }
  window.addEventListener('resize', handleResize);

  const tick = (now = typeof performance !== 'undefined' ? performance.now() : Date.now()) => {
    if (disposed) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;

    if (tweenTargetPos && tweenLookAt) {
      const lambda = profile.isSoftwareGl ? 18 : 7.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, tweenTargetPos.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, tweenTargetPos.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, tweenTargetPos.z, lambda, dt);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, tweenLookAt.x, lambda, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, tweenLookAt.y, lambda, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, tweenLookAt.z, lambda, dt);

      if (
        camera.position.distanceTo(tweenTargetPos) < 0.03 &&
        controls.target.distanceTo(tweenLookAt) < 0.03
      ) {
        camera.position.copy(tweenTargetPos);
        controls.target.copy(tweenLookAt);
        tweenTargetPos = null;
        tweenLookAt = null;
      }
      needsRender = true;
    }

    const controlsMoved = controls.update();
    if (controlsMoved || controls.autoRotate) {
      needsRender = true;
    }

    if (needsRender) {
      camera.up.set(0, 1, 0);
      renderer.render(scene, camera);
      needsRender = false;
    }

    if (profile.isSoftwareGl) {
      isSoftwareLoopTimeout = true;
      scheduleAfterSoftwareDraw(renderer, () => tick(), (id) => {
        frameHandle = id;
      });
    } else {
      isSoftwareLoopTimeout = false;
      frameHandle = requestAnimationFrame(tick);
    }
  };

  tick();

  const clearCurrentModel = () => {
    if (activeModel) {
      scene.remove(activeModel.root);
      activeModel.dispose();
      activeModel = null;
      requestRender();
    }
  };

  const applyCameraPreset = (presetId: AircraftCameraPresetId, immediate = false) => {
    const { pos, target } = computePresetVectors(presetId);
    if (immediate) {
      tweenTargetPos = null;
      tweenLookAt = null;
      camera.position.copy(pos);
      controls.target.copy(target);
      camera.up.set(0, 1, 0);
      controls.update();
    } else {
      tweenTargetPos = pos;
      tweenLookAt = target;
    }
    requestRender();
  };

  return {
    loadAircraft: async (aircraft: AircraftCatalogEntry, initialLivery?: AircraftLivery) => {
      if (disposed) return;

      loader.cancelActiveLoad();
      clearCurrentModel();
      activeAircraftEntry = aircraft;
      activeLivery = initialLivery ?? getDefaultLiveryForAircraft(aircraft);

      if (!isAircraftModelVerifiedReady(aircraft)) {
        callbacks.onStatusChange?.('placeholder', aircraft.assetProvenance.verificationNotes);
        return;
      }

      callbacks.onStatusChange?.('loading');
      try {
        const result = await loader.loadAircraftEntry(aircraft, {
          targetSize: 10.5,
          groundY: 0.02,
          castShadow: profile.enableShadows,
          receiveShadow: profile.enableShadows,
          onProgress: (prog) => {
            if (!disposed) callbacks.onProgress?.(prog);
          },
        });

        if (disposed) {
          if (result.status === 'ready') result.model.dispose();
          return;
        }

        if (result.status === 'placeholder') {
          callbacks.onStatusChange?.('placeholder', result.reason);
          return;
        }

        activeModel = result.model;
        // Apply colourful default or requested livery immediately before first frame (never plain white)
        const liveryToApply = activeLivery ?? getDefaultLiveryForAircraft(aircraft);
        applyLiveryToAircraftModel(activeModel.root, aircraft, liveryToApply);

        // Aircraft stays completely stationary on the hangar bay floor; only camera moves
        scene.add(activeModel.root);

        // Compute true geometric center and bounding-sphere fit distance for this aircraft
        const [cx, cy, cz] = activeModel.stats.normalizedCenter;
        focusCenter = new THREE.Vector3(cx, cy, cz);
        const radius = Math.max(3.2, activeModel.stats.boundingRadius);
        const fovRad = THREE.MathUtils.degToRad(camera.fov);
        baseFitDistance = Math.max(9.5, (radius / Math.sin(fovRad / 2)) * 0.92);
        controls.minDistance = Math.max(3.4, radius * 0.72);
        controls.maxDistance = Math.max(24, radius * 4.4);

        applyCameraPreset('isometric', true);
        callbacks.onModelLoaded?.(activeModel.stats);
        callbacks.onStatusChange?.('ready');
      } catch (err) {
        if (disposed || isAbortError(err)) return;
        const msg =
          err instanceof Error ? err.message : 'Unable to load verified aircraft 3D model.';
        callbacks.onStatusChange?.('error', msg);
      }
    },

    setLivery: (livery: AircraftLivery) => {
      activeLivery = livery;
      if (disposed || !activeModel || !activeAircraftEntry) return;
      applyLiveryToAircraftModel(activeModel.root, activeAircraftEntry, livery);
      requestRender();
    },

    cancelLoading: () => {
      loader.cancelActiveLoad();
    },

    setCameraPreset: (presetId: AircraftCameraPresetId) => {
      applyCameraPreset(presetId, false);
    },

    zoomBy: (factor: number) => {
      tweenTargetPos = null;
      tweenLookAt = null;
      const offset = camera.position.clone().sub(controls.target);
      const nextDist = THREE.MathUtils.clamp(
        offset.length() * factor,
        controls.minDistance,
        controls.maxDistance
      );
      offset.setLength(nextDist);
      camera.position.copy(controls.target).add(offset);
      camera.up.set(0, 1, 0);
      controls.update();
      requestRender();
    },

    rotateBy: (deltaAzimuthRad: number) => {
      tweenTargetPos = null;
      tweenLookAt = null;
      const offset = camera.position.clone().sub(controls.target);
      const spherical = new THREE.Spherical().setFromVector3(offset);
      spherical.theta += deltaAzimuthRad;
      spherical.phi = THREE.MathUtils.clamp(
        spherical.phi,
        controls.minPolarAngle,
        controls.maxPolarAngle
      );
      spherical.radius = THREE.MathUtils.clamp(
        spherical.radius,
        controls.minDistance,
        controls.maxDistance
      );
      offset.setFromSpherical(spherical);
      camera.position.copy(controls.target).add(offset);
      camera.up.set(0, 1, 0);
      controls.update();
      requestRender();
    },

    setAutoRotate: (enabled: boolean) => {
      controls.autoRotate = enabled && !profile.isSoftwareGl;
      requestRender();
    },

    resetView: () => {
      applyCameraPreset('isometric', false);
    },

    dispose: () => {
      if (disposed) return;
      disposed = true;

      if (isSoftwareLoopTimeout) clearTimeout(frameHandle);
      else cancelAnimationFrame(frameHandle);

      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('end', onControlsEnd);
      controls.removeEventListener('change', onControlsChange);
      renderer.domElement.removeEventListener('wheel', onDomWheel);
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      detachContextLoss();

      loader.dispose();
      clearCurrentModel();
      controls.dispose();
      disposeThreeObject(hangarGroup);
      disposeStudioEnv();
      disposeRenderer();
      container.innerHTML = '';
    },
  };
}
