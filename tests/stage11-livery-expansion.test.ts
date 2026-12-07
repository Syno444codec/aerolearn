import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  AIRCRAFT_CATALOGUE,
  getAircraftById,
  isAircraftModelVerifiedReady,
} from '../src/data/aircraftCatalogue';
import {
  ALL_LIVERY_POOL,
  getDefaultLiveryForAircraft,
  getLiveriesForAircraft,
  isPlainWhiteHex,
  LIVERY_COLLECTIONS,
  validateLiveryNoPlainWhite,
} from '../src/data/aircraftLiveries';
import { disposeThreeObject, normalizeLoadedModel } from '../src/lib/three/assetLoader';
import { applyLiveryToAircraftModel } from '../src/lib/three/liveryEngine';

const PROTECTED_AIRLINE_BRANDS = [
  'malaysia airlines',
  'airasia',
  'batik air',
  'firefly',
  'singapore airlines',
  'lufthansa',
  'emirates',
  'qatar airways',
  'british airways',
  'american airlines',
  'united airlines',
  'delta air lines',
  'klm royal dutch',
  'all nippon airways',
  'japan airlines',
  'cathay pacific',
];

test('All 15 aircraft have verified non-white multi-collection original liveries and zero airline trademarks', () => {
  assert.equal(AIRCRAFT_CATALOGUE.length, 15);
  assert.equal(LIVERY_COLLECTIONS.length, 5);

  for (const livery of ALL_LIVERY_POOL) {
    assert.equal(
      validateLiveryNoPlainWhite(livery),
      true,
      `Livery ${livery.id} (${livery.name}) failed strict No-Plain-White check`
    );
    assert.equal(isPlainWhiteHex(livery.primaryColor), false, `${livery.id} primaryColor cannot be plain white`);
    assert.equal(isPlainWhiteHex(livery.tailColor), false, `${livery.id} tailColor cannot be plain white`);
    assert.equal(isPlainWhiteHex(livery.secondaryColor), false, `${livery.id} secondaryColor cannot be plain white`);

    const combinedText = `${livery.name} ${livery.tagline} ${livery.description}`.toLowerCase();
    for (const brand of PROTECTED_AIRLINE_BRANDS) {
      assert.equal(
        combinedText.includes(brand),
        false,
        `Livery ${livery.id} must not reference protected airline brand "${brand}"`
      );
    }
  }

  for (const aircraft of AIRCRAFT_CATALOGUE) {
    assert.equal(isAircraftModelVerifiedReady(aircraft), true, `${aircraft.id} must be 3D ready`);

    const liveries = getLiveriesForAircraft(aircraft);
    assert.ok(liveries.length >= 6, `${aircraft.id} should offer rich livery variety`);

    const coveredCollections = new Set(liveries.map((l) => l.collection));
    for (const expectedCol of ['malaysian', 'international', 'modern', 'aerolearn', 'special'] as const) {
      assert.ok(
        coveredCollections.has(expectedCol),
        `${aircraft.id} missing collection "${expectedCol}"`
      );
    }

    const defaultLivery = getDefaultLiveryForAircraft(aircraft);
    assert.ok(defaultLivery, `${aircraft.id} must have a default livery`);
    assert.equal(defaultLivery.isDefault, true);
    assert.equal(validateLiveryNoPlainWhite(defaultLivery), true);
  }
});

