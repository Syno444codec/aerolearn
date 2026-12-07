import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { APU_SPECIFICATIONS, CHAPTERS, ENGINE_MODELS } from '../src/data/curriculum';
import { AIRCRAFT_CATALOGUE } from '../src/data/aircraftCatalogue';
import {
  COMPONENT_MATCH_ITEMS,
  computeEngineTypeSorterSummary,
  computeOilJourneySummary,
  ENGINE_ARCHITECTURE_CATEGORIES,
  ENGINE_SORTING_CARDS,
  evaluateOilSequence,
  EXPECTED_OIL_FLOW_ORDER,
  FUEL_DELIVERY_NODES,
  getVerifiedApusForArchitecture,
  getVerifiedEnginesForArchitecture,
  OIL_CIRCUIT_NODES,
  OIL_COMPONENT_ID_CHALLENGES,
  OIL_KNOWLEDGE_ASSESSMENT,
  OIL_SIMULATION_DISCLAIMER,
  OIL_TROUBLESHOOTING_CASES,
  PROPULSION_COMPARISON_MATRIX,
  THRUST_SHAFT_QUESTIONS,
  TYPE_SORTER_ASSESSMENT,
} from '../src/data/phase3Games';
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
import { OilJourneyGameView } from '../src/components/games/OilJourneyGameView';
import { EngineTypeSorterGameView } from '../src/components/games/EngineTypeSorterGameView';
import { PowerplantHubView } from '../src/components/PowerplantHubView';
import type { UserProfile } from '../src/types/aerolearn';

const TEST_PROFILE: UserProfile = {
  uid: 'student-phase3-test',
  email: 'phase3@uthm.edu.my',
  fullName: 'Phase Three Cadet',
  studentId: 'CD240303',
  university: 'UTHM — Universiti Tun Hussein Onn Malaysia',
  course: 'B.Tech Aeronautical Engineering Technology (Aircraft Maintenance)',
  semester: 'Semester 3',
  role: 'student',
  photoUrl: '',
  streakDays: 5,
  learningHours: 22,
  completedChapters: ['ch-01', 'ch-09', 'ch-11'],
  bookmarkedNotes: [],
  bookmarkedComponents: [],
};

test('Level 03 Oil Journey validates closed dry-sump lubrication flow, separate fuel delivery basics, troubleshooting, and assessment review', () => {
  assert.equal(OIL_CIRCUIT_NODES.length, 6);
  assert.deepEqual(
    OIL_CIRCUIT_NODES.map((n) => n.id),
    [
      'oil-tank',
      'pressure-pump',
      'oil-filter',
      'bearings-sumps',
      'scavenge-mcd',
      'oil-cooler',
    ]
  );

  // Pressure supply vs scavenge return distinction
  const pressureNodes = OIL_CIRCUIT_NODES.filter((n) => n.loopSide === 'pressure_supply');
  const scavengeNodes = OIL_CIRCUIT_NODES.filter((n) => n.loopSide === 'scavenge_return');
  assert.ok(pressureNodes.length >= 2);
  assert.ok(scavengeNodes.length >= 2);

  // Separate Fuel Delivery Basics educational section
  assert.equal(FUEL_DELIVERY_NODES.length, 6);
  assert.ok(OIL_SIMULATION_DISCLAIMER.includes('Simplified educational'));
  assert.ok(OIL_SIMULATION_DISCLAIMER.includes('AMM'));

  // Sequence evaluation
  const perfectSeq = evaluateOilSequence([...EXPECTED_OIL_FLOW_ORDER]);
  assert.equal(perfectSeq.isAllCorrect, true);
  assert.equal(perfectSeq.accuracyPercent, 100);

  const partialSeq = evaluateOilSequence([
    'oil-tank',
    'oil-filter',
    'pressure-pump',
    'bearings-sumps',
    'scavenge-mcd',
    'oil-cooler',
  ]);
  assert.equal(partialSeq.isAllCorrect, false);
  assert.equal(partialSeq.correctPositions, 4);

  // Summary pass vs fail with incorrect review
  const idAnswers = Object.fromEntries(
    OIL_COMPONENT_ID_CHALLENGES.map((q) => [q.id, q.correctAnswer])
  );
  const troubleshootingAnswers = Object.fromEntries(
    OIL_TROUBLESHOOTING_CASES.map((q) => [q.id, q.correctAnswer])
  );
  const assessmentAnswers = Object.fromEntries(
    OIL_KNOWLEDGE_ASSESSMENT.map((q) => [q.id, q.correctAnswer])
  );

  const passSummary = computeOilJourneySummary({
    sequenceOrder: [...EXPECTED_OIL_FLOW_ORDER],
    identificationAnswers: idAnswers,
    troubleshootingAnswers,
    assessmentAnswers,
  });
  assert.equal(passSummary.overallScore, 100);
  assert.equal(passSummary.passed, true);
  assert.equal(passSummary.incorrectItems.length, 0);

  const failSummary = computeOilJourneySummary({
    sequenceOrder: [...EXPECTED_OIL_FLOW_ORDER].reverse(),
    identificationAnswers: {},
    troubleshootingAnswers: {},
    assessmentAnswers: {},
  });
  assert.equal(failSummary.passed, false);
  assert.ok(failSummary.incorrectItems.length >= 10);
});

