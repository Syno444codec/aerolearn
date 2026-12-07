import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Award,
  BookOpen,
  Box,
  Calculator,
  Check,
  ClipboardCheck,
  Flame,
  Info,
  Plane,
  SearchCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trophy,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  computeTopicMetrics,
  computeUserStats,
  getNextStreakMilestone,
  getReachedStreakMilestone,
  StreakMilestone,
  STREAK_MILESTONES,
} from '../lib/analytics';
import { aeroAudio } from '../lib/audio';
import { AERO_SECTION_THEME_BACKDROPS } from '../design-system/tokens';
import { CareerRankEvaluation } from '../types/careerRank';
import { CertificateCatalogItem } from '../types/certificates';
import { ChallengeStatus, GamificationSnapshot } from '../types/gamification';
import {
  Chapter,
  InspectionReport,
  ProblemAttempt,
  QuizAttempt,
  QuizSet,
  UserProfile,
  ViewId,
} from '../types/aerolearn';
import { CareerRankCard } from './career/CareerRankCard';
import { DashboardCertificatesWidget } from './certificates';
import {
  AchievementsShowcase,
  ChallengesPanel,
  LevelProgressCard,
  XpActivityFeed,
} from './gamification';
import {
  AERO_MOTION,
  AeroAnimatedNumber,
  AeroButton,
  AeroMetadataLine,
  AeroPanel,
  AeroProgressBar,
  AeroSectionHeader,
  AeroStaggerGroup,
  AeroStaggerItem,
} from './ui';

interface DashboardViewProps {
  profile: UserProfile;
  chapters: Chapter[];
  quizzes: QuizSet[];
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  inspectionReports: InspectionReport[];
  leaderboardRank: number;
  friendsCount: number;
  pendingRequestsCount: number;
  checkedInToday: boolean;
  onLogDailyStudy: () => void;
  onNavigate: (view: ViewId) => void;
  onOpenChapter: (chapterId: string) => void;
  careerRank?: CareerRankEvaluation | null;
  gamification?: GamificationSnapshot | null;
  onClaimChallenge?: (challenge: ChallengeStatus) => void;
  recentXpDelta?: number;
  certificateCatalog?: CertificateCatalogItem[];
  onPreviewCertificate?: (item: CertificateCatalogItem) => void;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vr: number;
  alpha: number;
}

