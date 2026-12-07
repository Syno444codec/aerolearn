import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Highlighter,
  Search,
  ShieldAlert,
  BookOpen,
  Clock,
  XCircle,
  Play,
  RotateCcw,
  Award,
  AlertTriangle,
  ClipboardCheck,
  Activity,
  Calendar,
  Layers,
  Flame,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Chapter, QuizAttempt, QuizQuestion, QuizSet } from '../types/aerolearn';
import { LEARNING_CATEGORIES } from '../data/curriculum';
import { buildChapterRevisionQuiz } from '../lib/chapterQuizFallback';
import { aeroAudio } from '../lib/audio';
import {
  AERO_MOTION,
  AeroAnimatedNumber,
  AeroButton,
  AeroCelebrationBurst,
  AeroInput,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroReveal,
  AeroSelect,
  AeroTabs,
} from './ui';

interface ChapterNotesViewProps {
  chapters: Chapter[];
  activeChapterId: string;
  onSelectChapter: (id: string) => void;
  completedChapters: string[];
  bookmarkedNotes: string[];
  onToggleComplete: (chapterId: string) => void;
  onToggleBookmark: (chapterId: string) => void;
  quizzes: QuizSet[];
  quizAttempts: QuizAttempt[];
  onRecordQuizAttempt: (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>) => void;
  onOpenWeaknessAnalysis: () => void;
  onOpenFlashcards?: () => void;
  onOpenStudyPlanner?: () => void;
  onOpenPowerplantHub?: () => void;
}

