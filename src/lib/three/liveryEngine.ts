import * as THREE from 'three';
import {
  AircraftCatalogEntry,
  AircraftCategory,
  AircraftLivery,
  LiveryFinish,
  LiveryPatternId,
} from '../../types/aircraft';

export interface LiveryApplyResult {
  appliedLiveryId: string;
  updatedMaterials: number;
  computedMeshes: number;
}

interface LiveryUniformSet {
  uLiveryEnabled: { value: number };
  uHasBaseMap: { value: number };
  uPatternMode: { value: number };
  uCategoryMode: { value: number };
  uPrimaryColor: { value: THREE.Color };
  uSecondaryColor: { value: THREE.Color };
  uAccentColor: { value: THREE.Color };
  uBellyColor: { value: THREE.Color };
  uTailColor: { value: THREE.Color };
  uTrimColor: { value: THREE.Color };
  uCanopyColor: { value: THREE.Color };
}

interface StoredMaterialLiveryState {
  uniforms: LiveryUniformSet;
  originalColor: THREE.Color;
  originalRoughness: number;
  originalMetalness: number;
  hadBaseMap: boolean;
  compiledAttached: boolean;
}

const FINISH_PARAMS: Record<LiveryFinish, { roughness: number; metalness: number }> = {
  gloss: { roughness: 0.26, metalness: 0.2 },
  metallic: { roughness: 0.24, metalness: 0.56 },
  satin: { roughness: 0.42, metalness: 0.24 },
  matte: { roughness: 0.6, metalness: 0.14 },
};

const PATTERN_INDEX: Record<LiveryPatternId, number> = {
  'wau-ribbon': 0,
  'dual-cheatline': 1,
  'chevron-sweep': 2,
  'aerolearn-telemetry': 3,
  'special-heritage': 4,
};

function getCategoryMode(aircraft: AircraftCatalogEntry): number {
  const cat: AircraftCategory = aircraft.category;
  if (cat === 'Commercial Aircraft') return 0;
  if (cat === 'Military Aircraft') {
    return aircraft.id === 'lockheed-c130' ? 2 : 1;
  }
  if (cat === 'General Aviation') return 3;
  return 4; // Helicopters
}

/**
 * Precomputes unified model-space normalized vertex coordinates `aAeroNorm` in [-1..1, 0..1, -1..1]
 * across the entire aircraft assembly so liveries align cleanly along fuselage, wings, tail,
 * cockpit canopy, and helicopter rotors regardless of internal glTF child rotations.
 */
function ensureNormalizedAeroAttributes(root: THREE.Group): number {
  root.updateMatrixWorld(true);
  const rootInvMatrix = root.matrixWorld.clone().invert();
  const vertexToRootMatrix = new THREE.Matrix4();
  const v = new THREE.Vector3();

  const bounds = new THREE.Box3();
  const meshes: THREE.Mesh[] = [];
  let needsAnyCompute = false;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return;
    meshes.push(mesh);
    if (!mesh.geometry.getAttribute('aAeroNorm')) {
      needsAnyCompute = true;
    }
  });

  if (meshes.length === 0 || !needsAnyCompute) {
    return meshes.length;
  }

  for (const mesh of meshes) {
    const pos = mesh.geometry.attributes.position;
    vertexToRootMatrix.multiplyMatrices(rootInvMatrix, mesh.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(vertexToRootMatrix);
      bounds.expandByPoint(v);
    }
  }

  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const halfX = Math.max(0.001, size.x * 0.5);
  const fullY = Math.max(0.001, size.y);
  const halfZ = Math.max(0.001, size.z * 0.5);

  for (const mesh of meshes) {
    if (mesh.geometry.getAttribute('aAeroNorm')) continue;
    const pos = mesh.geometry.attributes.position;
    const normArray = new Float32Array(pos.count * 3);
    vertexToRootMatrix.multiplyMatrices(rootInvMatrix, mesh.matrixWorld);

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(vertexToRootMatrix);
      normArray[i * 3] = THREE.MathUtils.clamp((v.x - center.x) / halfX, -1, 1);
      normArray[i * 3 + 1] = THREE.MathUtils.clamp((v.y - bounds.min.y) / fullY, 0, 1);
      normArray[i * 3 + 2] = THREE.MathUtils.clamp((v.z - center.z) / halfZ, -1, 1);
    }

    mesh.geometry.setAttribute('aAeroNorm', new THREE.BufferAttribute(normArray, 3));
  }

  return meshes.length;
}

