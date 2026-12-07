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
  Box,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Flame,
  Gauge,
  HelpCircle,
  Info,
  PackageCheck,
  RotateCcw,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  computeFaultDetectiveSummary,
  DEPRESERVATION_SEQUENCE_STEPS,
  DepreservationStepId,
  evaluateDepreservationSequence,
  EXPECTED_DEPRESERVATION_ORDER,
  FAULT_DETECTIVE_ASSESSMENT_QUESTIONS,
  FAULT_DETECTIVE_CASES,
  FAULT_DETECTIVE_DISCLAIMER,
  FaultDetectiveSummaryReport,
  PRESERVATION_SCENARIOS,
  PRESERVATION_TOPICS,
  TREND_BRIEFING_QUESTIONS,
  TREND_SIGNATURES,
  TrendSignatureId,
} from '../../data/phase5Games';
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

export type FaultDetectiveMode =
  | 'ecm-trends'
  | 'casebook'
  | 'preservation'
  | 'cross-modules'
  | 'assessment';

export interface FaultDetectiveGameViewProps {
  existingRecord?: PowerplantGameRecord;
  onCompleteGame: (payload: PowerplantGameCompletionPayload) => void;
  onBackToHub: () => void;
  onOpenChapter: (chapterId: string) => void;
  onOpenInspection?: (scenarioId?: string) => void;
  onOpenRepairBay?: () => void;
  onOpenEngineLab?: (engineId?: string) => void;
  onOpenStartUpSimulator?: () => void;
  onOpenVariableLab?: () => void;
}

const MODE_TABS: { id: FaultDetectiveMode; label: string }[] = [
  { id: 'ecm-trends', label: '1. ECM & Trends' },
  { id: 'casebook', label: '2. Diagnostic Casebook' },
  { id: 'preservation', label: '3. Preservation & Storage' },
  { id: 'cross-modules', label: '4. Cross-Module Lab' },
  { id: 'assessment', label: '5. Assessment' },
];

const INITIAL_SHUFFLED_DEPRESERVATION_ORDER: DepreservationStepId[] = [
  'remove-covers-desiccant-fod',
  'review-preservation-logs',
  'inspect-hardware-borescope',
  'purge-inhibitors-service-fluids',
  'final-leak-and-release',
  'dry-motor-and-ground-run',
];

function patternBadgeTone(
  kind: (typeof TREND_SIGNATURES)[number]['patternKind']
): AeroStatusTone {
  if (kind === 'baseline') return 'nominal';
  if (kind === 'gradual-drift') return 'warning';
  if (kind === 'step-change') return 'error';
  return 'info';
}

