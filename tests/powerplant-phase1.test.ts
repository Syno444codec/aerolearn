import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  APU_SPECIFICATIONS,
  CHAPTERS,
  ENGINE_MODELS,
  ENGINEERING_PROBLEMS,
  INSPECTION_SCENARIOS,
  QUIZ_SETS,
} from '../src/data/curriculum';
import {
  evaluatePowerplantProgression,
  POWERPLANT_LEVELS,
} from '../src/data/powerplantCurriculum';
import { getAircraftById } from '../src/data/aircraftCatalogue';
import { verifyGlobalKnowledgeLibraryIntegrity } from '../src/data/globalKnowledgeLibrary';
import { PowerplantHubView } from '../src/components/PowerplantHubView';
import type { UserProfile } from '../src/types/aerolearn';

test('POWERPLANT_LEVELS covers Levels 1-7 and maps strictly to existing verified IDs', () => {
  assert.equal(POWERPLANT_LEVELS.length, 7);

  const chapterIds = new Set(CHAPTERS.map((c) => c.id));
  const engineIds = new Set(ENGINE_MODELS.map((e) => e.id));
  const inspectionIds = new Set(INSPECTION_SCENARIOS.map((s) => s.id));
  const problemIds = new Set(ENGINEERING_PROBLEMS.map((p) => p.id));
  const quizIds = new Set(QUIZ_SETS.map((q) => q.id));

  // Verify Chapters 09-12 cleanly cover Levels 3-6 without duplicating IDs
  assert.equal(chapterIds.size, CHAPTERS.length);
  for (const chId of ['ch-09', 'ch-10', 'ch-11', 'ch-12']) {
    assert.ok(chapterIds.has(chId), `Expected new chapter ${chId} in CHAPTERS`);
  }

  // Verify Global Knowledge Library automatically resolves all chapters cleanly
  const integrity = verifyGlobalKnowledgeLibraryIntegrity();
  assert.equal(integrity.valid, true, 'Global Knowledge Library integrity must hold after adding ch-09..ch-12');

  const expectedTitles = [
    [1, 'Fundamentals', 'Cycle Builder'],
    [2, 'Engine Sections', 'Build the Engine'],
    [3, 'Oil and Fuel', 'Oil Journey'],
    [4, 'Air, Starting and Indication', 'Start-Up Simulator'],
    [5, 'Engine Types and APU', 'Engine Type Sorter'],
    [6, 'Installation and Fire', 'Fire Emergency Mission'],
    [7, 'Monitoring and Storage', 'Fault Detective'],
  ] as const;

  POWERPLANT_LEVELS.forEach((spec, idx) => {
    const [expLevel, expTitle, expGame] = expectedTitles[idx];
    assert.equal(spec.level, expLevel);
    assert.equal(spec.title, expTitle);
    assert.equal(spec.gameTitle, expGame);
    assert.equal(spec.gameStatus, 'available');

    assert.ok(chapterIds.has(spec.modules.recommendedChapterId));
    spec.modules.chapterIds.forEach((id) => assert.ok(chapterIds.has(id), `Invalid chapterId: ${id}`));
    spec.modules.engineLabIds.forEach((id) => assert.ok(engineIds.has(id), `Invalid engineLabId: ${id}`));
    spec.modules.inspectionScenarioIds.forEach((id) =>
      assert.ok(inspectionIds.has(id), `Invalid inspectionScenarioId: ${id}`)
    );
    spec.modules.problemIds.forEach((id) => assert.ok(problemIds.has(id), `Invalid problemId: ${id}`));
    spec.modules.quizSetIds.forEach((id) => assert.ok(quizIds.has(id), `Invalid quizSetId: ${id}`));
    spec.modules.hangarAircraftIds.forEach((id) =>
      assert.ok(getAircraftById(id), `Invalid hangarAircraftId: ${id}`)
    );
  });

  // APU specs explicitly labeled as data_profile_only (no fake 3D claim)
  assert.ok(APU_SPECIFICATIONS.length >= 2);
  APU_SPECIFICATIONS.forEach((apu) => {
    assert.equal(apu.modelAvailability, 'data_profile_only');
    assert.equal(apu.powerplantLevel, 5);
  });
});