const VERTEX_PARS_INJECT = `
#include <common>
attribute vec3 aAeroNorm;
varying vec3 vAeroNorm;
`;

const VERTEX_BEGIN_INJECT = `
#include <begin_vertex>
vAeroNorm = aAeroNorm;
`;

const FRAGMENT_PARS_INJECT = `
#include <common>
varying vec3 vAeroNorm;
uniform float uLiveryEnabled;
uniform float uHasBaseMap;
uniform float uPatternMode;
uniform float uCategoryMode;
uniform vec3 uPrimaryColor;
uniform vec3 uSecondaryColor;
uniform vec3 uAccentColor;
uniform vec3 uBellyColor;
uniform vec3 uTailColor;
uniform vec3 uTrimColor;
uniform vec3 uCanopyColor;
`;

const FRAGMENT_COLOR_INJECT = `
#include <color_fragment>
if (uLiveryEnabled > 0.5) {
  float nx = vAeroNorm.x;
  float ax = abs(nx);
  float ny = vAeroNorm.y;
  float nz = vAeroNorm.z; // +1 = Nose forward, -1 = Tail aft

  vec3 paint = uPrimaryColor;
  float isGlassOrCanopy = 0.0;
  float isHighShineTrim = 0.0;

  if (uCategoryMode > 3.5) {
    // HELICOPTERS (Rotorcraft): fuselage cabin + lower skid frame + tail boom + top rotor disc
    float isSkidZone = smoothstep(0.20, 0.10, ny) * smoothstep(0.18, 0.42, ax + step(0.15, ny) * 0.0);
    float isRotorDisc = smoothstep(0.76, 0.85, ny);
    float isTailBoom = smoothstep(-0.08, -0.32, nz) * smoothstep(0.74, 0.45, ny);
    float isUpperFin = smoothstep(-0.55, -0.78, nz) * smoothstep(0.38, 0.56, ny);
    float bellyMask = smoothstep(0.34, 0.22, ny);

    paint = mix(uPrimaryColor, uBellyColor, bellyMask);
    paint = mix(paint, uSecondaryColor, isTailBoom * 0.85);
    paint = mix(paint, uTailColor, isUpperFin);

    // Swept cabin stripe / Wau curve along fuselage doors
    float stripeCurve = 0.44 + 0.08 * sin((nz - 0.1) * 4.2);
    if (uPatternMode > 0.5 && uPatternMode < 1.5) {
      stripeCurve = 0.42 + 0.04 * nz;
    }
    float bodyMask = (1.0 - isRotorDisc) * (1.0 - smoothstep(-0.25, -0.45, nz));
    float ribbonBand = (1.0 - smoothstep(0.035, 0.065, abs(ny - stripeCurve))) * bodyMask;
    float trimPin = (1.0 - smoothstep(0.014, 0.028, abs(ny - (stripeCurve + 0.055)))) * bodyMask;
    paint = mix(paint, uAccentColor, ribbonBand);
    paint = mix(paint, uTrimColor, trimPin);

    // Helicopter cockpit windshield glass
    float windshield = smoothstep(0.34, 0.52, nz) * smoothstep(0.30, 0.42, ny) * smoothstep(0.70, 0.56, ny) * smoothstep(0.30, 0.14, ax);
    isGlassOrCanopy = windshield * (1.0 - uHasBaseMap);
    paint = mix(paint, uCanopyColor, isGlassOrCanopy);

    // Rotor blades dark aerospace graphite with vibrant tip safety bands
    vec3 rotorBladeCol = mix(vec3(0.07, 0.09, 0.12), uAccentColor, smoothstep(0.72, 0.88, max(ax, abs(nz))));
    rotorBladeCol = mix(rotorBladeCol, uTrimColor, smoothstep(0.90, 0.96, max(ax, abs(nz))));
    paint = mix(paint, rotorBladeCol, isRotorDisc);

    // Lower skids dark titanium metallic
    paint = mix(paint, vec3(0.11, 0.13, 0.16), smoothstep(0.16, 0.06, ny) * 0.9);
    isHighShineTrim = max(ribbonBand, trimPin);
  } else if (uCategoryMode > 0.5 && uCategoryMode < 1.5) {
    // SUPERSONIC FIGHTERS (F-16, F/A-18): tactical spine, wing surfaces, tip rails, twin/single fins, bubble canopy
    float spineBand = smoothstep(0.24, 0.08, ax) * smoothstep(0.45, 0.62, ny);
    float wingMask = smoothstep(0.20, 0.34, ax) * smoothstep(0.68, 0.45, ny);
    float tipRail = smoothstep(0.84, 0.93, ax);
    float tailMask = smoothstep(-0.32, -0.54, nz) * smoothstep(0.55, 0.72, ny) * smoothstep(0.34, 0.14, ax);
    float bellyMask = smoothstep(0.44, 0.30, ny) * smoothstep(0.45, 0.18, ax);

    paint = mix(uPrimaryColor, uBellyColor, bellyMask);
    paint = mix(paint, uSecondaryColor, wingMask);

    if (uPatternMode > 1.5 && uPatternMode < 2.5) {
      // Chevron tactical sweep across wings and LEX
      float chev = step(0.5, fract((nz * 2.8 + ax * 2.2) * 1.4));
      paint = mix(paint, uAccentColor, chev * 0.42 * max(wingMask, spineBand));
    } else if (uPatternMode > 2.5) {
      // Spine & AeroLearn / Heritage tiger dorsal flash
      paint = mix(paint, uAccentColor, spineBand * 0.85 * smoothstep(-0.4, 0.35, nz));
    }

    // LEX / leading-edge accent pinstripe
    float lexTrim = (1.0 - smoothstep(0.02, 0.05, abs(ax - (0.34 + 0.12 * nz)))) * smoothstep(-0.2, 0.4, nz);
    paint = mix(paint, uTrimColor, lexTrim * 0.85);
    paint = mix(paint, uAccentColor, tipRail);

    // Tail vertical stabilizer(s) + rudder flash
    float tailFlash = (1.0 - smoothstep(0.04, 0.09, abs((nz + 0.62) - (ny - 0.75) * 0.45))) * tailMask;
    paint = mix(paint, uTailColor, tailMask);
    paint = mix(paint, uTrimColor, tailFlash);

    // Radome nose cone + exhaust petals
    float radome = smoothstep(0.76, 0.88, nz) * smoothstep(0.22, 0.08, ax);
    paint = mix(paint, vec3(0.09, 0.11, 0.15), radome * 0.82);
    float afterburner = smoothstep(-0.84, -0.94, nz) * smoothstep(0.24, 0.12, ax) * smoothstep(0.65, 0.45, ny);
    paint = mix(paint, vec3(0.14, 0.16, 0.19), afterburner);

    // Bubble canopy glass (forward dorsal dome)
    float canopy = smoothstep(0.18, 0.32, nz) * smoothstep(0.70, 0.56, nz) * smoothstep(0.62, 0.74, ny) * smoothstep(0.18, 0.07, ax);
    isGlassOrCanopy = canopy;
    paint = mix(paint, uCanopyColor, canopy);
    isHighShineTrim = max(tipRail, lexTrim);
  } else {
    // COMMERCIAL AIRLINERS, TACTICAL AIRLIFT (C-130) & GENERAL AVIATION (C172, KING AIR)
    float bodySpan = (uCategoryMode > 2.5) ? 0.15 : 0.16;
    float wingMask = smoothstep(bodySpan, bodySpan + 0.12, ax);
    float wingTipMask = smoothstep(0.84, 0.93, ax);
    float bellyMask = smoothstep(0.42, 0.24, ny) * (1.0 - wingMask);

    // Aft fuselage + tall vertical stabilizer
    float tailSlope = -0.34 - (1.0 - ny) * 0.24;
    float tailFinMask = smoothstep(tailSlope + 0.06, tailSlope - 0.14, nz) * smoothstep(0.46, 0.62, ny) * smoothstep(0.18, 0.06, ax);
    float tailSweepMask = smoothstep(-0.28, -0.58, nz) * (1.0 - wingMask) * step(0.32, ny);

    paint = mix(uPrimaryColor, uBellyColor, bellyMask);
    paint = mix(paint, uSecondaryColor, wingMask);
    paint = mix(paint, uAccentColor, wingTipMask * 0.92);

    // Nose-to-tail cabin pattern
    float bodyOnly = (1.0 - wingMask);
    float ribbonCenter = 0.44;
    float ribbonHalfW = 0.042;
    if (uPatternMode < 0.5) {
      // Wau Ribbon smooth aft upsweep toward vertical stabilizer
      ribbonCenter = 0.43 + 0.18 * pow(clamp((-nz + 0.15) * 0.85, 0.0, 1.0), 1.6);
      ribbonHalfW = 0.052;
    } else if (uPatternMode < 1.5) {
      // Dual parallel cheatline
      float lineA = (1.0 - smoothstep(0.018, 0.032, abs(ny - 0.46))) * bodyOnly;
      float lineB = (1.0 - smoothstep(0.012, 0.024, abs(ny - 0.40))) * bodyOnly;
      paint = mix(paint, uAccentColor, lineA);
      paint = mix(paint, uTrimColor, lineB);
    } else if (uPatternMode < 2.5) {
      // Chevron sweep across mid-aft fuselage
      ribbonCenter = 0.44 + 0.12 * smoothstep(0.1, -0.55, nz);
    } else if (uPatternMode < 3.5) {
      // AeroLearn diagonal Mach telemetry band
      ribbonCenter = 0.42 + 0.16 * clamp(-nz, 0.0, 1.0);
    } else {
      // Special heritage broad upper-crown & wing accent
      float crownMask = smoothstep(0.50, 0.58, ny) * bodyOnly * smoothstep(-0.5, 0.6, nz);
      paint = mix(paint, uAccentColor, crownMask * 0.35);
    }

    if (uPatternMode < 0.5 || uPatternMode > 1.5) {
      float mainBand = (1.0 - smoothstep(ribbonHalfW, ribbonHalfW + 0.022, abs(ny - ribbonCenter))) * bodyOnly;
      float trimBand = (1.0 - smoothstep(0.012, 0.025, abs(ny - (ribbonCenter - ribbonHalfW - 0.024)))) * bodyOnly;
      paint = mix(paint, uAccentColor, mainBand);
      paint = mix(paint, uTrimColor, trimBand);
      isHighShineTrim = max(mainBand, trimBand);
    }

    // Apply vibrant vertical stabilizer & aft tail cone sweep
    float empennageMix = max(tailFinMask, tailSweepMask * 0.72);
    paint = mix(paint, uTailColor, empennageMix);
    float tailStripe = (1.0 - smoothstep(0.04, 0.08, abs((nz + 0.58) + (ny - 0.65) * 0.55))) * tailFinMask;
    paint = mix(paint, uTrimColor, tailStripe);

    // Untextured model cockpit windshield & radome tip contrast
    if (uHasBaseMap < 0.5) {
      float windshield = smoothstep(0.64, 0.78, nz) * smoothstep(0.92, 0.80, nz) * smoothstep(0.45, 0.55, ny) * smoothstep(0.66, 0.56, ny) * smoothstep(0.14, 0.06, ax);
      isGlassOrCanopy = windshield;
      paint = mix(paint, uCanopyColor, windshield);

      float radomeTip = smoothstep(0.90, 0.97, nz) * smoothstep(0.10, 0.04, ax);
      paint = mix(paint, uAccentColor * 0.78 + vec3(0.04), radomeTip * 0.65);
    }
  }

  if (uHasBaseMap > 0.5) {
    // Preserve dark cabin windows, cockpit glazing, fan blades & tires using sRGB perceptual luminance
    vec3 srgbSample = pow(max(diffuseColor.rgb, vec3(0.0)), vec3(1.0 / 2.2));
    float srgbLuma = dot(srgbSample, vec3(0.299, 0.587, 0.114));
    float paintRegion = smoothstep(0.20, 0.42, srgbLuma);
    float panelShade = mix(0.84, 1.06, clamp((srgbLuma - 0.28) / 0.72, 0.0, 1.0));
    diffuseColor.rgb = mix(diffuseColor.rgb, paint * panelShade, paintRegion);
  } else {
    diffuseColor.rgb = paint;
  }
}
`;

