import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Box,
  Calculator,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flame,
  Info,
  Layers,
  Lock,
  Plane,
  Play,
  SearchCheck,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  APU_SPECIFICATIONS,
  CHAPTERS,
  ENGINE_MODELS,
  INSPECTION_SCENARIOS,
  QUIZ_SETS,
} from '../data/curriculum';
import {
  evaluatePowerplantProgression,
  POWERPLANT_LEVELS,
} from '../data/powerplantCurriculum';
import { getAircraftById } from '../data/aircraftCatalogue';
import { aeroAudio } from '../lib/audio';
import {
  Chapter,
  InspectionReport,
  PowerplantGameId,
  PowerplantLevelNumber,
  ProblemAttempt,
  QuizAttempt,
  UserProfile,
  ViewId,
} from '../types/aerolearn';
import { PowerplantGameRecord } from '../types/gamification';
import { POWERPLANT_GAME_XP_REWARDS } from '../lib/gamification';
import {
  AeroAnimatedNumber,
  AeroButton,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroProgressBar,
  AeroSectionHeader,
  AeroStaggerGroup,
  AeroStaggerItem,
  AeroStatusBadge,
  AeroTabs,
} from './ui';

export interface PowerplantHubViewProps {
  profile: UserProfile;
  chapters: Chapter[];
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  inspectionReports: InspectionReport[];
  powerplantGameRecords?: Partial<Record<PowerplantGameId, PowerplantGameRecord>>;
  onNavigate: (view: ViewId) => void;
  onOpenChapter: (chapterId: string) => void;
  onOpenEngineLab: (engineId?: string) => void;
  onOpenRepairBay: () => void;
  onOpenInspection: (scenarioId?: string) => void;
  onOpenProblems: (category?: string) => void;
  onOpenQuizzes: () => void;
  onOpenHangar: () => void;
}

type LevelBandFilter = 'all' | 'core' | 'systems' | 'safety';

const BAND_FILTERS: { id: LevelBandFilter; label: string; levels?: PowerplantLevelNumber[] }[] = [
  { id: 'all', label: 'All 7 Levels' },
  { id: 'core', label: 'Core & Sections (L1–L2)', levels: [1, 2] },
  { id: 'systems', label: 'Systems & APU (L3–L5)', levels: [3, 4, 5] },
  { id: 'safety', label: 'Fire & ECM (L6–L7)', levels: [6, 7] },
];

const LEVEL_GAME_ROUTES: Partial<
  Record<PowerplantLevelNumber, { gameId: PowerplantGameId; viewId: ViewId }>
> = {
  1: { gameId: 'cycle-builder', viewId: 'cycle-builder' },
  2: { gameId: 'build-the-engine', viewId: 'build-the-engine' },
  3: { gameId: 'oil-journey', viewId: 'oil-journey' },
  4: { gameId: 'start-up-simulator', viewId: 'start-up-simulator' },
  5: { gameId: 'engine-type-sorter', viewId: 'engine-type-sorter' },
  6: { gameId: 'fire-emergency-mission', viewId: 'fire-emergency-mission' },
  7: { gameId: 'fault-detective', viewId: 'fault-detective' },
};

