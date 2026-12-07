import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  Flame,
  Fuel,
  Gauge,
  HelpCircle,
  Info,
  RotateCcw,
  ShieldAlert,
  Thermometer,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  computeOilJourneySummary,
  evaluateOilSequence,
  FUEL_DELIVERY_NODES,
  FuelNodeId,
  OIL_CIRCUIT_NODES,
  OIL_COMPONENT_ID_CHALLENGES,
  OIL_KNOWLEDGE_ASSESSMENT,
  OIL_SIMULATION_DISCLAIMER,
  OIL_TROUBLESHOOTING_CASES,
  OilCircuitNodeId,
  OilJourneySummaryReport,
} from '../../data/phase3Games';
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

export type OilJourneyMode =
  | 'oil-flow'
  | 'fuel-basics'
  | 'sequence-id'
  | 'troubleshooting'
  | 'assessment';

export interface OilJourneyGameViewProps {
  existingRecord?: PowerplantGameRecord;
  onCompleteGame: (payload: PowerplantGameCompletionPayload) => void;
  onBackToHub: () => void;
  onOpenChapter: (chapterId: string) => void;
}

const INITIAL_SHUFFLED_OIL_ORDER: OilCircuitNodeId[] = [
  'oil-filter',
  'oil-tank',
  'scavenge-mcd',
  'pressure-pump',
  'oil-cooler',
  'bearings-sumps',
];

const MODE_TABS: { id: OilJourneyMode; label: string }[] = [
  { id: 'oil-flow', label: '1. Oil Flow Lab' },
  { id: 'fuel-basics', label: '2. Fuel Delivery' },
  { id: 'sequence-id', label: '3. Sequence & ID' },
  { id: 'troubleshooting', label: '4. Troubleshooting' },
  { id: 'assessment', label: '5. Assessment' },
];

interface NodeCoords {
  id: OilCircuitNodeId;
  x: number;
  y: number;
}

const OIL_SVG_COORDS: Record<OilCircuitNodeId, NodeCoords> = {
  'oil-tank': { id: 'oil-tank', x: 92, y: 145 },
  'pressure-pump': { id: 'pressure-pump', x: 255, y: 68 },
  'oil-filter': { id: 'oil-filter', x: 435, y: 68 },
  'bearings-sumps': { id: 'bearings-sumps', x: 605, y: 145 },
  'scavenge-mcd': { id: 'scavenge-mcd', x: 435, y: 222 },
  'oil-cooler': { id: 'oil-cooler', x: 255, y: 222 },
};

