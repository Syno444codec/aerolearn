import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookPlus,
  CheckCircle2,
  ClipboardPlus,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { LEARNING_CATEGORIES } from '../data/curriculum';
import { GLOBAL_KNOWLEDGE_LIBRARY_COUNTS } from '../data/globalKnowledgeLibrary';
import {
  Chapter,
  DifficultyLevel,
  InspectionReport,
  LeaderboardEntry,
  QuizQuestion,
  QuizSet,
  UserRole,
} from '../types/aerolearn';
import {
  AeroButton,
  AeroIconButton,
  AeroInput,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroSelect,
  AeroStatusBadge,
  AeroTabs,
  AeroTextarea,
} from './ui';

interface AdminLecturerPanelProps {
  role: UserRole;
  isDemoMode?: boolean;
  chapters: Chapter[];
  quizzes: QuizSet[];
  leaderboardEntries: LeaderboardEntry[];
  inspectionReports: InspectionReport[];
  onAddChapter: (chapter: Chapter) => void;
  onAddQuiz: (quiz: QuizSet) => void;
}

export const AdminLecturerPanel: React.FC<AdminLecturerPanelProps> = ({
  role,
  isDemoMode = false,
  chapters,
  quizzes,
  leaderboardEntries,
  inspectionReports,
  onAddChapter,
  onAddQuiz,
}) => {
  const isAdminRole =
    role === 'admin' || role === 'super_admin' || role === 'institution_admin';
  const [tab, setTab] = useState<'chapters' | 'quizzes' | 'monitoring' | 'admin'>('chapters');

  // New Chapter Form
  const [chTitle, setChTitle] = useState('');
  const [chCategory, setChCategory] = useState<string>(LEARNING_CATEGORIES[2]);
  const [chSummary, setChSummary] = useState('');
  const [chObjective, setChObjective] = useState('');
  const [chVerified, setChVerified] = useState(true);
  const [chCreated, setChCreated] = useState(false);

  // Multi-Question Quiz Builder
  const [qTitle, setQTitle] = useState('');
  const [qCategory, setQCategory] = useState<string>(LEARNING_CATEGORIES[2]);
  const [qDifficulty, setQDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [qTimeLimit, setQTimeLimit] = useState(10);
  const [qPrompt, setQPrompt] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qOpt4, setQOpt4] = useState('');
  const [qCorrectIdx, setQCorrectIdx] = useState<number>(0);
  const [qMarks, setQMarks] = useState<number>(10);
  const [qExplanation, setQExplanation] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<QuizQuestion[]>([]);
  const [quizError, setQuizError] = useState<string | null>(null);
  const [qCreated, setQCreated] = useState(false);

  const customChapters = useMemo(() => chapters.filter((c) => c.isCustom), [chapters]);
  const customQuizzes = useMemo(() => quizzes.filter((q) => q.isCustom), [quizzes]);

  const handleCreateChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chTitle.trim() || !chSummary.trim()) return;
    const newCh: Chapter = {
      id: `ch-custom-${Date.now()}`,
      number: `Chapter ${String(chapters.length + 1).padStart(2, '0')}`,
      title: chTitle.trim(),
      category: chCategory,
      estimatedMinutes: 30,
      verifiedAgainstSyllabus: chVerified,
      objectives: [
        chObjective.trim() || 'Understand core maintenance and engineering principles.',
      ],
      definitions: [],
      subchapters: [
        {
          id: `sub-${Date.now()}`,
          title: 'Lecturer Module Overview',
          explanation: chSummary.trim(),
          workingPrinciple: 'Prepared by faculty for structured AME coursework.',
          keyComponents: [chCategory],
          maintenanceNotes:
            'Lecturer note: verify figures and tolerances against approved AMM before lab execution.',
        },
      ],
      summary: chSummary.trim(),
      revisionQuestions: ['Summarize the key working principle covered in this module.'],
      isCustom: true,
    };
    onAddChapter(newCh);
    setChTitle('');
    setChSummary('');
    setChObjective('');
    setChCreated(true);
    window.setTimeout(() => setChCreated(false), 3000);
  };

  const buildCurrentDraftQuestion = (): {
    question?: QuizQuestion;
    error?: string;
  } => {
    const prompt = qPrompt.trim();
    if (!prompt) {
      return { error: 'Enter a question prompt before adding to the quiz.' };
    }
    const rawOpts = [qOpt1, qOpt2, qOpt3, qOpt4];
    const selectedCorrectRaw = (rawOpts[qCorrectIdx] || '').trim();
    const cleanedOptions = Array.from(
      new Set(rawOpts.map((o) => o.trim()).filter((o) => o.length > 0))
    );
    if (cleanedOptions.length < 2) {
      return { error: 'Provide at least 2 distinct non-empty answer options.' };
    }
    if (!selectedCorrectRaw || !cleanedOptions.includes(selectedCorrectRaw)) {
      return { error: 'Select a non-empty option as the correct answer.' };
    }

    return {
      question: {
        id: `cq_${Date.now()}_${draftQuestions.length + 1}`,
        format: 'MCQ',
        topic: qCategory,
        prompt,
        options: cleanedOptions,
        correctAnswer: selectedCorrectRaw,
        explanation:
          qExplanation.trim() || 'Authored by faculty in the Lecturer Quiz Builder.',
        marks: Math.min(100, Math.max(1, Number(qMarks) || 10)),
      },
    };
  };

  const resetQuestionEditor = () => {
    setQPrompt('');
    setQOpt1('');
    setQOpt2('');
    setQOpt3('');
    setQOpt4('');
    setQCorrectIdx(0);
    setQMarks(10);
    setQExplanation('');
  };

  const handleStageQuestion = () => {
    if (draftQuestions.length >= 50) {
      setQuizError('Maximum of 50 questions allowed per quiz assessment.');
      return;
    }
    const built = buildCurrentDraftQuestion();
    if (built.error || !built.question) {
      setQuizError(built.error || 'Please complete the question fields.');
      return;
    }
    setQuizError(null);
    setDraftQuestions((prev) => [...prev, built.question!]);
    resetQuestionEditor();
  };

  const handleCreateQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qTitle.trim()) {
      setQuizError('Quiz title is required.');
      return;
    }

    const finalQuestions = [...draftQuestions];
    const hasPendingEditorInput =
      qPrompt.trim().length > 0 || qOpt1.trim().length > 0 || qOpt2.trim().length > 0;

    if (hasPendingEditorInput || finalQuestions.length === 0) {
      const built = buildCurrentDraftQuestion();
      if (built.error || !built.question) {
        setQuizError(built.error || 'Add at least 1 valid question before publishing.');
        return;
      }
      if (finalQuestions.length < 50) {
        finalQuestions.push(built.question);
      }
    }

    const newQuiz: QuizSet = {
      id: `quiz-custom-${Date.now()}`,
      title: qTitle.trim(),
      category: qCategory,
      difficulty: qDifficulty,
      timeLimitMin: Math.min(180, Math.max(2, Number(qTimeLimit) || 10)),
      isCustom: true,
      questions: finalQuestions.slice(0, 50),
    };
    onAddQuiz(newQuiz);
    setQuizError(null);
    setQTitle('');
    setDraftQuestions([]);
    resetQuestionEditor();
    setQCreated(true);
    window.setTimeout(() => setQCreated(false), 3000);
  };

  const tabItems = [
    { id: 'chapters', label: 'Chapter Authoring' },
    { id: 'quizzes', label: 'Quiz Builder', count: draftQuestions.length || undefined },
    { id: 'monitoring', label: 'Class Monitoring' },
    ...(isAdminRole ? [{ id: 'admin', label: 'System & Roles' }] : []),
  ];

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="notes"
        eyebrow="FACULTY & ASSESSMENT STUDIO"
        title={isAdminRole ? 'Admin & Lecturer Control Panel' : 'Lecturer Content & Grading Panel'}
        description="Author verified chapter notes, publish multi-question timed quizzes, monitor class performance, and review borescope inspection logs."
        stats={[
          { label: 'Chapters', value: chapters.length },
          { label: 'Quizzes', value: quizzes.length },
          { label: 'Inspections', value: inspectionReports.length },
        ]}
      />

      <AeroTabs
        ariaLabel="Lecturer workspace sections"
        items={tabItems}
        value={tab}
        onChange={(next) => setTab(next as typeof tab)}
      />

      {isDemoMode && (
        <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-xs text-[var(--aero-warning-text)]">
          Sample Demo Preview ({role.toUpperCase()}): Changes stay strictly in your browser
          session. Demo roles do not grant real Firestore Admin/Lecturer permissions or read
          production student records.
        </div>
      )}

      {tab === 'chapters' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <AeroPanel padding="default" className="lg:col-span-7">
            <form onSubmit={handleCreateChapter} className="space-y-4">
              <div className="flex items-center gap-2 text-base font-display font-semibold text-[var(--aero-text-primary)]">
                <BookPlus className="w-5 h-5 text-[var(--aero-secondary)]" />
                Publish New Study Chapter
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <AeroInput
                  label="Chapter Title"
                  type="text"
                  required
                  value={chTitle}
                  onChange={(e) => setChTitle(e.target.value)}
                  placeholder="e.g. FADEC Fault Isolation Principles"
                />
                <AeroSelect
                  label="Subject Category"
                  value={chCategory}
                  onChange={(e) => setChCategory(e.target.value)}
                >
                  {LEARNING_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </AeroSelect>
              </div>

              <AeroInput
                label="Primary Learning Objective"
                type="text"
                value={chObjective}
                onChange={(e) => setChObjective(e.target.value)}
                placeholder="e.g. Explain dual-channel FADEC sensor redundancy."
              />

              <AeroTextarea
                label="Technical Explanation & Summary"
                rows={4}
                required
                value={chSummary}
                onChange={(e) => setChSummary(e.target.value)}
                placeholder="Enter verified technical notes..."
              />

              <label className="inline-flex items-center gap-2 text-xs text-[var(--aero-text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={chVerified}
                  onChange={(e) => setChVerified(e.target.checked)}
                  className="accent-[var(--aero-secondary)] w-4 h-4"
                />
                Verified against approved training syllabus and manufacturer reference
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <AeroButton type="submit" variant="primary" size="md">
                  Publish Chapter to Library
                </AeroButton>
                {chCreated && (
                  <span className="text-xs text-[var(--aero-success-text)] inline-flex items-center gap-1 font-medium">
                    <CheckCircle2 className="w-4 h-4" /> Chapter added!
                  </span>
                )}
              </div>
            </form>
          </AeroPanel>

          <AeroPanel padding="default" className="lg:col-span-5 space-y-3">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Published Custom Chapters ({customChapters.length})
            </h2>
            {customChapters.length === 0 ? (
              <p className="text-xs text-[var(--aero-text-muted)] py-4">
                No custom faculty chapters published yet. Built-in Chapters 01–13 remain active in
                Chapter Notes.
              </p>
            ) : (
              <div className="space-y-2.5">
                {customChapters.map((ch) => (
                  <div
                    key={ch.id}
                    className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1"
                  >
                    <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                      {ch.number}: {ch.title}
                    </div>
                    <AeroMetadataLine
                      items={[
                        ch.category,
                        ch.verifiedAgainstSyllabus ? 'Syllabus Verified' : 'Draft',
                      ]}
                    />
                  </div>
                ))}
              </div>
            )}
          </AeroPanel>
        </div>
      )}

      {tab === 'quizzes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <AeroPanel padding="default" className="lg:col-span-8">
            <form onSubmit={handleCreateQuiz} className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-base font-display font-semibold text-[var(--aero-text-primary)]">
                  <ClipboardPlus className="w-5 h-5 text-[var(--aero-secondary)]" />
                  Multi-Question Quiz Builder
                </div>
                <AeroStatusBadge tone="info" label={`${quizzes.length} Active Sets`} />
              </div>

              {quizError && (
                <div
                  role="alert"
                  className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-error-soft)] border border-[var(--aero-error-border)] text-xs text-[var(--aero-error-text)] flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{quizError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <AeroInput
                    label="Quiz Title"
                    type="text"
                    required
                    value={qTitle}
                    onChange={(e) => setQTitle(e.target.value)}
                    placeholder="e.g. Turbine Cooling Systems Check"
                  />
                </div>
                <AeroInput
                  label="Time Limit (Min)"
                  type="number"
                  min={2}
                  max={180}
                  value={qTimeLimit}
                  onChange={(e) => setQTimeLimit(Number(e.target.value))}
                  className="font-mono-num"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <AeroSelect
                  label="Subject Category"
                  value={qCategory}
                  onChange={(e) => setQCategory(e.target.value)}
                >
                  {LEARNING_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </AeroSelect>
                <AeroSelect
                  label="Difficulty"
                  value={qDifficulty}
                  onChange={(e) => setQDifficulty(e.target.value as DifficultyLevel)}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </AeroSelect>
              </div>

              <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--aero-text-primary)]">
                    Question #{draftQuestions.length + 1} Editor
                  </span>
                  <span className="text-[11px] font-mono text-[var(--aero-text-muted)]">
                    {draftQuestions.length}/50 Queued
                  </span>
                </div>

                <AeroInput
                  label="Question Prompt"
                  type="text"
                  value={qPrompt}
                  onChange={(e) => setQPrompt(e.target.value)}
                  placeholder="Enter engineering question..."
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { idx: 0, label: 'Option A', val: qOpt1, set: setQOpt1, req: true },
                    { idx: 1, label: 'Option B', val: qOpt2, set: setQOpt2, req: true },
                    { idx: 2, label: 'Option C (Optional)', val: qOpt3, set: setQOpt3, req: false },
                    { idx: 3, label: 'Option D (Optional)', val: qOpt4, set: setQOpt4, req: false },
                  ].map((opt) => (
                    <AeroInput
                      key={opt.idx}
                      label={opt.label}
                      type="text"
                      value={opt.val}
                      onChange={(e) => opt.set(e.target.value)}
                      placeholder={opt.req ? 'Required option' : 'Optional distractor'}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <AeroSelect
                    label="Correct Answer"
                    value={String(qCorrectIdx)}
                    onChange={(e) => setQCorrectIdx(Number(e.target.value))}
                  >
                    <option value="0">Option A</option>
                    <option value="1">Option B</option>
                    <option value="2">Option C</option>
                    <option value="3">Option D</option>
                  </AeroSelect>
                  <AeroInput
                    label="Marks"
                    type="number"
                    min={1}
                    max={100}
                    value={qMarks}
                    onChange={(e) => setQMarks(Number(e.target.value))}
                    className="font-mono-num"
                  />
                  <AeroInput
                    label="Explanation (Feedback)"
                    type="text"
                    value={qExplanation}
                    onChange={(e) => setQExplanation(e.target.value)}
                    placeholder="Why is this answer correct?"
                  />
                </div>

                <div className="flex justify-end">
                  <AeroButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    leftIcon={<Plus className="w-3.5 h-3.5" />}
                    onClick={handleStageQuestion}
                  >
                    Add Question to Quiz Queue
                  </AeroButton>
                </div>
              </div>

              {draftQuestions.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[var(--aero-text-muted)] uppercase tracking-wider">
                    Queued Questions ({draftQuestions.length})
                  </div>
                  {draftQuestions.map((dq, i) => (
                    <div
                      key={dq.id}
                      className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-semibold text-[var(--aero-text-primary)]">
                          Q{i + 1}: {dq.prompt}
                        </div>
                        <div className="text-[11px] text-[var(--aero-success-text)]">
                          Answer: {dq.correctAnswer} · {dq.marks} marks
                        </div>
                      </div>
                      <AeroIconButton
                        label="Remove question"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setDraftQuestions((prev) => prev.filter((item) => item.id !== dq.id))
                        }
                        className="hover:!text-[var(--aero-error)] shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </AeroIconButton>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <AeroButton type="submit" variant="primary" size="md">
                  Publish Quiz to Quiz Centre
                </AeroButton>
                {qCreated && (
                  <span className="text-xs text-[var(--aero-success-text)] inline-flex items-center gap-1 font-medium">
                    <CheckCircle2 className="w-4 h-4" /> Quiz published!
                  </span>
                )}
              </div>
            </form>
          </AeroPanel>

          <AeroPanel padding="default" className="lg:col-span-4 space-y-3">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Custom Quizzes ({customQuizzes.length})
            </h2>
            {customQuizzes.length === 0 ? (
              <p className="text-xs text-[var(--aero-text-muted)] py-4">
                No custom faculty quizzes published yet. Built-in quizzes and mock exams remain active
                in Quiz Centre.
              </p>
            ) : (
              <div className="space-y-2.5">
                {customQuizzes.map((qz) => (
                  <div
                    key={qz.id}
                    className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1"
                  >
                    <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                      {qz.title}
                    </div>
                    <AeroMetadataLine
                      items={[
                        qz.category,
                        qz.difficulty,
                        `${qz.questions.length} Questions`,
                        `${qz.timeLimitMin} min`,
                      ]}
                    />
                  </div>
                ))}
              </div>
            )}
          </AeroPanel>
        </div>
      )}

      {tab === 'monitoring' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AeroPanel padding="default" className="space-y-3">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Class Performance Overview
            </h2>
            <div className="space-y-2">
              {leaderboardEntries.length === 0 ? (
                <p className="text-xs text-[var(--aero-text-muted)] py-4">
                  No student leaderboard records visible in current scope.
                </p>
              ) : (
                leaderboardEntries.map((st) => (
                  <div
                    key={st.uid}
                    className="flex items-center justify-between p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[var(--aero-text-primary)]">
                        {st.fullName}
                      </div>
                      <div className="text-[var(--aero-text-muted)]">
                        {st.studentId} · {st.quizzesCompleted} quizzes
                      </div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="font-semibold text-[var(--aero-accent-text)]">
                        {st.avgQuizScore}% avg
                      </div>
                      <div className="text-[var(--aero-text-muted)]">{st.xp} XP</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </AeroPanel>

          <AeroPanel padding="default" className="space-y-3">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Recent Inspection Simulator Submissions
            </h2>
            {inspectionReports.length === 0 ? (
              <p className="text-xs text-[var(--aero-text-muted)] py-4">
                No inspection reports submitted yet.
              </p>
            ) : (
              <div className="space-y-2">
                {inspectionReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-semibold text-[var(--aero-text-primary)]">
                      <span>
                        {rep.studentName} · {rep.engineModel}
                      </span>
                      <span className="font-mono-num text-[var(--aero-accent-text)]">
                        {rep.marksAwarded}%
                      </span>
                    </div>
                    <div className="text-[var(--aero-text-muted)]">{rep.overallAssessment}</div>
                    <div className="text-[var(--aero-text-secondary)]">{rep.observations}</div>
                  </div>
                ))}
              </div>
            )}
          </AeroPanel>
        </div>
      )}

      {tab === 'admin' && isAdminRole && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex items-center gap-2 text-base font-display font-semibold text-[var(--aero-text-primary)]">
            <ShieldCheck className="w-5 h-5 text-[var(--aero-secondary)]" />
            Platform Administration Summary
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[var(--aero-text-muted)]">Total Curriculum Chapters</div>
              <div className="text-xl font-display font-semibold text-[var(--aero-text-primary)] mt-1 tabular-nums">
                {chapters.length}
              </div>
            </div>
            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[var(--aero-text-muted)]">Active Quiz &amp; Exam Sets</div>
              <div className="text-xl font-display font-semibold text-[var(--aero-text-primary)] mt-1 tabular-nums">
                {quizzes.length}
              </div>
            </div>
            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[var(--aero-text-muted)]">Visible Leaderboard Entries</div>
              <div className="text-xl font-display font-semibold text-[var(--aero-text-primary)] mt-1 tabular-nums">
                {leaderboardEntries.length}
              </div>
            </div>
            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[var(--aero-text-muted)]">Global Knowledge Assets</div>
              <div className="text-xl font-display font-semibold text-[var(--aero-accent-text)] mt-1 tabular-nums">
                {GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.total}
              </div>
            </div>
          </div>
          <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs text-[var(--aero-text-secondary)] flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--aero-secondary)] shrink-0" />
            <span>
              Firestore security rules enforce institution-scoped RBAC via verified superAdmins,
              admins, lecturers, and institutionMemberships records.
            </span>
          </div>
        </AeroPanel>
      )}
    </div>
  );
};
