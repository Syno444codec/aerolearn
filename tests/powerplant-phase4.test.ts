import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CHAPTERS } from '../src/data/curriculum';
import {
  classifyIndicationPattern,
  computeFireMissionSummary,
  computeStartUpSimulatorSummary,
  DETECTION_SYSTEM_CASES,
  evaluateExtinguishSequenceOrder,
  evaluateStartSequenceOrder,
  EXPECTED_EXTINGUISH_SEQUENCE,
  EXPECTED_START_MILESTONE_ORDER,
  EXTINGUISH_SEQUENCE_STEPS,
  EXTINGUISHING_COMPONENTS,
  FIRE_DETECTION_MATCH_QUESTIONS,
  FIRE_MISSION_ASSESSMENT,
  FIRE_MISSION_DISCLAIMER,
  FIRE_MISSION_SCENARIOS,
  INDICATION_PATTERNS,
  INSTALLATION_ZONES,
  STARTER_ARCHITECTURE_NOTES,
  STARTUP_ASSESSMENT_QUESTIONS,
  STARTUP_COMPONENT_ID_QUESTIONS,
  STARTUP_EDUCATIONAL_DISCLAIMER,
  STARTUP_GO_NOGO_SCENARIOS,
  STARTUP_ORDERING_MILESTONES,
  STARTUP_SEQUENCE_STAGES,
  STARTUP_SYSTEM_COMPONENTS,
} from '../src/data/phase4Games';
import {
  evaluatePowerplantProgression,
  POWERPLANT_LEVELS,
} from '../src/data/powerplantCurriculum';
import {
  computeGamificationSnapshot,
  createEmptyGamificationLedger,
  POWERPLANT_GAME_XP_REWARDS,
  recordPowerplantGameResult,
} from '../src/lib/gamification';
import { StartUpSimulatorGameView } from '../src/components/games/StartUpSimulatorGameView';
import { FireEmergencyGameView } from '../src/components/games/FireEmergencyGameView';
import { PowerplantHubView } from '../src/components/PowerplantHubView';
import type { UserProfile } from '../src/types/aerolearn';

const TEST_PROFILE: UserProfile = {
  uid: 'student-phase4-test',
  email: 'phase4@uthm.edu.my',
  fullName: 'Phase Four Cadet',
  studentId: 'CD240404',
  university: 'UTHM — Universiti Tun Hussein Onn Malaysia',
  course: 'B.Tech Aeronautical Engineering Technology (Aircraft Maintenance)',
  semester: 'Semester 4',
  role: 'student',
  photoUrl: '',
  streakDays: 6,
  learningHours: 28,
  completedChapters: ['ch-01', 'ch-09', 'ch-10', 'ch-11', 'ch-12'],
  bookmarkedNotes: [],
  bookmarkedComponents: [],
};

