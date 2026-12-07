import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Activity, ArrowRight, Award, BookOpen, Calendar, Eye, Layers, Sparkles } from 'lucide-react';
import {
  Chapter,
  InspectionReport,
  ProblemAttempt,
  QuizAttempt,
  UserProfile,
  ViewId,
} from '../types/aerolearn';
import { computeTopicMetrics, computeUserStats } from '../lib/analytics';
import { CareerRankEvaluation } from '../types/careerRank';
import { CareerRankCard } from './career/CareerRankCard';
import { ChallengeStatus, GamificationSnapshot } from '../types/gamification';
import {
  AchievementsShowcase,
  ChallengesPanel,
  LevelProgressCard,
  XpActivityFeed,
} from './gamification';
import { CertificateCatalogItem } from '../types/certificates';
import { ProgressCertificatesSection } from './certificates';
import { useReducedMotion } from 'motion/react';
import {
  AeroAnimatedNumber,
  AeroButton,
  AeroPageHeader,
  AeroPanel,
  AeroSectionHeader,
  AeroStaggerGroup,
  AeroStaggerItem,
} from './ui';

interface ProgressAnalyticsViewProps {
  profile: UserProfile;
  chapters: Chapter[];
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  inspectionReports: InspectionReport[];
  onOpenChapter: (id: string) => void;
  onOpenWeaknessAnalysis?: () => void;
  onOpenAiTutor?: () => void;
  careerRank?: CareerRankEvaluation | null;
  gamification?: GamificationSnapshot | null;
  onClaimChallenge?: (challenge: ChallengeStatus) => void;
  onNavigate?: (view: ViewId) => void;
  recentXpDelta?: number;
  certificateCatalog?: CertificateCatalogItem[];
  onPreviewCertificate?: (item: CertificateCatalogItem) => void;
}

