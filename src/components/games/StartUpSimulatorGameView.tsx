import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Flame,
  Gauge,
  HelpCircle,
  Info,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Wind,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  classifyIndicationPattern,
  computeStartUpSimulatorSummary,
  evaluateStartSequenceOrder,
  GaugeToneStatus,
  INDICATION_PATTERNS,
  IndicationPatternId,
  StartComponentId,
  StartOrderMilestoneId,
  STARTER_ARCHITECTURE_NOTES,
  STARTUP_ASSESSMENT_QUESTIONS,
  STARTUP_COMPONENT_ID_QUESTIONS,
  STARTUP_EDUCATIONAL_DISCLAIMER,
  STARTUP_GO_NOGO_SCENARIOS,
  STARTUP_ORDERING_MILESTONES,
  STARTUP_REFERENCE_APUS,
  STARTUP_REFERENCE_ENGINES,
  STARTUP_SEQUENCE_STAGES,
  STARTUP_SYSTEM_COMPONENTS,
  StartUpSummaryReport,
} from '../../data/phase4Games';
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
  AeroStatusTone,
  AeroTabs,
} from '../ui';

export type StartUpSimulatorMode =
  | 'explore'
  | 'sequence-sim'
  | 'dashboard'
  | 'go-nogo'
  | 'assessment';

export interface StartUpSimulatorGameViewProps {
  existingRecord?: PowerplantGameRecord;
  onCompleteGame: (payload: PowerplantGameCompletionPayload) => void;
  onBackToHub: () => void;
  onOpenChapter: (chapterId: string) => void;
}

const INITIAL_SHUFFLED_START_ORDER: StartOrderMilestoneId[] = [
  'starter-engage',
  'pre-start-check',
  'ignition-fuel',
  'airflow-buildup',
  'cutout-stabilize',
  'light-off-accel',
];

const MODE_TABS: { id: StartUpSimulatorMode; label: string }[] = [
  { id: 'explore', label: '1. Starter System' },
  { id: 'sequence-sim', label: '2. Start Sequence' },
  { id: 'dashboard', label: '3. Indications Lab' },
  { id: 'go-nogo', label: '4. GO / NO-GO' },
  { id: 'assessment', label: '5. Assessment' },
];

const START_SVG_COORDS: Record<StartComponentId, { x: number; y: number }> = {
  'air-source': { x: 88, y: 76 },
  'pneumatic-manifold': { x: 248, y: 76 },
  'start-valve': { x: 412, y: 76 },
  'air-turbine-starter': { x: 582, y: 76 },
  'accessory-gearbox': { x: 582, y: 205 },
  'core-rotation': { x: 356, y: 205 },
  'starter-cutout': { x: 132, y: 205 },
};

function mapGaugeStatusToBadgeTone(status: GaugeToneStatus): AeroStatusTone {
  if (status === 'critical') return 'error';
  if (status === 'caution') return 'warning';
  if (status === 'inactive') return 'neutral';
  return 'nominal';
}

function mapGaugeStatusToBarTone(status: GaugeToneStatus): 'navy' | 'cyan' | 'success' | 'amber' {
  if (status === 'critical' || status === 'caution') return 'amber';
  if (status === 'inactive') return 'navy';
  return 'success';
}

