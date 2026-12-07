import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Box,
  CheckCircle2,
  ClipboardCheck,
  Cog,
  Cpu,
  Flame,
  Gauge,
  HelpCircle,
  Info,
  Plane,
  RotateCcw,
  Wind,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  COMPONENT_MATCH_ITEMS,
  computeEngineTypeSorterSummary,
  ENGINE_ARCHITECTURE_CATEGORIES,
  ENGINE_SORTING_CARDS,
  EngineArchitectureId,
  EngineTypeSorterSummaryReport,
  getVerifiedAircraftNamesForArchitecture,
  getVerifiedApusForArchitecture,
  getVerifiedEnginesForArchitecture,
  PROPULSION_COMPARISON_MATRIX,
  THRUST_SHAFT_QUESTIONS,
  TYPE_SORTER_ASSESSMENT,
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

export type EngineTypeSorterMode =
  | 'explore'
  | 'sorter'
  | 'matcher'
  | 'comparison'
  | 'assessment';

export interface EngineTypeSorterGameViewProps {
  existingRecord?: PowerplantGameRecord;
  onCompleteGame: (payload: PowerplantGameCompletionPayload) => void;
  onBackToHub: () => void;
  onOpenChapter: (chapterId: string) => void;
  onOpenEngineLab?: (engineId?: string) => void;
}

const MODE_TABS: { id: EngineTypeSorterMode; label: string }[] = [
  { id: 'explore', label: '1. Architectures & APU' },
  { id: 'sorter', label: '2. Sort Engines' },
  { id: 'matcher', label: '3. Match Components' },
  { id: 'comparison', label: '4. Thrust vs Shaft' },
  { id: 'assessment', label: '5. Assessment' },
];

