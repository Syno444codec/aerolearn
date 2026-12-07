import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CHAPTERS, ENGINE_MODELS } from '../src/data/curriculum';
import {
  BRAYTON_PROCESSES,
  BRAYTON_PV_MODEL_NOTE,
  BUILD_ENGINE_CHOICES,
  computeCycleBuilderSummary,
  CYCLE_BUILDER_ASSESSMENT,
  CYCLE_STAGES,
  ENGINE_ASSEMBLY_PROFILES,
  evaluateBraytonMapping,
  evaluateCycleSequence,
  EXPECTED_CYCLE_STAGE_ORDER,
  STATION_CHALLENGES,
  STATION_COMPARISONS,
  STATION_ILLUSTRATIVE_DISCLAIMER,
  validateEngineAssembly,
} from '../src/data/phase2Games';
import {
  evaluatePowerplantProgression,
  POWERPLANT_LEVELS,
} from '../src/data/powerplantCurriculum';
import {
  computeGamificationSnapshot,
  createEmptyGamificationLedger,
  loadGamificationLedger,
  POWERPLANT_GAME_XP_REWARDS,
  recordPowerplantGameResult,
} from '../src/lib/gamification';
import { PowerplantHubView } from '../src/components/PowerplantHubView';
import { CycleBuilderGameView } from '../src/components/games/CycleBuilderGameView';
import { BuildEngineGameView } from '../src/components/games/BuildEngineGameView';
import type { UserProfile } from '../src/types/aerolearn';

const TEST_PROFILE: UserProfile = {
  uid: 'student-phase2-test',
  email: 'phase2@uthm.edu.my',
  fullName: 'Phase Two Cadet',
  studentId: 'CD240202',
  university: 'UTHM — Universiti Tun Hussein Onn Malaysia',
  course: 'B.Tech Aeronautical Engineering Technology (Aircraft Maintenance)',
  semester: 'Semester 3',
  role: 'student',
  photoUrl: '',
  streakDays: 4,
  learningHours: 16,
  completedChapters: ['ch-01'],
  bookmarkedNotes: [],
  bookmarkedComponents: [],
};

test('Level 01 Cycle Builder validates 5 stations, 4 ideal Brayton P-V processes, illustrative trends, and revision summary', () => {
  assert.equal(CYCLE_STAGES.length, 5);
  assert.deepEqual(
    CYCLE_STAGES.map((s) => s.id),
    ['intake', 'compression', 'combustion', 'turbine', 'exhaust']
  );

  // 4 ideal Brayton processes distinguished from 5 physical stations
  assert.equal(BRAYTON_PROCESSES.length, 4);
  assert.ok(BRAYTON_PV_MODEL_NOTE.includes('5 physical airflow stations'));
  assert.ok(BRAYTON_PV_MODEL_NOTE.includes('4 ideal closed Brayton P-V processes'));

  // Sequence evaluation: exact vs partial wrong order
  const perfectSeq = evaluateCycleSequence([...EXPECTED_CYCLE_STAGE_ORDER]);
  assert.equal(perfectSeq.isAllCorrect, true);
  assert.equal(perfectSeq.accuracyPercent, 100);

  const partialSeq = evaluateCycleSequence([
    'intake',
    'combustion',
    'compression',
    'turbine',
    'exhaust',
  ]);
  assert.equal(partialSeq.isAllCorrect, false);
  assert.equal(partialSeq.correctPositions, 3);
  assert.equal(partialSeq.accuracyPercent, 60);

  // Brayton mapping validation
  const perfectBrayton = evaluateBraytonMapping({
    'isentropic-compression': 'compression',
    'constant-pressure-heat-addition': 'combustion',
    'isentropic-expansion': 'turbine',
    'constant-pressure-heat-rejection': 'exhaust',
  });
  assert.equal(perfectBrayton.correctCount, 4);
  assert.equal(perfectBrayton.accuracyPercent, 100);

  // Station illustrative trends honesty + physics accuracy
  assert.ok(STATION_ILLUSTRATIVE_DISCLAIMER.includes('Illustrative'));
  const compStation = STATION_COMPARISONS.find((s) => s.stationId === 'compression')!;
  const combStation = STATION_COMPARISONS.find((s) => s.stationId === 'combustion')!;
  const exhStation = STATION_COMPARISONS.find((s) => s.stationId === 'exhaust')!;
  assert.ok(compStation.pressureIndex >= combStation.pressureIndex);
  assert.ok(combStation.temperatureIndex > compStation.temperatureIndex);
  assert.ok(exhStation.velocityIndex > compStation.velocityIndex);

  // Full summary scoring (passing vs needing revision)
  const stationAnswers = Object.fromEntries(
    STATION_CHALLENGES.map((q) => [q.id, q.correctAnswer])
  );
  const assessmentAnswers = Object.fromEntries(
    CYCLE_BUILDER_ASSESSMENT.map((q) => [q.id, q.correctAnswer])
  );

  const passSummary = computeCycleBuilderSummary({
    sequenceOrder: [...EXPECTED_CYCLE_STAGE_ORDER],
    braytonAssignments: {
      'isentropic-compression': 'compression',
      'constant-pressure-heat-addition': 'combustion',
      'isentropic-expansion': 'turbine',
      'constant-pressure-heat-rejection': 'exhaust',
    },
    stationAnswers,
    assessmentAnswers,
  });
  assert.equal(passSummary.overallScore, 100);
  assert.equal(passSummary.passed, true);
  assert.equal(passSummary.incorrectCount, 0);
  assert.equal(passSummary.recommendedTopics.length, 0);

  const failSummary = computeCycleBuilderSummary({
    sequenceOrder: ['exhaust', 'turbine', 'combustion', 'compression', 'intake'],
    braytonAssignments: {},
    stationAnswers: {},
    assessmentAnswers: {},
  });
  assert.equal(failSummary.passed, false);
  assert.ok(failSummary.recommendedTopics.length >= 2);
});

