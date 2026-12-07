import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import {
  AIRCRAFT_CATALOGUE,
  getAircraftByCategory,
  getAircraftById,
  getAssetVerificationSummary,
  isAircraftModelVerifiedReady,
  isAircraftPhotoVerifiedReady,
  resolveAircraftEngineCompatibility,
} from '../src/data/aircraftCatalogue';
import { ENGINE_MODELS } from '../src/data/curriculum';
import {
  AircraftAssetLoader,
  DEFAULT_DRACO_DECODER_PATH,
  disposeThreeObject,
  isAbortError,
  normalizeLoadedModel,
} from '../src/lib/three/assetLoader';
import { AircraftCatalogEntry, AircraftCategory } from '../src/types/aircraft';

const VALID_CATEGORIES = new Set<AircraftCategory>([
  'Commercial Aircraft',
  'Military Aircraft',
  'General Aviation',
  'Helicopters',
]);

const VALID_VERIFICATION_STATUSES = new Set([
  'pending_asset',
  'pending_license_review',
  'verified_ready',
]);

const EXPECTED_VERIFIED_MODEL_IDS = new Set([
  'boeing-737',
  'boeing-747',
  'boeing-777',
  'boeing-787',
  'airbus-a320',
  'airbus-a330',
  'airbus-a350',
  'airbus-a380',
  'lockheed-f16',
  'boeing-fa18',
  'lockheed-c130',
  'cessna-172',
  'beechcraft-king-air',
  'airbus-h125',
  'bell-206',
]);

test('Catalogue includes all 15 required aircraft with unique IDs and valid categories', () => {
  assert.equal(AIRCRAFT_CATALOGUE.length, 15);

  const ids = new Set(AIRCRAFT_CATALOGUE.map((a) => a.id));
  assert.equal(ids.size, 15, 'All 15 aircraft IDs must be unique');

  const expectedIds = [
    'boeing-737',
    'boeing-747',
    'boeing-777',
    'boeing-787',
    'airbus-a320',
    'airbus-a330',
    'airbus-a350',
    'airbus-a380',
    'lockheed-f16',
    'boeing-fa18',
    'lockheed-c130',
    'cessna-172',
    'beechcraft-king-air',
    'airbus-h125',
    'bell-206',
  ];
  for (const id of expectedIds) {
    assert.ok(getAircraftById(id), `Expected aircraft ID ${id} to exist`);
  }

  for (const entry of AIRCRAFT_CATALOGUE) {
    assert.ok(VALID_CATEGORIES.has(entry.category), `Invalid category on ${entry.id}`);
    assert.ok(entry.name.trim().length > 0);
    assert.ok(entry.manufacturer.trim().length > 0);
    assert.ok(entry.description.trim().length > 20);
    assert.ok(entry.plannedActivities.length >= 4);
  }

  assert.equal(getAircraftByCategory('Commercial Aircraft').length, 8);
  assert.equal(getAircraftByCategory('Military Aircraft').length, 3);
  assert.equal(getAircraftByCategory('General Aviation').length, 2);
  assert.equal(getAircraftByCategory('Helicopters').length, 2);
});

