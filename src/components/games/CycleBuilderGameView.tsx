import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  Gauge,
  HelpCircle,
  Info,
  Layers,
  RotateCcw,
  Sparkles,
  Thermometer,
  Wind,
  XCircle,
} from 'lucide-react';
import {
  BRAYTON_PROCESSES,
  BRAYTON_PV_MODEL_NOTE,
  BraytonProcessId,
  computeCycleBuilderSummary,
  CYCLE_BUILDER_ASSESSMENT,
  CYCLE_STAGES,
  CycleBuilderSummaryReport,
  CycleStageId,
  evaluateBraytonMapping,
  evaluateCycleSequence,
  STATION_CHALLENGES,
  STATION_COMPARISONS,
  STATION_ILLUSTRATIVE_DISCLAIMER,
} from '../../data/phase2Games';
import { aeroAudio } from '../../lib/audio';
import { POWERPLANT_GAME_XP_REWARDS } from '../../lib/gamification';
import { PowerplantGameCompletionPayload } from '../../types/aerolearn';
import { PowerplantGameRecord } from '../../types/gamification';
import {
  AeroButton,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroProgressBar,
  AeroSectionHeader,
  AeroStatusBadge,
  AeroTabs,
} from '../ui';

export type CycleBuilderMode = 'learn' | 'sequence' | 'cycle' | 'station' | 'assessment';

export interface CycleBuilderGameViewProps {
  existingRecord?: PowerplantGameRecord;
  onCompleteGame: (payload: PowerplantGameCompletionPayload) => void;
  onBackToHub: () => void;
  onOpenChapter: (chapterId: string) => void;
}

const INITIAL_SHUFFLED_ORDER: CycleStageId[] = [
  'combustion',
  'intake',
  'exhaust',
  'compression',
  'turbine',
];

const MODE_TABS: { id: CycleBuilderMode; label: string }[] = [
  { id: 'learn', label: '1. Learn Mode' },
  { id: 'sequence', label: '2. Sequence Mode' },
  { id: 'cycle', label: '3. Cycle (P-V) Mode' },
  { id: 'station', label: '4. Station Mode' },
  { id: 'assessment', label: '5. Assessment' },
];

