import {
  InspectionReport,
  PowerplantGameId,
  ProblemAttempt,
  QuizAttempt,
  UserProfile,
} from '../types/aerolearn';
import {
  AchievementStatus,
  ChallengeFrequency,
  ChallengeStatus,
  ClaimedChallengeRecord,
  GamificationSnapshot,
  LevelMilestoneSpec,
  PowerplantGameRecord,
  RemedialExerciseRecord,
  RemedialExerciseSubmission,
  StudentLevelInfo,
  UserGamificationLedger,
  XpActivityEvent,
} from '../types/gamification';
import { computeUserStats, getInspectionCaseKey } from './analytics';

export const REMEDIAL_EXERCISE_XP_REWARD = 25;

export const POWERPLANT_GAME_XP_REWARDS: Record<PowerplantGameId, number> = {
  'cycle-builder': 100,
  'build-the-engine': 120,
  'oil-journey': 110,
  'engine-type-sorter': 120,
  'start-up-simulator': 130,
  'fire-emergency-mission': 140,
  'fault-detective': 150,
};

export const POWERPLANT_GAME_TITLES: Record<PowerplantGameId, string> = {
  'cycle-builder': 'Level 01: Cycle Builder',
  'build-the-engine': 'Level 02: Build the Engine',
  'oil-journey': 'Level 03: Oil Journey',
  'engine-type-sorter': 'Level 05: Engine Type Sorter',
  'start-up-simulator': 'Level 04: Start-Up Simulator',
  'fire-emergency-mission': 'Level 06: Fire Emergency Mission',
  'fault-detective': 'Level 07: Fault Detective',
};

export const MAX_STUDENT_XP_LEVEL = 50;

/**
 * Distinct XP Level Milestone Tiers (Levels 1-50).
 * Strictly separate from Aviation Career Rank (AME-01..10 / AERO-01..10).
 */
export const LEVEL_MILESTONE_TIERS: LevelMilestoneSpec[] = [
  {
    tier: 'cadet',
    tierName: 'Flight Cadet',
    minLevel: 1,
    maxLevel: 7,
    badgeClasses:
      'bg-[var(--aero-surface-subtle)] text-[var(--aero-text-secondary)] border-[var(--aero-border)]',
    accentHex: '#64748B',
    description: 'Building foundational aviation systems & propulsion fluency.',
  },
  {
    tier: 'technician',
    tierName: 'Line Technician',
    minLevel: 8,
    maxLevel: 14,
    badgeClasses:
      'bg-[var(--aero-info-soft)] text-[var(--aero-info-text)] border-[var(--aero-info-border)]',
    accentHex: '#0284C7',
    description: 'Consistent maintenance theory, diagnostics, and workshop accuracy.',
  },
  {
    tier: 'specialist',
    tierName: 'Systems Specialist',
    minLevel: 15,
    maxLevel: 24,
    badgeClasses:
      'bg-[var(--aero-success-soft)] text-[var(--aero-success-text)] border-[var(--aero-success-border)]',
    accentHex: '#059669',
    description: 'Cross-module command of turbine cycles, avionics, and FOD analysis.',
  },
  {
    tier: 'engineer',
    tierName: 'Propulsion Engineer',
    minLevel: 25,
    maxLevel: 34,
    badgeClasses:
      'bg-[#EEF2FF] text-[#3730A3] border-[#C7D2FE] dark:bg-indigo-500/15 dark:text-indigo-200 dark:border-indigo-400/35',
    accentHex: '#4F46E5',
    description: 'High-precision propulsion modeling and engineering problem mastery.',
  },
  {
    tier: 'inspector',
    tierName: 'Lead Airworthiness Inspector',
    minLevel: 35,
    maxLevel: 44,
    badgeClasses:
      'bg-[var(--aero-warning-soft)] text-[var(--aero-warning-text)] border-[var(--aero-warning-border)]',
    accentHex: '#D97706',
    description: 'Senior diagnostic discipline across inspections, quizzes, and study sprints.',
  },
  {
    tier: 'fellow',
    tierName: 'Chief Academy Fellow',
    minLevel: 45,
    maxLevel: 50,
    badgeClasses:
      'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B] dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/45',
    accentHex: '#F59E0B',
    description: 'Apex XP distinction across the AeroLearn engineering curriculum.',
  },
];

/**
 * Cumulative XP required to reach a given level L (1..50).
 * Level 1 = 0 XP, Level 50 = 19,992 XP.
 */
export function getXpThresholdForLevel(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_STUDENT_XP_LEVEL, Math.floor(level)));
  const delta = clamped - 1;
  return Math.round(65 * delta + 7 * delta * delta);
}

export function getLevelMilestoneSpec(level: number): LevelMilestoneSpec {
  const found = LEVEL_MILESTONE_TIERS.find(
    (spec) => level >= spec.minLevel && level <= spec.maxLevel
  );
  return found ?? LEVEL_MILESTONE_TIERS[0];
}

export function evaluateStudentLevel(totalXp: number): StudentLevelInfo {
  const safeXp = Math.max(0, Math.round(totalXp));
  let level = 1;
  for (let l = MAX_STUDENT_XP_LEVEL; l >= 1; l--) {
    if (safeXp >= getXpThresholdForLevel(l)) {
      level = l;
      break;
    }
  }

  const isMaxLevel = level >= MAX_STUDENT_XP_LEVEL;
  const currentLevelFloorXp = getXpThresholdForLevel(level);
  const nextLevelXp = isMaxLevel
    ? getXpThresholdForLevel(MAX_STUDENT_XP_LEVEL)
    : getXpThresholdForLevel(level + 1);
  const xpIntoLevel = Math.max(0, safeXp - currentLevelFloorXp);
  const xpNeededForLevel = isMaxLevel ? 1 : Math.max(1, nextLevelXp - currentLevelFloorXp);
  const xpToNextLevel = isMaxLevel ? 0 : Math.max(0, nextLevelXp - safeXp);
  const progressPct = isMaxLevel
    ? 100
    : Math.min(100, Math.max(0, Math.round((xpIntoLevel / xpNeededForLevel) * 100)));

  const tierSpec = getLevelMilestoneSpec(level);
  const nextTier = LEVEL_MILESTONE_TIERS.find((t) => t.minLevel > level) ?? null;
  const nextMilestoneTier = nextTier
    ? {
        level: nextTier.minLevel,
        tierName: nextTier.tierName,
        xpRemaining: Math.max(0, getXpThresholdForLevel(nextTier.minLevel) - safeXp),
      }
    : null;

  return {
    level,
    maxLevel: MAX_STUDENT_XP_LEVEL,
    isMaxLevel,
    tier: tierSpec.tier,
    tierName: tierSpec.tierName,
    tierBadgeClasses: tierSpec.badgeClasses,
    tierDescription: tierSpec.description,
    totalXp: safeXp,
    currentLevelFloorXp,
    nextLevelXp,
    xpIntoLevel,
    xpNeededForLevel,
    xpToNextLevel,
    progressPct,
    nextMilestoneTier,
  };
}

