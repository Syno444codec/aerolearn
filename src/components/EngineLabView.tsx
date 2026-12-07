import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  HelpCircle,
  Layers,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Play,
  Pause,
} from 'lucide-react';
import { ENGINE_MODELS } from '../data/curriculum';
import {
  buildEngineProcessVisuals,
  ENGINE_PROCESS_SPECS,
  RepairEngineType,
} from '../lib/repairBayScene';
import { buildProceduralComponentMesh } from '../lib/three/engineComponents';
import { EngineCategory, EngineModelSpec } from '../types/aerolearn';
import { aeroAudio } from '../lib/audio';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AERO_MOTION } from '../design-system/tokens';
import {
  AeroButton,
  AeroIconButton,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroReveal,
  AeroSectionHeader,
  AeroTabs,
} from './ui';

function categoryToProcessType(cat: EngineCategory): RepairEngineType {
  if (cat === 'Turbojet Engine') return 'turbojet';
  if (cat === 'Turboprop Engine') return 'turboprop';
  if (cat === 'Turboshaft Engine') return 'turboshaft';
  if (cat === 'Piston Aircraft Engine') return 'piston';
  return 'turbofan';
}

interface EngineLabViewProps {
  bookmarkedComponents: string[];
  onToggleBookmarkComponent: (compId: string) => void;
  onAwardLabXp?: (label: string) => void;
  initialEngineId?: string;
}

const CATEGORIES: ('All' | EngineCategory)[] = [
  'All',
  'Turbofan Engine',
  'Turbojet Engine',
  'Turboprop Engine',
  'Turboshaft Engine',
  'Piston Aircraft Engine',
];

const _vec3 = new THREE.Vector3();