export const CycleBuilderGameView: React.FC<CycleBuilderGameViewProps> = ({
  existingRecord,
  onCompleteGame,
  onBackToHub,
  onOpenChapter,
}) => {
  const [mode, setMode] = useState<CycleBuilderMode>('learn');
  const [selectedStageId, setSelectedStageId] = useState<CycleStageId>('intake');
  const [hoveredProcessId, setHoveredProcessId] = useState<BraytonProcessId | null>(null);

  // Sequence Mode state
  const [sequenceOrder, setSequenceOrder] = useState<CycleStageId[]>(INITIAL_SHUFFLED_ORDER);
  const [sequenceChecked, setSequenceChecked] = useState<boolean>(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Cycle (Brayton 4-Process Mapping) Mode state
  const [braytonAssignments, setBraytonAssignments] = useState<
    Partial<Record<BraytonProcessId, CycleStageId>>
  >({});
  const [braytonChecked, setBraytonChecked] = useState<boolean>(false);

  // Station Mode state
  const [selectedStationId, setSelectedStationId] = useState<CycleStageId>('compression');
  const [stationAnswers, setStationAnswers] = useState<Record<string, string>>({});
  const [stationChecked, setStationChecked] = useState<boolean>(false);

  // Assessment Mode state
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, string>>({});
  const [assessmentChecked, setAssessmentChecked] = useState<boolean>(false);

  // Summary Report state
  const [summaryReport, setSummaryReport] = useState<CycleBuilderSummaryReport | null>(null);

  const selectedStage = useMemo(
    () => CYCLE_STAGES.find((s) => s.id === selectedStageId) ?? CYCLE_STAGES[0],
    [selectedStageId]
  );

  const activeBraytonId = hoveredProcessId ?? selectedStage.braytonProcessId;
  const activeBrayton = useMemo(
    () => BRAYTON_PROCESSES.find((p) => p.id === activeBraytonId) ?? BRAYTON_PROCESSES[0],
    [activeBraytonId]
  );

  const sequenceEval = useMemo(() => evaluateCycleSequence(sequenceOrder), [sequenceOrder]);
  const braytonEval = useMemo(
    () => evaluateBraytonMapping(braytonAssignments),
    [braytonAssignments]
  );

  const stageById = useMemo(() => new Map(CYCLE_STAGES.map((s) => [s.id, s])), []);

  const handleSelectMode = (next: string) => {
    aeroAudio.playUiSound('tab');
    setMode(next as CycleBuilderMode);
  };

  const swapSequencePositions = (indexA: number, indexB: number) => {
    if (
      indexA < 0 ||
      indexB < 0 ||
      indexA >= sequenceOrder.length ||
      indexB >= sequenceOrder.length ||
      indexA === indexB
    ) {
      return;
    }
    aeroAudio.playUiSound('card');
    setSequenceOrder((prev) => {
      const next = [...prev];
      const temp = next[indexA];
      next[indexA] = next[indexB];
      next[indexB] = temp;
      return next;
    });
    setSequenceChecked(false);
  };

  const handleCheckSequence = () => {
    setSequenceChecked(true);
    aeroAudio.playUiSound(sequenceEval.isAllCorrect ? 'success' : 'error');
  };

  const handleCheckBrayton = () => {
    setBraytonChecked(true);
    aeroAudio.playUiSound(
      braytonEval.correctCount === braytonEval.totalCount ? 'success' : 'click'
    );
  };

  const handleCheckStations = () => {
    setStationChecked(true);
    const correctCount = STATION_CHALLENGES.filter(
      (q) => stationAnswers[q.id] === q.correctAnswer
    ).length;
    aeroAudio.playUiSound(
      correctCount === STATION_CHALLENGES.length ? 'success' : 'click'
    );
  };

  const handleFinalizeAssessmentAndSummary = () => {
    setAssessmentChecked(true);
    setSequenceChecked(true);
    setBraytonChecked(true);
    setStationChecked(true);

    const summary = computeCycleBuilderSummary({
      sequenceOrder,
      braytonAssignments,
      stationAnswers,
      assessmentAnswers,
    });
    setSummaryReport(summary);
    aeroAudio.playUiSound(summary.passed ? 'quizComplete' : 'click');

    onCompleteGame({
      gameId: 'cycle-builder',
      level: 1,
      score: summary.overallScore,
      passed: summary.passed,
      summaryNote: `Cycle Builder: ${summary.overallScore}% (Sequence ${summary.sequenceAccuracy}%, Brayton ${summary.braytonAccuracy}%, Stations ${summary.stationAccuracy}%)`,
    });
  };

  const handleReplay = () => {
    aeroAudio.playUiSound('nav');
    setSequenceOrder([...INITIAL_SHUFFLED_ORDER]);
    setSequenceChecked(false);
    setBraytonAssignments({});
    setBraytonChecked(false);
    setStationAnswers({});
    setStationChecked(false);
    setAssessmentAnswers({});
    setAssessmentChecked(false);
    setSummaryReport(null);
    setMode('learn');
  };

  const braytonAssignedCount = Object.values(braytonAssignments).filter(Boolean).length;
  const stationAnsweredCount = STATION_CHALLENGES.filter((q) => Boolean(stationAnswers[q.id])).length;
  const assessAnsweredCount = CYCLE_BUILDER_ASSESSMENT.filter(
    (q) => Boolean(assessmentAnswers[q.id])
  ).length;

  const rewardXp = POWERPLANT_GAME_XP_REWARDS['cycle-builder'];

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="activities"
        eyebrow="LEVEL 01 MINI-GAME · GAS TURBINE FUNDAMENTALS"
        title="Cycle Builder"
        description="Interactive Brayton Cycle & 5-stage airflow sequencer: connect Intake, Compression, Combustion, Turbine, and Exhaust to ideal P-V thermodynamic processes and station trends."
        stats={[
          {
            label: 'Best Score',
            value: existingRecord && existingRecord.attempts > 0 ? `${existingRecord.bestScore}%` : '—',
          },
          {
            label: 'Status',
            value: existingRecord?.completed ? 'Completed' : 'In Progress',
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
                onOpenChapter('ch-01');
              }}
            >
              Revise Ch. 01
            </AeroButton>
          </div>
        }
      />

      {/* Mode Switcher + Progress */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <AeroTabs
          items={MODE_TABS}
          value={mode}
          onChange={handleSelectMode}
        />
        <AeroMetadataLine
          items={[
            `Seq ${sequenceChecked ? `${sequenceEval.accuracyPercent}%` : 'Ready'}`,
            `Brayton ${braytonAssignedCount}/4`,
            `Stations ${stationAnsweredCount}/${STATION_CHALLENGES.length}`,
            `Quiz ${assessAnsweredCount}/${CYCLE_BUILDER_ASSESSMENT.length}`,
          ]}
        />
      </div>

      {/* Persistent Interactive Dual Schematic: 5 Physical Gas-Turbine Stations + 4-Process Brayton P-V Diagram */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: 5-Stage Gas Path Cross-Section Strip */}
        <AeroPanel padding="default" className="xl:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <AeroSectionHeader title="5 Physical Engine Airflow Stations" />
            <AeroStatusBadge tone="info" label={selectedStage.ataRef} />
          </div>

          <div
            role="list"
            aria-label="Gas turbine five physical stations"
            className="grid grid-cols-5 gap-1.5 sm:gap-2"
          >
            {CYCLE_STAGES.map((stage) => {
              const isSelected = stage.id === selectedStageId;
              const toneColor =
                stage.id === 'combustion'
                  ? 'border-orange-500/60 bg-orange-500/15 text-orange-300'
                  : stage.id === 'turbine'
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                    : stage.id === 'compression'
                      ? 'border-sky-500/60 bg-sky-500/15 text-sky-300'
                      : stage.id === 'exhaust'
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                        : 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300';

              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setSelectedStageId(stage.id);
                    setSelectedStationId(stage.id);
                  }}
                  className={`p-2 sm:p-2.5 rounded-[var(--aero-radius-md)] border text-left transition-all cursor-pointer ${
                    isSelected
                      ? `${toneColor} ring-2 ring-[var(--aero-secondary)] shadow-[var(--aero-shadow-glow-cyan)]`
                      : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold opacity-85">{stage.order}</div>
                  <div className="text-[11px] sm:text-xs font-display font-bold truncate">
                    {stage.label}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Schematic SVG Cross-Section Flow Strip */}
          <div className="rounded-[var(--aero-radius-lg)] bg-[#0A111E] border border-slate-700/70 p-3">
            <svg
              viewBox="0 0 500 132"
              className="w-full h-auto"
              role="img"
              aria-label="Simplified gas turbine longitudinal cross-section from Intake to Exhaust"
            >
              {/* Divergent Intake */}
              <polygon
                points="14,32 98,24 98,108 14,100"
                fill={selectedStageId === 'intake' ? 'rgba(6,182,212,0.28)' : 'rgba(30,41,59,0.75)'}
                stroke={selectedStageId === 'intake' ? '#22D3EE' : '#475569'}
                strokeWidth="2"
                className="cursor-pointer"
                onClick={() => setSelectedStageId('intake')}
              />
              <text x="56" y="70" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontWeight="bold">
                1. INTAKE
              </text>

              {/* Convergent Axial Compressor */}
              <polygon
                points="102,24 196,38 196,94 102,108"
                fill={selectedStageId === 'compression' ? 'rgba(14,165,233,0.3)' : 'rgba(30,41,59,0.75)'}
                stroke={selectedStageId === 'compression' ? '#38BDF8' : '#475569'}
                strokeWidth="2"
                className="cursor-pointer"
                onClick={() => setSelectedStageId('compression')}
              />
              <text x="149" y="70" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontWeight="bold">
                2. COMPR.
              </text>

              {/* Annular Combustor */}
              <rect
                x="200"
                y="34"
                width="92"
                height="64"
                rx="6"
                fill={selectedStageId === 'combustion' ? 'rgba(249,115,22,0.35)' : 'rgba(67,20,7,0.75)'}
                stroke={selectedStageId === 'combustion' ? '#FB923C' : '#9A3412'}
                strokeWidth="2"
                className="cursor-pointer"
                onClick={() => setSelectedStageId('combustion')}
              />
              <text x="246" y="70" textAnchor="middle" fill="#FFEDD5" fontSize="10" fontWeight="bold">
                3. COMBUST.
              </text>

              {/* Divergent Turbine */}
              <polygon
                points="296,38 390,26 390,106 296,94"
                fill={selectedStageId === 'turbine' ? 'rgba(245,158,11,0.32)' : 'rgba(30,41,59,0.75)'}
                stroke={selectedStageId === 'turbine' ? '#FBBF24' : '#475569'}
                strokeWidth="2"
                className="cursor-pointer"
                onClick={() => setSelectedStageId('turbine')}
              />
              <text x="343" y="70" textAnchor="middle" fill="#FEF3C7" fontSize="10" fontWeight="bold">
                4. TURBINE
              </text>

              {/* Convergent Exhaust Nozzle */}
              <polygon
                points="394,26 486,44 486,88 394,106"
                fill={selectedStageId === 'exhaust' ? 'rgba(16,185,129,0.28)' : 'rgba(30,41,59,0.75)'}
                stroke={selectedStageId === 'exhaust' ? '#34D399' : '#475569'}
                strokeWidth="2"
                className="cursor-pointer"
                onClick={() => setSelectedStageId('exhaust')}
              />
              <text x="440" y="70" textAnchor="middle" fill="#D1FAE5" fontSize="10" fontWeight="bold">
                5. EXHAUST
              </text>

              {/* Central Coupling Shaft connecting Compressor & Turbine */}
              <line x1="112" y1="86" x2="380" y2="86" stroke="#94A3B8" strokeWidth="3" strokeDasharray="5 3" />
              <text x="246" y="122" textAnchor="middle" fill="#94A3B8" fontSize="9">
                Gas Flow Direction → (Turbine drives Compressor via concentric shaft)
              </text>
            </svg>
          </div>

          {/* Active Stage Readout */}
          <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-display font-bold text-[var(--aero-text-primary)]">
                {selectedStage.order}. {selectedStage.label} — {selectedStage.shortTitle}
              </span>
              <span className="text-[11px] font-mono text-[var(--aero-accent-text)]">
                {selectedStage.ductGeometry}
              </span>
            </div>
            <p className="text-[var(--aero-text-secondary)] leading-relaxed">
              {selectedStage.thermodynamicAction}
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="p-2 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)]">
                <div className="text-[10px] text-[var(--aero-text-muted)] flex items-center gap-1">
                  <Gauge className="w-3 h-3 text-sky-400" /> Pressure
                </div>
                <div className="font-semibold text-[11px] text-[var(--aero-text-primary)] mt-0.5">
                  {selectedStage.pressureChange}
                </div>
              </div>
              <div className="p-2 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)]">
                <div className="text-[10px] text-[var(--aero-text-muted)] flex items-center gap-1">
                  <Thermometer className="w-3 h-3 text-orange-400" /> Temp
                </div>
                <div className="font-semibold text-[11px] text-[var(--aero-text-primary)] mt-0.5">
                  {selectedStage.temperatureChange}
                </div>
              </div>
              <div className="p-2 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)]">
                <div className="text-[10px] text-[var(--aero-text-muted)] flex items-center gap-1">
                  <Wind className="w-3 h-3 text-emerald-400" /> Velocity
                </div>
                <div className="font-semibold text-[11px] text-[var(--aero-text-primary)] mt-0.5">
                  {selectedStage.velocityChange}
                </div>
              </div>
            </div>
          </div>
        </AeroPanel>

        {/* Right: Ideal Brayton Cycle P-V Thermodynamic Diagram */}
        <AeroPanel padding="default" className="xl:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <AeroSectionHeader title="Ideal Brayton Cycle P-V Diagram (4 Processes)" />
            <AeroStatusBadge tone="warning" label={`Active: ${activeBrayton.stepCode}`} />
          </div>

          <div className="rounded-[var(--aero-radius-lg)] bg-[#0A111E] border border-slate-700/70 p-3">
            <svg
              viewBox="0 0 420 270"
              className="w-full h-auto"
              role="img"
              aria-label="Ideal Brayton Cycle Pressure versus Specific Volume P-V thermodynamic loop"
            >
              <defs>
                <marker
                  id="braytonArrow"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#F8FAFC" />
                </marker>
              </defs>

              {/* Subtle grid */}
              {[60, 110, 160, 210].map((y) => (
                <line key={y} x1="56" y1={y} x2="395" y2={y} stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
              ))}
              {[120, 190, 260, 330].map((x) => (
                <line key={x} x1={x} y1="26" x2={x} y2="235" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
              ))}

              {/* Axes */}
              <line x1="56" y1="235" x2="56" y2="22" stroke="#94A3B8" strokeWidth="2" />
              <line x1="56" y1="235" x2="398" y2="235" stroke="#94A3B8" strokeWidth="2" />
              <text x="16" y="132" transform="rotate(-90 16 132)" fill="#CBD5E1" fontSize="11" fontWeight="bold" textAnchor="middle">
                Pressure (P) ↑
              </text>
              <text x="230" y="258" fill="#CBD5E1" fontSize="11" fontWeight="bold" textAnchor="middle">
                Specific Volume (V) →
              </text>

              {/* Isobar guide annotations */}
              <text x="64" y="71" fill="#FB923C" fontSize="9">
                P_high (Combustion P≈const)
              </text>
              <text x="64" y="218" fill="#34D399" fontSize="9">
                P_atm (Exhaust / Ambient Closure)
              </text>

              {/* Closed loop curves */}
              {BRAYTON_PROCESSES.map((proc) => {
                const isActive = proc.id === activeBraytonId;
                return (
                  <g
                    key={proc.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredProcessId(proc.id)}
                    onMouseLeave={() => setHoveredProcessId(null)}
                    onClick={() => {
                      aeroAudio.playUiSound('click');
                      setHoveredProcessId(proc.id);
                    }}
                  >
                    <path
                      d={proc.svgPathD}
                      fill="none"
                      stroke={proc.curveColor}
                      strokeWidth={isActive ? 5 : 3}
                      strokeOpacity={isActive ? 1 : 0.6}
                      strokeDasharray={proc.id === 'constant-pressure-heat-rejection' ? '6 4' : undefined}
                    />
                    {/* Directional arrow marker */}
                    <polygon
                      points="-6,-4 6,0 -6,4"
                      fill={isActive ? '#FFFFFF' : proc.curveColor}
                      transform={`translate(${proc.arrowPoint.x}, ${proc.arrowPoint.y}) rotate(${proc.arrowPoint.angleDeg})`}
                    />
                  </g>
                );
              })}

              {/* Cycle State Vertices 1, 2, 3, 4 */}
              {BRAYTON_PROCESSES.map((proc, idx) => (
                <g key={proc.stateStart.label}>
                  <circle
                    cx={proc.stateStart.x}
                    cy={proc.stateStart.y}
                    r="6"
                    fill="#0F172A"
                    stroke={proc.curveColor}
                    strokeWidth="2.5"
                  />
                  <text
                    x={proc.stateStart.x + (idx === 1 ? -10 : idx === 2 ? 10 : idx === 0 ? -12 : 12)}
                    y={proc.stateStart.y + (idx === 1 || idx === 2 ? -10 : 16)}
                    fill="#F8FAFC"
                    fontSize="11"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    {idx + 1}
                  </text>
                </g>
              ))}

              {/* Center Label */}
              <text x="255" y="148" textAnchor="middle" fill="#94A3B8" fontSize="10" fontWeight="bold">
                Net Useful Cycle Work (W_net)
              </text>
            </svg>
          </div>

          {/* Interactive Process Leg Selector + Tooltip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {BRAYTON_PROCESSES.map((proc) => {
              const isActive = proc.id === activeBraytonId;
              return (
                <button
                  key={proc.id}
                  type="button"
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setHoveredProcessId(proc.id);
                  }}
                  className={`p-2 rounded-[var(--aero-radius-md)] border text-left text-[11px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[var(--aero-info-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] font-semibold'
                      : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)]'
                  }`}
                >
                  <div className="font-mono font-bold text-[10px]" style={{ color: proc.curveColor }}>
                    {proc.stepCode}
                  </div>
                  <div className="truncate">{proc.shortLabel}</div>
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1.5 text-xs">
            <div className="font-display font-bold text-[var(--aero-text-primary)]">
              {activeBrayton.title}
            </div>
            <p className="text-[var(--aero-text-secondary)]">{activeBrayton.pvPathSummary}</p>
            <div className="text-[11px] text-[var(--aero-accent-text)] font-medium">
              {activeBrayton.mappedPhysicalStages} · {activeBrayton.heatOrWorkTransfer}
            </div>
            <div className="text-[11px] text-[var(--aero-text-muted)] flex items-start gap-1.5 pt-1 border-t border-[var(--aero-border)]">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-400" />
              <span>{BRAYTON_PV_MODEL_NOTE}</span>
            </div>
          </div>
        </AeroPanel>
      </div>

      {/* Mode Workspace */}
      {mode === 'learn' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <AeroSectionHeader title="Mode 1 · Guided Gas-Turbine Flow Walkthrough" />
            <AeroButton
              variant="accent"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                setMode('sequence');
              }}
            >
              Proceed to Sequence Mode
            </AeroButton>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {CYCLE_STAGES.map((stage) => {
              const active = stage.id === selectedStageId;
              return (
                <div
                  key={stage.id}
                  onClick={() => {
                    aeroAudio.playUiSound('card');
                    setSelectedStageId(stage.id);
                    setHoveredProcessId(null);
                  }}
                  className={`p-3 rounded-[var(--aero-radius-lg)] border cursor-pointer transition-all space-y-1.5 ${
                    active
                      ? 'bg-[var(--aero-info-soft)] border-[var(--aero-secondary)]'
                      : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)]'
                  }`}
                >
                  <div className="text-[10px] font-mono font-bold text-[var(--aero-accent-text)]">
                    {stage.code}
                  </div>
                  <div className="font-display font-bold text-xs text-[var(--aero-text-primary)]">
                    {stage.label}
                  </div>
                  <p className="text-[11px] text-[var(--aero-text-secondary)] leading-relaxed">
                    {stage.mechanicalSummary}
                  </p>
                  <div className="text-[10px] text-[var(--aero-text-muted)] pt-1 border-t border-[var(--aero-border)]">
                    <strong>Key:</strong> {stage.keyTakeaway}
                  </div>
                </div>
              );
            })}
          </div>
        </AeroPanel>
      )}

      {mode === 'sequence' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <AeroSectionHeader title="Mode 2 · Sequence the 5 Gas-Turbine Stages" />
              <p className="text-xs text-[var(--aero-text-muted)] mt-0.5">
                Drag cards or use Up / Down controls to arrange continuous airflow from Slot 1 (Inlet) to Slot 5 (Exhaust). Wrong slots preserve your progress for easy retry.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <AeroButton
                variant="secondary"
                size="sm"
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => {
                  aeroAudio.playUiSound('click');
                  setSequenceOrder([...INITIAL_SHUFFLED_ORDER]);
                  setSequenceChecked(false);
                }}
              >
                Reset Order
              </AeroButton>
              <AeroButton
                variant="primary"
                size="sm"
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                onClick={handleCheckSequence}
              >
                Validate Sequence
              </AeroButton>
            </div>
          </div>

          <div className="space-y-2">
            {sequenceOrder.map((stageId, idx) => {
              const stage = stageById.get(stageId)!;
              const feedback = sequenceEval.positionFeedback[idx];
              const borderClass = sequenceChecked
                ? feedback.isCorrect
                  ? 'border-[var(--aero-success-border)] bg-[var(--aero-success-soft)]'
                  : 'border-rose-500/60 bg-rose-500/10'
                : 'border-[var(--aero-border)] bg-[var(--aero-surface-subtle)]';

              return (
                <div
                  key={`${stageId}-${idx}`}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null) swapSequencePositions(dragIndex, idx);
                    setDragIndex(null);
                  }}
                  className={`p-3 rounded-[var(--aero-radius-lg)] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${borderClass}`}
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] font-mono font-bold text-xs flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-xs sm:text-sm text-[var(--aero-text-primary)] flex items-center gap-2">
                        <span>{stage.label}</span>
                        <span className="text-[11px] font-normal text-[var(--aero-text-muted)]">
                          — {stage.shortTitle}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--aero-text-secondary)]">
                        {stage.mechanicalSummary}
                      </p>
                      {sequenceChecked && !feedback.isCorrect && (
                        <div className="text-[11px] text-rose-400 font-medium mt-0.5 flex items-center gap-1">
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Slot #{idx + 1} receives airflow after{' '}
                            {idx === 0 ? 'freestream entry' : `Station #${idx}`}. Hint: Look for{' '}
                            {stageById.get(feedback.expectedId)?.shortTitle}.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    <AeroButton
                      variant="secondary"
                      size="sm"
                      disabled={idx === 0}
                      aria-label={`Move ${stage.label} up`}
                      onClick={() => swapSequencePositions(idx, idx - 1)}
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </AeroButton>
                    <AeroButton
                      variant="secondary"
                      size="sm"
                      disabled={idx === sequenceOrder.length - 1}
                      aria-label={`Move ${stage.label} down`}
                      onClick={() => swapSequencePositions(idx, idx + 1)}
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </AeroButton>
                  </div>
                </div>
              );
            })}
          </div>

          {sequenceChecked && (
            <div
              className={`p-3 rounded-[var(--aero-radius-lg)] border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                sequenceEval.isAllCorrect
                  ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)] text-[var(--aero-success-text)]'
                  : 'bg-[var(--aero-warning-soft)] border-[var(--aero-warning-border)] text-[var(--aero-warning-text)]'
              }`}
            >
              <span>
                {sequenceEval.isAllCorrect
                  ? 'Exact gas-path order confirmed: Intake → Compression → Combustion → Turbine → Exhaust (100%).'
                  : `${sequenceEval.correctPositions}/${sequenceEval.totalPositions} positions correct (${sequenceEval.accuracyPercent}%). Adjust the highlighted cards above—your correct slots stay in place!`}
              </span>
              {sequenceEval.isAllCorrect && (
                <AeroButton
                  variant="accent"
                  size="sm"
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => {
                    aeroAudio.playUiSound('nav');
                    setMode('cycle');
                  }}
                >
                  Next: Cycle (P-V) Mode
                </AeroButton>
              )}
            </div>
          )}
        </AeroPanel>
      )}

      {mode === 'cycle' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <AeroSectionHeader title="Mode 3 · Map the 4 Ideal Brayton P-V Processes" />
              <p className="text-xs text-[var(--aero-text-muted)] mt-0.5">
                Assign each closed-cycle Brayton thermodynamic process leg (1→2, 2→3, 3→4, 4→1) to its physical gas-turbine stage or exhaust atmospheric closure.
              </p>
            </div>
            <AeroButton
              variant="primary"
              size="sm"
              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
              onClick={handleCheckBrayton}
            >
              Verify Brayton Mapping
            </AeroButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {BRAYTON_PROCESSES.map((proc) => {
              const selected = braytonAssignments[proc.id] ?? '';
              const evalDetail = braytonEval.details[proc.id];
              return (
                <div
                  key={proc.id}
                  onMouseEnter={() => setHoveredProcessId(proc.id)}
                  onMouseLeave={() => setHoveredProcessId(null)}
                  className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-[var(--aero-text-primary)]">
                      {proc.title}
                    </span>
                    <span
                      className="text-[10px] font-mono px-2 py-0.5 rounded-[var(--aero-radius-sm)] border"
                      style={{
                        borderColor: proc.curveColor,
                        color: proc.curveColor,
                      }}
                    >
                      {proc.stepCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--aero-text-secondary)]">{proc.tooltip}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {(['compression', 'combustion', 'turbine', 'exhaust'] as CycleStageId[]).map(
                      (choiceId) => {
                        const stageName =
                          choiceId === 'exhaust'
                            ? 'Exhaust (Atmosphere Closure)'
                            : stageById.get(choiceId)!.label;
                        const active = selected === choiceId;
                        return (
                          <button
                            key={choiceId}
                            type="button"
                            onClick={() => {
                              aeroAudio.playUiSound('quizSelect');
                              setBraytonAssignments((prev) => ({ ...prev, [proc.id]: choiceId }));
                              setBraytonChecked(false);
                              setHoveredProcessId(proc.id);
                            }}
                            className={`px-2.5 py-1.5 rounded-[var(--aero-radius-md)] border text-[11px] font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--aero-secondary)] text-[#090D16] border-[var(--aero-secondary)]'
                                : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                            }`}
                          >
                            {stageName}
                          </button>
                        );
                      }
                    )}
                  </div>

                  {braytonChecked && (
                    <div
                      className={`text-[11px] font-medium flex items-center gap-1.5 ${
                        evalDetail.isCorrect
                          ? 'text-[var(--aero-success-text)]'
                          : 'text-rose-400'
                      }`}
                    >
                      {evalDetail.isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {evalDetail.isCorrect
                          ? `Verified: ${proc.mappedPhysicalStages}`
                          : `Review: Expected ${
                              evalDetail.expectedStage === 'exhaust'
                                ? 'Exhaust (Atmosphere Closure)'
                                : stageById.get(evalDetail.expectedStage)!.label
                            } (${proc.heatOrWorkTransfer}).`}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {braytonChecked && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--aero-border)] text-xs">
              <span className="font-semibold text-[var(--aero-text-primary)]">
                Brayton Mapping Score: {braytonEval.correctCount}/{braytonEval.totalCount} (
                {braytonEval.accuracyPercent}%)
              </span>
              <AeroButton
                variant="accent"
                size="sm"
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                onClick={() => {
                  aeroAudio.playUiSound('nav');
                  setMode('station');
                }}
              >
                Next: Station Comparison Mode
              </AeroButton>
            </div>
          )}
        </AeroPanel>
      )}

      {mode === 'station' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <AeroSectionHeader title="Mode 4 · Station Pressure, Temperature & Velocity Comparison" />
              <p className="text-xs text-[var(--aero-text-muted)] mt-0.5">
                Compare relative thermodynamic trends from Inlet to Exhaust, then answer the 4 physics comparison checks.
              </p>
            </div>
            <AeroStatusBadge tone="neutral" label="Illustrative Normalized Indices" />
          </div>

          <div className="p-2.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] text-[11px] text-[var(--aero-info-text)] flex items-start gap-2">
            <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>{STATION_ILLUSTRATIVE_DISCLAIMER}</span>
          </div>

          {/* 5-Station Interactive Bar Matrix */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {STATION_COMPARISONS.map((st) => {
              const active = st.stationId === selectedStationId;
              return (
                <button
                  key={st.stationId}
                  type="button"
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setSelectedStationId(st.stationId);
                    setSelectedStageId(st.stationId);
                  }}
                  className={`p-3 rounded-[var(--aero-radius-lg)] border text-left space-y-2.5 transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--aero-info-soft)] border-[var(--aero-secondary)]'
                      : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)]'
                  }`}
                >
                  <div>
                    <div className="text-[10px] font-mono text-[var(--aero-accent-text)] font-bold">
                      STATION 0{st.stationNumber}
                    </div>
                    <div className="font-display font-bold text-xs text-[var(--aero-text-primary)]">
                      {st.label}
                    </div>
                  </div>

                  <div className="space-y-1.5 text-[10px]">
                    <div>
                      <div className="flex justify-between text-[var(--aero-text-muted)] mb-0.5">
                        <span>Pressure</span>
                        <span className="font-mono">{st.pressureIndex}</span>
                      </div>
                      <AeroProgressBar value={st.pressureIndex} max={100} tone="cyan" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[var(--aero-text-muted)] mb-0.5">
                        <span>Temperature</span>
                        <span className="font-mono">{st.temperatureIndex}</span>
                      </div>
                      <AeroProgressBar value={st.temperatureIndex} max={100} tone="amber" />
                    </div>
                    <div>
                      <div className="flex justify-between text-[var(--aero-text-muted)] mb-0.5">
                        <span>Velocity</span>
                        <span className="font-mono">{st.velocityIndex}</span>
                      </div>
                      <AeroProgressBar value={st.velocityIndex} max={100} tone="success" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {(() => {
            const detail =
              STATION_COMPARISONS.find((s) => s.stationId === selectedStationId) ??
              STATION_COMPARISONS[0];
            return (
              <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs space-y-1">
                <div className="font-display font-bold text-[var(--aero-text-primary)]">
                  {detail.stationName}
                </div>
                <p className="text-[var(--aero-text-secondary)]">{detail.physicsExplanation}</p>
                <div className="text-[11px] text-[var(--aero-text-muted)]">
                  P: <strong>{detail.pressureLabel}</strong> · T:{' '}
                  <strong>{detail.temperatureLabel}</strong> · V:{' '}
                  <strong>{detail.velocityLabel}</strong>
                </div>
              </div>
            );
          })()}

          {/* Station Quiz Checks */}
          <div className="space-y-3 pt-2 border-t border-[var(--aero-border)]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-display font-bold text-[var(--aero-text-primary)]">
                Station Trend Checks
              </span>
              <AeroButton variant="primary" size="sm" onClick={handleCheckStations}>
                Check Station Answers
              </AeroButton>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {STATION_CHALLENGES.map((q) => {
                const chosen = stationAnswers[q.id];
                const isCorrect = chosen === q.correctAnswer;
                return (
                  <div
                    key={q.id}
                    className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2 text-xs"
                  >
                    <div className="font-semibold text-[var(--aero-text-primary)]">{q.prompt}</div>
                    <div className="space-y-1">
                      {q.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            aeroAudio.playUiSound('quizSelect');
                            setStationAnswers((prev) => ({ ...prev, [q.id]: opt }));
                            setStationChecked(false);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-[var(--aero-radius-md)] border text-[11px] transition-colors cursor-pointer ${
                            chosen === opt
                              ? 'bg-[var(--aero-info-soft)] border-[var(--aero-secondary)] font-semibold text-[var(--aero-text-primary)]'
                              : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    {stationChecked && (
                      <div
                        className={`text-[11px] p-2 rounded-[var(--aero-radius-sm)] border ${
                          isCorrect
                            ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)] text-[var(--aero-success-text)]'
                            : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                        }`}
                      >
                        {isCorrect ? 'Correct: ' : `Answer: ${q.correctAnswer}. `}
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end">
              <AeroButton
                variant="accent"
                size="sm"
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                onClick={() => {
                  aeroAudio.playUiSound('nav');
                  setMode('assessment');
                }}
              >
                Next: Final Cycle Assessment
              </AeroButton>
            </div>
          </div>
        </AeroPanel>
      )}

      {mode === 'assessment' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <AeroSectionHeader title="Mode 5 · Cycle Builder Concept Assessment & Completion" />
              <p className="text-xs text-[var(--aero-text-muted)] mt-0.5">
                Answer the thermodynamics concept questions, then submit to generate your Cycle Builder mastery summary. First passing completion awards +{rewardXp} XP.
              </p>
            </div>
            <AeroButton
              variant="accent"
              size="md"
              leftIcon={<ClipboardCheck className="w-4 h-4" />}
              onClick={handleFinalizeAssessmentAndSummary}
            >
              Finish & Grade Cycle Builder
            </AeroButton>
          </div>

          <div className="space-y-3">
            {CYCLE_BUILDER_ASSESSMENT.map((q, idx) => {
              const chosen = assessmentAnswers[q.id];
              const isCorrect = chosen === q.correctAnswer;
              return (
                <div
                  key={q.id}
                  className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-[var(--aero-text-primary)]">
                      {idx + 1}. {q.prompt}
                    </span>
                    <AeroStatusBadge tone="neutral" label={q.topicTag} />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          aeroAudio.playUiSound('quizSelect');
                          setAssessmentAnswers((prev) => ({ ...prev, [q.id]: opt }));
                        }}
                        className={`text-left px-3 py-2 rounded-[var(--aero-radius-md)] border text-[11px] transition-colors cursor-pointer ${
                          chosen === opt
                            ? 'bg-[var(--aero-info-soft)] border-[var(--aero-secondary)] font-semibold text-[var(--aero-text-primary)]'
                            : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {assessmentChecked && (
                    <div
                      className={`text-[11px] p-2.5 rounded-[var(--aero-radius-sm)] border ${
                        isCorrect
                          ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)] text-[var(--aero-success-text)]'
                          : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                      }`}
                    >
                      <strong>{isCorrect ? 'Verified:' : 'Correction:'}</strong> {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </AeroPanel>
      )}

      {/* Completion Summary Card */}
      {summaryReport && (
        <AeroPanel
          variant="elevated"
          padding="default"
          className="space-y-4 border-2 border-[var(--aero-secondary)]"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-[var(--aero-accent-text)]" />
                <h3 className="text-base font-display font-bold text-[var(--aero-text-primary)]">
                  Cycle Builder Completion Summary
                </h3>
                <AeroStatusBadge
                  tone={summaryReport.passed ? 'nominal' : 'warning'}
                  label={summaryReport.passed ? 'Mission Passed' : 'Needs Review (<70%)'}
                />
              </div>
              <p className="text-xs text-[var(--aero-text-secondary)]">
                Composite score combines Sequence (25%), Brayton Mapping (25%), Station Trends (20%), and Concept Quiz (30%).
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-mono font-bold text-[var(--aero-text-primary)]">
                {summaryReport.overallScore}%
              </div>
              <div className="text-[11px] text-[var(--aero-text-muted)]">
                {summaryReport.correctCount} correct · {summaryReport.incorrectCount} missed
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[11px] text-[var(--aero-text-muted)]">Sequence Accuracy</div>
              <div className="text-lg font-mono font-bold text-[var(--aero-text-primary)]">
                {summaryReport.sequenceAccuracy}%
              </div>
            </div>
            <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[11px] text-[var(--aero-text-muted)]">Brayton P-V Understanding</div>
              <div className="text-lg font-mono font-bold text-[var(--aero-text-primary)]">
                {summaryReport.braytonAccuracy}%
              </div>
            </div>
            <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[11px] text-[var(--aero-text-muted)]">Station Comparison</div>
              <div className="text-lg font-mono font-bold text-[var(--aero-text-primary)]">
                {summaryReport.stationAccuracy}%
              </div>
            </div>
            <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[11px] text-[var(--aero-text-muted)]">Concept Assessment</div>
              <div className="text-lg font-mono font-bold text-[var(--aero-text-primary)]">
                {summaryReport.assessmentAccuracy}%
              </div>
            </div>
          </div>

          {summaryReport.recommendedTopics.length > 0 && (
            <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-xs space-y-1">
              <div className="font-semibold text-[var(--aero-warning-text)] flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" />
                Recommended Topics to Revise
              </div>
              <ul className="list-disc pl-5 text-[11px] text-[var(--aero-text-secondary)] space-y-0.5">
                {summaryReport.recommendedTopics.map((topic) => (
                  <li key={topic}>{topic}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--aero-border)]">
            <AeroButton
              variant="secondary"
              size="sm"
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={handleReplay}
            >
              Replay Cycle Builder
            </AeroButton>
            <AeroButton
              variant="primary"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onBackToHub();
              }}
            >
              Return to Powerplant Hub
            </AeroButton>
          </div>
        </AeroPanel>
      )}
    </div>
  );
};
