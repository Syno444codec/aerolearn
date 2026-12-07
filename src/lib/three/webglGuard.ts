import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface WebGLDeviceProfile {
  isSoftwareGl: boolean;
  isMobileTouch: boolean;
  recommendedPixelRatio: number;
  enableAntialias: boolean;
  enableShadows: boolean;
  rendererName: string;
}

export interface ProtectedRendererResult {
  renderer: THREE.WebGLRenderer;
  profile: WebGLDeviceProfile;
  disposeRenderer: () => void;
}

export interface ContextLossCallbacks {
  onContextLost: () => void;
  onContextRestored?: () => void;
}

/**
 * Probes WebGL renderer string (SwiftShader / llvmpipe / softpipe / WARP)
 * and immediately releases the temporary probe context.
 */
export function detectSoftwareWebGL(): { isSoftwareGl: boolean; rendererName: string } {
  if (typeof document === 'undefined') {
    return { isSoftwareGl: false, rendererName: 'ssr' };
  }

  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) {
      return { isSoftwareGl: true, rendererName: 'unavailable' };
    }

    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || 'unknown');
    gl.getExtension('WEBGL_lose_context')?.loseContext();

    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { isSoftwareGl, rendererName: gpu };
  } catch {
    return { isSoftwareGl: true, rendererName: 'probe-error' };
  }
}

export function getWebGLDeviceProfile(): WebGLDeviceProfile {
  const { isSoftwareGl, rendererName } = detectSoftwareWebGL();
  const hasWindow = typeof window !== 'undefined';
  const isMobileTouch =
    hasWindow &&
    ((typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches) ||
      window.innerWidth < 768);

  const rawDpr = hasWindow ? window.devicePixelRatio || 1 : 1;
  const maxDpr = isMobileTouch ? 1.75 : 2;
  const recommendedPixelRatio = isSoftwareGl ? 1 : Math.min(rawDpr, maxDpr);

  return {
    isSoftwareGl,
    isMobileTouch,
    recommendedPixelRatio,
    enableAntialias: !isSoftwareGl,
    enableShadows: !isSoftwareGl,
    rendererName,
  };
}

export function createProtectedWebGLRenderer(options: {
  width: number;
  height: number;
  toneMappingExposure?: number;
  alpha?: boolean;
}): ProtectedRendererResult {
  const profile = getWebGLDeviceProfile();
  const renderer = new THREE.WebGLRenderer({
    antialias: profile.enableAntialias,
    alpha: options.alpha ?? false,
    powerPreference: 'high-performance',
  });

  renderer.setSize(Math.max(1, options.width), Math.max(1, options.height));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options.toneMappingExposure ?? 1.08;
  renderer.setPixelRatio(profile.recommendedPixelRatio);
  renderer.shadowMap.enabled = profile.enableShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const disposeRenderer = () => {
    try {
      renderer.dispose();
    } catch {
      // Ignore WebGL cleanup errors on already-lost contexts
    }
  };

  return { renderer, profile, disposeRenderer };
}

export function attachContextLossHandlers(
  canvas: HTMLCanvasElement,
  callbacks: ContextLossCallbacks
): () => void {
  const handleLost = (ev: Event) => {
    ev.preventDefault();
    callbacks.onContextLost();
  };

  const handleRestored = () => {
    callbacks.onContextRestored?.();
  };

  canvas.addEventListener('webglcontextlost', handleLost);
  canvas.addEventListener('webglcontextrestored', handleRestored);

  return () => {
    canvas.removeEventListener('webglcontextlost', handleLost);
    canvas.removeEventListener('webglcontextrestored', handleRestored);
  };
}

export function createStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): () => void {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmremGenerator.dispose();

  return () => {
    if (scene.environment === envTarget.texture) {
      scene.environment = null;
    }
    envTarget.dispose();
  };
}

/**
 * Software-WebGL-safe frame pacing helper matching EngineLabView / RepairBayView.
 * Uses WebGL2 fenceSync + 80ms cooldown on software renderers to avoid starving UI input.
 */
export function scheduleAfterSoftwareDraw(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  registerHandle: (id: number) => void
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext | null;
  if (!gl || typeof gl.fenceSync !== 'function') {
    registerHandle(window.setTimeout(cb, 80));
    return;
  }

  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  if (!sync) {
    registerHandle(window.setTimeout(cb, 80));
    return;
  }

  const poll = () => {
    const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
    if (state === gl.UNSIGNALED) {
      registerHandle(window.setTimeout(poll, 5));
    } else {
      gl.deleteSync(sync);
      registerHandle(window.setTimeout(cb, 80));
    }
  };
  registerHandle(window.setTimeout(poll, 5));
}