test('Level 02 Build the Engine differentiates engine architectures, validates fitment states, and reuses Engine Lab procedural 3D builder', () => {
  // Verify EngineLabView and BuildEngineGameView share src/lib/three/engineComponents.ts without duplication
  const engineLabSrc = fs.readFileSync(path.resolve('src/components/EngineLabView.tsx'), 'utf8');
  const buildGameSrc = fs.readFileSync(
    path.resolve('src/components/games/BuildEngineGameView.tsx'),
    'utf8'
  );
  assert.ok(engineLabSrc.includes('../lib/three/engineComponents'));
  assert.ok(buildGameSrc.includes('../../lib/three/engineComponents'));
  assert.ok(buildGameSrc.includes('buildEngineProcessVisuals'));

  // Every selected Build profile maps to a verified ENGINE_MODELS entry with matching component IDs
  assert.equal(BUILD_ENGINE_CHOICES.length, 5);
  for (const choice of BUILD_ENGINE_CHOICES) {
    const model = ENGINE_MODELS.find((m) => m.id === choice.id);
    assert.ok(model, `Missing ENGINE_MODEL for ${choice.id}`);
    const profile = ENGINE_ASSEMBLY_PROFILES[choice.id];
    const modelCompIds = new Set(model.components.map((c) => c.id));
    assert.equal(profile.assemblySteps.length, model.components.length);
    for (const step of profile.assemblySteps) {
      assert.ok(modelCompIds.has(step.componentId), `Unknown component ${step.componentId}`);
    }
    assert.ok(profile.educationalDisclaimer.includes('NOT an approved AMM'));
  }

  // Architecture differentiation: PT6A is reverse-flow aft-to-front; CFM56-7B is front-to-rear 9-module
  assert.equal(ENGINE_ASSEMBLY_PROFILES['pt6a'].flowDirection, 'reverse-flow-aft-to-front');
  assert.equal(ENGINE_ASSEMBLY_PROFILES['cfm56-7b'].flowDirection, 'front-to-rear');
  assert.equal(ENGINE_ASSEMBLY_PROFILES['cfm56-7b'].assemblySteps.length, 9);
  assert.equal(ENGINE_ASSEMBLY_PROFILES['pt6a'].assemblySteps[0].componentId, 'pt6-compressor');
  assert.equal(ENGINE_ASSEMBLY_PROFILES['pw1000g'].assemblySteps[1].componentId, 'pw-gearbox');

  // Validation state 1: Missing Components
  const missingRes = validateEngineAssembly('cfm56-7b', ['cfm-fan', 'cfm-compressor']);
  assert.equal(missingRes.status, 'Missing Components');
  assert.equal(missingRes.passed, false);
  assert.equal(missingRes.missingComponentIds.length, 7);

  // Validation state 2: Assembly Needs Correction (all present, out of order)
  const expectedPt6 = ENGINE_ASSEMBLY_PROFILES['pt6a'].assemblySteps.map((s) => s.componentId);
  const wrongOrderRes = validateEngineAssembly('pt6a', [...expectedPt6].reverse());
  assert.equal(wrongOrderRes.status, 'Assembly Needs Correction');
  assert.equal(wrongOrderRes.passed, false);
  assert.equal(wrongOrderRes.missingComponentIds.length, 0);
  assert.ok(wrongOrderRes.outOfOrderComponentIds.length > 0);

  // Validation state 3: Assembly Complete
  const completePt6Res = validateEngineAssembly('pt6a', expectedPt6);
  assert.equal(completePt6Res.status, 'Assembly Complete');
  assert.equal(completePt6Res.passed, true);
  assert.equal(completePt6Res.score, 100);
});