export function toLocalDayKey(input: Date | string = new Date()): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function toLocalIsoWeekKey(input: Date | string = new Date()): string {
  const src = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(src.getTime())) return toLocalIsoWeekKey(new Date());
  const d = new Date(src.getFullYear(), src.getMonth(), src.getDate());
  const dayNum = d.getDay() || 7;
  d.setDate(d.getDate() + 4 - dayNum);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getPeriodCountdowns(now: Date = new Date()): {
  dailyCountdownLabel: string;
  weeklyCountdownLabel: string;
} {
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
  const dailyDiffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const dailyHrs = Math.floor(dailyDiffMs / 3600000);
  const dailyMins = Math.floor((dailyDiffMs % 3600000) / 60000);

  const dayOfWeek = now.getDay() || 7; // Mon = 1 .. Sun = 7
  const daysUntilNextMon = 8 - dayOfWeek;
  const nextMonday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilNextMon,
    0,
    0,
    0
  );
  const weeklyDiffMs = Math.max(0, nextMonday.getTime() - now.getTime());
  const weeklyDays = Math.floor(weeklyDiffMs / 86400000);
  const weeklyHrs = Math.floor((weeklyDiffMs % 86400000) / 3600000);

  return {
    dailyCountdownLabel: `${dailyHrs}h ${dailyMins}m`,
    weeklyCountdownLabel: `${weeklyDays}d ${weeklyHrs}h`,
  };
}

interface ChallengeCatalogTemplate {
  id: string;
  frequency: ChallengeFrequency;
  title: string;
  description: string;
  actionType: ChallengeStatus['actionType'];
  targetView: ChallengeStatus['targetView'];
  actionLabel: string;
  target: number;
  xpReward: number;
}

export const DAILY_CHALLENGE_POOL: ChallengeCatalogTemplate[] = [
  {
    id: 'daily-flight-checkin',
    frequency: 'daily',
    title: 'Flight Line Daily Check-In',
    description: 'Log your daily study check-in or complete any verified academy activity today.',
    actionType: 'checkin',
    targetView: 'dashboard',
    actionLabel: 'Check In',
    target: 1,
    xpReward: 50,
  },
  {
    id: 'daily-quiz-sortie',
    frequency: 'daily',
    title: 'Diagnostic Quiz Sortie',
    description: 'Complete 1 graded assessment in the Quiz Centre today.',
    actionType: 'quiz',
    targetView: 'quiz-centre',
    actionLabel: 'Open Quizzes',
    target: 1,
    xpReward: 90,
  },
  {
    id: 'daily-problem-sprint',
    frequency: 'daily',
    title: 'Engineering Calculation Sprint',
    description: 'Solve 2 engineering calculation problems correctly today.',
    actionType: 'problem',
    targetView: 'problem-solving',
    actionLabel: 'Solve Problems',
    target: 2,
    xpReward: 85,
  },
  {
    id: 'daily-chapter-briefing',
    frequency: 'daily',
    title: 'Syllabus Briefing Completion',
    description: 'Mark 1 engineering syllabus chapter complete in Chapter Notes today.',
    actionType: 'chapter',
    targetView: 'chapter-notes',
    actionLabel: 'Read Notes',
    target: 1,
    xpReward: 80,
  },
  {
    id: 'daily-borescope-check',
    frequency: 'daily',
    title: 'Hangar Inspection Walkaround',
    description: 'Submit 1 simulated engine inspection report today.',
    actionType: 'inspection',
    targetView: 'engine-inspection',
    actionLabel: 'Run Inspection',
    target: 1,
    xpReward: 100,
  },
];

export const WEEKLY_CHALLENGE_POOL: ChallengeCatalogTemplate[] = [
  {
    id: 'weekly-multi-module',
    frequency: 'weekly',
    title: 'Multi-Module Wingman',
    description: 'Engage across 3 distinct modules this week (Chapters, Quizzes, Problems, Inspections).',
    actionType: 'distinct_modules',
    targetView: 'dashboard',
    actionLabel: 'Explore Modules',
    target: 3,
    xpReward: 180,
  },
  {
    id: 'weekly-quiz-mastery',
    frequency: 'weekly',
    title: 'Weekly Assessment Trio',
    description: 'Complete 3 graded quizzes in Quiz Centre during this calendar week.',
    actionType: 'quiz',
    targetView: 'quiz-centre',
    actionLabel: 'Go to Quizzes',
    target: 3,
    xpReward: 220,
  },
  {
    id: 'weekly-xp-target',
    frequency: 'weekly',
    title: 'Weekly Propulsion Quota',
    description: 'Earn 300+ XP from verified learning activities during this week.',
    actionType: 'weekly_xp',
    targetView: 'my-progress',
    actionLabel: 'Track Progress',
    target: 300,
    xpReward: 200,
  },
  {
    id: 'weekly-lab-specialist',
    frequency: 'weekly',
    title: 'Workshop & Diagnostics Drill',
    description: 'Solve 4 engineering calculations AND log 1 engine inspection this week.',
    actionType: 'lab_specialist',
    targetView: 'problem-solving',
    actionLabel: 'Open Calculations',
    target: 5,
    xpReward: 240,
  },
];

const CHALLENGE_BY_ID = new Map<string, ChallengeCatalogTemplate>(
  [...DAILY_CHALLENGE_POOL, ...WEEKLY_CHALLENGE_POOL].map((c) => [c.id, c])
);

