import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { isAircraftModelVerifiedReady } from '../../data/aircraftCatalogue';
import { AircraftCatalogEntry } from '../../types/aircraft';

export const DEFAULT_DRACO_DECODER_PATH = '/draco/';

export interface ModelLoadProgress {
  url: string;
  loadedBytes: number;
  totalBytes: number | null;
  ratio: number | null;
  phase: 'fetching' | 'decoding' | 'normalizing';
}

export interface NormalizedModelStats {
  meshCount: number;
  triangleCount: number;
  materialCount: number;
  textureCount: number;
  originalSize: [number, number, number];
  normalizedSize: [number, number, number];
  normalizedCenter: [number, number, number];
  boundingRadius: number;
  appliedScale: number;
}

export interface LoadedAircraftModel {
  root: THREE.Group;
  animations: THREE.AnimationClip[];
  stats: NormalizedModelStats;
  dispose: () => void;
}

export type AircraftAssetLoadResult =
  | {
      status: 'ready';
      aircraftId: string;
      model: LoadedAircraftModel;
    }
  | {
      status: 'placeholder';
      aircraftId: string;
      reason: string;
    };

export interface ModelLoadOptions {
  targetSize?: number;
  groundY?: number;
  centerOrigin?: boolean;
  preRotationDeg?: [number, number, number];
  preRotationOrder?: THREE.EulerOrder;
  castShadow?: boolean;
  receiveShadow?: boolean;
  maxRetries?: number;
  retryDelayMs?: number;
  timeoutMs?: number;
  dracoDecoderPath?: string;
  signal?: AbortSignal;
  onProgress?: (progress: ModelLoadProgress) => void;
  fetchFn?: typeof fetch;
  parseGltfFn?: (buffer: ArrayBuffer, resourceBasePath: string) => Promise<GLTF>;
}

const TEXTURE_MAP_KEYS = [
  'map',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'displacementMap',
  'emissiveMap',
  'envMap',
  'lightMap',
  'metalnessMap',
  'normalMap',
  'roughnessMap',
  'specularMap',
  'clearcoatMap',
  'clearcoatNormalMap',
  'clearcoatRoughnessMap',
  'sheenColorMap',
  'sheenRoughnessMap',
  'transmissionMap',
  'thicknessMap',
  'iridescenceMap',
] as const;

export function createAbortError(message = 'Model load cancelled'): Error {
  const err = new Error(message);
  err.name = 'AbortError';
  return err;
}

export function isAbortError(error: unknown): boolean {
  return (
    (error instanceof Error && error.name === 'AbortError') ||
    (typeof DOMException !== 'undefined' &&
      error instanceof DOMException &&
      error.name === 'AbortError')
  );
}

/**
 * Computes an exact world-space bounding box from mesh vertices so pre-rotated
 * assemblies do not inherit inflated diagonal AABB extents.
 */
function computeExactWorldBox3(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const vertex = new THREE.Vector3();
  let hasMeshVertices = false;

  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return;
    const pos = mesh.geometry.attributes.position;
    if (pos.count === 0) return;

    hasMeshVertices = true;
    for (let i = 0; i < pos.count; i++) {
      vertex.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      box.expandByPoint(vertex);
    }
  });

  if (!hasMeshVertices) {
    box.setFromObject(root);
  }
  return box;
}

/**
 * Recursively disposes geometries, materials, and attached textures within a Three.js Object3D subtree.
 */
export function disposeThreeObject(root: THREE.Object3D | null | undefined): {
  disposedGeometries: number;
  disposedMaterials: number;
  disposedTextures: number;
} {
  const summary = {
    disposedGeometries: 0,
    disposedMaterials: 0,
    disposedTextures: 0,
  };
  if (!root) return summary;

  const seenGeometries = new Set<THREE.BufferGeometry>();
  const seenMaterials = new Set<THREE.Material>();
  const seenTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !seenGeometries.has(mesh.geometry)) {
      seenGeometries.add(mesh.geometry);
      mesh.geometry.dispose();
      summary.disposedGeometries += 1;
    }

    const rawMat = mesh.material;
    if (!rawMat) return;
    const materials = Array.isArray(rawMat) ? rawMat : [rawMat];

    for (const mat of materials) {
      if (!mat || seenMaterials.has(mat)) continue;
      seenMaterials.add(mat);

      const record = mat as unknown as Record<string, unknown>;
      for (const key of TEXTURE_MAP_KEYS) {
        const tex = record[key];
        if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
          const typedTex = tex as THREE.Texture;
          if (!seenTextures.has(typedTex)) {
            seenTextures.add(typedTex);
            typedTex.dispose();
            summary.disposedTextures += 1;
          }
        }
      }

      mat.dispose();
      summary.disposedMaterials += 1;
    }
  });

  if (root.parent) {
    root.parent.remove(root);
  }

  return summary;
}