const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#0B192C',
  border: '1px solid #1E3352',
  borderRadius: '10px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export const ProgressAnalyticsView: React.FC<ProgressAnalyticsViewProps> = ({
  profile,
  chapters,
  quizAttempts,
  problemAttempts,
  inspectionReports,
  onOpenChapter,
  onOpenWeaknessAnalysis,
  onOpenAiTutor,
  careerRank,
  gamification,
  onClaimChallenge,
  onNavigate,
  recentXpDelta = 0,
  certificateCatalog = [],
  onPreviewCertificate,
}) => {
  const stats = useMemo(
    () =>
      computeUserStats(
        quizAttempts,
        problemAttempts,
        inspectionReports,
        profile.completedChapters,
        profile.streakDays
      ),
    [quizAttempts, problemAttempts, inspectionReports, profile.completedChapters, profile.streakDays]
  );

  const topicMetrics = useMemo(
    () => computeTopicMetrics(quizAttempts, problemAttempts),
    [quizAttempts, problemAttempts]
  );

  const prefersReducedMotion = useReducedMotion();
  const weakest = topicMetrics[0];
  const strongest = [...topicMetrics].sort((a, b) => b.combinedAccuracy - a.combinedAccuracy)[0];
  const handleTutorAction = onOpenAiTutor ?? onOpenWeaknessAnalysis;

  const unlockedCertificates = useMemo(
    () => certificateCatalog.filter((c) => c.unlocked && c.issuedRecord),
    [certificateCatalog]
  );

  return (
    <div className="space-y-6">
      <AeroPageHeader
        theme="profile"
        eyebrow="Performance Telemetry"
        title="Personal Progress & Performance Analytics"
        description="Comprehensive breakdown of marks, quiz trends, problem-solving accuracy, inspection scores, and earned certificates."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onOpenWeaknessAnalysis && (
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={onOpenWeaknessAnalysis}
                leftIcon={<Activity className="w-3.5 h-3.5" />}
              >
                Weakness Analysis
              </AeroButton>
            )}
            {onNavigate && (
              <>
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={() => onNavigate('study-planner')}
                  leftIcon={<Calendar className="w-3.5 h-3.5" />}
                >
                  Study Planner
                </AeroButton>
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={() => onNavigate('flashcards-glossary')}
                  leftIcon={<Layers className="w-3.5 h-3.5" />}
                >
                  Flashcards & Glossary
                </AeroButton>
              </>
            )}
            {handleTutorAction && (
              <AeroButton
                variant="accent"
                size="sm"
                onClick={handleTutorAction}
                leftIcon={<Sparkles className="w-4 h-4" />}
              >
                Ask AI Study Tutor
              </AeroButton>
            )}
          </div>
        }
      />

      {/* KPI Summary */}
      <AeroStaggerGroup className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Marks', node: <AeroAnimatedNumber value={stats.totalMarks} /> },
          {
            label: 'Average Quiz',
            node: <AeroAnimatedNumber value={stats.avgQuizScore} format={(n) => `${Math.round(n)}%`} />,
          },
          {
            label: 'Chapters Done',
            node: (
              <>
                <AeroAnimatedNumber value={profile.completedChapters.length} />/{chapters.length}
              </>
            ),
          },
          {
            label: 'Problem Accuracy',
            node: (
              <AeroAnimatedNumber value={stats.problemAccuracy} format={(n) => `${Math.round(n)}%`} />
            ),
          },
          {
            label: 'Inspections',
            node: <AeroAnimatedNumber value={stats.inspectionsCompleted} />,
          },
          {
            label: 'Learning Hours',
            node: (
              <AeroAnimatedNumber
                value={profile.learningHours}
                format={(n) => `${Math.round(n)}h`}
              />
            ),
          },
        ].map((kpi) => (
          <AeroStaggerItem key={kpi.label}>
            <AeroPanel padding="compact" className="h-full">
              <div className="text-xs text-[var(--aero-text-muted)]">{kpi.label}</div>
              <div className="text-xl font-display font-semibold text-[var(--aero-text-primary)] mt-1 tabular-nums">
                {kpi.node}
              </div>
            </AeroPanel>
          </AeroStaggerItem>
        ))}
      </AeroStaggerGroup>

      {/* Student XP Level Progression & 1-50 Milestone Roadmap (Separate from Career Rank) */}
      {gamification && (
        <LevelProgressCard
          snapshot={gamification}
          variant="detailed"
          recentXpDelta={recentXpDelta}
        />
      )}

      {/* Aviation Career Rank Progression & Evidence Breakdown */}
      {careerRank && <CareerRankCard evaluation={careerRank} variant="detailed" />}

      {/* Recommendation Strip */}
      <div
        className="rounded-[var(--aero-radius-xl)] bg-gradient-to-r from-[#121A26] via-[#13222E] to-[#112425] border border-teal-500/35 p-5 text-white aero-blueprint-grid flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[var(--aero-shadow-md)]"
      >
        <div className="space-y-1">
          <div className="text-xs font-semibold text-teal-300 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-400" />
            Automated Performance Recommendation
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">
            {strongest && weakest && strongest.topic !== weakest.topic
              ? `You are performing well in ${strongest.topic} (${strongest.combinedAccuracy}%) and can strengthen ${weakest.topic} (${weakest.combinedAccuracy}%) with guided practice.`
              : 'Keep completing quizzes and engineering calculations across subjects to build your diagnostic profile.'}
          </p>
        </div>
        {handleTutorAction && (
          <AeroButton
            variant="accent"
            onClick={handleTutorAction}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Practice with AI Tutor
          </AeroButton>
        )}
      </div>

      {/* Charts + Bookmarks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AeroPanel className="lg:col-span-7 space-y-4">
          <AeroSectionHeader title="Subject Mastery Comparison" />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--aero-border)" />
                <XAxis dataKey="topic" tick={{ fontSize: 10, fill: 'var(--aero-text-muted)' }} />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: 'var(--aero-text-muted)' }}
                  unit="%"
                />
                <Tooltip
                  contentStyle={CHART_TOOLTIP_STYLE}
                  itemStyle={{ color: '#F1F5F9' }}
                  labelStyle={{ color: '#7DD3FC', fontWeight: 600 }}
                />
                <Bar
                  dataKey="quizAccuracy"
                  name="Quiz %"
                  fill="#0284C7"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={!prefersReducedMotion}
                />
                <Bar
                  dataKey="problemAccuracy"
                  name="Problem %"
                  fill="#D97706"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={!prefersReducedMotion}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </AeroPanel>

        {/* Bookmarked Notes & Certificates */}
        <AeroPanel className="lg:col-span-5 space-y-5">
          <div>
            <AeroSectionHeader
              title={`Bookmarked Study Chapters (${profile.bookmarkedNotes.length})`}
              className="mb-3"
            />
            {profile.bookmarkedNotes.length === 0 ? (
              <p className="text-xs text-[var(--aero-text-muted)]">
                Bookmark any chapter in Chapter Notes for quick revision access here.
              </p>
            ) : (
              <div className="space-y-2">
                {profile.bookmarkedNotes.map((id) => {
                  const ch = chapters.find((c) => c.id === id);
                  if (!ch) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onOpenChapter(id)}
                      className="w-full text-left px-3 py-2.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] hover:border-[var(--aero-secondary)] hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 text-xs flex items-center justify-between gap-2 aero-transition cursor-pointer"
                    >
                      <span className="font-medium text-[var(--aero-text-primary)] truncate">
                        {ch.number}: {ch.title}
                      </span>
                      <BookOpen className="w-3.5 h-3.5 text-[var(--aero-secondary)] shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[var(--aero-border)]">
            <div className="flex items-center justify-between gap-2 mb-3">
              <AeroSectionHeader title="Earned Credentials" />
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('certificates')}
                  className="text-xs font-semibold text-[var(--aero-accent-text)] hover:underline cursor-pointer shrink-0"
                >
                  Open Gallery
                </button>
              )}
            </div>
            <div className="space-y-2">
              {unlockedCertificates.length > 0 ? (
                unlockedCertificates.slice(0, 4).map((cert) => (
                  <div
                    key={cert.issuedRecord!.certificateId}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--aero-text-primary)] truncate">
                      <Award className="w-4 h-4 text-[var(--aero-highlight)] shrink-0" />
                      <span className="truncate">{cert.achievement.title}</span>
                    </span>
                    {onPreviewCertificate && (
                      <button
                        type="button"
                        onClick={() => onPreviewCertificate(cert)}
                        className="inline-flex items-center gap-1 text-[var(--aero-accent-text)] font-medium hover:underline cursor-pointer shrink-0"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        Preview
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <div className="text-xs text-[var(--aero-text-muted)]">
                  Complete quizzes, chapters, problems, or inspections to earn digital certificates.
                </div>
              )}
            </div>
          </div>
        </AeroPanel>
      </div>

      {/* Digital Certificates & Earned Tiers */}
      {certificateCatalog.length > 0 && onPreviewCertificate && onNavigate && (
        <ProgressCertificatesSection
          catalog={certificateCatalog}
          onPreviewCertificate={onPreviewCertificate}
          onOpenGallery={() => onNavigate('certificates')}
        />
      )}

      {/* Challenges, Full Achievement Showcase & Verified XP Activity Ledger */}
      {gamification && onClaimChallenge && onNavigate && (
        <ChallengesPanel
          snapshot={gamification}
          onClaimChallenge={onClaimChallenge}
          onNavigateModule={onNavigate}
        />
      )}

      {gamification && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8">
            <AchievementsShowcase snapshot={gamification} />
          </div>
          <div className="xl:col-span-4">
            <XpActivityFeed events={gamification.recentXpEvents} maxItems={10} />
          </div>
        </div>
      )}
    </div>
  );
};

