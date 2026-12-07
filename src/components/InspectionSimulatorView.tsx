import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  ZoomIn,
  ZoomOut,
  FileText,
  Wrench,
  ShieldCheck,
  CheckSquare,
  BookOpen,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { INSPECTION_SCENARIOS } from '../data/curriculum';
import { aeroAudio } from '../lib/audio';
import { getInspectionCaseKey } from '../lib/analytics';
import {
  InspectionChecklistStatus,
  InspectionReport,
  InspectionScenario,
} from '../types/aerolearn';
import {
  AERO_MOTION,
  AeroAnimatedNumber,
  AeroButton,
  AeroCelebrationBurst,
  AeroIconButton,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroProgressBar,
  AeroReveal,
  AeroSectionHeader,
  AeroStatusBadge,
  AeroTextarea,
} from './ui';

interface InspectionSimulatorViewProps {
  studentName: string;
  reports: InspectionReport[];
  onSubmitReport: (report: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'>) => void;
  onOpenRepairBay?: () => void;
  initialScenarioId?: string;
}

const STATUS_OPTIONS: InspectionChecklistStatus[] = [
  'Satisfactory',
  'Unsatisfactory',
  'Requires Further Inspection',
  'Not Applicable',
];

const READINESS_ITEMS = [
  {
    id: 'ppe',
    label: 'Personal Protective Equipment (PPE) Confirmed',
    desc: 'Safety footwear, anti-static clothing, safety glasses, and hearing protection verified.',
  },
  {
    id: 'cleanliness',
    label: 'Work Area Cleanliness & Stand Security',
    desc: 'Engine cowl area free of standing fuel, grease pooling, and loose debris.',
  },
  {
    id: 'fodCheck',
    label: 'FOD Prevention & Hazard Awareness',
    desc: 'Ramp sweep verified; engine intake and exhaust danger areas secured.',
  },
  {
    id: 'toolInventory',
    label: 'Shadow-Board Tool Accountability Check',
    desc: 'Borescope kit, mirror, flashlight, and gauges checked against inventory list (0 missing).',
  },
  {
    id: 'equipmentReady',
    label: 'Inspection Equipment Calibration',
    desc: 'Borescope light source and articulation probe verified operational.',
  },
] as const;

export const InspectionSimulatorView: React.FC<InspectionSimulatorViewProps> = ({
  studentName,
  reports,
  onSubmitReport,
  onOpenRepairBay,
  initialScenarioId,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const initialScenario =
    (initialScenarioId
      ? INSPECTION_SCENARIOS.find((s) => s.id === initialScenarioId)
      : undefined) || INSPECTION_SCENARIOS[0];
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(initialScenario.id);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [activeHotspotIdx, setActiveHotspotIdx] = useState<number | null>(0);
  const [visitedHotspots, setVisitedHotspots] = useState<number[]>([0]);
  const [celebrateKey, setCelebrateKey] = useState<number>(0);

  useEffect(() => {
    if (!initialScenarioId) return;
    const matched = INSPECTION_SCENARIOS.find((s) => s.id === initialScenarioId);
    if (matched) {
      setSelectedScenarioId(matched.id);
      setZoomLevel(1);
      setActiveHotspotIdx(0);
      setVisitedHotspots([0]);
      setReadinessCompleted(false);
      setReadinessChecks({
        ppe: false,
        cleanliness: false,
        fodCheck: false,
        toolInventory: false,
        equipmentReady: false,
      });
      setChecklistState({});
      setSelectedDefects([]);
      setObservations('');
      setGeneratedReport(null);
      setLastXpAwardNote(null);
    }
  }, [initialScenarioId]);

  // Pre-inspection readiness state
  const [readinessCompleted, setReadinessCompleted] = useState<boolean>(false);
  const [readinessChecks, setReadinessChecks] = useState<Record<string, boolean>>({
    ppe: false,
    cleanliness: false,
    fodCheck: false,
    toolInventory: false,
    equipmentReady: false,
  });

  const [checklistState, setChecklistState] = useState<
    Record<string, InspectionChecklistStatus>
  >({});
  const [selectedDefects, setSelectedDefects] = useState<string[]>([]);
  const [observations, setObservations] = useState<string>('');
  const [generatedReport, setGeneratedReport] = useState<Omit<
    InspectionReport,
    'id' | 'userId' | 'createdAt'
  > | null>(null);
  const [lastXpAwardNote, setLastXpAwardNote] = useState<string | null>(null);

  const bestScoreByCaseKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const rep of reports) {
      const k = getInspectionCaseKey(rep);
      const prev = map.get(k);
      if (prev === undefined || rep.marksAwarded > prev) {
        map.set(k, rep.marksAwarded);
      }
    }
    return map;
  }, [reports]);

  const activeScenario: InspectionScenario = useMemo(
    () =>
      INSPECTION_SCENARIOS.find((s) => s.id === selectedScenarioId) || INSPECTION_SCENARIOS[0],
    [selectedScenarioId]
  );

  const readinessConfirmedCount = useMemo(
    () => Object.values(readinessChecks).filter(Boolean).length,
    [readinessChecks]
  );

  const allReadinessChecked = useMemo(
    () => Object.values(readinessChecks).every(Boolean),
    [readinessChecks]
  );

  const handleSelectScenario = (sc: InspectionScenario) => {
    aeroAudio.playUiSound('card');
    setSelectedScenarioId(sc.id);
    setZoomLevel(1);
    setActiveHotspotIdx(0);
    setVisitedHotspots([0]);
    setReadinessCompleted(false);
    setReadinessChecks({
      ppe: false,
      cleanliness: false,
      fodCheck: false,
      toolInventory: false,
      equipmentReady: false,
    });
    setChecklistState({});
    setSelectedDefects([]);
    setObservations('');
    setGeneratedReport(null);
    setLastXpAwardNote(null);
  };

  const handleSelectHotspot = (idx: number) => {
    aeroAudio.playAviationSound('scanHotspot');
    setActiveHotspotIdx(idx);
    if (!visitedHotspots.includes(idx)) {
      setVisitedHotspots((prev) => [...prev, idx]);
    }
  };

  const toggleDefect = (defect: string) => {
    aeroAudio.playUiSound('click');
    setSelectedDefects((prev) =>
      prev.includes(defect) ? prev.filter((d) => d !== defect) : [...prev, defect]
    );
  };

  const handleSubmitInspection = (e: React.FormEvent) => {
    e.preventDefault();
    let correctChecks = 0;
    activeScenario.checklist.forEach((item) => {
      if (checklistState[item.id] === item.expectedStatus) {
        correctChecks += 1;
      }
    });

    const checklistScore =
      (correctChecks / Math.max(activeScenario.checklist.length, 1)) * 70;
    const defectMatches = activeScenario.expectedDefects.filter((d) =>
      selectedDefects.includes(d)
    ).length;
    const defectScore =
      (defectMatches / Math.max(activeScenario.expectedDefects.length, 1)) * 30;

    const marksAwarded = Math.round(checklistScore + defectScore);
    const overallAssessment =
      marksAwarded >= 85
        ? 'Thorough Simulated Finding Accuracy'
        : marksAwarded >= 60
          ? 'Acceptable Training Inspection'
          : 'Needs Additional Borescope & Visual Practice';

    const reportPayload: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'> = {
      studentName,
      engineModel: activeScenario.engineModel,
      category: activeScenario.category,
      marksAwarded,
      defectsIdentified: selectedDefects.length,
      totalItems: activeScenario.checklist.length,
      observations:
        observations.trim() ||
        'Simulated checklist completed without supplemental text remarks.',
      overallAssessment,
    };

    const caseKey = getInspectionCaseKey({
      category: activeScenario.category,
      engineModel: activeScenario.engineModel,
    });
    const priorBest = bestScoreByCaseKey.get(caseKey);

    setGeneratedReport(reportPayload);
    if (marksAwarded >= 60) {
      setCelebrateKey((k) => k + 1);
      aeroAudio.playUiSound('quizComplete');
    } else {
      aeroAudio.playUiSound('quizWrong');
    }

    if (priorBest !== undefined && marksAwarded <= priorBest) {
      setLastXpAwardNote(
        `Practice Replay · +0 XP (prior best ${priorBest}% already claimed for this scenario)`
      );
      return;
    }

    const awardedDeltaXp =
      priorBest === undefined ? marksAwarded * 2 : (marksAwarded - priorBest) * 2;
    setLastXpAwardNote(
      priorBest === undefined
        ? `+${awardedDeltaXp} XP awarded (first scenario log)`
        : `+${awardedDeltaXp} improvement XP awarded (beat prior ${priorBest}% best)`
    );
    onSubmitReport(reportPayload);
  };

  return (
    <div className="space-y-6">
      <AeroCelebrationBurst triggerKey={celebrateKey} />
      {/* Mandatory Aviation Safety Disclaimer */}
      <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-[var(--aero-warning-text)] flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[var(--aero-warning)]" aria-hidden="true" />
        <div className="text-xs leading-relaxed font-medium">
          <strong className="font-semibold uppercase tracking-wide">EDUCATIONAL SIMULATION ONLY</strong> — Always consult the current approved Aircraft Maintenance Manual (AMM), applicable manufacturer instructions, and Maintenance Organisation Procedures before performing any real aircraft maintenance.
        </div>
      </div>

      <AeroPageHeader
        theme="activities"
        eyebrow="Borescope & Visual Bench"
        title="Aircraft Engine Inspection Benchmark Simulator"
        description="Standardised visual and borescope inspection training module with pre-inspection safety gating and technical debrief analysis."
        actions={
          onOpenRepairBay ? (
            <AeroButton
              variant="accent"
              onClick={onOpenRepairBay}
              leftIcon={<Wrench className="w-4 h-4" />}
            >
              Launch Playable 3D Repair Bay
            </AeroButton>
          ) : undefined
        }
      />

      {/* Scenario Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {INSPECTION_SCENARIOS.map((sc) => {
          const isActive = sc.id === activeScenario.id;
          const scenarioBest = bestScoreByCaseKey.get(
            getInspectionCaseKey({ category: sc.category, engineModel: sc.engineModel })
          );
          return (
            <button
              key={sc.id}
              type="button"
              onClick={() => handleSelectScenario(sc)}
              className={`text-left p-4 rounded-[var(--aero-radius-lg)] border aero-transition aero-focus-ring cursor-pointer ${
                isActive
                  ? 'bg-[#0B192C] aero-blueprint-grid text-white border-[#0EA5E9] shadow-[var(--aero-shadow-glow-cyan)]'
                  : 'bg-[var(--aero-surface)] text-[var(--aero-text-primary)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-mono tabular-nums font-medium ${
                    isActive ? 'text-sky-300' : 'text-[var(--aero-accent-text)]'
                  }`}
                >
                  {sc.code}
                </span>
                {scenarioBest !== undefined && (
                  <span
                    className={`text-[10px] font-mono tabular-nums font-semibold ${
                      isActive ? 'text-emerald-300' : 'text-[var(--aero-success-text)]'
                    }`}
                  >
                    Best {scenarioBest}%
                  </span>
                )}
              </div>
              <div className="font-display text-sm font-semibold mt-0.5 truncate">
                {sc.engineModel}
              </div>
              <div
                className={`text-xs mt-1 truncate ${
                  isActive ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'
                }`}
              >
                {sc.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* STAGE 1: PRE-INSPECTION SAFETY & FOD ACCOUNTABILITY GATE */}
      {!readinessCompleted ? (
        <motion.div
          key="stage-readiness"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: AERO_MOTION.easings.settle }}
        >
        <AeroPanel variant="elevated" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-[var(--aero-radius-md)] bg-[var(--aero-accent-soft)] border border-[var(--aero-info-border)] flex items-center justify-center text-[var(--aero-accent-text)] shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="aero-section-title text-[var(--aero-text-primary)]">
                  Pre-Inspection Safety Briefing &amp; Tool Accountability
                </h2>
                <p className="text-xs text-[var(--aero-text-muted)] mt-0.5">
                  Complete the mandatory ramp preparation checklist before unlocking the inspection
                  workspace for <span className="font-semibold text-[var(--aero-text-primary)]">{activeScenario.engineModel}</span>.
                </p>
              </div>
            </div>
            <AeroStatusBadge
              tone={allReadinessChecked ? 'nominal' : 'warning'}
              label={`${readinessConfirmedCount} / 5 Verified`}
            />
          </div>

          <AeroProgressBar
            value={readinessConfirmedCount}
            max={5}
            tone={allReadinessChecked ? 'success' : 'cyan'}
            size="sm"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {READINESS_ITEMS.map((chk) => {
              const checked = !!readinessChecks[chk.id];
              return (
                <button
                  key={chk.id}
                  type="button"
                  onClick={() =>
                    setReadinessChecks((prev) => ({ ...prev, [chk.id]: !prev[chk.id] }))
                  }
                  className={`text-left p-4 rounded-[var(--aero-radius-lg)] border aero-transition aero-focus-ring active:scale-[0.99] motion-reduce:active:scale-100 cursor-pointer flex items-start gap-3 ${
                    checked
                      ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)] text-[var(--aero-text-primary)]'
                      : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-border-strong)]'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-[var(--aero-radius-sm)] border flex items-center justify-center mt-0.5 shrink-0 aero-transition ${
                      checked
                        ? 'bg-[var(--aero-success-solid)] border-[var(--aero-success-solid)] text-[var(--aero-success-contrast)]'
                        : 'border-[var(--aero-border-strong)] bg-[var(--aero-surface)]'
                    }`}
                  >
                    {checked && <CheckSquare className="w-3.5 h-3.5" />}
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                      {chk.label}
                    </div>
                    <div className="text-[11px] text-[var(--aero-text-muted)] leading-relaxed">
                      {chk.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[var(--aero-border)]">
            <span className="text-xs font-medium text-[var(--aero-text-muted)] font-mono tabular-nums">
              {readinessConfirmedCount} of 5 safety items confirmed
            </span>
            <AeroButton
              variant={allReadinessChecked ? 'navy' : 'secondary'}
              disabled={!allReadinessChecked}
              onClick={() => {
                aeroAudio.playUiSound('confirm');
                setReadinessCompleted(true);
              }}
            >
              Unlock Inspection Workspace
            </AeroButton>
          </div>
        </AeroPanel>
        </motion.div>
      ) : (
        /* STAGE 2: INTERACTIVE INSPECTION WORKSPACE */
        <motion.div
          key={`stage-workspace-${activeScenario.id}`}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: AERO_MOTION.easings.settle }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* Left: Zoomable Image Stage with Hotspots */}
          <AeroPanel padding="compact" className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-mono tabular-nums font-medium text-[var(--aero-accent-text)]">
                  {activeScenario.code}
                </div>
                <h2 className="aero-section-title text-[var(--aero-text-primary)] truncate">
                  {activeScenario.title}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <AeroIconButton
                  label="Zoom Out"
                  size="sm"
                  onClick={() => {
                    aeroAudio.playAviationSound('zoomServo');
                    setZoomLevel((z) => Math.max(1, Number((z - 0.5).toFixed(1))));
                  }}
                >
                  <ZoomOut className="w-4 h-4" />
                </AeroIconButton>
                <span className="text-xs font-mono tabular-nums px-2 text-[var(--aero-text-secondary)]">
                  {zoomLevel}x
                </span>
                <AeroIconButton
                  label="Zoom In"
                  size="sm"
                  onClick={() => {
                    aeroAudio.playAviationSound('zoomServo');
                    setZoomLevel((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))));
                  }}
                >
                  <ZoomIn className="w-4 h-4" />
                </AeroIconButton>
              </div>
            </div>

            <div className="relative rounded-[var(--aero-radius-lg)] overflow-hidden border border-[#1E3352] bg-[#06101E] h-80">
              <div
                className="w-full h-full transition-transform duration-200 ease-out origin-center relative"
                style={{ transform: `scale(${zoomLevel})` }}
              >
                <img
                  src={activeScenario.image}
                  alt={activeScenario.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {activeScenario.focusAreas.map((fa, idx) => {
                  const isActive = activeHotspotIdx === idx;
                  const isVisited = visitedHotspots.includes(idx);
                  return (
                    <button
                      key={fa.label}
                      type="button"
                      onClick={() => handleSelectHotspot(idx)}
                      style={{ left: `${fa.xPct}%`, top: `${fa.yPct}%` }}
                      title={`Zone ${idx + 1}: ${fa.label}`}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 flex items-center justify-center text-[11px] font-mono tabular-nums font-bold cursor-pointer aero-transition hover:scale-110 ${
                        isActive
                          ? 'bg-amber-500 border-white text-slate-950 scale-110 shadow-lg'
                          : isVisited
                            ? 'bg-[#0369A1] border-white text-white'
                            : 'bg-rose-600 border-white text-white animate-pulse motion-reduce:animate-none'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {activeHotspotIdx !== null && activeScenario.focusAreas[activeHotspotIdx] && (
              <motion.div
                key={`${activeScenario.id}-hs-${activeHotspotIdx}`}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: AERO_MOTION.easings.settle }}
              >
                <AeroPanel variant="subtle" padding="compact" className="space-y-1.5">
                  <div className="font-semibold text-xs text-[var(--aero-text-primary)] flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-[var(--aero-secondary)] shrink-0" />
                      Zone {activeHotspotIdx + 1}: {activeScenario.focusAreas[activeHotspotIdx].label}
                    </span>
                    <AeroStatusBadge tone="nominal" label="Inspected" />
                  </div>
                  <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                    {activeScenario.focusAreas[activeHotspotIdx].note}
                  </p>
                </AeroPanel>
              </motion.div>
            )}

            <div className="flex items-center justify-between gap-2 text-xs text-[var(--aero-text-muted)]">
              <span>{activeScenario.summary}</span>
              <span className="font-mono tabular-nums shrink-0 text-[var(--aero-accent-text)]">
                {visitedHotspots.length}/{activeScenario.focusAreas.length} zones
              </span>
            </div>
          </AeroPanel>

          {/* Right: Inspection Checklist & Findings Form */}
          <AeroPanel as="section" className="lg:col-span-6">
            <form onSubmit={handleSubmitInspection} className="space-y-5">
              <AeroSectionHeader
                title="Simulated Inspection Checklist"
                actions={
                  <AeroButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setReadinessCompleted(false)}
                  >
                    Review Safety Briefing
                  </AeroButton>
                }
              />

              <div className="space-y-3">
                {activeScenario.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] space-y-2.5"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                        {item.label}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-muted)] mt-0.5">
                        {item.guidance}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {STATUS_OPTIONS.map((st) => {
                        const selected = checklistState[item.id] === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              setChecklistState((prev) => ({ ...prev, [item.id]: st }))
                            }
                            className={`px-2.5 py-1.5 text-[11px] font-medium rounded-[var(--aero-radius-md)] border aero-transition aero-focus-ring cursor-pointer ${
                              selected
                                ? 'bg-[#0B192C] dark:bg-[#0EA5E9] text-white dark:text-[#06101E] font-semibold border-[#0369A1] dark:border-[#38BDF8]'
                                : 'bg-[var(--aero-surface)] text-[var(--aero-text-secondary)] border-[var(--aero-border)] hover:border-[var(--aero-border-strong)]'
                            }`}
                          >
                            {st}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Defect Selection */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                  Identify Potential Defects Observed
                </div>
                <div className="space-y-2">
                  {[
                    ...activeScenario.expectedDefects,
                    'No defect detected — full assembly serviceable',
                  ].map((defect) => (
                    <label
                      key={defect}
                      className="flex items-center gap-2.5 text-xs text-[var(--aero-text-secondary)] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedDefects.includes(defect)}
                        onChange={() => toggleDefect(defect)}
                        className="accent-[var(--aero-secondary)] w-4 h-4 rounded"
                      />
                      <span>{defect}</span>
                    </label>
                  ))}
                </div>
              </div>

              <AeroTextarea
                label="Inspection Observations"
                rows={3}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Document simulated findings, locations, and recommended next study/AMM reference step..."
              />

              <AeroButton type="submit" variant="accent" fullWidth size="lg">
                Generate Simulated Inspection Report &amp; Debrief
              </AeroButton>
            </form>
          </AeroPanel>
        </motion.div>
      )}

      {/* STAGE 3: TECHNICAL DEBRIEF & LEARNING ANALYSIS */}
      <AeroReveal show={!!generatedReport}>
        {generatedReport && (
          <AeroPanel
            variant="elevated"
            className="space-y-5 border-[var(--aero-success-border)]"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-13 h-13 rounded-[var(--aero-radius-lg)] bg-[var(--aero-success-solid)] text-[var(--aero-success-contrast)] flex items-center justify-center font-mono tabular-nums font-bold text-lg shrink-0">
                  <AeroAnimatedNumber
                    value={generatedReport.marksAwarded}
                    format={(n) => `${Math.round(n)}%`}
                  />
                </div>
              <div>
                <h3 className="aero-section-title text-[var(--aero-text-primary)]">
                  Inspection Debrief &amp; Learning Analysis
                </h3>
                <AeroMetadataLine
                  items={[
                    `Trainee: ${generatedReport.studentName}`,
                    generatedReport.engineModel,
                    generatedReport.overallAssessment,
                  ]}
                  className="mt-0.5"
                />
              </div>
            </div>
            <AeroButton
              variant="secondary"
              size="sm"
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={() => {
                setGeneratedReport(null);
                setReadinessCompleted(false);
              }}
            >
              Start New Inspection Scenario
            </AeroButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <AeroPanel variant="subtle" padding="compact" className="space-y-2">
              <div className="font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--aero-success)]" />
                Performance Summary
              </div>
              <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                Checklist completed with {generatedReport.defectsIdentified} defect classifications
                recorded against {generatedReport.totalItems} inspection items.
              </p>
              <div className="text-[11px] font-mono tabular-nums text-[var(--aero-accent-text)] font-medium">
                Training Simulation Score: {generatedReport.marksAwarded} / 100
              </div>
              {lastXpAwardNote && (
                <div className="text-[11px] font-mono tabular-nums text-[var(--aero-success-text)] font-semibold">
                  {lastXpAwardNote}
                </div>
              )}
            </AeroPanel>

            <AeroPanel variant="subtle" padding="compact" className="space-y-2">
              <div className="font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[var(--aero-secondary)]" />
                Engineering Explanations
              </div>
              <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                Observed surface scoring or thermal oxidation indicates local material distress.
                Trainees must distinguish between superficial coating wear and structural cracking.
              </p>
              <AeroMetadataLine
                items={['General Engineering Theory', 'Educational Simulation']}
              />
            </AeroPanel>

            <AeroPanel variant="subtle" padding="compact" className="space-y-2">
              <div className="font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[var(--aero-highlight)]" />
                Study Recommendations
              </div>
              <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                Review Chapter Notes on Gas Turbine Hot Section Materials and NDT Inspection
                Standards. Practice identifying blade root platform stress concentrations.
              </p>
              <div className="text-[11px] text-[var(--aero-text-muted)]">
                Status: Pending Source Verification against specific OEM task cards.
              </div>
            </AeroPanel>
          </div>
        </AeroPanel>
        )}
      </AeroReveal>

      {/* Logged Reports History */}
      {reports.length > 0 && (
        <AeroPanel className="space-y-4">
          <AeroSectionHeader
            title={`Simulated Inspection Logbook (${reports.length})`}
            actions={
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--aero-accent-text)] font-medium">
                <FileText className="w-4 h-4" />
                Recorded Sessions
              </span>
            }
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {reports.map((rep) => (
              <AeroPanel key={rep.id} variant="subtle" padding="compact" className="text-xs space-y-1.5">
                <div className="flex items-center justify-between font-semibold text-[var(--aero-text-primary)]">
                  <span>{rep.engineModel}</span>
                  <span className="font-mono tabular-nums text-[var(--aero-accent-text)]">
                    {rep.marksAwarded}%
                  </span>
                </div>
                <AeroMetadataLine items={[rep.category, rep.overallAssessment]} />
                <p className="text-[var(--aero-text-secondary)] pt-1 leading-relaxed">
                  {rep.observations}
                </p>
              </AeroPanel>
            ))}
          </div>
        </AeroPanel>
      )}
    </div>
  );
};