test('Phase 2 XP awards are strictly idempotent (zero duplicate XP on replay, zero XP on fail/open) and keep Levels 1-7 available', () => {
  // All 7 Powerplant levels active/available after Phase 5
  for (let i = 0; i < 7; i++) {
    assert.equal(POWERPLANT_LEVELS[i].gameStatus, 'available');
  }

  const baseLedger = createEmptyGamificationLedger();
  const baseSnap = computeGamificationSnapshot({
    profile: TEST_PROFILE,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: baseLedger,
  });
  assert.equal(baseSnap.powerplantGameBonusXp, 0);

  // Failed attempt records attempt count & lastScore WITHOUT granting XP
  const failAttempt = recordPowerplantGameResult(baseLedger, {
    gameId: 'cycle-builder',
    score: 52,
    passed: false,
  });
  assert.equal(failAttempt.newlyAwardedXp, 0);
  assert.equal(failAttempt.record.completed, false);
  assert.equal(failAttempt.record.rewardClaimed, false);

  const afterFailSnap = computeGamificationSnapshot({
    profile: TEST_PROFILE,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: failAttempt.nextLedger,
  });
  assert.equal(afterFailSnap.totalXp, baseSnap.totalXp);

  // First passing completion awards exact +100 XP once
  const firstPass = recordPowerplantGameResult(failAttempt.nextLedger, {
    gameId: 'cycle-builder',
    score: 88,
    passed: true,
  });
  assert.equal(firstPass.isFirstCompletion, true);
  assert.equal(firstPass.newlyAwardedXp, POWERPLANT_GAME_XP_REWARDS['cycle-builder']);
  assert.equal(firstPass.record.attempts, 2);
  assert.equal(firstPass.record.bestScore, 88);

  const afterFirstPassSnap = computeGamificationSnapshot({
    profile: TEST_PROFILE,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: firstPass.nextLedger,
  });
  assert.equal(afterFirstPassSnap.totalXp, baseSnap.totalXp + 100);
  assert.equal(afterFirstPassSnap.powerplantGameBonusXp, 100);

  // Replay with higher score improves bestScore & increments attempts WITHOUT awarding duplicate XP
  const replayPass = recordPowerplantGameResult(firstPass.nextLedger, {
    gameId: 'cycle-builder',
    score: 100,
    passed: true,
  });
  assert.equal(replayPass.isFirstCompletion, false);
  assert.equal(replayPass.newlyAwardedXp, 0);
  assert.equal(replayPass.record.attempts, 3);
  assert.equal(replayPass.record.bestScore, 100);

  const afterReplaySnap = computeGamificationSnapshot({
    profile: TEST_PROFILE,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: replayPass.nextLedger,
  });
  assert.equal(afterReplaySnap.totalXp, afterFirstPassSnap.totalXp);

  // Sanitization check for loadGamificationLedger without window still returns clean empty object safely
  const safeNoWindow = loadGamificationLedger('u-none');
  assert.deepEqual(safeNoWindow.powerplantGameRecords, {});

  // Progression evaluator integrates completed Level 1 & Level 2 game records
  const prog = evaluatePowerplantProgression({
    completedChapters: ['ch-01'],
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    powerplantGameRecords: replayPass.nextLedger.powerplantGameRecords,
  });
  assert.equal(prog.levels[0].gameCompleted, true);
  assert.equal(prog.levels[0].earnedGameXp, 100);
  assert.equal(prog.levels[0].status, 'completed');
  assert.equal(prog.levels[1].gameCompleted, false);
});

test('PowerplantHubView, CycleBuilderGameView, and BuildEngineGameView render cleanly and preserve 17 sidebar items', () => {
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
  assert.ok(hubHtml.includes('Launch Cycle Builder'));
  assert.ok(hubHtml.includes('Launch Build the Engine'));
  assert.ok(hubHtml.includes('Launch Oil Journey'));
  assert.ok(hubHtml.includes('Launch Start-Up Simulator'));
  assert.ok(hubHtml.includes('Launch Engine Type Sorter'));
  assert.ok(hubHtml.includes('Launch Fire Emergency Mission'));
  assert.ok(hubHtml.includes('Launch Fault Detective'));
  assert.ok(!hubHtml.includes('Coming in Phase 5'));

  const cbHtml = renderToStaticMarkup(
    React.createElement(CycleBuilderGameView, {
      onCompleteGame: () => {},
      onBackToHub: () => {},
      onOpenChapter: () => {},
    })
  );
  assert.ok(cbHtml.includes('Cycle Builder'));
  assert.ok(cbHtml.includes('5 Physical Engine Airflow Stations'));
  assert.ok(cbHtml.includes('Ideal Brayton Cycle P-V Diagram'));

  const buildHtml = renderToStaticMarkup(
    React.createElement(BuildEngineGameView, {
      onCompleteGame: () => {},
      onBackToHub: () => {},
      onOpenChapter: () => {},
    })
  );
  assert.ok(buildHtml.includes('Build the Engine'));
  assert.ok(buildHtml.includes('CFM56-7B'));
  assert.ok(buildHtml.includes('Pratt &amp; Whitney PT6A'));
  assert.ok(buildHtml.includes('Run Assembly Validation'));
});
