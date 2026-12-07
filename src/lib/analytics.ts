import {
  InspectionReport,
  LeaderboardEntry,
  ProblemAttempt,
  QuizAttempt,
  TopicMetric,
} from '../types/aerolearn';

export interface StreakMilestone {
  days: number;
  title: string;
  reward: string;
}

export const STREAK_MILESTONES: StreakMilestone[] = [
  { days: 3, title: '3-Day Hangar Rhythm', reward: '+75 total streak XP earned' },
  { days: 5, title: '5-Day Consistent Learner', reward: 'Consistent Learner badge unlocked' },
  { days: 7, title: '7-Day Flight Line Focus', reward: '+175 total streak XP earned' },
  { days: 14, title: '14-Day Fortnight Readiness', reward: '+350 total streak XP earned' },
  { days: 30, title: '30-Day Chief Engineer', reward: '+750 total streak XP earned' },
  { days: 60, title: '60-Day Airworthiness Pro', reward: '+1,500 total streak XP earned' },
  { days: 100, title: '100-Day Master Technician', reward: '+2,500 total streak XP earned' },
];

export function getReachedStreakMilestone(streakDays: number): StreakMilestone | null {
  let latest: StreakMilestone | null = null;
  for (const milestone of STREAK_MILESTONES) {
    if (streakDays >= milestone.days) {
      latest = milestone;
    }
  }
  return latest;
}

export function getNextStreakMilestone(streakDays: number): StreakMilestone | null {
  return STREAK_MILESTONES.find((m) => m.days > streakDays) || null;
}

export function computeBadges(params: {
  totalXp: number;
  quizzesCompleted: number;
  avgQuizScore: number;
  hasPerfectScore: boolean;
  problemsSolved: number;
  inspectionsCompleted: number;
  streakDays: number;
}): string[] {
  const badges: string[] = [];
  if (params.totalXp >= 1500) badges.push('Top Engineer');
  if (params.quizzesCompleted >= 3) badges.push('Quiz Master');
  if (params.hasPerfectScore) badges.push('Perfect Score');
  if (params.problemsSolved >= 3) badges.push('Problem Solver');
  if (params.inspectionsCompleted >= 2) badges.push('Inspection Specialist');
  if (params.streakDays >= 5) badges.push('Consistent Learner');
  if (params.avgQuizScore >= 85 && params.quizzesCompleted >= 2) badges.push('Engine Expert');
  return badges;
}

export function computeTopicMetrics(
  quizAttempts: QuizAttempt[],
  problemAttempts: ProblemAttempt[]
): TopicMetric[] {
  const map = new Map<
    string,
    {
      quizSum: number;
      quizCount: number;
      probCorrect: number;
      probCount: number;
    }
  >();

  const ensure = (topic: string) => {
    if (!map.has(topic)) {
      map.set(topic, { quizSum: 0, quizCount: 0, probCorrect: 0, probCount: 0 });
    }
    return map.get(topic)!;
  };

  for (const qa of quizAttempts) {
    const entry = ensure(qa.category);
    entry.quizSum += qa.percentage;
    entry.quizCount += 1;

    for (const wt of qa.weakTopics || []) {
      if (wt && wt !== qa.category) {
        const wEntry = ensure(wt);
        wEntry.quizSum += Math.max(40, qa.percentage - 15);
        wEntry.quizCount += 1;
      }
    }
  }

  for (const pa of problemAttempts) {
    const entry = ensure(pa.category);
    entry.probCount += 1;
    if (pa.isCorrect) entry.probCorrect += 1;
  }

  const metrics: TopicMetric[] = [];
  for (const [topic, val] of map.entries()) {
    const quizAccuracy = val.quizCount > 0 ? Math.round(val.quizSum / val.quizCount) : 0;
    const problemAccuracy = val.probCount > 0 ? Math.round((val.probCorrect / val.probCount) * 100) : 0;
    const totalAttempts = val.quizCount + val.probCount;

    let combinedAccuracy = 0;
    if (val.quizCount > 0 && val.probCount > 0) {
      combinedAccuracy = Math.round((quizAccuracy + problemAccuracy) / 2);
    } else if (val.quizCount > 0) {
      combinedAccuracy = quizAccuracy;
    } else if (val.probCount > 0) {
      combinedAccuracy = problemAccuracy;
    }

    metrics.push({
      topic,
      quizAccuracy,
      quizAttempts: val.quizCount,
      problemAccuracy,
      problemAttempts: val.probCount,
      combinedAccuracy,
      totalAttempts,
    });
  }

  return metrics.sort((a, b) => a.combinedAccuracy - b.combinedAccuracy);
}

