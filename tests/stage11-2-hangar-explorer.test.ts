import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AIRCRAFT_CATALOGUE,
  getAircraftById,
  isAircraftModelVerifiedReady,
  isAircraftPhotoVerifiedReady,
} from '../src/data/aircraftCatalogue';
import {
  AIRCRAFT_CAMERA_PRESETS,
  createAircraftHangarViewport,
} from '../src/lib/three/aircraftHangarScene';

const ROOT = process.cwd();

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(ROOT, relPath), 'utf-8');
}

test('ViewId includes aircraft-hangar while preserving all existing student and admin routes', () => {
  const typesSrc = readProjectFile('src/types/aerolearn.ts');
  assert.match(typesSrc, /'aircraft-hangar'/);

  const preservedViews = [
    'dashboard',
    'chapter-notes',
    'engine-lab',
    'problem-solving',
    'quiz-centre',
    'engine-inspection',
    'repair-bay',
    'weakness-analysis',
    'leaderboard',
    'friends',
    'ai-assistant',
    'certificates',
    'my-progress',
    'study-planner',
    'flashcards-glossary',
    'forum',
    'settings',
    'admin-panel',
    'admin-portal',
  ];
  for (const view of preservedViews) {
    assert.ok(typesSrc.includes(`'${view}'`), `Preserved ViewId '${view}' must remain intact`);
  }
});