export const EngineLabView: React.FC<EngineLabViewProps> = ({
  bookmarkedComponents,
  onToggleBookmarkComponent,
  onAwardLabXp,
  initialEngineId,
}) => {
  const initialEngine =
    (initialEngineId ? ENGINE_MODELS.find((e) => e.id === initialEngineId) : undefined) ||
    ENGINE_MODELS[0];
  const [selectedCategory, setSelectedCategory] = useState<'All' | EngineCategory>('All');
  const [selectedEngineId, setSelectedEngineId] = useState<string>(initialEngine.id);
  const [selectedComponentId, setSelectedComponentId] = useState<string>(
    initialEngine.components[0].id
  );

  useEffect(() => {
    if (!initialEngineId) return;
    const matched = ENGINE_MODELS.find((e) => e.id === initialEngineId);
    if (matched) {
      setSelectedCategory('All');
      setSelectedEngineId(matched.id);
      setSelectedComponentId(matched.components[0].id);
      setHiddenComponents({});
      setExplodeFactor(0);
      setExplodedToggle(false);
      setDetachingComponentId(null);
      setTestMode(false);
      setTestTargetId(null);
      setTestFeedback(null);
    }
  }, [initialEngineId]);
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [explodedToggle, setExplodedToggle] = useState<boolean>(false);
  const [detachingComponentId, setDetachingComponentId] = useState<string | null>(null);
  const [sectionView, setSectionView] = useState<boolean>(false);
  const [isSpinning, setIsSpinning] = useState<boolean>(true);
  const [hiddenComponents, setHiddenComponents] = useState<Record<string, boolean>>({});
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [showProcessFlow, setShowProcessFlow] = useState<boolean>(true);
  const [processStageIndex, setProcessStageIndex] = useState<number>(0);
  const [processAutoCycle, setProcessAutoCycle] = useState<boolean>(true);
  const [testMode, setTestMode] = useState<boolean>(false);
  const [testTargetId, setTestTargetId] = useState<string | null>(null);
  const [testFeedback, setTestFeedback] = useState<{ correct: boolean; message: string } | null>(
    null
  );

  const filteredEngines = useMemo(
    () =>
      selectedCategory === 'All'
        ? ENGINE_MODELS
        : ENGINE_MODELS.filter((e) => e.category === selectedCategory),
    [selectedCategory]
  );

  const activeEngine = useMemo(
    () => ENGINE_MODELS.find((e) => e.id === selectedEngineId) || ENGINE_MODELS[0],
    [selectedEngineId]
  );

  const activeProcessType = useMemo(
    () => categoryToProcessType(activeEngine.category),
    [activeEngine.category]
  );
  const activeProcess = ENGINE_PROCESS_SPECS[activeProcessType];

  const activeComponent = useMemo(
    () =>
      activeEngine.components.find((c) => c.id === selectedComponentId) ||
      activeEngine.components[0],
    [activeEngine, selectedComponentId]
  );

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const explodeTargetRef = useRef<number>(explodeFactor);
  const isSpinningRef = useRef<boolean>(isSpinning);
  const selectedComponentRef = useRef<string>(selectedComponentId);
  const testModeRef = useRef<boolean>(testMode);
  const testTargetRef = useRef<string | null>(testTargetId);
  const showProcessFlowRef = useRef<boolean>(showProcessFlow);
  const processStageIndexRef = useRef<number>(processStageIndex);

  explodeTargetRef.current = explodeFactor;
  isSpinningRef.current = isSpinning;
  selectedComponentRef.current = selectedComponentId;
  testModeRef.current = testMode;
  testTargetRef.current = testTargetId;
  showProcessFlowRef.current = showProcessFlow;
  processStageIndexRef.current = processStageIndex;

  useEffect(() => {
    if (!showProcessFlow || !processAutoCycle) return;
    const timer = window.setInterval(() => {
      setProcessStageIndex((idx) => (idx + 1) % 4);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [showProcessFlow, processAutoCycle]);

  const toggleExplodedView = () => {
    const next = !explodedToggle;
    aeroAudio.playAviationSound(next ? 'accel' : 'idle');
    setExplodedToggle(next);
    setExplodeFactor(next ? 1 : 0);
  };

  useEffect(() => {
    if (!explodedToggle && explodeFactor === 0) {
      setDetachingComponentId(null);
      return;
    }
    const timers: number[] = [];
    activeEngine.components.forEach((comp, idx) => {
      const t = window.setTimeout(() => {
        setDetachingComponentId(comp.id);
      }, idx * 240);
      timers.push(t);
    });
    const clearTimer = window.setTimeout(() => {
      setDetachingComponentId(null);
    }, activeEngine.components.length * 240 + 450);
    timers.push(clearTimer);
    return () => timers.forEach((t) => clearTimeout(t));
  }, [explodedToggle, activeEngine]);

  const handleSelectEngine = (engine: EngineModelSpec) => {
    aeroAudio.playAviationSound('spoolup');
    setSelectedEngineId(engine.id);
    setSelectedComponentId(engine.components[0].id);
    setHiddenComponents({});
    setExplodeFactor(0);
    setExplodedToggle(false);
    setDetachingComponentId(null);
    setTestMode(false);
    setTestTargetId(null);
    setTestFeedback(null);
  };

  const handleComponentPick = (compId: string) => {
    if (testModeRef.current && testTargetRef.current) {
      const targetComp = activeEngine.components.find((c) => c.id === testTargetRef.current);
      const pickedComp = activeEngine.components.find((c) => c.id === compId);
      if (compId === testTargetRef.current) {
        aeroAudio.playUiSound('quizCorrect');
        testTargetRef.current = null;
        setTestTargetId(null);
        setTestFeedback({
          correct: true,
          message: `Correct! You identified the ${targetComp?.name}. Click "Test Yourself" for another challenge.`,
        });
        onAwardLabXp?.(`3D Lab Identification: ${targetComp?.name}`);
      } else {
        aeroAudio.playUiSound('quizWrong');
        setTestFeedback({
          correct: false,
          message: `You clicked ${pickedComp?.name || 'another part'}. Locate the ${targetComp?.name}.`,
        });
      }
    } else {
      aeroAudio.playAviationSound('scanHotspot');
    }
    setSelectedComponentId(compId);
  };

  const handlePickRef = useRef(handleComponentPick);
  handlePickRef.current = handleComponentPick;

  const startTestYourself = () => {
    aeroAudio.playUiSound('quizStart');
    const randomComp =
      activeEngine.components[Math.floor(Math.random() * activeEngine.components.length)];
    setTestMode(true);
    setTestTargetId(randomComp.id);
    setTestFeedback(null);
  };

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1628);
    scene.fog = new THREE.FogExp2(0x0b1628, 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(3.2, 2.2, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // 3-Point Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.1);
    keyLight.position.set(5, 7, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    // Hangar Floor Grid & Ground Contact Plane
    const grid = new THREE.GridHelper(16, 24, 0x1e3a5f, 0x152744);
    grid.position.y = -1.65;
    scene.add(grid);

    const groundGeo = new THREE.CircleGeometry(4.5, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x091221,
      roughness: 0.9,
      metalness: 0.1,
      transparent: true,
      opacity: 0.85,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = -1.67;
    ground.receiveShadow = true;
    scene.add(ground);

    // Build procedural assembly for current engine
    const engineGroup = new THREE.Group();
    const componentGroups: Record<
      string,
      { group: THREE.Group; offset: [number, number, number]; currentExplode: number }
    > = {};

    activeEngine.components.forEach((comp) => {
      const compGroup = buildProceduralComponentMesh(comp, activeEngine, sectionView);
      compGroup.visible = !hiddenComponents[comp.id];
      engineGroup.add(compGroup);
      componentGroups[comp.id] = {
        group: compGroup,
        offset: comp.explodeOffset,
        currentExplode: explodeTargetRef.current,
      };
    });
    scene.add(engineGroup);

    const processHandles = buildEngineProcessVisuals(categoryToProcessType(activeEngine.category), 0);
    processHandles.root.visible = showProcessFlowRef.current;
    scene.add(processHandles.root);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 2.4;
    controls.maxDistance = 12;
    controls.target.set(0, 0, 0);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const intersects = raycaster.intersectObjects(engineGroup.children, true);
      if (intersects.length > 0) {
        const hitId = intersects[0].object.userData.componentId as string | undefined;
        if (hitId) {
          handlePickRef.current(hitId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let elapsed = 0;

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;
      controls.update();

      const targetExp = explodeTargetRef.current;
      const activeId = selectedComponentRef.current;

      Object.entries(componentGroups).forEach(([id, entry]) => {
        entry.currentExplode = THREE.MathUtils.damp(entry.currentExplode, targetExp, 6, dt);
        _vec3.set(
          entry.offset[0] * entry.currentExplode,
          entry.offset[1] * entry.currentExplode,
          entry.offset[2] * entry.currentExplode
        );
        entry.group.position.copy(_vec3);

        if (isSpinningRef.current && entry.group.userData.spinAxis === 'x') {
          entry.group.rotation.x += dt * (showProcessFlowRef.current ? 3.4 : 1.4);
        }

        const isSel = id === activeId;
        entry.group.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (mat && mat.emissive && mat.color.getHex() !== 0xea580c) {
              mat.emissive.setHex(isSel ? 0x0284c7 : 0x000000);
              mat.emissiveIntensity = isSel ? 0.35 : 0;
            }
          }
        });
      });

      processHandles.root.visible = showProcessFlowRef.current;
      if (showProcessFlowRef.current) {
        processHandles.update(dt, elapsed, processStageIndexRef.current);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      [engineGroup, processHandles.root].forEach((grp) => {
        grp.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh || (obj as THREE.Points).isPoints) {
            mesh.geometry?.dispose();
            if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
            else mesh.material?.dispose();
          }
        });
      });
      renderer.dispose();
    };
  }, [activeEngine, sectionView, hiddenComponents]);

  const prefersReducedMotion = useReducedMotion();

  const toggleHideComponent = (id: string) => {
    aeroAudio.playUiSound('click');
    setHiddenComponents((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Engine Category Filter */}
      <AeroPageHeader
        theme="activities"
        eyebrow="3D Propulsion Hangar"
        title="Interactive 3D Aircraft Engine Lab"
        description="Rotate, zoom, inspect cross-sections, explode assemblies, and select individual propulsion modules."
      />

      <AeroTabs
        ariaLabel="Engine category filter"
        value={selectedCategory}
        onChange={setSelectedCategory}
        items={CATEGORIES.map((cat) => ({
          id: cat,
          label: cat === 'All' ? 'All Engines' : cat.replace(' Engine', ''),
        }))}
      />

      {/* Engine Model Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {filteredEngines.map((eng) => {
          const isActive = eng.id === activeEngine.id;
          return (
            <button
              key={eng.id}
              type="button"
              onClick={() => handleSelectEngine(eng)}
              className={`text-left p-3.5 rounded-[var(--aero-radius-lg)] border aero-transition aero-focus-ring cursor-pointer ${
                isActive
                  ? 'bg-[#0B192C] aero-blueprint-grid text-white border-[#0284C7] shadow-[var(--aero-shadow-glow-cyan)]'
                  : 'bg-[var(--aero-surface)] text-[var(--aero-text-primary)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)]'
              }`}
            >
              <div
                className={`text-xs font-medium ${
                  isActive ? 'text-sky-300' : 'text-[var(--aero-text-muted)]'
                }`}
              >
                {eng.category}
              </div>
              <div className="font-display font-semibold text-sm mt-0.5 truncate">{eng.name}</div>
              <div
                className={`text-xs mt-1 font-mono tabular-nums ${
                  isActive ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'
                }`}
              >
                {eng.thrustOrPower}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split: 3D Viewport (Left) + Component Inspector (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left: 3D Interactive Stage */}
        <div className="xl:col-span-8 flex flex-col gap-4">
          <div className="relative rounded-[var(--aero-radius-xl)] overflow-hidden border border-[#1E3352] bg-[#06101E] engine-stage-box flex flex-col shadow-[var(--aero-shadow-md)]">
            {/* Solid Top Telemetry Header (No backdrop-filter over WebGL) */}
            <div className="relative z-10 flex items-center justify-between px-4 py-2.5 sm:py-3 bg-[#0B192C] border-b border-[#1E3352]">
              <div className="min-w-0">
                <div className="font-display text-sm font-semibold text-white truncate">
                  {activeEngine.name} — {activeEngine.manufacturer}
                </div>
                <div className="text-xs text-slate-400 font-mono tabular-nums truncate">
                  {activeEngine.glbNote} · BPR {activeEngine.bypassRatio}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={startTestYourself}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-500 text-slate-950 rounded-[var(--aero-radius-md)] hover:bg-amber-400 aero-transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Test Yourself
                </button>
              </div>
            </div>

            {/* Test Yourself Banner if active */}
            <AeroReveal show={Boolean(testMode && testTargetId)} yOffset={-6}>
              {testMode && testTargetId && (
                <div className="relative z-10 px-4 py-2.5 bg-amber-950 border-b border-amber-700/60 flex items-center justify-between gap-4">
                  <div className="text-xs text-amber-100">
                    <span className="font-semibold text-amber-300">Identification Challenge:</span>{' '}
                    Click directly on the{' '}
                    <span className="font-semibold underline">
                      {activeEngine.components.find((c) => c.id === testTargetId)?.name}
                    </span>{' '}
                    in the 3D engine model.
                    {testFeedback && (
                      <span
                        className={`ml-2 font-medium ${
                          testFeedback.correct ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {testFeedback.message}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      aeroAudio.playUiSound('click');
                      setTestMode(false);
                      setTestFeedback(null);
                    }}
                    className="text-xs text-amber-200 hover:text-white underline shrink-0 cursor-pointer"
                  >
                    Exit Quiz
                  </button>
                </div>
              )}
            </AeroReveal>

            {/* Isolated WebGL Canvas Mount */}
            <div
              ref={canvasMountRef}
              className="w-full flex-1 min-h-[240px] sm:min-h-[400px] touch-none cursor-grab active:cursor-grabbing"
            />

            {/* Collapsible Bottom Control Dock (Solid dark surface, no backdrop-filter) */}
            <div className="relative z-10 flex flex-col items-center">
              <button
                type="button"
                onClick={() => {
                  aeroAudio.playUiSound('click');
                  setDockCollapsed((c) => !c);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-slate-300 bg-[#0F2138] border border-b-0 border-[#1E3352] rounded-t-[var(--aero-radius-md)] hover:text-white cursor-pointer"
              >
                {dockCollapsed ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
                {dockCollapsed ? 'Show Controls' : 'Hide Controls'}
              </button>

              <AnimatePresence initial={false}>
                {!dockCollapsed && (
                  <motion.div
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                    animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.08 }
                        : { duration: 0.18, ease: AERO_MOTION.easings.settle }
                    }
                    className="w-full bg-[#0F2138] border-t border-[#1E3352] px-4 py-3 flex flex-wrap items-center justify-between gap-4"
                  >
                    {/* Exploded Toggle + Fine Slider */}
                    <div className="flex items-center gap-3 min-w-[260px]">
                      <button
                        type="button"
                        onClick={toggleExplodedView}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] border aero-transition whitespace-nowrap shrink-0 cursor-pointer ${
                          explodedToggle || explodeFactor > 0.1
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-[#172E4D] text-slate-200 border-[#2C4870] hover:bg-[#1E3A5F]'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        {explodedToggle ? 'Assemble View' : 'Exploded View'}
                      </button>
                      <input
                        id="explode-slider"
                        aria-label="Exploded View Separation"
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={explodeFactor}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setExplodeFactor(val);
                          setExplodedToggle(val > 0.15);
                        }}
                        onPointerUp={() =>
                          aeroAudio.playAviationSound(explodeFactor > 0.15 ? 'accel' : 'idle')
                        }
                        onKeyUp={(e) => {
                          if (
                            [
                              'ArrowLeft',
                              'ArrowRight',
                              'ArrowUp',
                              'ArrowDown',
                              'Home',
                              'End',
                            ].includes(e.key)
                          ) {
                            aeroAudio.playAviationSound(explodeFactor > 0.15 ? 'accel' : 'idle');
                          }
                        }}
                        className="w-24 accent-amber-400 cursor-pointer"
                      />
                      <span className="font-mono tabular-nums text-xs text-slate-300">
                        {Math.round(explodeFactor * 100)}%
                      </span>
                    </div>

                    {/* Action Toggles */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          aeroAudio.playUiSound('tab');
                          setShowProcessFlow((p) => !p);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] border aero-transition whitespace-nowrap shrink-0 cursor-pointer ${
                          showProcessFlow
                            ? 'bg-orange-500 text-slate-950 border-orange-400'
                            : 'bg-[#172E4D] text-slate-200 border-[#2C4870] hover:bg-[#1E3A5F]'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        {showProcessFlow ? 'Process On' : 'Engine Process'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          aeroAudio.playAviationSound('rotateTick');
                          setSectionView((s) => !s);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] border aero-transition whitespace-nowrap shrink-0 cursor-pointer ${
                          sectionView
                            ? 'bg-[#0284C7] text-white border-[#38BDF8]'
                            : 'bg-[#172E4D] text-slate-200 border-[#2C4870] hover:bg-[#1E3A5F]'
                        }`}
                      >
                        <Scissors className="w-3.5 h-3.5" />
                        Section View
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const next = !isSpinning;
                          aeroAudio.playAviationSound(next ? 'spoolup' : 'shutdown');
                          setIsSpinning(next);
                        }}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] border aero-transition whitespace-nowrap shrink-0 cursor-pointer ${
                          isSpinning
                            ? 'bg-[#172E4D] text-emerald-300 border-[#2C4870]'
                            : 'bg-[#172E4D] text-slate-300 border-[#2C4870]'
                        }`}
                      >
                        {isSpinning ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        {isSpinning ? 'Pause Spool' : 'Run Spool'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          aeroAudio.playUiSound('click');
                          setExplodeFactor(0);
                          setExplodedToggle(false);
                          setDetachingComponentId(null);
                          setSectionView(false);
                          setHiddenComponents({});
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] bg-[#172E4D] text-slate-200 border border-[#2C4870] hover:bg-[#1E3A5F] aero-transition whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset Assembly
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Interactive 4-Stage Engine Process Cycle Breakdown */}
          <AeroReveal show={showProcessFlow} yOffset={6}>
            <AeroPanel variant="navy" padding="compact" className="space-y-3 aero-blueprint-grid">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                    How It Processes · {activeProcess.cycleName}
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">{activeProcess.summary}</p>
                </div>
                <AeroButton
                  variant="navy"
                  size="sm"
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setProcessAutoCycle((a) => !a);
                  }}
                  leftIcon={
                    processAutoCycle ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )
                  }
                >
                  {processAutoCycle ? 'Auto-Cycling' : 'Paused'}
                </AeroButton>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeProcess.stages.map((st, idx) => {
                  const isCur = idx === processStageIndex;
                  return (
                    <button
                      key={st.step}
                      type="button"
                      onClick={() => {
                        aeroAudio.playUiSound('card');
                        setProcessAutoCycle(false);
                        setProcessStageIndex(idx);
                      }}
                      className={`text-left p-2.5 rounded-[var(--aero-radius-lg)] border aero-transition cursor-pointer ${
                        isCur
                          ? 'bg-[#172E4D] border-cyan-400 ring-1 ring-cyan-400/50'
                          : 'bg-[#06101E]/70 border-[#1E3352] hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-sky-300 truncate">
                        {st.label}
                      </div>
                      <div className="text-[10px] font-mono tabular-nums text-amber-300 mt-0.5 truncate">
                        {st.metrics}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1 line-clamp-2">
                        {st.explanation}
                      </div>
                    </button>
                  );
                })}
              </div>
            </AeroPanel>
          </AeroReveal>

          {/* Bottom Component List Strip */}
          <AeroPanel padding="compact" className="space-y-3">
            <AeroSectionHeader
              title={`Engine Component Explorer (${activeEngine.components.length} Modules)`}
              actions={
                <span className="text-xs text-[var(--aero-text-muted)]">
                  {explodeFactor > 0.1
                    ? 'Detached · Select any module to inspect'
                    : 'Click to inspect · Toggle eye to hide/show sub-assemblies'}
                </span>
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {activeEngine.components.map((comp) => {
                const isSelected = comp.id === activeComponent.id;
                const isDetaching = comp.id === detachingComponentId;
                const isHidden = !!hiddenComponents[comp.id];
                return (
                  <div
                    key={comp.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[var(--aero-radius-md)] border text-xs aero-transition ${
                      isDetaching
                        ? 'bg-[var(--aero-warning-soft)] border-[var(--aero-warning)] text-[var(--aero-warning-text)] font-semibold'
                        : isSelected
                          ? 'bg-[var(--aero-info-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] font-medium'
                          : explodeFactor > 0.15
                            ? 'bg-[var(--aero-info-soft)]/50 border-[var(--aero-info-border)] text-[var(--aero-text-primary)]'
                            : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-border-strong)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleComponentPick(comp.id)}
                      className="flex-1 text-left truncate cursor-pointer"
                    >
                      {comp.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleHideComponent(comp.id)}
                      title={isHidden ? 'Show component' : 'Hide component'}
                      className="text-[var(--aero-text-muted)] hover:text-[var(--aero-text-primary)] p-1 cursor-pointer"
                    >
                      {isHidden ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </AeroPanel>
        </div>

        {/* Right: Component Details & Specifications */}
        <AeroPanel className="xl:col-span-4 flex flex-col justify-between gap-5">
          <motion.div
            key={activeComponent.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: AERO_MOTION.easings.settle }}
            className="space-y-5"
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--aero-border)]">
              <div className="min-w-0">
                <AeroMetadataLine
                  items={[activeEngine.name, activeComponent.partType.toUpperCase()]}
                  className="text-[var(--aero-accent-text)] font-medium"
                />
                <h2 className="font-display text-xl font-semibold text-[var(--aero-text-primary)] mt-1">
                  {activeComponent.name}
                </h2>
                <div className="text-xs text-[var(--aero-text-muted)] mt-1">
                  Location: {activeComponent.location}
                </div>
              </div>
              <AeroIconButton
                label="Bookmark 3D component"
                onClick={() => {
                  aeroAudio.playUiSound('success');
                  onToggleBookmarkComponent(activeComponent.id);
                }}
                className={
                  bookmarkedComponents.includes(activeComponent.id)
                    ? '!bg-[var(--aero-warning-soft)] !border-[var(--aero-warning-border)] !text-[var(--aero-warning)]'
                    : ''
                }
              >
                <Bookmark className="w-4 h-4" />
              </AeroIconButton>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[var(--aero-text-muted)] uppercase tracking-wider mb-1.5">
                Primary Function
              </h3>
              <p className="text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                {activeComponent.functionDesc}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[var(--aero-text-muted)] uppercase tracking-wider mb-1.5">
                Working Principle
              </h3>
              <p className="text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                {activeComponent.workingPrinciple}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-[var(--aero-text-muted)] uppercase tracking-wider mb-2">
                Main Characteristics
              </h3>
              <ul className="space-y-1.5">
                {activeComponent.characteristics.map((ch) => (
                  <li
                    key={ch}
                    className="flex items-start gap-2 text-sm text-[var(--aero-text-secondary)]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[var(--aero-secondary)] shrink-0 mt-0.5" />
                    <span>{ch}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)]">
              <h3 className="text-xs font-semibold text-[var(--aero-warning-text)] uppercase tracking-wider mb-1">
                Maintenance Considerations
              </h3>
              <p className="text-xs text-[var(--aero-warning-text)] leading-relaxed">
                {activeComponent.maintenanceConsiderations}
              </p>
            </div>
          </motion.div>

          <div className="pt-4 border-t border-[var(--aero-border)] text-xs text-[var(--aero-text-muted)] flex items-center justify-between">
            <span>Application: {activeEngine.application}</span>
            <span className="inline-flex items-center gap-1 text-[var(--aero-text-secondary)]">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Drag to orbit
            </span>
          </div>
        </AeroPanel>
      </div>
    </div>
  );
};