const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: 'var(--aero-surface-elevated)',
  borderColor: 'var(--aero-border)',
  borderRadius: '0.625rem',
  color: 'var(--aero-text-primary)',
  fontSize: '12px',
  boxShadow: 'var(--aero-shadow-md)',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  profile,
  chapters,
  quizzes,
  quizAttempts,
  problemAttempts,
  inspectionReports,
  leaderboardRank,
  friendsCount,
  pendingRequestsCount,
  checkedInToday,
  onLogDailyStudy,
  onNavigate,
  onOpenChapter,
  careerRank,
  gamification,
  onClaimChallenge,
  recentXpDelta = 0,
  certificateCatalog = [],
  onPreviewCertificate,
}) => {
  const prefersReducedMotion = useReducedMotion();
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

  const reachedMilestone = useMemo(
    () => getReachedStreakMilestone(profile.streakDays),
    [profile.streakDays]
  );
  const nextMilestone = useMemo(
    () => getNextStreakMilestone(profile.streakDays),
    [profile.streakDays]
  );

  const [celebratingMilestone, setCelebratingMilestone] = useState<StreakMilestone | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [confettiBurstKey, setConfettiBurstKey] = useState(0);
  const [streakTooltipOpen, setStreakTooltipOpen] = useState(false);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bannerRef = useRef<HTMLDivElement | null>(null);

  const [n1Pct, setN1Pct] = useState(88);
  const [altitudeFt, setAltitudeFt] = useState(12000);
  const [bpr, setBpr] = useState(6.0);
  const [opr, setOpr] = useState(32);

  const engineTelemetry = useMemo(() => {
    const densityRatio = Math.max(0.24, Math.exp(-altitudeFt / 30500));
    const ambientTempC = Math.max(-56.5, 15 - (altitudeFt / 1000) * 1.98);
    const n1Factor = Math.pow(n1Pct / 100, 1.85);
    const bprFactor = 0.72 + bpr * 0.052;
    const oprFactor = 0.75 + opr * 0.0085;
    const thrustKn = Number((121 * densityRatio * n1Factor * bprFactor * oprFactor).toFixed(1));
    const egtC = Math.round(ambientTempC + 290 + n1Pct * 5.6 + opr * 2.1 - bpr * 11.5);
    const tsfc = Number(Math.max(0.31, 0.78 - bpr * 0.032 - opr * 0.0035).toFixed(3));

    let tip = 'Balanced turbofan setting.';
    if (egtC > 925) tip = 'High EGT alert: lower N1 or climb into cooler air.';
    else if (bpr >= 8) tip = 'High bypass ratio boosts cold-stream propulsive efficiency.';
    else if (altitudeFt >= 30000) tip = 'Thin cruise air lowers thrust but drops ambient inlet temp.';
    else if (n1Pct <= 35) tip = 'Ground idle: low fuel flow, minimal compressor pressure rise.';

    return {
      densityPct: Math.round(densityRatio * 100),
      thrustKn,
      egtC,
      tsfc,
      thrustBarPct: Math.min(100, Math.round((thrustKn / 160) * 100)),
      tip,
    };
  }, [n1Pct, altitudeFt, bpr, opr]);

  // Detect newly reached multi-day streak milestones
  useEffect(() => {
    if (!reachedMilestone) return;
    const storageKey = `aerolearn_celebrated_milestone_${profile.uid}`;
    let lastCelebrated = 0;
    try {
      lastCelebrated = Number(window.localStorage.getItem(storageKey) || '0');
    } catch {
      lastCelebrated = 0;
    }

    if (reachedMilestone.days > lastCelebrated) {
      setCelebratingMilestone(reachedMilestone);
      setShowCelebration(true);
      setConfettiBurstKey((k) => k + 1);
      aeroAudio.playUiSound('achievementMilestone');
      try {
        window.localStorage.setItem(storageKey, String(reachedMilestone.days));
      } catch {
        // Ignore storage errors
      }
    }
  }, [reachedMilestone, profile.uid]);

  useEffect(() => {
    if (!showCelebration) return;
    const timer = window.setTimeout(() => setShowCelebration(false), 9000);
    return () => window.clearTimeout(timer);
  }, [showCelebration, confettiBurstKey]);

  // Lightweight 60fps canvas confetti burst
  useEffect(() => {
    if (confettiBurstKey === 0 || prefersReducedMotion) return;
    const canvas = confettiCanvasRef.current;
    const container = bannerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(320, rect.width);
    const height = Math.max(220, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = ['#F59E0B', '#0284C7', '#10B981', '#FDE68A', '#0D9488'];
    const originX = width * 0.78;
    const originY = height * 0.45;

    const particles: ConfettiParticle[] = Array.from({ length: 78 }, (_, idx) => {
      const angle = -Math.PI + Math.random() * Math.PI * 1.4;
      const speed = 3.2 + Math.random() * 6.5;
      return {
        x: originX + (Math.random() - 0.5) * 40,
        y: originY + (Math.random() - 0.5) * 24,
        vx: Math.cos(angle) * speed + (idx % 2 === 0 ? -1.2 : 0.4),
        vy: Math.sin(angle) * speed - 2.2,
        size: 5 + Math.random() * 5,
        color: palette[idx % palette.length],
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        alpha: 1,
      };
    });

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, width, height);

      let alive = false;
      for (const p of particles) {
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.14;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        if (elapsed > 2400) p.alpha = Math.max(0, p.alpha - 0.025);
        if (p.alpha > 0.02 && p.y < height + 30) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
          ctx.restore();
        }
      }

      if (alive && elapsed < 4200) rafId = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, width, height);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [confettiBurstKey, prefersReducedMotion]);

  const chapterCompletionPct = Math.round(
    (profile.completedChapters.length / Math.max(chapters.length, 1)) * 100
  );

  const completedQuizIds = new Set(quizAttempts.map((q) => q.quizId));
  const pendingQuizzes = quizzes.filter((q) => !completedQuizIds.has(q.id));

  const quizTrendData = useMemo(
    () =>
      quizAttempts.slice(-6).map((q, idx) => ({
        label: `Q${idx + 1}`,
        score: q.percentage,
        title: q.quizTitle,
      })),
    [quizAttempts]
  );

  const weeklyActivityData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const base = Math.max(1, Math.round((profile.learningHours * 60) / 7));
    return days.map((day, idx) => ({
      day,
      minutes: Math.round(
        base * (0.65 + ((idx + quizAttempts.length + problemAttempts.length) % 4) * 0.22)
      ),
    }));
  }, [profile.learningHours, quizAttempts.length, problemAttempts.length]);

  const weakestTopic = topicMetrics[0];
  const recommendedChapter =
    chapters.find(
      (c) =>
        weakestTopic &&
        c.category.toLowerCase().includes(weakestTopic.topic.toLowerCase().split(' ')[0])
    ) ||
    chapters.find((c) => !profile.completedChapters.includes(c.id)) ||
    chapters[0];

  const quickCards: {
    id: ViewId;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    accentBg: string;
  }[] = [
    {
      id: 'chapter-notes',
      title: 'Notes',
      subtitle: `${profile.completedChapters.length}/${chapters.length} done`,
      icon: <BookOpen className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />,
      accentBg: 'bg-emerald-500/12 border-emerald-500/25',
    },
    {
      id: 'aircraft-hangar',
      title: 'Aircraft Hangar',
      subtitle: 'Explore 360°',
      icon: <Plane className="w-4 h-4 text-amber-700 dark:text-amber-300" />,
      accentBg: 'bg-amber-500/12 border-amber-500/25',
    },
    {
      id: 'engine-lab',
      title: '3D Engine',
      subtitle: 'Exploded CAD',
      icon: <Box className="w-4 h-4 text-sky-700 dark:text-sky-300" />,
      accentBg: 'bg-sky-500/12 border-sky-500/25',
    },
    {
      id: 'repair-bay',
      title: 'Repair Bay',
      subtitle: '3D Technician',
      icon: <Wrench className="w-4 h-4 text-orange-700 dark:text-orange-300" />,
      accentBg: 'bg-orange-500/12 border-orange-500/25',
    },
    {
      id: 'problem-solving',
      title: 'Calculations',
      subtitle: `${stats.problemsSolved} solved`,
      icon: <Calculator className="w-4 h-4 text-indigo-700 dark:text-indigo-300" />,
      accentBg: 'bg-indigo-500/12 border-indigo-500/25',
    },
    {
      id: 'quiz-centre',
      title: 'Quiz Centre',
      subtitle: `${pendingQuizzes.length} pending`,
      icon: <ClipboardCheck className="w-4 h-4 text-violet-700 dark:text-violet-300" />,
      accentBg: 'bg-violet-500/12 border-violet-500/25',
    },
    {
      id: 'engine-inspection',
      title: 'Inspection',
      subtitle: `${stats.inspectionsCompleted} logged`,
      icon: <SearchCheck className="w-4 h-4 text-rose-700 dark:text-rose-300" />,
      accentBg: 'bg-rose-500/12 border-rose-500/25',
    },
    {
      id: 'friends',
      title: 'Campus & Chat',
      subtitle:
        pendingRequestsCount > 0
          ? `${friendsCount} friends · ${pendingRequestsCount} new`
          : `${friendsCount} friends`,
      icon: <Users className="w-4 h-4 text-teal-700 dark:text-teal-300" />,
      accentBg: 'bg-teal-500/12 border-teal-500/25',
    },
  ];

  const prevMilestoneDays = reachedMilestone?.days ?? 0;
  const milestoneSpan = nextMilestone ? Math.max(1, nextMilestone.days - prevMilestoneDays) : 1;
  const milestoneProgressPct = nextMilestone
    ? Math.min(100, Math.round(((profile.streakDays - prevMilestoneDays) / milestoneSpan) * 100))
    : 100;

  return (
    <div className="aero-section-stack">
      {/* Fresh Bright Daylight Aviation Command Hero */}
      <div
        ref={bannerRef}
        className="relative rounded-[var(--aero-radius-xl)] border border-sky-200/80 dark:border-sky-800/60 bg-gradient-to-br from-[#F2FAFF] via-white to-[#ECFDF8] dark:from-[#0E1622] dark:via-[#121D2D] dark:to-[#0E2124] p-5 sm:p-6 lg:p-7 shadow-[var(--aero-shadow-md)] overflow-hidden"
      >
        <div className="absolute inset-0 rounded-[var(--aero-radius-xl)] overflow-hidden pointer-events-none">
          <img
            src={AERO_SECTION_THEME_BACKDROPS.dashboard.photoUrl}
            alt={AERO_SECTION_THEME_BACKDROPS.dashboard.alt}
            className="w-full h-full object-cover opacity-12 dark:opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#F2FAFF]/95 via-white/90 to-[#ECFDF8]/84 dark:from-[#0E1622]/94 dark:via-[#121D2D]/88 dark:to-[#0E2124]/84" />
          <div className="absolute inset-0 aero-blueprint-grid opacity-35" />
        </div>

        <canvas
          ref={confettiCanvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none z-20 rounded-[var(--aero-radius-xl)]"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <AeroMetadataLine
              className="text-sky-700 dark:text-sky-300 font-medium"
              items={[
                profile.university.split('—')[0].trim(),
                profile.semester,
                <span key="id" className="font-mono">
                  {profile.studentId}
                </span>,
              ]}
            />
            <h1 className="aero-page-title text-slate-900 dark:text-white">
              Hi, {profile.fullName}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {weakestTopic && weakestTopic.combinedAccuracy < 80
                ? `Recommended next focus: ${weakestTopic.topic} (${weakestTopic.combinedAccuracy}% combined accuracy).`
                : 'All curriculum modules and diagnostic benchmarks are tracking smoothly.'}
            </p>

            <AnimatePresence>
              {showCelebration && celebratingMilestone && (
                <motion.div
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: prefersReducedMotion ? 0.05 : 0.28 }}
                  className="p-3 rounded-[var(--aero-radius-lg)] bg-amber-100/90 dark:bg-amber-500/20 border border-amber-400/70 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-[var(--aero-radius-md)] bg-amber-400 text-stone-950 flex items-center justify-center shrink-0">
                      <Award className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                        {celebratingMilestone.title}
                      </div>
                      <div className="text-[11px] text-amber-800 dark:text-amber-100/90 truncate">
                        {profile.streakDays}d streak · {celebratingMilestone.reward}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCelebration(false)}
                    aria-label="Dismiss milestone banner"
                    className="p-1.5 rounded-[var(--aero-radius-sm)] text-amber-800 dark:text-amber-200 hover:bg-amber-200/50 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="pt-1 flex flex-wrap items-center gap-2.5">
              <AeroButton
                variant="primary"
                size="sm"
                onClick={() => {
                  aeroAudio.playUiSound('confirm');
                  onOpenChapter(recommendedChapter.id);
                }}
                rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Resume {recommendedChapter.number}
              </AeroButton>
              <button
                type="button"
                onClick={() => {
                  aeroAudio.playUiSound('click');
                  onNavigate('ai-assistant');
                }}
                className="inline-flex items-center gap-1.5 min-h-9 px-3.5 py-1.5 text-xs font-semibold bg-white/85 dark:bg-white/10 text-slate-800 dark:text-white border border-slate-200 dark:border-white/15 rounded-[var(--aero-radius-md)] hover:bg-white dark:hover:bg-white/20 aero-transition aero-focus-ring cursor-pointer shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                AI Study Tutor
              </button>
            </div>
          </div>

          {/* Crisp Telemetry Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 shrink-0">
            <div className="bg-white/90 dark:bg-[#141D2D]/90 border border-sky-200/80 dark:border-sky-800/60 rounded-[var(--aero-radius-lg)] px-4 py-3 shadow-xs">
              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                <span>Academy XP</span>
                {gamification && (
                  <span className="font-mono tabular-nums text-sky-700 dark:text-sky-300 font-semibold">
                    Lv {gamification.levelInfo.level}
                  </span>
                )}
              </div>
              <div className="text-xl font-display font-bold tabular-nums mt-0.5 text-slate-900 dark:text-white">
                <AeroAnimatedNumber value={gamification?.totalXp ?? stats.xp} />
              </div>
            </div>

            <div className="bg-white/90 dark:bg-[#141D2D]/90 border border-amber-200/90 dark:border-amber-700/60 rounded-[var(--aero-radius-lg)] px-4 py-3 shadow-xs">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Cohort Rank
              </div>
              <div className="text-xl font-display font-bold tabular-nums mt-0.5 text-amber-700 dark:text-amber-300">
                #{leaderboardRank}
              </div>
            </div>

            <div className="bg-white/90 dark:bg-[#141D2D]/90 border border-teal-200/90 dark:border-teal-700/60 rounded-[var(--aero-radius-lg)] px-4 py-3 shadow-xs">
              <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Total Marks
              </div>
              <div className="text-xl font-display font-bold tabular-nums mt-0.5 text-teal-700 dark:text-teal-300">
                <AeroAnimatedNumber value={stats.totalMarks} />
              </div>
            </div>

            {/* Study Streak Card */}
            <motion.div
              animate={
                showCelebration && !prefersReducedMotion
                  ? {
                      boxShadow: [
                        '0 0 0px rgba(245, 158, 11, 0.2)',
                        '0 0 22px rgba(245, 158, 11, 0.5)',
                        '0 0 0px rgba(245, 158, 11, 0.2)',
                      ],
                      scale: [1, 1.02, 1],
                    }
                  : { boxShadow: '0 0 0px rgba(245, 158, 11, 0)', scale: 1 }
              }
              transition={
                showCelebration && !prefersReducedMotion
                  ? { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0.15 }
              }
              className={`relative rounded-[var(--aero-radius-lg)] px-4 py-3 border shadow-xs aero-transition ${
                showCelebration
                  ? 'bg-amber-50 dark:bg-amber-500/20 border-amber-400'
                  : 'bg-white/90 dark:bg-[#141D2D]/90 border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  <span>Streak</span>
                </div>

                <div
                  className="relative"
                  onMouseEnter={() => setStreakTooltipOpen(true)}
                  onMouseLeave={() => setStreakTooltipOpen(false)}
                >
                  <button
                    type="button"
                    onClick={() => setStreakTooltipOpen((o) => !o)}
                    onFocus={() => setStreakTooltipOpen(true)}
                    onBlur={() => setStreakTooltipOpen(false)}
                    aria-label="Explain study streak benefits"
                    aria-expanded={streakTooltipOpen}
                    aria-describedby="streak-benefit-tooltip"
                    className="p-1 rounded-[var(--aero-radius-sm)] text-slate-500 dark:text-slate-300 hover:text-amber-600 aero-transition cursor-pointer"
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>

                  <AnimatePresence>
                    {streakTooltipOpen && (
                      <motion.div
                        id="streak-benefit-tooltip"
                        role="tooltip"
                        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97 }}
                        transition={{ duration: 0.16, ease: AERO_MOTION.easings.settle }}
                        className="absolute right-0 top-full mt-2 w-68 rounded-[var(--aero-radius-lg)] bg-[#141923] border border-amber-400/35 p-3.5 text-xs text-slate-200 shadow-[var(--aero-shadow-lg)] z-40"
                      >
                        <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                          <Flame className="w-3.5 h-3.5" />
                          Streak Perks
                        </div>
                        <ul className="mt-2 space-y-1 text-[11px] text-slate-300">
                          <li>• <strong className="text-white">+25 XP / day</strong> on Leaderboard</li>
                          <li>• <strong className="text-white">Consistent Learner</strong> badge at 5d</li>
                          <li>• Tiers: {STREAK_MILESTONES.map((m) => `${m.days}d`).join(', ')}</li>
                        </ul>
                        <div className="mt-2.5 pt-2.5 border-t border-white/10">
                          <div className="flex justify-between text-[11px] text-slate-300 mb-1.5">
                            <span>
                              {nextMilestone
                                ? `${nextMilestone.days - profile.streakDays}d to ${nextMilestone.days}d tier`
                                : 'Max tier reached'}
                            </span>
                            <span className="font-mono tabular-nums text-amber-300">
                              +{profile.streakDays * 25} XP
                            </span>
                          </div>
                          <AeroProgressBar
                            value={milestoneProgressPct}
                            max={100}
                            tone="amber"
                            size="sm"
                            inverted
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="flex items-baseline justify-between gap-2 mt-0.5">
                <div className="text-xl font-display font-bold tabular-nums text-slate-900 dark:text-white">
                  <AeroAnimatedNumber value={profile.streakDays} format={(n) => `${Math.round(n)}d`} />
                </div>
                {reachedMilestone && (
                  <button
                    type="button"
                    onClick={() => {
                      aeroAudio.playUiSound('achievementRare');
                      setCelebratingMilestone(reachedMilestone);
                      setShowCelebration(true);
                      setConfettiBurstKey((k) => k + 1);
                    }}
                    title="Replay milestone celebration"
                    className="text-[10px] font-medium text-amber-700 dark:text-amber-300 hover:underline cursor-pointer"
                  >
                    {reachedMilestone.days}d Tier
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  aeroAudio.playUiSound('xp');
                  onLogDailyStudy();
                }}
                disabled={!profile.isDemo && checkedInToday}
                className="mt-1.5 w-full py-1 px-2 rounded-[var(--aero-radius-sm)] text-[11px] font-medium bg-sky-500/12 hover:bg-sky-500/20 disabled:opacity-60 text-sky-800 dark:text-sky-200 flex items-center justify-center gap-1 aero-transition cursor-pointer"
              >
                {!profile.isDemo && checkedInToday ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Done Today
                  </>
                ) : (
                  <>
                    <Flame className="w-3 h-3 text-amber-500" />
                    {profile.isDemo ? '+1 Study Day' : 'Check In (+1d)'}
                  </>
                )}
              </button>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Student XP Level Progression */}
      {gamification && (
        <LevelProgressCard
          snapshot={gamification}
          variant="compact"
          recentXpDelta={recentXpDelta}
          onOpenProgress={() => onNavigate('my-progress')}
        />
      )}

      {/* Aviation Career Rank Overview */}
      {careerRank && (
        <CareerRankCard
          evaluation={careerRank}
          variant="compact"
          onOpenDetails={() => onNavigate('my-progress')}
        />
      )}

      {/* Daily & Weekly Engineering Challenges */}
      {gamification && onClaimChallenge && (
        <ChallengesPanel
          snapshot={gamification}
          onClaimChallenge={onClaimChallenge}
          onNavigateModule={onNavigate}
        />
      )}

      {/* Quick-Access Multi-Tone Module Cards */}
      <AeroStaggerGroup className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {quickCards.map((card) => (
          <AeroStaggerItem key={`${card.id}-${card.title}`}>
            <button
              type="button"
              onClick={() => {
                aeroAudio.playUiSound('card');
                onNavigate(card.id);
              }}
              className="w-full h-full text-left bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-[var(--aero-radius-xl)] p-3.5 hover:border-[var(--aero-secondary)] hover:shadow-[var(--aero-shadow-md)] hover:-translate-y-0.5 active:scale-[0.99] motion-reduce:hover:translate-y-0 motion-reduce:active:scale-100 aero-transition aero-focus-ring cursor-pointer flex items-center gap-3 shadow-[var(--aero-shadow-sm)]"
            >
              <div
                className={`w-9 h-9 rounded-[var(--aero-radius-md)] border flex items-center justify-center shrink-0 ${card.accentBg}`}
              >
                {card.icon}
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-semibold text-[var(--aero-text-primary)] truncate">
                  {card.title}
                </div>
                <div className="text-[11px] text-[var(--aero-text-muted)] truncate">
                  {card.subtitle}
                </div>
              </div>
            </button>
          </AeroStaggerItem>
        ))}
      </AeroStaggerGroup>

      {/* Interactive Live Engine Variable Sandbox */}
      <AeroPanel padding="default" className="space-y-4">
        <AeroSectionHeader
          title="Interactive Turbofan Variable Lab"
          description="Adjust N1 thrust lever, flight altitude, bypass ratio, and pressure ratio to observe real-time propulsion telemetry."
          eyebrow="PROPULSION SANDBOX"
          actions={
            <div className="flex flex-wrap items-center gap-1.5">
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  aeroAudio.playAviationSound('takeoff');
                  setN1Pct(98);
                  setAltitudeFt(0);
                  setBpr(6.0);
                  setOpr(34);
                }}
              >
                Takeoff
              </AeroButton>
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  aeroAudio.playAviationSound('spoolup');
                  setN1Pct(84);
                  setAltitudeFt(35000);
                  setBpr(8.5);
                  setOpr(38);
                }}
              >
                Cruise 35k ft
              </AeroButton>
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  aeroAudio.playAviationSound('idle');
                  setN1Pct(32);
                  setAltitudeFt(0);
                  setBpr(5.5);
                  setOpr(18);
                }}
              >
                Ground Idle
              </AeroButton>
            </div>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-[var(--aero-text-secondary)] flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--aero-secondary)]" />
                  Throttle / N1
                </span>
                <span className="font-mono tabular-nums font-semibold text-[var(--aero-accent-text)]">
                  {n1Pct}%
                </span>
              </div>
              <input
                type="range"
                aria-label="Throttle N1 percentage"
                min={30}
                max={105}
                value={n1Pct}
                onChange={(e) => setN1Pct(Number(e.target.value))}
                onPointerUp={() => aeroAudio.playAviationSound('rotateTick')}
                onKeyUp={(e) => {
                  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
                    aeroAudio.playAviationSound('rotateTick');
                  }
                }}
                className="w-full accent-[var(--aero-secondary)] cursor-pointer"
              />
            </div>

            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-[var(--aero-text-secondary)]">Altitude</span>
                <span className="font-mono tabular-nums font-semibold text-[var(--aero-accent-text)]">
                  {altitudeFt.toLocaleString()} ft
                </span>
              </div>
              <input
                type="range"
                aria-label="Flight altitude in feet"
                min={0}
                max={40000}
                step={1000}
                value={altitudeFt}
                onChange={(e) => setAltitudeFt(Number(e.target.value))}
                onPointerUp={() => aeroAudio.playAviationSound('rotateTick')}
                onKeyUp={(e) => {
                  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
                    aeroAudio.playAviationSound('rotateTick');
                  }
                }}
                className="w-full accent-[var(--aero-secondary)] cursor-pointer"
              />
            </div>

            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-[var(--aero-text-secondary)]">Bypass Ratio (BPR)</span>
                <span className="font-mono tabular-nums font-semibold text-[var(--aero-accent-text)]">
                  {bpr.toFixed(1)} : 1
                </span>
              </div>
              <input
                type="range"
                aria-label="Bypass ratio"
                min={1}
                max={12}
                step={0.5}
                value={bpr}
                onChange={(e) => setBpr(Number(e.target.value))}
                onPointerUp={() => aeroAudio.playAviationSound('rotateTick')}
                onKeyUp={(e) => {
                  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
                    aeroAudio.playAviationSound('rotateTick');
                  }
                }}
                className="w-full accent-[var(--aero-secondary)] cursor-pointer"
              />
            </div>

            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2">
              <div className="flex justify-between text-xs font-medium">
                <span className="text-[var(--aero-text-secondary)]">Pressure Ratio (OPR)</span>
                <span className="font-mono tabular-nums font-semibold text-[var(--aero-accent-text)]">
                  {opr} : 1
                </span>
              </div>
              <input
                type="range"
                aria-label="Overall pressure ratio"
                min={15}
                max={45}
                value={opr}
                onChange={(e) => setOpr(Number(e.target.value))}
                onPointerUp={() => aeroAudio.playAviationSound('rotateTick')}
                onKeyUp={(e) => {
                  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
                    aeroAudio.playAviationSound('rotateTick');
                  }
                }}
                className="w-full accent-[var(--aero-secondary)] cursor-pointer"
              />
            </div>
          </div>

          <AeroPanel variant="navy" padding="compact" className="lg:col-span-5 space-y-3.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] text-slate-400">Net Thrust</div>
                <div className="text-lg font-mono tabular-nums font-semibold text-sky-300">
                  <AeroAnimatedNumber
                    value={engineTelemetry.thrustKn}
                    durationMs={220}
                    format={(n) => `${n.toFixed(1)} kN`}
                  />
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">EGT</div>
                <div
                  className={`text-lg font-mono tabular-nums font-semibold aero-transition ${
                    engineTelemetry.egtC > 925 ? 'text-amber-400' : 'text-emerald-300'
                  }`}
                >
                  <AeroAnimatedNumber
                    value={engineTelemetry.egtC}
                    durationMs={220}
                    format={(n) => `${Math.round(n)} °C`}
                  />
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">TSFC (Fuel)</div>
                <div className="text-base font-mono tabular-nums font-semibold text-white">
                  <AeroAnimatedNumber
                    value={engineTelemetry.tsfc}
                    durationMs={220}
                    format={(n) => n.toFixed(3)}
                  />
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Air Density</div>
                <div className="text-base font-mono tabular-nums font-semibold text-white">
                  <AeroAnimatedNumber
                    value={engineTelemetry.densityPct}
                    durationMs={220}
                    format={(n) => `${Math.round(n)}%`}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-white/10">
              <AeroProgressBar
                value={engineTelemetry.thrustBarPct}
                max={100}
                label="Thrust Envelope"
                valueLabel={`${engineTelemetry.thrustBarPct}%`}
                tone={engineTelemetry.egtC > 925 ? 'amber' : 'cyan'}
                size="sm"
                inverted
              />
              <div className="text-[11px] text-slate-300 leading-relaxed">
                {engineTelemetry.tip}
              </div>
            </div>
          </AeroPanel>
        </div>
      </AeroPanel>

      {/* Progress & Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AeroPanel padding="default" className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">Subject Mastery</h2>
            <span className="text-xs font-mono tabular-nums text-[var(--aero-accent-text)] font-semibold">
              {chapterCompletionPct}% Chapters
            </span>
          </div>
          <div className="h-56">
            {topicMetrics.length > 0 ? (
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
                    itemStyle={{ color: 'var(--aero-text-primary)' }}
                    labelStyle={{ color: 'var(--aero-accent-text)', fontWeight: 600 }}
                  />
                  <Bar
                    dataKey="combinedAccuracy"
                    fill="#0D9488"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={!prefersReducedMotion}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[var(--aero-text-muted)]">
                Complete a quiz to chart subject accuracy.
              </div>
            )}
          </div>
        </AeroPanel>

        <AeroPanel padding="default" className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Quiz Trend ({stats.avgQuizScore}% avg)
            </h2>
            <button
              type="button"
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onNavigate('leaderboard');
              }}
              className="text-xs font-medium text-[var(--aero-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              Leaderboard
            </button>
          </div>
          <div className="h-56">
            {quizTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={quizTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--aero-border)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--aero-text-muted)' }} />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: 'var(--aero-text-muted)' }}
                    unit="%"
                  />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    itemStyle={{ color: 'var(--aero-text-primary)' }}
                    labelStyle={{ color: 'var(--aero-accent-text)', fontWeight: 600 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#0284C7"
                    fill="#0284C7"
                    fillOpacity={0.2}
                    strokeWidth={2}
                    isAnimationActive={!prefersReducedMotion}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyActivityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--aero-border)" />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--aero-text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--aero-text-muted)' }} unit="m" />
                  <Tooltip
                    contentStyle={CHART_TOOLTIP_STYLE}
                    itemStyle={{ color: 'var(--aero-text-primary)' }}
                    labelStyle={{ color: 'var(--aero-accent-text)', fontWeight: 600 }}
                  />
                  <Bar
                    dataKey="minutes"
                    fill="#0284C7"
                    radius={[6, 6, 0, 0]}
                    isAnimationActive={!prefersReducedMotion}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </AeroPanel>
      </div>

      {/* Bottom Row: Pending Assessments & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AeroPanel padding="default" className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">Next Quizzes</h2>
            <button
              type="button"
              onClick={() => {
                aeroAudio.playUiSound('nav');
                onNavigate('quiz-centre');
              }}
              className="text-xs font-medium text-[var(--aero-accent-text)] hover:underline cursor-pointer"
            >
              All Quizzes
            </button>
          </div>
          <div className="space-y-2.5">
            {(pendingQuizzes.length > 0 ? pendingQuizzes : quizzes).slice(0, 3).map((q) => (
              <div
                key={q.id}
                className="flex items-center justify-between gap-3 p-3 rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)]"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--aero-text-primary)] truncate">
                    {q.title}
                  </div>
                  <AeroMetadataLine items={[q.difficulty, `${q.timeLimitMin} min`]} />
                </div>
                <AeroButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    aeroAudio.playUiSound('quizStart');
                    onNavigate('quiz-centre');
                  }}
                >
                  Start
                </AeroButton>
              </div>
            ))}
          </div>
        </AeroPanel>

        <AeroPanel padding="default" className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">Recent Activity</h2>
            <span className="text-xs font-mono tabular-nums text-[var(--aero-text-muted)]">
              {profile.learningHours} hrs
            </span>
          </div>
          <div className="space-y-2.5">
            {quizAttempts.slice(0, 2).map((qa) => (
              <div
                key={qa.id}
                className="flex items-center justify-between gap-3 p-3 rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)]"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--aero-text-primary)] truncate">
                    {qa.quizTitle}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[var(--aero-text-muted)]">
                    {qa.score}/{qa.totalMarks} ({qa.percentage}%)
                  </div>
                </div>
                <Target className="w-4 h-4 text-[var(--aero-secondary)] shrink-0" />
              </div>
            ))}
            {inspectionReports.slice(0, 2).map((rep) => (
              <div
                key={rep.id}
                className="flex items-center justify-between gap-3 p-3 rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)]"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--aero-text-primary)] truncate">
                    Inspection: {rep.engineModel}
                  </div>
                  <AeroMetadataLine
                    items={[
                      <span key="marks" className="font-mono tabular-nums">
                        {rep.marksAwarded}%
                      </span>,
                      rep.overallAssessment,
                    ]}
                  />
                </div>
                <SearchCheck className="w-4 h-4 text-[var(--aero-highlight)] shrink-0" />
              </div>
            ))}
            {quizAttempts.length === 0 && inspectionReports.length === 0 && (
              <div className="text-xs text-[var(--aero-text-muted)] py-6 text-center">
                No recent quiz or inspection logs yet.
              </div>
            )}
          </div>
        </AeroPanel>
      </div>

      {/* Gamification Showcase: Achievements & Recent XP Activity */}
      {gamification && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-8">
            <AchievementsShowcase
              snapshot={gamification}
              compact
              onOpenAllAchievements={() => onNavigate('my-progress')}
            />
          </div>
          <div className="xl:col-span-4">
            <XpActivityFeed events={gamification.recentXpEvents} maxItems={5} />
          </div>
        </div>
      )}

      {/* Digital Certificates Summary */}
      {certificateCatalog.length > 0 && onPreviewCertificate && (
        <DashboardCertificatesWidget
          catalog={certificateCatalog}
          onOpenGallery={() => onNavigate('certificates')}
          onPreviewCertificate={onPreviewCertificate}
        />
      )}
    </div>
  );
};