/**
 * Applies an AircraftLivery instantly in-place onto a loaded 3D aircraft model without reloading the `.glb`.
 */
export function applyLiveryToAircraftModel(
  root: THREE.Group,
  aircraft: AircraftCatalogEntry,
  livery: AircraftLivery
): LiveryApplyResult {
  const computedMeshes = ensureNormalizedAeroAttributes(root);
  const categoryMode = getCategoryMode(aircraft);
  const patternMode = PATTERN_INDEX[livery.pattern] ?? 0;
  const finishProps = FINISH_PARAMS[livery.finish] ?? FINISH_PARAMS.gloss;

  const seenMaterials = new Set<THREE.Material>();
  let updatedMaterials = 0;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.material) return;

    const rawMat = mesh.material;
    const matList = Array.isArray(rawMat) ? rawMat : [rawMat];

    for (const mat of matList) {
      if (!mat || seenMaterials.has(mat)) continue;
      seenMaterials.add(mat);

      if (!(mat instanceof THREE.MeshStandardMaterial)) {
        continue;
      }

      let state = mat.userData.__aeroLiveryState as StoredMaterialLiveryState | undefined;
      if (!state) {
        const hadBaseMap = Boolean(mat.map);
        state = {
          originalColor: mat.color.clone(),
          originalRoughness: mat.roughness,
          originalMetalness: mat.metalness,
          hadBaseMap,
          compiledAttached: false,
          uniforms: {
            uLiveryEnabled: { value: 1.0 },
            uHasBaseMap: { value: hadBaseMap ? 1.0 : 0.0 },
            uPatternMode: { value: patternMode },
            uCategoryMode: { value: categoryMode },
            uPrimaryColor: { value: new THREE.Color(livery.primaryColor) },
            uSecondaryColor: { value: new THREE.Color(livery.secondaryColor) },
            uAccentColor: { value: new THREE.Color(livery.accentColor) },
            uBellyColor: { value: new THREE.Color(livery.bellyColor) },
            uTailColor: { value: new THREE.Color(livery.tailColor) },
            uTrimColor: { value: new THREE.Color(livery.trimColor) },
            uCanopyColor: { value: new THREE.Color(livery.canopyColor) },
          },
        };
        mat.userData.__aeroLiveryState = state;
      }

      // Mutate uniform values cleanly in-place — zero GLTF reload and zero shader recompile on switch
      state.uniforms.uLiveryEnabled.value = 1.0;
      state.uniforms.uHasBaseMap.value = state.hadBaseMap ? 1.0 : 0.0;
      state.uniforms.uPatternMode.value = patternMode;
      state.uniforms.uCategoryMode.value = categoryMode;
      state.uniforms.uPrimaryColor.value.set(livery.primaryColor);
      state.uniforms.uSecondaryColor.value.set(livery.secondaryColor);
      state.uniforms.uAccentColor.value.set(livery.accentColor);
      state.uniforms.uBellyColor.value.set(livery.bellyColor);
      state.uniforms.uTailColor.value.set(livery.tailColor);
      state.uniforms.uTrimColor.value.set(livery.trimColor);
      state.uniforms.uCanopyColor.value.set(livery.canopyColor);

      // Neutralize base factor dark tint on solid CAD models so shader colors apply at full fidelity
      mat.color.set('#ffffff');
      mat.roughness = finishProps.roughness;
      mat.metalness = finishProps.metalness;
      mat.userData.activeLiveryId = livery.id;
      mat.userData.activeLiveryName = livery.name;

      if (!state.compiledAttached) {
        const boundUniforms = state.uniforms;
        mat.customProgramCacheKey = () => 'aerolearn-livery-v1';
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uLiveryEnabled = boundUniforms.uLiveryEnabled;
          shader.uniforms.uHasBaseMap = boundUniforms.uHasBaseMap;
          shader.uniforms.uPatternMode = boundUniforms.uPatternMode;
          shader.uniforms.uCategoryMode = boundUniforms.uCategoryMode;
          shader.uniforms.uPrimaryColor = boundUniforms.uPrimaryColor;
          shader.uniforms.uSecondaryColor = boundUniforms.uSecondaryColor;
          shader.uniforms.uAccentColor = boundUniforms.uAccentColor;
          shader.uniforms.uBellyColor = boundUniforms.uBellyColor;
          shader.uniforms.uTailColor = boundUniforms.uTailColor;
          shader.uniforms.uTrimColor = boundUniforms.uTrimColor;
          shader.uniforms.uCanopyColor = boundUniforms.uCanopyColor;

          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', VERTEX_PARS_INJECT)
            .replace('#include <begin_vertex>', VERTEX_BEGIN_INJECT);

          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', FRAGMENT_PARS_INJECT)
            .replace('#include <color_fragment>', FRAGMENT_COLOR_INJECT);
        };
        state.compiledAttached = true;
        mat.needsUpdate = true;
      }

      updatedMaterials += 1;
    }
  });

  return {
    appliedLiveryId: livery.id,
    updatedMaterials,
    computedMeshes,
  };
}
