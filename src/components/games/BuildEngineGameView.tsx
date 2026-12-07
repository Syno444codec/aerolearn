import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Box,
  CheckCircle2,
  Compass,
  Info,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  AssemblyValidationResult,
  BUILD_ENGINE_CHOICES,
  BuildEngineId,
  ENGINE_ASSEMBLY_PROFILES,
  getEngineComponentForProfile,
  validateEngineAssembly,
} from '../../data/phase2Games';
import { aeroAudio } from '../../lib/audio';
import { POWERPLANT_GAME_XP_REWARDS } from '../../lib/gamification';
import {
  buildEngineProcessVisuals,
  RepairEngineType,
} from '../../lib/repairBayScene';
import { buildProceduralComponentMesh } from '../../lib/three/engineComponents';
import { EngineCategory, PowerplantGameCompletionPayload } from '../../types/aerolearn';
import { PowerplantGameRecord } from '../../types/gamification';
import {
  AeroButton,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroProgressBar,
  AeroSectionHeader,
  AeroStatusBadge,
} from '../ui';

export interface BuildEngineGameViewProps {
  existingRecord?: PowerplantGameRecord;
  onCompleteGame: (payload: PowerplantGameCompletionPayload) => void;
  onBackToHub: () => void;
  onOpenChapter: (chapterId: string) => void;
}

function categoryToProcessType(cat: EngineCategory): RepairEngineType {
  if (cat === 'Turbojet Engine') return 'turbojet';
  if (cat === 'Turboprop Engine') return 'turboprop';
  if (cat === 'Turboshaft Engine') return 'turboshaft';
  if (cat === 'Piston Aircraft Engine') return 'piston';
  return 'turbofan';
}