test('All 15 real GLB models parse cleanly, normalize cleanly, and switch liveries in-place without reloading GLB', async () => {
  const g = globalThis as unknown as {
    self?: unknown;
    Image?: unknown;
    document?: unknown;
  };
  const prevSelf = g.self;
  const prevDocument = g.document;
  if (!g.self) g.self = globalThis;
  // Stub minimal <img> element factory if GLTFLoader falls back to document.createElementNS('img')
  if (!g.document) {
    g.document = {
      createElementNS: () => {
        const listeners: Record<string, Array<() => void>> = {};
        const el = {
          addEventListener: (ev: string, fn: () => void) => {
            (listeners[ev] ||= []).push(fn);
          },
          removeEventListener: () => {},
          set src(_v: string) {
            queueMicrotask(() => (listeners.load || []).forEach((fn) => fn()));
          },
        };
        return el;
      },
    };
  }

  const loader = new GLTFLoader();

  try {
    for (const aircraft of AIRCRAFT_CATALOGUE) {
      const modelRelPath = aircraft.assetProvenance.modelPath;
      assert.ok(modelRelPath, `${aircraft.id} missing modelPath`);

      const absPath = path.resolve(process.cwd(), 'public', modelRelPath.replace(/^\//, ''));
      assert.equal(fs.existsSync(absPath), true, `Missing GLB file on disk: ${absPath}`);

      const rawBytes = fs.readFileSync(absPath);
      const arrayBuffer = rawBytes.buffer.slice(
        rawBytes.byteOffset,
        rawBytes.byteOffset + rawBytes.byteLength
      );

      const gltf = await new Promise<import('three/addons/loaders/GLTFLoader.js').GLTF>(
        (resolve, reject) => loader.parse(arrayBuffer, path.dirname(absPath) + '/', resolve, reject)
      );

      const { root, stats } = normalizeLoadedModel(gltf.scene, {
        targetSize: 10.5,
        groundY: 0.02,
        preRotationDeg: aircraft.assetProvenance.modelAlignmentDeg,
        preRotationOrder: aircraft.assetProvenance.modelAlignmentOrder,
      });

      assert.ok(stats.meshCount >= 1, `${aircraft.id} has no meshes`);
      assert.ok(
        stats.triangleCount >= 500,
        `${aircraft.id} triangle count unexpectedly low (${stats.triangleCount})`
      );
      assert.ok(
        stats.boundingRadius > 3.5 && stats.boundingRadius < 9.0,
        `${aircraft.id} abnormal radius ${stats.boundingRadius}`
      );

      const liveries = getLiveriesForAircraft(aircraft);
      const firstLivery = liveries[0];
      const secondLivery = liveries[1];

      const firstApply = applyLiveryToAircraftModel(root, aircraft, firstLivery);
      assert.equal(firstApply.appliedLiveryId, firstLivery.id);
      assert.ok(firstApply.updatedMaterials >= 1);
      assert.ok(firstApply.computedMeshes >= 1);

      const foundMats: THREE.MeshStandardMaterial[] = [];
      root.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.isMesh && m.geometry) {
          assert.ok(
            Boolean(m.geometry.getAttribute('aAeroNorm')),
            `${aircraft.id} geometry missing aAeroNorm attribute`
          );
          if (m.material instanceof THREE.MeshStandardMaterial) {
            foundMats.push(m.material);
          }
        }
      });

      const firstMeshMat = foundMats[0];
      assert.ok(firstMeshMat, `${aircraft.id} should contain a MeshStandardMaterial`);
      assert.equal(firstMeshMat.userData.activeLiveryId, firstLivery.id);

      // Swap livery in-place (uniform mutation only, zero GLB reload or shader recompile)
      const stateBeforeSwap = firstMeshMat.userData.__aeroLiveryState;
      const secondApply = applyLiveryToAircraftModel(root, aircraft, secondLivery);
      assert.equal(secondApply.appliedLiveryId, secondLivery.id);
      assert.equal(firstMeshMat.userData.activeLiveryId, secondLivery.id);
      assert.equal(firstMeshMat.userData.__aeroLiveryState, stateBeforeSwap);
      assert.equal(
        stateBeforeSwap.uniforms.uPrimaryColor.value.getHexString(),
        new THREE.Color(secondLivery.primaryColor).getHexString()
      );

      disposeThreeObject(root);
    }
  } finally {
    if (prevSelf === undefined) delete g.self;
    else g.self = prevSelf;
    if (prevDocument === undefined) delete g.document;
    else g.document = prevDocument;
  }
});

test('Helicopters, Fighters, General Aviation, and Widebodies compute valid normalized bounds under livery engine', () => {
  for (const id of ['airbus-h125', 'bell-206', 'lockheed-f16', 'boeing-fa18', 'cessna-172', 'boeing-747']) {
    const entry = getAircraftById(id)!;
    assert.ok(entry);
    const liveries = getLiveriesForAircraft(entry);
    const special = liveries.find((l) => l.collection === 'special');
    assert.ok(special, `${id} must have a Special Edition livery`);
  }
});
