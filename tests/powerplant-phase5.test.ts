import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CHAPTERS,
  FLASHCARDS,
  GLOSSARY_TERMS,
  QUIZ_SETS,
} from '../src/data/curriculum';
import {
  GLOBAL_KNOWLEDGE_LIBRARY,
  verifyGlobalKnowledgeLibraryIntegrity,
} from '../src/data/globalKnowledgeLibrary';
import {
  evaluatePowerplantProgression,
  getPowerplantLevelByNumber,
  POWERPLANT_LEVELS,
} from '../src/data/powerplantCurriculum';
import {
  computeFaultDetectiveSummary,
  DEPRESERVATION_SEQUENCE_STEPS,
  evaluateDepreservationSequence,
  EXPECTED_DEPRESERVATION_ORDER,
  FAULT_DETECTIVE_ASSESSMENT_QUESTIONS,
  FAULT_DETECTIVE_CASES,
  FAULT_DETECTIVE_DISCLAIMER,
  PRESERVATION_SCENARIOS,
  PRESERVATION_TOPICS,
  TREND_BRIEFING_QUESTIONS,
  TREND_SIGNATURES,
} from '../src/data/phase5Games';
import {
  computeGamificationSnapshot,
  createEmptyGamificationLedger,
  POWERPLANT_GAME_TITLES,
  POWERPLANT_GAME_XP_REWARDS,
  recordPowerplantGameResult,
} from '../src/lib/gamification';
import { FaultDetectiveGameView } from '../src/components/games/FaultDetectiveGameView';
import { PowerplantHubView } from '../src/components/PowerplantHubView';
import type { UserProfile } from '../src/types/aerolearn';

const TEST_PROFILE: UserProfile = {
  uid: 'student-phase5-test',
  email: 'phase5@uthm.edu.my',
  fullName: 'Phase Five Cadet',
  studentId: 'CD240505',
  university: 'UTHM — Universiti Tun Hussein Onn Malaysia',
  course: 'B.Tech Aeronautical Engineering Technology (Aircraft Maintenance)',
  semester: 'Semester 4',
  role: 'student',
  photoUrl: '',
  streakDays: 7,
  learningHours: 36,
  completedChapters: [
    'ch-01',
    'ch-02',
    'ch-04',
    'ch-08',
    'ch-09',
    'ch-10',
    'ch-11',
    'ch-12',
    'ch-13',
  ],
  bookmarkedNotes: [],
  bookmarkedComponents: [],
};

test('Chapter 13 (ch-13) integrates cleanly with Curriculum, Quiz Centre, Flashcards, Glossary, and Global Knowledge Library without fabricated numeric OEM limits', () => {
  const ch13 = CHAPTERS.find((c) => c.id === 'ch-13');
  assert.ok(ch13, 'Expected Chapter 13 (ch-13) in CHAPTERS');
  assert.equal(ch13.powerplantLevel, 7);
  assert.deepEqual(ch13.powerplantLevels, [7]);
  assert.equal(ch13.subchapters.length, 3);
  assert.deepEqual(
    ch13.subchapters.map((s) => s.id),
    ['ch-13-s1', 'ch-13-s2', 'ch-13-s3']
  );

  // Verify Quiz Centre + Flashcards + Glossary linkage
  const ch13Quiz = QUIZ_SETS.find((q) => q.id === 'quiz-ecm-preservation');
  assert.ok(ch13Quiz, 'Expected quiz-ecm-preservation in QUIZ_SETS');
  assert.equal(ch13Quiz.questions.length, 4);
  assert.ok(FLASHCARDS.some((f) => f.id === 'fl-9'));
  assert.ok(FLASHCARDS.some((f) => f.id === 'fl-10'));
  assert.ok(GLOSSARY_TERMS.some((g) => g.term === 'Depreservation'));
  assert.ok(GLOSSARY_TERMS.some((g) => g.term === 'Engine Condition Monitoring'));

  // Global Knowledge Library integrity holds automatically and includes ch-13 + quiz-ecm-preservation
  const integrity = verifyGlobalKnowledgeLibraryIntegrity();
  assert.equal(integrity.valid, true);
  assert.ok(GLOBAL_KNOWLEDGE_LIBRARY.some((a) => a.sourceId === 'ch-13'));
  assert.ok(GLOBAL_KNOWLEDGE_LIBRARY.some((a) => a.sourceId === 'quiz-ecm-preservation'));

  // Qualitative safety check: ch-13 avoids invented numeric storage day limits or RH% thresholds
  const combinedCh13Text = [
    ch13.summary,
    ...ch13.subchapters.flatMap((s) => [s.explanation, s.workingPrinciple, s.maintenanceNotes]),
  ].join(' ');
  assert.ok(!/\b\d+\s*(days?|% RH|RH%|IPS|deg\s*C|°C)\b/i.test(combinedCh13Text));
  assert.ok(combinedCh13Text.includes('AMM'));
  assert.ok(combinedCh13Text.includes('FIM'));
});

