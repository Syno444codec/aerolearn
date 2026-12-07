import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BellRing,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  HelpCircle,
  Info,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  computeFireMissionSummary,
  DETECTION_SYSTEM_CASES,
  DetectionClassification,
  evaluateExtinguishSequenceOrder,
  EXTINGUISH_SEQUENCE_STEPS,
  EXTINGUISHING_COMPONENTS,
  ExtinguishingComponentId,
  ExtinguishSequenceStepId,
  FIRE_DETECTION_MATCH_QUESTIONS,
  FIRE_MISSION_ASSESSMENT,
  FIRE_MISSION_DISCLAIMER,
  FIRE_MISSION_SCENARIOS,
  FireMissionSummaryReport,
  INSTALLATION_ZONES,
  InstallationZoneId,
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

export type FireEmergencyMode =
  | 'installation'
  | 'detection'
  | 'extinguishing'
  | 'scenarios'
  | 'assessment';

export interface FireEmergencyGameViewProps {
  existingRecord?: PowerplantGameRecord;
  onCompleteGame: (payload: PowerplantGameCompletionPayload) => void;
  onBackToHub: () => void;
  onOpenChapter: (chapterId: string) => void;
}

const INITIAL_SHUFFLED_EXTINGUISH_ORDER: ExtinguishSequenceStepId[] = [
  'arm-fire-switch',
  'confirm-warning',
  'actuate-squib-bottle',
  'isolate-zone-supplies',
  'post-event-check',
  'verify-zone-suppression',
];

const MODE_TABS: { id: FireEmergencyMode; label: string }[] = [
  { id: 'installation', label: '1. Installation' },
  { id: 'detection', label: '2. Fire Detection' },
  { id: 'extinguishing', label: '3. Extinguishing' },
  { id: 'scenarios', label: '4. Mission Scenarios' },
  { id: 'assessment', label: '5. Assessment' },
];

const ZONE_SVG_COORDS: Record<InstallationZoneId, { x: number; y: number }> = {
  'engine-mounts': { x: 255, y: 58 },
  firewall: { x: 165, y: 135 },
  'nacelle-cowling': { x: 465, y: 64 },
  'accessory-zone': { x: 355, y: 214 },
  'fuel-oil-interfaces': { x: 96, y: 92 },
  'pneumatic-electrical': { x: 96, y: 185 },
  'fire-detection-loops': { x: 385, y: 125 },
  'fire-extinguishing-system': { x: 565, y: 165 },
};

function detectionBadgeTone(cls: DetectionClassification): AeroStatusTone {
  if (cls === 'valid-fire-warning') return 'error';
  if (cls === 'overheat-warning' || cls === 'conflicting-abnormal') return 'warning';
  return 'info';
}

