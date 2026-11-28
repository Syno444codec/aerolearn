import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Eye,
  EyeOff,
  Flame,
  Footprints,
  Hammer,
  Maximize2,
  Minimize2,
  PackageCheck,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import {
  buildDefectVisuals,
  buildEngineProcessVisuals,
  buildEngineStandAndTurbofan,
  buildHangarEnvironment,
  buildMechanicCharacter,
  buildToolMesh,
  buildToolTrolley,
  DefectVisualHandles,
  ENGINE_PROCESS_SPECS,
  EngineDefectSpec,
  EngineProcessVisualHandles,
  MechanicRig,
  REPAIR_ENGINES,
  REPAIR_TOOLS,
  RepairEngineProfile,
  RepairEngineType,
  RepairToolId,
  TROLLEY_POS,
  TROLLEY_STAND_POS,
} from '../lib/repairBayScene';
import { InspectionReport } from '../types/aerolearn';

interface RepairBayViewProps {
  studentName: string;
  onSubmitReport: (report: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'>) => void;
}

type SoundKind = 'grab' | 'return' | 'ratchet' | 'grind' | 'beep' | 'complete' | 'error';

// Pre-allocated math helpers for zero GC in tick()
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _targetQuat = new THREE.Quaternion();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _lookMat = new THREE.Matrix4();
const _targetWorld = new THREE.Vector3();
const _charPosVec = new THREE.Vector3();
const _camFollowDelta = new THREE.Vector3();
const _yZero = new THREE.Vector3();

function playMechanicSound(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  enabled: boolean,
  kind: SoundKind
) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    const ctx = ctxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (kind === 'grab') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.09);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (kind === 'return') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(460, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.1);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    } else if (kind === 'ratchet') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.035);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.045);
    } else if (kind === 'grind') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195, now);
      osc.frequency.linearRampToValueAtTime(235, now + 0.09);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (kind === 'beep') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(980, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.09);
    } else if (kind === 'complete') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.3);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(115, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch {
    // AudioContext blocked or unavailable
  }
}

function resolveCollision(pos: THREE.Vector3) {
  // Hangar floor boundary
  pos.x = THREE.MathUtils.clamp(pos.x, -5.3, 4.4);
  pos.z = THREE.MathUtils.clamp(pos.z, -4.1, 4.1);
  pos.y = 0;

  // Engine cradle stand AABB: x in [-2.25, 2.55], z in [-1.15, 1.15]
  const exMin = -2.25;
  const exMax = 2.55;
  const ezMin = -1.15;
  const ezMax = 1.15;
  if (pos.x > exMin && pos.x < exMax && pos.z > ezMin && pos.z < ezMax) {
    const dxMin = Math.abs(pos.x - exMin);
    const dxMax = Math.abs(exMax - pos.x);
    const dzMin = Math.abs(pos.z - ezMin);
    const dzMax = Math.abs(ezMax - pos.z);
    const m = Math.min(dxMin, dxMax, dzMin, dzMax);
    if (m === dxMin) pos.x = exMin;
    else if (m === dxMax) pos.x = exMax;
    else if (m === dzMin) pos.z = ezMin;
    else pos.z = ezMax;
  }

  // FOD Tool Trolley AABB around (-4.1, 0, 1.2)
  const txMin = TROLLEY_POS.x - 0.85;
  const txMax = TROLLEY_POS.x + 0.85;
  const tzMin = TROLLEY_POS.z - 0.54;
  const tzMax = TROLLEY_POS.z + 0.54;
  if (pos.x > txMin && pos.x < txMax && pos.z > tzMin && pos.z < tzMax) {
    const dxMin = Math.abs(pos.x - txMin);
    const dxMax = Math.abs(txMax - pos.x);
    const dzMin = Math.abs(pos.z - tzMin);
    const dzMax = Math.abs(tzMax - pos.z);
    const m = Math.min(dxMin, dxMax, dzMin, dzMax);
    if (m === dxMin) pos.x = txMin;
    else if (m === dxMax) pos.x = txMax;
    else if (m === dzMin) pos.z = tzMin;
    else pos.z = tzMax;
  }
}

interface WalkCommand {
  target: THREE.Vector3;
  lookAt?: THREE.Vector3;
  onArrive?: () => void;
}

function disposeGroupChildren(group: THREE.Group | null) {
  if (!group) return;
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh || (obj as THREE.Points).isPoints) {
      mesh.geometry?.dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
          m.dispose();
        });
      } else if (mat) {
        if ('map' in mat && mat.map) (mat.map as THREE.Texture).dispose();
        mat.dispose();
      }
    }
  });
  group.clear();
}

const INITIAL_REPAIRED_BY_ENGINE: Record<RepairEngineType, string[]> = {
  turbofan: [],
  turbojet: [],
  turboprop: [],
  turboshaft: [],
  piston: [],
};