test('Level 07 Fault Detective covers 5 ECM trends, 6 diagnostic cases, preservation/depreservation safety, and weighted scoring with review', () => {
  // Required educational disclaimer
  assert.equal(
    FAULT_DETECTIVE_DISCLAIMER,
    'Conceptual Educational Training Simulation Only — Not an OEM Operating Limit, Approved Maintenance Procedure, AMM, FIM or Preservation Schedule.'
  );

  // 5 normalized qualitative ECM trends (indices bounded cleanly 0..100)
  assert.equal(TREND_SIGNATURES.length, 5);
  for (const sig of TREND_SIGNATURES) {
    assert.equal(sig.points.length, 6);
    for (const pt of sig.points) {
      for (const val of [pt.egtIndex, pt.fuelFlowIndex, pt.n2Index, pt.vibrationIndex]) {
        assert.ok(val >= 0 && val <= 100);
      }
    }
  }
  assert.equal(TREND_BRIEFING_QUESTIONS.length, 3);

  // 6 audited Fault Detective cases, each separating symptoms, competing fault categories, 3 clues, and single-symptom pitfalls
  assert.equal(FAULT_DETECTIVE_CASES.length, 6);
  const expectedCaseIds = [
    'case-unsatisfactory-start',
    'case-gradual-egt-drift',
    'case-step-n1-vibration',
    'case-core-vib-oil-mcd',
    'case-egt-sensor-anomaly',
    'case-unstable-idle-bleed',
  ];
  assert.deepEqual(
    FAULT_DETECTIVE_CASES.map((c) => c.id),
    expectedCaseIds
  );

  for (const fc of FAULT_DETECTIVE_CASES) {
    assert.ok(fc.reportedSymptom.length > 10);
    assert.ok(fc.observedIndications.length >= 3);
    assert.ok(fc.possibleFaultCategories.length >= 3);
    assert.equal(fc.evidenceItems.length, 3);
    assert.ok(fc.hypothesisOptions.includes(fc.correctHypothesis));
    assert.ok(fc.actionOptions.includes(fc.correctAction));
    assert.ok(fc.singleSymptomPitfall.length > 20);
    assert.ok(fc.ammFimVerification.includes('AMM') || fc.ammFimVerification.includes('FIM'));
  }

  // Preservation topics, scenarios & depreservation sequencer
  assert.equal(PRESERVATION_TOPICS.length, 4);
  assert.equal(PRESERVATION_SCENARIOS.length, 4);
  assert.equal(DEPRESERVATION_SEQUENCE_STEPS.length, 6);

  const perfectSeq = evaluateDepreservationSequence([...EXPECTED_DEPRESERVATION_ORDER]);
  assert.equal(perfectSeq.isAllCorrect, true);
  assert.equal(perfectSeq.accuracyPercent, 100);

  const scrambledSeq = evaluateDepreservationSequence([
    'remove-covers-desiccant-fod',
    'review-preservation-logs',
    'purge-inhibitors-service-fluids',
    'inspect-hardware-borescope',
    'dry-motor-and-ground-run',
    'final-leak-and-release',
  ]);
  assert.equal(scrambledSeq.isAllCorrect, false);
  assert.equal(scrambledSeq.correctPositions, 4);

  // Full passing vs failing summary computation
  const trendAnswers = Object.fromEntries(
    TREND_BRIEFING_QUESTIONS.map((q) => [q.id, q.correctAnswer])
  );
  const caseHypothesisAnswers = Object.fromEntries(
    FAULT_DETECTIVE_CASES.map((c) => [c.id, c.correctHypothesis])
  );
  const caseActionAnswers = Object.fromEntries(
    FAULT_DETECTIVE_CASES.map((c) => [c.id, c.correctAction])
  );
  const preservationAnswers = Object.fromEntries(
    PRESERVATION_SCENARIOS.map((s) => [s.id, s.correctAnswer])
  );
  const assessmentAnswers = Object.fromEntries(
    FAULT_DETECTIVE_ASSESSMENT_QUESTIONS.map((q) => [q.id, q.correctAnswer])
  );

  const passSummary = computeFaultDetectiveSummary({
    trendAnswers,
    caseHypothesisAnswers,
    caseActionAnswers,
    preservationAnswers,
    depreservationOrder: [...EXPECTED_DEPRESERVATION_ORDER],
    assessmentAnswers,
  });
  assert.equal(passSummary.overallScore, 100);
  assert.equal(passSummary.passed, true);
  assert.equal(passSummary.incorrectItems.length, 0);
  assert.equal(passSummary.recommendedTopics.length, 0);

  const failSummary = computeFaultDetectiveSummary({
    trendAnswers: {},
    caseHypothesisAnswers: {},
    caseActionAnswers: {},
    preservationAnswers: {},
    depreservationOrder: [...EXPECTED_DEPRESERVATION_ORDER].reverse(),
    assessmentAnswers: {},
  });
  assert.equal(failSummary.passed, false);
  assert.equal(failSummary.overallScore, 0);
  assert.ok(failSummary.incorrectItems.length >= 24);
  assert.ok(failSummary.recommendedTopics.length >= 6);
});