function stableSeed(text: string): number {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function selectDailyTemplates(dayKey: string): ChallengeCatalogTemplate[] {
  const seed = stableSeed(dayKey);
  const checkin = DAILY_CHALLENGE_POOL[0];
  const primaryA = DAILY_CHALLENGE_POOL[1 + (seed % 2)]; // quiz or problem
  const primaryB = DAILY_CHALLENGE_POOL[3 + ((seed >> 2) % 2)]; // chapter or inspection
  return [checkin, primaryA, primaryB];
}

function selectWeeklyTemplates(weekKey: string): ChallengeCatalogTemplate[] {
  const seed = stableSeed(weekKey);
  const first = WEEKLY_CHALLENGE_POOL[0];
  const second = WEEKLY_CHALLENGE_POOL[1 + (seed % 2)];
  const third = WEEKLY_CHALLENGE_POOL[3];
  return [first, second, third];
}

export function buildRemedialExerciseKey(topic: string, question: string): string {
  const normTopic = topic.trim().toLowerCase().replace(/\s+/g, ' ');
  const normQuestion = question.trim().toLowerCase().replace(/\s+/g, ' ');
  const combined = `${normTopic}::${normQuestion}`;
  let hash = 2166136261;
  for (let i = 0; i < combined.length; i++) {
    hash ^= combined.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `rem_${(hash >>> 0).toString(16)}`;
}

function sanitizeRemedialExerciseRecords(raw: unknown): RemedialExerciseRecord[] {
  if (!Array.isArray(raw)) return [];
  const dedup = new Map<string, RemedialExerciseRecord>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<RemedialExerciseRecord>;
    if (typeof obj.topic !== 'string' || typeof obj.question !== 'string') continue;
    const canonicalKey =
      typeof obj.key === 'string' && obj.key.trim().length > 0
        ? obj.key.trim()
        : buildRemedialExerciseKey(obj.topic, obj.question);
    if (dedup.has(canonicalKey)) continue;
    dedup.set(canonicalKey, {
      key: canonicalKey,
      exerciseId:
        typeof obj.exerciseId === 'string' && obj.exerciseId.trim().length > 0
          ? obj.exerciseId.trim()
          : canonicalKey,
      topic: obj.topic.trim(),
      question: obj.question.trim(),
      xpAwarded: REMEDIAL_EXERCISE_XP_REWARD,
      solvedAt: typeof obj.solvedAt === 'string' ? obj.solvedAt : new Date().toISOString(),
    });
  }
  return Array.from(dedup.values());
}

export function createEmptyGamificationLedger(): UserGamificationLedger {
  return {
    claimedChallengeRecords: [],
    chapterCompletedAt: {},
    checkinDates: [],
    achievementUnlockedAt: {},
    powerplantGameRecords: {},
    remedialExerciseRecords: [],
  };
}

function sanitizePowerplantGameRecords(
  raw: unknown
): Partial<Record<PowerplantGameId, PowerplantGameRecord>> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Partial<Record<PowerplantGameId, PowerplantGameRecord>> = {};
  const allowedIds: PowerplantGameId[] = [
    'cycle-builder',
    'build-the-engine',
    'oil-journey',
    'engine-type-sorter',
    'start-up-simulator',
    'fire-emergency-mission',
    'fault-detective',
  ];
  for (const id of allowedIds) {
    const entry = (raw as Record<string, unknown>)[id];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Partial<PowerplantGameRecord>;
    const canonicalReward = POWERPLANT_GAME_XP_REWARDS[id];
    const completed = Boolean(obj.completed);
    const rewardClaimed = completed && Boolean(obj.rewardClaimed);
    result[id] = {
      gameId: id,
      attempts: typeof obj.attempts === 'number' && obj.attempts >= 0 ? Math.floor(obj.attempts) : 0,
      completed,
      bestScore:
        typeof obj.bestScore === 'number'
          ? Math.max(0, Math.min(100, Math.round(obj.bestScore)))
          : 0,
      lastScore:
        typeof obj.lastScore === 'number'
          ? Math.max(0, Math.min(100, Math.round(obj.lastScore)))
          : 0,
      firstCompletedAt: typeof obj.firstCompletedAt === 'string' ? obj.firstCompletedAt : undefined,
      lastPlayedAt:
        typeof obj.lastPlayedAt === 'string' ? obj.lastPlayedAt : new Date().toISOString(),
      rewardClaimed,
      awardedXp: rewardClaimed ? canonicalReward : 0,
    };
  }
  return result;
}

export function loadGamificationLedger(uid: string): UserGamificationLedger {
  if (typeof window === 'undefined' || !uid) return createEmptyGamificationLedger();
  try {
    const raw = window.localStorage.getItem(`aerolearn_gamification_v1_${uid}`);
    if (!raw) return createEmptyGamificationLedger();
    const parsed = JSON.parse(raw) as Partial<UserGamificationLedger>;
    const validClaims: ClaimedChallengeRecord[] = Array.isArray(parsed.claimedChallengeRecords)
      ? parsed.claimedChallengeRecords
          .filter(
            (r): r is ClaimedChallengeRecord =>
              Boolean(
                r &&
                  typeof r.key === 'string' &&
                  typeof r.challengeId === 'string' &&
                  typeof r.periodKey === 'string' &&
                  typeof r.claimedAt === 'string'
              )
          )
          .map((r) => {
            const tpl = CHALLENGE_BY_ID.get(r.challengeId);
            return {
              ...r,
              xpReward: tpl ? tpl.xpReward : 0,
            };
          })
          .filter((r) => r.xpReward > 0)
      : [];

    return {
      claimedChallengeRecords: validClaims,
      chapterCompletedAt:
        parsed.chapterCompletedAt && typeof parsed.chapterCompletedAt === 'object'
          ? parsed.chapterCompletedAt
          : {},
      checkinDates: Array.isArray(parsed.checkinDates)
        ? Array.from(
            new Set(parsed.checkinDates.filter((d): d is string => typeof d === 'string'))
          )
        : [],
      achievementUnlockedAt:
        parsed.achievementUnlockedAt && typeof parsed.achievementUnlockedAt === 'object'
          ? parsed.achievementUnlockedAt
          : {},
      powerplantGameRecords: sanitizePowerplantGameRecords(parsed.powerplantGameRecords),
      remedialExerciseRecords: sanitizeRemedialExerciseRecords(parsed.remedialExerciseRecords),
    };
  } catch {
    return createEmptyGamificationLedger();
  }
}

export function recordRemedialExerciseResult(
  ledger: UserGamificationLedger,
  submission: RemedialExerciseSubmission,
  now: Date = new Date()
): {
  nextLedger: UserGamificationLedger;
  record: RemedialExerciseRecord | null;
  newlyAwardedXp: number;
  alreadyClaimed: boolean;
  exerciseKey: string;
} {
  const canonicalKey =
    submission.exerciseKey && submission.exerciseKey.trim().length > 0
      ? submission.exerciseKey.trim()
      : buildRemedialExerciseKey(submission.topic, submission.question);
  const existingRecords = sanitizeRemedialExerciseRecords(ledger.remedialExerciseRecords);
  const already = existingRecords.find((r) => r.key === canonicalKey);

  if (!submission.isCorrect) {
    return {
      nextLedger: ledger,
      record: already ?? null,
      newlyAwardedXp: 0,
      alreadyClaimed: Boolean(already),
      exerciseKey: canonicalKey,
    };
  }

  if (already) {
    return {
      nextLedger: ledger,
      record: already,
      newlyAwardedXp: 0,
      alreadyClaimed: true,
      exerciseKey: canonicalKey,
    };
  }

  const newRecord: RemedialExerciseRecord = {
    key: canonicalKey,
    exerciseId: submission.exerciseId.trim() || canonicalKey,
    topic: submission.topic.trim() || 'Propulsion Diagnostics',
    question: submission.question.trim(),
    xpAwarded: REMEDIAL_EXERCISE_XP_REWARD,
    solvedAt: now.toISOString(),
  };

  return {
    nextLedger: {
      ...ledger,
      remedialExerciseRecords: [...existingRecords, newRecord],
    },
    record: newRecord,
    newlyAwardedXp: REMEDIAL_EXERCISE_XP_REWARD,
    alreadyClaimed: false,
    exerciseKey: canonicalKey,
  };
}