export const EngineTypeSorterGameView: React.FC<EngineTypeSorterGameViewProps> = ({
  existingRecord,
  onCompleteGame,
  onBackToHub,
  onOpenChapter,
  onOpenEngineLab,
}) => {
  const [mode, setMode] = useState<EngineTypeSorterMode>('explore');
  const [activeArchId, setActiveArchId] = useState<EngineArchitectureId>('turbofan');

  // Mode 2: Sorting descriptions into 5 categories
  const [activeSortCardId, setActiveSortCardId] = useState<string>(ENGINE_SORTING_CARDS[0].id);
  const [sortingAssignments, setSortingAssignments] = useState<
    Record<string, EngineArchitectureId | undefined>
  >({});
  const [sortingChecked, setSortingChecked] = useState<boolean>(false);

  // Mode 3: Component matching
  const [componentMatchAssignments, setComponentMatchAssignments] = useState<
    Record<string, EngineArchitectureId | undefined>
  >({});
  const [matchingChecked, setMatchingChecked] = useState<boolean>(false);

  // Mode 4: Thrust vs Shaft Comparison Questions
  const [comparisonAnswers, setComparisonAnswers] = useState<Record<string, string>>({});
  const [comparisonChecked, setComparisonChecked] = useState<boolean>(false);

  // Mode 5: Knowledge Assessment & Summary
  const [assessmentAnswers, setAssessmentAnswers] = useState<Record<string, string>>({});
  const [assessmentChecked, setAssessmentChecked] = useState<boolean>(false);
  const [summaryReport, setSummaryReport] = useState<EngineTypeSorterSummaryReport | null>(null);

  const activeArch = useMemo(
    () =>
      ENGINE_ARCHITECTURE_CATEGORIES.find((a) => a.id === activeArchId) ??
      ENGINE_ARCHITECTURE_CATEGORIES[0],
    [activeArchId]
  );

  const linkedEngines = useMemo(
    () => getVerifiedEnginesForArchitecture(activeArchId),
    [activeArchId]
  );
  const linkedApus = useMemo(
    () => getVerifiedApusForArchitecture(activeArchId),
    [activeArchId]
  );
  const linkedAircraftNames = useMemo(
    () => getVerifiedAircraftNamesForArchitecture(activeArchId),
    [activeArchId]
  );

  const handleSelectMode = (next: string) => {
    aeroAudio.playUiSound('tab');
    setMode(next as EngineTypeSorterMode);
  };

  const assignCardToCategory = (cardId: string, catId: EngineArchitectureId) => {
    aeroAudio.playUiSound('card');
    setSortingAssignments((prev) => ({ ...prev, [cardId]: catId }));
    setSortingChecked(false);
    // Advance selection automatically to next unsorted card for smooth keyboard/tap flow
    const nextUnsorted = ENGINE_SORTING_CARDS.find(
      (c) => c.id !== cardId && !sortingAssignments[c.id]
    );
    if (nextUnsorted) setActiveSortCardId(nextUnsorted.id);
  };

  const handleCheckSorting = () => {
    setSortingChecked(true);
    const correctCount = ENGINE_SORTING_CARDS.filter(
      (c) => sortingAssignments[c.id] === c.correctCategory
    ).length;
    aeroAudio.playUiSound(
      correctCount === ENGINE_SORTING_CARDS.length ? 'success' : 'click'
    );
  };

  const handleCheckMatching = () => {
    setMatchingChecked(true);
    const correctCount = COMPONENT_MATCH_ITEMS.filter(
      (m) => componentMatchAssignments[m.id] === m.correctCategory
    ).length;
    aeroAudio.playUiSound(
      correctCount === COMPONENT_MATCH_ITEMS.length ? 'success' : 'click'
    );
  };

  const handleCheckComparison = () => {
    setComparisonChecked(true);
    const correctCount = THRUST_SHAFT_QUESTIONS.filter(
      (q) => comparisonAnswers[q.id] === q.correctAnswer
    ).length;
    aeroAudio.playUiSound(
      correctCount === THRUST_SHAFT_QUESTIONS.length ? 'success' : 'click'
    );
  };

  const handleFinalizeAssessment = () => {
    setSortingChecked(true);
    setMatchingChecked(true);
    setComparisonChecked(true);
    setAssessmentChecked(true);

    const summary = computeEngineTypeSorterSummary({
      sortingAssignments,
      componentMatchAssignments,
      comparisonAnswers,
      assessmentAnswers,
    });
    setSummaryReport(summary);
    aeroAudio.playUiSound(summary.passed ? 'quizComplete' : 'click');

    onCompleteGame({
      gameId: 'engine-type-sorter',
      level: 5,
      score: summary.overallScore,
      passed: summary.passed,
      summaryNote: `Engine Type Sorter: ${summary.overallScore}% (Sort ${summary.sortingAccuracy}%, Match ${summary.matchingAccuracy}%, Compare ${summary.comparisonAccuracy}%)`,
    });
  };

  const handleRetryAll = () => {
    aeroAudio.playUiSound('nav');
    setSortingAssignments({});
    setSortingChecked(false);
    setActiveSortCardId(ENGINE_SORTING_CARDS[0].id);
    setComponentMatchAssignments({});
    setMatchingChecked(false);
    setComparisonAnswers({});
    setComparisonChecked(false);
    setAssessmentAnswers({});
    setAssessmentChecked(false);
    setSummaryReport(null);
    setMode('explore');
  };

  const rewardXp = POWERPLANT_GAME_XP_REWARDS['engine-type-sorter'];
  const sortedCount = ENGINE_SORTING_CARDS.filter((c) => Boolean(sortingAssignments[c.id])).length;
  const matchedCount = COMPONENT_MATCH_ITEMS.filter(
    (m) => Boolean(componentMatchAssignments[m.id])
  ).length;
  const compAnsweredCount = THRUST_SHAFT_QUESTIONS.filter((q) =>
    Boolean(comparisonAnswers[q.id])
  ).length;
  const examAnsweredCount = TYPE_SORTER_ASSESSMENT.filter((q) =>
    Boolean(assessmentAnswers[q.id])
  ).length;

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="activities"
        eyebrow="LEVEL 05 MINI-GAME · ATA 49 APU & ATA 72 TURBINE ARCHITECTURES"
        title="Engine Type Sorter"
        description="Compare Turbojet, Turbofan, Turboprop, Turboshaft, and Auxiliary Power Unit (APU) architectures using verified Engine Lab engines, Hangar airframes, and APU engineering data profiles."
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
                onOpenChapter('ch-11');
              }}
            >
              Read Chapter 11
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
            '5 Propulsion & APU Categories',
            '7 Verified 3D Engine References',
            '2 APU Data Profiles (No 3D APU Mesh)',
          ]}
        />
      </div>

      {/* MODE 1: ARCHITECTURE & VERIFIED DATA EXPLORER */}
      {mode === 'explore' && (
        <div className="space-y-4">
          {/* 5 Category Selector Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {ENGINE_ARCHITECTURE_CATEGORIES.map((arch) => {
              const isSelected = arch.id === activeArchId;
              return (
                <button
                  key={arch.id}
                  type="button"
                  onClick={() => {
                    aeroAudio.playUiSound('tab');
                    setActiveArchId(arch.id);
                  }}
                  className={`p-3.5 rounded-[var(--aero-radius-lg)] border text-left space-y-1.5 aero-transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#0C192C] border-cyan-400 text-white shadow-sm'
                      : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-primary)] hover:border-[var(--aero-secondary)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-display font-bold">{arch.name}</span>
                    {arch.id === 'apu' ? (
                      <Zap className="w-4 h-4 text-violet-400 shrink-0" />
                    ) : arch.id === 'turboprop' || arch.id === 'turboshaft' ? (
                      <Cog className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Wind className="w-4 h-4 text-cyan-400 shrink-0" />
                    )}
                  </div>
                  <div
                    className={`text-[11px] leading-snug ${
                      isSelected ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'
                    }`}
                  >
                    {arch.tagline}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Architecture Blueprint */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <AeroPanel padding="default" className="xl:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-display font-bold text-[var(--aero-text-primary)]">
                    {activeArch.name}
                  </h2>
                  <p className="text-xs text-[var(--aero-text-muted)]">{activeArch.tagline}</p>
                </div>
                <AeroStatusBadge
                  tone={activeArch.id === 'apu' ? 'neutral' : 'info'}
                  label={
                    activeArch.id === 'apu'
                      ? 'Educational Data Profile Only'
                      : '3D Engine Lab Linked'
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                    Energy Output Profile
                  </div>
                  <div className="font-semibold text-[var(--aero-text-primary)]">
                    {activeArch.energyOutputSplit}
                  </div>
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                    Operational Flight Envelope
                  </div>
                  <div className="font-semibold text-[var(--aero-text-primary)]">
                    {activeArch.speedEnvelope}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                  Operating Principle
                </div>
                <p className="text-xs sm:text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                  {activeArch.operatingPrinciple}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                  Key Architectural Distinctions
                </div>
                <ul className="space-y-1.5">
                  {activeArch.keyDistinctions.map((point) => (
                    <li
                      key={point}
                      className="text-xs text-[var(--aero-text-secondary)] flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--aero-secondary)] shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] text-xs text-[var(--aero-info-text)] flex items-start gap-2">
                <Info className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{activeArch.modelNote}</span>
              </div>
            </AeroPanel>

            {/* Right: Verified Engine Models / APU Data Profiles / Hangar Fleet */}
            <AeroPanel padding="default" className="xl:col-span-5 space-y-4">
              <AeroSectionHeader
                title={
                  activeArch.id === 'apu'
                    ? 'Verified APU Technical Data Profiles'
                    : `Verified ${activeArch.name} Engines & Airframes`
                }
                description={
                  activeArch.id === 'apu'
                    ? 'Strict data profiles from APU_SPECIFICATIONS — zero fabricated 3D APU assets'
                    : 'Reused directly from AeroLearn 3D Engine Lab & Aircraft Hangar'
                }
              />

              {linkedEngines.length > 0 && (
                <div className="space-y-2.5">
                  {linkedEngines.map((eng) => (
                    <div
                      key={eng.id}
                      className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display font-bold text-[var(--aero-text-primary)]">
                            {eng.name}
                          </div>
                          <div className="text-[11px] text-[var(--aero-text-muted)]">
                            {eng.manufacturer} · {eng.application}
                          </div>
                        </div>
                        {onOpenEngineLab && (
                          <AeroButton
                            variant="secondary"
                            size="sm"
                            leftIcon={<Box className="w-3 h-3" />}
                            onClick={() => {
                              aeroAudio.playUiSound('nav');
                              onOpenEngineLab(eng.id);
                            }}
                          >
                            3D Lab
                          </AeroButton>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-3 text-[11px] font-mono text-[var(--aero-accent-text)]">
                        <span>Ratio: {eng.bypassRatio}</span>
                        <span>Rating: {eng.thrustOrPower}</span>
                      </div>
                      <p className="text-[11px] text-[var(--aero-text-secondary)]">
                        {eng.description}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {linkedApus.length > 0 && (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-[var(--aero-radius-sm)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-[11px] font-semibold text-[var(--aero-warning-text)]">
                    Educational Data Profile Only · No 3D APU Model in App
                  </div>
                  {linkedApus.map((apu) => (
                    <div
                      key={apu.id}
                      className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-display font-bold text-[var(--aero-text-primary)]">
                          {apu.name}
                        </div>
                        <span className="text-[10px] font-mono text-[var(--aero-text-muted)]">
                          {apu.modelAvailability}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-muted)]">
                        {apu.manufacturer} · {apu.aircraftApplications.join(', ')}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-secondary)]">
                        <strong className="text-[var(--aero-text-primary)]">Bleed Air:</strong>{' '}
                        {apu.pneumaticOutput}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-secondary)]">
                        <strong className="text-[var(--aero-text-primary)]">Electrical:</strong>{' '}
                        {apu.electricalOutput}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {linkedAircraftNames.length > 0 && (
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1 text-xs">
                  <div className="text-[11px] font-semibold text-[var(--aero-text-muted)] flex items-center gap-1.5">
                    <Plane className="w-3.5 h-3.5 text-[var(--aero-secondary)]" />
                    Representative Hangar Fleet References
                  </div>
                  <div className="text-xs font-medium text-[var(--aero-text-primary)]">
                    {linkedAircraftNames.join(' · ')}
                  </div>
                </div>
              )}
            </AeroPanel>
          </div>
        </div>
      )}

      {/* MODE 2: ENGINE DESCRIPTION SORTER */}
      {mode === 'sorter' && (
        <div className="space-y-4">
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Sort Engine Descriptions into the 5 Architectures"
                description="Select a card below or drag it into its matching Turbojet, Turbofan, Turboprop, Turboshaft, or APU bin"
              />
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                  {sortedCount}/{ENGINE_SORTING_CARDS.length} Sorted
                </span>
                <AeroButton variant="accent" size="sm" onClick={handleCheckSorting}>
                  Check Sorting
                </AeroButton>
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={() => {
                    aeroAudio.playUiSound('click');
                    setSortingAssignments({});
                    setSortingChecked(false);
                    setActiveSortCardId(ENGINE_SORTING_CARDS[0].id);
                  }}
                >
                  Clear
                </AeroButton>
              </div>
            </div>

            {/* 5 Target Category Drop/Click Bins */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {ENGINE_ARCHITECTURE_CATEGORIES.map((arch) => {
                const cardsInBin = ENGINE_SORTING_CARDS.filter(
                  (c) => sortingAssignments[c.id] === arch.id
                );
                return (
                  <div
                    key={arch.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dragged = e.dataTransfer.getData('text/plain') || activeSortCardId;
                      if (dragged) assignCardToCategory(dragged, arch.id);
                    }}
                    className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2 flex flex-col justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-display font-bold text-[var(--aero-text-primary)]">
                          {arch.name}
                        </span>
                        <span className="text-[11px] font-mono text-[var(--aero-text-muted)]">
                          {cardsInBin.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => assignCardToCategory(activeSortCardId, arch.id)}
                        className="w-full py-1.5 px-2 rounded-[var(--aero-radius-sm)] bg-[var(--aero-accent-soft)] border border-[var(--aero-secondary)] text-[11px] font-semibold text-[var(--aero-accent-text)] hover:opacity-90 cursor-pointer"
                      >
                        Place Selected Card Here
                      </button>
                    </div>

                    <div className="space-y-1 pt-1">
                      {cardsInBin.map((c) => {
                        const isRight = c.correctCategory === arch.id;
                        return (
                          <div
                            key={c.id}
                            className={`px-2 py-1.5 rounded-[var(--aero-radius-sm)] text-[11px] border flex items-center justify-between gap-1 ${
                              sortingChecked
                                ? isRight
                                  ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)] text-[var(--aero-success-text)]'
                                  : 'bg-[var(--aero-warning-soft)] border-[var(--aero-warning-border)] text-[var(--aero-warning-text)]'
                                : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-secondary)]'
                            }`}
                          >
                            <span className="truncate font-medium">{c.title}</span>
                            {sortingChecked &&
                              (isRight ? (
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                              ) : (
                                <XCircle className="w-3 h-3 shrink-0" />
                              ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Cards Tray */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {ENGINE_SORTING_CARDS.map((card) => {
                const assigned = sortingAssignments[card.id];
                const isSelected = activeSortCardId === card.id;
                const isCorrect = assigned === card.correctCategory;
                const assignedName = ENGINE_ARCHITECTURE_CATEGORIES.find(
                  (a) => a.id === assigned
                )?.name;
                return (
                  <div
                    key={card.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', card.id);
                      setActiveSortCardId(card.id);
                    }}
                    onClick={() => {
                      aeroAudio.playUiSound('click');
                      setActiveSortCardId(card.id);
                    }}
                    className={`p-3 rounded-[var(--aero-radius-md)] border space-y-2 aero-transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#0E1B2F] border-cyan-400 text-white'
                        : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-primary)] hover:border-[var(--aero-secondary)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-display font-bold">{card.title}</div>
                        <div
                          className={`text-[11px] ${
                            isSelected ? 'text-cyan-300' : 'text-[var(--aero-accent-text)]'
                          }`}
                        >
                          {card.verifiedReference}
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-mono shrink-0 ${
                          isSelected ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'
                        }`}
                      >
                        {assignedName ? `Bin: ${assignedName}` : 'Unsorted'}
                      </span>
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        isSelected ? 'text-slate-200' : 'text-[var(--aero-text-secondary)]'
                      }`}
                    >
                      {card.clue}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {ENGINE_ARCHITECTURE_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            assignCardToCategory(card.id, cat.id);
                          }}
                          className={`px-2 py-1 rounded text-[11px] border cursor-pointer ${
                            assigned === cat.id
                              ? 'bg-cyan-500 text-slate-950 border-cyan-300 font-bold'
                              : isSelected
                                ? 'bg-slate-800 border-slate-600 text-slate-200 hover:border-cyan-400'
                                : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                          }`}
                        >
                          {cat.id === 'apu' ? 'APU' : cat.name}
                        </button>
                      ))}
                    </div>
                    {sortingChecked && (
                      <div
                        className={`text-[11px] pt-1 ${
                          isCorrect ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {isCorrect
                          ? `Verified: ${card.explanation}`
                          : `Expected ${ENGINE_ARCHITECTURE_CATEGORIES.find((a) => a.id === card.correctCategory)?.name}: ${card.explanation}`}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODE 3: COMPONENT-TO-ARCHITECTURE MATCHER */}
      {mode === 'matcher' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <AeroSectionHeader
              title="Match Signature Hardware to Engine Architecture"
              description="Connect distinctive fans, gearboxes, particle separators, nozzles, and load compressors to their host powerplant"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                {matchedCount}/{COMPONENT_MATCH_ITEMS.length} Matched
              </span>
              <AeroButton variant="accent" size="sm" onClick={handleCheckMatching}>
                Check Matches
              </AeroButton>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {COMPONENT_MATCH_ITEMS.map((item) => {
              const picked = componentMatchAssignments[item.id];
              const isCorrect = picked === item.correctCategory;
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5"
                >
                  <div className="text-xs sm:text-sm font-display font-bold text-[var(--aero-text-primary)]">
                    {item.componentName}
                  </div>
                  <p className="text-xs text-[var(--aero-text-secondary)]">{item.functionClue}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {ENGINE_ARCHITECTURE_CATEGORIES.map((arch) => {
                      const active = picked === arch.id;
                      return (
                        <button
                          key={arch.id}
                          type="button"
                          onClick={() => {
                            aeroAudio.playUiSound('quizSelect');
                            setComponentMatchAssignments((prev) => ({
                              ...prev,
                              [item.id]: arch.id,
                            }));
                          }}
                          className={`px-2.5 py-1.5 rounded-[var(--aero-radius-sm)] text-xs border aero-transition cursor-pointer ${
                            active
                              ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] font-semibold'
                              : 'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]'
                          }`}
                        >
                          {arch.id === 'apu' ? 'APU' : arch.name}
                        </button>
                      );
                    })}
                  </div>

                  {matchingChecked && (
                    <div
                      className={`text-[11px] flex items-start gap-1.5 ${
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
                        {isCorrect
                          ? item.explanation
                          : `Expected ${ENGINE_ARCHITECTURE_CATEGORIES.find((a) => a.id === item.correctCategory)?.name}: ${item.explanation}`}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </AeroPanel>
      )}

      {/* MODE 4: THRUST VS SHAFT COMPARISON LAB */}
      {mode === 'comparison' && (
        <div className="space-y-4">
          <AeroPanel padding="default" className="space-y-4">
            <AeroSectionHeader
              title="Thrust Production vs Shaft Power & APU Autonomy"
              description="Compare mass-flow momentum, reduction gearboxes, free power turbines, and onboard bleed/electrical output"
            />

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-[var(--aero-border)] text-[var(--aero-text-muted)]">
                    <th className="py-2 pr-3 font-semibold">Architecture</th>
                    <th className="py-2 pr-3 font-semibold">Primary Energy Output</th>
                    <th className="py-2 pr-3 font-semibold">Propulsive / Utility Mechanism</th>
                    <th className="py-2 pr-3 font-semibold">Flight Envelope</th>
                    <th className="py-2 font-semibold">Signature Hardware</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aero-border)] text-[var(--aero-text-secondary)]">
                  {PROPULSION_COMPARISON_MATRIX.map((row) => (
                    <tr key={row.architectureId}>
                      <td className="py-2.5 pr-3 font-display font-bold text-[var(--aero-text-primary)]">
                        {row.architectureName}
                      </td>
                      <td className="py-2.5 pr-3">{row.primaryOutput}</td>
                      <td className="py-2.5 pr-3">{row.propulsiveMechanism}</td>
                      <td className="py-2.5 pr-3 font-mono text-[11px]">
                        {row.typicalCruiseRange}
                      </td>
                      <td className="py-2.5">{row.uniqueHardware}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AeroPanel>

          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Operating Principle Verification"
                description="Explain bypass air, propeller gearboxes, free turbines, and APU utilities"
              />
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                  {compAnsweredCount}/{THRUST_SHAFT_QUESTIONS.length} Answered
                </span>
                <AeroButton variant="accent" size="sm" onClick={handleCheckComparison}>
                  Check Concepts
                </AeroButton>
              </div>
            </div>

            <div className="space-y-3">
              {THRUST_SHAFT_QUESTIONS.map((q, idx) => {
                const picked = comparisonAnswers[q.id];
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
                              setComparisonAnswers((prev) => ({ ...prev, [q.id]: opt }));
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
                    {comparisonChecked && (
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
          </AeroPanel>
        </div>
      )}

      {/* MODE 5: KNOWLEDGE ASSESSMENT & SUMMARY */}
      {mode === 'assessment' && (
        <div className="space-y-4">
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <AeroSectionHeader
                title="Level 05 Architecture & APU Assessment"
                description="Grades Sorting, Component Matching, Thrust vs Shaft Comparison, and Final Scenarios together"
              />
              <span className="text-xs font-mono text-[var(--aero-text-muted)]">
                {examAnsweredCount}/{TYPE_SORTER_ASSESSMENT.length} Questions Answered
              </span>
            </div>

            <div className="space-y-3">
              {TYPE_SORTER_ASSESSMENT.map((q, idx) => {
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
                Score ≥ 70% passes Level 05 and grants +{rewardXp} XP on your first passing completion.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={handleRetryAll}
                >
                  Retry Sorter
                </AeroButton>
                <AeroButton
                  variant="accent"
                  size="sm"
                  leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
                  onClick={handleFinalizeAssessment}
                >
                  Submit & Grade Engine Type Sorter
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
                      Engine Type Sorter Score: {summaryReport.overallScore}% —{' '}
                      {summaryReport.passed ? 'Passed' : 'Revision Recommended'}
                    </h3>
                    <p className="text-xs text-[var(--aero-text-muted)]">
                      {summaryReport.passed
                        ? 'Turbojet, Turbofan, Turboprop, Turboshaft, and APU principles verified.'
                        : 'Review missed architectures below and retry to achieve 70%+.'}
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
                  <div className="text-[var(--aero-text-muted)]">Description Sorting</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.sortingAccuracy}%
                  </div>
                  <AeroProgressBar value={summaryReport.sortingAccuracy} max={100} tone="cyan" />
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Component Matching</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.matchingAccuracy}%
                  </div>
                  <AeroProgressBar value={summaryReport.matchingAccuracy} max={100} tone="cyan" />
                </div>
                <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Thrust vs Shaft</div>
                  <div className="font-mono font-bold text-[var(--aero-text-primary)] tabular-nums">
                    {summaryReport.comparisonAccuracy}%
                  </div>
                  <AeroProgressBar
                    value={summaryReport.comparisonAccuracy}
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