test('Asset verification rules match local verified photos (15), verified GLBs (15), and strict 5-gate enforcement', () => {
  const summary = getAssetVerificationSummary();
  assert.equal(summary.totalAircraft, 15);
  assert.equal(summary.verifiedModels, 15);
  assert.equal(summary.verifiedPhotos, 15);
  assert.equal(summary.pendingAssets + summary.pendingLicenseReview, 0);

  for (const entry of AIRCRAFT_CATALOGUE) {
    const p = entry.assetProvenance;
    assert.ok(VALID_VERIFICATION_STATUSES.has(p.modelVerificationStatus));
    assert.ok(VALID_VERIFICATION_STATUSES.has(p.photoVerificationStatus));
    assert.equal(p.aiGeneratedAssetProhibited, true);
    assert.ok(p.verificationNotes.trim().length > 0);

    // All 15 exterior photos must be locally stored and provenance-verified
    assert.equal(isAircraftPhotoVerifiedReady(entry), true);
    assert.ok(p.photoUrl?.startsWith('/assets/aircraft/'));
    const localPhotoFile = path.resolve(process.cwd(), 'public', p.photoUrl!.replace(/^\//, ''));
    assert.equal(fs.existsSync(localPhotoFile), true, `Missing local photo for ${entry.id}`);
    assert.ok(fs.statSync(localPhotoFile).size > 5000, `Empty local photo for ${entry.id}`);
    assert.ok((p.photoAttribution ?? '').trim().length > 0);
    assert.ok((p.photoLicenseType ?? '').trim().length > 0);
    assert.ok((p.photoSourceUrl ?? '').startsWith('https://'));

    if (EXPECTED_VERIFIED_MODEL_IDS.has(entry.id)) {
      assert.equal(isAircraftModelVerifiedReady(entry), true, `${entry.id} should be 3D ready`);
      assert.ok(p.modelPath?.endsWith('.glb'));
      const localModelFile = path.resolve(process.cwd(), 'public', p.modelPath!.replace(/^\//, ''));
      assert.equal(fs.existsSync(localModelFile), true, `Missing local GLB for ${entry.id}`);
      const header = fs.readFileSync(localModelFile).subarray(0, 4).toString('utf-8');
      assert.equal(header, 'glTF', `Invalid GLB magic header for ${entry.id}`);
      assert.ok((p.sourceAttribution ?? '').trim().length > 0);
      assert.ok((p.licenseType ?? '').trim().length > 0);
      assert.ok(Array.isArray(p.modelAlignmentDeg));
    } else {
      assert.equal(isAircraftModelVerifiedReady(entry), false, `${entry.id} must remain pending`);
      assert.equal(p.modelPath, null);
      assert.equal(p.sourceAttribution, null);
      assert.equal(p.licenseType, null);
    }
  }

  // Even if status string were prematurely flipped on a pending entry, missing checklist/license blocks readiness
  const pendingBase = getAircraftById('boeing-747')!;
  const incompleteClone: AircraftCatalogEntry = {
    ...pendingBase,
    assetProvenance: {
      ...pendingBase.assetProvenance,
      modelVerificationStatus: 'verified_ready',
      modelAvailabilityStatus: 'ready',
      modelPath: '/assets/aircraft/boeing-747/model.glb',
      sourceAttribution: 'Sample Source',
      licenseType: 'CC-BY-4.0',
      checklist: {
        genuineAssetObtained: true,
        sourceDocumented: true,
        licenseAndRedistributionChecked: true,
        technicalSuitabilityReviewed: true,
        ownerApproved: false, // Owner approval missing
      },
    },
  };
  assert.equal(isAircraftModelVerifiedReady(incompleteClone), false);

  const fullyApprovedClone: AircraftCatalogEntry = {
    ...incompleteClone,
    assetProvenance: {
      ...incompleteClone.assetProvenance,
      checklist: {
        ...incompleteClone.assetProvenance.checklist,
        ownerApproved: true,
      },
    },
  };
  assert.equal(isAircraftModelVerifiedReady(fullyApprovedClone), true);
});

test('Engine Lab compatibility mapping references only verified existing ENGINE_MODELS', () => {
  const engineIdSet = new Set(ENGINE_MODELS.map((e) => e.id));

  for (const entry of AIRCRAFT_CATALOGUE) {
    for (const linkedId of entry.engineCompatibility.linkedEngineLabIds) {
      assert.ok(
        engineIdSet.has(linkedId),
        `Aircraft ${entry.id} references unknown Engine Lab ID "${linkedId}"`
      );
    }
  }

  assert.deepEqual(
    resolveAircraftEngineCompatibility('boeing-737')?.matchedEngineModels.map((m) => m.id),
    ['cfm56-7b']
  );
  assert.deepEqual(
    resolveAircraftEngineCompatibility('boeing-777')?.matchedEngineModels.map((m) => m.id),
    ['ge90-115b']
  );
  assert.deepEqual(
    resolveAircraftEngineCompatibility('airbus-a320')?.matchedEngineModels.map((m) => m.id),
    ['pw1000g']
  );
  assert.deepEqual(
    resolveAircraftEngineCompatibility('airbus-a330')?.matchedEngineModels.map((m) => m.id),
    ['trent-700']
  );
  assert.deepEqual(
    resolveAircraftEngineCompatibility('cessna-172')?.matchedEngineModels.map((m) => m.id),
    ['lycoming-o360']
  );
  assert.deepEqual(
    resolveAircraftEngineCompatibility('beechcraft-king-air')?.matchedEngineModels.map((m) => m.id),
    ['pt6a']
  );

  // Unverified propulsion airframes must not invent engine compatibility
  assert.deepEqual(
    resolveAircraftEngineCompatibility('boeing-747')?.matchedEngineModels ?? [],
    []
  );
  assert.deepEqual(
    resolveAircraftEngineCompatibility('lockheed-f16')?.matchedEngineModels ?? [],
    []
  );
});

test('Asset loader returns placeholder fallback for unverified/pending aircraft clone without fetching', async () => {
  const loader = new AircraftAssetLoader(DEFAULT_DRACO_DECODER_PATH);
  let fetchCalled = false;
  const baseAircraft = getAircraftById('boeing-747')!;
  const pendingAircraft: AircraftCatalogEntry = {
    ...baseAircraft,
    assetProvenance: {
      ...baseAircraft.assetProvenance,
      modelVerificationStatus: 'pending_asset',
      modelAvailabilityStatus: 'placeholder_only',
      modelPath: null,
      checklist: {
        ...baseAircraft.assetProvenance.checklist,
        ownerApproved: false,
      },
    },
  };

  const result = await loader.loadAircraftEntry(pendingAircraft, {
    fetchFn: async () => {
      fetchCalled = true;
      throw new Error('Should not fetch unverified asset');
    },
  });

  assert.equal(fetchCalled, false);
  assert.equal(result.status, 'placeholder');
  assert.equal(result.aircraftId, 'boeing-747');
  loader.dispose();
});

test('Asset loader handles pre-rotation normalization, recursive disposal, retries, and AbortController cancellation', async () => {
  // 1. Normalization + pre-rotation alignment + disposal
  const group = new THREE.Group();
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  let geoDisposed = false;
  let matDisposed = false;
  let texDisposed = false;

  const geo = new THREE.BoxGeometry(10, 2, 4); // long axis along X initially
  const origGeoDispose = geo.dispose.bind(geo);
  geo.dispose = () => {
    geoDisposed = true;
    origGeoDispose();
  };

  const origTexDispose = tex.dispose.bind(tex);
  tex.dispose = () => {
    texDisposed = true;
    origTexDispose();
  };

  const mat = new THREE.MeshStandardMaterial({ map: tex });
  const origMatDispose = mat.dispose.bind(mat);
  mat.dispose = () => {
    matDisposed = true;
    origMatDispose();
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(12, 5, -7);
  group.add(mesh);

  const { root, stats } = normalizeLoadedModel(group, {
    targetSize: 10,
    groundY: 0,
    preRotationDeg: [0, -90, 0],
    preRotationOrder: 'XYZ',
    castShadow: true,
  });
  assert.equal(stats.meshCount, 1);
  assert.ok(stats.triangleCount > 0);
  assert.equal(stats.materialCount, 1);
  assert.equal(stats.textureCount, 1);
  assert.ok(Math.abs(stats.appliedScale - 1) < 1e-4); // max dimension was 10
  // Rotating X(10)->Z(10) aligns long axis onto Z
  assert.ok(Math.abs(stats.normalizedSize[2] - 10) < 1e-4);
  assert.ok(stats.boundingRadius > 4);
  assert.ok(Math.abs(stats.normalizedCenter[0]) < 1e-4);
  assert.ok(Math.abs(stats.normalizedCenter[1] - 1) < 1e-4);
  assert.ok(Math.abs(stats.normalizedCenter[2]) < 1e-4);

  const normalizedBox = new THREE.Box3().setFromObject(root);
  const center = normalizedBox.getCenter(new THREE.Vector3());
  assert.ok(Math.abs(center.x) < 1e-4);
  assert.ok(Math.abs(center.z) < 1e-4);
  assert.ok(Math.abs(normalizedBox.min.y) < 1e-4);

  const disposed = disposeThreeObject(root);
  assert.equal(geoDisposed, true);
  assert.equal(matDisposed, true);
  assert.equal(texDisposed, true);
  assert.equal(disposed.disposedGeometries, 1);
  assert.equal(disposed.disposedMaterials, 1);
  assert.equal(disposed.disposedTextures, 1);

  // 2. Retry on transient 500 error, then succeed
  const loader = new AircraftAssetLoader();
  let attemptCount = 0;
  const loaded = await loader.loadFromUrl('/assets/aircraft/test/model.glb', {
    maxRetries: 1,
    retryDelayMs: 5,
    fetchFn: async () => {
      attemptCount += 1;
      if (attemptCount === 1) {
        return new Response('server error', { status: 500, statusText: 'Internal Error' });
      }
      return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 });
    },
    parseGltfFn: async () => {
      const s = new THREE.Group();
      s.add(new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial()));
      return {
        scene: s,
        scenes: [s],
        animations: [],
        cameras: [],
        asset: {},
        parser: {} as GLTF['parser'],
        userData: {},
      };
    },
  });
  assert.equal(attemptCount, 2);
  assert.equal(loaded.stats.meshCount, 1);
  loaded.dispose();

  // 3. Deterministic 404 does NOT retry
  let notFoundCalls = 0;
  await assert.rejects(
    () =>
      loader.loadFromUrl('/assets/aircraft/missing/model.glb', {
        maxRetries: 2,
        retryDelayMs: 5,
        fetchFn: async () => {
          notFoundCalls += 1;
          return new Response('Not Found', { status: 404, statusText: 'Not Found' });
        },
      }),
    /404/
  );
  assert.equal(notFoundCalls, 1);

  // 4. AbortController cancellation
  const abortController = new AbortController();
  abortController.abort();
  await assert.rejects(
    () =>
      loader.loadFromUrl('/assets/aircraft/cancelled/model.glb', {
        signal: abortController.signal,
        fetchFn: async () => new Response(new Uint8Array([1]), { status: 200 }),
      }),
    (err) => isAbortError(err)
  );

  loader.dispose();
});

test('Local Draco decoder files and PWA runtime caching rules are configured', () => {
  const dracoDir = path.resolve(process.cwd(), 'public/draco');
  assert.equal(fs.existsSync(path.join(dracoDir, 'draco_decoder.js')), true);
  assert.equal(fs.existsSync(path.join(dracoDir, 'draco_decoder.wasm')), true);
  assert.equal(fs.existsSync(path.join(dracoDir, 'draco_wasm_wrapper.js')), true);

  const viteConfig = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.ts'), 'utf-8');
  assert.match(viteConfig, /maximumFileSizeToCacheInBytes:\s*10\s*\*\s*1024\s*\*\s*1024/);
  assert.match(viteConfig, /cleanupOutdatedCaches:\s*true/);
  assert.match(
    viteConfig,
    /navigateFallbackDenylist:\s*\[[^\]]*\/\^\\\/api\\\/\/[^\]]*\/\^\\\/assets\\\/aircraft\\\/\/[^\]]*\/\^\\\/assets\\\/video\\\/\/[^\]]*\/\^\\\/draco\\\/\/[^\]]*\]/
  );
  assert.match(viteConfig, /assets\/aircraft\/\*\*/);
  assert.match(viteConfig, /aerolearn-aircraft-assets-v1/);
  assert.match(viteConfig, /aerolearn-draco-decoder-v1/);
  assert.match(viteConfig, /handler:\s*'StaleWhileRevalidate'/);
  assert.doesNotMatch(
    viteConfig.split("cacheName: 'google-fonts-cache'")[0],
    /statuses:\s*\[0,\s*200\]/
  );
});