test('Level 04 Start-Up Simulator covers pneumatic/electric starting, 9 stages, 7 qualitative indication patterns (without OEM numerical limits), 7 GO/NO-GO scenarios, and review summary', () => {
  // 7 starting energy transfer components & diverse starter architectures
  assert.equal(STARTUP_SYSTEM_COMPONENTS.length, 7);
  assert.equal(STARTER_ARCHITECTURE_NOTES.length, 3);
  assert.ok(
    STARTER_ARCHITECTURE_NOTES.some((a) => a.name.includes('Electric Starter-Generator'))
  );

  // 9 conceptual start-up learning stages & 6 ordering milestones
  assert.equal(STARTUP_SEQUENCE_STAGES.length, 9);
  assert.equal(STARTUP_ORDERING_MILESTONES.length, 6);

  const perfectSeq = evaluateStartSequenceOrder([...EXPECTED_START_MILESTONE_ORDER]);
  assert.equal(perfectSeq.isAllCorrect, true);
  assert.equal(perfectSeq.accuracyPercent, 100);

  const partialSeq = evaluateStartSequenceOrder([
    'pre-start-check',
    'ignition-fuel',
    'starter-engage',
    'airflow-buildup',
    'light-off-accel',
    'cutout-stabilize',
  ]);
  assert.equal(partialSeq.isAllCorrect, false);
  assert.equal(partialSeq.correctPositions, 3);
  assert.equal(partialSeq.accuracyPercent, 50);

  // 7 distinct qualitative indication patterns + 3-spool N3 support + explicit educational disclaimer
  assert.equal(INDICATION_PATTERNS.length, 7);
  assert.ok(STARTUP_EDUCATIONAL_DISCLAIMER.includes('NOT real aircraft operating limits'));
  assert.ok(STARTUP_EDUCATIONAL_DISCLAIMER.includes('AMM'));

  for (const pat of INDICATION_PATTERNS) {
    assert.ok(pat.gauges.n1.descriptiveState.length > 0);
    assert.ok(pat.gauges.n2.descriptiveState.length > 0);
    assert.ok(pat.gauges.n3.descriptiveState.length > 0);
    assert.ok(pat.gauges.egt.descriptiveState.length > 0);
    assert.ok(pat.gauges.oilPressure.descriptiveState.length > 0);
    assert.ok(pat.gauges.oilTemperature.descriptiveState.length > 0);
    assert.ok(pat.gauges.vibration.descriptiveState.length > 0);
    assert.ok(pat.gauges.fuelFlow.descriptiveState.length > 0);
  }

  assert.equal(classifyIndicationPattern('hot-start', 'hot-start'), true);
  assert.equal(classifyIndicationPattern('hung-start', 'hot-start'), false);

  // 7 GO / NO-GO scenarios
  assert.equal(STARTUP_GO_NOGO_SCENARIOS.length, 7);
  assert.equal(STARTUP_GO_NOGO_SCENARIOS[0].correctDecision, 'GO');
  assert.equal(
    STARTUP_GO_NOGO_SCENARIOS.filter((s) => s.correctDecision === 'NO-GO').length,
    6
  );

  // Pass vs fail summary scoring
  const componentIdAnswers = Object.fromEntries(
    STARTUP_COMPONENT_ID_QUESTIONS.map((q) => [q.id, q.correctAnswer])
  );
  const goNoGoAnswers = Object.fromEntries(
    STARTUP_GO_NOGO_SCENARIOS.map((s) => [s.id, s.correctDecision])
  );
  const assessmentAnswers = Object.fromEntries(
    STARTUP_ASSESSMENT_QUESTIONS.map((q) => [q.id, q.correctAnswer])
  );

  const passSummary = computeStartUpSimulatorSummary({
    sequenceOrder: [...EXPECTED_START_MILESTONE_ORDER],
    componentIdAnswers,
    indicationMatchAnswer: 'hot-start',
    indicationMatchTarget: 'hot-start',
    goNoGoAnswers,
    assessmentAnswers,
  });
  assert.equal(passSummary.overallScore, 100);
  assert.equal(passSummary.passed, true);
  assert.equal(passSummary.incorrectItems.length, 0);

  const failSummary = computeStartUpSimulatorSummary({
    sequenceOrder: [...EXPECTED_START_MILESTONE_ORDER].reverse(),
    componentIdAnswers: {},
    indicationMatchAnswer: 'normal-start',
    indicationMatchTarget: 'hot-start',
    goNoGoAnswers: {},
    assessmentAnswers: {},
  });
  assert.equal(failSummary.passed, false);
  assert.ok(failSummary.incorrectItems.length >= 15);
});