test('3D Labs & Sims navigation features single Aircraft Hangar access button on desktop & mobile', () => {
  const appSrc = readProjectFile('src/App.tsx');
  const navItemSrc = readProjectFile('src/components/ui/NavItem.tsx');
  const visualsSrc = readProjectFile('src/components/ui/SidebarCardVisuals.tsx');

  // Registered once in navItems under '3D Labs & Sims'
  const navEntryMatches = appSrc.match(/id:\s*'aircraft-hangar',\s*label:\s*'Aircraft Hangar'/g) ?? [];
  assert.equal(navEntryMatches.length, 1, 'Aircraft Hangar must not have duplicate navItems entries');
  assert.match(
    appSrc,
    /\{\s*id:\s*'aircraft-hangar',\s*label:\s*'Aircraft Hangar',\s*group:\s*'3D Labs & Sims'/
  );
  assert.match(appSrc, /subtitle:\s*'360° Explorer'/);
  assert.match(
    appSrc,
    /description:\s*'Discover, view and explore different aircraft through an interactive aviation experience\.'/
  );
  assert.match(appSrc, /bgImage:\s*HANGAR_HERO_IMG/);
  assert.match(appSrc, /<Plane className="w-4 h-4" \/>/);
  assert.match(appSrc, /getSidebarCardDesign\('aircraft-hangar'\)/);

  // Desktop sidebar & mobile drawer both render visibleNavItems via reusable AeroNavItem cards
  assert.match(appSrc, /aria-label="Academy navigation"/);
  assert.match(appSrc, /aria-label="Mobile drawer navigation"/);
  assert.equal((appSrc.match(/<AeroNavItem[\s\S]*?bgImage=\{item\.bgImage\}/g) ?? []).length, 2);

  // AeroNavItem renders bgImage, visual, icon, label, subtitle, and description; SidebarCardVisuals defines aircraft-hangar
  assert.match(navItemSrc, /src=\{bgImage\}/);
  assert.match(navItemSrc, /\{visual\}/);
  assert.match(navItemSrc, /\{label\}/);
  assert.match(navItemSrc, /\{subtitle\}/);
  assert.match(navItemSrc, /\{description\}/);
  assert.match(visualsSrc, /'aircraft-hangar':\s*\{[\s\S]*?visualKey:\s*'hangar-360-orbit-ring'/);

  // Renders AircraftHangarView without touching EngineLabView or RepairBayView
  assert.match(appSrc, /activeView === 'aircraft-hangar'[\s\S]*?<AircraftHangarView/);
  assert.match(appSrc, /activeView === 'engine-lab'[\s\S]*?<EngineLabView/);
  assert.match(appSrc, /activeView === 'repair-bay'[\s\S]*?<RepairBayView/);

  // Dashboard quick-access card also links to Aircraft Hangar without duplicating pages
  const dashboardSrc = readProjectFile('src/components/DashboardView.tsx');
  assert.match(dashboardSrc, /id:\s*'aircraft-hangar',\s*title:\s*'Aircraft Hangar'/);
  assert.match(dashboardSrc, /subtitle:\s*'Explore 360°'/);
});

test('AircraftHangarView exposes all 15 aircraft, verified exterior photos, availability badges & explorer transition', () => {
  const hangarSrc = readProjectFile('src/components/aircraft/AircraftHangarView.tsx');

  assert.match(hangarSrc, /AIRCRAFT_CATALOGUE/);
  assert.match(hangarSrc, /getAircraftByCategory/);
  assert.match(hangarSrc, /getAssetVerificationSummary/);
  assert.match(hangarSrc, /isAircraftModelVerifiedReady/);
  assert.match(hangarSrc, /isAircraftPhotoVerifiedReady/);
  assert.match(hangarSrc, /Commercial Aircraft/);
  assert.match(hangarSrc, /Military Aircraft/);
  assert.match(hangarSrc, /General Aviation/);
  assert.match(hangarSrc, /Helicopters/);
  assert.match(hangarSrc, /Explore 360°/);
  assert.match(hangarSrc, /<AircraftExplorerView/);
  assert.equal(AIRCRAFT_CATALOGUE.length, 15);
  assert.equal(AIRCRAFT_CATALOGUE.filter(isAircraftModelVerifiedReady).length, 15);
  assert.equal(AIRCRAFT_CATALOGUE.filter(isAircraftPhotoVerifiedReady).length, 15);
});

test('AircraftExplorerView and aircraftHangarScene enforce verification gate, 360° orbit UX, 5 camera presets & Photo/3D toggle', async () => {
  const explorerSrc = readProjectFile('src/components/aircraft/AircraftExplorerView.tsx');
  const placeholderSrc = readProjectFile('src/components/aircraft/AircraftPlaceholderCard.tsx');
  const sceneSrc = readProjectFile('src/lib/three/aircraftHangarScene.ts');

  // Strict gate & Photo/3D View switching
  assert.match(explorerSrc, /isAircraftModelVerifiedReady\(aircraft\)/);
  assert.match(explorerSrc, /!modelVerified \? \(\s*<AircraftPlaceholderCard/);
  assert.match(explorerSrc, /Back to Hangar/);
  assert.match(explorerSrc, /3D View/);
  assert.match(explorerSrc, /Photo View/);
  assert.match(explorerSrc, /Reset Camera/);
  assert.match(explorerSrc, /controllerRef\.current\?\.zoomBy/);
  assert.match(explorerSrc, /controllerRef\.current\?\.rotateBy/);
  assert.match(explorerSrc, /controllerRef\.current\?\.cancelLoading\(\)/);
  assert.match(explorerSrc, /controller\.dispose\(\)/);
  assert.match(explorerSrc, /touch-none/);
  assert.match(placeholderSrc, /3D Inspection Unavailable/);
  assert.match(placeholderSrc, /photoAttribution/);

  // Scene controller configures 360° orbit, zoom, polar clamps, manual-start cancel, damped transitions, and clean disposal
  assert.match(sceneSrc, /OrbitControls/);
  assert.match(sceneSrc, /controls\.minDistance/);
  assert.match(sceneSrc, /controls\.maxDistance/);
  assert.match(sceneSrc, /controls\.minPolarAngle/);
  assert.match(sceneSrc, /controls\.maxPolarAngle/);
  assert.match(sceneSrc, /controls\.autoRotate = false/);
  assert.match(sceneSrc, /THREE\.MathUtils\.damp/);
  assert.match(sceneSrc, /controls\.addEventListener\('start', onControlsStart\)/);
  assert.match(sceneSrc, /attachContextLossHandlers/);
  assert.match(sceneSrc, /createProtectedWebGLRenderer/);
  assert.match(sceneSrc, /AircraftAssetLoader/);
  assert.match(sceneSrc, /disposeThreeObject/);

  assert.equal(AIRCRAFT_CAMERA_PRESETS.length, 5);
  assert.deepEqual(
    AIRCRAFT_CAMERA_PRESETS.map((p) => p.id),
    ['front', 'side', 'rear', 'top', 'isometric']
  );
  assert.deepEqual(
    AIRCRAFT_CAMERA_PRESETS.map((p) => p.label),
    ['Front View', 'Side View', 'Rear View', 'Top View', 'Isometric View']
  );

  // In headless Node (no WebGL), createAircraftHangarViewport degrades gracefully without throwing
  const statuses: string[] = [];
  const controller = createAircraftHangarViewport({} as HTMLElement, {
    onStatusChange: (s) => statuses.push(s),
  });
  assert.deepEqual(statuses, ['webgl-unavailable']);
  const verified747 = getAircraftById('boeing-747')!;
  const pendingClone = {
    ...verified747,
    assetProvenance: {
      ...verified747.assetProvenance,
      modelVerificationStatus: 'pending_asset' as const,
      modelAvailabilityStatus: 'placeholder_only' as const,
      modelPath: null,
    },
  };
  await controller.loadAircraft(pendingClone);
  assert.deepEqual(statuses, ['webgl-unavailable', 'placeholder']);
  await controller.loadAircraft(getAircraftById('boeing-737')!);
  assert.deepEqual(statuses, ['webgl-unavailable', 'placeholder', 'webgl-unavailable']);
  controller.dispose();
});

test('Stage 11.2 adheres to zero-AI-asset policy and leaves out-of-scope modules untouched', () => {
  const hangarSrc = readProjectFile('src/components/aircraft/AircraftHangarView.tsx');
  const explorerSrc = readProjectFile('src/components/aircraft/AircraftExplorerView.tsx');
  const sceneSrc = readProjectFile('src/lib/three/aircraftHangarScene.ts');

  // No AI image generation calls or data:image fakes inside Stage 11.2 aircraft modules
  for (const src of [hangarSrc, explorerSrc, sceneSrc]) {
    assert.doesNotMatch(src, /generateImages|imagen-|gemini-.*image/i);
    assert.doesNotMatch(src, /data:image\//i);
  }

  // Stage 11.3 / 11.4 features must NOT be started yet
  assert.equal(fs.existsSync(path.resolve(ROOT, 'src/components/aircraft/FlightSimulatorView.tsx')), false);
});