test('evaluatePowerplantProgression computes read-only readiness without fake XP or auto-completion', () => {
  const emptyProgress = evaluatePowerplantProgression({
    completedChapters: [],
    quizAttempts: [],
    problemAttempts: [],
    inspectionReports: [],
  });
  assert.equal(emptyProgress.levels.length, 7);
  assert.equal(emptyProgress.overallCompletionPercent, 0);
  assert.equal(emptyProgress.levelsCompleted, 0);
  assert.equal(emptyProgress.currentSuggestedLevel, 1);
  emptyProgress.levels.forEach((rec) => {
    assert.equal(rec.status, 'not_started');
    assert.equal(rec.earnedGameXp, 0);
    assert.equal(rec.gameCompleted, false);
    assert.equal(rec.gameStatus, 'available');
  });

  const partialProgress = evaluatePowerplantProgression({
    completedChapters: ['ch-01'],
    quizAttempts: [
      {
        id: 'qa-1',
        userId: 'u1',
        quizId: 'quiz-gas-turbine',
        quizTitle: 'Gas Turbine & Compressor Systems Assessment',
        category: 'Gas Turbine Engines',
        difficulty: 'Intermediate',
        score: 40,
        totalMarks: 50,
        percentage: 80,
        timeTakenSec: 120,
        weakTopics: [],
        createdAt: new Date().toISOString(),
      },
    ],
    problemAttempts: [
      {
        id: 'pa-1',
        userId: 'u1',
        problemId: 'prob-01',
        category: 'Gas Turbine Performance',
        difficulty: 'Intermediate',
        isCorrect: true,
        submittedAnswer: '50.4',
        createdAt: new Date().toISOString(),
      },
    ],
    inspectionReports: [],
  });

  assert.equal(partialProgress.levels[0].status, 'completed');
  assert.equal(partialProgress.levels[0].completionPercent, 100);
  assert.equal(partialProgress.levels[0].earnedGameXp, 0);
  assert.equal(partialProgress.currentSuggestedLevel, 2);
});

test('PowerplantHubView renders 7 levels cleanly and contextual routes are restored in App.tsx', () => {
  const dummyProfile: UserProfile = {
    uid: 'student-test',
    email: 'student@uthm.edu.my',
    fullName: 'Test Student',
    studentId: 'CD240099',
    university: 'UTHM — Universiti Tun Hussein Onn Malaysia',
    course: 'B.Tech Aeronautical Engineering Technology (Aircraft Maintenance)',
    semester: 'Semester 3',
    role: 'student',
    photoUrl: '',
    streakDays: 3,
    learningHours: 12,
    completedChapters: ['ch-01'],
    bookmarkedNotes: [],
    bookmarkedComponents: [],
  };

  const html = renderToStaticMarkup(
    React.createElement(PowerplantHubView, {
      profile: dummyProfile,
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

  assert.ok(html.includes('Powerplant Missions Hub'));
  assert.ok(html.includes('Cycle Builder'));
  assert.ok(html.includes('Build the Engine'));
  assert.ok(html.includes('Oil Journey'));
  assert.ok(html.includes('Start-Up Simulator'));
  assert.ok(html.includes('Engine Type Sorter'));
  assert.ok(html.includes('Fire Emergency Mission'));
  assert.ok(html.includes('Fault Detective'));
  assert.ok(html.includes('Educational Data Profile Only'));

  const appSrc = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.match(appSrc, /onOpenWeaknessAnalysis=\{\(\) => setActiveView\('weakness-analysis'\)\}/);
  assert.ok(appSrc.includes("onOpenFlashcards={() => setActiveView('flashcards-glossary')}"));
  assert.ok(appSrc.includes("onOpenStudyPlanner={() => setActiveView('study-planner')}"));
  assert.equal((appSrc.match(/id:\s*'powerplant-hub'/g) ?? []).length, 1);
});