test('Level 06 Fire Emergency Mission covers 8 installation zones, detection vs loop faults, extinguishing discharge awareness, 6 scenarios, and review summary', () => {
  // 8 powerplant installation zones
  assert.equal(INSTALLATION_ZONES.length, 8);
  assert.ok(INSTALLATION_ZONES.some((z) => z.id === 'firewall'));
  assert.ok(INSTALLATION_ZONES.some((z) => z.id === 'engine-mounts'));

  // 4 distinct fire detection cases including warning vs overheat vs loop fault vs conflicting
  assert.equal(DETECTION_SYSTEM_CASES.length, 4);
  const classes = DETECTION_SYSTEM_CASES.map((d) => d.classification);
  assert.ok(classes.includes('valid-fire-warning'));
  assert.ok(classes.includes('overheat-warning'));
  assert.ok(classes.includes('detection-loop-fault'));
  assert.ok(classes.includes('conflicting-abnormal'));

  // 7 extinguishing components including external maintenance discharge indicator
  assert.equal(EXTINGUISHING_COMPONENTS.length, 7);
  const indicator = EXTINGUISHING_COMPONENTS.find((c) => c.id === 'discharge-indicator');
  assert.ok(indicator);
  assert.ok(indicator.maintenanceExplanation.includes('maintenance'));

  // Disclaimer strictly highlights QRH / AFM authority
  assert.ok(FIRE_MISSION_DISCLAIMER.includes('QRH / AFM'));
  assert.ok(FIRE_MISSION_DISCLAIMER.includes('NOT an approved aircraft emergency checklist'));

  // 6 extinguishing sequence steps & 6 scenarios
  assert.equal(EXTINGUISH_SEQUENCE_STEPS.length, 6);
  assert.equal(FIRE_MISSION_SCENARIOS.length, 6);

  const perfectSeq = evaluateExtinguishSequenceOrder([...EXPECTED_EXTINGUISH_SEQUENCE]);
  assert.equal(perfectSeq.isAllCorrect, true);
  assert.equal(perfectSeq.accuracyPercent, 100);

  const detectionMatchAnswers = Object.fromEntries(
    FIRE_DETECTION_MATCH_QUESTIONS.map((q) => [q.id, q.correctAnswer])
  );
  const scenarioAnswers = Object.fromEntries(
    FIRE_MISSION_SCENARIOS.map((s) => [s.id, s.correctAnswer])
  );
  const assessmentAnswers = Object.fromEntries(
    FIRE_MISSION_ASSESSMENT.map((q) => [q.id, q.correctAnswer])
  );

  const passSummary = computeFireMissionSummary({
    detectionMatchAnswers,
    extinguishSequenceOrder: [...EXPECTED_EXTINGUISH_SEQUENCE],
    scenarioAnswers,
    assessmentAnswers,
  });
  assert.equal(passSummary.overallScore, 100);
  assert.equal(passSummary.passed, true);
  assert.equal(passSummary.incorrectItems.length, 0);

  const failSummary = computeFireMissionSummary({
    detectionMatchAnswers: {},
    extinguishSequenceOrder: [...EXPECTED_EXTINGUISH_SEQUENCE].reverse(),
    scenarioAnswers: {},
    assessmentAnswers: {},
  });
  assert.equal(failSummary.passed, false);
  assert.ok(failSummary.incorrectItems.length >= 14);
});