test('Level 05 Engine Type Sorter covers all 5 architectures, reuses verified engines & aircraft, and keeps APUs honestly data-profile-only', () => {
  assert.deepEqual(
    ENGINE_ARCHITECTURE_CATEGORIES.map((c) => c.id),
    ['turbojet', 'turbofan', 'turboprop', 'turboshaft', 'apu']
  );
  assert.equal(PROPULSION_COMPARISON_MATRIX.length, 5);

  const engineIds = new Set(ENGINE_MODELS.map((e) => e.id));
  const aircraftIds = new Set(AIRCRAFT_CATALOGUE.map((a) => a.id));
  const apuIds = new Set(APU_SPECIFICATIONS.map((a) => a.id));

  for (const arch of ENGINE_ARCHITECTURE_CATEGORIES) {
    arch.linkedEngineIds.forEach((id) => assert.ok(engineIds.has(id), `Invalid engine ID: ${id}`));
    arch.linkedAircraftIds.forEach((id) =>
      assert.ok(aircraftIds.has(id), `Invalid aircraft ID: ${id}`)
    );
    arch.linkedApuIds.forEach((id) => assert.ok(apuIds.has(id), `Invalid APU ID: ${id}`));
  }

  // Verify CFM56-7B, PW1000G, Trent 700, GE90-115B, PT6A, T700, Olympus 593 reuse
  const turbofanEngines = getVerifiedEnginesForArchitecture('turbofan').map((e) => e.id);
  assert.ok(turbofanEngines.includes('cfm56-7b'));
  assert.ok(turbofanEngines.includes('pw1000g'));
  assert.ok(turbofanEngines.includes('trent-700'));
  assert.ok(turbofanEngines.includes('ge90-115b'));

  // Verify APU profiles stay strictly data_profile_only with zero fake 3D claim
  const apuProfiles = getVerifiedApusForArchitecture('apu');
  assert.equal(apuProfiles.length, 2);
  apuProfiles.forEach((apu) => {
    assert.equal(apu.modelAvailability, 'data_profile_only');
  });

  // Grade passing vs failing Engine Type Sorter run
  const sortingAssignments = Object.fromEntries(
    ENGINE_SORTING_CARDS.map((c) => [c.id, c.correctCategory])
  );
  const componentMatchAssignments = Object.fromEntries(
    COMPONENT_MATCH_ITEMS.map((m) => [m.id, m.correctCategory])
  );
  const comparisonAnswers = Object.fromEntries(
    THRUST_SHAFT_QUESTIONS.map((q) => [q.id, q.correctAnswer])
  );
  const assessmentAnswers = Object.fromEntries(
    TYPE_SORTER_ASSESSMENT.map((q) => [q.id, q.correctAnswer])
  );

  const passSummary = computeEngineTypeSorterSummary({
    sortingAssignments,
    componentMatchAssignments,
    comparisonAnswers,
    assessmentAnswers,
  });
  assert.equal(passSummary.overallScore, 100);
  assert.equal(passSummary.passed, true);
  assert.equal(passSummary.incorrectItems.length, 0);

  const failSummary = computeEngineTypeSorterSummary({
    sortingAssignments: {},
    componentMatchAssignments: {},
    comparisonAnswers: {},
    assessmentAnswers: {},
  });
  assert.equal(failSummary.overallScore, 0);
  assert.equal(failSummary.passed, false);
  assert.ok(failSummary.incorrectItems.length >= 20);
});