export function recordPowerplantGameResult(
  ledger: UserGamificationLedger,
  params: {
    gameId: PowerplantGameId;
    score: number;
    passed: boolean;
    now?: Date;
  }
): {
  nextLedger: UserGamificationLedger;
  record: PowerplantGameRecord;
  newlyAwardedXp: number;
  isFirstCompletion: boolean;
} {
  const safeScore = Math.max(0, Math.min(100, Math.round(params.score)));
  const nowIso = (params.now ?? new Date()).toISOString();
  const prevRecords = sanitizePowerplantGameRecords(ledger.powerplantGameRecords);
  const existing = prevRecords[params.gameId];
  const canonicalReward = POWERPLANT_GAME_XP_REWARDS[params.gameId];

  const alreadyRewarded = Boolean(existing?.rewardClaimed);
  const completedNow = Boolean(existing?.completed) || params.passed;
  const shouldGrantFirstReward = params.passed && !alreadyRewarded;
  const newlyAwardedXp = shouldGrantFirstReward ? canonicalReward : 0;

  const updatedRecord: PowerplantGameRecord = {
    gameId: params.gameId,
    attempts: (existing?.attempts ?? 0) + 1,
    completed: completedNow,
    bestScore: Math.max(existing?.bestScore ?? 0, safeScore),
    lastScore: safeScore,
    firstCompletedAt:
      existing?.firstCompletedAt ?? (params.passed ? nowIso : undefined),
    lastPlayedAt: nowIso,
    rewardClaimed: alreadyRewarded || shouldGrantFirstReward,
    awardedXp: alreadyRewarded || shouldGrantFirstReward ? canonicalReward : 0,
  };

  const nextLedger: UserGamificationLedger = {
    ...ledger,
    powerplantGameRecords: {
      ...prevRecords,
      [params.gameId]: updatedRecord,
    },
  };

  return {
    nextLedger,
    record: updatedRecord,
    newlyAwardedXp,
    isFirstCompletion: shouldGrantFirstReward,
  };
}

export function saveGamificationLedger(uid: string, ledger: UserGamificationLedger): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(`aerolearn_gamification_v1_${uid}`, JSON.stringify(ledger));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function getChallengeClaimKey(periodKey: string, challengeId: string): string {
  return `${periodKey}::${challengeId}`;
}

export function canClaimChallengeReward(
  challenge: ChallengeStatus,
  ledger: UserGamificationLedger
): boolean {
  if (!challenge.completed || challenge.claimed) return false;
  const key = getChallengeClaimKey(challenge.periodKey, challenge.id);
  return !ledger.claimedChallengeRecords.some((r) => r.key === key);
}