test('Phase 5 activates all 7 Powerplant levels, enforces +150 XP idempotent Level 7 award, and reaches 100% 7-level progression', () => {
  // All 7 levels strictly available
  assert.equal(POWERPLANT_LEVELS.length, 7);
  POWERPLANT_LEVELS.forEach((lvl) => {
    assert.equal(lvl.gameStatus, 'available');
  });
  const lvl7 = getPowerplantLevelByNumber(7);
  assert.ok(lvl7);
  assert.equal(lvl7.gameTitle, 'Fault Detective');
  assert.equal(POWERPLANT_LEVELS[6].modules.recommendedChapterId, 'ch-13');
  assert.ok(POWERPLANT_LEVELS[6].modules.quizSetIds.includes('quiz-ecm-preservation'));
  assert.equal(POWERPLANT_GAME_XP_REWARDS['fault-detective'], 150);
  assert.equal(POWERPLANT_GAME_TITLES['fault-detective'], 'Level 07: Fault Detective');

  const baseLedger = createEmptyGamificationLedger();
  const baseSnap = computeGamificationSnapshot({
    profile: TEST_PROFILE,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: baseLedger,
  });

  // Failing attempt -> 0 XP
  const l7Fail = recordPowerplantGameResult(baseLedger, {
    gameId: 'fault-detective',
    score: 54,
    passed: false,
  });
  assert.equal(l7Fail.newlyAwardedXp, 0);
  assert.equal(l7Fail.record.completed, false);
  assert.equal(l7Fail.record.rewardClaimed, false);

  // First passing attempt -> +150 XP
  const l7Pass1 = recordPowerplantGameResult(l7Fail.nextLedger, {
    gameId: 'fault-detective',
    score: 88,
    passed: true,
  });
  assert.equal(l7Pass1.isFirstCompletion, true);
  assert.equal(l7Pass1.newlyAwardedXp, 150);
  assert.equal(l7Pass1.record.completed, true);
  assert.equal(l7Pass1.record.rewardClaimed, true);

  // Replay passing attempt -> 0 duplicate XP
  const l7Pass2 = recordPowerplantGameResult(l7Pass1.nextLedger, {
    gameId: 'fault-detective',
    score: 100,
    passed: true,
  });
  assert.equal(l7Pass2.isFirstCompletion, false);
  assert.equal(l7Pass2.newlyAwardedXp, 0);
  assert.equal(l7Pass2.record.bestScore, 100);
  assert.equal(l7Pass2.record.attempts, 3);

  const afterL7Snap = computeGamificationSnapshot({
    profile: TEST_PROFILE,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: l7Pass2.nextLedger,
  });
  assert.equal(afterL7Snap.powerplantGameBonusXp, 150);
  assert.equal(afterL7Snap.totalXp, baseSnap.totalXp + 150);

  // Record retains exact +150 XP reward metadata cleanly
  assert.equal(l7Pass2.nextLedger.powerplantGameRecords?.['fault-detective']?.awardedXp, 150);

  // Completing all 7 Powerplant games reaches 7/7 levels completed (100%)
  let fullLedger = createEmptyGamificationLedger();
  const allGames = [
    'cycle-builder',
    'build-the-engine',
    'oil-journey',
    'start-up-simulator',
    'engine-type-sorter',
    'fire-emergency-mission',
    'fault-detective',
  ] as const;
  for (const gId of allGames) {
    fullLedger = recordPowerplantGameResult(fullLedger, {
      gameId: gId,
      score: 95,
      passed: true,
    }).nextLedger;
  }
  const fullSnap = computeGamificationSnapshot({
    profile: TEST_PROFILE,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: fullLedger,
  });
  // 100 + 120 + 110 + 130 + 120 + 140 + 150 = 870 XP across all 7 games
  assert.equal(fullSnap.powerplantGameBonusXp, 870);

  const fullProg = evaluatePowerplantProgression({
    completedChapters: CHAPTERS.map((c) => c.id),
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    powerplantGameRecords: fullLedger.powerplantGameRecords,
  });
  assert.equal(fullProg.levelsCompleted, 7);
  assert.equal(fullProg.overallCompletionPercent, 100);
  assert.equal(fullProg.levels[6].earnedGameXp, 150);
  assert.equal(fullProg.levels[6].status, 'completed');
});