export const RepairBayView: React.FC<RepairBayViewProps> = ({
  studentName,
  onSubmitReport,
}) => {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [activeEngineType, setActiveEngineType] = useState<RepairEngineType>('turbofan');
  const [heldToolId, setHeldToolId] = useState<RepairToolId | null>(null);
  const [selectedDefectId, setSelectedDefectId] = useState<string>(REPAIR_ENGINES[0].defects[0].id);
  const [repairedByEngine, setRepairedByEngine] = useState<Record<RepairEngineType, string[]>>(
    INITIAL_REPAIRED_BY_ENGINE
  );
  const [repairProgress, setRepairProgress] = useState<number>(0);
  const [isRepairing, setIsRepairing] = useState<boolean>(false);
  const [nearTrolley, setNearTrolley] = useState<boolean>(false);
  const [nearDefectId, setNearDefectId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Select any engine type, walk with WASD/Arrows or click a tool on the red trolley to begin Bay 04 repairs.'
  );
  const [wrongToolCount, setWrongToolCount] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [controlsOpen, setControlsOpen] = useState<boolean>(true);
  const [showDefectMarkers, setShowDefectMarkers] = useState<boolean>(true);
  const [showProcessFlow, setShowProcessFlow] = useState<boolean>(false);
  const [processStageIndex, setProcessStageIndex] = useState<number>(0);
  const [processAutoCycle, setProcessAutoCycle] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [signedScoresByEngine, setSignedScoresByEngine] = useState<
    Partial<Record<RepairEngineType, number>>
  >({});

  const activeEngine: RepairEngineProfile = useMemo(
    () => REPAIR_ENGINES.find((e) => e.id === activeEngineType) || REPAIR_ENGINES[0],
    [activeEngineType]
  );
  const activeDefects = activeEngine.defects;
  const activeProcess = ENGINE_PROCESS_SPECS[activeEngineType];
  const repairedIds = repairedByEngine[activeEngineType] || [];
  const submittedScore = signedScoresByEngine[activeEngineType] ?? null;
  const workOrderSigned = submittedScore !== null;

  // Refs synced with React state for the 60fps Three.js render loop
  const activeEngineRef = useRef<RepairEngineProfile>(REPAIR_ENGINES[0]);
  const heldToolRef = useRef<RepairToolId | null>(null);
  const selectedDefectRef = useRef<string>(REPAIR_ENGINES[0].defects[0].id);
  const repairedByEngineRef = useRef<Record<RepairEngineType, string[]>>(INITIAL_REPAIRED_BY_ENGINE);
  const repairProgressRef = useRef<number>(0);
  const isRepairingRef = useRef<boolean>(false);
  const soundEnabledRef = useRef<boolean>(true);
  const showDefectMarkersRef = useRef<boolean>(true);
  const showProcessFlowRef = useRef<boolean>(false);
  const processStageIndexRef = useRef<number>(0);

  const walkCmdRef = useRef<WalkCommand | null>(null);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const rigRef = useRef<MechanicRig | null>(null);
  const trayToolMeshesRef = useRef<Record<RepairToolId, THREE.Group> | null>(null);
  const heldMeshRef = useRef<THREE.Group | null>(null);
  const defectVisualsRef = useRef<Record<string, DefectVisualHandles>>({});
  const engineHostRef = useRef<THREE.Group | null>(null);
  const defectsHostRef = useRef<THREE.Group | null>(null);
  const processHostRef = useRef<THREE.Group | null>(null);
  const processVisualRef = useRef<EngineProcessVisualHandles | null>(null);
  const fanRotorRef = useRef<THREE.Group | null>(null);
  const maxAnisotropyRef = useRef<number>(4);
  const resetBayTriggerRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    activeEngineRef.current = activeEngine;
  }, [activeEngine]);
  useEffect(() => {
    heldToolRef.current = heldToolId;
  }, [heldToolId]);
  useEffect(() => {
    selectedDefectRef.current = selectedDefectId;
  }, [selectedDefectId]);
  useEffect(() => {
    repairedByEngineRef.current = repairedByEngine;
  }, [repairedByEngine]);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    showDefectMarkersRef.current = showDefectMarkers;
    Object.values(defectVisualsRef.current).forEach((h) => {
      h.ringMesh.visible = showDefectMarkers;
    });
  }, [showDefectMarkers]);
  useEffect(() => {
    showProcessFlowRef.current = showProcessFlow;
    if (processHostRef.current) {
      processHostRef.current.visible = showProcessFlow;
    }
  }, [showProcessFlow]);
  useEffect(() => {
    processStageIndexRef.current = processStageIndex;
  }, [processStageIndex]);
  useEffect(() => {
    if (!showProcessFlow || !processAutoCycle) return;
    const timer = window.setInterval(() => {
      setProcessStageIndex((idx) => (idx + 1) % 4);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [showProcessFlow, processAutoCycle]);

  const activeDefect: EngineDefectSpec = useMemo(
    () => activeDefects.find((d) => d.id === selectedDefectId) || activeDefects[0],
    [activeDefects, selectedDefectId]
  );

  const heldToolSpec = useMemo(
    () => REPAIR_TOOLS.find((t) => t.id === heldToolId) || null,
    [heldToolId]
  );

  const allRepaired = repairedIds.length === activeDefects.length;
  const fodCleared = allRepaired && heldToolId === null;

  // Swap 3D tool mesh in mechanic's hand & update FOD shadow tray visibility
  const equipToolImmediate = useCallback((toolId: RepairToolId | null) => {
    const rig = rigRef.current;
    const tray = trayToolMeshesRef.current;
    if (!rig || !tray) return;

    // Return previous tool visually to tray
    if (heldMeshRef.current) {
      rig.rightHandSocket.remove(heldMeshRef.current);
      heldMeshRef.current.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      heldMeshRef.current = null;
    }

    (Object.keys(tray) as RepairToolId[]).forEach((id) => {
      tray[id].visible = id !== toolId;
    });

    if (toolId) {
      const handMesh = buildToolMesh(toolId);
      handMesh.scale.setScalar(1.08);
      rig.rightHandSocket.add(handMesh);
      heldMeshRef.current = handMesh;
      playMechanicSound(audioCtxRef, soundEnabledRef.current, 'grab');
    } else {
      playMechanicSound(audioCtxRef, soundEnabledRef.current, 'return');
    }

    heldToolRef.current = toolId;
    setHeldToolId(toolId);
    isRepairingRef.current = false;
    setIsRepairing(false);
    repairProgressRef.current = 0;
    setRepairProgress(0);
  }, []);

  const walkToTrolleyAndHandleTool = useCallback(
    (targetToolId: RepairToolId | 'return-only') => {
      const execute = () => {
        if (targetToolId === 'return-only') {
          if (heldToolRef.current) {
            const prevName =
              REPAIR_TOOLS.find((t) => t.id === heldToolRef.current)?.shortName || 'tool';
            equipToolImmediate(null);
            setStatusMessage(
              `Returned ${prevName} to shadow tray — FOD tool accountability verified.`
            );
          }
          return;
        }

        if (heldToolRef.current === targetToolId) {
          const prevName =
            REPAIR_TOOLS.find((t) => t.id === targetToolId)?.shortName || 'tool';
          equipToolImmediate(null);
          setStatusMessage(`Returned ${prevName} to FOD shadow tray.`);
        } else {
          const spec = REPAIR_TOOLS.find((t) => t.id === targetToolId)!;
          equipToolImmediate(targetToolId);
          setStatusMessage(
            `Grabbed ${spec.name} (${spec.specLabel}). Walk to matching engine defect to repair.`
          );
        }
      };

      const rig = rigRef.current;
      if (rig && rig.root.position.distanceTo(TROLLEY_STAND_POS) < 1.15) {
        execute();
        return;
      }

      setStatusMessage('Walking to FOD tool trolley...');
      isRepairingRef.current = false;
      setIsRepairing(false);
      walkCmdRef.current = {
        target: TROLLEY_STAND_POS.clone(),
        lookAt: TROLLEY_POS.clone(),
        onArrive: execute,
      };
    },
    [equipToolImmediate]
  );

  const walkToDefect = useCallback((defect: EngineDefectSpec, autoStartRepair = false) => {
    setSelectedDefectId(defect.id);
    selectedDefectRef.current = defect.id;
    repairProgressRef.current = 0;
    setRepairProgress(0);
    isRepairingRef.current = false;
    setIsRepairing(false);

    const onReach = () => {
      const doneList = repairedByEngineRef.current[activeEngineRef.current.id] || [];
      if (doneList.includes(defect.id)) {
        setStatusMessage(`${defect.code} (${defect.title}) is already serviceable.`);
        return;
      }
      const reqTool = REPAIR_TOOLS.find((t) => t.id === defect.requiredToolId)!;
      if (autoStartRepair) {
        if (heldToolRef.current === defect.requiredToolId) {
          isRepairingRef.current = true;
          setIsRepairing(true);
          setStatusMessage(`Repairing ${defect.code}: ${defect.actionVerb}...`);
        } else {
          setWrongToolCount((c) => c + 1);
          playMechanicSound(audioCtxRef, soundEnabledRef.current, 'error');
          setStatusMessage(
            `Wrong tool! ${defect.code} requires ${reqTool.name}. Click it on the red trolley.`
          );
        }
      } else {
        setStatusMessage(
          `Positioned at ${defect.zoneLabel} (${defect.code}). Required tool: ${reqTool.shortName}.`
        );
      }
    };

    const rig = rigRef.current;
    const standVec = new THREE.Vector3(...defect.standPos);
    const lookVec = new THREE.Vector3(...defect.defectWorldPos);

    if (rig && rig.root.position.distanceTo(standVec) < 0.75) {
      onReach();
      return;
    }

    setStatusMessage(`Walking to ${defect.zoneLabel} (${defect.code})...`);
    walkCmdRef.current = {
      target: standVec,
      lookAt: lookVec,
      onArrive: onReach,
    };
  }, []);

  const triggerRepairAction = useCallback(() => {
    const curDefects = activeEngineRef.current.defects;
    const doneList = repairedByEngineRef.current[activeEngineRef.current.id] || [];
    const targetDefect =
      nearDefectId && !doneList.includes(nearDefectId)
        ? curDefects.find((d) => d.id === nearDefectId) || activeDefect
        : activeDefect;

    if (targetDefect.id !== activeDefect.id) {
      setSelectedDefectId(targetDefect.id);
      selectedDefectRef.current = targetDefect.id;
    }

    if (doneList.includes(targetDefect.id)) {
      setStatusMessage(`${targetDefect.code} is already repaired & verified.`);
      return;
    }

    const reqTool = REPAIR_TOOLS.find((t) => t.id === targetDefect.requiredToolId)!;
    if (heldToolRef.current !== targetDefect.requiredToolId) {
      setWrongToolCount((c) => c + 1);
      playMechanicSound(audioCtxRef, soundEnabledRef.current, 'error');
      setStatusMessage(
        heldToolRef.current
          ? `Tool mismatch! Return current tool or grab ${reqTool.name} from trolley.`
          : `Hands empty! Grab ${reqTool.name} from the red tool trolley first.`
      );
      return;
    }

    const rig = rigRef.current;
    const standVec = new THREE.Vector3(...targetDefect.standPos);
    if (!rig || rig.root.position.distanceTo(standVec) > 0.95) {
      walkToDefect(targetDefect, true);
      return;
    }

    if (isRepairingRef.current) {
      isRepairingRef.current = false;
      setIsRepairing(false);
    } else {
      isRepairingRef.current = true;
      setIsRepairing(true);
      setStatusMessage(`Performing ${targetDefect.actionVerb} on ${targetDefect.code}...`);
    }
  }, [activeDefect, nearDefectId, walkToDefect]);

  const handleResetBay = useCallback(() => {
    equipToolImmediate(null);
    const engineId = activeEngineRef.current.id;
    const updatedMap = { ...repairedByEngineRef.current, [engineId]: [] };
    repairedByEngineRef.current = updatedMap;
    setRepairedByEngine(updatedMap);
    repairProgressRef.current = 0;
    setRepairProgress(0);
    isRepairingRef.current = false;
    setIsRepairing(false);
    setWrongToolCount(0);
    setSignedScoresByEngine((prev) => {
      const next = { ...prev };
      delete next[engineId];
      return next;
    });
    setSelectedDefectId(activeEngineRef.current.defects[0].id);
    setStatusMessage(
      `${activeEngineRef.current.name} Bay 04 reset. Grab a tool from the red trolley to begin inspection.`
    );

    activeEngineRef.current.defects.forEach((def) => {
      const h = defectVisualsRef.current[def.id];
      if (h) {
        h.faultGroup.visible = true;
        h.repairedGroup.visible = false;
        const mat = h.ringMesh.material as THREE.MeshStandardMaterial;
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xd97706);
      }
    });

    resetBayTriggerRef.current?.();
  }, [equipToolImmediate]);

  const handleSignOffWorkOrder = useCallback(() => {
    if (!fodCleared || workOrderSigned) return;
    const penalty = Math.min(20, wrongToolCount * 4);
    const marksAwarded = Math.max(75, 100 - penalty);
    const payload: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'> = {
      studentName,
      engineModel: `${activeEngine.name} (${activeEngine.categoryLabel} Bay 04)`,
      category: '3D Hangar Defect Rectification',
      marksAwarded,
      defectsIdentified: activeDefects.length,
      totalItems: activeDefects.length,
      observations: `Completed ${activeDefects.length}/${activeDefects.length} interactive ${activeEngine.categoryLabel.toLowerCase()} repairs on ${activeEngine.name} with FOD tray accountability verified. Mismatches: ${wrongToolCount}.`,
      overallAssessment:
        marksAwarded >= 92
          ? `Zero-FOD ${activeEngine.name} Sign-Off`
          : `${activeEngine.name} Repairs Verified`,
    };
    setSignedScoresByEngine((prev) => ({ ...prev, [activeEngine.id]: marksAwarded }));
    playMechanicSound(audioCtxRef, soundEnabledRef.current, 'complete');
    setStatusMessage(
      `${activeEngine.name} work order signed off (${marksAwarded}% score synced to Leaderboard!).`
    );
    onSubmitReport(payload);
  }, [activeDefects.length, activeEngine, fodCleared, onSubmitReport, studentName, workOrderSigned, wrongToolCount]);

  // Keyboard bindings (WASD / Arrows / E / F / H)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keysPressedRef.current.add(k);
        // Manual keyboard movement cancels auto-walk
        walkCmdRef.current = null;
      } else if (k === 'e') {
        if (heldToolRef.current) {
          walkToTrolleyAndHandleTool('return-only');
        } else {
          const req =
            activeEngineRef.current.defects.find((d) => d.id === selectedDefectRef.current)
              ?.requiredToolId || 'blend-stone';
          walkToTrolleyAndHandleTool(req);
        }
      } else if (k === 'f' || k === ' ') {
        e.preventDefault();
        triggerRepairAction();
      } else if (k === 'h') {
        setControlsOpen((v) => !v);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerRepairAction, walkToTrolleyAndHandleTool]);

  // Isolated Three.js scene lifecycle
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const test = document.createElement('canvas');
      const gl = test.getContext('webgl2') || test.getContext('webgl');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 920;
    const height = container.clientHeight || 580;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1628);
    scene.fog = new THREE.FogExp2(0x0b1628, 0.032);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(-1.6, 3.2, 6.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    maxAnisotropyRef.current = maxAnisotropy;

    // Calibrated Industrial Hangar Lighting Rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.8);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.35);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const bayLamp = new THREE.PointLight(0xfffbeb, 1.5, 11);
    bayLamp.position.set(-0.2, 4.6, 1.5);
    scene.add(bayLamp);

    // Hangar, Dynamic Engine Host, FOD Trolley, Character, Dynamic Defects Host
    const hangarGroup = buildHangarEnvironment(maxAnisotropy);
    scene.add(hangarGroup);

    const engineHost = new THREE.Group();
    scene.add(engineHost);
    engineHostRef.current = engineHost;

    const defectsHost = new THREE.Group();
    scene.add(defectsHost);
    defectsHostRef.current = defectsHost;

    const processHost = new THREE.Group();
    processHost.visible = showProcessFlowRef.current;
    scene.add(processHost);
    processHostRef.current = processHost;

    const initialEngine = activeEngineRef.current;
    const { group: standGroup, fanRotor } = buildEngineStandAndTurbofan(
      maxAnisotropy,
      initialEngine.id
    );
    engineHost.add(standGroup);
    fanRotorRef.current = fanRotor;

    const initProc = buildEngineProcessVisuals(initialEngine.id, 1.68);
    processHost.add(initProc.root);
    processVisualRef.current = initProc;

    const { trolleyGroup, trayToolMeshes } = buildToolTrolley(maxAnisotropy);
    scene.add(trolleyGroup);
    trayToolMeshesRef.current = trayToolMeshes;

    const rig = buildMechanicCharacter();
    rig.root.position.set(-2.2, 0, 2.75);
    rig.root.rotation.y = Math.PI * 0.85;
    scene.add(rig.root);
    rigRef.current = rig;

    const initialDone = repairedByEngineRef.current[initialEngine.id] || [];
    const defectVisuals: Record<string, DefectVisualHandles> = {};
    initialEngine.defects.forEach((def) => {
      const h = buildDefectVisuals(def);
      const done = initialDone.includes(def.id);
      h.faultGroup.visible = !done;
      h.repairedGroup.visible = done;
      h.ringMesh.visible = showDefectMarkersRef.current;
      if (done) {
        const ringMat = h.ringMesh.material as THREE.MeshStandardMaterial;
        ringMat.color.setHex(0x10b981);
        ringMat.emissive.setHex(0x059669);
      }
      defectsHost.add(h.root);
      defectVisuals[def.id] = h;
    });
    defectVisualsRef.current = defectVisuals;

    // Floor click-to-move destination indicator
    const destRingGeo = new THREE.RingGeometry(0.18, 0.25, 24);
    destRingGeo.rotateX(-Math.PI / 2);
    const destRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const destRing = new THREE.Mesh(destRingGeo, destRingMat);
    destRing.position.y = 0.015;
    destRing.visible = false;
    scene.add(destRing);

    // Pre-allocated 64-particle spark emitter for realistic grinding/torque feedback
    const SPARK_COUNT = 64;
    const sparkPosArr = new Float32Array(SPARK_COUNT * 3);
    const sparkVelArr = new Float32Array(SPARK_COUNT * 3);
    const sparkLifeArr = new Float32Array(SPARK_COUNT);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPosArr, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xfbbf24,
      size: 0.065,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    sparkPoints.visible = false;
    sparkPoints.frustumCulled = false;
    scene.add(sparkPoints);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 2.6;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.target.set(-1.3, 1.35, 0.9);

    resetBayTriggerRef.current = () => {
      rig.root.position.set(-2.2, 0, 2.75);
      rig.root.rotation.y = Math.PI * 0.85;
      walkCmdRef.current = null;
      destRing.visible = false;
      camera.position.set(-1.6, 3.2, 6.2);
      controls.target.set(-1.3, 1.35, 0.9);
    };

    // Pointer picking: tools, defects, or walkable floor
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      // 1. Check clickable tools on red trolley
      const toolHits = raycaster.intersectObjects(trolleyGroup.children, true);
      const hitToolObj = toolHits.find((h) => Boolean(h.object.userData.toolId));
      if (hitToolObj) {
        const toolId = hitToolObj.object.userData.toolId as RepairToolId;
        walkToTrolleyAndHandleTool(toolId);
        return;
      }

      // 2. Check clickable engine defects
      const defectRoots = Object.values(defectVisualsRef.current).map((d) => d.root);
      const defHits = raycaster.intersectObjects(defectRoots, true);
      const hitDef = defHits.find((h) => Boolean(h.object.userData.defectId));
      if (hitDef) {
        const defId = hitDef.object.userData.defectId as string;
        const spec = activeEngineRef.current.defects.find((d) => d.id === defId);
        if (spec) {
          walkToDefect(spec, false);
          return;
        }
      }

      // 3. Walkable floor click-to-move
      const floorHits = raycaster.intersectObjects(hangarGroup.children, true);
      const hitFloor = floorHits.find((h) => Boolean(h.object.userData.isWalkableFloor));
      if (hitFloor) {
        const dest = hitFloor.point.clone();
        dest.y = 0;
        resolveCollision(dest);
        destRing.position.set(dest.x, 0.015, dest.z);
        destRing.visible = true;
        isRepairingRef.current = false;
        setIsRepairing(false);
        walkCmdRef.current = { target: dest };
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || 920;
      const h = container.clientHeight || 580;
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
    let elapsed = 0;
    let walkPhase = 0;
    let soundPulseTimer = 0;
    let uiSyncTimer = 0;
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

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;
      uiSyncTimer += dt;

      // Spin fan/propeller faster during Engine Process Flow test run; slow windmill otherwise
      const curEngine = activeEngineRef.current;
      const curDefects = curEngine.defects;
      const activeDef =
        curDefects.find((d) => d.id === selectedDefectRef.current) || curDefects[0];
      if (
        fanRotorRef.current &&
        !(isRepairingRef.current && activeDef.visualKind === 'blade-nick')
      ) {
        fanRotorRef.current.rotation.x += dt * (showProcessFlowRef.current ? 5.8 : 0.18);
      }

      if (processHostRef.current) {
        processHostRef.current.visible = showProcessFlowRef.current;
        if (showProcessFlowRef.current && processVisualRef.current) {
          processVisualRef.current.update(dt, elapsed, processStageIndexRef.current);
        }
      }

      // 1. Character movement (keyboard WASD/Arrows or click/station walk command)
      let isMoving = false;
      _moveDir.set(0, 0, 0);

      const keys = keysPressedRef.current;
      if (keys.size > 0) {
        camera.getWorldDirection(_camForward);
        _camForward.y = 0;
        if (_camForward.lengthSq() > 0.0001) _camForward.normalize();
        _camRight.crossVectors(_camForward, _upAxis).normalize();

        if (keys.has('w') || keys.has('arrowup')) _moveDir.add(_camForward);
        if (keys.has('s') || keys.has('arrowdown')) _moveDir.sub(_camForward);
        if (keys.has('d') || keys.has('arrowright')) _moveDir.add(_camRight);
        if (keys.has('a') || keys.has('arrowleft')) _moveDir.sub(_camRight);

        if (_moveDir.lengthSq() > 0.001) {
          _moveDir.normalize();
          destRing.visible = false;
          isRepairingRef.current = false;
          isMoving = true;
        }
      } else if (walkCmdRef.current) {
        const cmd = walkCmdRef.current;
        _moveDir.subVectors(cmd.target, rig.root.position);
        _moveDir.y = 0;
        const dist = _moveDir.length();
        if (dist <= 0.14) {
          rig.root.position.x = cmd.target.x;
          rig.root.position.z = cmd.target.z;
          destRing.visible = false;
          if (cmd.lookAt) {
            _targetWorld.set(cmd.lookAt.x, 0, cmd.lookAt.z);
            _charPosVec.set(rig.root.position.x, 0, rig.root.position.z);
            _lookMat.lookAt(_targetWorld, _charPosVec, _upAxis);
            _targetQuat.setFromRotationMatrix(_lookMat);
            rig.root.quaternion.copy(_targetQuat);
          }
          const cb = cmd.onArrive;
          walkCmdRef.current = null;
          if (cb) cb();
        } else {
          _moveDir.divideScalar(dist);
          isMoving = true;
        }
      }

      if (isMoving) {
        const walkSpeed = 2.75;
        _camFollowDelta.copy(_moveDir).multiplyScalar(walkSpeed * dt);
        const oldX = rig.root.position.x;
        const oldZ = rig.root.position.z;
        rig.root.position.add(_camFollowDelta);
        resolveCollision(rig.root.position);

        // Gently keep camera tracking the technician across the bay
        const movedX = rig.root.position.x - oldX;
        const movedZ = rig.root.position.z - oldZ;
        camera.position.x += movedX * 0.45;
        camera.position.z += movedZ * 0.45;
        controls.target.x += movedX * 0.45;
        controls.target.z += movedZ * 0.45;

        // Smooth yaw toward travel direction
        _yZero.copy(rig.root.position).add(_moveDir);
        _lookMat.lookAt(_yZero, rig.root.position, _upAxis);
        _targetQuat.setFromRotationMatrix(_lookMat);
        rig.root.quaternion.slerp(_targetQuat, Math.min(1, dt * 11));

        walkPhase += dt * 10.5;
        rig.leftLeg.rotation.x = Math.sin(walkPhase) * 0.52;
        rig.rightLeg.rotation.x = -Math.sin(walkPhase) * 0.52;
        rig.leftArm.rotation.x = -Math.sin(walkPhase) * 0.36;
        rig.hips.position.y = 0.88 + Math.abs(Math.sin(walkPhase)) * 0.035;
      } else {
        rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 10, dt);
        rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 10, dt);
        rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0, 10, dt);
        rig.hips.position.y = THREE.MathUtils.damp(rig.hips.position.y, 0.88, 10, dt);
      }

      // 2. Right arm tool-carrying & active repairing animation + sparks
      if (isRepairingRef.current && !isMoving) {
        // Face active defect smoothly
        _targetWorld.set(activeDef.defectWorldPos[0], 0, activeDef.defectWorldPos[2]);
        _charPosVec.set(rig.root.position.x, 0, rig.root.position.z);
        _lookMat.lookAt(_targetWorld, _charPosVec, _upAxis);
        _targetQuat.setFromRotationMatrix(_lookMat);
        rig.root.quaternion.slerp(_targetQuat, Math.min(1, dt * 9));

        const toolId = activeDef.requiredToolId;
        // Raise arm toward engine stand height
        const heightBoost = activeDef.defectWorldPos[1] > 1.8 ? -1.45 : -0.95;
        if (toolId === 'torque-wrench') {
          rig.rightArm.rotation.x = heightBoost + Math.sin(elapsed * 11) * 0.28;
          rig.rightForearm.rotation.x = -0.55 + Math.cos(elapsed * 11) * 0.2;
          rig.rightArm.rotation.z = 0;
        } else if (toolId === 'blend-stone') {
          rig.rightArm.rotation.x = heightBoost + Math.sin(elapsed * 22) * 0.08;
          rig.rightForearm.rotation.x = -0.45;
          rig.rightArm.rotation.z = Math.cos(elapsed * 18) * 0.12;
        } else if (toolId === 'lockwire-pliers') {
          rig.rightArm.rotation.x = heightBoost;
          rig.rightForearm.rotation.x = -0.7;
          rig.rightForearm.rotation.z = Math.sin(elapsed * 20) * 0.35;
        } else {
          rig.rightArm.rotation.x = heightBoost + Math.sin(elapsed * 5) * 0.06;
          rig.rightForearm.rotation.x = -0.6;
          rig.rightArm.rotation.z = 0;
        }

        // Advance repair progress
        const nextProg = Math.min(
          1,
          repairProgressRef.current + dt / Math.max(activeDef.repairDurationSec, 1)
        );
        repairProgressRef.current = nextProg;

        // Periodic tool sound pulse
        soundPulseTimer += dt;
        if (soundPulseTimer >= 0.24) {
          soundPulseTimer = 0;
          const snd: SoundKind =
            toolId === 'torque-wrench' || toolId === 'lockwire-pliers'
              ? 'ratchet'
              : toolId === 'blend-stone'
                ? 'grind'
                : 'beep';
          playMechanicSound(audioCtxRef, soundEnabledRef.current, snd);
        }

        // Emit sparks for mechanical tools
        const showSparks = toolId === 'blend-stone' || toolId === 'torque-wrench';
        sparkPoints.visible = showSparks;
        if (showSparks) {
          for (let i = 0; i < SPARK_COUNT; i++) {
            sparkLifeArr[i] -= dt * 2.2;
            if (sparkLifeArr[i] <= 0) {
              sparkLifeArr[i] = 0.25 + Math.random() * 0.45;
              sparkPosArr[i * 3] = activeDef.defectWorldPos[0];
              sparkPosArr[i * 3 + 1] = activeDef.defectWorldPos[1];
              sparkPosArr[i * 3 + 2] = activeDef.defectWorldPos[2];
              sparkVelArr[i * 3] = (Math.random() - 0.5) * 1.8;
              sparkVelArr[i * 3 + 1] = Math.random() * 1.4 - 0.2;
              sparkVelArr[i * 3 + 2] = (Math.random() - 0.3) * 1.8;
            } else {
              sparkVelArr[i * 3 + 1] -= 4.2 * dt;
              sparkPosArr[i * 3] += sparkVelArr[i * 3] * dt;
              sparkPosArr[i * 3 + 1] += sparkVelArr[i * 3 + 1] * dt;
              sparkPosArr[i * 3 + 2] += sparkVelArr[i * 3 + 2] * dt;
            }
          }
          (sparkGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        }

        if (nextProg >= 1) {
          isRepairingRef.current = false;
          setIsRepairing(false);
          setRepairProgress(1);
          sparkPoints.visible = false;

          // Update 3D defect mesh into repaired serviceable hardware
          const handles = defectVisualsRef.current[activeDef.id];
          if (handles) {
            handles.faultGroup.visible = false;
            handles.repairedGroup.visible = true;
            const ringMat = handles.ringMesh.material as THREE.MeshStandardMaterial;
            ringMat.color.setHex(0x10b981);
            ringMat.emissive.setHex(0x059669);
          }

          const currentList = repairedByEngineRef.current[curEngine.id] || [];
          if (!currentList.includes(activeDef.id)) {
            const updated = [...currentList, activeDef.id];
            const updatedMap = { ...repairedByEngineRef.current, [curEngine.id]: updated };
            repairedByEngineRef.current = updatedMap;
            setRepairedByEngine(updatedMap);
            playMechanicSound(audioCtxRef, soundEnabledRef.current, 'complete');

            if (updated.length === curDefects.length) {
              setStatusMessage(
                `All ${curDefects.length} defects rectified on ${curEngine.name}! Return the tool to the red trolley (FOD check) before signing off.`
              );
            } else {
              setStatusMessage(`Verified ${activeDef.code}: ${activeDef.repairedSummary}`);
            }
          }
        }
      } else {
        sparkPoints.visible = false;
        const carrying = Boolean(heldToolRef.current);
        const targetShoulder = carrying ? -0.52 : Math.sin(walkPhase) * (isMoving ? 0.34 : 0);
        const targetElbow = carrying ? -0.78 : -0.1;
        rig.rightArm.rotation.x = THREE.MathUtils.damp(
          rig.rightArm.rotation.x,
          targetShoulder,
          10,
          dt
        );
        rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0, 10, dt);
        rig.rightForearm.rotation.x = THREE.MathUtils.damp(
          rig.rightForearm.rotation.x,
          targetElbow,
          10,
          dt
        );
        rig.rightForearm.rotation.z = THREE.MathUtils.damp(
          rig.rightForearm.rotation.z,
          0,
          10,
          dt
        );
      }

      // Gentle beacon spin on unrepaired defect rings (when markers enabled)
      const doneForEngine = repairedByEngineRef.current[curEngine.id] || [];
      curDefects.forEach((def, idx) => {
        const h = defectVisualsRef.current[def.id];
        if (!h) return;
        h.ringMesh.visible = showDefectMarkersRef.current;
        if (!showDefectMarkersRef.current) return;
        const done = doneForEngine.includes(def.id);
        if (!done) {
          h.ringMesh.rotation.y = elapsed * 1.4 + idx;
          h.ringMesh.scale.setScalar(
            selectedDefectRef.current === def.id ? 1.15 + Math.sin(elapsed * 4) * 0.08 : 0.92
          );
        } else {
          h.ringMesh.rotation.y = 0;
          h.ringMesh.scale.setScalar(0.85);
        }
      });

      // Throttled HUD state sync (~12 Hz) for proximity & live repair bar
      if (uiSyncTimer >= 0.08) {
        uiSyncTimer = 0;
        const closeTrolley = rig.root.position.distanceTo(TROLLEY_STAND_POS) < 1.2;
        setNearTrolley(closeTrolley);

        let closestDef: string | null = null;
        let closestDist = 1.15;
        for (const d of curDefects) {
          _charPosVec.set(...d.standPos);
          const dist = rig.root.position.distanceTo(_charPosVec);
          if (dist < closestDist) {
            closestDist = dist;
            closestDef = d.id;
          }
        }
        setNearDefectId(closestDef);
        if (isRepairingRef.current) {
          setRepairProgress(repairProgressRef.current);
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      envTex.dispose();

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh || (obj as THREE.Points).isPoints) {
          mesh.geometry?.dispose();
          const mat = mesh.material;
          if (Array.isArray(mat)) {
            mat.forEach((m) => {
              if ('map' in m && m.map) (m.map as THREE.Texture).dispose();
              m.dispose();
            });
          } else if (mat) {
            if ('map' in mat && mat.map) (mat.map as THREE.Texture).dispose();
            mat.dispose();
          }
        }
      });

      renderer.dispose();
      engineHostRef.current = null;
      defectsHostRef.current = null;
      processHostRef.current = null;
      processVisualRef.current = null;
      fanRotorRef.current = null;
      defectVisualsRef.current = {};
      if (container) container.innerHTML = '';
    };
  }, [walkToDefect, walkToTrolleyAndHandleTool]);

  // Swap 3D engine geometry, 7 defect assemblies, and process flow particles dynamically when engine type changes
  useEffect(() => {
    const engineHost = engineHostRef.current;
    const defectsHost = defectsHostRef.current;
    const processHost = processHostRef.current;
    if (!engineHost || !defectsHost) return;

    walkCmdRef.current = null;
    isRepairingRef.current = false;
    setIsRepairing(false);
    repairProgressRef.current = 0;
    setRepairProgress(0);
    setProcessStageIndex(0);

    disposeGroupChildren(engineHost);
    disposeGroupChildren(defectsHost);
    disposeGroupChildren(processHost);

    const { group: standGroup, fanRotor } = buildEngineStandAndTurbofan(
      maxAnisotropyRef.current,
      activeEngine.id
    );
    engineHost.add(standGroup);
    fanRotorRef.current = fanRotor;

    if (processHost) {
      const nextProc = buildEngineProcessVisuals(activeEngine.id, 1.68);
      processHost.add(nextProc.root);
      processVisualRef.current = nextProc;
      processHost.visible = showProcessFlowRef.current;
    }

    const doneIds = repairedByEngineRef.current[activeEngine.id] || [];
    const nextVisuals: Record<string, DefectVisualHandles> = {};
    activeEngine.defects.forEach((def) => {
      const h = buildDefectVisuals(def);
      const done = doneIds.includes(def.id);
      h.faultGroup.visible = !done;
      h.repairedGroup.visible = done;
      h.ringMesh.visible = showDefectMarkersRef.current;
      if (done) {
        const ringMat = h.ringMesh.material as THREE.MeshStandardMaterial;
        ringMat.color.setHex(0x10b981);
        ringMat.emissive.setHex(0x059669);
      }
      defectsHost.add(h.root);
      nextVisuals[def.id] = h;
    });
    defectVisualsRef.current = nextVisuals;

    const firstPending =
      activeEngine.defects.find((d) => !doneIds.includes(d.id)) || activeEngine.defects[0];
    setSelectedDefectId(firstPending.id);
    selectedDefectRef.current = firstPending.id;
    setStatusMessage(
      `Mounted ${activeEngine.name} (${activeEngine.categoryLabel}) — ${activeEngine.defects.length} physical defects ready to inspect & repair.`
    );
  }, [activeEngine]);

  const activeIsRepaired = repairedIds.includes(activeDefect.id);
  const requiredTool = REPAIR_TOOLS.find((t) => t.id === activeDefect.requiredToolId)!;
  const toolMatchesActive = heldToolId === activeDefect.requiredToolId;

  const liveTelemetryLabel = useMemo(() => {
    const pct = Math.round(repairProgress * 100);
    if (activeDefect.requiredToolId === 'torque-wrench') {
      return `Torque: ${(repairProgress * 42).toFixed(1)} / 42.0 Nm`;
    }
    if (activeDefect.requiredToolId === 'multimeter') {
      return repairProgress >= 0.99 ? 'Continuity: 0.02 Ω Verified' : `Testing Continuity: ${pct}%`;
    }
    if (activeDefect.requiredToolId === 'blend-stone') {
      return `18,000 RPM Blend: ${pct}%`;
    }
    if (activeDefect.requiredToolId === 'lockwire-pliers') {
      return `Twists: ${Math.round(repairProgress * 7)} / 7 per inch`;
    }
    return `Borescope Scan: ${pct}%`;
  }, [activeDefect.requiredToolId, repairProgress]);

  return (
    <div className="space-y-3">
      {/* Educational Aviation Safety Banner + Engine Type Selector Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-950">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <span className="font-semibold">Simulated Hangar Training Exercise Only:</span> Practice FOD-controlled tool selection across all 5 engine types. Real maintenance requires an approved AMM and licensed engineer release.
          </div>
        </div>
      </div>

      {/* 5-Engine Type Selector Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {REPAIR_ENGINES.map((eng) => {
          const doneCount = (repairedByEngine[eng.id] || []).length;
          const totalCount = eng.defects.length;
          const isSelected = eng.id === activeEngineType;
          const complete = doneCount === totalCount;
          return (
            <button
              key={eng.id}
              type="button"
              onClick={() => setActiveEngineType(eng.id)}
              className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer shrink-0 flex items-center gap-2.5 ${
                isSelected
                  ? 'bg-slate-900 border-sky-500 text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-sky-300'
              }`}
            >
              <div>
                <div className="text-[10px] uppercase tracking-wider font-semibold text-sky-500">
                  {eng.categoryLabel}
                </div>
                <div className="text-xs font-semibold leading-tight">{eng.name}</div>
              </div>
              <span
                className={`text-[11px] font-mono-num px-1.5 py-0.5 rounded-md font-semibold ${
                  complete
                    ? 'bg-emerald-500/20 text-emerald-500'
                    : isSelected
                      ? 'bg-slate-800 text-amber-300'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                {doneCount}/{totalCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main 3D Repair Bay Stage */}
      <div
        ref={stageContainerRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-50 bg-[#0B1628] h-[100dvh] w-screen select-none'
            : 'relative rounded-2xl overflow-hidden border border-slate-800 bg-[#0B1628] repair-stage-box select-none'
        }
      >
        {/* Isolated WebGL Canvas Container */}
        <div ref={canvasMountRef} className="w-full h-full touch-none cursor-grab active:cursor-grabbing" />

        {contextLost && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center text-white p-6 text-center z-30">
            <AlertTriangle className="w-8 h-8 text-amber-400 mb-2" />
            <div className="font-semibold">WebGL Context Interrupted</div>
            <p className="text-xs text-slate-300 mt-1">
              Click Reset Bay to reinitialize the 3D hangar hardware context.
            </p>
            <button
              type="button"
              onClick={handleResetBay}
              className="mt-3 px-4 py-2 rounded-lg bg-sky-600 text-xs font-semibold cursor-pointer"
            >
              Reset Bay
            </button>
          </div>
        )}

        {/* Unified Top HUD Stack (Flex column prevents toast/card from ever overlapping buttons) */}
        <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex flex-col gap-1.5 pointer-events-none">
          {controlsOpen ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="pointer-events-auto flex flex-wrap items-center gap-2 bg-slate-950/92 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-xs text-white">
                  <span className="font-semibold text-sky-300">
                    Bay 04 · {activeEngine.name}
                  </span>
                  {isFullscreen && (
                    <select
                      aria-label="Select engine type"
                      value={activeEngineType}
                      onChange={(e) => setActiveEngineType(e.target.value as RepairEngineType)}
                      className="bg-slate-900 border border-slate-700 rounded-md px-1.5 py-0.5 text-[11px] text-slate-200 cursor-pointer"
                    >
                      {REPAIR_ENGINES.map((eng) => (
                        <option key={eng.id} value={eng.id}>
                          {eng.categoryLabel} · {eng.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <span className="text-slate-500">|</span>
                  <span className="font-mono-num">
                    <strong className={allRepaired ? 'text-emerald-400' : 'text-amber-300'}>
                      {repairedIds.length}/{activeDefects.length}
                    </strong>
                  </span>
                  <span className="text-slate-500 hidden sm:inline">|</span>
                  <span className="hidden sm:inline">
                    In Hand:{' '}
                    <strong className={heldToolSpec ? 'text-sky-300' : 'text-emerald-400'}>
                      {heldToolSpec ? heldToolSpec.shortName : 'Empty (FOD Safe)'}
                    </strong>
                  </span>
                </div>

                <div className="pointer-events-auto flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowProcessFlow((p) => !p)}
                    title="Show 3D engine operating process"
                    className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                      showProcessFlow
                        ? 'bg-orange-500/20 border-orange-400 text-orange-300'
                        : 'bg-slate-950/92 border-slate-700/80 text-slate-200 hover:text-white'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">
                      {showProcessFlow ? 'Process On' : 'Process'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowDefectMarkers((m) => !m)}
                    title={showDefectMarkers ? 'Hide 3D defect beacon rings' : 'Show 3D defect beacon rings'}
                    className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                      showDefectMarkers
                        ? 'bg-slate-950/92 border-slate-700/80 text-amber-300 hover:text-white'
                        : 'bg-slate-900/90 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    {showDefectMarkers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span className="hidden md:inline">
                      {showDefectMarkers ? 'Markers On' : 'Markers Off'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !isFullscreen;
                      setIsFullscreen(next);
                      if (next) {
                        const el = stageContainerRef.current as (HTMLDivElement & { requestFullscreen?: () => Promise<void> }) | null;
                        el?.requestFullscreen?.().catch(() => {});
                        (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape')?.catch(() => {});
                      } else {
                        if (document.fullscreenElement) {
                          document.exitFullscreen?.().catch(() => {});
                        }
                        (screen.orientation as unknown as { unlock?: () => void })?.unlock?.();
                      }
                      window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
                    }}
                    title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen / Horizontal Mode'}
                    className="p-1.5 sm:p-2 rounded-xl bg-slate-950/92 border border-slate-700/80 text-slate-200 hover:text-white cursor-pointer"
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((s) => !s)}
                    title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                    className="p-1.5 sm:p-2 rounded-xl bg-slate-950/92 border border-slate-700/80 text-slate-200 hover:text-white cursor-pointer"
                  >
                    {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetBay}
                    title="Reset Bay"
                    className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-slate-950/92 border border-slate-700/80 text-xs font-medium text-slate-200 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setControlsOpen(false)}
                    title="Hide UI overlays for full 3D perspective (H)"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950/92 border border-slate-700/80 text-xs font-medium text-sky-300 hover:text-white cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hide</span>
                  </button>
                </div>
              </div>

              {/* Status Toast (normal flow below top bar, never overlaps buttons) */}
              {!showProcessFlow && (
                <div className="flex justify-center">
                  <div className="max-w-2xl px-3 py-1 rounded-lg bg-slate-950/88 border border-slate-700/70 text-[11px] text-slate-200 text-center">
                    {statusMessage}
                  </div>
                </div>
              )}

              {/* Live 3D Engine Operating Process Inspector */}
              {showProcessFlow && (
                <div className="pointer-events-auto self-end w-full sm:w-[400px] bg-slate-950/92 border border-slate-700/85 rounded-2xl p-3 text-white space-y-2 shadow-xl">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-orange-400">
                        Live Engine Process · {activeEngine.categoryLabel}
                      </div>
                      <div className="text-xs font-semibold text-white truncate">
                        {activeProcess.cycleName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProcessAutoCycle((a) => !a)}
                      title={processAutoCycle ? 'Pause stage cycle' : 'Auto-cycle stages'}
                      className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[10px] font-medium text-slate-200 hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {processAutoCycle ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      {processAutoCycle ? 'Cycling' : 'Paused'}
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    {activeProcess.stages.map((st, idx) => {
                      const active = idx === processStageIndex;
                      return (
                        <button
                          key={st.step}
                          type="button"
                          onClick={() => {
                            setProcessAutoCycle(false);
                            setProcessStageIndex(idx);
                          }}
                          className={`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${
                            active
                              ? 'bg-slate-800 border-sky-400 text-white'
                              : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Step {st.step}
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-sky-300">
                        {activeProcess.stages[processStageIndex].label}
                      </span>
                      <span className="font-mono-num text-[10px] text-amber-300">
                        {activeProcess.stages[processStageIndex].metrics}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      {activeProcess.stages[processStageIndex].explanation}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-sky-400" /> Intake/Cold
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-amber-400" /> Compress
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-orange-500" /> Burn
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-red-500" /> Exhaust
                    </span>
                    {(activeEngineType === 'turboprop' || activeEngineType === 'turboshaft') && (
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" /> Shaft Drive
                      </span>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Ultra-minimal corner pill in Full Perspective mode */
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setShowProcessFlow((p) => !p)}
                title="Toggle 3D engine airflow process"
                className={`pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                  showProcessFlow
                    ? 'bg-orange-500/25 border-orange-400 text-orange-200'
                    : 'bg-slate-950/75 border-slate-700/80 text-slate-200 hover:text-white'
                }`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Process</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = !isFullscreen;
                  setIsFullscreen(next);
                  if (next) {
                    const el = stageContainerRef.current as (HTMLDivElement & { requestFullscreen?: () => Promise<void> }) | null;
                    el?.requestFullscreen?.().catch(() => {});
                    (screen.orientation as unknown as { lock?: (o: string) => Promise<void> })?.lock?.('landscape')?.catch(() => {});
                  } else {
                    if (document.fullscreenElement) {
                      document.exitFullscreen?.().catch(() => {});
                    }
                    (screen.orientation as unknown as { unlock?: () => void })?.unlock?.();
                  }
                  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
                }}
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen / Horizontal Mode'}
                className="pointer-events-auto p-1.5 rounded-xl bg-slate-950/75 border border-slate-700/80 text-slate-200 hover:text-white cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setControlsOpen(true)}
                title="Show Tools, Defects & Controls (H)"
                className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/85 border border-sky-500/60 text-xs font-semibold text-sky-300 hover:text-white shadow-lg cursor-pointer"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                Show UI
              </button>
            </div>
          )}
        </div>

        {/* Minimal Floating Action Prompt when UI is hidden */}
        {!controlsOpen && (nearDefectId || nearTrolley || isRepairing) && (
          <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2">
            {nearDefectId && !repairedIds.includes(nearDefectId) && (
              <button
                type="button"
                onClick={triggerRepairAction}
                className="px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-semibold shadow-lg cursor-pointer inline-flex items-center gap-1.5"
              >
                <Hammer className="w-3.5 h-3.5" />
                {isRepairing ? liveTelemetryLabel : 'Repair Nearby Defect (F)'}
              </button>
            )}
            {nearTrolley && heldToolId && (
              <button
                type="button"
                onClick={() => walkToTrolleyAndHandleTool('return-only')}
                className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold shadow-lg cursor-pointer inline-flex items-center gap-1.5"
              >
                <PackageCheck className="w-3.5 h-3.5" />
                Return {heldToolSpec?.shortName} (E)
              </button>
            )}
          </div>
        )}

        {/* Mobile Touch D-Pad (shown only when controlsOpen so Full Perspective is 100% clear) */}
        {controlsOpen && (
          <div className="lg:hidden absolute left-2.5 bottom-[208px] sm:bottom-[192px] [@media(max-height:540px)]:bottom-auto [@media(max-height:540px)]:top-1/2 [@media(max-height:540px)]:-translate-y-1/2 z-10 grid grid-cols-3 gap-1 w-24">
            <div />
            {(
              [
                { keyName: 'w', label: 'Walk forward', icon: <ArrowUp className="w-3.5 h-3.5" /> },
                { keyName: 'a', label: 'Walk left', icon: <ArrowLeft className="w-3.5 h-3.5" /> },
                { keyName: 's', label: 'Walk backward', icon: <ArrowDown className="w-3.5 h-3.5" /> },
                { keyName: 'd', label: 'Walk right', icon: <ArrowRight className="w-3.5 h-3.5" /> },
              ] as const
            ).map((btn, idx) => {
              const cell = (
                <button
                  key={btn.keyName}
                  type="button"
                  aria-label={btn.label}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    walkCmdRef.current = null;
                    keysPressedRef.current.add(btn.keyName);
                  }}
                  onPointerUp={() => keysPressedRef.current.delete(btn.keyName)}
                  onPointerLeave={() => keysPressedRef.current.delete(btn.keyName)}
                  onPointerCancel={() => keysPressedRef.current.delete(btn.keyName)}
                  className="w-7 h-7 rounded-lg bg-slate-950/88 border border-slate-700 text-slate-200 active:bg-sky-600 active:text-white flex items-center justify-center touch-none cursor-pointer"
                >
                  {btn.icon}
                </button>
              );
              return idx === 0 ? (
                <React.Fragment key="top-row">
                  {cell}
                  <div />
                </React.Fragment>
              ) : (
                cell
              );
            })}
          </div>
        )}

        {/* Collapsible Bottom Technician Control Dock */}
        {controlsOpen && (
          <div className="absolute bottom-2.5 left-2.5 right-2.5 sm:bottom-3 sm:left-3 sm:right-3 z-10 bg-slate-950/94 border border-slate-700/85 rounded-2xl p-2.5 sm:p-3.5 text-white space-y-2 sm:space-y-3">
            {/* Row 1: Defect Navigation + Active Task & Repair Action */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
              {/* 7 Defect Quick-Walk Buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:flex-wrap lg:overflow-visible">
                <span className="text-[11px] text-slate-400 mr-1 inline-flex items-center gap-1 shrink-0">
                  <Footprints className="w-3.5 h-3.5 text-sky-400" />
                  Defect:
                </span>
                {activeDefects.map((def) => {
                  const done = repairedIds.includes(def.id);
                  const selected = selectedDefectId === def.id;
                  const nearby = nearDefectId === def.id;
                  return (
                    <button
                      key={def.id}
                      type="button"
                      onClick={() => walkToDefect(def, false)}
                      className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0 ${
                        done
                          ? 'bg-emerald-950/70 border-emerald-500/50 text-emerald-300'
                          : selected
                            ? 'bg-sky-600 border-sky-400 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-sky-500'
                      }`}
                    >
                      {done && <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                      <span>{def.code}</span>
                      {nearby && !done && (
                        <span className="text-[10px] text-amber-300 font-semibold">· At Spot</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Active Defect Primary Action + Mobile Hide Shortcut */}
              <div className="flex items-center justify-between sm:justify-start gap-2">
                {fodCleared ? (
                  <button
                    type="button"
                    disabled={workOrderSigned}
                    onClick={handleSignOffWorkOrder}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                      workOrderSigned
                        ? 'bg-emerald-700 text-white cursor-default'
                        : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                    }`}
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    {workOrderSigned
                      ? `Work Order Signed (${submittedScore}%)`
                      : 'Sign Off Work Order (+XP)'}
                  </button>
                ) : allRepaired && heldToolId ? (
                  <button
                    type="button"
                    onClick={() => walkToTrolleyAndHandleTool('return-only')}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
                  >
                    <PackageCheck className="w-4 h-4" />
                    Return {heldToolSpec?.shortName} (FOD)
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={activeIsRepaired}
                    onClick={triggerRepairAction}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      activeIsRepaired
                        ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-600/50 cursor-default'
                        : toolMatchesActive
                          ? isRepairing
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                          : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    {activeIsRepaired
                      ? `${activeDefect.code} Rectified`
                      : isRepairing
                        ? liveTelemetryLabel
                        : toolMatchesActive
                          ? `${activeDefect.actionVerb} (F)`
                          : `Need ${requiredTool.shortName}`}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setControlsOpen(false)}
                  className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-[11px] font-medium text-sky-300 cursor-pointer shrink-0"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  Hide
                </button>
              </div>
            </div>

            {/* Active Defect Detail & Progress Bar */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-3 items-center pt-1.5 sm:pt-2 border-t border-slate-800">
              <div className="lg:col-span-5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-amber-300">{activeDefect.code}</span>
                  <span className="font-semibold text-white truncate">{activeDefect.title}</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {activeIsRepaired ? activeDefect.repairedSummary : activeDefect.faultSummary}
                </div>
                {isRepairing && (
                  <div className="mt-1.5 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all duration-75"
                      style={{ width: `${Math.round(repairProgress * 100)}%` }}
                    />
                  </div>
                )}
              </div>

              {/* FOD Shadow-Foam Tool Trolley Slots */}
              <div className="lg:col-span-7 flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:flex-wrap lg:overflow-visible lg:justify-end">
                <span className="text-[11px] text-slate-400 mr-1 inline-flex items-center gap-1 shrink-0">
                  <Wrench className="w-3.5 h-3.5 text-rose-400" />
                  Trolley{nearTrolley ? ' (Near)' : ''}:
                </span>
                {REPAIR_TOOLS.map((tool) => {
                  const inHand = heldToolId === tool.id;
                  const isReqForActive =
                    !activeIsRepaired && activeDefect.requiredToolId === tool.id;
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => walkToTrolleyAndHandleTool(tool.id)}
                      title={tool.usage}
                      className={`px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer shrink-0 ${
                        inHand
                          ? 'bg-sky-600 border-sky-300 text-white'
                          : isReqForActive
                            ? 'bg-amber-950/60 border-amber-400 text-amber-200 hover:bg-amber-900/60'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {inHand ? `Return ${tool.shortName}` : tool.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hidden sm:flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 pt-1">
              <span>
                Controls: <strong className="text-slate-200">WASD / Arrows</strong> Walk ·{' '}
                <strong className="text-slate-200">Click Floor / Tool / Defect</strong> Auto-Move ·{' '}
                <strong className="text-slate-200">F / Space</strong> Repair ·{' '}
                <strong className="text-slate-200">E</strong> Grab/Return Tool ·{' '}
                <strong className="text-slate-200">H</strong> Hide UI ·{' '}
                <strong className="text-slate-200">Drag</strong> Orbit Camera
              </span>
              <span>Spec Target: {activeDefect.targetSpec}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