export const OilJourneyGameView: React.FC<OilJourneyGameViewProps> = ({
  existingRecord,
  onCompleteGame,
  onBackToHub,
  onOpenChapter,
}) => {
  const [mode, setMode] = useState<OilJourneyMode>('oil-flow');
  const [selectedOilId, setSelectedOilId] = useState<OilCircuitNodeId>('oil-tank');
  const [selectedFuelId, setSelectedFuelId] = useState<FuelNodeId>('fuel-tank');

  // Sequence & Component ID state
  const [sequenceOrder, setSequenceOrder] = useState<OilCircuitNodeId[]>(
    INITIAL_SHUFFLED_OIL_ORDER
  );
  const [sequenceChecked, setSequenceChecked] = useState<boolean>(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [idAnswers, setIdAnswers] = useState<Record<string, string>>({});
  const [idChecked, setIdChecked] = useState<boolean>(false);

  // Troubleshooting state
  const [troubleshootingAnswers, setTroubleshootingAnswers] = useState<Record<string, string>>({});
  const [troubleshootingChecked, setTroubleshootingChecked] = useState<boolean>(false);

  // Assessment & Summary state
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, string>>({});
  const [assessmentChecked, setAssessmentChecked] = useState<boolean>(false);
  const [summaryReport, setSummaryReport] = useState<OilJourneySummaryReport | null>(null);

  const selectedOilNode = useMemo(
    () => OIL_CIRCUIT_NODES.find((n) => n.id === selectedOilId) ?? OIL_CIRCUIT_NODES[0],
    [selectedOilId]
  );

  const selectedFuelNode = useMemo(
    () => FUEL_DELIVERY_NODES.find((n) => n.id === selectedFuelId) ?? FUEL_DELIVERY_NODES[0],
    [selectedFuelId]
  );

  const sequenceEval = useMemo(() => evaluateOilSequence(sequenceOrder), [sequenceOrder]);

  const handleSelectMode = (next: string) => {
    aeroAudio.playUiSound('tab');
    setMode(next as OilJourneyMode);
  };

  const stepOilNode = (delta: number) => {
    aeroAudio.playUiSound('click');
    const idx = OIL_CIRCUIT_NODES.findIndex((n) => n.id === selectedOilId);
    const nextIdx = (idx + delta + OIL_CIRCUIT_NODES.length) % OIL_CIRCUIT_NODES.length;
    setSelectedOilId(OIL_CIRCUIT_NODES[nextIdx].id);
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

  const handleCheckSequenceAndId = () => {
    setSequenceChecked(true);
    setIdChecked(true);
    const idCorrect = OIL_COMPONENT_ID_CHALLENGES.filter(
      (q) => idAnswers[q.id] === q.correctAnswer
    ).length;
    aeroAudio.playUiSound(
      sequenceEval.isAllCorrect && idCorrect === OIL_COMPONENT_ID_CHALLENGES.length
        ? 'success'
        : 'click'
    );
  };

  const handleCheckTroubleshooting = () => {
    setTroubleshootingChecked(true);
    const correctCount = OIL_TROUBLESHOOTING_CASES.filter(
      (q) => troubleshootingAnswers[q.id] === q.correctAnswer
    ).length;
    aeroAudio.playUiSound(
      correctCount === OIL_TROUBLESHOOTING_CASES.length ? 'success' : 'click'
    );
  };

  const handleFinalizeAssessment = () => {
    setSequenceChecked(true);
    setIdChecked(true);
    setTroubleshootingChecked(true);
    setAssessmentChecked(true);

    const summary = computeOilJourneySummary({
      sequenceOrder,
      identificationAnswers: idAnswers,
      troubleshootingAnswers,
      assessmentAnswers,
    });
    setSummaryReport(summary);
    aeroAudio.playUiSound(summary.passed ? 'quizComplete' : 'click');

    onCompleteGame({
      gameId: 'oil-journey',
      level: 3,
      score: summary.overallScore,
      passed: summary.passed,
      summaryNote: `Oil Journey: ${summary.overallScore}% (Sequence ${summary.sequenceAccuracy}%, ID ${summary.identificationAccuracy}%, Troubleshooting ${summary.troubleshootingAccuracy}%)`,
    });
  };

  const handleRetryAll = () => {
    aeroAudio.playUiSound('nav');
    setSequenceOrder([...INITIAL_SHUFFLED_OIL_ORDER]);
    setSequenceChecked(false);
    setIdAnswers({});
    setIdChecked(false);
    setTroubleshootingAnswers({});
    setTroubleshootingChecked(false);
    setAssessmentAnswers({});
    setAssessmentChecked(false);
    setSummaryReport(null);
    setMode('oil-flow');
  };

  const rewardXp = POWERPLANT_GAME_XP_REWARDS['oil-journey'];
  const idAnsweredCount = OIL_COMPONENT_ID_CHALLENGES.filter((q) => Boolean(idAnswers[q.id])).length;
  const troubleAnsweredCount = OIL_TROUBLESHOOTING_CASES.filter((q) =>
    Boolean(troubleshootingAnswers[q.id])
  ).length;
  const examAnsweredCount = OIL_KNOWLEDGE_ASSESSMENT.filter((q) =>
    Boolean(assessmentAnswers[q.id])
  ).length;

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="activities"
        eyebrow="LEVEL 03 MINI-GAME · ATA 79 LUBRICATION & ATA 73 FUEL BASICS"
        title="Oil Journey"
        description="Trace the dry-sump aircraft engine lubrication loop (tank, pressure pump, filter, bearings, scavenge & magnetic chip detectors, and FCOC cooler), contrast fuel delivery fundamentals, and diagnose real oil faults."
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
                onOpenChapter('ch-09');
              }}
            >
              Read Chapter 09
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

      {/* Navigation Tabs + Disclaimer */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <AeroTabs items={MODE_TABS} value={mode} onChange={handleSelectMode} />
        <AeroMetadataLine
          items={[
            'Closed Dry-Sump Oil Circuit',
            'Separate One-Way Fuel Delivery Path',
            'Pass Threshold ≥ 70%',
          ]}
        />
      </div>

      <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] text-xs text-[var(--aero-info-text)] flex items-start gap-2">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{OIL_SIMULATION_DISCLAIMER}</span>
      </div>

      {/* MODE 1: INTERACTIVE LUBRICATION SYSTEM FLOW */}
      {mode === 'oil-flow' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          {/* Interactive SVG Flow Stage */}
          <AeroPanel padding="default" className="xl:col-span-7 space-y-4 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Dry-Sump Engine Lubrication Circuit"
                description="Click any station or step forward to trace pressure supply vs scavenge return"
              />
              <div className="flex items-center gap-2">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
                  onClick={() => stepOilNode(-1)}
                >
                  Prev
                </AeroButton>
                <AeroButton
                  variant="accent"
                  size="sm"
                  rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  onClick={() => stepOilNode(1)}
                >
                  Next Step
                </AeroButton>
              </div>
            </div>

            {/* Interactive Circuit Diagram */}
            <div className="rounded-[var(--aero-radius-lg)] bg-[#091220] border border-[#1E324F] p-3 overflow-x-auto">
              <svg
                viewBox="0 0 700 295"
                className="w-full min-w-[540px] h-auto select-none"
                role="img"
                aria-label="Interactive dry-sump engine lubrication circuit showing pressure supply loop and scavenge return loop"
              >
                <defs>
                  <marker
                    id="arrow-pressure"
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
                    id="arrow-scavenge"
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

                {/* Zone Band Labels */}
                <rect
                  x="16"
                  y="14"
                  width="668"
                  height="96"
                  rx="10"
                  fill="rgba(56, 189, 248, 0.06)"
                  stroke="rgba(56, 189, 248, 0.22)"
                  strokeDasharray="4 4"
                />
                <text x="28" y="32" fill="#7DD3FC" fontSize="11" fontWeight="700">
                  PRESSURE SUPPLY LOOP (Clean Cool Pressurized Oil → Bearing Jets)
                </text>

                <rect
                  x="16"
                  y="182"
                  width="668"
                  height="98"
                  rx="10"
                  fill="rgba(245, 158, 11, 0.06)"
                  stroke="rgba(245, 158, 11, 0.22)"
                  strokeDasharray="4 4"
                />
                <text x="28" y="268" fill="#FCD34D" fontSize="11" fontWeight="700">
                  SCAVENGE RETURN LOOP (2:1–3:1 Capacity · Aerated Hot Oil → Chip Detection → FCOC → Tank)
                </text>

                {/* Directional Pipe Paths */}
                {/* 1. Tank -> Pressure Pump */}
                <path
                  d="M 118 118 Q 145 72 195 68"
                  fill="none"
                  stroke={selectedOilId === 'pressure-pump' || selectedOilId === 'oil-tank' ? '#38BDF8' : '#0284C7'}
                  strokeWidth={selectedOilId === 'pressure-pump' ? '4' : '3'}
                  markerEnd="url(#arrow-pressure)"
                />
                {/* 2. Pressure Pump -> Oil Filter */}
                <path
                  d="M 315 68 L 372 68"
                  fill="none"
                  stroke={selectedOilId === 'oil-filter' || selectedOilId === 'pressure-pump' ? '#38BDF8' : '#0284C7'}
                  strokeWidth={selectedOilId === 'oil-filter' ? '4' : '3'}
                  markerEnd="url(#arrow-pressure)"
                />
                {/* 3. Oil Filter -> Bearings */}
                <path
                  d="M 495 68 Q 560 72 588 115"
                  fill="none"
                  stroke={selectedOilId === 'bearings-sumps' || selectedOilId === 'oil-filter' ? '#38BDF8' : '#0284C7'}
                  strokeWidth={selectedOilId === 'bearings-sumps' ? '4' : '3'}
                  markerEnd="url(#arrow-pressure)"
                />
                {/* 4. Bearings -> Scavenge & MCD */}
                <path
                  d="M 588 175 Q 560 218 498 222"
                  fill="none"
                  stroke={selectedOilId === 'scavenge-mcd' || selectedOilId === 'bearings-sumps' ? '#FBBF24' : '#D97706'}
                  strokeWidth={selectedOilId === 'scavenge-mcd' ? '4' : '3'}
                  markerEnd="url(#arrow-scavenge)"
                />
                {/* 5. Scavenge -> Oil Cooler FCOC */}
                <path
                  d="M 372 222 L 318 222"
                  fill="none"
                  stroke={selectedOilId === 'oil-cooler' || selectedOilId === 'scavenge-mcd' ? '#FBBF24' : '#D97706'}
                  strokeWidth={selectedOilId === 'oil-cooler' ? '4' : '3'}
                  markerEnd="url(#arrow-scavenge)"
                />
                {/* 6. Oil Cooler -> Return to Tank */}
                <path
                  d="M 195 222 Q 145 218 118 174"
                  fill="none"
                  stroke={selectedOilId === 'oil-tank' || selectedOilId === 'oil-cooler' ? '#FBBF24' : '#D97706'}
                  strokeWidth={selectedOilId === 'oil-tank' ? '4' : '3'}
                  markerEnd="url(#arrow-scavenge)"
                />

                {/* Interactive Circuit Nodes */}
                {OIL_CIRCUIT_NODES.map((node) => {
                  const pos = OIL_SVG_COORDS[node.id];
                  const isActive = node.id === selectedOilId;
                  const strokeColor =
                    node.loopSide === 'pressure_supply'
                      ? '#38BDF8'
                      : node.loopSide === 'lubrication_zone'
                        ? '#10B981'
                        : '#F59E0B';
                  const fillColor = isActive ? '#152844' : '#0F1C30';

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      onClick={() => {
                        aeroAudio.playUiSound('click');
                        setSelectedOilId(node.id);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <rect
                        x="-62"
                        y="-26"
                        width="124"
                        height="52"
                        rx="9"
                        fill={fillColor}
                        stroke={strokeColor}
                        strokeWidth={isActive ? 2.5 : 1.3}
                      />
                      <text
                        x="0"
                        y="-6"
                        textAnchor="middle"
                        fill={isActive ? '#FFFFFF' : '#CBD5E1'}
                        fontSize="11"
                        fontWeight="700"
                      >
                        {node.order}. {node.shortName}
                      </text>
                      <text
                        x="0"
                        y="12"
                        textAnchor="middle"
                        fill={strokeColor}
                        fontSize="9.5"
                        fontWeight="600"
                      >
                        {node.loopSide === 'pressure_supply'
                          ? 'Pressure Feed'
                          : node.loopSide === 'lubrication_zone'
                            ? 'Heat & Friction'
                            : 'Scavenge Return'}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Pressure vs Scavenge Key Contrast */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                <div className="font-semibold text-[var(--aero-accent-text)] flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5" />
                  Pressure Supply Loop (Clean Feed)
                </div>
                <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                  Deaerated synthetic oil leaves the external tank, builds 40–90 psi at the Pressure Pump, passes fine filtration (ΔP bypass guarded), and sprays directly onto shaft bearings and gears.
                </p>
              </div>
              <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                <div className="font-semibold text-amber-400 flex items-center gap-1.5">
                  <Thermometer className="w-3.5 h-3.5" />
                  Scavenge Return Loop (2:1–3:1 Capacity)
                </div>
                <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                  Multiple scavenge pumps pull hot frothy oil (aerated by sump seal air) across Magnetic Chip Detectors and through the FCOC cooler back to the tank deaerator so sumps never flood.
                </p>
              </div>
            </div>
          </AeroPanel>

          {/* Active Station Concept Deck */}
          <AeroPanel padding="default" className="xl:col-span-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <AeroStatusBadge
                tone={
                  selectedOilNode.loopSide === 'pressure_supply'
                    ? 'info'
                    : selectedOilNode.loopSide === 'lubrication_zone'
                      ? 'nominal'
                      : 'warning'
                }
                label={`Step ${selectedOilNode.order} · ${selectedOilNode.loopLabel}`}
              />
              <span className="text-[11px] font-mono text-[var(--aero-text-muted)]">
                {selectedOilNode.order} / {OIL_CIRCUIT_NODES.length}
              </span>
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-display font-bold text-[var(--aero-text-primary)]">
                {selectedOilNode.name}
              </h3>
              <div className="text-xs font-mono text-[var(--aero-accent-text)]">
                {selectedOilNode.typicalState}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[var(--aero-text-secondary)] leading-relaxed">
              {selectedOilNode.functionSummary}
            </p>

            <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                Engineering Working Principle
              </div>
              <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                {selectedOilNode.detailedExplanation}
              </p>
            </div>

            <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] space-y-1">
              <div className="text-[11px] font-semibold text-[var(--aero-warning-text)] flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                Maintenance & Inspection Note
              </div>
              <p className="text-xs text-[var(--aero-warning-text)] leading-relaxed">
                {selectedOilNode.maintenanceCheckpoint}
              </p>
            </div>

            {/* Quick Station Pills */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                Jump to Circuit Stage
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {OIL_CIRCUIT_NODES.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      aeroAudio.playUiSound('click');
                      setSelectedOilId(n.id);
                    }}
                    className={`px-2.5 py-2 rounded-[var(--aero-radius-md)] text-left text-xs border aero-transition cursor-pointer ${
                      n.id === selectedOilId
                        ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] font-semibold'
                        : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                    }`}
                  >
                    {n.order}. {n.shortName}
                  </button>
                ))}
              </div>
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODE 2: SEPARATE FUEL DELIVERY FUNDAMENTALS */}
      {mode === 'fuel-basics' && (
        <div className="space-y-4">
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Turbine Fuel Delivery Basics (Separate One-Way Path)"
                description="Fuel is metered and burned for propulsion — never recirculated as bearing lubricant"
              />
              <AeroStatusBadge
                tone="info"
                label="Open One-Way Consumption Path"
                icon={<Fuel className="w-3 h-3" />}
              />
            </div>

            {/* Interactive Linear Fuel Path Diagram */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {FUEL_DELIVERY_NODES.map((node, index) => {
                const isSelected = node.id === selectedFuelId;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => {
                      aeroAudio.playUiSound('click');
                      setSelectedFuelId(node.id);
                    }}
                    className={`p-3 rounded-[var(--aero-radius-lg)] border text-left space-y-1.5 aero-transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#132238] border-amber-400 text-white shadow-sm'
                        : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-primary)] hover:border-amber-400/60'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-amber-400">
                      <span>STAGE 0{node.order}</span>
                      {index < FUEL_DELIVERY_NODES.length - 1 && (
                        <ArrowRight className="w-3 h-3" />
                      )}
                    </div>
                    <div className="text-xs font-display font-bold leading-snug">
                      {node.shortName}
                    </div>
                    <div
                      className={`text-[10px] ${
                        isSelected ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'
                      }`}
                    >
                      {node.pressureStage}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Fuel Node Details */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-display font-bold text-[var(--aero-text-primary)]">
                    {selectedFuelNode.order}. {selectedFuelNode.name}
                  </h3>
                  <span className="text-xs font-mono text-amber-400">
                    {selectedFuelNode.pressureStage}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                  {selectedFuelNode.functionSummary}
                </p>
              </div>

              <div className="lg:col-span-5 p-4 rounded-[var(--aero-radius-lg)] bg-[#0E1A2D] border border-cyan-500/35 text-slate-200 space-y-1.5">
                <div className="text-xs font-semibold text-cyan-300 flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5" />
                  How This Differs From Engine Oil
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {selectedFuelNode.keyDistinctionFromOil}
                </p>
              </div>
            </div>

            {/* Dual-Fluid Comparison Box */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                <div className="font-semibold text-[var(--aero-accent-text)] flex items-center gap-1.5">
                  <Droplets className="w-3.5 h-3.5" />
                  Lubrication System (ATA 79)
                </div>
                <ul className="space-y-1 text-[var(--aero-text-secondary)]">
                  <li>• Closed recirculating dry-sump circuit (synthetic ester oil).</li>
                  <li>• Protects N1/N2 bearings, seals, and gearboxes from heat & friction.</li>
                  <li>• Monitored by oil pressure, oil temperature, tank level, ΔP filter & MCDs.</li>
                </ul>
              </div>
              <div className="p-3.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                <div className="font-semibold text-amber-400 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5" />
                  Fuel Delivery System (ATA 73)
                </div>
                <ul className="space-y-1 text-[var(--aero-text-secondary)]">
                  <li>• Open one-way path from aircraft tanks to combustor atomization.</li>
                  <li>• Metered precisely (Wf) by HMU / FADEC to control engine thrust & EGT.</li>
                  <li>• Shares ONLY thermal heat exchange inside the sealed FCOC core.</li>
                </ul>
              </div>
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODE 3: LUBRICATION SEQUENCE BUILDER & COMPONENT IDENTIFICATION */}
      {mode === 'sequence-id' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Sequence Ordering Activity */}
          <AeroPanel padding="default" className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <AeroSectionHeader
                title="Part A · Order the Dry-Sump Oil Circuit"
                description="Arrange stages 1→6 from Oil Tank through Scavenge & FCOC back to Tank"
              />
              <AeroStatusBadge
                tone={sequenceChecked ? (sequenceEval.isAllCorrect ? 'nominal' : 'warning') : 'neutral'}
                label={
                  sequenceChecked
                    ? `${sequenceEval.correctPositions}/${sequenceEval.totalPositions} Correct`
                    : 'Ready'
                }
              />
            </div>

            <div className="space-y-2">
              {sequenceOrder.map((nodeId, idx) => {
                const node = OIL_CIRCUIT_NODES.find((n) => n.id === nodeId)!;
                const isPosCorrect = sequenceEval.perPositionCorrect[idx];
                return (
                  <div
                    key={nodeId}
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
                        <span>{node.name}</span>
                        {sequenceChecked &&
                          (isPosCorrect ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--aero-success-text)] shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-[var(--aero-warning-text)] shrink-0" />
                          ))}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-muted)] truncate">
                        {node.loopLabel}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move ${node.shortName} earlier`}
                        disabled={idx === 0}
                        onClick={() => swapSequencePositions(idx, idx - 1)}
                        className="p-1.5 rounded border border-[var(--aero-border)] bg-[var(--aero-surface)] disabled:opacity-35 hover:border-[var(--aero-secondary)] cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${node.shortName} later`}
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

            <div className="text-[11px] text-[var(--aero-text-muted)]">
              After Step #6 (Oil Cooler / FCOC), cooled oil returns into Step #1 (Oil Tank Deaerator).
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <AeroButton variant="accent" size="sm" onClick={handleCheckSequenceAndId}>
                Check Sequence & ID ({sequenceEval.accuracyPercent}%)
              </AeroButton>
              <AeroButton
                variant="secondary"
                size="sm"
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => {
                  aeroAudio.playUiSound('click');
                  setSequenceOrder([...INITIAL_SHUFFLED_OIL_ORDER]);
                  setSequenceChecked(false);
                }}
              >
                Reset Order
              </AeroButton>
            </div>
          </AeroPanel>

          {/* Right: Component Identification Challenges */}
          <AeroPanel padding="default" className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <AeroSectionHeader
                title="Part B · Component Identification"
                description="Match each oil or fuel hardware unit to its operational function"
              />
              <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                {idAnsweredCount}/{OIL_COMPONENT_ID_CHALLENGES.length} Answered
              </span>
            </div>

            <div className="space-y-3">
              {OIL_COMPONENT_ID_CHALLENGES.map((q, idx) => {
                const picked = idAnswers[q.id];
                const isCorrect = picked === q.correctAnswer;
                return (
                  <div
                    key={q.id}
                    className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2"
                  >
                    <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                      {idx + 1}. {q.prompt}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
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

      {/* MODE 4: SYMPTOM-BASED OIL TROUBLESHOOTING */}
      {mode === 'troubleshooting' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AeroSectionHeader
              title="Lubrication Symptom Troubleshooting"
              description="Diagnose realistic aircraft engine oil pressure, temperature, ΔP filter, scavenge, and MCD findings"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                {troubleAnsweredCount}/{OIL_TROUBLESHOOTING_CASES.length} Diagnosed
              </span>
              <AeroButton
                variant="accent"
                size="sm"
                leftIcon={<ShieldAlert className="w-3.5 h-3.5" />}
                onClick={handleCheckTroubleshooting}
              >
                Verify Diagnostics
              </AeroButton>
            </div>
          </div>

          <div className="space-y-3">
            {OIL_TROUBLESHOOTING_CASES.map((item, idx) => {
              const picked = troubleshootingAnswers[item.id];
              const isCorrect = picked === item.correctAnswer;
              return (
                <div
                  key={item.id}
                  className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-amber-400">
                      {item.symptomBadge}
                    </span>
                    <span className="text-[11px] text-[var(--aero-text-muted)]">
                      Case 0{idx + 1} · {item.topic}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-[var(--aero-text-primary)]">
                    {item.prompt}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {item.options.map((opt) => {
                      const selected = picked === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            aeroAudio.playUiSound('quizSelect');
                            setTroubleshootingAnswers((prev) => ({ ...prev, [item.id]: opt }));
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

                  {troubleshootingChecked && (
                    <div
                      className={`p-2.5 rounded-[var(--aero-radius-sm)] text-xs flex items-start gap-2 ${
                        isCorrect
                          ? 'bg-[var(--aero-success-soft)] text-[var(--aero-success-text)]'
                          : 'bg-[var(--aero-warning-soft)] text-[var(--aero-warning-text)]'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-semibold">
                          {isCorrect
                            ? 'Accurate diagnosis: '
                            : `Recommended diagnosis — ${item.correctAnswer}: `}
                        </span>
                        {item.explanation}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </AeroPanel>
      )}

      {/* MODE 5: KNOWLEDGE ASSESSMENT & COMPLETION SUMMARY */}
      {mode === 'assessment' && (
        <div className="space-y-4">
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Level 03 Knowledge Check & Mission Grading"
                description="Complete all sections (Sequence, Component ID, Troubleshooting, and Knowledge Questions) before grading"
              />
              <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                {examAnsweredCount}/{OIL_KNOWLEDGE_ASSESSMENT.length} Questions Answered
              </span>
            </div>

            <div className="space-y-3">
              {OIL_KNOWLEDGE_ASSESSMENT.map((q, idx) => {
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
                Score ≥ 70% passes Level 03 and grants +{rewardXp} XP on your first passing completion.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={handleRetryAll}
                >
                  Retry Mission
                </AeroButton>
                <AeroButton
                  variant="accent"
                  size="sm"
                  leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
                  onClick={handleFinalizeAssessment}
                >
                  Submit & Grade Oil Journey
                </AeroButton>
              </div>
            </div>
          </AeroPanel>

          {/* Completion Summary & Incorrect-Answer Review */}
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
                      Oil Journey Score: {summaryReport.overallScore}% —{' '}
                      {summaryReport.passed ? 'Passed' : 'Revision Recommended'}
                    </h3>
                    <p className="text-xs text-[var(--aero-text-muted)]">
                      {summaryReport.passed
                        ? 'Dry-sump lubrication circuit, FCOC heat exchange, MCD diagnostics, and fuel basics verified.'
                        : 'Review missed lubrication or fuel concepts below and retry to achieve 70%+.'}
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
                  <div className="text-[var(--aero-text-muted)]">Flow Sequencing</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.sequenceAccuracy}%
                  </div>
                  <AeroProgressBar value={summaryReport.sequenceAccuracy} max={100} tone="cyan" />
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Component ID</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.identificationAccuracy}%
                  </div>
                  <AeroProgressBar
                    value={summaryReport.identificationAccuracy}
                    max={100}
                    tone="cyan"
                  />
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Troubleshooting</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.troubleshootingAccuracy}%
                  </div>
                  <AeroProgressBar
                    value={summaryReport.troubleshootingAccuracy}
                    max={100}
                    tone="amber"
                  />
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
            </AeroPanel>
          )}
        </div>
      )}
    </div>
  );
};