export const FaultDetectiveGameView: React.FC<FaultDetectiveGameViewProps> = ({
  existingRecord,
  onCompleteGame,
  onBackToHub,
  onOpenChapter,
  onOpenInspection,
  onOpenRepairBay,
  onOpenEngineLab,
  onOpenStartUpSimulator,
  onOpenVariableLab,
}) => {
  const [mode, setMode] = useState<FaultDetectiveMode>('ecm-trends');

  // Tab 1: ECM & Trend Briefing
  const [activeTrendId, setActiveTrendId] =
    useState<TrendSignatureId>('nominal-baseline');
  const [trendAnswers, setTrendAnswers] = useState<Record<string, string>>({});
  const [trendChecked, setTrendChecked] = useState<boolean>(false);

  // Tab 2: Diagnostic Casebook (6 cases)
  const [activeCaseId, setActiveCaseId] = useState<string>(
    FAULT_DETECTIVE_CASES[0].id
  );
  const [revealedClues, setRevealedClues] = useState<Record<string, boolean>>({});
  const [caseHypothesisAnswers, setCaseHypothesisAnswers] = useState<
    Record<string, string>
  >({});
  const [caseActionAnswers, setCaseActionAnswers] = useState<
    Record<string, string>
  >({});
  const [checkedCases, setCheckedCases] = useState<Record<string, boolean>>({});

  // Tab 3: Preservation & Depreservation
  const [preservationAnswers, setPreservationAnswers] = useState<
    Record<string, string>
  >({});
  const [preservationChecked, setPreservationChecked] = useState<boolean>(false);
  const [depreservationOrder, setDepreservationOrder] = useState<
    DepreservationStepId[]
  >(INITIAL_SHUFFLED_DEPRESERVATION_ORDER);
  const [depresSeqChecked, setDepresSeqChecked] = useState<boolean>(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Tab 5: Final Assessment & Mission Summary
  const [assessmentAnswers, setAssessmentAnswers] = useState<
    Record<string, string>
  >({});
  const [summaryReport, setSummaryReport] =
    useState<FaultDetectiveSummaryReport | null>(null);

  const activeTrend = useMemo(
    () =>
      TREND_SIGNATURES.find((t) => t.id === activeTrendId) ??
      TREND_SIGNATURES[0],
    [activeTrendId]
  );

  const activeCase = useMemo(
    () =>
      FAULT_DETECTIVE_CASES.find((c) => c.id === activeCaseId) ??
      FAULT_DETECTIVE_CASES[0],
    [activeCaseId]
  );

  const depreservationEval = useMemo(
    () => evaluateDepreservationSequence(depreservationOrder),
    [depreservationOrder]
  );

  const answeredCasesCount = useMemo(
    () =>
      FAULT_DETECTIVE_CASES.filter(
        (c) => caseHypothesisAnswers[c.id] && caseActionAnswers[c.id]
      ).length,
    [caseHypothesisAnswers, caseActionAnswers]
  );

  const totalCheckpointsCompleted = useMemo(() => {
    const tDone = Object.keys(trendAnswers).length;
    const cDone = answeredCasesCount;
    const pDone = Object.keys(preservationAnswers).length;
    const aDone = Object.keys(assessmentAnswers).length;
    return tDone + cDone + pDone + aDone;
  }, [trendAnswers, answeredCasesCount, preservationAnswers, assessmentAnswers]);

  const totalCheckpoints =
    TREND_BRIEFING_QUESTIONS.length +
    FAULT_DETECTIVE_CASES.length +
    PRESERVATION_SCENARIOS.length +
    FAULT_DETECTIVE_ASSESSMENT_QUESTIONS.length;

  const moveDepresStep = (fromIdx: number, toIdx: number) => {
    if (
      toIdx < 0 ||
      toIdx >= depreservationOrder.length ||
      fromIdx === toIdx
    ) {
      return;
    }
    aeroAudio.playUiSound('click');
    setDepreservationOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    setDepresSeqChecked(false);
  };

  const handleSubmitMission = () => {
    const report = computeFaultDetectiveSummary({
      trendAnswers,
      caseHypothesisAnswers,
      caseActionAnswers,
      preservationAnswers,
      depreservationOrder,
      assessmentAnswers,
    });
    setSummaryReport(report);
    if (report.passed) {
      aeroAudio.playUiSound('moduleComplete');
    } else {
      aeroAudio.playUiSound('quizWrong');
    }
    onCompleteGame({
      gameId: 'fault-detective',
      level: 7,
      score: report.overallScore,
      passed: report.passed,
      summaryNote: `Fault Detective completed with ${report.overallScore}% (Cases ${report.casebookAccuracy}%, Preservation ${report.preservationAccuracy}%, Assessment ${report.assessmentAccuracy}%)`,
    });
  };

  const handleResetMission = () => {
    aeroAudio.playUiSound('click');
    setTrendAnswers({});
    setTrendChecked(false);
    setRevealedClues({});
    setCaseHypothesisAnswers({});
    setCaseActionAnswers({});
    setCheckedCases({});
    setPreservationAnswers({});
    setPreservationChecked(false);
    setDepreservationOrder(INITIAL_SHUFFLED_DEPRESERVATION_ORDER);
    setDepresSeqChecked(false);
    setAssessmentAnswers({});
    setSummaryReport(null);
    setMode('ecm-trends');
  };

  // Helper to convert 0..100 normalized index to SVG Y coordinate in [20..180]
  const mapIndexToSvgY = (val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    return 180 - (clamped / 100) * 155;
  };
  const mapCycleToSvgX = (idx: number, count: number) => {
    if (count <= 1) return 50;
    return 52 + (idx / (count - 1)) * 416;
  };

  const buildPolyline = (
    extractor: (p: (typeof activeTrend.points)[number]) => number
  ) =>
    activeTrend.points
      .map(
        (pt, idx) =>
          `${mapCycleToSvgX(idx, activeTrend.points.length)},${mapIndexToSvgY(
            extractor(pt)
          )}`
      )
      .join(' ');

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="activities"
        eyebrow="LEVEL 07 · ATA 71 / 10 · CONDITION MONITORING & STORAGE"
        title="Fault Detective"
        description="Analyze multi-cycle ECM trend drift versus step changes, investigate six multi-evidence engine fault cases without single-symptom bias, and build safe preservation and depreservation workflows."
        stats={[
          {
            label: 'First Pass Reward',
            value: existingRecord?.rewardClaimed
              ? 'Claimed (+150 XP)'
              : `+${POWERPLANT_GAME_XP_REWARDS['fault-detective']} XP`,
          },
          {
            label: 'Best Score',
            value: existingRecord?.attempts ? `${existingRecord.bestScore}%` : '—',
          },
          {
            label: 'Checkpoints',
            value: `${totalCheckpointsCompleted}/${totalCheckpoints}`,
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
              Back to Hub
            </AeroButton>
            <AeroButton
              variant="secondary"
              size="sm"
              leftIcon={<BookOpen className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onOpenChapter('ch-13');
              }}
            >
              Read Ch. 13
            </AeroButton>
          </div>
        }
      />

      {/* Mandatory Educational & AMM/FIM Safety Disclaimer */}
      <div
        role="note"
        className="p-3.5 rounded-[var(--aero-radius-lg)] bg-amber-500/12 border border-amber-500/40 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5"
      >
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
        <div className="space-y-0.5">
          <div className="font-semibold">{FAULT_DETECTIVE_DISCLAIMER}</div>
          <p className="text-[11px] opacity-90">
            Displayed trend graphs use normalized 0–100 educational indices only—never real OEM EGT redlines, IPS limits, storage day thresholds, or chemical codes.
          </p>
        </div>
      </div>

      {/* Mode Navigation Tabs */}
      <AeroTabs
        ariaLabel="Fault Detective workstation tabs"
        value={mode}
        onChange={(next) => {
          aeroAudio.playUiSound('tab');
          setMode(next as FaultDetectiveMode);
        }}
        items={MODE_TABS}
      />

      {/* ==================================================================== */}
      {/* TAB 1: ECM & TREND BRIEFING                                          */}
      {/* ==================================================================== */}
      {mode === 'ecm-trends' && (
        <div className="space-y-5">
          <AeroPanel padding="default" className="space-y-4">
            <AeroSectionHeader
              eyebrow="NORMALIZED EDUCATIONAL ECM SIGNATURES"
              title="Multi-Parameter Engine Trend Explorer"
              description="Inspect how EGT, fuel flow, core speed (N2), and vibration evolve relative to a stabilized engine baseline across six normalized flight cycles."
            />

            {/* Signature Selector Buttons */}
            <div className="flex flex-wrap gap-2">
              {TREND_SIGNATURES.map((sig) => {
                const isSelected = sig.id === activeTrend.id;
                return (
                  <button
                    key={sig.id}
                    type="button"
                    onClick={() => {
                      aeroAudio.playUiSound('click');
                      setActiveTrendId(sig.id);
                    }}
                    className={`px-3 py-2 rounded-[var(--aero-radius-md)] border text-xs font-medium aero-transition cursor-pointer text-left ${
                      isSelected
                        ? 'bg-[image:var(--aero-gradient-navy)] text-white border-sky-400 shadow-sm'
                        : 'bg-[var(--aero-surface-subtle)] text-[var(--aero-text-primary)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)]'
                    }`}
                  >
                    {sig.title}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: SVG Qualitative Trend Plot */}
              <div className="lg:col-span-7 p-4 rounded-[var(--aero-radius-xl)] bg-[#071121] border border-[#1E3352] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-display font-semibold text-white">
                    {activeTrend.title}
                  </div>
                  <AeroStatusBadge
                    tone={patternBadgeTone(activeTrend.patternKind)}
                    label={activeTrend.patternBadgeLabel}
                  />
                </div>

                <svg
                  viewBox="0 0 500 215"
                  role="img"
                  aria-label={`Normalized ECM trend graph for ${activeTrend.title}`}
                  className="w-full h-auto"
                >
                  {/* Grid lines */}
                  {[25, 50, 75, 100].map((v) => {
                    const y = mapIndexToSvgY(v);
                    return (
                      <g key={v}>
                        <line
                          x1={52}
                          y1={y}
                          x2={468}
                          y2={y}
                          stroke="#1E3352"
                          strokeDasharray="3 3"
                          strokeWidth={1}
                        />
                        <text
                          x={44}
                          y={y + 4}
                          textAnchor="end"
                          fill="#94A3B8"
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          {v}
                        </text>
                      </g>
                    );
                  })}

                  {/* X Axis Cycle Labels */}
                  {activeTrend.points.map((pt, idx) => {
                    const x = mapCycleToSvgX(idx, activeTrend.points.length);
                    return (
                      <g key={pt.cycle}>
                        <line
                          x1={x}
                          y1={25}
                          x2={x}
                          y2={180}
                          stroke="#1E3352"
                          strokeWidth={0.8}
                        />
                        <text
                          x={x}
                          y={198}
                          textAnchor="middle"
                          fill="#CBD5E1"
                          fontSize="11"
                          fontFamily="monospace"
                        >
                          {pt.cycle}
                        </text>
                      </g>
                    );
                  })}

                  {/* N2 Index Line (Sky) */}
                  <polyline
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.4"
                    points={buildPolyline((p) => p.n2Index)}
                  />
                  {/* Fuel Flow Index Line (Teal) */}
                  <polyline
                    fill="none"
                    stroke="#2DD4BF"
                    strokeWidth="2.4"
                    points={buildPolyline((p) => p.fuelFlowIndex)}
                  />
                  {/* EGT Index Line (Amber) */}
                  <polyline
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2.8"
                    points={buildPolyline((p) => p.egtIndex)}
                  />
                  {/* Vibration Index Line (Rose) */}
                  <polyline
                    fill="none"
                    stroke="#FB7185"
                    strokeWidth="2.6"
                    strokeDasharray="5 3"
                    points={buildPolyline((p) => p.vibrationIndex)}
                  />

                  {/* Data markers */}
                  {activeTrend.points.map((pt, idx) => {
                    const x = mapCycleToSvgX(idx, activeTrend.points.length);
                    return (
                      <g key={`dots-${pt.cycle}`}>
                        <circle cx={x} cy={mapIndexToSvgY(pt.egtIndex)} r={3.5} fill="#F59E0B" />
                        <circle cx={x} cy={mapIndexToSvgY(pt.fuelFlowIndex)} r={3} fill="#2DD4BF" />
                        <circle cx={x} cy={mapIndexToSvgY(pt.n2Index)} r={3} fill="#38BDF8" />
                        <circle cx={x} cy={mapIndexToSvgY(pt.vibrationIndex)} r={3.5} fill="#FB7185" />
                      </g>
                    );
                  })}
                </svg>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300 pt-1 border-t border-white/10">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-amber-400 inline-block" /> EGT Index
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-teal-400 inline-block" /> Fuel Flow Index
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-sky-400 inline-block" /> Corrected N2 Index
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-rose-400 inline-block border-b border-dashed border-rose-400" /> Vibration Index
                  </span>
                  <span className="text-[10px] text-slate-400 ml-auto">
                    Normalized 0–100 scale only
                  </span>
                </div>
              </div>

              {/* Right: Multi-parameter readout & interpretation */}
              <div className="lg:col-span-5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                    <div className="text-[10px] uppercase tracking-wider text-[var(--aero-text-muted)]">
                      EGT Margin
                    </div>
                    <div className="font-semibold text-[var(--aero-text-primary)] mt-0.5">
                      {activeTrend.egtMarginTrend}
                    </div>
                  </div>
                  <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                    <div className="text-[10px] uppercase tracking-wider text-[var(--aero-text-muted)]">
                      Fuel Flow
                    </div>
                    <div className="font-semibold text-[var(--aero-text-primary)] mt-0.5">
                      {activeTrend.fuelFlowTrend}
                    </div>
                  </div>
                  <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                    <div className="text-[10px] uppercase tracking-wider text-[var(--aero-text-muted)]">
                      Core Speed (N2)
                    </div>
                    <div className="font-semibold text-[var(--aero-text-primary)] mt-0.5">
                      {activeTrend.n2Trend}
                    </div>
                  </div>
                  <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                    <div className="text-[10px] uppercase tracking-wider text-[var(--aero-text-muted)]">
                      Vibration
                    </div>
                    <div className="font-semibold text-[var(--aero-text-primary)] mt-0.5">
                      {activeTrend.vibrationTrend}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] text-xs space-y-1.5">
                  <div className="font-semibold text-[var(--aero-info-text)] flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5" />
                    Engineering Interpretation
                  </div>
                  <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                    {activeTrend.summary} {activeTrend.physicalInterpretation}
                  </p>
                </div>

                <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs space-y-1">
                  <div className="font-semibold text-[var(--aero-text-primary)]">
                    Escalation & Documentation Action
                  </div>
                  <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                    {activeTrend.escalationGuidance}
                  </p>
                </div>
              </div>
            </div>
          </AeroPanel>

          {/* Trend Literacy Check */}
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="ECM Trend Interpretation Check"
                description="Verify that you can separate gradual drift, step changes, and isolated sensor glitches before investigating cases."
              />
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  aeroAudio.playUiSound('confirm');
                  setTrendChecked(true);
                }}
              >
                Check Answers
              </AeroButton>
            </div>

            <div className="space-y-4">
              {TREND_BRIEFING_QUESTIONS.map((q, idx) => {
                const chosen = trendAnswers[q.id];
                const isRight = chosen === q.correctAnswer;
                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5"
                  >
                    <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                      {idx + 1}. {q.prompt}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {q.options.map((opt) => {
                        const selected = chosen === opt;
                        let style =
                          'border-[var(--aero-border)] bg-[var(--aero-surface)] hover:border-[var(--aero-secondary)]';
                        if (trendChecked) {
                          if (opt === q.correctAnswer) {
                            style = 'border-emerald-500 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200';
                          } else if (selected && !isRight) {
                            style = 'border-rose-500 bg-rose-500/12 text-rose-900 dark:text-rose-200';
                          }
                        } else if (selected) {
                          style = 'border-[var(--aero-secondary)] bg-[var(--aero-info-soft)] text-[var(--aero-accent-text)]';
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              aeroAudio.playUiSound('quizSelect');
                              setTrendAnswers((prev) => ({ ...prev, [q.id]: opt }));
                            }}
                            className={`text-left p-2.5 rounded-[var(--aero-radius-md)] border text-xs aero-transition cursor-pointer ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {trendChecked && (
                      <div className="text-[11px] text-[var(--aero-text-secondary)] pt-1">
                        <span className="font-semibold">
                          {isRight ? 'Correct:' : 'Review:'}
                        </span>{' '}
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </AeroPanel>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: DIAGNOSTIC CASEBOOK (6 CASES)                                 */}
      {/* ==================================================================== */}
      {mode === 'casebook' && (
        <div className="space-y-5">
          {/* Case Selector Strip */}
          <AeroPanel padding="compact" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                Select Investigation Case ({answeredCasesCount}/6 Diagnosed)
              </div>
              <AeroStatusBadge
                tone="info"
                label="Symptom → Evidence → Hypothesis → AMM/FIM"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {FAULT_DETECTIVE_CASES.map((c) => {
                const isSelected = c.id === activeCase.id;
                const hasAnswered = Boolean(
                  caseHypothesisAnswers[c.id] && caseActionAnswers[c.id]
                );
                const isChecked = Boolean(checkedCases[c.id]);
                const bothCorrect =
                  caseHypothesisAnswers[c.id] === c.correctHypothesis &&
                  caseActionAnswers[c.id] === c.correctAction;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      aeroAudio.playUiSound('card');
                      setActiveCaseId(c.id);
                    }}
                    className={`p-3 rounded-[var(--aero-radius-lg)] border text-left aero-transition cursor-pointer space-y-1 ${
                      isSelected
                        ? 'bg-[image:var(--aero-gradient-navy)] text-white border-sky-400 shadow-sm'
                        : 'bg-[var(--aero-surface)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[10px] font-mono font-bold ${
                          isSelected ? 'text-sky-300' : 'text-[var(--aero-accent-text)]'
                        }`}
                      >
                        {c.code}
                      </span>
                      {isChecked ? (
                        bothCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        )
                      ) : hasAnswered ? (
                        <span className="text-[10px] text-amber-400 font-semibold">
                          Ready
                        </span>
                      ) : null}
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        isSelected ? 'text-white' : 'text-[var(--aero-text-primary)]'
                      }`}
                    >
                      {c.title}
                    </div>
                    <div
                      className={`text-[10px] truncate ${
                        isSelected ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'
                      }`}
                    >
                      {c.engineReference}
                    </div>
                  </button>
                );
              })}
            </div>
          </AeroPanel>

          {/* Active Case Workspace */}
          <AeroPanel padding="default" className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 pb-3 border-b border-[var(--aero-border)]">
              <div className="space-y-1">
                <AeroMetadataLine
                  items={[activeCase.code, activeCase.engineReference, activeCase.aircraftContext]}
                />
                <h2 className="text-base sm:text-lg font-display font-bold text-[var(--aero-text-primary)]">
                  {activeCase.title}
                </h2>
              </div>
              <AeroStatusBadge tone="warning" label={activeCase.categoryLabel} />
            </div>

            {/* Step 1: Reported Symptom + Observed Indications + Possible Fault Categories */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-rose-500/10 border border-rose-500/30 space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  1. Reported Symptom
                </div>
                <p className="text-xs text-[var(--aero-text-primary)] leading-relaxed">
                  {activeCase.reportedSymptom}
                </p>
              </div>

              <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)] flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-[var(--aero-secondary)]" />
                  2. Observed Indications
                </div>
                <ul className="space-y-1 text-xs text-[var(--aero-text-secondary)]">
                  {activeCase.observedIndications.map((ind) => (
                    <li key={ind}>• {ind}</li>
                  ))}
                </ul>
              </div>

              <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)] flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
                  3. Possible Fault Categories (Unconfirmed)
                </div>
                <ul className="space-y-1 text-xs text-[var(--aero-text-secondary)]">
                  {activeCase.possibleFaultCategories.map((cat) => (
                    <li key={cat}>• {cat}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Step 2: Gather Supporting Evidence */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                  <SearchCheck className="w-4 h-4 text-[var(--aero-secondary)]" />
                  4. Inspect Corroborating Evidence (Click Each Check Before Concluding)
                </div>
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    aeroAudio.playAviationSound('scanHotspot');
                    const patch: Record<string, boolean> = {};
                    activeCase.evidenceItems.forEach((ev) => {
                      patch[ev.id] = true;
                    });
                    setRevealedClues((prev) => ({ ...prev, ...patch }));
                  }}
                >
                  Reveal All 3 Clues
                </AeroButton>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {activeCase.evidenceItems.map((ev) => {
                  const isRevealed = Boolean(revealedClues[ev.id]);
                  return (
                    <div
                      key={ev.id}
                      className={`p-3.5 rounded-[var(--aero-radius-lg)] border space-y-2 ${
                        isRevealed
                          ? 'bg-[#0B172A] border-cyan-500/45 text-slate-200'
                          : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div
                            className={`text-xs font-semibold ${
                              isRevealed ? 'text-cyan-300' : 'text-[var(--aero-text-primary)]'
                            }`}
                          >
                            {ev.label}
                          </div>
                          <div
                            className={`text-[10px] ${
                              isRevealed ? 'text-slate-400' : 'text-[var(--aero-text-muted)]'
                            }`}
                          >
                            {ev.sourceRef}
                          </div>
                        </div>
                        {!isRevealed && (
                          <AeroButton
                            variant="primary"
                            size="sm"
                            leftIcon={<Eye className="w-3 h-3" />}
                            onClick={() => {
                              aeroAudio.playAviationSound('scanHotspot');
                              setRevealedClues((prev) => ({
                                ...prev,
                                [ev.id]: true,
                              }));
                            }}
                          >
                            Inspect
                          </AeroButton>
                        )}
                      </div>

                      {isRevealed ? (
                        <div className="space-y-2 text-[11px] leading-relaxed">
                          {ev.visualImage && (
                            <img
                              src={ev.visualImage}
                              alt={ev.label}
                              className="w-full h-24 object-cover rounded-[var(--aero-radius-md)] border border-white/10"
                            />
                          )}
                          <p className="text-white font-medium">{ev.summary}</p>
                          <p className="text-slate-300">{ev.observation}</p>
                        </div>
                      ) : (
                        <p className="text-[11px] text-[var(--aero-text-muted)] italic">
                          Evidence sealed — click Inspect to examine telemetry, borescope, or hardware test results.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Hypothesis vs Confirmed Defect & Action */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-[var(--aero-border)]">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                  5A. Confirmed Root-Cause Hypothesis (Supported by Evidence)
                </div>
                <div className="space-y-2">
                  {activeCase.hypothesisOptions.map((opt) => {
                    const selected = caseHypothesisAnswers[activeCase.id] === opt;
                    const checked = Boolean(checkedCases[activeCase.id]);
                    let style =
                      'border-[var(--aero-border)] bg-[var(--aero-surface)] hover:border-[var(--aero-secondary)]';
                    if (checked) {
                      if (opt === activeCase.correctHypothesis) {
                        style = 'border-emerald-500 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200';
                      } else if (selected) {
                        style = 'border-rose-500 bg-rose-500/12 text-rose-900 dark:text-rose-200';
                      }
                    } else if (selected) {
                      style = 'border-[var(--aero-secondary)] bg-[var(--aero-info-soft)] text-[var(--aero-accent-text)]';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          aeroAudio.playUiSound('quizSelect');
                          setCaseHypothesisAnswers((prev) => ({
                            ...prev,
                            [activeCase.id]: opt,
                          }));
                        }}
                        className={`w-full text-left p-2.5 rounded-[var(--aero-radius-md)] border text-xs aero-transition cursor-pointer ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                  5B. Appropriate Next Action & AMM/FIM Verification
                </div>
                <div className="space-y-2">
                  {activeCase.actionOptions.map((opt) => {
                    const selected = caseActionAnswers[activeCase.id] === opt;
                    const checked = Boolean(checkedCases[activeCase.id]);
                    let style =
                      'border-[var(--aero-border)] bg-[var(--aero-surface)] hover:border-[var(--aero-secondary)]';
                    if (checked) {
                      if (opt === activeCase.correctAction) {
                        style = 'border-emerald-500 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200';
                      } else if (selected) {
                        style = 'border-rose-500 bg-rose-500/12 text-rose-900 dark:text-rose-200';
                      }
                    } else if (selected) {
                      style = 'border-[var(--aero-secondary)] bg-[var(--aero-info-soft)] text-[var(--aero-accent-text)]';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          aeroAudio.playUiSound('quizSelect');
                          setCaseActionAnswers((prev) => ({
                            ...prev,
                            [activeCase.id]: opt,
                          }));
                        }}
                        className={`w-full text-left p-2.5 rounded-[var(--aero-radius-md)] border text-xs aero-transition cursor-pointer ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <AeroButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const hypOk =
                      caseHypothesisAnswers[activeCase.id] ===
                      activeCase.correctHypothesis;
                    const actOk =
                      caseActionAnswers[activeCase.id] === activeCase.correctAction;
                    aeroAudio.playUiSound(
                      hypOk && actOk ? 'quizCorrect' : 'quizWrong'
                    );
                    setCheckedCases((prev) => ({ ...prev, [activeCase.id]: true }));
                  }}
                >
                  Verify Case Conclusion
                </AeroButton>
                {activeCase.relatedLinks.inspectionScenarioId && onOpenInspection && (
                  <AeroButton
                    variant="secondary"
                    size="sm"
                    leftIcon={<SearchCheck className="w-3.5 h-3.5" />}
                    onClick={() => {
                      aeroAudio.playUiSound('nav');
                      onOpenInspection(activeCase.relatedLinks.inspectionScenarioId);
                    }}
                  >
                    Open Inspection Lab
                  </AeroButton>
                )}
                {activeCase.relatedLinks.repairEngineId && onOpenRepairBay && (
                  <AeroButton
                    variant="secondary"
                    size="sm"
                    leftIcon={<Wrench className="w-3.5 h-3.5" />}
                    onClick={() => {
                      aeroAudio.playUiSound('nav');
                      onOpenRepairBay();
                    }}
                  >
                    Open 3D Repair Bay
                  </AeroButton>
                )}
              </div>
            </div>

            {checkedCases[activeCase.id] && (
              <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[#0F1725] border border-cyan-500/35 text-slate-200 space-y-2 text-xs">
                <div className="font-semibold text-cyan-300">
                  Confirmed Findings & Single-Symptom Safeguard
                </div>
                <p>
                  <span className="font-semibold text-white">Confirmed:</span>{' '}
                  {activeCase.confirmedFindings}
                </p>
                <p className="text-amber-200">
                  <span className="font-semibold">Why Single-Symptom Guessing Fails:</span>{' '}
                  {activeCase.singleSymptomPitfall}
                </p>
                <p className="text-emerald-300">
                  <span className="font-semibold">AMM/FIM Verification:</span>{' '}
                  {activeCase.ammFimVerification}
                </p>
              </div>
            )}
          </AeroPanel>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: ENGINE PRESERVATION, INHIBITION & DEPRESERVATION              */}
      {/* ==================================================================== */}
      {mode === 'preservation' && (
        <div className="space-y-5">
          {/* Conceptual Topics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PRESERVATION_TOPICS.map((topic) => (
              <AeroPanel key={topic.id} padding="default" className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-display font-bold text-[var(--aero-text-primary)]">
                    {topic.title}
                  </h3>
                  <AeroStatusBadge tone="info" label={topic.badge} />
                </div>
                <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                  {topic.summary}
                </p>
                <ul className="space-y-1 text-xs text-[var(--aero-text-secondary)]">
                  {topic.keyPractices.map((kp) => (
                    <li key={kp} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--aero-secondary)] shrink-0 mt-0.5" />
                      <span>{kp}</span>
                    </li>
                  ))}
                </ul>
                <div className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-[var(--aero-radius-md)] p-2">
                  {topic.ammAuthorityNote}
                </div>
              </AeroPanel>
            ))}
          </div>

          {/* Preservation Scenarios */}
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                eyebrow="CONCEPTUAL STORAGE DECISIONS"
                title="Preservation & Storage Scenarios"
                description="Apply corrosion protection, humidity monitoring, and FOD accountability without relying on unverified limits."
              />
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  aeroAudio.playUiSound('confirm');
                  setPreservationChecked(true);
                }}
              >
                Check Scenarios
              </AeroButton>
            </div>

            <div className="space-y-4">
              {PRESERVATION_SCENARIOS.map((sc) => {
                const chosen = preservationAnswers[sc.id];
                const isRight = chosen === sc.correctAnswer;
                return (
                  <div
                    key={sc.id}
                    className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2"
                  >
                    <div className="text-xs font-bold text-[var(--aero-accent-text)]">
                      {sc.title}
                    </div>
                    <p className="text-xs text-[var(--aero-text-primary)]">{sc.prompt}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {sc.options.map((opt) => {
                        const selected = chosen === opt;
                        let style =
                          'border-[var(--aero-border)] bg-[var(--aero-surface)] hover:border-[var(--aero-secondary)]';
                        if (preservationChecked) {
                          if (opt === sc.correctAnswer) {
                            style = 'border-emerald-500 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200';
                          } else if (selected && !isRight) {
                            style = 'border-rose-500 bg-rose-500/12 text-rose-900 dark:text-rose-200';
                          }
                        } else if (selected) {
                          style = 'border-[var(--aero-secondary)] bg-[var(--aero-info-soft)] text-[var(--aero-accent-text)]';
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              aeroAudio.playUiSound('quizSelect');
                              setPreservationAnswers((prev) => ({
                                ...prev,
                                [sc.id]: opt,
                              }));
                            }}
                            className={`text-left p-2.5 rounded-[var(--aero-radius-md)] border text-xs aero-transition cursor-pointer ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {preservationChecked && (
                      <div className="text-[11px] text-[var(--aero-text-secondary)]">
                        <span className="font-semibold">
                          {isRight ? 'Correct:' : 'Review:'}
                        </span>{' '}
                        {sc.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </AeroPanel>

          {/* Interactive Depreservation Return-to-Service Sequencer */}
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                eyebrow="RETURN-TO-SERVICE WORKFLOW"
                title="Depreservation Sequence Builder"
                description="Order the six conceptual stages for returning a preserved engine to service, prioritizing mandatory FOD accountability before rotation."
              />
              <div className="flex items-center gap-2">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setDepreservationOrder(INITIAL_SHUFFLED_DEPRESERVATION_ORDER);
                    setDepresSeqChecked(false);
                  }}
                >
                  Shuffle
                </AeroButton>
                <AeroButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    aeroAudio.playUiSound(
                      depreservationEval.isAllCorrect ? 'quizCorrect' : 'quizWrong'
                    );
                    setDepresSeqChecked(true);
                  }}
                >
                  Verify Sequence
                </AeroButton>
              </div>
            </div>

            <div className="space-y-2">
              {depreservationOrder.map((stepId, idx) => {
                const spec = DEPRESERVATION_SEQUENCE_STEPS.find(
                  (s) => s.id === stepId
                );
                const posCorrect = depreservationEval.perPositionCorrect[idx];
                return (
                  <div
                    key={stepId}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null) {
                        moveDepresStep(dragIndex, idx);
                        setDragIndex(null);
                      }
                    }}
                    className={`p-3 rounded-[var(--aero-radius-lg)] border flex items-center justify-between gap-3 ${
                      depresSeqChecked
                        ? posCorrect
                          ? 'border-emerald-500/60 bg-emerald-500/10'
                          : 'border-rose-500/60 bg-rose-500/10'
                        : 'border-[var(--aero-border)] bg-[var(--aero-surface-subtle)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                        Step {idx + 1}: {spec?.title}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-muted)]">
                        {spec?.hint}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move step ${idx + 1} up`}
                        disabled={idx === 0}
                        onClick={() => moveDepresStep(idx, idx - 1)}
                        className="p-1.5 rounded-[var(--aero-radius-sm)] border border-[var(--aero-border)] bg-[var(--aero-surface)] disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move step ${idx + 1} down`}
                        disabled={idx === depreservationOrder.length - 1}
                        onClick={() => moveDepresStep(idx, idx + 1)}
                        className="p-1.5 rounded-[var(--aero-radius-sm)] border border-[var(--aero-border)] bg-[var(--aero-surface)] disabled:opacity-40 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {depresSeqChecked && (
              <div className="text-xs font-medium text-[var(--aero-text-secondary)]">
                Sequence accuracy: {depreservationEval.correctPositions}/
                {depreservationEval.totalPositions} ({depreservationEval.accuracyPercent}%).
                {!depreservationEval.isAllCorrect &&
                  ` Expected order: ${EXPECTED_DEPRESERVATION_ORDER.map(
                    (id) =>
                      DEPRESERVATION_SEQUENCE_STEPS.find((s) => s.id === id)
                        ?.title ?? id
                  ).join(' → ')}`}
              </div>
            )}
          </AeroPanel>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: QUICK LINKS & CROSS-MODULE INTEGRATION LAB                    */}
      {/* ==================================================================== */}
      {mode === 'cross-modules' && (
        <AeroPanel padding="default" className="space-y-4">
          <AeroSectionHeader
            eyebrow="NON-DUPLICATIVE CROSS-MODULE WORKFLOW"
            title="Inspect, Diagnose & Rectify Across AeroLearn Labs"
            description="Fault Detective focuses on multi-evidence troubleshooting and preservation planning. Use the specialized labs below for visual borescope checklists, 3D tool repair, and start simulations."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5">
              <div className="text-xs font-display font-bold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-emerald-500" />
                Chapter 13 Theory Notes
              </div>
              <p className="text-xs text-[var(--aero-text-secondary)]">
                Review ECM trend baselines, systematic fault isolation, and engine preservation/depreservation study notes.
              </p>
              <AeroButton
                variant="primary"
                size="sm"
                onClick={() => onOpenChapter('ch-13')}
              >
                Open Chapter 13
              </AeroButton>
            </div>

            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5">
              <div className="text-xs font-display font-bold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                <SearchCheck className="w-4 h-4 text-rose-500" />
                Engine Inspection Simulator
              </div>
              <p className="text-xs text-[var(--aero-text-secondary)]">
                Perform zoomable borescope and fan FOD visual audits across CFM56-7B, GE90-115B, and Trent 700 scenarios.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {onOpenInspection && (
                  <>
                    <AeroButton
                      variant="secondary"
                      size="sm"
                      onClick={() => onOpenInspection('insp-fan-b')}
                    >
                      Fan FOD
                    </AeroButton>
                    <AeroButton
                      variant="secondary"
                      size="sm"
                      onClick={() => onOpenInspection('insp-turbine-e')}
                    >
                      HPT Borescope
                    </AeroButton>
                  </>
                )}
              </div>
            </div>

            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5">
              <div className="text-xs font-display font-bold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-orange-500" />
                3D Hangar Repair Bay
              </div>
              <p className="text-xs text-[var(--aero-text-secondary)]">
                Execute physical 3D repairs on diagnosed faults (blending FOD nicks, lockwiring MCD plugs, sleeving EGT harnesses).
              </p>
              {onOpenRepairBay && (
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={onOpenRepairBay}
                >
                  Open 3D Repair Bay
                </AeroButton>
              )}
            </div>

            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5">
              <div className="text-xs font-display font-bold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-500" />
                Level 04 Start-Up Simulator
              </div>
              <p className="text-xs text-[var(--aero-text-secondary)]">
                Revisit Hot Start, Hung Start, No Light-Off, and Unstable Idle cockpit GO/NO-GO abort triage.
              </p>
              {onOpenStartUpSimulator && (
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={onOpenStartUpSimulator}
                >
                  Open Start-Up Simulator
                </AeroButton>
              )}
            </div>

            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5">
              <div className="text-xs font-display font-bold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                <Box className="w-4 h-4 text-sky-500" />
                3D Engine Lab
              </div>
              <p className="text-xs text-[var(--aero-text-secondary)]">
                Inspect exploded GE90-115B and PW1000G assemblies to locate bearing sumps, HPT stages, and bleed valves.
              </p>
              {onOpenEngineLab && (
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenEngineLab('ge90-115b')}
                >
                  Inspect GE90-115B 3D
                </AeroButton>
              )}
            </div>

            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5">
              <div className="text-xs font-display font-bold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-teal-500" />
                Turbofan Variable Lab
              </div>
              <p className="text-xs text-[var(--aero-text-secondary)]">
                Adjust N1, altitude, bypass ratio, and OPR live on the Dashboard to observe instantaneous EGT & TSFC sensitivity.
              </p>
              {onOpenVariableLab && (
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={onOpenVariableLab}
                >
                  Open Variable Lab
                </AeroButton>
              )}
            </div>
          </div>
        </AeroPanel>
      )}

      {/* ==================================================================== */}
      {/* TAB 5: FINAL DIAGNOSTIC & PRESERVATION ASSESSMENT + REVIEW REPORT    */}
      {/* ==================================================================== */}
      {mode === 'assessment' && (
        <div className="space-y-5">
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <AeroSectionHeader
                eyebrow="LEVEL 07 MISSION CERTIFICATION"
                title="Final Diagnostic & Preservation Assessment"
                description="Combine ECM trend literacy, 6-case fault isolation, preservation/depreservation mastery, and AMM/FIM safety discipline. Passing score: 70% (+150 XP once)."
              />
              <div className="flex items-center gap-2">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={handleResetMission}
                >
                  Reset Mission
                </AeroButton>
                <AeroButton
                  variant="accent"
                  size="sm"
                  leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
                  onClick={handleSubmitMission}
                >
                  Submit Level 07 Mission
                </AeroButton>
              </div>
            </div>

            <div className="space-y-4">
              {FAULT_DETECTIVE_ASSESSMENT_QUESTIONS.map((q, idx) => {
                const chosen = assessmentAnswers[q.id];
                const isRight = chosen === q.correctAnswer;
                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5"
                  >
                    <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                      {idx + 1}. {q.prompt}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {q.options.map((opt) => {
                        const selected = chosen === opt;
                        let style =
                          'border-[var(--aero-border)] bg-[var(--aero-surface)] hover:border-[var(--aero-secondary)]';
                        if (summaryReport) {
                          if (opt === q.correctAnswer) {
                            style = 'border-emerald-500 bg-emerald-500/12 text-emerald-900 dark:text-emerald-200';
                          } else if (selected && !isRight) {
                            style = 'border-rose-500 bg-rose-500/12 text-rose-900 dark:text-rose-200';
                          }
                        } else if (selected) {
                          style = 'border-[var(--aero-secondary)] bg-[var(--aero-info-soft)] text-[var(--aero-accent-text)]';
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              aeroAudio.playUiSound('quizSelect');
                              setAssessmentAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt,
                              }));
                            }}
                            className={`text-left p-2.5 rounded-[var(--aero-radius-md)] border text-xs aero-transition cursor-pointer ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </AeroPanel>

          {/* Mission Summary Report */}
          {summaryReport && (
            <AeroPanel padding="default" className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-[var(--aero-border)]">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-[var(--aero-radius-lg)] flex items-center justify-center shrink-0 ${
                      summaryReport.passed
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/40'
                        : 'bg-rose-500/15 text-rose-400 border border-rose-500/40'
                    }`}
                  >
                    {summaryReport.passed ? (
                      <Award className="w-6 h-6" />
                    ) : (
                      <ShieldCheck className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <div className="text-base font-display font-bold text-[var(--aero-text-primary)]">
                      Fault Detective Score: {summaryReport.overallScore}% —{' '}
                      {summaryReport.passed ? 'MISSION PASSED' : 'REVIEW REQUIRED (< 70%)'}
                    </div>
                    <div className="text-xs text-[var(--aero-text-muted)]">
                      {summaryReport.passed
                        ? existingRecord?.rewardClaimed
                          ? 'First-completion +150 XP already awarded; best score updated cleanly.'
                          : '+150 XP awarded for first Level 07 completion!'
                        : '0 XP granted below 70%. Review missed items below and resubmit.'}
                    </div>
                  </div>
                </div>
                <AeroStatusBadge
                  tone={summaryReport.passed ? 'nominal' : 'error'}
                  label={summaryReport.passed ? 'Level 07 Cleared' : 'Retry Available'}
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                  <div className="text-[11px] text-[var(--aero-text-muted)]">ECM Trends</div>
                  <div className="text-base font-mono font-bold text-[var(--aero-text-primary)]">
                    {summaryReport.trendAccuracy}%
                  </div>
                </div>
                <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                  <div className="text-[11px] text-[var(--aero-text-muted)]">6-Case Isolation</div>
                  <div className="text-base font-mono font-bold text-[var(--aero-text-primary)]">
                    {summaryReport.casebookAccuracy}%
                  </div>
                </div>
                <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                  <div className="text-[11px] text-[var(--aero-text-muted)]">Preservation & Storage</div>
                  <div className="text-base font-mono font-bold text-[var(--aero-text-primary)]">
                    {summaryReport.preservationAccuracy}%
                  </div>
                </div>
                <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                  <div className="text-[11px] text-[var(--aero-text-muted)]">Final Exam</div>
                  <div className="text-base font-mono font-bold text-[var(--aero-text-primary)]">
                    {summaryReport.assessmentAccuracy}%
                  </div>
                </div>
              </div>

              <AeroProgressBar
                value={summaryReport.overallScore}
                max={100}
                label="Weighted Mission Mastery"
                valueLabel={`${summaryReport.overallScore}%`}
                tone={summaryReport.passed ? 'success' : 'amber'}
              />

              {summaryReport.incorrectItems.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <div className="text-xs font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                    <PackageCheck className="w-4 h-4 text-amber-500" />
                    Missed Item Review ({summaryReport.incorrectItems.length})
                  </div>
                  <div className="space-y-2">
                    {summaryReport.incorrectItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-[var(--aero-radius-lg)] bg-rose-500/8 border border-rose-500/25 text-xs space-y-1"
                      >
                        <div className="font-semibold text-[var(--aero-text-primary)]">
                          [{item.section}] {item.prompt}
                        </div>
                        <div className="text-rose-700 dark:text-rose-300">
                          Your Answer: {item.userAnswer}
                        </div>
                        <div className="text-emerald-700 dark:text-emerald-300">
                          Expected: {item.correctAnswer}
                        </div>
                        <div className="text-[var(--aero-text-secondary)]">
                          {item.explanation}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {summaryReport.recommendedTopics.length > 0 && (
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-[var(--aero-info-text)]">
                    <Info className="w-4 h-4 shrink-0" />
                    <span>
                      Recommended Study Focus: {summaryReport.recommendedTopics.join(' · ')}
                    </span>
                  </div>
                  <AeroButton
                    variant="secondary"
                    size="sm"
                    onClick={() => onOpenChapter('ch-13')}
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    Review Chapter 13
                  </AeroButton>
                </div>
              )}
            </AeroPanel>
          )}
        </div>
      )}
    </div>
  );
};