test('Phase 4 Hub statuses activate Level 7 in Phase 5 and enforce idempotent XP (+130 / +140, zero duplicate replay XP, zero XP on fail)', () => {
  const expected = [
    [1, 'available', 'Phase 2'],
    [2, 'available', 'Phase 2'],
    [3, 'available', 'Phase 3'],
    [4, 'available', 'Phase 4'],
    [5, 'available', 'Phase 3'],
    [6, 'available', 'Phase 4'],
    [7, 'available', 'Phase 5'],
  ] as const;

  expected.forEach(([lvl, status, phase], idx) => {
    assert.equal(POWERPLANT_LEVELS[idx].level, lvl);
    assert.equal(POWERPLANT_LEVELS[idx].gameStatus, status);
    assert.equal(POWERPLANT_LEVELS[idx].comingInPhase, phase);
  });

  const baseLedger = createEmptyGamificationLedger();
  const baseSnap = computeGamificationSnapshot({
    profile: TEST_PROFILE,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: baseLedger,
  });

  // Failing Start-Up Simulator grants 0 XP
  const l4Fail = recordPowerplantGameResult(baseLedger, {
    gameId: 'start-up-simulator',
    score: 48,
    passed: false,
  });
  assert.equal(l4Fail.newlyAwardedXp, 0);
  assert.equal(l4Fail.record.completed, false);

  // First passing Level 04 completion -> +130 XP
  const l4Pass1 = recordPowerplantGameResult(l4Fail.nextLedger, {
    gameId: 'start-up-simulator',
    score: 84,
    passed: true,
  });
  assert.equal(l4Pass1.isFirstCompletion, true);
  assert.equal(l4Pass1.newlyAwardedXp, POWERPLANT_GAME_XP_REWARDS['start-up-simulator']);
  assert.equal(l4Pass1.newlyAwardedXp, 130);

  // Replay Level 04 -> 0 duplicate XP
  const l4Pass2 = recordPowerplantGameResult(l4Pass1.nextLedger, {
    gameId: 'start-up-simulator',
    score: 98,
    passed: true,
  });
  assert.equal(l4Pass2.isFirstCompletion, false);
  assert.equal(l4Pass2.newlyAwardedXp, 0);
  assert.equal(l4Pass2.record.bestScore, 98);
  assert.equal(l4Pass2.record.attempts, 3);

  // Failing Level 06 -> 0 XP; First pass Level 06 -> +140 XP; Replay -> 0 XP
  const l6Fail = recordPowerplantGameResult(l4Pass2.nextLedger, {
    gameId: 'fire-emergency-mission',
    score: 65,
    passed: false,
  });
  assert.equal(l6Fail.newlyAwardedXp, 0);

  const l6Pass1 = recordPowerplantGameResult(l6Fail.nextLedger, {
    gameId: 'fire-emergency-mission',
    score: 92,
    passed: true,
  });
  assert.equal(l6Pass1.isFirstCompletion, true);
  assert.equal(l6Pass1.newlyAwardedXp, POWERPLANT_GAME_XP_REWARDS['fire-emergency-mission']);
  assert.equal(l6Pass1.newlyAwardedXp, 140);

  const l6Pass2 = recordPowerplantGameResult(l6Pass1.nextLedger, {
    gameId: 'fire-emergency-mission',
    score: 100,
    passed: true,
  });
  assert.equal(l6Pass2.isFirstCompletion, false);
  assert.equal(l6Pass2.newlyAwardedXp, 0);

  const finalSnap = computeGamificationSnapshot({
    profile: TEST_PROFILE,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: l6Pass2.nextLedger,
  });
  assert.equal(finalSnap.powerplantGameBonusXp, 270);
  assert.equal(finalSnap.totalXp, baseSnap.totalXp + 270);

  // Evaluate Powerplant Progression integrates Level 4 & Level 6 while keeping Level 7 not completed
  const prog = evaluatePowerplantProgression({
    completedChapters: TEST_PROFILE.completedChapters,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    powerplantGameRecords: l6Pass2.nextLedger.powerplantGameRecords,
  });
  assert.equal(prog.levels[3].gameCompleted, true);
  assert.equal(prog.levels[3].earnedGameXp, 130);
  assert.equal(prog.levels[3].status, 'completed');
  assert.equal(prog.levels[5].gameCompleted, true);
  assert.equal(prog.levels[5].earnedGameXp, 140);
  assert.equal(prog.levels[5].status, 'completed');
  assert.equal(prog.levels[6].gameCompleted, false);
  assert.equal(prog.levels[6].gameStatus, 'available');
});

test('Phase 4 views render cleanly in SSR, wire into App.tsx cleanly, and keep strictly 17 sidebar items', () => {
  const startupHtml = renderToStaticMarkup(
    React.createElement(StartUpSimulatorGameView, {
      onCompleteGame: () => {},
      onBackToHub: () => {},
      onOpenChapter: () => {},
    })
  );
  assert.ok(startupHtml.includes('Start-Up Simulator'));
  assert.ok(startupHtml.includes('Pneumatic Turbine Starting Torque Path'));
  assert.ok(startupHtml.includes('Air Turbine Starter (ATS)'));

  const fireHtml = renderToStaticMarkup(
    React.createElement(FireEmergencyGameView, {
      onCompleteGame: () => {},
      onBackToHub: () => {},
      onOpenChapter: () => {},
    })
  );
  assert.ok(fireHtml.includes('Fire Emergency Mission'));
  assert.ok(fireHtml.includes('Conceptual Nacelle Installation'));
  assert.ok(fireHtml.includes('QRH / AFM'));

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
  assert.ok(hubHtml.includes('Launch Start-Up Simulator'));
  assert.ok(hubHtml.includes('Launch Fire Emergency Mission'));
  assert.ok(hubHtml.includes('Launch Fault Detective'));
  assert.ok(!hubHtml.includes('Coming in Phase 5'));

  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes("activeView === 'start-up-simulator'"));
  assert.ok(appSrc.includes("activeView === 'fire-emergency-mission'"));

  // Sidebar items inside navItems must remain strictly unchanged (17 items, zero Phase 4 additions)
  const navStart = appSrc.indexOf('const navItems:');
  const navEnd = appSrc.indexOf('const visibleNavItems');
  const navSlice = appSrc.slice(navStart, navEnd);
  assert.equal((navSlice.match(/accentTone:/g) ?? []).length, 17);
});