export const StartUpSimulatorGameView: React.FC<StartUpSimulatorGameViewProps> = ({
  existingRecord,
  onCompleteGame,
  onBackToHub,
  onOpenChapter,
}) => {
  const [mode, setMode] = useState<StartUpSimulatorMode>('explore');
  const [selectedComponentId, setSelectedComponentId] =
    useState<StartComponentId>('air-source');
  const [idAnswers, setIdAnswers] = useState<Record<string, string>>({});
  const [idChecked, setIdChecked] = useState<boolean>(false);

  // Guided sequence simulator + milestone ordering
  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);
  const [sequenceOrder, setSequenceOrder] = useState<StartOrderMilestoneId[]>(
    INITIAL_SHUFFLED_START_ORDER
  );
  const [sequenceChecked, setSequenceChecked] = useState<boolean>(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Indication dashboard + 2-spool vs 3-spool toggle + pattern drill
  const [activePatternId, setActivePatternId] =
    useState<IndicationPatternId>('normal-start');
  const [threeSpoolMode, setThreeSpoolMode] = useState<boolean>(false);
  const [indicationDrillTarget] = useState<IndicationPatternId>('hot-start');
  const [indicationDrillAnswer, setIndicationDrillAnswer] = useState<
    IndicationPatternId | undefined
  >(undefined);
  const [indicationDrillChecked, setIndicationDrillChecked] = useState<boolean>(false);

  // GO / NO-GO state
  const [goNoGoAnswers, setGoNoGoAnswers] = useState<
    Record<string, 'GO' | 'NO-GO' | undefined>
  >({});
  const [goNoGoChecked, setGoNoGoChecked] = useState<boolean>(false);

  // Assessment & summary
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, string>>({});
  const [assessmentChecked, setAssessmentChecked] = useState<boolean>(false);
  const [summaryReport, setSummaryReport] = useState<StartUpSummaryReport | null>(null);

  const selectedComponent = useMemo(
    () =>
      STARTUP_SYSTEM_COMPONENTS.find((c) => c.id === selectedComponentId) ??
      STARTUP_SYSTEM_COMPONENTS[0],
    [selectedComponentId]
  );

  const activeStage = STARTUP_SEQUENCE_STAGES[activeStageIdx] ?? STARTUP_SEQUENCE_STAGES[0];
  const sequenceEval = useMemo(() => evaluateStartSequenceOrder(sequenceOrder), [sequenceOrder]);

  const activePattern = useMemo(
    () =>
      INDICATION_PATTERNS.find((p) => p.id === activePatternId) ?? INDICATION_PATTERNS[0],
    [activePatternId]
  );

  const drillTargetSpec = useMemo(
    () =>
      INDICATION_PATTERNS.find((p) => p.id === indicationDrillTarget) ??
      INDICATION_PATTERNS[3],
    [indicationDrillTarget]
  );

  const handleSelectMode = (next: string) => {
    aeroAudio.playUiSound('tab');
    setMode(next as StartUpSimulatorMode);
  };

  const stepComponent = (delta: number) => {
    aeroAudio.playUiSound('click');
    const idx = STARTUP_SYSTEM_COMPONENTS.findIndex((c) => c.id === selectedComponentId);
    const nextIdx =
      (idx + delta + STARTUP_SYSTEM_COMPONENTS.length) % STARTUP_SYSTEM_COMPONENTS.length;
    setSelectedComponentId(STARTUP_SYSTEM_COMPONENTS[nextIdx].id);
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

  const handleCheckComponentId = () => {
    setIdChecked(true);
    const correct = STARTUP_COMPONENT_ID_QUESTIONS.filter(
      (q) => idAnswers[q.id] === q.correctAnswer
    ).length;
    aeroAudio.playUiSound(
      correct === STARTUP_COMPONENT_ID_QUESTIONS.length ? 'success' : 'click'
    );
  };

  const handleCheckGoNoGo = () => {
    setGoNoGoChecked(true);
    const correct = STARTUP_GO_NOGO_SCENARIOS.filter(
      (s) => goNoGoAnswers[s.id] === s.correctDecision
    ).length;
    aeroAudio.playUiSound(correct === STARTUP_GO_NOGO_SCENARIOS.length ? 'success' : 'click');
  };

  const handleFinalizeAssessment = () => {
    setIdChecked(true);
    setSequenceChecked(true);
    setIndicationDrillChecked(true);
    setGoNoGoChecked(true);
    setAssessmentChecked(true);

    const summary = computeStartUpSimulatorSummary({
      sequenceOrder,
      componentIdAnswers: idAnswers,
      indicationMatchAnswer: indicationDrillAnswer,
      indicationMatchTarget: indicationDrillTarget,
      goNoGoAnswers,
      assessmentAnswers,
    });
    setSummaryReport(summary);
    aeroAudio.playUiSound(summary.passed ? 'quizComplete' : 'click');

    onCompleteGame({
      gameId: 'start-up-simulator',
      level: 4,
      score: summary.overallScore,
      passed: summary.passed,
      summaryNote: `Start-Up Simulator: ${summary.overallScore}% (Sequence ${summary.sequenceAccuracy}%, ID ${summary.componentIdAccuracy}%, GO/NO-GO ${summary.goNoGoAccuracy}%)`,
    });
  };

  const handleRetryMission = () => {
    aeroAudio.playUiSound('nav');
    setIdAnswers({});
    setIdChecked(false);
    setActiveStageIdx(0);
    setSequenceOrder([...INITIAL_SHUFFLED_START_ORDER]);
    setSequenceChecked(false);
    setActivePatternId('normal-start');
    setIndicationDrillAnswer(undefined);
    setIndicationDrillChecked(false);
    setGoNoGoAnswers({});
    setGoNoGoChecked(false);
    setAssessmentAnswers({});
    setAssessmentChecked(false);
    setSummaryReport(null);
    setMode('explore');
  };

  const rewardXp = POWERPLANT_GAME_XP_REWARDS['start-up-simulator'];
  const idAnsweredCount = STARTUP_COMPONENT_ID_QUESTIONS.filter((q) =>
    Boolean(idAnswers[q.id])
  ).length;
  const gngAnsweredCount = STARTUP_GO_NOGO_SCENARIOS.filter((s) =>
    Boolean(goNoGoAnswers[s.id])
  ).length;
  const examAnsweredCount = STARTUP_ASSESSMENT_QUESTIONS.filter((q) =>
    Boolean(assessmentAnswers[q.id])
  ).length;

  const gaugeEntries = useMemo(() => {
    const g = activePattern.gauges;
    const base = [
      { key: 'n1', ...g.n1 },
      { key: 'n2', ...g.n2 },
      ...(threeSpoolMode ? [{ key: 'n3', ...g.n3 }] : []),
      { key: 'egt', ...g.egt },
      { key: 'oilPressure', ...g.oilPressure },
      { key: 'oilTemperature', ...g.oilTemperature },
      { key: 'vibration', ...g.vibration },
      { key: 'fuelFlow', ...g.fuelFlow },
    ];
    return base;
  }, [activePattern, threeSpoolMode]);

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="activities"
        eyebrow="LEVEL 04 MINI-GAME · ATA 75 / 77 / 80 STARTING & INDICATION"
        title="Start-Up Simulator"
        description="Explore how pneumatic or electric starting systems torque the turbine core, master the 9-stage start sequence, interpret qualitative engine indications across 2-spool and 3-spool concepts, and practice GO / NO-GO start decisions."
        stats={[
          {
            label: 'Best Score',
            value:
              existingRecord && existingRecord.attempts > 0
                ? `${existingRecord.bestScore}%`
                : '—',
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
              leftIcon={<BookOpen className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onOpenChapter('ch-10');
              }}
            >
              Read Chapter 10
            </AeroButton>
            <AeroButton
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onBackToHub();
              }}
            >
              Back to Hub
            </AeroButton>
          </div>
        }
      />

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <AeroTabs items={MODE_TABS} value={mode} onChange={handleSelectMode} />
        <AeroMetadataLine
          items={[
            'Qualitative Teaching Trends Only',
            '2-Spool (N1/N2) & 3-Spool (N1/N2/N3)',
            'Pass Threshold ≥ 70%',
          ]}
        />
      </div>

      {/* Explicit Conceptual / Safety Disclaimer */}
      <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] text-xs text-[var(--aero-info-text)] flex items-start gap-2">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{STARTUP_EDUCATIONAL_DISCLAIMER}</span>
      </div>

      {/* MODE 1: STARTER SYSTEM DIAGRAM + ARCHITECTURE DIVERSITY + COMPONENT ID */}
      {mode === 'explore' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            <AeroPanel
              padding="default"
              className="xl:col-span-7 space-y-4 flex flex-col justify-between"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <AeroSectionHeader
                  title="Pneumatic Turbine Starting Torque Path"
                  description="Click any node or step forward to trace compressed bleed air converting into core shaft rotation"
                />
                <div className="flex items-center gap-2">
                  <AeroButton
                    variant="secondary"
                    size="sm"
                    leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                    onClick={() => stepComponent(-1)}
                  >
                    Prev
                  </AeroButton>
                  <AeroButton
                    variant="accent"
                    size="sm"
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    onClick={() => stepComponent(1)}
                  >
                    Next Station
                  </AeroButton>
                </div>
              </div>

              <div className="rounded-[var(--aero-radius-lg)] bg-[#091220] border border-[#1E324F] p-3 overflow-x-auto">
                <svg
                  viewBox="0 0 675 275"
                  className="w-full min-w-[540px] h-auto select-none"
                  role="img"
                  aria-label="Conceptual pneumatic turbine starting schematic from air source through start valve and air turbine starter to engine core and cut-out"
                >
                  <defs>
                    <marker
                      id="start-arrow-pneu"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#38BDF8" />
                    </marker>
                    <marker
                      id="start-arrow-mech"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#F59E0B" />
                    </marker>
                  </defs>

                  <rect
                    x="14"
                    y="16"
                    width="646"
                    height="108"
                    rx="10"
                    fill="rgba(56, 189, 248, 0.06)"
                    stroke="rgba(56, 189, 248, 0.25)"
                    strokeDasharray="4 4"
                  />
                  <text x="26" y="34" fill="#7DD3FC" fontSize="10.5" fontWeight="700">
                    PNEUMATIC ENERGY SUPPLY &amp; CONTROL PATH
                  </text>

                  <rect
                    x="14"
                    y="148"
                    width="646"
                    height="108"
                    rx="10"
                    fill="rgba(245, 158, 11, 0.06)"
                    stroke="rgba(245, 158, 11, 0.25)"
                    strokeDasharray="4 4"
                  />
                  <text x="26" y="246" fill="#FCD34D" fontSize="10.5" fontWeight="700">
                    MECHANICAL TORQUE CONVERSION &amp; SELF-SUSTAINING CUT-OUT
                  </text>

                  {/* Flow paths */}
                  <line
                    x1="152"
                    y1="76"
                    x2="180"
                    y2="76"
                    stroke="#38BDF8"
                    strokeWidth="3"
                    markerEnd="url(#start-arrow-pneu)"
                  />
                  <line
                    x1="312"
                    y1="76"
                    x2="344"
                    y2="76"
                    stroke="#38BDF8"
                    strokeWidth="3"
                    markerEnd="url(#start-arrow-pneu)"
                  />
                  <line
                    x1="476"
                    y1="76"
                    x2="514"
                    y2="76"
                    stroke="#38BDF8"
                    strokeWidth="3"
                    markerEnd="url(#start-arrow-pneu)"
                  />
                  <line
                    x1="582"
                    y1="106"
                    x2="582"
                    y2="170"
                    stroke="#F59E0B"
                    strokeWidth="3"
                    markerEnd="url(#start-arrow-mech)"
                  />
                  <line
                    x1="514"
                    y1="205"
                    x2="428"
                    y2="205"
                    stroke="#F59E0B"
                    strokeWidth="3"
                    markerEnd="url(#start-arrow-mech)"
                  />
                  <line
                    x1="286"
                    y1="205"
                    x2="204"
                    y2="205"
                    stroke="#10B981"
                    strokeWidth="3"
                    markerEnd="url(#start-arrow-mech)"
                  />

                  {STARTUP_SYSTEM_COMPONENTS.map((comp) => {
                    const pos = START_SVG_COORDS[comp.id];
                    const isActive = comp.id === selectedComponentId;
                    const strokeColor =
                      comp.order <= 4
                        ? '#38BDF8'
                        : comp.order === 7
                          ? '#10B981'
                          : '#F59E0B';
                    return (
                      <g
                        key={comp.id}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        onClick={() => {
                          aeroAudio.playUiSound('click');
                          setSelectedComponentId(comp.id);
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <rect
                          x="-66"
                          y="-26"
                          width="132"
                          height="52"
                          rx="8"
                          fill={isActive ? '#152844' : '#0F1C30'}
                          stroke={strokeColor}
                          strokeWidth={isActive ? 2.6 : 1.3}
                        />
                        <text
                          x="0"
                          y="-5"
                          textAnchor="middle"
                          fill={isActive ? '#FFFFFF' : '#E2E8F0'}
                          fontSize="11"
                          fontWeight="700"
                        >
                          {comp.order}. {comp.shortName}
                        </text>
                        <text
                          x="0"
                          y="12"
                          textAnchor="middle"
                          fill={strokeColor}
                          fontSize="9"
                          fontWeight="600"
                        >
                          {comp.order <= 3
                            ? 'Bleed Control'
                            : comp.order === 4
                              ? 'Torque Turbine'
                              : comp.order <= 6
                                ? 'Core Drive'
                                : 'Decouple'}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Starter Architecture Diversity Notice */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                  Starter Architecture Comparison (No Single Design Fits All Aircraft)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                  {STARTER_ARCHITECTURE_NOTES.map((arch) => (
                    <div
                      key={arch.id}
                      className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1"
                    >
                      <div className="font-semibold text-[var(--aero-text-primary)]">
                        {arch.name}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--aero-accent-text)]">
                        {arch.typicalUsage}
                      </div>
                      <p className="text-[11px] text-[var(--aero-text-secondary)] leading-relaxed">
                        {arch.workingPrinciple}
                      </p>
                      <p className="text-[10px] text-[var(--aero-text-muted)]">
                        {arch.keyConsideration}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </AeroPanel>

            {/* Right: Selected Component Concept Card */}
            <AeroPanel padding="default" className="xl:col-span-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <AeroStatusBadge
                  tone={selectedComponent.order <= 4 ? 'info' : 'nominal'}
                  label={`Stage ${selectedComponent.order} of ${STARTUP_SYSTEM_COMPONENTS.length}`}
                />
                <span className="text-[11px] font-mono text-[var(--aero-accent-text)]">
                  {selectedComponent.energyForm}
                </span>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-display font-bold text-[var(--aero-text-primary)]">
                  {selectedComponent.name}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                  {selectedComponent.functionSummary}
                </p>
              </div>

              <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                  Working Principle &amp; Torque Transfer
                </div>
                <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                  {selectedComponent.detailedPrinciple}
                </p>
              </div>

              <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] space-y-1">
                <div className="text-[11px] font-semibold text-[var(--aero-warning-text)] flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5" />
                  Technician &amp; Ramp Safety Note
                </div>
                <p className="text-xs text-[var(--aero-warning-text)] leading-relaxed">
                  {selectedComponent.safetyNote}
                </p>
              </div>

              {/* Verified Reference Engines & APUs Context */}
              <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[#0E1A2D] border border-cyan-500/30 text-slate-200 space-y-2 text-xs">
                <div className="font-semibold text-cyan-300 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" />
                  Verified Catalogue References (Start Context)
                </div>
                <div className="space-y-1 text-[11px] text-slate-300">
                  {STARTUP_REFERENCE_ENGINES.map((e) => (
                    <div key={e.id}>
                      • <strong className="text-white">{e.name}</strong> ({e.category})
                    </div>
                  ))}
                  {STARTUP_REFERENCE_APUS.map((apu) => (
                    <div key={apu.id}>
                      • <strong className="text-white">{apu.name}</strong> —{' '}
                      {apu.pneumaticOutput}
                    </div>
                  ))}
                </div>
              </div>
            </AeroPanel>
          </div>

          {/* Starter Component Identification Drill */}
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Starter & Torque Component Identification"
                description="Verify your understanding of pneumatic ATS, overrunning clutches, and alternative electric start designs"
              />
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                  {idAnsweredCount}/{STARTUP_COMPONENT_ID_QUESTIONS.length} Answered
                </span>
                <AeroButton variant="accent" size="sm" onClick={handleCheckComponentId}>
                  Check Component ID
                </AeroButton>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {STARTUP_COMPONENT_ID_QUESTIONS.map((q, idx) => {
                const picked = idAnswers[q.id];
                const isCorrect = picked === q.correctAnswer;
                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2"
                  >
                    <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                      {idx + 1}. {q.prompt}
                    </div>
                    <div className="space-y-1.5">
                      {q.options.map((opt) => {
                        const selected = picked === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              aeroAudio.playUiSound('quizSelect');
                              setIdAnswers((prev) => ({ ...prev, [q.id]: opt }));
                            }}
                            className={`w-full px-2.5 py-2 rounded-[var(--aero-radius-sm)] text-left text-xs border aero-transition cursor-pointer ${
                              selected
                                ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] font-semibold'
                                : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {idChecked && (
                      <div
                        className={`text-[11px] flex items-start gap-1.5 pt-1 ${
                          isCorrect
                            ? 'text-[var(--aero-success-text)]'
                            : 'text-[var(--aero-warning-text)]'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        ) : (
                          <HelpCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        )}
                        <span>
                          {isCorrect ? 'Correct: ' : `Expected "${q.correctAnswer}": `}
                          {q.explanation}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODE 2: GUIDED 9-STAGE START-UP SIMULATOR + 6-MILESTONE SEQUENCE ORDERING */}
      {mode === 'sequence-sim' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Left: Guided 9-Stage Learning Simulator */}
          <AeroPanel padding="default" className="xl:col-span-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Guided 9-Stage Conceptual Start-Up Walk-Through"
                description="Step from pre-start safety through motoring, ignition, light-off, cut-out, and stabilization"
              />
              <AeroStatusBadge
                tone="info"
                label={`Stage ${activeStage.step} / ${STARTUP_SEQUENCE_STAGES.length}`}
                icon={<Play className="w-3 h-3" />}
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {STARTUP_SEQUENCE_STAGES.map((stage, idx) => (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setActiveStageIdx(idx);
                  }}
                  className={`px-2.5 py-1.5 rounded-[var(--aero-radius-sm)] text-xs font-mono border aero-transition cursor-pointer ${
                    idx === activeStageIdx
                      ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] font-bold'
                      : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-muted)] hover:border-[var(--aero-secondary)]'
                  }`}
                >
                  0{stage.step}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[#0B172A] border border-cyan-500/40 text-slate-100 space-y-3">
              <div className="space-y-1">
                <div className="text-[11px] font-mono text-cyan-300 uppercase tracking-wider">
                  {activeStage.phaseFocus}
                </div>
                <h3 className="text-base sm:text-lg font-display font-bold text-white">
                  {activeStage.title}
                </h3>
              </div>

              <div className="space-y-2 text-xs leading-relaxed">
                <div className="p-2.5 rounded bg-white/5 border border-white/10">
                  <span className="font-semibold text-sky-300">What Happens Conceptually: </span>
                  <span className="text-slate-200">{activeStage.whatHappensConceptually}</span>
                </div>
                <div className="p-2.5 rounded bg-white/5 border border-white/10">
                  <span className="font-semibold text-amber-300">Cockpit Indication Cue: </span>
                  <span className="text-slate-200">{activeStage.indicationCue}</span>
                </div>
                <div className="p-2.5 rounded bg-white/5 border border-white/10">
                  <span className="font-semibold text-emerald-300">Why Order Matters: </span>
                  <span className="text-slate-200">{activeStage.whyItMatters}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  disabled={activeStageIdx === 0}
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setActiveStageIdx((i) => Math.max(0, i - 1));
                  }}
                >
                  Previous Stage
                </AeroButton>
                <AeroButton
                  variant="accent"
                  size="sm"
                  disabled={activeStageIdx === STARTUP_SEQUENCE_STAGES.length - 1}
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setActiveStageIdx((i) =>
                      Math.min(STARTUP_SEQUENCE_STAGES.length - 1, i + 1)
                    );
                  }}
                >
                  Next Stage
                </AeroButton>
              </div>
            </div>
          </AeroPanel>

          {/* Right: 6-Milestone Interactive Ordering Challenge */}
          <AeroPanel padding="default" className="xl:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <AeroSectionHeader
                title="Order the 6 Start-Up Milestones"
                description="Drag rows or use arrows to place safety check, starter engage, core airflow, ignition/fuel, light-off, and cut-out in correct order"
              />
              <AeroStatusBadge
                tone={
                  sequenceChecked
                    ? sequenceEval.isAllCorrect
                      ? 'nominal'
                      : 'warning'
                    : 'neutral'
                }
                label={
                  sequenceChecked
                    ? `${sequenceEval.correctPositions}/${sequenceEval.totalPositions} Correct`
                    : 'Ready'
                }
              />
            </div>

            <div className="space-y-2">
              {sequenceOrder.map((milestoneId, idx) => {
                const milestone = STARTUP_ORDERING_MILESTONES.find((m) => m.id === milestoneId)!;
                const isPosCorrect = sequenceEval.perPositionCorrect[idx];
                return (
                  <div
                    key={milestoneId}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null) {
                        swapSequencePositions(dragIndex, idx);
                        setDragIndex(null);
                      }
                    }}
                    className={`p-3 rounded-[var(--aero-radius-md)] border flex items-center justify-between gap-2 aero-transition ${
                      sequenceChecked
                        ? isPosCorrect
                          ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)]'
                          : 'bg-[var(--aero-warning-soft)] border-[var(--aero-warning-border)]'
                        : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-display font-bold text-[var(--aero-text-primary)] flex items-center gap-2">
                        <span className="font-mono text-[var(--aero-accent-text)]">
                          #{idx + 1}
                        </span>
                        <span>{milestone.title}</span>
                        {sequenceChecked &&
                          (isPosCorrect ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--aero-success-text)] shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-[var(--aero-warning-text)] shrink-0" />
                          ))}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-muted)]">
                        {milestone.hint}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move ${milestone.title} up`}
                        disabled={idx === 0}
                        onClick={() => swapSequencePositions(idx, idx - 1)}
                        className="p-1.5 rounded border border-[var(--aero-border)] bg-[var(--aero-surface)] disabled:opacity-35 hover:border-[var(--aero-secondary)] cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${milestone.title} down`}
                        disabled={idx === sequenceOrder.length - 1}
                        onClick={() => swapSequencePositions(idx, idx + 1)}
                        className="p-1.5 rounded border border-[var(--aero-border)] bg-[var(--aero-surface)] disabled:opacity-35 hover:border-[var(--aero-secondary)] cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <AeroButton
                variant="accent"
                size="sm"
                onClick={() => {
                  setSequenceChecked(true);
                  aeroAudio.playUiSound(sequenceEval.isAllCorrect ? 'success' : 'click');
                }}
              >
                Check Start Sequence ({sequenceEval.accuracyPercent}%)
              </AeroButton>
              <AeroButton
                variant="secondary"
                size="sm"
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => {
                  aeroAudio.playUiSound('click');
                  setSequenceOrder([...INITIAL_SHUFFLED_START_ORDER]);
                  setSequenceChecked(false);
                }}
              >
                Reset Order
              </AeroButton>
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODE 3: INTERACTIVE CONCEPTUAL INDICATION DASHBOARD + DIAGNOSTIC PATTERN MATCH */}
      {mode === 'dashboard' && (
        <div className="space-y-4">
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <AeroSectionHeader
                title="Conceptual Engine Indication Dashboard"
                description="Inspect all 7 qualitative start indication patterns — toggle 2-Spool (N1/N2) vs 3-Spool (N1/N2/N3) concepts"
              />
              <div className="flex flex-wrap items-center gap-2">
                <AeroStatusBadge
                  tone="warning"
                  label="Illustrative Teaching Trends Only — Not OEM Limits"
                />
                <button
                  type="button"
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setThreeSpoolMode((prev) => !prev);
                  }}
                  className={`px-3 py-1.5 rounded-[var(--aero-radius-md)] text-xs font-semibold border aero-transition cursor-pointer ${
                    threeSpoolMode
                      ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)]'
                      : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)]'
                  }`}
                >
                  {threeSpoolMode
                    ? '3-Spool Display: N1 · N2 · N3 (Trent Concept)'
                    : '2-Spool Display: N1 · N2 (Toggle N3)'}
                </button>
              </div>
            </div>

            {/* 7 Pattern Switcher */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {INDICATION_PATTERNS.map((pat) => {
                const isActive = pat.id === activePatternId;
                return (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => {
                      aeroAudio.playUiSound('click');
                      setActivePatternId(pat.id);
                    }}
                    className={`p-2.5 rounded-[var(--aero-radius-md)] text-left border aero-transition cursor-pointer space-y-1 ${
                      isActive
                        ? 'bg-[#132238] border-cyan-400 text-white'
                        : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-cyan-400/60'
                    }`}
                  >
                    <div className="text-[10px] font-mono text-cyan-400 truncate">
                      {pat.categoryLabel}
                    </div>
                    <div className="text-xs font-semibold leading-snug">{pat.title}</div>
                  </button>
                );
              })}
            </div>

            {/* Qualitative Instrument Panel */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {gaugeEntries.map((gauge) => (
                <div
                  key={gauge.key}
                  className="p-3 rounded-[var(--aero-radius-md)] bg-[#0A1322] border border-[#1E324F] space-y-2 text-slate-200"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                      {gauge.label}
                    </span>
                    <AeroStatusBadge
                      tone={mapGaugeStatusToBadgeTone(gauge.status)}
                      label={
                        gauge.status === 'critical'
                          ? 'Alert'
                          : gauge.status === 'caution'
                            ? 'Caution'
                            : 'Normal Band'
                      }
                    />
                  </div>
                  <AeroProgressBar
                    value={gauge.visualLevelPct}
                    max={100}
                    tone={mapGaugeStatusToBarTone(gauge.status)}
                  />
                  <div className="text-xs font-mono text-sky-200">
                    {gauge.descriptiveState}
                  </div>
                </div>
              ))}
            </div>

            {/* Pattern Interpretation Box */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                <div className="font-semibold text-[var(--aero-accent-text)] flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  Observed Trend Summary
                </div>
                <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                  {activePattern.summary}
                </p>
              </div>
              <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                <div className="font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  Underlying Turbine Physics
                </div>
                <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                  {activePattern.educationalInterpretation}
                </p>
              </div>
              <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] space-y-1">
                <div className="font-semibold text-[var(--aero-warning-text)] flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Conceptual Crew Action
                </div>
                <p className="text-[var(--aero-warning-text)] leading-relaxed">
                  {activePattern.recommendedConceptualAction}
                </p>
              </div>
            </div>
          </AeroPanel>

          {/* Diagnostic Pattern Recognition Drill */}
          <AeroPanel padding="default" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Diagnostic Indication Classification Drill"
                description="Classify the observed start symptom signature below (part of Level 04 scoring)"
              />
              <AeroButton
                variant="accent"
                size="sm"
                onClick={() => {
                  setIndicationDrillChecked(true);
                  const ok = classifyIndicationPattern(
                    indicationDrillAnswer,
                    indicationDrillTarget
                  );
                  aeroAudio.playUiSound(ok ? 'success' : 'click');
                }}
              >
                Verify Classification
              </AeroButton>
            </div>

            <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[#0E1A2D] border border-amber-500/35 text-xs space-y-1.5 text-slate-200">
              <div className="font-mono text-amber-300 font-semibold">
                MYSTERY START LOG · OBSERVED TELEMETRY TREND
              </div>
              <div>
                • <strong>N2 / Core Speed:</strong> {drillTargetSpec.gauges.n2.descriptiveState}
              </div>
              <div>
                • <strong>EGT:</strong> {drillTargetSpec.gauges.egt.descriptiveState}
              </div>
              <div>
                • <strong>Fuel Flow:</strong> {drillTargetSpec.gauges.fuelFlow.descriptiveState}
              </div>
              <div>
                • <strong>Summary Cue:</strong> {drillTargetSpec.summary}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {INDICATION_PATTERNS.map((opt) => {
                const picked = indicationDrillAnswer === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      aeroAudio.playUiSound('quizSelect');
                      setIndicationDrillAnswer(opt.id);
                    }}
                    className={`p-2.5 rounded-[var(--aero-radius-sm)] text-left text-xs border aero-transition cursor-pointer ${
                      picked
                        ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] font-semibold'
                        : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                    }`}
                  >
                    {opt.title}
                  </button>
                );
              })}
            </div>

            {indicationDrillChecked && (
              <div
                className={`p-3 rounded-[var(--aero-radius-sm)] text-xs flex items-start gap-2 ${
                  classifyIndicationPattern(indicationDrillAnswer, indicationDrillTarget)
                    ? 'bg-[var(--aero-success-soft)] text-[var(--aero-success-text)]'
                    : 'bg-[var(--aero-warning-soft)] text-[var(--aero-warning-text)]'
                }`}
              >
                {classifyIndicationPattern(indicationDrillAnswer, indicationDrillTarget) ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>
                  {classifyIndicationPattern(indicationDrillAnswer, indicationDrillTarget)
                    ? `Correct (${drillTargetSpec.title}): `
                    : `Expected ${drillTargetSpec.title}: `}
                  {drillTargetSpec.educationalInterpretation}
                </span>
              </div>
            )}
          </AeroPanel>
        </div>
      )}

      {/* MODE 4: GO / NO-GO DECISION TRAINING (7 SCENARIOS) */}
      {mode === 'go-nogo' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AeroSectionHeader
              title="Start-Up GO / NO-GO Decision Training"
              description="Evaluate all 7 conceptual scenarios — judge whether indication progression supports GO or demands an immediate NO-GO abort"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                {gngAnsweredCount}/{STARTUP_GO_NOGO_SCENARIOS.length} Decided
              </span>
              <AeroButton
                variant="accent"
                size="sm"
                leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
                onClick={handleCheckGoNoGo}
              >
                Check Decisions
              </AeroButton>
            </div>
          </div>

          <div className="space-y-3">
            {STARTUP_GO_NOGO_SCENARIOS.map((sc) => {
              const picked = goNoGoAnswers[sc.id];
              const isCorrect = picked === sc.correctDecision;
              return (
                <div
                  key={sc.id}
                  className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono text-[var(--aero-accent-text)]">
                        {sc.topic}
                      </div>
                      <h4 className="text-sm font-display font-bold text-[var(--aero-text-primary)]">
                        {sc.title}
                      </h4>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {(['GO', 'NO-GO'] as const).map((choice) => {
                        const selected = picked === choice;
                        return (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => {
                              aeroAudio.playUiSound('quizSelect');
                              setGoNoGoAnswers((prev) => ({ ...prev, [sc.id]: choice }));
                            }}
                            className={`px-4 py-2 rounded-[var(--aero-radius-md)] text-xs font-bold border aero-transition cursor-pointer ${
                              selected
                                ? choice === 'GO'
                                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                  : 'bg-rose-500/20 border-rose-400 text-rose-300'
                                : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                            }`}
                          >
                            {choice}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <ul className="space-y-1 text-xs text-[var(--aero-text-secondary)]">
                    {sc.observedIndications.map((obs) => (
                      <li key={obs} className="flex items-start gap-1.5">
                        <Wind className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                        <span>{obs}</span>
                      </li>
                    ))}
                  </ul>

                  {goNoGoChecked && (
                    <div
                      className={`p-3 rounded-[var(--aero-radius-md)] text-xs space-y-1 ${
                        isCorrect
                          ? 'bg-[var(--aero-success-soft)] text-[var(--aero-success-text)]'
                          : 'bg-[var(--aero-warning-soft)] text-[var(--aero-warning-text)]'
                      }`}
                    >
                      <div className="font-semibold flex items-center gap-1.5">
                        {isCorrect ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {isCorrect
                            ? `Correct (${sc.correctDecision}): `
                            : `Recommended Decision — ${sc.correctDecision}: `}
                          {sc.explanation}
                        </span>
                      </div>
                      <div className="opacity-90">
                        <strong>Underlying Principle:</strong> {sc.underlyingPrinciple}
                      </div>
                      <div className="opacity-90">
                        <strong>Approved Documentation Check:</strong> {sc.documentationNote}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </AeroPanel>
      )}

      {/* MODE 5: GRADED ASSESSMENT & COMPLETION SUMMARY */}
      {mode === 'assessment' && (
        <div className="space-y-4">
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Level 04 Start-Up Knowledge Assessment"
                description="Complete Starter System, Start Sequence, Indication Classification, GO/NO-GO Scenarios, and Exam questions before grading"
              />
              <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                {examAnsweredCount}/{STARTUP_ASSESSMENT_QUESTIONS.length} Exam Questions Answered
              </span>
            </div>

            <div className="space-y-3">
              {STARTUP_ASSESSMENT_QUESTIONS.map((q, idx) => {
                const picked = assessmentAnswers[q.id];
                const isCorrect = picked === q.correctAnswer;
                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2"
                  >
                    <div className="text-xs sm:text-sm font-semibold text-[var(--aero-text-primary)]">
                      {idx + 1}. {q.prompt}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                      {q.options.map((opt) => {
                        const selected = picked === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              aeroAudio.playUiSound('quizSelect');
                              setAssessmentAnswers((prev) => ({ ...prev, [q.id]: opt }));
                            }}
                            className={`px-3 py-2 rounded-[var(--aero-radius-sm)] text-left text-xs border aero-transition cursor-pointer ${
                              selected
                                ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] font-semibold'
                                : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {assessmentChecked && (
                      <div
                        className={`text-xs flex items-start gap-1.5 ${
                          isCorrect
                            ? 'text-[var(--aero-success-text)]'
                            : 'text-[var(--aero-warning-text)]'
                        }`}
                      >
                        {isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        )}
                        <span>{q.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--aero-border)]">
              <div className="text-xs text-[var(--aero-text-muted)]">
                Score ≥ 70% passes Level 04 and grants +{rewardXp} XP on your first passing completion.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={handleRetryMission}
                >
                  Retry Mission
                </AeroButton>
                <AeroButton
                  variant="accent"
                  size="sm"
                  leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
                  onClick={handleFinalizeAssessment}
                >
                  Submit &amp; Grade Start-Up Simulator
                </AeroButton>
              </div>
            </div>
          </AeroPanel>

          {summaryReport && (
            <AeroPanel padding="default" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Award
                    className={`w-6 h-6 ${
                      summaryReport.passed ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  />
                  <div>
                    <h3 className="text-base sm:text-lg font-display font-bold text-[var(--aero-text-primary)]">
                      Start-Up Simulator Score: {summaryReport.overallScore}% —{' '}
                      {summaryReport.passed ? 'Passed' : 'Revision Recommended'}
                    </h3>
                    <p className="text-xs text-[var(--aero-text-muted)]">
                      {summaryReport.passed
                        ? 'Starting sequence, pneumatic/electric drive concepts, indication interpretation, and GO/NO-GO judgment verified.'
                        : 'Review missed items below and retry to achieve 70%+.'}
                    </p>
                  </div>
                </div>
                <AeroStatusBadge
                  tone={summaryReport.passed ? 'nominal' : 'warning'}
                  label={summaryReport.passed ? 'Mission Passed' : 'Below 70% Threshold'}
                />
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Start Sequence</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.sequenceAccuracy}%
                  </div>
                  <AeroProgressBar value={summaryReport.sequenceAccuracy} max={100} tone="cyan" />
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Component ID</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.componentIdAccuracy}%
                  </div>
                  <AeroProgressBar
                    value={summaryReport.componentIdAccuracy}
                    max={100}
                    tone="cyan"
                  />
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Indication ID</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.indicationMatchAccuracy}%
                  </div>
                  <AeroProgressBar
                    value={summaryReport.indicationMatchAccuracy}
                    max={100}
                    tone="amber"
                  />
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">GO / NO-GO</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.goNoGoAccuracy}%
                  </div>
                  <AeroProgressBar value={summaryReport.goNoGoAccuracy} max={100} tone="amber" />
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Knowledge Exam</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.assessmentAccuracy}%
                  </div>
                  <AeroProgressBar
                    value={summaryReport.assessmentAccuracy}
                    max={100}
                    tone={summaryReport.passed ? 'success' : 'amber'}
                  />
                </div>
              </div>

              {summaryReport.incorrectItems.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--aero-warning-text)]">
                    Incorrect-Answer Review ({summaryReport.incorrectItems.length})
                  </div>
                  <div className="space-y-2">
                    {summaryReport.incorrectItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-warning-border)] text-xs space-y-1"
                      >
                        <div className="font-semibold text-[var(--aero-text-primary)]">
                          [{item.section}] {item.prompt}
                        </div>
                        <div className="text-[var(--aero-warning-text)]">
                          Your answer: {item.userAnswer}
                        </div>
                        <div className="text-[var(--aero-success-text)]">
                          Correct answer: {item.correctAnswer}
                        </div>
                        <div className="text-[var(--aero-text-secondary)]">{item.explanation}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--aero-border)]">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<BookOpen className="w-3.5 h-3.5" />}
                  onClick={() => {
                    aeroAudio.playUiSound('nav');
                    onOpenChapter('ch-10');
                  }}
                >
                  Review Chapter 10 Notes
                </AeroButton>
                <AeroButton
                  variant="primary"
                  size="sm"
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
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
      )}
    </div>
  );
};