export const PowerplantHubView: React.FC<PowerplantHubViewProps> = ({
  profile,
  chapters,
  quizAttempts,
  problemAttempts,
  inspectionReports,
  powerplantGameRecords,
  onNavigate,
  onOpenChapter,
  onOpenEngineLab,
  onOpenRepairBay,
  onOpenInspection,
  onOpenProblems,
  onOpenQuizzes,
  onOpenHangar,
}) => {
  const [bandFilter, setBandFilter] = useState<LevelBandFilter>('all');
  const [expandedApuIds, setExpandedApuIds] = useState<Record<string, boolean>>({});

  const progression = useMemo(
    () =>
      evaluatePowerplantProgression({
        completedChapters: profile.completedChapters,
        quizAttempts,
        problemAttempts,
        inspectionReports,
        powerplantGameRecords,
      }),
    [
      profile.completedChapters,
      quizAttempts,
      problemAttempts,
      inspectionReports,
      powerplantGameRecords,
    ]
  );

  const visibleLevels = useMemo(() => {
    const band = BAND_FILTERS.find((b) => b.id === bandFilter);
    if (!band?.levels) return POWERPLANT_LEVELS;
    return POWERPLANT_LEVELS.filter((lvl) => band.levels!.includes(lvl.level));
  }, [bandFilter]);

  const progressByLevel = useMemo(() => {
    return new Map(progression.levels.map((rec) => [rec.level, rec]));
  }, [progression]);

  const chapterMap = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);
  const engineMap = useMemo(() => new Map(ENGINE_MODELS.map((e) => [e.id, e])), []);
  const inspectionMap = useMemo(
    () => new Map(INSPECTION_SCENARIOS.map((s) => [s.id, s])),
    []
  );
  const quizMap = useMemo(() => new Map(QUIZ_SETS.map((q) => [q.id, q])), []);

  const totalCurriculumChapters = CHAPTERS.length;
  const completedSet = useMemo(
    () => new Set(profile.completedChapters),
    [profile.completedChapters]
  );

  const toggleApuCard = (apuId: string) => {
    aeroAudio.playUiSound('click');
    setExpandedApuIds((prev) => ({ ...prev, [apuId]: !prev[apuId] }));
  };

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="activities"
        eyebrow="7-LEVEL AIRCRAFT POWERPLANT CURRICULUM SPINE"
        title="Powerplant Missions Hub"
        description="Structured progression from Brayton cycle thermodynamics through engine sections, oil/fuel systems, starting indication, APU architectures, fire protection, and condition monitoring."
        stats={[
          {
            label: 'Focus Next',
            value: `Level ${String(progression.currentSuggestedLevel).padStart(2, '0')}`,
          },
          {
            label: 'Readiness',
            value: (
              <AeroAnimatedNumber
                value={progression.overallCompletionPercent}
                format={(n) => `${Math.round(n)}%`}
              />
            ),
          },
          {
            label: 'Theory Done',
            value: `${progression.levelsWithTheoryCompleted}/7`,
          },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AeroButton
              variant="secondary"
              size="sm"
              leftIcon={<Activity className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onNavigate('weakness-analysis');
              }}
            >
              Weakness Analysis
            </AeroButton>
            <AeroButton
              variant="accent"
              size="sm"
              leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onOpenQuizzes();
              }}
            >
              Quiz Centre
            </AeroButton>
          </div>
        }
      />

      {/* Contextual Study & Diagnostic Tools Strip (Re-links existing Study Planner, Flashcards & Glossary, Weakness Analysis) */}
      <AeroPanel padding="compact" className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--aero-accent-text)]" />
              Contextual Powerplant Study Tools
            </div>
            <p className="text-xs text-[var(--aero-text-muted)]">
              Access active-recall terminology, scheduled study targets, or diagnostic topic remediation without leaving your curriculum path.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <AeroButton
              variant="secondary"
              size="sm"
              leftIcon={<Layers className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onNavigate('flashcards-glossary');
              }}
            >
              Flashcards & Glossary
            </AeroButton>
            <AeroButton
              variant="secondary"
              size="sm"
              leftIcon={<Calendar className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onNavigate('study-planner');
              }}
            >
              Study Planner
            </AeroButton>
            <AeroButton
              variant="secondary"
              size="sm"
              leftIcon={<Activity className="w-3.5 h-3.5" />}
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onNavigate('weakness-analysis');
              }}
            >
              Weakness Analysis
            </AeroButton>
          </div>
        </div>
      </AeroPanel>

      {/* Curriculum Band Filter & Spine Notice */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <AeroTabs
          items={BAND_FILTERS.map((b) => ({
            id: b.id,
            label: b.label,
            count: b.levels ? b.levels.length : 7,
          }))}
          value={bandFilter}
          onChange={(id) => {
            aeroAudio.playUiSound('tab');
            setBandFilter(id as LevelBandFilter);
          }}
        />
        <AeroMetadataLine
          items={[
            `${totalCurriculumChapters} Syllabus Chapters`,
            `${ENGINE_MODELS.length} 3D Engine Assemblies`,
            'Phase 5 Complete · All 7 Levels Active',
          ]}
        />
      </div>

      {/* 7-Level Progression Cards */}
      <AeroStaggerGroup className="space-y-4">
        {visibleLevels.map((spec) => {
          const progress = progressByLevel.get(spec.level);
          const primaryChapter = chapterMap.get(spec.modules.recommendedChapterId);
          const linkedChapters = spec.modules.chapterIds
            .map((id) => chapterMap.get(id))
            .filter((c): c is Chapter => Boolean(c));
          const linkedEngines = spec.modules.engineLabIds
            .map((id) => engineMap.get(id))
            .filter((e): e is NonNullable<typeof e> => Boolean(e));
          const primaryEngine = linkedEngines[0];
          const primaryInspection = spec.modules.inspectionScenarioIds
            .map((id) => inspectionMap.get(id))
            .find((s): s is NonNullable<typeof s> => Boolean(s));
          const linkedQuizzes = spec.modules.quizSetIds
            .map((id) => quizMap.get(id))
            .filter((q): q is NonNullable<typeof q> => Boolean(q));
          const sampleAircraftNames = spec.modules.hangarAircraftIds
            .map((id) => getAircraftById(id)?.name)
            .filter((n): n is string => Boolean(n));

          const statusTone =
            progress?.status === 'completed'
              ? 'nominal'
              : progress?.status === 'in_progress'
                ? 'info'
                : 'neutral';

          const statusLabel =
            progress?.status === 'completed'
              ? 'Theory & Quiz Ready'
              : progress?.status === 'in_progress'
                ? 'In Progress'
                : 'Not Started';

          return (
            <AeroStaggerItem key={spec.id}>
              <AeroPanel padding="default" className="space-y-4">
                {/* Card Header */}
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[var(--aero-radius-sm)] bg-amber-500/15 text-amber-400 border border-amber-500/35 text-[11px] font-mono font-bold tracking-wider">
                        <Flame className="w-3 h-3" />
                        {spec.code}
                      </span>
                      <AeroStatusBadge tone={statusTone} label={statusLabel} />
                      {spec.gameStatus === 'available' ? (
                        <AeroStatusBadge
                          tone={progress?.gameCompleted ? 'nominal' : 'info'}
                          label={
                            progress?.gameCompleted
                              ? `${spec.gameTitle}: Passed (${progress.gameBestScore ?? 100}%)`
                              : `Interactive Game Active: ${spec.gameTitle}`
                          }
                          icon={
                            progress?.gameCompleted ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <Play className="w-3 h-3" />
                            )
                          }
                        />
                      ) : (
                        <AeroStatusBadge
                          tone="warning"
                          label={`Game: ${spec.gameTitle} · Coming in ${spec.comingInPhase}`}
                          icon={<Clock className="w-3 h-3" />}
                        />
                      )}
                    </div>

                    <h2 className="text-base sm:text-lg font-display font-bold text-[var(--aero-text-primary)] tracking-tight">
                      {spec.title} — <span className="text-[var(--aero-text-secondary)] font-semibold">{spec.shortTitle}</span>
                    </h2>

                    <AeroMetadataLine items={spec.ataChapters} />
                  </div>

                  {/* Read-Only Readiness Progress Box */}
                  <div className="lg:w-64 shrink-0 p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--aero-text-muted)] font-medium">
                        Module Readiness
                      </span>
                      <span className="font-mono tabular-nums font-bold text-[var(--aero-text-primary)]">
                        {progress?.completionPercent ?? 0}%
                      </span>
                    </div>
                    <AeroProgressBar
                      value={progress?.completionPercent ?? 0}
                      max={100}
                      tone={progress?.status === 'completed' ? 'success' : 'cyan'}
                    />
                    <div className="flex items-center justify-between text-[11px] text-[var(--aero-text-muted)] pt-0.5">
                      <span>
                        Chapters {progress?.completedChapterCount ?? 0}/{progress?.requiredChapterCount ?? 0}
                      </span>
                      <span>
                        {progress?.bestAssessmentPercentage !== null && progress?.bestAssessmentPercentage !== undefined
                          ? `Best Quiz ${progress.bestAssessmentPercentage}%`
                          : 'Quiz Not Attempted'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Summary + Upcoming Game Concept Honest Notice */}
                <p className="text-xs sm:text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                  {spec.summary}
                </p>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Left: Syllabus Learning Focus & Objectives */}
                  <div className="lg:col-span-7 space-y-3">
                    <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                        Learning Focus Topics
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {spec.learningFocus.map((topic) => (
                          <span
                            key={topic}
                            className="px-2 py-0.5 rounded-[var(--aero-radius-sm)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[11px] text-[var(--aero-text-secondary)]"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                        Core Objectives
                      </div>
                      <ul className="space-y-1">
                        {spec.objectives.map((obj) => (
                          <li
                            key={obj}
                            className="text-xs text-[var(--aero-text-secondary)] flex items-start gap-2"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--aero-secondary)] shrink-0 mt-0.5" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Right: Active Phase 2/3 Launch Box (L1, L2, L3, L5) or Planned Game Box (L4, L6, L7) + Linked Chapters */}
                  <div className="lg:col-span-5 space-y-3">
                    {(() => {
                      const activeGameRoute =
                        spec.gameStatus === 'available' ? LEVEL_GAME_ROUTES[spec.level] : undefined;
                      if (!activeGameRoute) return null;
                      return (
                        <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[#0B172A] border border-cyan-500/45 text-slate-200 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-display font-semibold text-cyan-300 flex items-center gap-1.5">
                              <Play className="w-3.5 h-3.5" />
                              Interactive Game: {spec.gameTitle}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[var(--aero-radius-sm)] bg-cyan-500/20 text-cyan-200 border border-cyan-400/40">
                              {progress?.earnedGameXp
                                ? `+${progress.earnedGameXp} XP Earned`
                                : `+${POWERPLANT_GAME_XP_REWARDS[activeGameRoute.gameId]} XP 1st Pass`}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-relaxed">
                            {spec.gameConcept}
                          </p>
                          {(progress?.gameAttemptsCount ?? 0) > 0 && (
                            <div className="text-[11px] font-mono text-emerald-300">
                              Attempts: {progress?.gameAttemptsCount} · Best Score:{' '}
                              {progress?.gameBestScore ?? 0}%
                            </div>
                          )}
                          <AeroButton
                            variant="accent"
                            size="sm"
                            className="w-full"
                            leftIcon={<Play className="w-3.5 h-3.5" />}
                            onClick={() => {
                              aeroAudio.playUiSound('nav');
                              onNavigate(activeGameRoute.viewId);
                            }}
                          >
                            {progress?.gameCompleted ? `Replay ${spec.gameTitle}` : `Launch ${spec.gameTitle}`}
                          </AeroButton>
                        </div>
                      );
                    })()}
                    {!(spec.gameStatus === 'available' && LEVEL_GAME_ROUTES[spec.level]) && (
                      <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[#0F1725] border border-amber-500/30 text-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-display font-semibold text-amber-300 flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5" />
                            Planned Game: {spec.gameTitle}
                          </span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[var(--aero-radius-sm)] bg-amber-500/20 text-amber-200 border border-amber-400/35">
                            {spec.comingInPhase}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          {spec.gameConcept}
                        </p>
                        <div className="text-[10px] text-slate-400">
                          Interactive game simulation is scheduled for {spec.comingInPhase}. Use the connected theory, 3D labs, and assessments below now.
                        </div>
                      </div>
                    )}

                    {/* Linked Syllabus Chapters Quick Read */}
                    <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                        Connected Study Chapters
                      </div>
                      <div className="space-y-1.5">
                        {linkedChapters.map((ch) => {
                          const isDone = completedSet.has(ch.id);
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() => {
                                aeroAudio.playUiSound('card');
                                onOpenChapter(ch.id);
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] hover:border-[var(--aero-secondary)] flex items-center justify-between gap-2 text-xs aero-transition cursor-pointer"
                            >
                              <span className="truncate font-medium text-[var(--aero-text-primary)]">
                                <span className="text-[var(--aero-accent-text)] font-mono mr-1.5">
                                  {ch.number}
                                </span>
                                {ch.title}
                              </span>
                              <span
                                className={`text-[10px] font-semibold shrink-0 ${
                                  isDone ? 'text-[var(--aero-success-text)]' : 'text-[var(--aero-text-muted)]'
                                }`}
                              >
                                {isDone ? 'Completed' : 'Study'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Level 5 APU Educational Data Specifications (Honest data-profile representation, zero fake 3D claim) */}
                {spec.level === 5 && (
                  <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
                      <AeroSectionHeader title="Auxiliary Power Unit (APU) Technical Data Profiles" />
                      <AeroStatusBadge
                        tone="neutral"
                        label="Educational Data Profile Only · No 3D APU Mesh"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {APU_SPECIFICATIONS.map((apu) => {
                        const expanded = Boolean(expandedApuIds[apu.id]);
                        return (
                          <div
                            key={apu.id}
                            className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] space-y-2 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-display font-bold text-[var(--aero-text-primary)]">
                                  {apu.name}
                                </div>
                                <div className="text-[11px] text-[var(--aero-text-muted)]">
                                  {apu.manufacturer} · {apu.aircraftApplications.join(', ')}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => toggleApuCard(apu.id)}
                                className="text-[11px] font-semibold text-[var(--aero-accent-text)] hover:underline cursor-pointer shrink-0"
                              >
                                {expanded ? 'Hide Specs' : 'View Specs'}
                              </button>
                            </div>
                            <p className="text-[11px] text-[var(--aero-text-secondary)]">
                              {apu.architecture}
                            </p>
                            {expanded && (
                              <div className="pt-2 border-t border-[var(--aero-border)] space-y-1.5 text-[11px] text-[var(--aero-text-secondary)]">
                                <div>
                                  <span className="font-semibold text-[var(--aero-text-primary)]">Bleed Output:</span>{' '}
                                  {apu.pneumaticOutput}
                                </div>
                                <div>
                                  <span className="font-semibold text-[var(--aero-text-primary)]">Electrical Output:</span>{' '}
                                  {apu.electricalOutput}
                                </div>
                                <div>
                                  <span className="font-semibold text-[var(--aero-text-primary)]">Safety Protections:</span>{' '}
                                  {apu.safetyProtections.join('; ')}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Honest Syllabus Coverage Note (e.g. Level 7 Monitoring & Storage recommendation) */}
                {spec.syllabusCoverageNote && (
                  <div className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] text-xs text-[var(--aero-info-text)] flex items-start gap-2">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{spec.syllabusCoverageNote}</span>
                  </div>
                )}

                {/* Connected Existing Module Action Bar */}
                <div className="pt-3 border-t border-[var(--aero-border)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {primaryChapter && (
                      <AeroButton
                        variant="primary"
                        size="sm"
                        leftIcon={<BookOpen className="w-3.5 h-3.5" />}
                        onClick={() => {
                          aeroAudio.playUiSound('nav');
                          onOpenChapter(primaryChapter.id);
                        }}
                      >
                        Read {primaryChapter.number}
                      </AeroButton>
                    )}

                    {primaryEngine && (
                      <AeroButton
                        variant="secondary"
                        size="sm"
                        leftIcon={<Box className="w-3.5 h-3.5" />}
                        onClick={() => {
                          aeroAudio.playUiSound('nav');
                          onOpenEngineLab(primaryEngine.id);
                        }}
                      >
                        3D Engine Lab ({primaryEngine.name})
                      </AeroButton>
                    )}

                    {spec.modules.repairEngineTypes.length > 0 && (
                      <AeroButton
                        variant="secondary"
                        size="sm"
                        leftIcon={<Wrench className="w-3.5 h-3.5" />}
                        onClick={() => {
                          aeroAudio.playUiSound('nav');
                          onOpenRepairBay();
                        }}
                      >
                        3D Repair Bay
                      </AeroButton>
                    )}

                    {primaryInspection && (
                      <AeroButton
                        variant="secondary"
                        size="sm"
                        leftIcon={<SearchCheck className="w-3.5 h-3.5" />}
                        onClick={() => {
                          aeroAudio.playUiSound('nav');
                          onOpenInspection(primaryInspection.id);
                        }}
                      >
                        Inspection Lab
                      </AeroButton>
                    )}

                    {spec.modules.problemCategories.length > 0 && (
                      <AeroButton
                        variant="secondary"
                        size="sm"
                        leftIcon={<Calculator className="w-3.5 h-3.5" />}
                        onClick={() => {
                          aeroAudio.playUiSound('nav');
                          onOpenProblems(spec.modules.problemCategories[0]);
                        }}
                      >
                        Practice Math ({spec.modules.problemIds.length})
                      </AeroButton>
                    )}

                    {linkedQuizzes.length > 0 && (
                      <AeroButton
                        variant="secondary"
                        size="sm"
                        leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
                        onClick={() => {
                          aeroAudio.playUiSound('nav');
                          onOpenQuizzes();
                        }}
                      >
                        Assessments ({linkedQuizzes.length})
                      </AeroButton>
                    )}

                    {sampleAircraftNames.length > 0 && (
                      <AeroButton
                        variant="secondary"
                        size="sm"
                        leftIcon={<Plane className="w-3.5 h-3.5" />}
                        onClick={() => {
                          aeroAudio.playUiSound('nav');
                          onOpenHangar();
                        }}
                      >
                        Hangar Fleet ({sampleAircraftNames.slice(0, 2).join(', ')})
                      </AeroButton>
                    )}

                    {spec.modules.hasVariableLabLink && (
                      <AeroButton
                        variant="secondary"
                        size="sm"
                        leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                        rightIcon={<ArrowRight className="w-3 h-3" />}
                        onClick={() => {
                          aeroAudio.playUiSound('nav');
                          onNavigate('dashboard');
                        }}
                      >
                        Variable Lab
                      </AeroButton>
                    )}
                  </div>
                </div>
              </AeroPanel>
            </AeroStaggerItem>
          );
        })}
      </AeroStaggerGroup>
    </div>
  );
};
