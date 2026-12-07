import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {
  buildCertificatePdfFilename,
  createEmptyCertificateRegistry,
  isValidCertificateIdFormat,
  isValidCertificateTier,
  loadCertificateRegistry,
  normalizeCertificateId,
  reconcileIssuedCertificates,
  validateIssuedCertificateRecord,
  verifyLocalCertificateLookup,
} from '../src/lib/certificates.ts';
import {
  computeGamificationSnapshot,
  createEmptyGamificationLedger,
  evaluateStudentLevel,
  toLocalDayKey,
} from '../src/lib/gamification.ts';
import { buildRankedLeaderboard } from '../src/lib/analytics.ts';
import type { LeaderboardEntry, UserProfile } from '../src/types/aerolearn.ts';
import type { AchievementStatus, UserGamificationLedger } from '../src/types/gamification.ts';
import type { CertificateCatalogItem } from '../src/types/certificates.ts';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf-8');
}

function makeStudentProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    uid: 'stu-closure-test',
    email: 'trainee@pbs.edu.my',
    fullName: 'Aiman Hakim',
    studentId: '10DAM24F3002',
    university: 'PBS — Politeknik Banting Selangor',
    institutionId: 'pbs',
    course: 'Diploma in Aircraft Maintenance Engineering',
    semester: 'Semester 5',
    role: 'student',
    photoUrl: '',
    streakDays: 0,
    learningHours: 2,
    completedChapters: [],
    bookmarkedNotes: [],
    bookmarkedComponents: [],
    isDemo: false,
    ...overrides,
  };
}

function createMemoryStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return store.size;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
    clear() {
      store.clear();
    },
  };
}

test('Last Mile 1: AI helper strips markdown JSON fences and strictly validates/clamps weakness insights', async () => {
  process.env.AEROLEARN_NO_LISTEN = '1';
  const {
    AiInvalidResponseError,
    normalizeWeaknessInsightsPayload,
    stripMarkdownJsonFence,
  } = await import('../server.ts');

  const fenced = '```json\n{"headlineSummary":"Good cycle theory","strengths":["Thermodynamics"]}\n```';
  assert.equal(stripMarkdownJsonFence(fenced), '{"headlineSummary":"Good cycle theory","strengths":["Thermodynamics"]}');

  const normalized = normalizeWeaknessInsightsPayload({
    headlineSummary: '  Solid propulsion fundamentals, weak EGT trend diagnosis.  ',
    strengths: ['  Gas Turbine Cycle  ', '', 123],
    priorityGaps: [
      {
        topic: 'Engine Condition Monitoring',
        severity: 'CRITICAL PRIORITY',
        diagnosis: 'Missed EGT margin degradation question.',
        recommendedChapterId: 'ch-13',
        recommendedChapterTitle: 'Condition Monitoring',
        studyAction: 'Review section 13.1',
      },
      {
        topic: '',
        diagnosis: 'Should be dropped because topic is empty',
      },
    ],
    remedialExercises: [
      {
        id: 'ex-1',
        topic: 'EGT Margin',
        question: 'Which condition indicates hot-section distress?',
        options: [' Rising EGT with falling N2 ', ' Lower fuel flow ', ' Cold soak ', ' Static trim '],
        correctIndex: 99,
        explanation: 'Excessive EGT alongside decaying spool speed points to hot-section loss.',
      },
      {
        topic: 'Incomplete Exercise',
        question: 'Only one option should be rejected',
        options: ['Single choice'],
        correctIndex: 0,
      },
    ],
  });

  assert.equal(normalized.headlineSummary, 'Solid propulsion fundamentals, weak EGT trend diagnosis.');
  assert.deepEqual(normalized.strengths, ['Gas Turbine Cycle']);
  assert.equal(normalized.priorityGaps.length, 1);
  assert.equal(normalized.priorityGaps[0].severity, 'Critical');
  assert.equal(normalized.remedialExercises.length, 1);
  assert.equal(normalized.remedialExercises[0].correctIndex, 3);

  assert.throws(() => normalizeWeaknessInsightsPayload(null), AiInvalidResponseError);
  assert.throws(() => normalizeWeaknessInsightsPayload({ strengths: ['Missing summary'] }), AiInvalidResponseError);
});