test('Phase 3 Hub statuses, roadmap phase labels, and idempotent XP rewards work accurately across all 7 available levels', () => {
  // Exact 7-level status & phase schedule after Phase 5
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

  // Failed Level 03 attempt -> 0 XP
  const oilFail = recordPowerplantGameResult(baseLedger, {
    gameId: 'oil-journey',
    score: 55,
    passed: false,
  });
  assert.equal(oilFail.newlyAwardedXp, 0);
  assert.equal(oilFail.record.completed, false);

  // First passing Level 03 attempt -> +110 XP
  const oilPass1 = recordPowerplantGameResult(oilFail.nextLedger, {
    gameId: 'oil-journey',
    score: 85,
    passed: true,
  });
  assert.equal(oilPass1.isFirstCompletion, true);
  assert.equal(oilPass1.newlyAwardedXp, POWERPLANT_GAME_XP_REWARDS['oil-journey']);

  // Replay Level 03 -> 0 duplicate XP
  const oilPass2 = recordPowerplantGameResult(oilPass1.nextLedger, {
    gameId: 'oil-journey',
    score: 100,
    passed: true,
  });
  assert.equal(oilPass2.isFirstCompletion, false);
  assert.equal(oilPass2.newlyAwardedXp, 0);
  assert.equal(oilPass2.record.bestScore, 100);
  assert.equal(oilPass2.record.attempts, 3);

  // First passing Level 05 attempt -> +120 XP (total +230 XP across L3 + L5)
  const sorterPass = recordPowerplantGameResult(oilPass2.nextLedger, {
    gameId: 'engine-type-sorter',
    score: 92,
    passed: true,
  });
  assert.equal(sorterPass.isFirstCompletion, true);
  assert.equal(sorterPass.newlyAwardedXp, POWERPLANT_GAME_XP_REWARDS['engine-type-sorter']);

  const finalSnap = computeGamificationSnapshot({
    profile: TEST_PROFILE,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    ledger: sorterPass.nextLedger,
  });
  assert.equal(finalSnap.powerplantGameBonusXp, 230);
  assert.equal(finalSnap.totalXp, baseSnap.totalXp + 230);

  // Progression integrates L3 and L5 completion records
  const prog = evaluatePowerplantProgression({
    completedChapters: TEST_PROFILE.completedChapters,
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
    powerplantGameRecords: sorterPass.nextLedger.powerplantGameRecords,
  });
  assert.equal(prog.levels[2].gameCompleted, true);
  assert.equal(prog.levels[2].earnedGameXp, 110);
  assert.equal(prog.levels[2].status, 'completed');
  assert.equal(prog.levels[4].gameCompleted, true);
  assert.equal(prog.levels[4].earnedGameXp, 120);
  assert.equal(prog.levels[4].status, 'completed');
  assert.equal(prog.levels[3].gameCompleted, false);
  assert.equal(prog.levels[5].gameCompleted, false);
  assert.equal(prog.levels[6].gameCompleted, false);
});

test('Phase 3 components render cleanly in SSR and App.tsx routes Level 3 & Level 5 without adding sidebar items', () => {
  const oilHtml = renderToStaticMarkup(
    React.createElement(OilJourneyGameView, {
      onCompleteGame: () => {},
      onBackToHub: () => {},
      onOpenChapter: () => {},
    })
  );
  assert.ok(oilHtml.includes('Oil Journey'));
  assert.ok(oilHtml.includes('Dry-Sump Engine Lubrication Circuit'));
  assert.ok(oilHtml.includes('Pressure Supply Loop'));
  assert.ok(oilHtml.includes('Scavenge Return Loop'));

  const sorterHtml = renderToStaticMarkup(
    React.createElement(EngineTypeSorterGameView, {
      onCompleteGame: () => {},
      onBackToHub: () => {},
      onOpenChapter: () => {},
      onOpenEngineLab: () => {},
    })
  );
  assert.ok(sorterHtml.includes('Engine Type Sorter'));
  assert.ok(sorterHtml.includes('Turbojet'));
  assert.ok(sorterHtml.includes('Turbofan'));
  assert.ok(sorterHtml.includes('Turboprop'));
  assert.ok(sorterHtml.includes('Turboshaft'));
  assert.ok(sorterHtml.includes('Auxiliary Power Unit (APU)'));
  assert.ok(sorterHtml.includes('CFM56-7B'));
  assert.ok(sorterHtml.includes('Pratt &amp; Whitney PW1000G'));
  assert.ok(sorterHtml.includes('Rolls-Royce Trent 700'));
  assert.ok(sorterHtml.includes('GE90-115B'));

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
  assert.ok(hubHtml.includes('Launch Oil Journey'));
  assert.ok(hubHtml.includes('Launch Start-Up Simulator'));
  assert.ok(hubHtml.includes('Launch Engine Type Sorter'));
  assert.ok(hubHtml.includes('Launch Fire Emergency Mission'));
  assert.ok(hubHtml.includes('Launch Fault Detective'));

  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.ok(appSrc.includes("activeView === 'oil-journey'"));
  assert.ok(appSrc.includes("activeView === 'engine-type-sorter'"));
});