test('Phase 5 renders FaultDetectiveGameView and active 7-level Hub in SSR, routes cleanly in App/audio, and keeps strictly 17 sidebar items', () => {
  const fdHtml = renderToStaticMarkup(
    React.createElement(FaultDetectiveGameView, {
      onCompleteGame: () => {},
      onBackToHub: () => {},
      onOpenChapter: () => {},
      onOpenInspection: () => {},
      onOpenRepairBay: () => {},
      onOpenEngineLab: () => {},
      onOpenVariableLab: () => {},
      onOpenStartUpSimulator: () => {},
    })
  );
  assert.ok(fdHtml.includes('Fault Detective'));
  assert.ok(fdHtml.includes('ECM &amp; Trends'));
  assert.ok(fdHtml.includes('Diagnostic Casebook'));
  assert.ok(fdHtml.includes('Preservation &amp; Storage'));
  assert.ok(fdHtml.includes('Cross-Module Lab'));
  assert.ok(fdHtml.includes('Assessment'));
  assert.ok(fdHtml.includes(FAULT_DETECTIVE_DISCLAIMER));

  const hubHtml = renderToStaticMarkup(
    React.createElement(PowerplantHubView, {
      profile: TEST_PROFILE,
      chapters: CHAPTERS,
      quizAttempts: [],
      problemAttempts: [],
      inspectionReports: [],
      onNavigate: () => {},
      onOpenChapter: () => {},
      onOpenEngineLab: () => {},
      onOpenRepairBay: () => {},
      onOpenInspection: () => {},
      onOpenProblems: () => {},
      onOpenQuizzes: () => {},
      onOpenHangar: () => {},
    })
  );
  assert.ok(hubHtml.includes('Phase 5 Complete · All 7 Levels Active'));
  assert.ok(hubHtml.includes('Launch Fault Detective'));
  assert.ok(!hubHtml.includes('Coming in Phase 5'));

  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes("activeView === 'fault-detective'"));
  assert.ok(appSrc.includes('FaultDetectiveGameView'));

  // Sidebar navItems count strictly preserved at 17 items
  const navStart = appSrc.indexOf('const navItems:');
  const navEnd = appSrc.indexOf('const visibleNavItems');
  const navSlice = appSrc.slice(navStart, navEnd);
  assert.equal((navSlice.match(/accentTone:/g) ?? []).length, 17);

  // Audio profile maps 'fault-detective' cleanly
  const audioSrc = fs.readFileSync(path.resolve('src/lib/audio.ts'), 'utf8');
  assert.ok(audioSrc.includes("'fault-detective'"));
});