test('Last Mile 2: Server AI endpoints enforce auth, validate inputs, and return 503 when GEMINI_API_KEY is absent', async () => {
  process.env.AEROLEARN_NO_LISTEN = '1';
  const prevApiKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';

  const { createBaseApp } = await import('../server.ts');
  const app = createBaseApp({
    tokenVerifier: async (token: string) => {
      if (token === 'valid-student-token') {
        return {
          uid: 'student-ai-1',
          email: 'student@pbs.edu.my',
          emailVerified: true,
        };
      }
      if (token === 'demo-token') {
        return {
          uid: 'demo-student',
          email: 'demo@demo.local',
          emailVerified: false,
        };
      }
      throw new Error('Invalid token');
    },
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  try {
    const unauthTutor = await fetch(`http://127.0.0.1:${port}/api/ai/tutor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'Explain Brayton cycle' }),
    });
    assert.equal(unauthTutor.status, 401);

    const demoTutor = await fetch(`http://127.0.0.1:${port}/api/ai/tutor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer demo-token',
      },
      body: JSON.stringify({ question: 'Explain Brayton cycle' }),
    });
    assert.equal(demoTutor.status, 401);

    const emptyQuestion = await fetch(`http://127.0.0.1:${port}/api/ai/tutor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-student-token',
      },
      body: JSON.stringify({ question: '   ' }),
    });
    assert.equal(emptyQuestion.status, 400);

    const overlongQuestion = await fetch(`http://127.0.0.1:${port}/api/ai/tutor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-student-token',
      },
      body: JSON.stringify({ question: 'A'.repeat(2005) }),
    });
    assert.equal(overlongQuestion.status, 400);

    const missingKeyTutor = await fetch(`http://127.0.0.1:${port}/api/ai/tutor`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-student-token',
      },
      body: JSON.stringify({ question: 'What is compressor surge margin?' }),
    });
    assert.equal(missingKeyTutor.status, 503);

    const invalidMetrics = await fetch(`http://127.0.0.1:${port}/api/ai/weakness-insights`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-student-token',
      },
      body: JSON.stringify({ topicMetrics: [{ topic: '   ', combinedAccuracy: 50 }] }),
    });
    assert.equal(invalidMetrics.status, 400);

    const missingKeyWeakness = await fetch(`http://127.0.0.1:${port}/api/ai/weakness-insights`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-student-token',
      },
      body: JSON.stringify({
        topicMetrics: [
          {
            topic: 'Gas Turbine Engines',
            quizAccuracy: 60,
            quizAttempts: 2,
            problemAccuracy: 50,
            problemAttempts: 2,
            combinedAccuracy: 55,
          },
        ],
      }),
    });
    assert.equal(missingKeyWeakness.status, 503);
  } finally {
    if (prevApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = prevApiKey;
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('Last Mile 3: Certificate validation, registry hygiene, PDF filename fallback, and local verification outcomes hold', () => {
  assert.equal(normalizeCertificateId(' aero-gld-ch01-0123456789ab '), 'AERO-GLD-CH01-0123456789AB');
  assert.equal(isValidCertificateIdFormat('aero-gld-ch01-0123456789ab'), true);
  assert.equal(isValidCertificateIdFormat('invalid-cert-id'), false);
  assert.equal(isValidCertificateTier('platinum'), true);
  assert.equal(isValidCertificateTier('unobtanium'), false);

  assert.equal(
    validateIssuedCertificateRecord({
      certificateId: 'AERO-BRZ-TEST-ABCDEF123456',
      achievementId: 'ach-1',
      userId: 'other-user',
      issuedAt: '2026-01-01T00:00:00.000Z',
      tier: 'bronze',
    }, 'expected-user'),
    null
  );

  const profile = makeStudentProfile({ uid: 'cert-user-1' });
  const unlockedAch: AchievementStatus = {
    id: 'ach-first-quiz',
    title: 'First Turbine Quiz',
    description: 'Complete your first propulsion quiz',
    category: 'academics',
    tier: 'gold',
    xpReward: 50,
    requirementLabel: '1 Quiz Completed',
    unlocked: true,
    unlockedAt: '2026-06-01T10:00:00.000Z',
    progressCurrent: 1,
    progressTarget: 1,
    progressPct: 100,
    isLegacyBadge: false,
  };
  const lockedAch: AchievementStatus = {
    ...unlockedAch,
    id: 'ach-locked-master',
    title: 'Locked Master',
    unlocked: false,
    unlockedAt: undefined,
    progressCurrent: 0,
    progressTarget: 1,
    progressPct: 0,
  };

  const firstRun = reconcileIssuedCertificates({
    profile,
    achievements: [unlockedAch, lockedAch],
    registry: createEmptyCertificateRegistry(),
  });
  assert.equal(firstRun.changed, true);
  assert.equal(firstRun.newlyIssued.length, 1);
  const issued = firstRun.newlyIssued[0];
  assert.ok(isValidCertificateIdFormat(issued.certificateId));
  assert.equal(firstRun.catalog[0].unlocked, true);
  assert.equal(firstRun.catalog[1].unlocked, false);
  assert.equal(firstRun.catalog[1].issuedRecord, null);

  // Subsequent reconciliation keeps the exact same ID without re-issuing
  const secondRun = reconcileIssuedCertificates({
    profile,
    achievements: [unlockedAch, lockedAch],
    registry: firstRun.nextRegistry,
  });
  assert.equal(secondRun.changed, false);
  assert.equal(secondRun.newlyIssued.length, 0);
  assert.equal(secondRun.catalog[0].issuedRecord?.certificateId, issued.certificateId);

  const filename = buildCertificatePdfFilename({
    ...issued,
    title: '!!!',
  });
  assert.match(filename, /^AeroLearn_Gold_Credential_AERO-GLD-/);

  // Verify loadCertificateRegistry filters corrupted/foreign entries & verifyLocalCertificateLookup resolves outcomes
  const storageKey = `aerolearn_certificates_v1_${profile.uid}`;
  const mockStorage = createMemoryStorage({
    [storageKey]: JSON.stringify({
      usedCertificateIds: [issued.certificateId],
      recordsByAchievementId: {
        [unlockedAch.id]: { ...issued, certificateId: issued.certificateId.toLowerCase() },
        'ach-foreign': { ...issued, achievementId: 'ach-foreign', userId: 'another-uid' },
        'ach-bad-tier': { ...issued, achievementId: 'ach-bad-tier', tier: 'mythic' },
      },
    }),
  });

  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = { localStorage: mockStorage };
  try {
    const loaded = loadCertificateRegistry(profile.uid);
    assert.deepEqual(Object.keys(loaded.recordsByAchievementId), [unlockedAch.id]);
    assert.equal(loaded.recordsByAchievementId[unlockedAch.id].certificateId, issued.certificateId);

    const invalidLookup = verifyLocalCertificateLookup({ certificateId: 'not-a-cert' });
    assert.equal(invalidLookup.status, 'invalid_format');

    const activeCatalog: CertificateCatalogItem[] = secondRun.catalog;
    const matchedLookup = verifyLocalCertificateLookup({
      certificateId: `  ${issued.certificateId.toLowerCase()}  `,
      activeCatalog,
    });
    assert.equal(matchedLookup.status, 'matched_local');
    assert.equal(matchedLookup.record?.certificateId, issued.certificateId);

    const missingValidLookup = verifyLocalCertificateLookup({
      certificateId: 'AERO-DMD-CH13-112233445566',
    });
    assert.equal(missingValidLookup.status, 'not_found_local_pending_registry');
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
});

test('Last Mile 4: Gamification weeklyXp <= monthlyXp <= totalXp invariant and deterministic leaderboard tie-breaks hold', () => {
  const now = new Date();
  const profile = makeStudentProfile({ streakDays: 0, completedChapters: [] });
  const ledger: UserGamificationLedger = {
    ...createEmptyGamificationLedger(),
    checkinDates: [toLocalDayKey(now)],
  };

  // Even when a local checkin occurs before streakDays increments, weekly/monthly XP never exceeds totalXp
  const snap = computeGamificationSnapshot({
    profile,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger,
    now,
  });
  assert.ok(snap.weeklyXp >= 0);
  assert.ok(snap.weeklyXp <= snap.monthlyXp);
  assert.ok(snap.monthlyXp <= snap.totalXp);

  const lvl10 = evaluateStudentLevel(snap.totalXp);
  assert.equal(lvl10.level, snap.levelInfo.level);

  const mkEntry = (uid: string, xp: number, weeklyXp: number, totalMarks: number): LeaderboardEntry => ({
    uid,
    fullName: `Student ${uid}`,
    studentId: `10DAM-${uid}`,
    university: 'PBS',
    institutionId: 'pbs',
    course: 'Diploma in Aircraft Maintenance Engineering',
    xp,
    weeklyXp,
    monthlyXp: weeklyXp,
    totalMarks,
    quizzesCompleted: 3,
    avgQuizScore: 80,
    problemsSolved: 4,
    inspectionsCompleted: 1,
    badges: [],
    streakDays: 1,
    isPublicOptIn: true,
  });

  const rankedWeekly = buildRankedLeaderboard(
    [mkEntry('uid-c', 500, 100, 50), mkEntry('uid-a', 500, 100, 80), mkEntry('uid-b', 500, 100, 80)],
    mkEntry('uid-c', 500, 100, 50),
    'weekly'
  );
  assert.deepEqual(
    rankedWeekly.map((r) => r.uid),
    ['uid-a', 'uid-b', 'uid-c']
  );
});

test('Last Mile 5: ProblemSolving, EngineLab, InspectionSimulator state resets & PWA/Draco static assets exist cleanly', () => {
  const problemSource = readProjectFile('src/components/ProblemSolvingView.tsx');
  assert.match(problemSource, /const stillVisible = filteredProblems\.some\(\(p\) => p\.id === selectedProblemId\)/);
  assert.match(problemSource, /setAnswerInput\(''\);\s*setShowSolution\(false\);\s*setFeedback\(null\);/);

  const engineLabSource = readProjectFile('src/components/EngineLabView.tsx');
  assert.match(engineLabSource, /setDetachingComponentId\(null\);\s*setTestMode\(false\);\s*setTestTargetId\(null\);\s*setTestFeedback\(null\);/);

  const inspectionSource = readProjectFile('src/components/InspectionSimulatorView.tsx');
  assert.match(inspectionSource, /setReadinessCompleted\(false\);/);
  assert.match(inspectionSource, /setChecklistState\(\{\}\);/);
  assert.match(inspectionSource, /setSelectedDefects\(\[\]\);/);
  assert.match(inspectionSource, /setObservations\(''\);/);

  const verificationSource = readProjectFile('src/components/certificates/CertificateVerificationView.tsx');
  assert.match(verificationSource, /verifyLocalCertificateLookup\(/);
  assert.match(verificationSource, /Invalid Certificate ID Format/);

  const requiredPublicAssets = [
    'public/favicon.ico',
    'public/apple-touch-icon.png',
    'public/icon.svg',
    'public/pwa-192x192.png',
    'public/pwa-512x512.png',
    'public/pwa-maskable-512x512.png',
    'public/draco/draco_decoder.js',
    'public/draco/draco_decoder.wasm',
    'public/draco/draco_wasm_wrapper.js',
  ];
  for (const rel of requiredPublicAssets) {
    assert.equal(
      fs.existsSync(path.resolve(process.cwd(), rel)),
      true,
      `Expected required production static asset: ${rel}`
    );
  }
});