export const BuildEngineGameView: React.FC<BuildEngineGameViewProps> = ({
  existingRecord,
  onCompleteGame,
  onBackToHub,
  onOpenChapter,
}) => {
  const [selectedEngineId, setSelectedEngineId] = useState<BuildEngineId>('cfm56-7b');
  const [guidedMode, setGuidedMode] = useState<boolean>(true);
  const [sectionCut, setSectionCut] = useState<boolean>(true);
  const [placedOrder, setPlacedOrder] = useState<string[]>([]);
  const [inspectedCompId, setInspectedCompId] = useState<string>('cfm-fan');
  const [validationResult, setValidationResult] = useState<AssemblyValidationResult | null>(null);
  const [spinSimActive, setSpinSimActive] = useState<boolean>(false);
  const [spinPhaseStep, setSpinPhaseStep] = useState<0 | 1 | 2 | 3>(0);
  const [webglUnavailable, setWebglUnavailable] = useState<boolean>(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneObjectsRef = useRef<{
    renderer?: THREE.WebGLRenderer;
    scene?: THREE.Scene;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    assemblyGroup?: THREE.Group;
    componentMeshMap: Map<string, THREE.Group>;
    processVisuals?: ReturnType<typeof buildEngineProcessVisuals>;
    animFrame?: number;
  }>({ componentMeshMap: new Map() });

  const spinRef = useRef(spinSimActive);
  spinRef.current = spinSimActive;

  const activeChoice = useMemo(
    () => BUILD_ENGINE_CHOICES.find((c) => c.id === selectedEngineId) ?? BUILD_ENGINE_CHOICES[0],
    [selectedEngineId]
  );
  const engineSpec = activeChoice.model;
  const profileSpec = ENGINE_ASSEMBLY_PROFILES[selectedEngineId];

  // Deterministic non-sequential tray order so Challenge Mode genuinely tests architectural order
  const trayComponents = useMemo(() => {
    const comps = [...engineSpec.components];
    if (comps.length <= 2) return comps;
    // Fixed educational scramble based on component index
    return [...comps].sort((a, b) => a.id.localeCompare(b.id));
  }, [engineSpec]);

  const placedSet = useMemo(() => new Set(placedOrder), [placedOrder]);
  const nextExpectedStep = useMemo(
    () => profileSpec.assemblySteps.find((step) => !placedSet.has(step.componentId)) ?? null,
    [profileSpec, placedSet]
  );

  const inspectedSpec = useMemo(
    () =>
      getEngineComponentForProfile(selectedEngineId, inspectedCompId) ?? engineSpec.components[0],
    [selectedEngineId, inspectedCompId, engineSpec]
  );

  const inspectedStepSpec = useMemo(
    () =>
      profileSpec.assemblySteps.find((s) => s.componentId === inspectedSpec.id) ??
      profileSpec.assemblySteps[0],
    [profileSpec, inspectedSpec]
  );

  const resetForEngine = (nextId: BuildEngineId) => {
    aeroAudio.playUiSound('tab');
    setSelectedEngineId(nextId);
    setPlacedOrder([]);
    setValidationResult(null);
    setSpinSimActive(false);
    setSpinPhaseStep(0);
    const firstStepComp = ENGINE_ASSEMBLY_PROFILES[nextId].assemblySteps[0]?.componentId;
    if (firstStepComp) setInspectedCompId(firstStepComp);
  };

  // Initialize Three.js Engine Assembly Stand
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#09101D');
    scene.fog = new THREE.Fog('#09101D', 11, 28);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = roomEnv.texture;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(2.4, 2.1, 6.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 0, 0);
    controls.minDistance = 3.2;
    controls.maxDistance = 12;

    const ambient = new THREE.AmbientLight(0xdbeafe, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.1);
    rimLight.position.set(-5, 2, -5);
    scene.add(rimLight);

    const grid = new THREE.GridHelper(16, 32, 0x1e3a5f, 0x132033);
    grid.position.y = -1.75;
    scene.add(grid);

    const assemblyGroup = new THREE.Group();
    scene.add(assemblyGroup);

    sceneObjectsRef.current = {
      renderer,
      scene,
      camera,
      controls,
      assemblyGroup,
      componentMeshMap: new Map(),
    };

    const handleResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 420;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const objRef = sceneObjectsRef.current;

      if (spinRef.current && objRef.componentMeshMap) {
        objRef.componentMeshMap.forEach((meshGroup) => {
          if (meshGroup.userData.spinAxis === 'x' && meshGroup.userData.isInstalled) {
            const speed =
              meshGroup.name.includes('fan') || meshGroup.name.includes('propeller') ? 3.2 : 6.0;
            meshGroup.rotation.x += dt * speed;
          }
        });
      }

      if (objRef.processVisuals) {
        objRef.processVisuals.root.visible = spinRef.current;
        objRef.processVisuals.update(dt, elapsed, spinRef.current ? 2 : -1);
      }

      controls.update();
      renderer?.render(scene, camera);
      objRef.animFrame = window.requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (sceneObjectsRef.current.animFrame) {
        window.cancelAnimationFrame(sceneObjectsRef.current.animFrame);
      }
      controls.dispose();
      roomEnv.dispose();
      pmremGenerator.dispose();
      renderer?.dispose();
    };
  }, []);

  // Rebuild engine procedural sub-assemblies when engine or cutaway changes
  useEffect(() => {
    const objRef = sceneObjectsRef.current;
    const assemblyGroup = objRef.assemblyGroup;
    if (!assemblyGroup) return;

    while (assemblyGroup.children.length > 0) {
      assemblyGroup.remove(assemblyGroup.children[0]);
    }
    objRef.componentMeshMap.clear();

    // Central mounting stand shaft guide
    const standGeo = new THREE.CylinderGeometry(0.11, 0.11, 5.2, 20);
    standGeo.rotateZ(Math.PI / 2);
    const standMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.8,
      roughness: 0.35,
    });
    const shaft = new THREE.Mesh(standGeo, standMat);
    assemblyGroup.add(shaft);

    engineSpec.components.forEach((comp) => {
      const meshGroup = buildProceduralComponentMesh(comp, engineSpec, sectionCut);
      meshGroup.userData.explodeOffset = comp.explodeOffset;
      assemblyGroup.add(meshGroup);
      objRef.componentMeshMap.set(comp.id, meshGroup);
    });

    // Reusable 3D airflow/thermal visualizer from Engine Lab / Repair Bay
    const processVisuals = buildEngineProcessVisuals(categoryToProcessType(engineSpec.category), 0);
    processVisuals.root.visible = spinRef.current;
    assemblyGroup.add(processVisuals.root);
    objRef.processVisuals = processVisuals;
  }, [engineSpec, sectionCut]);

  // Synchronize installed vs uninstalled ghost positions and highlights
  useEffect(() => {
    const objRef = sceneObjectsRef.current;
    if (!objRef.componentMeshMap.size) return;

    const stepTargetId = guidedMode ? nextExpectedStep?.componentId : undefined;

    engineSpec.components.forEach((comp) => {
      const group = objRef.componentMeshMap.get(comp.id);
      if (!group) return;
      const isInstalled = placedSet.has(comp.id);
      const isInspected = comp.id === inspectedCompId;
      const isNextTarget = comp.id === stepTargetId;

      group.userData.isInstalled = isInstalled;
      if (isInstalled) {
        group.position.set(0, 0, 0);
      } else {
        const [ex, ey, ez] = comp.explodeOffset;
        group.position.set(ex * 0.72, ey * 0.72 + 0.32, ez * 0.72);
      }

      group.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => {
          if (mat instanceof THREE.MeshStandardMaterial) {
            mat.transparent = !isInstalled;
            mat.opacity = isInstalled ? 1 : isNextTarget || isInspected ? 0.42 : 0.18;
            mat.wireframe = !isInstalled && !isNextTarget && !isInspected;
            if (isInspected || isNextTarget) {
              mat.emissive.setHex(isInstalled ? 0x0ea5e9 : 0xf59e0b);
              mat.emissiveIntensity = isInstalled ? 0.25 : 0.32;
            } else {
              mat.emissive.setHex(0x000000);
              mat.emissiveIntensity = 0;
            }
          }
        });
      });
    });
  }, [engineSpec, placedSet, inspectedCompId, guidedMode, nextExpectedStep]);

  // Educational Spin Sequence Phase Timer when spinSimActive is running
  useEffect(() => {
    if (!spinSimActive) {
      setSpinPhaseStep(0);
      return;
    }
    setSpinPhaseStep(1);
    const t1 = window.setTimeout(() => setSpinPhaseStep(2), 1100);
    const t2 = window.setTimeout(() => setSpinPhaseStep(3), 2400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [spinSimActive]);

  const handleInstallComponent = (componentId: string) => {
    if (placedSet.has(componentId)) return;
    setInspectedCompId(componentId);
    setPlacedOrder((prev) => [...prev, componentId]);
    setValidationResult(null);
    setSpinSimActive(false);

    if (guidedMode && nextExpectedStep && componentId !== nextExpectedStep.componentId) {
      aeroAudio.playUiSound('error');
    } else {
      aeroAudio.playAviationSound('ratchet');
    }
  };

  const handleRemovePlaced = (componentId: string) => {
    aeroAudio.playAviationSound('returnTool');
    setPlacedOrder((prev) => prev.filter((id) => id !== componentId));
    setValidationResult(null);
    setSpinSimActive(false);
  };

  const handleMovePlaced = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= placedOrder.length) return;
    aeroAudio.playUiSound('card');
    setPlacedOrder((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[nextIdx];
      copy[nextIdx] = temp;
      return copy;
    });
    setValidationResult(null);
    setSpinSimActive(false);
  };

  const handleRunValidation = () => {
    const res = validateEngineAssembly(selectedEngineId, placedOrder);
    setValidationResult(res);
    aeroAudio.playUiSound(res.passed ? 'success' : 'error');

    onCompleteGame({
      gameId: 'build-the-engine',
      level: 2,
      score: res.score,
      passed: res.passed,
      summaryNote: `${engineSpec.name} Assembly: ${res.status} (${res.score}%)`,
    });
  };

  const handleToggleSpinSim = () => {
    if (!validationResult?.passed) return;
    setSpinSimActive((prev) => {
      const next = !prev;
      aeroAudio.playAviationSound(next ? 'spoolup' : 'shutdown');
      return next;
    });
  };

  const handleResetStand = () => {
    aeroAudio.playUiSound('click');
    setPlacedOrder([]);
    setValidationResult(null);
    setSpinSimActive(false);
    setSpinPhaseStep(0);
  };

  const handleResetCamera = () => {
    const objRef = sceneObjectsRef.current;
    if (objRef.camera && objRef.controls) {
      objRef.camera.position.set(2.4, 2.1, 6.2);
      objRef.controls.target.set(0, 0, 0);
      objRef.controls.update();
    }
  };

  const rewardXp = POWERPLANT_GAME_XP_REWARDS['build-the-engine'];
  const progressPct = Math.round(
    (placedOrder.length / Math.max(1, profileSpec.assemblySteps.length)) * 100
  );

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="activities"
        eyebrow="LEVEL 02 MINI-GAME · ENGINE SECTIONS & ARCHITECTURE"
        title="Build the Engine"
        description="Assemble engine cold, hot, and accessory sections cleanly onto the 3D workshop stand, compare turbofan vs geared turbofan vs reverse-flow turboprop layouts, validate fitment, and verify post-assembly spin."
        stats={[
          {
            label: 'Installed',
            value: `${placedOrder.length}/${profileSpec.assemblySteps.length}`,
          },
          {
            label: 'Best Score',
            value:
              existingRecord && existingRecord.attempts > 0 ? `${existingRecord.bestScore}%` : '—',
          },
          {
            label: '1st Pass XP',
            value: existingRecord?.rewardClaimed ? 'Claimed' : `+${rewardXp} XP`,
          },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AeroButton
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onBackToHub();
              }}
            >
              Back to Missions Hub
            </AeroButton>
            <AeroButton
              variant="secondary"
              size="sm"
              leftIcon={<BookOpen className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onOpenChapter('ch-02');
              }}
            >
              Revise Ch. 02
            </AeroButton>
          </div>
        }
      />

      {/* Engine Architecture Selector */}
      <AeroPanel padding="compact" className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2">
          <div>
            <div className="text-xs font-display font-bold text-[var(--aero-text-primary)]">
              Select Engine Architecture Configuration
            </div>
            <p className="text-[11px] text-[var(--aero-text-muted)]">
              Component layout and assembly sequence adapt directly to each real aircraft engine family.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                aeroAudio.playUiSound('click');
                setGuidedMode((g) => !g);
              }}
              className={`px-2.5 py-1 rounded-[var(--aero-radius-md)] border text-[11px] font-semibold cursor-pointer ${
                guidedMode
                  ? 'bg-[var(--aero-info-soft)] border-[var(--aero-secondary)] text-[var(--aero-info-text)]'
                  : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)]'
              }`}
            >
              {guidedMode ? 'Guided Prompts: ON' : 'Challenge Mode (No Hints)'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {BUILD_ENGINE_CHOICES.map((choice) => {
            const active = choice.id === selectedEngineId;
            return (
              <button
                key={choice.id}
                type="button"
                onClick={() => resetForEngine(choice.id)}
                className={`px-3 py-2 rounded-[var(--aero-radius-md)] border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--aero-secondary)] text-[#090D16] border-[var(--aero-secondary)] font-bold'
                    : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                }`}
              >
                <div className="text-xs">{choice.shortName}</div>
                <div className={`text-[10px] ${active ? 'text-[#090D16]/80' : 'text-[var(--aero-text-muted)]'}`}>
                  {choice.model.category} · {choice.model.components.length} modules
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-2.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="space-y-0.5">
            <div className="font-semibold text-[var(--aero-text-primary)]">
              {profileSpec.architectureTag}
            </div>
            <p className="text-[11px] text-[var(--aero-text-secondary)]">
              {profileSpec.architectureDifferenceNote}
            </p>
          </div>
          <AeroStatusBadge
            tone={profileSpec.flowDirection === 'reverse-flow-aft-to-front' ? 'warning' : 'info'}
            label={
              profileSpec.flowDirection === 'reverse-flow-aft-to-front'
                ? 'Reverse Flow: Aft → Forward'
                : 'Axial Flow: Front → Rear'
            }
          />
        </div>
      </AeroPanel>

      {/* Main Assembly Workspace: 3D Stand + Component Tray & Sequencer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: 3D Procedural Engine Assembly Stand + Inspector */}
        <div className="xl:col-span-7 space-y-4">
          <AeroPanel padding="default" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Box className="w-4 h-4 text-[var(--aero-secondary)]" />
                <span className="font-display font-bold text-sm text-[var(--aero-text-primary)]">
                  3D Workshop Engine Stand — {engineSpec.name}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<Scissors className="w-3.5 h-3.5" />}
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setSectionCut((s) => !s);
                  }}
                >
                  {sectionCut ? 'Full Cowling' : 'Cutaway'}
                </AeroButton>
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<Compass className="w-3.5 h-3.5" />}
                  onClick={handleResetCamera}
                >
                  Reset View
                </AeroButton>
              </div>
            </div>

            {webglUnavailable ? (
              <div className="h-[340px] sm:h-[400px] rounded-[var(--aero-radius-lg)] bg-[#0A111E] border border-slate-700 p-4 flex flex-col justify-between text-xs text-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sky-300">
                    2D Schematic Stand Fallback ({engineSpec.name})
                  </span>
                  <span className="text-[11px] text-slate-400">WebGL disabled in environment</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {profileSpec.assemblySteps.map((step) => {
                    const comp = getEngineComponentForProfile(selectedEngineId, step.componentId);
                    const installed = placedSet.has(step.componentId);
                    return (
                      <div
                        key={step.componentId}
                        className={`px-3 py-2 rounded-[var(--aero-radius-md)] border ${
                          installed
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                            : 'bg-slate-800/60 border-dashed border-slate-600 text-slate-400'
                        }`}
                      >
                        <div className="text-[10px] font-mono">Slot {step.stepNumber}</div>
                        <div className="font-semibold">{comp?.name}</div>
                      </div>
                    );
                  })}
                </div>
                <div className="text-[11px] text-slate-400">{profileSpec.spoolTopologyLabel}</div>
              </div>
            ) : (
              <div
                ref={canvasMountRef}
                aria-label={`Interactive 3D assembly viewport for ${engineSpec.name}`}
                className="w-full h-[340px] sm:h-[400px] rounded-[var(--aero-radius-lg)] overflow-hidden bg-[#09101D] border border-slate-700/70"
              />
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--aero-text-muted)]">Stand Build Completion</span>
                <span className="font-mono font-bold text-[var(--aero-text-primary)]">
                  {placedOrder.length}/{profileSpec.assemblySteps.length} modules ({progressPct}%)
                </span>
              </div>
              <AeroProgressBar
                value={progressPct}
                max={100}
                tone={validationResult?.passed ? 'success' : 'cyan'}
              />
            </div>

            {guidedMode && nextExpectedStep && (
              <div className="p-2.5 rounded-[var(--aero-radius-md)] bg-amber-500/10 border border-amber-500/40 text-xs text-amber-200 flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">
                    Next Guided Step #{nextExpectedStep.stepNumber}:{' '}
                    {getEngineComponentForProfile(selectedEngineId, nextExpectedStep.componentId)?.name}
                  </div>
                  <div className="text-[11px] text-amber-100/80 mt-0.5">
                    {nextExpectedStep.fitmentInstruction} ({nextExpectedStep.slotPositionLabel})
                  </div>
                </div>
                <AeroButton
                  variant="accent"
                  size="sm"
                  onClick={() => handleInstallComponent(nextExpectedStep.componentId)}
                >
                  Fit Next
                </AeroButton>
              </div>
            )}
          </AeroPanel>

          {/* Inspected Sub-Assembly Technical Specification Card */}
          <AeroPanel padding="default" className="space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader title={`Component Details · ${inspectedSpec.name}`} />
              <AeroStatusBadge tone="neutral" label={inspectedSpec.location} />
            </div>
            <p className="text-[var(--aero-text-secondary)]">
              <strong>Function:</strong> {inspectedSpec.functionDesc}
            </p>
            <p className="text-[var(--aero-text-secondary)]">
              <strong>Operating Principle:</strong> {inspectedSpec.workingPrinciple}
            </p>
            {inspectedStepSpec && (
              <p className="text-[var(--aero-accent-text)] font-medium">
                <strong>Spool & Architectural Relationship:</strong> {inspectedStepSpec.spoolLink} —{' '}
                {inspectedStepSpec.mechanicalRationale}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {inspectedSpec.characteristics.map((ch) => (
                <span
                  key={ch}
                  className="px-2 py-0.5 rounded-[var(--aero-radius-sm)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-[11px] text-[var(--aero-text-secondary)]"
                >
                  {ch}
                </span>
              ))}
            </div>
          </AeroPanel>
        </div>

        {/* Right: Parts Tray + Current Assembly Order + Validation */}
        <div className="xl:col-span-5 space-y-4">
          <AeroPanel padding="default" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <AeroSectionHeader title="Workshop Parts Tray" />
              <AeroButton
                variant="secondary"
                size="sm"
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={handleResetStand}
              >
                Clear Stand
              </AeroButton>
            </div>

            <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
              {trayComponents.map((comp) => {
                const isInstalled = placedSet.has(comp.id);
                const isInspected = inspectedCompId === comp.id;
                return (
                  <div
                    key={comp.id}
                    onClick={() => setInspectedCompId(comp.id)}
                    className={`p-2.5 rounded-[var(--aero-radius-md)] border flex items-center justify-between gap-2 text-xs cursor-pointer transition-colors ${
                      isInspected
                        ? 'bg-[var(--aero-info-soft)] border-[var(--aero-secondary)]'
                        : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[var(--aero-text-primary)] truncate">
                        {comp.name}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-muted)] truncate">
                        {comp.location}
                      </div>
                    </div>
                    {isInstalled ? (
                      <AeroStatusBadge tone="nominal" label="Fitted" />
                    ) : (
                      <AeroButton
                        variant="primary"
                        size="sm"
                        leftIcon={<Wrench className="w-3 h-3" />}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInstallComponent(comp.id);
                        }}
                      >
                        Install
                      </AeroButton>
                    )}
                  </div>
                );
              })}
            </div>
          </AeroPanel>

          {/* Installed Assembly Stack (Reorderable Sequence) */}
          <AeroPanel padding="default" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <AeroSectionHeader title="Assembled Sequence on Stand" />
              <span className="text-[11px] font-mono text-[var(--aero-text-muted)]">
                Order matters
              </span>
            </div>

            {placedOrder.length === 0 ? (
              <div className="p-4 rounded-[var(--aero-radius-md)] border border-dashed border-[var(--aero-border)] text-center text-xs text-[var(--aero-text-muted)]">
                Stand is disassembled. Select components from the Parts Tray to fit them in {profileSpec.flowDirection === 'reverse-flow-aft-to-front' ? 'reverse-flow (aft-to-front)' : 'front-to-rear'} architectural order.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-[230px] overflow-y-auto pr-1">
                {placedOrder.map((compId, idx) => {
                  const comp = getEngineComponentForProfile(selectedEngineId, compId);
                  const expectedAtIdx = profileSpec.assemblySteps[idx]?.componentId;
                  const slotMatch = validationResult ? compId === expectedAtIdx : null;
                  return (
                    <div
                      key={compId}
                      className={`p-2 rounded-[var(--aero-radius-md)] border flex items-center justify-between gap-2 text-xs ${
                        slotMatch === true
                          ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)]'
                          : slotMatch === false
                            ? 'bg-rose-500/10 border-rose-500/50'
                            : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded bg-[var(--aero-surface)] border border-[var(--aero-border)] font-mono text-[10px] font-bold flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="truncate font-medium text-[var(--aero-text-primary)]">
                          {comp?.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <AeroButton
                          variant="ghost"
                          size="sm"
                          disabled={idx === 0}
                          aria-label={`Move step ${idx + 1} up`}
                          onClick={() => handleMovePlaced(idx, -1)}
                        >
                          <ArrowUp className="w-3 h-3" />
                        </AeroButton>
                        <AeroButton
                          variant="ghost"
                          size="sm"
                          disabled={idx === placedOrder.length - 1}
                          aria-label={`Move step ${idx + 1} down`}
                          onClick={() => handleMovePlaced(idx, 1)}
                        >
                          <ArrowDown className="w-3 h-3" />
                        </AeroButton>
                        <AeroButton
                          variant="ghost"
                          size="sm"
                          aria-label={`Remove ${comp?.name}`}
                          onClick={() => handleRemovePlaced(compId)}
                        >
                          <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        </AeroButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <AeroButton
              variant="accent"
              size="md"
              className="w-full"
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
              onClick={handleRunValidation}
            >
              Run Assembly Validation
            </AeroButton>

            {validationResult && (
              <div
                className={`p-3 rounded-[var(--aero-radius-lg)] border space-y-2 text-xs ${
                  validationResult.status === 'Assembly Complete'
                    ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)]'
                    : validationResult.status === 'Assembly Needs Correction'
                      ? 'bg-[var(--aero-warning-soft)] border-[var(--aero-warning-border)]'
                      : 'bg-rose-500/10 border-rose-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                    {validationResult.status === 'Assembly Complete' ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--aero-success-text)]" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                    )}
                    {validationResult.status}
                  </span>
                  <span className="font-mono font-bold text-[var(--aero-text-primary)]">
                    {validationResult.score}%
                  </span>
                </div>
                <p className="text-[11px] text-[var(--aero-text-secondary)]">
                  {validationResult.feedbackMessage}
                </p>
                <div className="space-y-1 pt-1">
                  {validationResult.checklist.map((item) => (
                    <div key={item.label} className="text-[11px] flex items-start gap-1.5">
                      {item.ok ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--aero-success-text)] shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <span>
                        <strong>{item.label}:</strong> {item.detail}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-[10px] text-[var(--aero-text-muted)] pt-1 border-t border-[var(--aero-border)] flex items-start gap-1">
                  <Info className="w-3 h-3 shrink-0 mt-0.5" />
                  <span>{profileSpec.educationalDisclaimer}</span>
                </div>
              </div>
            )}
          </AeroPanel>
        </div>
      </div>

      {/* Post-Assembly Spin & Airflow Verification Simulator */}
      <AeroPanel padding="default" className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <AeroSectionHeader title="Post-Assembly Spin & Airflow Verification (Educational Sim)" />
            <p className="text-xs text-[var(--aero-text-muted)] mt-0.5">
              Unlocks once validation confirms <strong>Assembly Complete</strong>. Observe conceptual starter spool coupling and internal airflow across installed modules.
            </p>
          </div>
          <AeroButton
            variant={spinSimActive ? 'secondary' : 'primary'}
            size="sm"
            disabled={!validationResult?.passed}
            leftIcon={spinSimActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            onClick={handleToggleSpinSim}
          >
            {spinSimActive ? 'Shutdown Educational Run' : 'Engage Starter & Spin Verify'}
          </AeroButton>
        </div>

        {!validationResult?.passed ? (
          <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs text-[var(--aero-text-muted)] flex items-center gap-2">
            <Layers className="w-4 h-4 shrink-0" />
            <span>
              Complete all {profileSpec.assemblySteps.length} sections and pass{' '}
              <strong>Run Assembly Validation</strong> above to safely clear the engine stand for conceptual spin verification.
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              {[
                {
                  step: 1,
                  title: '1. Starter Cranking',
                  desc:
                    selectedEngineId === 'pt6a'
                      ? 'Starter-generator cranks aft gas generator (Ng); nose propeller stays aero-free.'
                      : 'Starter rotates N2/HP spool via Accessory Gearbox prior to fuel.',
                },
                {
                  step: 2,
                  title: '2. Airflow & Light-Off',
                  desc: 'Compressed core flow stabilizes flame inside annular combustor.',
                },
                {
                  step: 3,
                  title: '3. Spool Coupling Verify',
                  desc:
                    selectedEngineId === 'pw1000g'
                      ? 'High-speed LPT drives slow 12:1 fan cleanly through 3:1 FDGS gearbox.'
                      : 'Hot turbine expansion sustains compressor, fan/propeller & airflow.',
                },
              ].map((ph) => {
                const active = spinPhaseStep >= ph.step;
                return (
                  <div
                    key={ph.step}
                    className={`p-3 rounded-[var(--aero-radius-md)] border ${
                      active
                        ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)]'
                        : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] opacity-75'
                    }`}
                  >
                    <div className="font-display font-bold text-[var(--aero-text-primary)]">
                      {ph.title}
                    </div>
                    <p className="text-[11px] text-[var(--aero-text-secondary)] mt-0.5">{ph.desc}</p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {profileSpec.gaugesConcept.map((g) => {
                const liveValue =
                  spinPhaseStep === 0
                    ? 0
                    : spinPhaseStep === 1
                      ? Math.round(g.idlePercentConcept * 0.35)
                      : spinPhaseStep === 2
                        ? Math.round(g.idlePercentConcept * 0.72)
                        : g.idlePercentConcept;
                return (
                  <div
                    key={g.label}
                    className="p-3 rounded-[var(--aero-radius-lg)] bg-[#0A111E] border border-slate-700/70 text-slate-200 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sky-300">{g.label}</span>
                      <span className="font-mono font-bold text-white">{liveValue}% (Concept)</span>
                    </div>
                    <AeroProgressBar value={liveValue} max={100} tone="cyan" />
                    <div className="text-[10px] text-slate-400">{g.spoolName}</div>
                    <div className="text-[11px] text-slate-300">{g.behaviorNote}</div>
                  </div>
                );
              })}
            </div>

            <div className="text-[11px] text-[var(--aero-text-muted)] flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span>
                Conceptual Educational Gauges Only — display indices demonstrate mechanical spool & airflow relationships rather than calibrated manufacturer run limits.
              </span>
            </div>
          </div>
        )}
      </AeroPanel>
    </div>
  );
};
