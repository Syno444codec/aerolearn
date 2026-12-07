import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildRemedialExerciseKey,
  computeGamificationSnapshot,
  createEmptyGamificationLedger,
  evaluateStudentLevel,
  getXpThresholdForLevel,
  MAX_STUDENT_XP_LEVEL,
  POWERPLANT_GAME_XP_REWARDS,
  REMEDIAL_EXERCISE_XP_REWARD,
  recordPowerplantGameResult,
  recordRemedialExerciseResult,
  toLocalDayKey,
} from '../src/lib/gamification.ts';
import { computeUserStats, getInspectionCaseKey } from '../src/lib/analytics.ts';
import { evaluateCareerRank } from '../src/lib/careerRank.ts';
import { CHAPTERS } from '../src/data/curriculum.ts';
import type {
  InspectionReport,
  PowerplantGameId,
  ProblemAttempt,
  QuizAttempt,
  UserProfile,
} from '../src/types/aerolearn.ts';

function makeStudentProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    uid: 'stu-gam01-test',
    email: 'trainee@pbs.edu.my',
    fullName: 'Nurul Aina',
    studentId: '10DAM24F2001',
    university: 'PBS — Politeknik Banting Selangor',
    institutionId: 'pbs',
    course: 'Diploma in Aircraft Maintenance Engineering',
    semester: 'Semester 4',
    role: 'student',
    photoUrl: '',
    streakDays: 0,
    learningHours: 1,
    completedChapters: [],
    bookmarkedNotes: [],
    bookmarkedComponents: [],
    isDemo: false,
    ...overrides,
  };
}

test('GAM-01 Level thresholds: Level 1 = 0 XP, Level 50 = 19,992 XP, strictly monotonic', () => {
  assert.equal(MAX_STUDENT_XP_LEVEL, 50);
  assert.equal(getXpThresholdForLevel(1), 0);
  assert.equal(getXpThresholdForLevel(50), 19992);

  let prev = -1;
  for (let l = 1; l <= 50; l++) {
    const threshold = getXpThresholdForLevel(l);
    assert.ok(threshold > prev, `Level ${l} threshold must strictly increase`);
    prev = threshold;

    const atFloor = evaluateStudentLevel(threshold);
    assert.equal(atFloor.level, l);

    if (l < 50) {
      const belowNext = evaluateStudentLevel(getXpThresholdForLevel(l + 1) - 1);
      assert.equal(belowNext.level, l);
    }
  }

  const capped = evaluateStudentLevel(25000);
  assert.equal(capped.level, 50);
  assert.equal(capped.isMaxLevel, true);
  assert.equal(capped.xpToNextLevel, 0);
});

test('GAM-01 AI Remedial XP: +25 XP on unique correct solve, +0 XP on incorrect or duplicate topic+question', () => {
  const empty = createEmptyGamificationLedger();

  // Wrong answer gives 0 XP and stores nothing
  const wrong = recordRemedialExerciseResult(empty, {
    exerciseId: 'rem-1',
    topic: 'Brayton Cycle',
    question: 'Which section of a gas turbine compresses incoming ambient air?',
    isCorrect: false,
  });
  assert.equal(wrong.newlyAwardedXp, 0);
  assert.equal(wrong.alreadyClaimed, false);
  assert.equal((wrong.nextLedger.remedialExerciseRecords || []).length, 0);

  // First unique correct answer awards +25 XP
  const first = recordRemedialExerciseResult(wrong.nextLedger, {
    exerciseId: 'rem-1',
    topic: 'Brayton Cycle',
    question: 'Which section of a gas turbine compresses incoming ambient air?',
    isCorrect: true,
  });
  assert.equal(first.newlyAwardedXp, REMEDIAL_EXERCISE_XP_REWARD);
  assert.equal(first.newlyAwardedXp, 25);
  assert.equal(first.alreadyClaimed, false);
  assert.equal((first.nextLedger.remedialExerciseRecords || []).length, 1);

  // Duplicate submission (even with new generated exerciseId & whitespace differences) yields +0 XP
  const duplicate = recordRemedialExerciseResult(first.nextLedger, {
    exerciseId: 'rem-regenerated-99',
    topic: '  brayton cycle ',
    question: 'Which section of a gas turbine compresses incoming ambient air? ',
    isCorrect: true,
  });
  assert.equal(duplicate.newlyAwardedXp, 0);
  assert.equal(duplicate.alreadyClaimed, true);
  assert.equal((duplicate.nextLedger.remedialExerciseRecords || []).length, 1);

  // Snapshot reflects +25 XP in remedialBonusXp, totalXp, weeklyXp, monthlyXp, and recentXpEvents
  const now = new Date();
  const profile = makeStudentProfile();
  const snap = computeGamificationSnapshot({
    profile,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: first.nextLedger,
    checkedInToday: false,
    now,
  });
  assert.equal(snap.remedialBonusXp, 25);
  assert.equal(snap.totalXp, 25);
  assert.equal(snap.weeklyXp, 25);
  assert.equal(snap.monthlyXp, 25);
  assert.ok(snap.recentXpEvents.some((ev) => ev.source === 'remedial' && ev.xpAmount === 25));

  // Normalization sanity check
  assert.equal(
    buildRemedialExerciseKey('Turbofan Bypass', 'What does BPR mean?'),
    buildRemedialExerciseKey('  turbofan   bypass ', 'What does bpr mean?')
  );
});

