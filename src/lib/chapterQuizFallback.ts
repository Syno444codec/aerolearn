import { Chapter, QuizQuestion, QuizSet } from '../types/aerolearn';

/**
 * Resolves the chapter revision quiz for ChapterNotesView:
 * - Prefers an exact category match from registered QUIZZES / customQuizzes.
 * - Falls back to a deterministically synthesized chapter-specific conceptual quiz
 *   built from the chapter's own definitions, subchapters, and objectives
 *   (replacing generic placeholder options with domain-grounded choices).
 */
export function buildChapterRevisionQuiz(
  chapter: Chapter,
  allChapters: readonly Chapter[],
  quizzes: readonly QuizSet[]
): QuizSet {
  const categoryLower = chapter.category.trim().toLowerCase();
  const exactCategoryMatch = quizzes.find(
    (q) => q.category.trim().toLowerCase() === categoryLower && q.questions.length > 0
  );
  if (exactCategoryMatch) {
    return exactCategoryMatch;
  }

  const otherDefinitions = allChapters
    .filter((c) => c.id !== chapter.id)
    .flatMap((c) => c.definitions || []);

  const otherPrinciples = allChapters
    .filter((c) => c.id !== chapter.id)
    .flatMap((c) => c.subchapters || [])
    .map((s) => s.workingPrinciple)
    .filter(Boolean);

  const questions: QuizQuestion[] = [];

  // 1. Definition questions sourced directly from the active chapter
  (chapter.definitions || []).slice(0, 3).forEach((def, idx) => {
    const distractors: string[] = [];
    for (const candidate of [...(chapter.definitions || []), ...otherDefinitions]) {
      if (
        candidate.term !== def.term &&
        candidate.definition !== def.definition &&
        !distractors.includes(candidate.definition)
      ) {
        distractors.push(candidate.definition);
      }
      if (distractors.length >= 3) break;
    }

    while (distractors.length < 3) {
      distractors.push(
        `Unverified workshop estimate unrelated to ${def.term} operational engineering criteria.`
      );
    }

    const options = [def.definition, ...distractors];
    // Deterministic rotation so correct answer is not always index 0
    const shift = idx % options.length;
    const rotated = [...options.slice(shift), ...options.slice(0, shift)];

    questions.push({
      id: `q-gen-${chapter.id}-def-${idx + 1}`,
      format: 'MCQ',
      topic: chapter.category,
      prompt: `In ${chapter.number} (${chapter.title}), which engineering definition accurately describes "${def.term}"?`,
      options: rotated,
      correctAnswer: def.definition,
      explanation: `${def.term}: ${def.definition}`,
      marks: 10,
    });
  });

  // 2. Subchapter working-principle / key-component questions
  (chapter.subchapters || []).slice(0, 2).forEach((sub, idx) => {
    if (!sub.workingPrinciple) return;
    const distractors: string[] = [];
    for (const candidate of [
      ...(chapter.subchapters || []).map((s) => s.workingPrinciple),
      ...otherPrinciples,
    ]) {
      if (
        candidate &&
        candidate !== sub.workingPrinciple &&
        !distractors.includes(candidate)
      ) {
        distractors.push(candidate);
      }
      if (distractors.length >= 3) break;
    }

    while (distractors.length < 3) {
      distractors.push(
        `Bypassing ${sub.title} subsystem checks without engineering reference verification.`
      );
    }

    const options = [sub.workingPrinciple, ...distractors];
    const shift = (idx + 1) % options.length;
    const rotated = [...options.slice(shift), ...options.slice(0, shift)];

    questions.push({
      id: `q-gen-${chapter.id}-sub-${idx + 1}`,
      format: 'Technical Scenario',
      topic: chapter.category,
      prompt: `Which engineering working principle applies to "${sub.title}"?`,
      options: rotated,
      correctAnswer: sub.workingPrinciple,
      explanation: `${sub.title}: ${sub.maintenanceNotes}`,
      marks: 10,
    });
  });

  // 3. Fallback objective/summary check for minimal custom chapters
  if (questions.length === 0) {
    const primarySummary =
      chapter.summary ||
      chapter.objectives[0] ||
      `Core aerospace engineering principles for ${chapter.title}.`;
    const otherSummaries = allChapters
      .filter((c) => c.id !== chapter.id && c.summary !== primarySummary)
      .map((c) => c.summary)
      .slice(0, 3);
    while (otherSummaries.length < 3) {
      otherSummaries.push(
        `Unrelated subsystem documentation outside ${chapter.category} study objectives.`
      );
    }
    const options = [otherSummaries[0], primarySummary, otherSummaries[1], otherSummaries[2]];
    questions.push({
      id: `q-gen-${chapter.id}-summary-1`,
      format: 'MCQ',
      topic: chapter.category,
      prompt: `Which engineering summary best matches ${chapter.number}: ${chapter.title}?`,
      options,
      correctAnswer: primarySummary,
      explanation: primarySummary,
      marks: 10,
    });
  }

  return {
    id: `quiz-gen-${chapter.id}`,
    title: `${chapter.number} Revision Assessment`,
    category: chapter.category,
    difficulty: 'Intermediate',
    timeLimitMin: Math.max(5, questions.length * 2),
    questions,
  };
}