/**
 * Applies optional orientation alignment, computes exact bounding box, uniformly scales
 * the model to `targetSize`, centers X/Z at 0, and places bounding-box bottom at `groundY`
 * (or center at origin when `centerOrigin` is true).
 */
export function normalizeLoadedModel(
  modelScene: THREE.Object3D,
  options: {
    targetSize?: number;
    groundY?: number;
    centerOrigin?: boolean;
    preRotationDeg?: [number, number, number];
    preRotationOrder?: THREE.EulerOrder;
    castShadow?: boolean;
    receiveShadow?: boolean;
  } = {}
): { root: THREE.Group; stats: NormalizedModelStats } {
  const targetSize = options.targetSize ?? 8;
  const groundY = options.groundY ?? 0;
  const centerOrigin = options.centerOrigin ?? false;

  const root = new THREE.Group();
  const transformGroup = new THREE.Group();
  const alignGroup = new THREE.Group();

  if (options.preRotationDeg) {
    alignGroup.rotation.set(
      THREE.MathUtils.degToRad(options.preRotationDeg[0]),
      THREE.MathUtils.degToRad(options.preRotationDeg[1]),
      THREE.MathUtils.degToRad(options.preRotationDeg[2]),
      options.preRotationOrder ?? 'XYZ'
    );
  }

  alignGroup.add(modelScene);
  transformGroup.add(alignGroup);
  root.add(transformGroup);

  const initialBox = computeExactWorldBox3(transformGroup);
  const originalSizeVec = initialBox.getSize(new THREE.Vector3());

  const maxDim = Math.max(originalSizeVec.x, originalSizeVec.y, originalSizeVec.z);
  const appliedScale = maxDim > 1e-5 ? targetSize / maxDim : 1;

  transformGroup.scale.multiplyScalar(appliedScale);
  const scaledBox = computeExactWorldBox3(transformGroup);
  const scaledCenter = scaledBox.getCenter(new THREE.Vector3());

  if (centerOrigin) {
    transformGroup.position.sub(scaledCenter);
  } else {
    transformGroup.position.x -= scaledCenter.x;
    transformGroup.position.z -= scaledCenter.z;
    transformGroup.position.y -= scaledBox.min.y - groundY;
  }

  const finalBox = computeExactWorldBox3(root);
  const finalSizeVec = finalBox.getSize(new THREE.Vector3());
  const finalCenterVec = finalBox.getCenter(new THREE.Vector3());
  const finalSphere = finalBox.getBoundingSphere(new THREE.Sphere());

  let meshCount = 0;
  let triangleCount = 0;
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  modelScene.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    meshCount += 1;

    if (options.castShadow !== undefined) mesh.castShadow = options.castShadow;
    if (options.receiveShadow !== undefined) mesh.receiveShadow = options.receiveShadow;

    if (mesh.geometry) {
      if (mesh.geometry.index) {
        triangleCount += Math.round(mesh.geometry.index.count / 3);
      } else if (mesh.geometry.attributes?.position) {
        triangleCount += Math.round(mesh.geometry.attributes.position.count / 3);
      }
    }

    const matList = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of matList) {
      if (!mat) continue;
      materials.add(mat);
      const record = mat as unknown as Record<string, unknown>;
      for (const key of TEXTURE_MAP_KEYS) {
        const tex = record[key];
        if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
          textures.add(tex as THREE.Texture);
        }
      }
    }
  });

  return {
    root,
    stats: {
      meshCount,
      triangleCount,
      materialCount: materials.size,
      textureCount: textures.size,
      originalSize: [originalSizeVec.x, originalSizeVec.y, originalSizeVec.z],
      normalizedSize: [finalSizeVec.x, finalSizeVec.y, finalSizeVec.z],
      normalizedCenter: [finalCenterVec.x, finalCenterVec.y, finalCenterVec.z],
      boundingRadius: finalSphere.radius,
      appliedScale,
    },
  };
}