test('Asset loader preserves Window/globalThis binding for native fetch and rejects SPA HTML fallbacks', async () => {
  const loader = new AircraftAssetLoader();

  // Simulates native browser window.fetch WebIDL this-binding enforcement
  const strictWindowFetch: typeof fetch = async function (
    this: unknown,
    _input: RequestInfo | URL
  ) {
    if (this !== globalThis) {
      throw new TypeError("Failed to execute 'fetch' on 'Window': Illegal invocation");
    }
    return new Response(new Uint8Array([103, 108, 84, 70]), {
      status: 200,
      headers: { 'content-type': 'model/gltf-binary' },
    });
  };

  let receivedBufferLength = 0;
  const loaded = await loader.loadFromUrl('/assets/aircraft/boeing-737/model.glb', {
    fetchFn: strictWindowFetch,
    parseGltfFn: async (buf) => {
      receivedBufferLength = buf.byteLength;
      const s = new THREE.Group();
      s.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
      return {
        scene: s,
        scenes: [s],
        animations: [],
        cameras: [],
        asset: {},
        parser: {} as GLTF['parser'],
        userData: {},
      };
    },
  });
  assert.equal(receivedBufferLength, 4);
  loaded.dispose();

  // Default globalThis.fetch fallback also binds globalThis cleanly
  const originalGlobalFetch = globalThis.fetch;
  globalThis.fetch = strictWindowFetch;
  try {
    const loadedDefault = await loader.loadFromUrl('/assets/aircraft/boeing-787/model.glb', {
      parseGltfFn: async () => {
        const s = new THREE.Group();
        s.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
        return {
          scene: s,
          scenes: [s],
          animations: [],
          cameras: [],
          asset: {},
          parser: {} as GLTF['parser'],
          userData: {},
        };
      },
    });
    loadedDefault.dispose();
  } finally {
    globalThis.fetch = originalGlobalFetch;
  }

  // Deterministic rejection when SPA rewrite returns HTML instead of binary GLB
  let htmlAttempts = 0;
  await assert.rejects(
    () =>
      loader.loadFromUrl('/assets/aircraft/airbus-a320/model.glb', {
        maxRetries: 2,
        retryDelayMs: 5,
        fetchFn: async () => {
          htmlAttempts += 1;
          return new Response('<!doctype html><html></html>', {
            status: 200,
            headers: { 'content-type': 'text/html; charset=utf-8' },
          });
        },
      }),
    /Invalid 3D model response type/
  );
  assert.equal(htmlAttempts, 1);

  loader.dispose();
});