export function getInspectionCaseKey(
  report: Pick<InspectionReport, 'category' | 'engineModel'>
): string {
  const cat = (report.category || '').trim().toLowerCase();
  const model = (report.engineModel || '').trim().toLowerCase();
  return `${cat}::${model}`;
}

export function computeUserStats(
  quizAttempts: QuizAttempt[],
  problemAttempts: ProblemAttempt[],
  inspectionReports: InspectionReport[],
  completedChapters: string[],
  streakDays: number
) {
  // Best-score deduplication per unique quizId
  const bestQuizById = new Map<string, QuizAttempt>();
  for (const qa of quizAttempts) {
    const key = qa.quizId || qa.id || qa.quizTitle;
    const existing = bestQuizById.get(key);
    if (
      !existing ||
      qa.score > existing.score ||
      (qa.score === existing.score && qa.percentage > existing.percentage)
    ) {
      bestQuizById.set(key, qa);
    }
  }
  const uniqueBestQuizzes = Array.from(bestQuizById.values());
  const quizzesCompleted = uniqueBestQuizzes.length;
  const totalQuizMarks = uniqueBestQuizzes.reduce((acc, q) => acc + q.score, 0);
  const avgQuizScore =
    quizzesCompleted > 0
      ? Math.round(uniqueBestQuizzes.reduce((acc, q) => acc + q.percentage, 0) / quizzesCompleted)
      : 0;
  const hasPerfectScore = uniqueBestQuizzes.some((q) => q.percentage === 100);

  // First-completion deduplication per unique problemId
  const uniqueSolvedProblemIds = new Set<string>();
  const uniqueAttemptedProblemIds = new Set<string>();
  for (const pa of problemAttempts) {
    const pid = pa.problemId || pa.id;
    uniqueAttemptedProblemIds.add(pid);
    if (pa.isCorrect) {
      uniqueSolvedProblemIds.add(pid);
    }
  }
  const problemsSolved = uniqueSolvedProblemIds.size;
  const problemAccuracy =
    uniqueAttemptedProblemIds.size > 0
      ? Math.min(100, Math.round((problemsSolved / uniqueAttemptedProblemIds.size) * 100))
      : 0;

  // Best-score deduplication per unique inspection / repair bay case
  const bestInspectionByCase = new Map<string, InspectionReport>();
  for (const rep of inspectionReports) {
    const key = getInspectionCaseKey(rep) || rep.id;
    const existing = bestInspectionByCase.get(key);
    if (!existing || rep.marksAwarded > existing.marksAwarded) {
      bestInspectionByCase.set(key, rep);
    }
  }
  const uniqueBestInspections = Array.from(bestInspectionByCase.values());
  const inspectionsCompleted = uniqueBestInspections.length;
  const inspectionMarks = uniqueBestInspections.reduce((acc, r) => acc + r.marksAwarded, 0);

  const uniqueCompletedChapters = new Set(completedChapters).size;
  const totalMarks = totalQuizMarks + problemsSolved * 20 + inspectionMarks;
  const xp =
    uniqueCompletedChapters * 120 +
    totalQuizMarks * 3 +
    problemsSolved * 45 +
    inspectionMarks * 2 +
    streakDays * 25;

  const badges = computeBadges({
    totalXp: xp,
    quizzesCompleted,
    avgQuizScore,
    hasPerfectScore,
    problemsSolved,
    inspectionsCompleted,
    streakDays,
  });

  return {
    quizzesCompleted,
    avgQuizScore,
    problemsSolved,
    problemAccuracy,
    inspectionsCompleted,
    totalMarks,
    xp,
    badges,
  };
}

export function buildRankedLeaderboard(
  entries: LeaderboardEntry[],
  currentEntry: LeaderboardEntry,
  timeframe: 'global' | 'weekly' | 'monthly'
): LeaderboardEntry[] {
  const merged = new Map<string, LeaderboardEntry>();
  for (const item of entries) {
    merged.set(item.uid, item);
  }
  merged.set(currentEntry.uid, currentEntry);

  const list = Array.from(merged.values());
  return list.sort((a, b) => {
    const primaryDiff =
      timeframe === 'weekly'
        ? b.weeklyXp - a.weeklyXp
        : timeframe === 'monthly'
          ? b.monthlyXp - a.monthlyXp
          : b.xp - a.xp;
    if (primaryDiff !== 0) return primaryDiff;
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.totalMarks !== a.totalMarks) return b.totalMarks - a.totalMarks;
    return a.uid.localeCompare(b.uid);
  });
}
