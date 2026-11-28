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

export function computeUserStats(
  quizAttempts: QuizAttempt[],
  problemAttempts: ProblemAttempt[],
  inspectionReports: InspectionReport[],
  completedChapters: string[],
  streakDays: number
) {
  const quizzesCompleted = quizAttempts.length;
  const totalQuizMarks = quizAttempts.reduce((acc, q) => acc + q.score, 0);
  const avgQuizScore =
    quizzesCompleted > 0
      ? Math.round(quizAttempts.reduce((acc, q) => acc + q.percentage, 0) / quizzesCompleted)
      : 0;
  const hasPerfectScore = quizAttempts.some((q) => q.percentage === 100);

  const problemsSolved = problemAttempts.filter((p) => p.isCorrect).length;
  const problemAccuracy =
    problemAttempts.length > 0
      ? Math.round((problemsSolved / problemAttempts.length) * 100)
      : 0;

  const inspectionsCompleted = inspectionReports.length;
  const inspectionMarks = inspectionReports.reduce((acc, r) => acc + r.marksAwarded, 0);

  const totalMarks = totalQuizMarks + problemsSolved * 20 + inspectionMarks;
  const xp =
    completedChapters.length * 120 +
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
    if (timeframe === 'weekly') return b.weeklyXp - a.weeklyXp;
    if (timeframe === 'monthly') return b.monthlyXp - a.monthlyXp;
    return b.xp - a.xp;
  });
}