test('All 15 verified aircraft GLBs and Draco assets load over HTTP via default native fetch without fetchFn override', async () => {
  const publicRoot = path.resolve(process.cwd(), 'public');
  const server = http.createServer((req, res) => {
    const reqPath = decodeURIComponent((req.url || '/').split('?')[0]);
    const filePath = path.resolve(publicRoot, `.${reqPath}`);
    if (!filePath.startsWith(publicRoot) || !fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const mime =
      ext === '.glb'
        ? 'model/gltf-binary'
        : ext === '.wasm'
          ? 'application/wasm'
          : ext === '.js'
            ? 'application/javascript'
            : 'application/octet-stream';
    const data = fs.readFileSync(filePath);
    res.writeHead(200, {
      'content-type': mime,
      'content-length': String(data.byteLength),
    });
    res.end(data);
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  const loader = new AircraftAssetLoader(DEFAULT_DRACO_DECODER_PATH);

  try {
    const verifiedEntries = AIRCRAFT_CATALOGUE.filter(isAircraftModelVerifiedReady);
    assert.equal(verifiedEntries.length, 15);

    for (const entry of verifiedEntries) {
      const phases = new Set<string>();
      const modelUrl = `http://127.0.0.1:${port}${entry.assetProvenance.modelPath}`;
      let fetchedMagic = '';
      let fetchedBytes = 0;

      const loaded = await loader.loadFromUrl(modelUrl, {
        onProgress: (p) => phases.add(p.phase),
        parseGltfFn: async (buffer) => {
          fetchedBytes = buffer.byteLength;
          fetchedMagic = new TextDecoder().decode(new Uint8Array(buffer, 0, 4));
          const s = new THREE.Group();
          s.add(new THREE.Mesh(new THREE.BoxGeometry(2, 1, 3), new THREE.MeshBasicMaterial()));
          return {
            scene: s,
            scenes: [s],
            animations: [],
            cameras: [],
            asset: {},
            parser: {} as GLTF['parser'],
            userData: {},
          };
        },
      });

      assert.equal(fetchedMagic, 'glTF', `${entry.id} must fetch valid glTF binary`);
      assert.ok(fetchedBytes > 100_000, `${entry.id} GLB size unexpectedly small`);
      assert.ok(phases.has('fetching') && phases.has('decoding') && phases.has('normalizing'));
      loaded.dispose();
    }

    for (const dracoFile of ['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js']) {
      const dracoRes = await globalThis.fetch(`http://127.0.0.1:${port}/draco/${dracoFile}`);
      assert.equal(dracoRes.status, 200, `Expected 200 for /draco/${dracoFile}`);
    }
  } finally {
    loader.dispose();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