test('GAM-01 Anti-Farming: quiz best-score delta, problem first-solve, inspection case best-score, chapter uniqueness', () => {
  const now = new Date();
  const todayIso = now.toISOString();

  // Duplicate quizzes for same quizId: 60 then 40 (no extra) then 80 (+60 delta)
  const quizzes: QuizAttempt[] = [
    {
      id: 'q1',
      userId: 'u1',
      quizId: 'quiz-turbines',
      quizTitle: 'Turbine Theory Quiz',
      category: 'Turbine Theory',
      difficulty: 'Intermediate',
      score: 60,
      totalMarks: 100,
      percentage: 60,
      timeTakenSec: 120,
      weakTopics: [],
      createdAt: new Date(now.getTime() - 30000).toISOString(),
    },
    {
      id: 'q2',
      userId: 'u1',
      quizId: 'quiz-turbines',
      quizTitle: 'Turbine Theory Quiz',
      category: 'Turbine Theory',
      difficulty: 'Intermediate',
      score: 40,
      totalMarks: 100,
      percentage: 40,
      timeTakenSec: 120,
      weakTopics: [],
      createdAt: new Date(now.getTime() - 20000).toISOString(),
    },
    {
      id: 'q3',
      userId: 'u1',
      quizId: 'quiz-turbines',
      quizTitle: 'Turbine Theory Quiz',
      category: 'Turbine Theory',
      difficulty: 'Intermediate',
      score: 80,
      totalMarks: 100,
      percentage: 80,
      timeTakenSec: 120,
      weakTopics: [],
      createdAt: new Date(now.getTime() - 10000).toISOString(),
    },
  ];

  // Same problemId solved 3 times + 1 wrong attempt
  const problems: ProblemAttempt[] = [
    {
      id: 'p1',
      userId: 'u1',
      problemId: 'prob-tsfc-1',
      category: 'Propulsion Calculations',
      difficulty: 'Intermediate',
      isCorrect: false,
      submittedAnswer: '10',
      createdAt: new Date(now.getTime() - 40000).toISOString(),
    },
    {
      id: 'p2',
      userId: 'u1',
      problemId: 'prob-tsfc-1',
      category: 'Propulsion Calculations',
      difficulty: 'Intermediate',
      isCorrect: true,
      submittedAnswer: '42',
      createdAt: new Date(now.getTime() - 30000).toISOString(),
    },
    {
      id: 'p3',
      userId: 'u1',
      problemId: 'prob-tsfc-1',
      category: 'Propulsion Calculations',
      difficulty: 'Intermediate',
      isCorrect: true,
      submittedAnswer: '42',
      createdAt: new Date(now.getTime() - 10000).toISOString(),
    },
  ];

  // Repeated inspection on same engine & category: 70 then 65 then 90
  const inspections: InspectionReport[] = [
    {
      id: 'i1',
      userId: 'u1',
      studentName: 'Nurul Aina',
      engineModel: 'CFM56-7B',
      category: '3D Hangar Repair Bay',
      marksAwarded: 70,
      defectsIdentified: 2,
      totalItems: 3,
      observations: 'Pass 1',
      overallAssessment: 'Needs Review',
      createdAt: new Date(now.getTime() - 30000).toISOString(),
    },
    {
      id: 'i2',
      userId: 'u1',
      studentName: 'Nurul Aina',
      engineModel: 'CFM56-7B',
      category: '3D Hangar Repair Bay',
      marksAwarded: 65,
      defectsIdentified: 2,
      totalItems: 3,
      observations: 'Pass 2',
      overallAssessment: 'Needs Review',
      createdAt: new Date(now.getTime() - 20000).toISOString(),
    },
    {
      id: 'i3',
      userId: 'u1',
      studentName: 'Nurul Aina',
      engineModel: 'CFM56-7B',
      category: '3D Hangar Repair Bay',
      marksAwarded: 90,
      defectsIdentified: 3,
      totalItems: 3,
      observations: 'Pass 3',
      overallAssessment: 'Airworthy',
      createdAt: todayIso,
    },
  ];

  const stats = computeUserStats(quizzes, problems, inspections, ['ch-01', 'ch-01'], 0);
  // Best quiz = 80 (*3=240), unique solved problems = 1 (*45=45), best inspection = 90 (*2=180), unique chapter = 1 (*120=120)
  assert.equal(stats.quizzesCompleted, 1);
  assert.equal(stats.problemsSolved, 1);
  assert.equal(stats.problemAccuracy, 100);
  assert.equal(stats.inspectionsCompleted, 1);
  assert.equal(stats.xp, 120 + 240 + 45 + 180);
  assert.equal(
    getInspectionCaseKey({ category: ' 3D Hangar Repair Bay ', engineModel: 'cfm56-7b' }),
    '3d hangar repair bay::cfm56-7b'
  );
});