export const FireEmergencyGameView: React.FC<FireEmergencyGameViewProps> = ({
  existingRecord,
  onCompleteGame,
  onBackToHub,
  onOpenChapter,
}) => {
  const [mode, setMode] = useState<FireEmergencyMode>('installation');
  const [selectedZoneId, setSelectedZoneId] =
    useState<InstallationZoneId>('engine-mounts');

  // Fire Detection
  const [activeDetectionCaseId, setActiveDetectionCaseId] = useState<string>(
    DETECTION_SYSTEM_CASES[0].id
  );
  const [detectionMatchAnswers, setDetectionMatchAnswers] = useState<Record<string, string>>(
    {}
  );
  const [detectionMatchChecked, setDetectionMatchChecked] = useState<boolean>(false);

  // Extinguishing System Explorer + Workflow Ordering
  const [selectedExtCompId, setSelectedExtCompId] =
    useState<ExtinguishingComponentId>('ext-bottle');
  const [extinguishOrder, setExtinguishOrder] = useState<ExtinguishSequenceStepId[]>(
    INITIAL_SHUFFLED_EXTINGUISH_ORDER
  );
  const [extinguishSeqChecked, setExtinguishSeqChecked] = useState<boolean>(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Mission Scenarios
  const [scenarioAnswers, setScenarioAnswers] = useState<Record<string, string>>({});
  const [scenariosChecked, setScenariosChecked] = useState<boolean>(false);

  // Assessment & Summary
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, string>>({});
  const [assessmentChecked, setAssessmentChecked] = useState<boolean>(false);
  const [summaryReport, setSummaryReport] = useState<FireMissionSummaryReport | null>(null);

  const selectedZone = useMemo(
    () => INSTALLATION_ZONES.find((z) => z.id === selectedZoneId) ?? INSTALLATION_ZONES[0],
    [selectedZoneId]
  );

  const activeDetectionCase = useMemo(
    () =>
      DETECTION_SYSTEM_CASES.find((c) => c.id === activeDetectionCaseId) ??
      DETECTION_SYSTEM_CASES[0],
    [activeDetectionCaseId]
  );

  const selectedExtComp = useMemo(
    () =>
      EXTINGUISHING_COMPONENTS.find((c) => c.id === selectedExtCompId) ??
      EXTINGUISHING_COMPONENTS[0],
    [selectedExtCompId]
  );

  const sequenceEval = useMemo(
    () => evaluateExtinguishSequenceOrder(extinguishOrder),
    [extinguishOrder]
  );

  const handleSelectMode = (next: string) => {
    aeroAudio.playUiSound('tab');
    setMode(next as FireEmergencyMode);
  };

  const stepZone = (delta: number) => {
    aeroAudio.playUiSound('click');
    const idx = INSTALLATION_ZONES.findIndex((z) => z.id === selectedZoneId);
    const nextIdx = (idx + delta + INSTALLATION_ZONES.length) % INSTALLATION_ZONES.length;
    setSelectedZoneId(INSTALLATION_ZONES[nextIdx].id);
  };

  const swapSequencePositions = (indexA: number, indexB: number) => {
    if (
      indexA < 0 ||
      indexB < 0 ||
      indexA >= extinguishOrder.length ||
      indexB >= extinguishOrder.length ||
      indexA === indexB
    ) {
      return;
    }
    aeroAudio.playUiSound('card');
    setExtinguishOrder((prev) => {
      const next = [...prev];
      const temp = next[indexA];
      next[indexA] = next[indexB];
      next[indexB] = temp;
      return next;
    });
    setExtinguishSeqChecked(false);
  };

  const handleCheckDetectionMatches = () => {
    setDetectionMatchChecked(true);
    const okCount = FIRE_DETECTION_MATCH_QUESTIONS.filter(
      (q) => detectionMatchAnswers[q.id] === q.correctAnswer
    ).length;
    aeroAudio.playUiSound(
      okCount === FIRE_DETECTION_MATCH_QUESTIONS.length ? 'success' : 'click'
    );
  };

  const handleCheckScenarios = () => {
    setScenariosChecked(true);
    const okCount = FIRE_MISSION_SCENARIOS.filter(
      (s) => scenarioAnswers[s.id] === s.correctAnswer
    ).length;
    aeroAudio.playUiSound(okCount === FIRE_MISSION_SCENARIOS.length ? 'success' : 'click');
  };

  const handleFinalizeAssessment = () => {
    setDetectionMatchChecked(true);
    setExtinguishSeqChecked(true);
    setScenariosChecked(true);
    setAssessmentChecked(true);

    const summary = computeFireMissionSummary({
      detectionMatchAnswers,
      extinguishSequenceOrder: extinguishOrder,
      scenarioAnswers,
      assessmentAnswers,
    });
    setSummaryReport(summary);
    aeroAudio.playUiSound(summary.passed ? 'quizComplete' : 'click');

    onCompleteGame({
      gameId: 'fire-emergency-mission',
      level: 6,
      score: summary.overallScore,
      passed: summary.passed,
      summaryNote: `Fire Emergency Mission: ${summary.overallScore}% (Detection ${summary.detectionAccuracy}%, Sequence ${summary.extinguishingSeqAccuracy}%, Scenarios ${summary.scenarioAccuracy}%)`,
    });
  };

  const handleRetryMission = () => {
    aeroAudio.playUiSound('nav');
    setSelectedZoneId('engine-mounts');
    setActiveDetectionCaseId(DETECTION_SYSTEM_CASES[0].id);
    setDetectionMatchAnswers({});
    setDetectionMatchChecked(false);
    setSelectedExtCompId('ext-bottle');
    setExtinguishOrder([...INITIAL_SHUFFLED_EXTINGUISH_ORDER]);
    setExtinguishSeqChecked(false);
    setScenarioAnswers({});
    setScenariosChecked(false);
    setAssessmentAnswers({});
    setAssessmentChecked(false);
    setSummaryReport(null);
    setMode('installation');
  };

  const rewardXp = POWERPLANT_GAME_XP_REWARDS['fire-emergency-mission'];
  const detAnsweredCount = FIRE_DETECTION_MATCH_QUESTIONS.filter((q) =>
    Boolean(detectionMatchAnswers[q.id])
  ).length;
  const scAnsweredCount = FIRE_MISSION_SCENARIOS.filter((s) =>
    Boolean(scenarioAnswers[s.id])
  ).length;
  const examAnsweredCount = FIRE_MISSION_ASSESSMENT.filter((q) =>
    Boolean(assessmentAnswers[q.id])
  ).length;

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="activities"
        eyebrow="LEVEL 06 MINI-GAME · ATA 26 FIRE PROTECTION & ATA 71 INSTALLATION"
        title="Fire Emergency Mission"
        description="Explore conceptual nacelle installation architecture, separate valid fire warnings from overheat alerts and loop faults, trace extinguishing hardware including external discharge indicators, and master safe fire-response sequences."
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
                onOpenChapter('ch-12');
              }}
            >
              Read Chapter 12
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
            '8 Powerplant Installation Zones',
            'Dual-Loop Fire Detection Logic',
            'Pass Threshold ≥ 70%',
          ]}
        />
      </div>

      {/* Explicit QRH / AFM Disclaimer */}
      <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-xs text-[var(--aero-warning-text)] flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{FIRE_MISSION_DISCLAIMER}</span>
      </div>

      {/* MODE 1: POWERPLANT INSTALLATION & FIRE-ZONE ARCHITECTURE */}
      {mode === 'installation' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          <AeroPanel
            padding="default"
            className="xl:col-span-7 space-y-4 flex flex-col justify-between"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Conceptual Nacelle Installation & Fire-Zone Map"
                description="Inspect all 8 structural, fluid, firewall, and protection zones (layouts vary across aircraft types)"
              />
              <div className="flex items-center gap-2">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                  onClick={() => stepZone(-1)}
                >
                  Prev
                </AeroButton>
                <AeroButton
                  variant="accent"
                  size="sm"
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => stepZone(1)}
                >
                  Next Zone
                </AeroButton>
              </div>
            </div>

            <div className="rounded-[var(--aero-radius-lg)] bg-[#091220] border border-[#1E324F] p-3 overflow-x-auto">
              <svg
                viewBox="0 0 675 275"
                className="w-full min-w-[540px] h-auto select-none"
                role="img"
                aria-label="Conceptual aircraft powerplant nacelle installation showing firewall, structural mounts, fluid interfaces, accessory zone, detection loops, and extinguishing system"
              >
                {/* Airframe / Pylon Zone */}
                <rect
                  x="16"
                  y="24"
                  width="140"
                  height="226"
                  rx="10"
                  fill="rgba(56, 189, 248, 0.06)"
                  stroke="rgba(56, 189, 248, 0.25)"
                />
                <text x="26" y="44" fill="#7DD3FC" fontSize="10" fontWeight="700">
                  AIRFRAME PYLON
                </text>

                {/* Firewall Barrier */}
                <line
                  x1="165"
                  y1="26"
                  x2="165"
                  y2="248"
                  stroke="#F59E0B"
                  strokeWidth="6"
                  strokeDasharray="8 4"
                />

                {/* Nacelle Fire-Zone Outline */}
                <rect
                  x="182"
                  y="24"
                  width="476"
                  height="226"
                  rx="14"
                  fill="rgba(244, 63, 94, 0.05)"
                  stroke="rgba(244, 63, 94, 0.28)"
                  strokeDasharray="5 4"
                />
                <text x="196" y="44" fill="#FDA4AF" fontSize="10" fontWeight="700">
                  DESIGNATED NACELLE FIRE &amp; ACCESSORY ZONES
                </text>

                {/* Hotspot Nodes */}
                {INSTALLATION_ZONES.map((zone) => {
                  const pos = ZONE_SVG_COORDS[zone.id];
                  const isActive = zone.id === selectedZoneId;
                  const strokeColor =
                    zone.id === 'fire-extinguishing-system' ||
                    zone.id === 'fire-detection-loops'
                      ? '#F43F5E'
                      : zone.id === 'firewall' || zone.id === 'engine-mounts'
                        ? '#F59E0B'
                        : '#38BDF8';
                  return (
                    <g
                      key={zone.id}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      onClick={() => {
                        aeroAudio.playUiSound('click');
                        setSelectedZoneId(zone.id);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <rect
                        x="-68"
                        y="-22"
                        width="136"
                        height="44"
                        rx="8"
                        fill={isActive ? '#1A2B48' : '#0F1C30'}
                        stroke={strokeColor}
                        strokeWidth={isActive ? 2.5 : 1.25}
                      />
                      <text
                        x="0"
                        y="-3"
                        textAnchor="middle"
                        fill={isActive ? '#FFFFFF' : '#E2E8F0'}
                        fontSize="10.5"
                        fontWeight="700"
                      >
                        {zone.order}. {zone.shortName}
                      </text>
                      <text
                        x="0"
                        y="12"
                        textAnchor="middle"
                        fill={strokeColor}
                        fontSize="8.5"
                        fontWeight="600"
                      >
                        Click to Inspect
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {INSTALLATION_ZONES.map((zone) => (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setSelectedZoneId(zone.id);
                  }}
                  className={`px-2.5 py-2 rounded-[var(--aero-radius-sm)] text-left text-xs border aero-transition cursor-pointer ${
                    zone.id === selectedZoneId
                      ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] font-semibold'
                      : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                  }`}
                >
                  {zone.order}. {zone.shortName}
                </button>
              ))}
            </div>
          </AeroPanel>

          <AeroPanel padding="default" className="xl:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <AeroStatusBadge
                tone={
                  selectedZone.id === 'fire-detection-loops' ||
                  selectedZone.id === 'fire-extinguishing-system'
                    ? 'error'
                    : 'info'
                }
                label={`Zone ${selectedZone.order} of ${INSTALLATION_ZONES.length}`}
              />
              <span className="text-[11px] font-mono text-[var(--aero-accent-text)]">
                {selectedZone.fireZoneConcept}
              </span>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-display font-bold text-[var(--aero-text-primary)]">
                {selectedZone.name}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                {selectedZone.purposeSummary}
              </p>
            </div>

            <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                Airframe &amp; Engine Installation Variation
              </div>
              <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                {selectedZone.architecturalVariationNote}
              </p>
            </div>

            <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] space-y-1">
              <div className="text-[11px] font-semibold text-[var(--aero-warning-text)] flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                Maintenance &amp; Seal Inspection Focus
              </div>
              <p className="text-xs text-[var(--aero-warning-text)] leading-relaxed">
                {selectedZone.inspectionFocus}
              </p>
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODE 2: FIRE DETECTION LOGIC & WARNING-VS-FAULT MATCHING */}
      {mode === 'detection' && (
        <div className="space-y-4">
          <AeroPanel padding="default" className="space-y-4">
            <AeroSectionHeader
              title="Fire Detection Simulator: Warning vs Overheat vs Loop Fault"
              description="Inspect all 4 cockpit indication cases to understand how dual continuous loops separate active fires from sensor faults"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {DETECTION_SYSTEM_CASES.map((detCase) => {
                const isSelected = detCase.id === activeDetectionCaseId;
                return (
                  <button
                    key={detCase.id}
                    type="button"
                    onClick={() => {
                      aeroAudio.playUiSound('click');
                      setActiveDetectionCaseId(detCase.id);
                    }}
                    className={`p-3 rounded-[var(--aero-radius-md)] text-left border aero-transition cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'bg-[#132238] border-rose-400 text-white'
                        : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-primary)] hover:border-rose-400/60'
                    }`}
                  >
                    <AeroStatusBadge
                      tone={detectionBadgeTone(detCase.classification)}
                      label={detCase.classificationLabel}
                    />
                    <div className="text-xs font-semibold leading-snug">{detCase.title}</div>
                  </button>
                );
              })}
            </div>

            {/* Active Detection Case Inspector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-6 p-4 rounded-[var(--aero-radius-lg)] bg-[#0A1322] border border-[#24395C] text-slate-100 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-rose-300 font-semibold flex items-center gap-1.5">
                    <BellRing className="w-3.5 h-3.5" />
                    DUAL-LOOP TELEMETRY &amp; ALERT PANEL
                  </span>
                  <AeroStatusBadge
                    tone={detectionBadgeTone(activeDetectionCase.classification)}
                    label={activeDetectionCase.classificationLabel}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded bg-white/5 border border-white/10">
                    <div className="text-[10px] font-mono text-sky-300">LOOP A CHANNEL</div>
                    <div className="font-semibold text-white mt-0.5">
                      {activeDetectionCase.loopAState}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-white/5 border border-white/10">
                    <div className="text-[10px] font-mono text-sky-300">LOOP B CHANNEL</div>
                    <div className="font-semibold text-white mt-0.5">
                      {activeDetectionCase.loopBState}
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/35 text-xs">
                  <div className="text-[10px] font-mono text-rose-300">
                    COCKPIT ALERT INDICATION
                  </div>
                  <div className="font-semibold text-white mt-0.5">
                    {activeDetectionCase.cockpitIndication}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-3 text-xs">
                <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="font-semibold text-[var(--aero-text-primary)]">
                    What This Indication Represents
                  </div>
                  <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                    {activeDetectionCase.whatItRepresents}
                  </p>
                </div>
                <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] space-y-1 text-[var(--aero-info-text)]">
                  <div className="font-semibold">Key System Differentiation</div>
                  <p className="leading-relaxed">{activeDetectionCase.systemDifferenceNote}</p>
                </div>
              </div>
            </div>
          </AeroPanel>

          {/* Detection Matching Quiz */}
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Fire Detection & Firewall Matching Exercise"
                description="Verify warning-vs-fault differentiation and fire-zone containment concepts"
              />
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                  {detAnsweredCount}/{FIRE_DETECTION_MATCH_QUESTIONS.length} Answered
                </span>
                <AeroButton variant="accent" size="sm" onClick={handleCheckDetectionMatches}>
                  Check Detection Answers
                </AeroButton>
              </div>
            </div>

            <div className="space-y-3">
              {FIRE_DETECTION_MATCH_QUESTIONS.map((q, idx) => {
                const picked = detectionMatchAnswers[q.id];
                const isCorrect = picked === q.correctAnswer;
                return (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2"
                  >
                    <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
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
                              setDetectionMatchAnswers((prev) => ({
                                ...prev,
                                [q.id]: opt,
                              }));
                            }}
                            className={`px-2.5 py-2 rounded-[var(--aero-radius-sm)] text-left text-xs border aero-transition cursor-pointer ${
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
                    {detectionMatchChecked && (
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
                        <span>{q.explanation}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODE 3: FIRE-EXTINGUISHING HARDWARE + 6-STEP SEQUENCE ORDERING */}
      {mode === 'extinguishing' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Left: Extinguishing Component Explorer */}
          <AeroPanel padding="default" className="xl:col-span-6 space-y-4">
            <AeroSectionHeader
              title="Fire-Extinguishing Hardware & Discharge Indicators"
              description="Inspect pressurized bottles, squibs, distribution nozzles, and external maintenance discharge disks (no invented psi/kg specs)"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {EXTINGUISHING_COMPONENTS.map((comp) => (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setSelectedExtCompId(comp.id);
                  }}
                  className={`px-2.5 py-2 rounded-[var(--aero-radius-sm)] text-left text-xs border aero-transition cursor-pointer ${
                    comp.id === selectedExtCompId
                      ? 'bg-[#132238] border-rose-400 text-white font-semibold'
                      : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-rose-400/60'
                  }`}
                >
                  {comp.order}. {comp.shortName}
                </button>
              ))}
            </div>

            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-display font-bold text-[var(--aero-text-primary)]">
                  {selectedExtComp.order}. {selectedExtComp.name}
                </h3>
                <AeroStatusBadge
                  tone={selectedExtComp.id === 'discharge-indicator' ? 'warning' : 'info'}
                  label={
                    selectedExtComp.id === 'discharge-indicator'
                      ? 'Maintenance Indicator'
                      : 'Suppression Hardware'
                  }
                />
              </div>
              <p className="text-xs sm:text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                {selectedExtComp.functionSummary}
              </p>
              <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-xs text-[var(--aero-warning-text)] flex items-start gap-2">
                <Wrench className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{selectedExtComp.maintenanceExplanation}</span>
              </div>
            </div>
          </AeroPanel>

          {/* Right: 6-Step Extinguishing Workflow Ordering */}
          <AeroPanel padding="default" className="xl:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <AeroSectionHeader
                title="Order the Conceptual Fire-Response Workflow"
                description="Place warning confirmation, fluid/power isolation, circuit arming, squib actuation, verification, and post-event check in safe order"
              />
              <AeroStatusBadge
                tone={
                  extinguishSeqChecked
                    ? sequenceEval.isAllCorrect
                      ? 'nominal'
                      : 'warning'
                    : 'neutral'
                }
                label={
                  extinguishSeqChecked
                    ? `${sequenceEval.correctPositions}/${sequenceEval.totalPositions} Correct`
                    : 'Ready'
                }
              />
            </div>

            <div className="space-y-2">
              {extinguishOrder.map((stepId, idx) => {
                const stepSpec = EXTINGUISH_SEQUENCE_STEPS.find((s) => s.id === stepId)!;
                const isPosCorrect = sequenceEval.perPositionCorrect[idx];
                return (
                  <div
                    key={stepId}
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
                      extinguishSeqChecked
                        ? isPosCorrect
                          ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)]'
                          : 'bg-[var(--aero-warning-soft)] border-[var(--aero-warning-border)]'
                        : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-display font-bold text-[var(--aero-text-primary)] flex items-center gap-2">
                        <span className="font-mono text-rose-400">#{idx + 1}</span>
                        <span>{stepSpec.title}</span>
                        {extinguishSeqChecked &&
                          (isPosCorrect ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--aero-success-text)] shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-[var(--aero-warning-text)] shrink-0" />
                          ))}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-muted)]">
                        {stepSpec.hint}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move ${stepSpec.title} up`}
                        disabled={idx === 0}
                        onClick={() => swapSequencePositions(idx, idx - 1)}
                        className="p-1.5 rounded border border-[var(--aero-border)] bg-[var(--aero-surface)] disabled:opacity-35 hover:border-[var(--aero-secondary)] cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${stepSpec.title} down`}
                        disabled={idx === extinguishOrder.length - 1}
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
                  setExtinguishSeqChecked(true);
                  aeroAudio.playUiSound(sequenceEval.isAllCorrect ? 'success' : 'click');
                }}
              >
                Check Workflow ({sequenceEval.accuracyPercent}%)
              </AeroButton>
              <AeroButton
                variant="secondary"
                size="sm"
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => {
                  aeroAudio.playUiSound('click');
                  setExtinguishOrder([...INITIAL_SHUFFLED_EXTINGUISH_ORDER]);
                  setExtinguishSeqChecked(false);
                }}
              >
                Reset Order
              </AeroButton>
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODE 4: 6 INTERACTIVE FIRE MISSION SCENARIOS */}
      {mode === 'scenarios' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AeroSectionHeader
              title="Fire Emergency & Maintenance Mission Scenarios"
              description="Analyze all 6 operational and inspection scenarios — real aircraft always require approved QRH / AFM / AMM execution"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                {scAnsweredCount}/{FIRE_MISSION_SCENARIOS.length} Answered
              </span>
              <AeroButton
                variant="accent"
                size="sm"
                leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
                onClick={handleCheckScenarios}
              >
                Verify Scenario Responses
              </AeroButton>
            </div>
          </div>

          <div className="space-y-3">
            {FIRE_MISSION_SCENARIOS.map((sc) => {
              const picked = scenarioAnswers[sc.id];
              const isCorrect = picked === sc.correctAnswer;
              return (
                <div
                  key={sc.id}
                  className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-rose-400">
                      {sc.badge}
                    </span>
                    <span className="text-[11px] text-[var(--aero-text-muted)]">
                      {sc.topic}
                    </span>
                  </div>
                  <div className="text-sm font-display font-bold text-[var(--aero-text-primary)]">
                    {sc.title}
                  </div>
                  <div className="text-xs sm:text-sm text-[var(--aero-text-secondary)]">
                    {sc.prompt}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {sc.options.map((opt) => {
                      const selected = picked === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            aeroAudio.playUiSound('quizSelect');
                            setScenarioAnswers((prev) => ({ ...prev, [sc.id]: opt }));
                          }}
                          className={`p-2.5 rounded-[var(--aero-radius-md)] text-left text-xs border aero-transition cursor-pointer ${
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

                  {scenariosChecked && (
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
                            ? 'Appropriate Conceptual Response: '
                            : `Recommended Concept — ${sc.correctAnswer}: `}
                        </span>
                      </div>
                      <div>
                        <strong>What Indication Represents:</strong> {sc.indicationRepresents}
                      </div>
                      <div>
                        <strong>System Involved:</strong> {sc.systemInvolved}
                      </div>
                      <div>
                        <strong>Why Appropriate:</strong> {sc.whyAppropriate}
                      </div>
                      <div>
                        <strong>Documentation to Confirm:</strong> {sc.documentationToConfirm}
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
                title="Level 06 Fire Protection & Installation Assessment"
                description="Complete Fire Detection Matching, Extinguishing Workflow, Mission Scenarios, and Exam questions before grading"
              />
              <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                {examAnsweredCount}/{FIRE_MISSION_ASSESSMENT.length} Exam Questions Answered
              </span>
            </div>

            <div className="space-y-3">
              {FIRE_MISSION_ASSESSMENT.map((q, idx) => {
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
                Score ≥ 70% passes Level 06 and grants +{rewardXp} XP on your first passing completion.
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
                  Submit &amp; Grade Fire Emergency Mission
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
                      Fire Emergency Mission Score: {summaryReport.overallScore}% —{' '}
                      {summaryReport.passed ? 'Passed' : 'Revision Recommended'}
                    </h3>
                    <p className="text-xs text-[var(--aero-text-muted)]">
                      {summaryReport.passed
                        ? 'Installation fire-zones, dual-loop detection vs faults, isolation before squib discharge, and post-event inspection verified.'
                        : 'Review missed items below and retry to achieve 70%+.'}
                    </p>
                  </div>
                </div>
                <AeroStatusBadge
                  tone={summaryReport.passed ? 'nominal' : 'warning'}
                  label={summaryReport.passed ? 'Mission Passed' : 'Below 70% Threshold'}
                />
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Detection Matching</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.detectionAccuracy}%
                  </div>
                  <AeroProgressBar value={summaryReport.detectionAccuracy} max={100} tone="cyan" />
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Extinguish Sequence</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.extinguishingSeqAccuracy}%
                  </div>
                  <AeroProgressBar
                    value={summaryReport.extinguishingSeqAccuracy}
                    max={100}
                    tone="cyan"
                  />
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Mission Scenarios</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.scenarioAccuracy}%
                  </div>
                  <AeroProgressBar value={summaryReport.scenarioAccuracy} max={100} tone="amber" />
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
                    onOpenChapter('ch-12');
                  }}
                >
                  Review Chapter 12 Notes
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