function getResourceBasePath(url: string): string {
  const lastSlash = url.lastIndexOf('/');
  return lastSlash >= 0 ? url.slice(0, lastSlash + 1) : '/';
}

function resolveFetchFn(injectedFetch?: typeof fetch): typeof fetch {
  if (injectedFetch) {
    return (input: RequestInfo | URL, init?: RequestInit) =>
      injectedFetch.call(globalThis, input, init);
  }
  if (typeof globalThis.fetch !== 'function') {
    throw new Error('Fetch API is unavailable in this environment.');
  }
  return (input: RequestInfo | URL, init?: RequestInit) =>
    globalThis.fetch.call(globalThis, input, init);
}

async function fetchArrayBufferWithProgress(
  url: string,
  options: {
    signal: AbortSignal;
    fetchFn: typeof fetch;
    onProgress?: (progress: ModelLoadProgress) => void;
  }
): Promise<ArrayBuffer> {
  const { signal, fetchFn, onProgress } = options;
  const response = await fetchFn(url, { signal });
  if (!response.ok) {
    const err = new Error(`Failed to fetch 3D model (${response.status} ${response.statusText})`);
    (err as Error & { statusCode?: number }).statusCode = response.status;
    throw err;
  }

  const contentType = response.headers?.get?.('content-type')?.toLowerCase() ?? '';
  if (contentType.includes('text/html')) {
    const err = new Error(
      `Invalid 3D model response type (${contentType}) while loading ${url}`
    );
    (err as Error & { statusCode?: number }).statusCode = 422;
    throw err;
  }

  const contentLengthHeader = response.headers?.get?.('content-length');
  const totalBytes = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : null;
  const validTotal = totalBytes && Number.isFinite(totalBytes) && totalBytes > 0 ? totalBytes : null;

  if (!response.body || typeof response.body.getReader !== 'function') {
    const buf = await response.arrayBuffer();
    onProgress?.({
      url,
      loadedBytes: buf.byteLength,
      totalBytes: validTotal ?? buf.byteLength,
      ratio: 1,
      phase: 'fetching',
    });
    return buf;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loadedBytes = 0;

  while (true) {
    if (signal.aborted) {
      await reader.cancel().catch(() => {});
      throw createAbortError();
    }
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loadedBytes += value.byteLength;
      onProgress?.({
        url,
        loadedBytes,
        totalBytes: validTotal,
        ratio: validTotal ? Math.min(1, loadedBytes / validTotal) : null,
        phase: 'fetching',
      });
    }
  }

  const merged = new Uint8Array(loadedBytes);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged.buffer;
}

function waitWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  if (signal.aborted) return Promise.reject(createAbortError());
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(createAbortError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Reusable GLTF + Draco loader manager with AbortController lifecycle,
 * retry handling, bounding-box normalization, and recursive GPU disposal.
 */
export class AircraftAssetLoader {
  private dracoLoader: DRACOLoader | null = null;
  private gltfLoader: GLTFLoader | null = null;
  private activeController: AbortController | null = null;
  private readonly dracoDecoderPath: string;
  private disposed = false;

  constructor(dracoDecoderPath = DEFAULT_DRACO_DECODER_PATH) {
    this.dracoDecoderPath = dracoDecoderPath;
  }

  private ensureLoaders(): GLTFLoader {
    if (!this.dracoLoader) {
      this.dracoLoader = new DRACOLoader();
      this.dracoLoader.setDecoderPath(this.dracoDecoderPath);
      this.dracoLoader.preload();
    }
    if (!this.gltfLoader) {
      this.gltfLoader = new GLTFLoader();
      this.gltfLoader.setDRACOLoader(this.dracoLoader);
    }
    return this.gltfLoader;
  }

  public cancelActiveLoad(): void {
    if (this.activeController) {
      this.activeController.abort();
      this.activeController = null;
    }
  }

  public async loadFromUrl(
    url: string,
    options: ModelLoadOptions = {}
  ): Promise<LoadedAircraftModel> {
    if (this.disposed) {
      throw new Error('AircraftAssetLoader has been disposed.');
    }

    // Cancel any previous in-flight aircraft load cleanly
    this.cancelActiveLoad();

    const internalController = new AbortController();
    this.activeController = internalController;

    const externalSignal = options.signal;
    const onExternalAbort = () => internalController.abort();
    if (externalSignal) {
      if (externalSignal.aborted) {
        internalController.abort();
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    const timeoutMs = options.timeoutMs ?? 30000;
    const timeoutId =
      timeoutMs > 0
        ? setTimeout(() => internalController.abort(), timeoutMs)
        : null;

    const maxRetries = Math.max(0, options.maxRetries ?? 2);
    const retryDelayMs = options.retryDelayMs ?? 600;
    const fetchFn = resolveFetchFn(options.fetchFn);

    try {
      let lastError: unknown;

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        if (internalController.signal.aborted) {
          throw createAbortError();
        }

        try {
          const buffer = await fetchArrayBufferWithProgress(url, {
            signal: internalController.signal,
            fetchFn,
            onProgress: options.onProgress,
          });

          if (internalController.signal.aborted) {
            throw createAbortError();
          }

          options.onProgress?.({
            url,
            loadedBytes: buffer.byteLength,
            totalBytes: buffer.byteLength,
            ratio: 1,
            phase: 'decoding',
          });

          const gltf = options.parseGltfFn
            ? await options.parseGltfFn(buffer, getResourceBasePath(url))
            : await new Promise<GLTF>((resolve, reject) => {
                const loader = this.ensureLoaders();
                loader.parse(buffer, getResourceBasePath(url), resolve, reject);
              });

          if (internalController.signal.aborted) {
            disposeThreeObject(gltf.scene);
            throw createAbortError();
          }

          options.onProgress?.({
            url,
            loadedBytes: buffer.byteLength,
            totalBytes: buffer.byteLength,
            ratio: 1,
            phase: 'normalizing',
          });

          const { root, stats } = normalizeLoadedModel(gltf.scene, {
            targetSize: options.targetSize,
            groundY: options.groundY,
            centerOrigin: options.centerOrigin,
            preRotationDeg: options.preRotationDeg,
            preRotationOrder: options.preRotationOrder,
            castShadow: options.castShadow,
            receiveShadow: options.receiveShadow,
          });

          return {
            root,
            animations: gltf.animations ?? [],
            stats,
            dispose: () => {
              disposeThreeObject(root);
            },
          };
        } catch (err) {
          if (isAbortError(err) || internalController.signal.aborted) {
            throw createAbortError();
          }
          lastError = err;
          const statusCode = (err as Error & { statusCode?: number }).statusCode;
          // Do not retry deterministic 4xx client/missing-file responses
          if (statusCode && statusCode >= 400 && statusCode < 500) {
            throw err;
          }
          if (attempt < maxRetries) {
            await waitWithAbort(retryDelayMs * (attempt + 1), internalController.signal);
          }
        }
      }

      throw lastError instanceof Error
        ? lastError
        : new Error('Unable to load aircraft 3D model.');
    } finally {
      if (timeoutId !== null) clearTimeout(timeoutId);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
      if (this.activeController === internalController) {
        this.activeController = null;
      }
    }
  }

  /**
   * Enforces the Stage 11.1 Asset Verification Rule:
   * Unverified or missing models never trigger network loads and cleanly resolve to placeholder mode.
   */
  public async loadAircraftEntry(
    entry: AircraftCatalogEntry,
    options: ModelLoadOptions = {}
  ): Promise<AircraftAssetLoadResult> {
    if (!isAircraftModelVerifiedReady(entry) || !entry.assetProvenance.modelPath) {
      this.cancelActiveLoad();
      return {
        status: 'placeholder',
        aircraftId: entry.id,
        reason: entry.assetProvenance.verificationNotes,
      };
    }

    const model = await this.loadFromUrl(entry.assetProvenance.modelPath, {
      ...options,
      preRotationDeg: options.preRotationDeg ?? entry.assetProvenance.modelAlignmentDeg,
      preRotationOrder: options.preRotationOrder ?? entry.assetProvenance.modelAlignmentOrder,
    });
    return {
      status: 'ready',
      aircraftId: entry.id,
      model,
    };
  }

  public dispose(): void {
    this.disposed = true;
    this.cancelActiveLoad();
    if (this.dracoLoader) {
      this.dracoLoader.dispose();
      this.dracoLoader = null;
    }
    this.gltfLoader = null;
  }
}
