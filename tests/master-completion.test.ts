import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CHAPTERS, QUIZ_SETS } from '../src/data/curriculum';
import {
  GLOBAL_KNOWLEDGE_LIBRARY_COUNTS,
  verifyGlobalKnowledgeLibraryIntegrity,
} from '../src/data/globalKnowledgeLibrary';
import {
  PBS_PILOT_DRAFT_BUNDLE,
  PBS_PROPOSED_VERIFICATION_LABEL,
} from '../src/data/pbsPilotDraft';
import { buildChapterRevisionQuiz } from '../src/lib/chapterQuizFallback';
import {
  PROBLEM_CATEGORIES,
  resolveProblemCategoryFilter,
} from '../src/components/ProblemSolvingView';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf-8');
}

test('Master Completion 1: buildChapterRevisionQuiz resolves certified quizzes and domain-grounded fallbacks without boilerplate', () => {
  // Exact category match returns registered quiz set
  const ch1 = CHAPTERS.find((c) => c.id === 'ch-01');
  assert.ok(ch1, 'Chapter 01 must exist');
  const ch1Quiz = buildChapterRevisionQuiz(ch1, CHAPTERS, QUIZ_SETS);
  assert.equal(ch1Quiz.id, 'quiz-gas-turbine');

  // Chapters without exact category quiz (ch-05 Piston Engines, ch-07 Aircraft Structures, ch-08 Human Factors)
  for (const chapterId of ['ch-05', 'ch-07', 'ch-08']) {
    const ch = CHAPTERS.find((c) => c.id === chapterId);
    assert.ok(ch, `Expected ${chapterId} in CHAPTERS`);
    const generated = buildChapterRevisionQuiz(ch, CHAPTERS, QUIZ_SETS);
    assert.equal(generated.id, `quiz-gen-${chapterId}`);
    assert.ok(
      generated.questions.length >= 2,
      `Expected at least 2 domain-grounded questions for ${chapterId}`
    );

    for (const q of generated.questions) {
      const opts = q.options ?? [];
      assert.equal(
        opts.includes('Standard operational compliance per AMM guidelines'),
        false,
        'Must not emit legacy boilerplate distractor'
      );
      assert.equal(
        opts.includes('Visual alignment tolerance check only'),
        false,
        'Must not emit legacy boilerplate distractor'
      );
      assert.ok(
        opts.includes(q.correctAnswer),
        `Question ${q.id} options must contain exact correctAnswer`
      );
      assert.equal(
        new Set(opts).size,
        4,
        `Question ${q.id} must have 4 distinct answer options`
      );
    }
  }
});

test('Master Completion 2: ChapterNotesView uses buildChapterRevisionQuiz fallback helper', () => {
  const source = readProjectFile('src/components/ChapterNotesView.tsx');
  assert.match(source, /import\s*\{\s*buildChapterRevisionQuiz\s*\}\s*from\s*'\.\.\/lib\/chapterQuizFallback'/);
  assert.match(source, /buildChapterRevisionQuiz\(activeChapter,\s*chapters,\s*quizzes\)/);
  assert.equal(
    source.includes('Standard operational compliance per AMM guidelines'),
    false,
    'ChapterNotesView must no longer contain hardcoded identical placeholder quiz options'
  );
});

test('Master Completion 3: ProblemSolvingView uses exact normalized category filter and AeroEmptyState when zero matches', () => {
  const source = readProjectFile('src/components/ProblemSolvingView.tsx');
  assert.match(source, /p\.category\.trim\(\)\.toLowerCase\(\)\s*===\s*normalizedFilter/);
  assert.equal(
    source.includes("categoryFilter.split(' ')[0]"),
    false,
    'Loose split(" ")[0] prefix filter must be removed'
  );
  assert.match(source, /<AeroEmptyState/);
  assert.match(source, /Reset Problem Filters/);
  assert.match(source, /activeProblem:\s*EngineeringProblem\s*\|\s*null/);
});