export const ChapterNotesView: React.FC<ChapterNotesViewProps> = ({
  chapters,
  activeChapterId,
  onSelectChapter,
  completedChapters,
  bookmarkedNotes,
  onToggleComplete,
  onToggleBookmark,
  quizzes,
  quizAttempts,
  onRecordQuizAttempt,
  onOpenWeaknessAnalysis,
  onOpenFlashcards,
  onOpenStudyPlanner,
  onOpenPowerplantHub,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [highlightMode, setHighlightMode] = useState(false);
  const [noteTab, setNoteTab] = useState<'overview' | 'subchapters' | 'summary' | 'quiz'>('subchapters');
  const [celebrateKey, setCelebrateKey] = useState(0);
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({
    [activeChapterId]: true,
  });

  // Quiz player state inside Chapter Notes
  const [activeQuiz, setActiveQuiz] = useState<QuizSet | null>(null);
  const [questionsOrder, setQuestionsOrder] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [submittedResult, setSubmittedResult] = useState<{
    score: number;
    totalMarks: number;
    correctCount: number;
    incorrectCount: number;
    percentage: number;
    timeTakenSec: number;
    weakTopics: string[];
    priorBestScore: number | null;
    xpDelta: number;
  } | null>(null);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chapters.filter((ch) => {
      const catMatch = categoryFilter === 'All' || ch.category === categoryFilter;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.category.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        ch.subchapters.some(
          (s) =>
            s.title.toLowerCase().includes(q) || s.explanation.toLowerCase().includes(q)
        )
      );
    });
  }, [chapters, searchQuery, categoryFilter]);

  const activeChapter = useMemo(
    () => chapters.find((c) => c.id === activeChapterId) || filteredChapters[0] || chapters[0],
    [chapters, activeChapterId, filteredChapters]
  );

  const isCompleted = completedChapters.includes(activeChapter.id);
  const isBookmarked = bookmarkedNotes.includes(activeChapter.id);

  const chapterQuiz = useMemo(
    () => buildChapterRevisionQuiz(activeChapter, chapters, quizzes),
    [quizzes, activeChapter, chapters]
  );

  const bestAttemptByQuizId = useMemo(() => {
    const map = new Map<string, QuizAttempt>();
    for (const att of quizAttempts) {
      const prev = map.get(att.quizId);
      if (!prev || att.score > prev.score) {
        map.set(att.quizId, att);
      }
    }
    return map;
  }, [quizAttempts]);

  const startQuiz = (quiz: QuizSet) => {
    aeroAudio.playUiSound('quizStart');
    const list = [...quiz.questions];
    list.sort(() => Math.random() - 0.5);
    setActiveQuiz(quiz);
    setQuestionsOrder(list);
    setAnswers({});
    setSubmittedResult(null);
    setSecondsLeft(quiz.timeLimitMin * 60);
  };

  useEffect(() => {
    if (!activeQuiz || submittedResult) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeQuiz, submittedResult]);

  const handleSubmitQuiz = () => {
    if (!activeQuiz) return;
    const priorBest = bestAttemptByQuizId.get(activeQuiz.id);
    const priorBestScore = priorBest ? priorBest.score : null;

    let score = 0;
    let totalMarks = 0;
    let correctCount = 0;
    const weakSet = new Set<string>();

    questionsOrder.forEach((q) => {
      totalMarks += q.marks;
      const userAns = (answers[q.id] || '').trim().toLowerCase();
      const expected = q.correctAnswer.trim().toLowerCase();
      if (userAns === expected) {
        score += q.marks;
        correctCount += 1;
      } else {
        weakSet.add(q.topic);
      }
    });

    const incorrectCount = questionsOrder.length - correctCount;
    const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
    const timeTakenSec = Math.max(10, activeQuiz.timeLimitMin * 60 - secondsLeft);
    const weakTopics = Array.from(weakSet);
    const xpDelta = priorBestScore === null ? score * 3 : Math.max(0, score - priorBestScore) * 3;

    setSubmittedResult({
      score,
      totalMarks,
      correctCount,
      incorrectCount,
      percentage,
      timeTakenSec,
      weakTopics,
      priorBestScore,
      xpDelta,
    });

    if (percentage >= 60) {
      setCelebrateKey((k) => k + 1);
      aeroAudio.playUiSound('quizComplete');
    } else {
      aeroAudio.playUiSound('quizWrong');
    }

    onRecordQuizAttempt({
      quizId: activeQuiz.id,
      quizTitle: activeQuiz.title,
      category: activeQuiz.category,
      difficulty: activeQuiz.difficulty,
      score,
      totalMarks,
      percentage,
      timeTakenSec,
      weakTopics,
    });
  };

  useEffect(() => {
    if (activeQuiz && !submittedResult && secondsLeft === 0) {
      handleSubmitQuiz();
    }
  }, [secondsLeft, activeQuiz, submittedResult]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentChapterAttempts = useMemo(
    () => quizAttempts.filter((qa) => qa.quizId === chapterQuiz.id || qa.category === activeChapter.category),
    [quizAttempts, chapterQuiz, activeChapter]
  );
  const currentChapterBestAttempt = bestAttemptByQuizId.get(chapterQuiz.id) ?? null;

  const toggleExpand = (id: string) => {
    setExpandedChapters((prev) => ({ ...prev, [id]: !prev[id] }));
    onSelectChapter(id);
    setActiveQuiz(null);
    setSubmittedResult(null);
  };

  const handleDownloadStudyPack = () => {
    const lines = [
      `AEROLEARN — Aircraft Engineering Academy`,
      `${activeChapter.number}: ${activeChapter.title}`,
      `Category: ${activeChapter.category}`,
      `--------------------------------------------------`,
      `LEARNING OBJECTIVES:`,
      ...activeChapter.objectives.map((o, i) => `${i + 1}. ${o}`),
      ``,
      `KEY DEFINITIONS:`,
      ...activeChapter.definitions.map((d) => `- ${d.term}: ${d.definition}`),
      ``,
      ...activeChapter.subchapters.flatMap((s) => [
        `## ${s.title}`,
        s.explanation,
        `Working Principle: ${s.workingPrinciple}`,
        s.formula ? `Formula: ${s.formula}` : '',
        `Maintenance Note: ${s.maintenanceNotes}`,
        ``,
      ]),
      `SUMMARY:`,
      activeChapter.summary,
      ``,
      `REVISION QUESTIONS:`,
      ...activeChapter.revisionQuestions.map((q, i) => `${i + 1}. ${q}`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeChapter.id}-study-notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // If activeQuiz is taking place, render the immersive quiz player
  if (activeQuiz) {
    return (
      <div className="aero-section-stack">
        <AeroCelebrationBurst triggerKey={celebrateKey} />
        <div className="rounded-[var(--aero-radius-xl)] bg-gradient-to-r from-[#0E261F] via-[#133329] to-[#0E2B2A] border border-emerald-400/35 p-5 text-white aero-blueprint-grid flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-[var(--aero-shadow-md)]">
          <div className="space-y-1">
            <AeroMetadataLine
              inverted
              items={[activeQuiz.category, activeQuiz.difficulty, `${activeQuiz.questions.length} Questions`]}
            />
            <h1 className="aero-page-title text-white">{activeQuiz.title}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!submittedResult && (
              <div
                className={`px-3.5 py-2 rounded-[var(--aero-radius-md)] font-mono tabular-nums text-sm font-semibold flex items-center gap-2 border aero-transition ${
                  secondsLeft < 60
                    ? 'bg-rose-600/90 border-rose-400 text-white animate-pulse'
                    : 'bg-[#06101E]/75 border-[#1E3352] text-amber-300'
                }`}
              >
                <Clock className="w-4 h-4" />
                {formatTimer(secondsLeft)}
              </div>
            )}
            <AeroButton
              variant="ghost"
              size="sm"
              className="!bg-white/10 hover:!bg-white/20 !text-white"
              onClick={() => {
                aeroAudio.playUiSound('nav');
                setActiveQuiz(null);
                setSubmittedResult(null);
              }}
            >
              Back to Chapter Notes
            </AeroButton>
          </div>
        </div>

        {submittedResult && (
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-[var(--aero-radius-lg)] bg-[var(--aero-highlight-soft)] border border-[var(--aero-warning-border)] flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6 text-[var(--aero-highlight)]" />
                </div>
                <div>
                  <h2 className="aero-section-title text-[var(--aero-text-primary)]">
                    Quiz Complete:{' '}
                    <AeroAnimatedNumber
                      value={submittedResult.percentage}
                      format={(n) => `${Math.round(n)}%`}
                    />
                  </h2>
                  <AeroMetadataLine
                    className="mt-0.5"
                    items={[
                      <span key="marks" className="font-mono tabular-nums">
                        Score {submittedResult.score}/{submittedResult.totalMarks} marks
                      </span>,
                      `${submittedResult.correctCount} correct, ${submittedResult.incorrectCount} incorrect`,
                      <span
                        key="xp"
                        className={`font-mono font-semibold ${
                          submittedResult.xpDelta > 0
                            ? 'text-[var(--aero-success-text)]'
                            : 'text-[var(--aero-text-muted)]'
                        }`}
                      >
                        {submittedResult.xpDelta > 0
                          ? submittedResult.priorBestScore === null
                            ? `+${submittedResult.xpDelta} XP`
                            : `+${submittedResult.xpDelta} Improvement XP (Prev Best ${submittedResult.priorBestScore})`
                          : 'Practice Retake · +0 XP (Best Score Held)'}
                      </span>,
                    ]}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={() => startQuiz(activeQuiz)}
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                >
                  Retake Quiz
                </AeroButton>
                <AeroButton variant="accent" size="sm" onClick={onOpenWeaknessAnalysis}>
                  Weakness Analysis
                </AeroButton>
              </div>
            </div>
          </AeroPanel>
        )}

        <div className="space-y-4">
          {questionsOrder.map((q, idx) => {
            const userVal = answers[q.id] || '';
            const isCorrect = userVal.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();

            return (
              <AeroPanel key={q.id} padding="default" className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[var(--aero-text-muted)]">
                  <AeroMetadataLine
                    items={[
                      <span key="qnum" className="font-semibold text-[var(--aero-accent-text)]">
                        Question {idx + 1}
                      </span>,
                      q.format,
                      q.topic,
                    ]}
                  />
                  <span className="font-mono tabular-nums font-medium">{q.marks} Marks</span>
                </div>

                <p className="text-sm font-medium text-[var(--aero-text-primary)] leading-relaxed">
                  {q.prompt}
                </p>

                {q.options && q.options.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt) => {
                      const selected = userVal === opt;
                      const isRightOpt = opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                      let optStyle = 'border-[var(--aero-border)] bg-[var(--aero-surface)] hover:border-[var(--aero-border-strong)]';
                      if (submittedResult) {
                        if (isRightOpt) {
                          optStyle = 'border-emerald-500 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200';
                        } else if (selected && !isCorrect) {
                          optStyle = 'border-rose-500 bg-rose-500/10 text-rose-900 dark:text-rose-200';
                        }
                      } else if (selected) {
                        optStyle = 'border-[var(--aero-secondary)] bg-[var(--aero-info-soft)] text-[var(--aero-accent-text)]';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(submittedResult)}
                          onClick={() => {
                            aeroAudio.playUiSound('quizSelect');
                            setAnswers((prev) => ({ ...prev, [q.id]: opt }));
                          }}
                          className={`w-full text-left p-3 rounded-[var(--aero-radius-lg)] border text-xs sm:text-sm font-medium aero-transition cursor-pointer ${optStyle}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <AeroInput
                    disabled={Boolean(submittedResult)}
                    value={userVal}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Type your answer..."
                  />
                )}

                {submittedResult && (
                  <div
                    className={`p-3 rounded-[var(--aero-radius-md)] text-xs flex items-start gap-2 border ${
                      isCorrect
                        ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)] text-[var(--aero-success-text)]'
                        : 'bg-[var(--aero-error-soft)] border-[var(--aero-error-border)] text-[var(--aero-error-text)]'
                    }`}
                  >
                    {isCorrect ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                    <div>
                      <div className="font-semibold">{isCorrect ? 'Correct' : `Incorrect. Expected: ${q.correctAnswer}`}</div>
                      <div className="mt-1 opacity-90">{q.explanation}</div>
                    </div>
                  </div>
                )}
              </AeroPanel>
            );
          })}
        </div>

        {!submittedResult && (
          <div className="flex justify-end pt-2">
            <AeroButton variant="primary" size="lg" onClick={handleSubmitQuiz} leftIcon={<CheckCircle2 className="w-4 h-4" />}>
              Submit Revision Quiz
            </AeroButton>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="aero-section-stack">
      <AeroCelebrationBurst triggerKey={celebrateKey} />
      <AeroPageHeader
        theme="notes"
        eyebrow="SYLLABUS MODULES · ACADEMIC STUDY"
        title="Chapter Notes & Revision Quizzes"
        description="Structured engineering study guides, propulsion formulas, maintenance checks, and integrated revision quizzes."
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <AeroButton
              variant="secondary"
              size="sm"
              onClick={() => setHighlightMode((h) => !h)}
              className={
                highlightMode
                  ? '!bg-[var(--aero-highlight-soft)] !border-[var(--aero-warning-border)] !text-[var(--aero-highlight-text)]'
                  : ''
              }
              leftIcon={<Highlighter className="w-3.5 h-3.5" />}
            >
              {highlightMode ? 'Highlighted' : 'Highlight'}
            </AeroButton>
            <AeroButton
              variant="secondary"
              size="sm"
              onClick={handleDownloadStudyPack}
              leftIcon={<Download className="w-3.5 h-3.5" />}
            >
              Download
            </AeroButton>
            <AeroButton variant="navy" size="sm" onClick={() => window.print()}>
              Print PDF
            </AeroButton>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Navigation Sidebar */}
        <AeroPanel padding="compact" className="lg:col-span-4 space-y-3 no-print">
          <AeroInput
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topics or formulas..."
            aria-label="Search topics or formulas"
            leftIcon={<Search className="w-4 h-4" />}
          />

          <AeroSelect
            aria-label="Filter chapters by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs"
          >
            <option value="All">All Categories</option>
            {LEARNING_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </AeroSelect>

          {(onOpenFlashcards || onOpenStudyPlanner || onOpenPowerplantHub) && (
            <div className="pt-1 pb-1.5 border-b border-[var(--aero-border)] flex flex-wrap gap-1.5">
              {onOpenPowerplantHub && (
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={onOpenPowerplantHub}
                  leftIcon={<Flame className="w-3.5 h-3.5 text-amber-400" />}
                >
                  7-Level Hub
                </AeroButton>
              )}
              {onOpenFlashcards && (
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={onOpenFlashcards}
                  leftIcon={<Layers className="w-3.5 h-3.5" />}
                >
                  Flashcards & Glossary
                </AeroButton>
              )}
              {onOpenStudyPlanner && (
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={onOpenStudyPlanner}
                  leftIcon={<Calendar className="w-3.5 h-3.5" />}
                >
                  Study Planner
                </AeroButton>
              )}
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={onOpenWeaknessAnalysis}
                leftIcon={<Activity className="w-3.5 h-3.5" />}
              >
                Weakness Analysis
              </AeroButton>
            </div>
          )}

          <div className="space-y-1.5 max-h-[560px] overflow-y-auto pr-1">
            {filteredChapters.map((ch) => {
              const expanded = !!expandedChapters[ch.id];
              const isActive = ch.id === activeChapter.id;
              const done = completedChapters.includes(ch.id);
              return (
                <div
                  key={ch.id}
                  className={`rounded-[var(--aero-radius-lg)] border aero-transition ${
                    isActive
                      ? 'border-[var(--aero-secondary)] bg-[var(--aero-info-soft)]'
                      : 'border-[var(--aero-border)] bg-[var(--aero-surface)] hover:border-[var(--aero-border-strong)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleExpand(ch.id)}
                    className="w-full text-left px-3 py-2.5 flex items-start justify-between gap-2 cursor-pointer aero-focus-ring rounded-[var(--aero-radius-lg)]"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[var(--aero-accent-text)]">
                        {ch.number} · <span className="text-[var(--aero-text-muted)]">{ch.category}</span>
                      </div>
                      <div className="text-xs font-semibold text-[var(--aero-text-primary)] mt-0.5 leading-snug">
                        {ch.title}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
                      {done && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--aero-success)]" />}
                      {expanded ? (
                        <ChevronDown className="w-4 h-4 text-[var(--aero-text-muted)]" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-[var(--aero-text-muted)]" />
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </AeroPanel>

        {/* Right Tabbed Reading & Quiz Surface */}
        <AeroPanel as="article" padding="spacious" className="lg:col-span-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-[var(--aero-border)]">
            <div className="space-y-1">
              <AeroMetadataLine
                items={[
                  <span key="num" className="text-[var(--aero-accent-text)] font-semibold">
                    {activeChapter.number}
                  </span>,
                  activeChapter.category,
                  <span key="min" className="font-mono tabular-nums">
                    {activeChapter.estimatedMinutes} min
                  </span>,
                ]}
              />
              <h2 className="aero-page-title text-[var(--aero-text-primary)]">
                {activeChapter.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0 no-print">
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  aeroAudio.playUiSound('card');
                  onToggleBookmark(activeChapter.id);
                }}
                leftIcon={<Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current text-amber-500' : ''}`} />}
              >
                {isBookmarked ? 'Bookmarked' : 'Bookmark'}
              </AeroButton>
              <AeroButton
                variant={isCompleted ? 'accent' : 'primary'}
                size="sm"
                title="Chapter completion grants +120 XP once per unique chapter."
                onClick={() => {
                  onToggleComplete(activeChapter.id);
                  if (!isCompleted) {
                    aeroAudio.playUiSound('moduleComplete');
                    setCelebrateKey((k) => k + 1);
                  } else {
                    aeroAudio.playUiSound('click');
                  }
                }}
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
              >
                {isCompleted ? 'Completed' : 'Mark Complete'}
              </AeroButton>
            </div>
          </div>

          <AeroTabs
            items={[
              { id: 'subchapters', label: 'Detailed Notes' },
              { id: 'overview', label: 'Objectives & Definitions' },
              { id: 'summary', label: 'Summary & Self-Check' },
              { id: 'quiz', label: 'Revision Quiz', count: chapterQuiz.questions.length },
            ]}
            value={noteTab}
            onChange={(tabId) => setNoteTab(tabId as any)}
          />

          <motion.div
            key={noteTab}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: AERO_MOTION.easings.settle }}
            className="space-y-5"
          >
            {noteTab === 'overview' && (
              <div className="space-y-5">
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold text-[var(--aero-text-muted)] uppercase tracking-wider">
                    Syllabus Learning Objectives
                  </h3>
                  <ul className="space-y-2">
                    {activeChapter.objectives.map((obj, i) => (
                      <li
                        key={i}
                        className="text-xs sm:text-sm text-[var(--aero-text-secondary)] flex items-start gap-2.5 bg-[var(--aero-surface-subtle)] p-3 rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[var(--aero-success)] shrink-0 mt-0.5" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {activeChapter.definitions && activeChapter.definitions.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-[var(--aero-text-muted)] uppercase tracking-wider">
                      Core Engineering Definitions
                    </h3>
                    {activeChapter.definitions.map((def) => (
                      <div
                        key={def.term}
                        className={`p-3.5 rounded-[var(--aero-radius-lg)] border ${
                          highlightMode
                            ? 'bg-[var(--aero-highlight-soft)] border-[var(--aero-warning-border)]'
                            : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                          {def.term}
                        </div>
                        <p className="text-xs text-[var(--aero-text-secondary)] mt-1 leading-relaxed">
                          {def.definition}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {noteTab === 'subchapters' && (
              <div className="space-y-4">
                {activeChapter.subchapters.map((sub) => (
                  <section
                    id={sub.id}
                    key={sub.id}
                    className="p-4 sm:p-5 rounded-[var(--aero-radius-xl)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] space-y-3"
                  >
                    <h3 className="aero-section-title text-[var(--aero-text-primary)]">
                      {sub.title}
                    </h3>
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        highlightMode
                          ? 'bg-[var(--aero-highlight-soft)] p-3 rounded-[var(--aero-radius-md)] border border-[var(--aero-warning-border)] text-[var(--aero-text-primary)]'
                          : 'text-[var(--aero-text-secondary)]'
                      }`}
                    >
                      {sub.explanation}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface)] border border-[var(--aero-border)]">
                        <div className="font-semibold text-[var(--aero-text-primary)] mb-1">
                          Working Principle
                        </div>
                        <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                          {sub.workingPrinciple}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface)] border border-[var(--aero-border)]">
                        <div className="font-semibold text-[var(--aero-text-primary)] mb-1">
                          Key Components
                        </div>
                        <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                          {sub.keyComponents.join(' · ')}
                        </p>
                      </div>
                    </div>

                    {sub.formula && (
                      <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[#0B192C] dark:bg-[#06101E] border border-[#1E3352] dark:border-[#2C4870] text-sky-200 font-mono text-xs">
                        {sub.formula}
                      </div>
                    )}

                    <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-xs text-[var(--aero-warning-text)]">
                      <span className="font-semibold">Maintenance Check:</span> {sub.maintenanceNotes}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {noteTab === 'summary' && (
              <div className="space-y-4">
                <div className="p-4 rounded-[var(--aero-radius-xl)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] space-y-1.5">
                  <h3 className="text-xs font-semibold text-[var(--aero-info-text)]">
                    Engineering Takeaway
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--aero-text-primary)] leading-relaxed">
                    {activeChapter.summary}
                  </p>
                </div>

                {activeChapter.revisionQuestions.length > 0 && (
                  <AeroPanel variant="subtle" padding="compact" className="space-y-2.5">
                    <div className="text-xs font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[var(--aero-secondary)]" />
                      Quick Self-Check
                    </div>
                    <ul className="space-y-2">
                      {activeChapter.revisionQuestions.map((rq, i) => (
                        <li
                          key={i}
                          className="text-xs sm:text-sm text-[var(--aero-text-secondary)] flex items-start gap-2"
                        >
                          <span className="font-mono tabular-nums text-[var(--aero-accent-text)] font-semibold">
                            {i + 1}.
                          </span>
                          <span>{rq}</span>
                        </li>
                      ))}
                    </ul>
                  </AeroPanel>
                )}
              </div>
            )}

            {noteTab === 'quiz' && (
              <div className="space-y-4">
                <div className="p-5 rounded-[var(--aero-radius-xl)] bg-[image:var(--aero-gradient-navy)] text-white border border-[var(--aero-border-navy)] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-1">
                      <AeroMetadataLine
                        inverted
                        items={[chapterQuiz.category, chapterQuiz.difficulty, `${chapterQuiz.questions.length} Questions`]}
                      />
                      <h3 className="text-lg font-display font-bold">{chapterQuiz.title}</h3>
                    </div>
                    <AeroButton
                      variant="accent"
                      size="md"
                      onClick={() => startQuiz(chapterQuiz)}
                      leftIcon={<Play className="w-4 h-4" />}
                    >
                      Start Chapter Quiz
                    </AeroButton>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Revise the notes above, then test your understanding with this certified module revision assessment. XP awards scale strictly by your best score per quiz (+3 XP per best-score mark).
                  </p>
                  {currentChapterBestAttempt && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[var(--aero-radius-md)] bg-white/10 border border-white/15 text-[11px] font-mono text-sky-200">
                      <span>
                        Best Score: {currentChapterBestAttempt.score}/{currentChapterBestAttempt.totalMarks} ({currentChapterBestAttempt.percentage}%)
                      </span>
                      <span className="text-slate-400">·</span>
                      <span>Retakes award XP only when improving your best score</span>
                    </div>
                  )}
                </div>

                {currentChapterAttempts.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-[var(--aero-text-muted)] uppercase tracking-wider">
                      Attempt History ({currentChapterAttempts.length})
                    </h4>
                    <div className="space-y-2">
                      {currentChapterAttempts.slice(-3).reverse().map((att) => (
                        <div
                          key={att.id}
                          className="flex items-center justify-between p-3 rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] text-xs"
                        >
                          <div className="space-y-0.5">
                            <div className="font-semibold text-[var(--aero-text-primary)]">
                              Score: {att.score}/{att.totalMarks} ({att.percentage}%)
                            </div>
                            <div className="text-[11px] text-[var(--aero-text-muted)]">
                              {new Date(att.createdAt).toLocaleDateString()} · {Math.round(att.timeTakenSec / 60)}m {att.timeTakenSec % 60}s
                            </div>
                          </div>
                          <span
                            className={`px-2 py-1 rounded-[var(--aero-radius-sm)] font-semibold ${
                              att.percentage >= 60
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {att.percentage >= 60 ? 'Passed' : 'Review Needed'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AeroPanel>
      </div>
    </div>
  );
};