export function computeGamificationSnapshot(params: {
  profile: UserProfile;
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  inspectionReports: InspectionReport[];
  ledger: UserGamificationLedger;
  checkedInToday?: boolean;
  now?: Date;
}): GamificationSnapshot {
  const {
    profile,
    quizAttempts,
    problemAttempts,
    inspectionReports,
    ledger,
    checkedInToday = false,
    now = new Date(),
  } = params;

  const dailyPeriodKey = toLocalDayKey(now);
  const weeklyPeriodKey = toLocalIsoWeekKey(now);
  const currentMonthPrefix = dailyPeriodKey.slice(0, 7);
  const { dailyCountdownLabel, weeklyCountdownLabel } = getPeriodCountdowns(now);

  const baseStats = computeUserStats(
    quizAttempts,
    problemAttempts,
    inspectionReports,
    profile.completedChapters,
    profile.streakDays
  );

  // Deduplicated validated claimed challenge rewards
  const uniqueClaimsMap = new Map<string, ClaimedChallengeRecord>();
  for (const rec of ledger.claimedChallengeRecords) {
    const tpl = CHALLENGE_BY_ID.get(rec.challengeId);
    if (!tpl) continue;
    if (!uniqueClaimsMap.has(rec.key)) {
      uniqueClaimsMap.set(rec.key, {
        ...rec,
        xpReward: tpl.xpReward,
      });
    }
  }
  const challengeBonusXp = Array.from(uniqueClaimsMap.values()).reduce(
    (sum, rec) => sum + rec.xpReward,
    0
  );

  // Filter verified activities and enforce anti-farming deltas chronologically
  const sortedQuizzes = [...quizAttempts].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );
  const sortedProblems = [...problemAttempts].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );
  const sortedInspections = [...inspectionReports].sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt)
  );

  const correctProblems = sortedProblems.filter((p) => p.isCorrect);

  // Deduplicated activity deltas for weekly/monthly XP and honest event feed
  const runningBestQuizScore = new Map<string, number>();
  const quizXpDeltas: { qa: QuizAttempt; deltaXp: number }[] = [];
  for (const qa of sortedQuizzes) {
    const qKey = qa.quizId || qa.id || qa.quizTitle;
    const prevBest = runningBestQuizScore.get(qKey) ?? 0;
    const deltaMarks = Math.max(0, qa.score - prevBest);
    if (qa.score > prevBest) {
      runningBestQuizScore.set(qKey, qa.score);
    }
    quizXpDeltas.push({ qa, deltaXp: deltaMarks * 3 });
  }

  const seenSolvedProblemIds = new Set<string>();
  const firstSolvedProblems: ProblemAttempt[] = [];
  for (const pa of correctProblems) {
    const pid = pa.problemId || pa.id;
    if (!seenSolvedProblemIds.has(pid)) {
      seenSolvedProblemIds.add(pid);
      firstSolvedProblems.push(pa);
    }
  }

  const runningBestInspectionMarks = new Map<string, number>();
  const inspectionXpDeltas: { rep: InspectionReport; deltaXp: number }[] = [];
  const bestUniqueInspectionsMap = new Map<string, InspectionReport>();
  for (const rep of sortedInspections) {
    const cKey = getInspectionCaseKey(rep) || rep.id;
    const prevBest = runningBestInspectionMarks.get(cKey) ?? 0;
    const deltaMarks = Math.max(0, rep.marksAwarded - prevBest);
    if (rep.marksAwarded > prevBest) {
      runningBestInspectionMarks.set(cKey, rep.marksAwarded);
    }
    const existingBest = bestUniqueInspectionsMap.get(cKey);
    if (!existingBest || rep.marksAwarded > existingBest.marksAwarded) {
      bestUniqueInspectionsMap.set(cKey, rep);
    }
    inspectionXpDeltas.push({ rep, deltaXp: deltaMarks * 2 });
  }
  const uniqueBestInspections = Array.from(bestUniqueInspectionsMap.values());

  // Unique completions per period prevent farming daily/weekly challenge counts
  const todayUniqueQuizIds = new Set(
    sortedQuizzes
      .filter((q) => toLocalDayKey(q.createdAt) === dailyPeriodKey)
      .map((q) => q.quizId || q.id)
  );
  const todayUniqueProblemIds = new Set(
    firstSolvedProblems
      .filter((p) => toLocalDayKey(p.createdAt) === dailyPeriodKey)
      .map((p) => p.problemId || p.id)
  );
  const todayUniqueInspectionCases = new Set(
    sortedInspections
      .filter((r) => toLocalDayKey(r.createdAt) === dailyPeriodKey)
      .map((r) => getInspectionCaseKey(r) || r.id)
  );

  const uniqueCompletedChaptersSet = new Set(profile.completedChapters);
  const uniqueCompletedChapterCount = uniqueCompletedChaptersSet.size;
  const uniqueCompletedChapterList = Array.from(uniqueCompletedChaptersSet);

  const todayCompletedChapters = Object.entries(ledger.chapterCompletedAt).filter(
    ([chapterId, ts]) =>
      uniqueCompletedChaptersSet.has(chapterId) && toLocalDayKey(ts) === dailyPeriodKey
  );

  const sanitizedGameRecords = sanitizePowerplantGameRecords(ledger.powerplantGameRecords);
  const validatedGameRecordsList = Object.values(sanitizedGameRecords).filter(
    (rec): rec is PowerplantGameRecord => Boolean(rec)
  );
  const powerplantGameBonusXp = validatedGameRecordsList.reduce(
    (sum, rec) => sum + (rec.completed && rec.rewardClaimed ? POWERPLANT_GAME_XP_REWARDS[rec.gameId] : 0),
    0
  );

  const sanitizedRemedialRecords = sanitizeRemedialExerciseRecords(ledger.remedialExerciseRecords);
  const remedialBonusXp = sanitizedRemedialRecords.reduce(
    (sum, rec) => sum + rec.xpAwarded,
    0
  );

  const todayPowerplantGames = validatedGameRecordsList.filter(
    (rec) =>
      rec.completed &&
      rec.rewardClaimed &&
      rec.firstCompletedAt &&
      toLocalDayKey(rec.firstCompletedAt) === dailyPeriodKey
  );
  const todayRemedialRecords = sanitizedRemedialRecords.filter(
    (rec) => toLocalDayKey(rec.solvedAt) === dailyPeriodKey
  );

  const uniqueCheckinDays = Array.from(
    new Set(ledger.checkinDates.map((d) => toLocalDayKey(d)))
  );

  const hasTodayCheckin =
    checkedInToday ||
    uniqueCheckinDays.includes(dailyPeriodKey) ||
    todayUniqueQuizIds.size > 0 ||
    todayUniqueProblemIds.size > 0 ||
    todayUniqueInspectionCases.size > 0 ||
    todayCompletedChapters.length > 0 ||
    todayPowerplantGames.length > 0 ||
    todayRemedialRecords.length > 0;

  const weekUniqueQuizIds = new Set(
    sortedQuizzes
      .filter((q) => toLocalIsoWeekKey(q.createdAt) === weeklyPeriodKey)
      .map((q) => q.quizId || q.id)
  );
  const weekUniqueProblemIds = new Set(
    firstSolvedProblems
      .filter((p) => toLocalIsoWeekKey(p.createdAt) === weeklyPeriodKey)
      .map((p) => p.problemId || p.id)
  );
  const weekUniqueInspectionCases = new Set(
    sortedInspections
      .filter((r) => toLocalIsoWeekKey(r.createdAt) === weeklyPeriodKey)
      .map((r) => getInspectionCaseKey(r) || r.id)
  );
  const weekCompletedChapters = Object.entries(ledger.chapterCompletedAt).filter(
    ([chapterId, ts]) =>
      uniqueCompletedChaptersSet.has(chapterId) && toLocalIsoWeekKey(ts) === weeklyPeriodKey
  );
  const weekPowerplantGames = validatedGameRecordsList.filter(
    (rec) =>
      rec.completed &&
      rec.rewardClaimed &&
      rec.firstCompletedAt &&
      toLocalIsoWeekKey(rec.firstCompletedAt) === weeklyPeriodKey
  );
  const weekRemedialRecords = sanitizedRemedialRecords.filter(
    (rec) => toLocalIsoWeekKey(rec.solvedAt) === weeklyPeriodKey
  );

  const weekDistinctModules =
    (weekUniqueQuizIds.size > 0 ? 1 : 0) +
    (weekUniqueProblemIds.size > 0 ? 1 : 0) +
    (weekUniqueInspectionCases.size > 0 ? 1 : 0) +
    (weekCompletedChapters.length > 0 ? 1 : 0) +
    (weekPowerplantGames.length > 0 ? 1 : 0) +
    (weekRemedialRecords.length > 0 ? 1 : 0);

  const weekActivityXp =
    weekCompletedChapters.length * 120 +
    quizXpDeltas
      .filter((d) => d.deltaXp > 0 && toLocalIsoWeekKey(d.qa.createdAt) === weeklyPeriodKey)
      .reduce((acc, d) => acc + d.deltaXp, 0) +
    firstSolvedProblems.filter((p) => toLocalIsoWeekKey(p.createdAt) === weeklyPeriodKey).length *
      45 +
    inspectionXpDeltas
      .filter((d) => d.deltaXp > 0 && toLocalIsoWeekKey(d.rep.createdAt) === weeklyPeriodKey)
      .reduce((acc, d) => acc + d.deltaXp, 0) +
    uniqueCheckinDays.filter((d) => toLocalIsoWeekKey(d) === weeklyPeriodKey).length * 25 +
    Array.from(uniqueClaimsMap.values())
      .filter((r) => toLocalIsoWeekKey(r.claimedAt) === weeklyPeriodKey)
      .reduce((acc, r) => acc + r.xpReward, 0) +
    weekPowerplantGames.reduce((acc, rec) => acc + POWERPLANT_GAME_XP_REWARDS[rec.gameId], 0) +
    weekRemedialRecords.reduce((acc, rec) => acc + rec.xpAwarded, 0);

  const monthActivityXp =
    Object.entries(ledger.chapterCompletedAt).filter(
      ([chId, ts]) =>
        uniqueCompletedChaptersSet.has(chId) && toLocalDayKey(ts).startsWith(currentMonthPrefix)
    ).length *
      120 +
    quizXpDeltas
      .filter((d) => d.deltaXp > 0 && toLocalDayKey(d.qa.createdAt).startsWith(currentMonthPrefix))
      .reduce((acc, d) => acc + d.deltaXp, 0) +
    firstSolvedProblems.filter((p) => toLocalDayKey(p.createdAt).startsWith(currentMonthPrefix))
      .length *
      45 +
    inspectionXpDeltas
      .filter(
        (d) => d.deltaXp > 0 && toLocalDayKey(d.rep.createdAt).startsWith(currentMonthPrefix)
      )
      .reduce((acc, d) => acc + d.deltaXp, 0) +
    uniqueCheckinDays.filter((d) => d.startsWith(currentMonthPrefix)).length * 25 +
    Array.from(uniqueClaimsMap.values())
      .filter((r) => toLocalDayKey(r.claimedAt).startsWith(currentMonthPrefix))
      .reduce((acc, r) => acc + r.xpReward, 0) +
    validatedGameRecordsList
      .filter(
        (rec) =>
          rec.completed &&
          rec.rewardClaimed &&
          rec.firstCompletedAt &&
          toLocalDayKey(rec.firstCompletedAt).startsWith(currentMonthPrefix)
      )
      .reduce((acc, rec) => acc + POWERPLANT_GAME_XP_REWARDS[rec.gameId], 0) +
    sanitizedRemedialRecords
      .filter((rec) => toLocalDayKey(rec.solvedAt).startsWith(currentMonthPrefix))
      .reduce((acc, rec) => acc + rec.xpAwarded, 0);

  const evaluateTemplate = (
    tpl: ChallengeCatalogTemplate,
    periodKey: string
  ): ChallengeStatus => {
    let current = 0;
    if (tpl.actionType === 'checkin') current = hasTodayCheckin ? 1 : 0;
    else if (tpl.actionType === 'chapter') current = todayCompletedChapters.length;
    else if (tpl.actionType === 'quiz')
      current = tpl.frequency === 'daily' ? todayUniqueQuizIds.size : weekUniqueQuizIds.size;
    else if (tpl.actionType === 'problem') current = todayUniqueProblemIds.size;
    else if (tpl.actionType === 'inspection') current = todayUniqueInspectionCases.size;
    else if (tpl.actionType === 'distinct_modules') current = weekDistinctModules;
    else if (tpl.actionType === 'weekly_xp') current = weekActivityXp;
    else if (tpl.actionType === 'lab_specialist') {
      current =
        Math.min(4, weekUniqueProblemIds.size) + Math.min(1, weekUniqueInspectionCases.size);
    }

    const cappedCurrent = Math.min(tpl.target, current);
    const completed = current >= tpl.target;
    const claimRec = uniqueClaimsMap.get(getChallengeClaimKey(periodKey, tpl.id));

    return {
      ...tpl,
      periodKey,
      current: cappedCurrent,
      progressPct: Math.min(100, Math.round((cappedCurrent / Math.max(1, tpl.target)) * 100)),
      completed,
      claimed: Boolean(claimRec),
      claimedAt: claimRec?.claimedAt,
    };
  };

  const dailyChallenges = selectDailyTemplates(dailyPeriodKey).map((t) =>
    evaluateTemplate(t, dailyPeriodKey)
  );
  const weeklyChallenges = selectWeeklyTemplates(weeklyPeriodKey).map((t) =>
    evaluateTemplate(t, weeklyPeriodKey)
  );

  // --- Achievement Evaluation (13 verifiable achievements; preserves all 7 existing) ---
  const firstPerfectQuiz = sortedQuizzes.find((q) => q.percentage === 100);
  const inspectionAvg =
    uniqueBestInspections.length > 0
      ? Math.round(
          uniqueBestInspections.reduce((s, r) => s + r.marksAwarded, 0) /
            uniqueBestInspections.length
        )
      : 0;

  const coreAchievements: AchievementStatus[] = [
    {
      id: 'quiz-master',
      title: 'Quiz Master',
      description: 'Complete at least 3 graded aviation engineering quizzes.',
      requirementLabel: 'Complete 3 quizzes',
      category: 'academics',
      tier: 'silver',
      xpReward: 90,
      unlocked: baseStats.quizzesCompleted >= 3,
      progressCurrent: Math.min(3, baseStats.quizzesCompleted),
      progressTarget: 3,
      progressPct: Math.min(100, Math.round((baseStats.quizzesCompleted / 3) * 100)),
      unlockedAt:
        baseStats.quizzesCompleted >= 3
          ? sortedQuizzes[2]?.createdAt || ledger.achievementUnlockedAt['quiz-master']
          : undefined,
      isLegacyBadge: true,
    },
    {
      id: 'perfect-score',
      title: 'Perfect Score',
      description: 'Achieve 100% accuracy on any graded syllabus assessment.',
      requirementLabel: 'Score 100% on a quiz',
      category: 'academics',
      tier: 'platinum',
      xpReward: 120,
      unlocked: Boolean(firstPerfectQuiz),
      progressCurrent: firstPerfectQuiz ? 1 : 0,
      progressTarget: 1,
      progressPct: firstPerfectQuiz ? 100 : 0,
      unlockedAt:
        firstPerfectQuiz?.createdAt || ledger.achievementUnlockedAt['perfect-score'],
      isLegacyBadge: true,
    },
    {
      id: 'problem-solver',
      title: 'Problem Solver',
      description: 'Verify 3 engineering calculations correctly across propulsion or structures.',
      requirementLabel: 'Solve 3 engineering problems',
      category: 'practice',
      tier: 'silver',
      xpReward: 90,
      unlocked: baseStats.problemsSolved >= 3,
      progressCurrent: Math.min(3, baseStats.problemsSolved),
      progressTarget: 3,
      progressPct: Math.min(100, Math.round((baseStats.problemsSolved / 3) * 100)),
      unlockedAt:
        baseStats.problemsSolved >= 3
          ? firstSolvedProblems[2]?.createdAt || ledger.achievementUnlockedAt['problem-solver']
          : undefined,
      isLegacyBadge: true,
    },
    {
      id: 'inspection-specialist',
      title: 'Inspection Specialist',
      description: 'Submit 2 complete aircraft engine inspection diagnostic logs.',
      requirementLabel: 'Log 2 engine inspections',
      category: 'diagnostics',
      tier: 'gold',
      xpReward: 110,
      unlocked: baseStats.inspectionsCompleted >= 2,
      progressCurrent: Math.min(2, baseStats.inspectionsCompleted),
      progressTarget: 2,
      progressPct: Math.min(100, Math.round((baseStats.inspectionsCompleted / 2) * 100)),
      unlockedAt:
        baseStats.inspectionsCompleted >= 2
          ? sortedInspections[1]?.createdAt ||
            ledger.achievementUnlockedAt['inspection-specialist']
          : undefined,
      isLegacyBadge: true,
    },
    {
      id: 'consistent-learner',
      title: 'Consistent Learner',
      description: 'Maintain an active study streak for at least 5 consecutive days.',
      requirementLabel: 'Reach 5-day study streak',
      category: 'consistency',
      tier: 'bronze',
      xpReward: 75,
      unlocked: profile.streakDays >= 5,
      progressCurrent: Math.min(5, profile.streakDays),
      progressTarget: 5,
      progressPct: Math.min(100, Math.round((profile.streakDays / 5) * 100)),
      unlockedAt:
        profile.streakDays >= 5
          ? ledger.achievementUnlockedAt['consistent-learner']
          : undefined,
      isLegacyBadge: true,
    },
    {
      id: 'engine-expert',
      title: 'Engine Expert',
      description: 'Sustain an 85%+ quiz average across at least 2 graded quizzes.',
      requirementLabel: '85%+ average across 2+ quizzes',
      category: 'academics',
      tier: 'platinum',
      xpReward: 130,
      unlocked: baseStats.avgQuizScore >= 85 && baseStats.quizzesCompleted >= 2,
      progressCurrent:
        baseStats.quizzesCompleted >= 2 ? Math.min(85, baseStats.avgQuizScore) : baseStats.quizzesCompleted * 35,
      progressTarget: 85,
      progressPct:
        baseStats.quizzesCompleted >= 2
          ? Math.min(100, Math.round((baseStats.avgQuizScore / 85) * 100))
          : Math.min(60, baseStats.quizzesCompleted * 30),
      unlockedAt:
        baseStats.avgQuizScore >= 85 && baseStats.quizzesCompleted >= 2
          ? sortedQuizzes[sortedQuizzes.length - 1]?.createdAt ||
            ledger.achievementUnlockedAt['engine-expert']
          : undefined,
      isLegacyBadge: true,
    },
    // New verifiable aviation engineering achievements
    {
      id: 'first-flight-briefing',
      title: 'First Flight Briefing',
      description: 'Complete your first engineering chapter in Chapter Notes.',
      requirementLabel: 'Complete 1 chapter',
      category: 'academics',
      tier: 'bronze',
      xpReward: 50,
      unlocked: uniqueCompletedChapterCount >= 1,
      progressCurrent: Math.min(1, uniqueCompletedChapterCount),
      progressTarget: 1,
      progressPct: uniqueCompletedChapterCount >= 1 ? 100 : 0,
      unlockedAt:
        uniqueCompletedChapterCount >= 1
          ? ledger.chapterCompletedAt[uniqueCompletedChapterList[0]] ||
            ledger.achievementUnlockedAt['first-flight-briefing']
          : undefined,
      isLegacyBadge: false,
    },
    {
      id: 'airframe-scholar',
      title: 'Airframe & Propulsion Scholar',
      description: 'Complete 5 full curriculum chapters across aircraft engineering modules.',
      requirementLabel: 'Complete 5 chapters',
      category: 'academics',
      tier: 'gold',
      xpReward: 120,
      unlocked: uniqueCompletedChapterCount >= 5,
      progressCurrent: Math.min(5, uniqueCompletedChapterCount),
      progressTarget: 5,
      progressPct: Math.min(100, Math.round((uniqueCompletedChapterCount / 5) * 100)),
      unlockedAt:
        uniqueCompletedChapterCount >= 5
          ? ledger.achievementUnlockedAt['airframe-scholar']
          : undefined,
      isLegacyBadge: false,
    },
    {
      id: 'precision-calculator',
      title: 'Precision Calculator',
      description: 'Solve 10 engineering calculations accurately in Problem Solving.',
      requirementLabel: 'Solve 10 problems correctly',
      category: 'practice',
      tier: 'gold',
      xpReward: 110,
      unlocked: baseStats.problemsSolved >= 10,
      progressCurrent: Math.min(10, baseStats.problemsSolved),
      progressTarget: 10,
      progressPct: Math.min(100, Math.round((baseStats.problemsSolved / 10) * 100)),
      unlockedAt:
        baseStats.problemsSolved >= 10
          ? firstSolvedProblems[9]?.createdAt ||
            ledger.achievementUnlockedAt['precision-calculator']
          : undefined,
      isLegacyBadge: false,
    },
    {
      id: 'senior-inspector',
      title: 'Senior Flight Inspector',
      description: 'Log 4+ engine inspections while maintaining an 80%+ inspection score.',
      requirementLabel: '4+ inspections & 80%+ avg',
      category: 'diagnostics',
      tier: 'platinum',
      xpReward: 140,
      unlocked: baseStats.inspectionsCompleted >= 4 && inspectionAvg >= 80,
      progressCurrent: Math.min(4, baseStats.inspectionsCompleted),
      progressTarget: 4,
      progressPct: Math.min(100, Math.round((baseStats.inspectionsCompleted / 4) * 100)),
      unlockedAt:
        baseStats.inspectionsCompleted >= 4 && inspectionAvg >= 80
          ? sortedInspections[3]?.createdAt ||
            ledger.achievementUnlockedAt['senior-inspector']
          : undefined,
      isLegacyBadge: false,
    },
    {
      id: 'fortnight-discipline',
      title: 'Fortnight Hangar Discipline',
      description: 'Maintain daily engineering study cadence for 14 consecutive days.',
      requirementLabel: 'Reach 14-day study streak',
      category: 'consistency',
      tier: 'gold',
      xpReward: 120,
      unlocked: profile.streakDays >= 14,
      progressCurrent: Math.min(14, profile.streakDays),
      progressTarget: 14,
      progressPct: Math.min(100, Math.round((profile.streakDays / 14) * 100)),
      unlockedAt:
        profile.streakDays >= 14
          ? ledger.achievementUnlockedAt['fortnight-discipline']
          : undefined,
      isLegacyBadge: false,
    },
  ];

  const coreBonusXp = coreAchievements
    .filter((a) => a.unlocked)
    .reduce((sum, a) => sum + a.xpReward, 0);
  const xpBeforeXpBadges =
    baseStats.xp + challengeBonusXp + powerplantGameBonusXp + remedialBonusXp + coreBonusXp;

  const topEngineerUnlocked = xpBeforeXpBadges >= 1500;
  const topEngineerAchievement: AchievementStatus = {
    id: 'top-engineer',
    title: 'Top Engineer',
    description: 'Accumulate 1,500+ total Academy XP across verified engineering activities.',
    requirementLabel: 'Reach 1,500 Academy XP',
    category: 'academics',
    tier: 'gold',
    xpReward: 150,
    unlocked: topEngineerUnlocked,
    progressCurrent: Math.min(1500, xpBeforeXpBadges),
    progressTarget: 1500,
    progressPct: Math.min(100, Math.round((xpBeforeXpBadges / 1500) * 100)),
    unlockedAt: topEngineerUnlocked
      ? ledger.achievementUnlockedAt['top-engineer']
      : undefined,
    isLegacyBadge: true,
  };

  const xpAfterTopEngineer = xpBeforeXpBadges + (topEngineerUnlocked ? 150 : 0);
  const centurionTargetXp = getXpThresholdForLevel(15);
  const centurionUnlocked = evaluateStudentLevel(xpAfterTopEngineer).level >= 15;
  const centurionAchievement: AchievementStatus = {
    id: 'academy-centurion',
    title: 'Systems Specialist Tier',
    description: 'Reach Student XP Level 15 through sustained multi-module excellence.',
    requirementLabel: `Reach XP Level 15 (${centurionTargetXp.toLocaleString()} XP)`,
    category: 'academics',
    tier: 'diamond',
    xpReward: 200,
    unlocked: centurionUnlocked,
    progressCurrent: Math.min(centurionTargetXp, xpAfterTopEngineer),
    progressTarget: centurionTargetXp,
    progressPct: Math.min(100, Math.round((xpAfterTopEngineer / centurionTargetXp) * 100)),
    unlockedAt: centurionUnlocked
      ? ledger.achievementUnlockedAt['academy-centurion']
      : undefined,
    isLegacyBadge: false,
  };

  const achievements: AchievementStatus[] = [
    topEngineerAchievement,
    ...coreAchievements,
    centurionAchievement,
  ];

  const unlockedAchievements = achievements.filter((a) => a.unlocked);
  const achievementBonusXp = unlockedAchievements.reduce((sum, a) => sum + a.xpReward, 0);
  const totalXp =
    baseStats.xp +
    challengeBonusXp +
    achievementBonusXp +
    powerplantGameBonusXp +
    remedialBonusXp;
  const levelInfo = evaluateStudentLevel(totalXp);

  // Order recent unlocks by timestamp descending (unlocked with known timestamp first)
  const recentUnlocks = [...unlockedAchievements]
    .sort((a, b) => {
      if (a.unlockedAt && b.unlockedAt) return b.unlockedAt.localeCompare(a.unlockedAt);
      if (a.unlockedAt) return -1;
      if (b.unlockedAt) return 1;
      return b.xpReward - a.xpReward;
    })
    .slice(0, 4);

  // Closest locked achievement to completion
  const nextMilestoneAchievement =
    [...achievements]
      .filter((a) => !a.unlocked)
      .sort((a, b) => b.progressPct - a.progressPct)[0] ?? null;

  const unlockedBadgeTitles = unlockedAchievements.map((a) => a.title).slice(0, 25);

  // Recent XP Earning Activity Feed (real verified, deduplicated XP sources only)
  const events: XpActivityEvent[] = [];
  for (const { qa, deltaXp } of quizXpDeltas) {
    if (deltaXp > 0) {
      events.push({
        id: `xp-${qa.id}`,
        source: 'quiz',
        title: qa.quizTitle,
        detail: `Quiz scored ${qa.score}/${qa.totalMarks} (${qa.percentage}%)`,
        xpAmount: deltaXp,
        timestamp: qa.createdAt,
      });
    }
  }
  for (const pa of firstSolvedProblems) {
    events.push({
      id: `xp-${pa.id}`,
      source: 'problem',
      title: `${pa.category} Calculation`,
      detail: `${pa.difficulty} problem verified correct`,
      xpAmount: 45,
      timestamp: pa.createdAt,
    });
  }
  for (const { rep, deltaXp } of inspectionXpDeltas) {
    if (deltaXp > 0) {
      events.push({
        id: `xp-${rep.id}`,
        source: 'inspection',
        title: `Inspection: ${rep.engineModel}`,
        detail: `${rep.defectsIdentified} defects logged (${rep.marksAwarded}%)`,
        xpAmount: deltaXp,
        timestamp: rep.createdAt,
      });
    }
  }
  for (const [chapterId, ts] of Object.entries(ledger.chapterCompletedAt)) {
    if (uniqueCompletedChaptersSet.has(chapterId)) {
      events.push({
        id: `xp-ch-${chapterId}`,
        source: 'chapter',
        title: `Completed Chapter ${chapterId.toUpperCase()}`,
        detail: 'Syllabus reading mastery verified',
        xpAmount: 120,
        timestamp: ts,
      });
    }
  }
  for (const claim of uniqueClaimsMap.values()) {
    events.push({
      id: `xp-clm-${claim.key}`,
      source: 'challenge',
      title: `Challenge: ${claim.title}`,
      detail: `${claim.periodKey} mission reward claimed`,
      xpAmount: claim.xpReward,
      timestamp: claim.claimedAt,
    });
  }
  for (const ach of unlockedAchievements) {
    if (ach.unlockedAt) {
      events.push({
        id: `xp-ach-${ach.id}`,
        source: 'achievement',
        title: `Achievement: ${ach.title}`,
        detail: `${ach.tier.toUpperCase()} badge unlocked`,
        xpAmount: ach.xpReward,
        timestamp: ach.unlockedAt,
      });
    }
  }
  for (const gameRec of validatedGameRecordsList) {
    if (gameRec.completed && gameRec.rewardClaimed && gameRec.firstCompletedAt) {
      events.push({
        id: `xp-pp-${gameRec.gameId}`,
        source: 'powerplant_game',
        title: POWERPLANT_GAME_TITLES[gameRec.gameId],
        detail: `First completion reward · Best score ${gameRec.bestScore}%`,
        xpAmount: POWERPLANT_GAME_XP_REWARDS[gameRec.gameId],
        timestamp: gameRec.firstCompletedAt,
      });
    }
  }
  for (const rem of sanitizedRemedialRecords) {
    events.push({
      id: `xp-rem-${rem.key}`,
      source: 'remedial',
      title: `AI Remedial: ${rem.topic}`,
      detail: 'Targeted remedial exercise solved',
      xpAmount: rem.xpAwarded,
      timestamp: rem.solvedAt,
    });
  }

  const recentXpEvents = events
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 12);

  // Strictly evidence-based Weekly / Monthly XP (zero proportional floors or fabricated history),
  // clamped so 0 <= weeklyXp <= monthlyXp <= totalXp always satisfies Firestore rules.
  const monthlyXp = Math.min(totalXp, Math.max(0, monthActivityXp));
  const weeklyXp = Math.min(monthlyXp, Math.max(0, weekActivityXp));

  return {
    baseXp: baseStats.xp,
    achievementBonusXp,
    challengeBonusXp,
    powerplantGameBonusXp,
    remedialBonusXp,
    totalXp,
    weeklyXp,
    monthlyXp,
    levelInfo,
    dailyPeriodKey,
    weeklyPeriodKey,
    dailyCountdownLabel,
    weeklyCountdownLabel,
    dailyChallenges,
    weeklyChallenges,
    achievements,
    unlockedAchievements,
    recentUnlocks,
    nextMilestoneAchievement,
    unlockedBadgeTitles,
    recentXpEvents,
  };
}