test('Master Completion 4: AdminPortalView wires onCreateSubject, Global Knowledge Library, PBS draft outline, cohort monitoring, and Dark Cockpit primitives', () => {
  const source = readProjectFile('src/components/admin/AdminPortalView.tsx');
  assert.match(source, /onCreateSubject\(/);
  assert.match(source, /Create Subject/);
  assert.match(source, /Create Institutional Subject/);
  assert.match(source, /GLOBAL_KNOWLEDGE_LIBRARY_COUNTS/);
  assert.match(source, /verifyGlobalKnowledgeLibraryIntegrity/);
  assert.match(source, /PBS_PILOT_DRAFT_BUNDLE/);
  assert.match(source, /PBS_PROPOSED_VERIFICATION_LABEL/);
  assert.match(source, /monitoringSummary/);
  assert.match(source, /Learners in Scope/);
  assert.match(source, /<AeroModal/);
  assert.equal(
    source.includes('fixed inset-0 z-50 bg-black/40'),
    false,
    'Legacy raw fixed modal overlays should be migrated to AeroModal'
  );
  assert.equal(
    source.includes('bg-white border border-slate-200'),
    false,
    'Legacy light-only AdminPortalView panels should use AeroPanel / Dark Cockpit tokens'
  );
});

test('Master Completion 5: Global Knowledge Library integrity & PBS Pilot Draft safety invariants hold', () => {
  const integrity = verifyGlobalKnowledgeLibraryIntegrity();
  assert.equal(integrity.valid, true);
  assert.equal(integrity.missingReferences.length, 0);
  assert.ok(GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.total >= 50);

  assert.equal(PBS_PILOT_DRAFT_BUNDLE.verificationStatus, 'proposed');
  assert.equal(PBS_PILOT_DRAFT_BUNDLE.verificationLabel, PBS_PROPOSED_VERIFICATION_LABEL);
  assert.equal(PBS_PILOT_DRAFT_BUNDLE.programme.metadata?.autoEnrollStudents, false);
  assert.equal(PBS_PILOT_DRAFT_BUNDLE.semesters.length, 6);
});

test('Master Completion 6: AdminLecturerPanel supports multi-question quiz authoring, configurable correct answers, and Dark Cockpit UI primitives', () => {
  const source = readProjectFile('src/components/AdminLecturerPanel.tsx');
  assert.match(source, /draftQuestions/);
  assert.match(source, /qCorrectIdx/);
  assert.match(source, /handleStageQuestion/);
  assert.match(source, /buildCurrentDraftQuestion/);
  assert.match(source, /GLOBAL_KNOWLEDGE_LIBRARY_COUNTS/);
  assert.match(source, /<AeroPageHeader/);
  assert.match(source, /<AeroPanel/);
  assert.equal(
    source.includes("qOpt2.trim() || 'Option B'"),
    false,
    'Dummy Option B/C fallback text must not be injected'
  );
  assert.equal(
    source.includes('bg-white rounded-2xl border border-slate-200'),
    false,
    'Legacy light-only card styling must not remain in AdminLecturerPanel'
  );
});

test('Master Completion 7: Server AI endpoints use supported gemini-4-hydrogen model and declare server-side capability', () => {
  const serverSource = readProjectFile('server.ts');
  const metadataRaw = readProjectFile('metadata.json');
  const metadata = JSON.parse(metadataRaw) as { majorCapabilities?: string[] };

  assert.match(serverSource, /model:\s*'gemini-4-hydrogen'/);
  assert.equal(
    serverSource.includes('gemini-3.5-flash'),
    false,
    'Deprecated/invalid gemini-3.5-flash model string must not remain in server.ts'
  );
  assert.ok(
    Array.isArray(metadata.majorCapabilities) &&
      metadata.majorCapabilities.includes('MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API')
  );
});

test('Master Completion 8: WeaknessAnalysis topic strings map reliably to ProblemSolvingView categories', () => {
  assert.equal(resolveProblemCategoryFilter('All'), 'All');
  assert.equal(resolveProblemCategoryFilter('Thermodynamics'), 'Thermodynamics');
  assert.equal(resolveProblemCategoryFilter('Gas Turbine Engines'), 'Gas Turbine Performance');
  assert.equal(resolveProblemCategoryFilter('Propulsion Systems'), 'Gas Turbine Performance');
  assert.equal(resolveProblemCategoryFilter('Electrical Fundamentals'), 'Electrical Calculations');
  assert.equal(resolveProblemCategoryFilter('Aircraft Structures'), 'Aircraft Weight and Balance');
  assert.equal(resolveProblemCategoryFilter('Maintenance Practices'), 'Mechanical Principles');
  assert.equal(resolveProblemCategoryFilter('Aircraft Inspection'), 'Mechanical Principles');
  assert.equal(resolveProblemCategoryFilter('Unrecognized Custom Topic'), 'All');
  assert.ok(PROBLEM_CATEGORIES.includes(resolveProblemCategoryFilter('Turbine Blade Creep')));

  const viewSource = readProjectFile('src/components/ProblemSolvingView.tsx');
  assert.match(viewSource, /resolveProblemCategoryFilter\(initialCategory\)/);
});

test('Master Completion 9: App leaderboard entry preserves institution scope and 3D Lab / Inspection deep-links sync on prop updates', () => {
  const appSource = readProjectFile('src/App.tsx');
  const engineLabSource = readProjectFile('src/components/EngineLabView.tsx');
  const inspectionSource = readProjectFile('src/components/InspectionSimulatorView.tsx');

  assert.match(appSource, /institutionId:\s*resolvedInst\s*!==\s*'unclassified'/);
  assert.match(appSource, /isPublicOptIn:\s*Boolean\(profile\.leaderboardOptIn\)/);
  assert.match(engineLabSource, /useEffect\(\(\)\s*=>\s*\{\s*if\s*\(!initialEngineId\)/);
  assert.match(inspectionSource, /useEffect\(\(\)\s*=>\s*\{\s*if\s*\(!initialScenarioId\)/);
});