test('GAM-01 Weekly & Monthly XP: no proportional floor, aligned +25 check-in, dated items only', () => {
  const now = new Date('2026-05-15T12:00:00.000Z');
  const todayKey = toLocalDayKey(now);
  const oldDate = '2026-01-10T10:00:00.000Z';

  const profile = makeStudentProfile({
    completedChapters: ['ch-01'],
    streakDays: 10, // Legacy streak count alone must NOT grant weekly/monthly XP without dated checkins
  });

  const ledger = {
    ...createEmptyGamificationLedger(),
    chapterCompletedAt: { 'ch-01': oldDate },
    checkinDates: ['2026-01-05', todayKey],
  };

  const oldQuiz: QuizAttempt = {
    id: 'q-old',
    userId: profile.uid,
    quizId: 'quiz-old',
    quizTitle: 'Old Quiz',
    category: 'Propulsion Fundamentals',
    difficulty: 'Beginner',
    score: 100,
    totalMarks: 100,
    percentage: 100,
    timeTakenSec: 100,
    weakTopics: [],
    createdAt: oldDate,
  };

  const snap = computeGamificationSnapshot({
    profile,
    quizAttempts: [oldQuiz],
    problemAttempts: [],
    inspectionReports: [],
    ledger,
    checkedInToday: true,
    now,
  });

  // Only today's +25 XP check-in belongs to this week and month; historical XP does NOT leak via 0.25/0.75 floors!
  assert.equal(snap.weeklyXp, 25);
  assert.equal(snap.monthlyXp, 25);
  assert.ok(snap.totalXp > 500, 'Historical total XP remains preserved');
});

test('GAM-01 Powerplant Levels 1-7 Career Rank integration & Engine Lab honesty', () => {
  const levelIds = Object.keys(POWERPLANT_GAME_XP_REWARDS) as PowerplantGameId[];
  assert.equal(levelIds.length, 7);

  let ledger = createEmptyGamificationLedger();
  // Failed attempts do NOT count as verified Powerplant mastery
  const failRes = recordPowerplantGameResult(ledger, {
    gameId: 'cycle-builder',
    score: 40,
    passed: false,
  });
  ledger = failRes.nextLedger;

  const profile = makeStudentProfile();
  const evalWithOnlyFail = evaluateCareerRank({
    profile,
    chapters: CHAPTERS,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    powerplantGameRecords: ledger.powerplantGameRecords,
  });

  const ppFailCat = evalWithOnlyFail.evidenceCategories.find((c) => c.id === 'powerplant');
  assert.ok(ppFailCat);
  assert.equal(ppFailCat.hasData, false);
  assert.equal(ppFailCat.scorePct, null);
  assert.equal(ppFailCat.reliability, 'unavailable');

  // Engine Lab remains honest (no invented score or verified telemetry)
  const labCat = evalWithOnlyFail.evidenceCategories.find((c) => c.id === 'engine_lab');
  assert.ok(labCat);
  assert.equal(labCat.hasData, false);
  assert.equal(labCat.scorePct, null);

  // Pass 2 Powerplant games -> Powerplant pillar becomes verified & total 870 XP pool intact
  let totalPpXp = 0;
  for (const gid of levelIds) {
    totalPpXp += POWERPLANT_GAME_XP_REWARDS[gid];
    ledger = recordPowerplantGameResult(ledger, {
      gameId: gid,
      score: 92,
      passed: true,
    }).nextLedger;
  }
  assert.equal(totalPpXp, 870);

  const evalAll7Passed = evaluateCareerRank({
    profile,
    chapters: CHAPTERS,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    powerplantGameRecords: ledger.powerplantGameRecords,
  });

  const ppPassedCat = evalAll7Passed.evidenceCategories.find((c) => c.id === 'powerplant');
  assert.ok(ppPassedCat);
  assert.equal(ppPassedCat.hasData, true);
  assert.equal(ppPassedCat.reliability, 'verified');
  assert.match(ppPassedCat.summaryText, /7\/7 missions passed \(92% avg best score\)/);
  // Composite = Math.round(100 * 0.65 + 92 * 0.35) = 97
  assert.equal(ppPassedCat.scorePct, 97);

  // Demo isolation keeps status provisional even with passed missions
  const demoEval = evaluateCareerRank({
    profile: makeStudentProfile({ isDemo: true }),
    chapters: CHAPTERS,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    powerplantGameRecords: ledger.powerplantGameRecords,
  });
  assert.equal(demoEval.status, 'provisional');
});

test('GAM-01 UI & App integrity checks: mobile XP sync, 375px header indicator, level-up refresh guard, Engine Lab testMode guard', () => {
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf-8');
  const engineLabSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/EngineLabView.tsx'),
    'utf-8'
  );
  const repairBaySource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/RepairBayView.tsx'),
    'utf-8'
  );
  const rulesSource = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf-8');

  // Mobile drawer uses gamificationSnapshot?.totalXp (not raw base currentUserStats.xp)
  assert.match(appSource, /\(gamificationSnapshot\?\.totalXp \?\? currentUserStats\.xp\)\.toLocaleString\(\)\}.*XP/s);
  // Compact mobile <md header XP & Level indicator present and removes proportional leaderboard fallbacks
  assert.match(appSource, /className="flex md:hidden items-center/);
  assert.equal(appSource.includes('Math.round(currentUserStats.xp * 0.45)'), false);
  // Refresh/hydration level-up guard & chapter timestamp retention
  assert.match(appSource, /aerolearn_last_level_v1_/);
  assert.equal(appSource.includes('delete nextChapterMap[chapterId]'), false);
  // Engine Lab clears testTargetRef on correct identification and invents zero XP
  assert.match(engineLabSource, /testTargetRef\.current = null/);
  assert.equal(engineLabSource.includes('onAwardLabXp?.(`3D Lab Identification:'), true);
  // Repair Bay passes reports and guards non-improving replays
  assert.match(appSource, /reports=\{inspectionReports\}/);
  assert.match(repairBaySource, /bestClaimedScoresByEngine/);

  // firestore.rules XP & leaderboard integrity bounds (local static check)
  assert.match(rulesSource, /incoming\(\)\.xp <= 50 &&/);
  assert.match(rulesSource, /incoming\(\)\.xp <= existing\(\)\.xp \+ 2500 &&/);
  assert.match(rulesSource, /incoming\(\)\.weeklyXp <= incoming\(\)\.xp &&/);
  assert.match(rulesSource, /incoming\(\)\.monthlyXp <= incoming\(\)\.xp &&/);
  assert.match(rulesSource, /incoming\(\)\.streakDays <= existing\(\)\.streakDays \+ 1 &&/);
});
