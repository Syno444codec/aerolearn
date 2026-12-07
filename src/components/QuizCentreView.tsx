import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { AERO_MOTION, AERO_SECTION_THEME_BACKDROPS } from '../design-system/tokens';
import { aeroAudio } from '../lib/audio';
import { QuizAttempt, QuizQuestion, QuizSet } from '../types/aerolearn';
import {
  AeroAnimatedNumber,
  AeroButton,
  AeroCelebrationBurst,
  AeroInput,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroReveal,
  AeroStatusBadge,
} from './ui';

interface QuizCentreViewProps {
  quizzes: QuizSet[];
  quizAttempts: QuizAttempt[];
  onRecordQuizAttempt: (attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>) => void;
  onOpenWeaknessAnalysis: () => void;
}

export const QuizCentreView: React.FC<QuizCentreViewProps> = ({
  quizzes,
  quizAttempts,
  onRecordQuizAttempt,
  onOpenWeaknessAnalysis,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeQuiz, setActiveQuiz] = useState<QuizSet | null>(null);
  const [questionsOrder, setQuestionsOrder] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [celebrateKey, setCelebrateKey] = useState<number>(0);
  const [submittedResult, setSubmittedResult] = useState<{
    score: number;
    totalMarks: number;
    correctCount: number;
    incorrectCount: number;
    percentage: number;
    timeTakenSec: number;
    weakTopics: string[];
  } | null>(null);
  const [randomizeOrder, setRandomizeOrder] = useState(true);
  const [priorBestScore, setPriorBestScore] = useState<number>(0);

  const bestAttemptByQuizId = useMemo(() => {
    const map = new Map<string, QuizAttempt>();
    for (const qa of quizAttempts) {
      const existing = map.get(qa.quizId);
      if (
        !existing ||
        qa.score > existing.score ||
        (qa.score === existing.score && qa.percentage > existing.percentage)
      ) {
        map.set(qa.quizId, qa);
      }
    }
    return map;
  }, [quizAttempts]);

  const startQuiz = (quiz: QuizSet) => {
    aeroAudio.playUiSound('quizStart');
    const prior = bestAttemptByQuizId.get(quiz.id);
    setPriorBestScore(prior ? prior.score : 0);
    const list = [...quiz.questions];
    if (randomizeOrder) {
      list.sort(() => Math.random() - 0.5);
    }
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

    setSubmittedResult({
      score,
      totalMarks,
      correctCount,
      incorrectCount,
      percentage,
      timeTakenSec,
      weakTopics,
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

  const recentHistory = useMemo(() => [...quizAttempts].reverse(), [quizAttempts]);

  if (activeQuiz) {
    return (
      <motion.div
        key={activeQuiz.id}
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: AERO_MOTION.easings.settle }}
        className="aero-section-stack"
      >
        <AeroCelebrationBurst triggerKey={celebrateKey} />
        <div className="rounded-[var(--aero-radius-xl)] bg-gradient-to-r from-[#1A132B] via-[#261942] to-[#1E1B38] border border-violet-400/40 p-5 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-[var(--aero-shadow-md)]">
          <div className="space-y-1">
            <AeroMetadataLine
              inverted
              className="text-violet-200"
              items={[
                activeQuiz.category,
                activeQuiz.difficulty,
                activeQuiz.isExam ? 'Timed Exam' : 'Practice Quiz',
              ]}
            />
            <h1 className="aero-page-title text-white">{activeQuiz.title}</h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!submittedResult && (
              <div
                className={`px-3.5 py-2 rounded-[var(--aero-radius-md)] font-mono tabular-nums text-sm font-semibold flex items-center gap-2 border aero-transition ${
                  secondsLeft < 60
                    ? 'bg-rose-600/90 border-rose-400 text-white'
                    : 'bg-black/35 border-violet-300/35 text-amber-300'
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
              }}
            >
              Back to Quiz Centre
            </AeroButton>
          </div>
        </div>

        <AeroReveal show={!!submittedResult}>
          {submittedResult && (
            <AeroPanel padding="default" className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[var(--aero-radius-lg)] bg-[var(--aero-highlight-soft)] border border-[var(--aero-warning-border)] flex items-center justify-center shrink-0">
                    <Award className="w-6 h-6 text-[var(--aero-highlight)]" />
                  </div>
                  <div>
                    <h2 className="aero-section-title text-[var(--aero-text-primary)]">
                      Assessment Complete:{' '}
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
                        <span key="dur" className="font-mono tabular-nums">
                          {Math.round(submittedResult.timeTakenSec / 60)}m{' '}
                          {submittedResult.timeTakenSec % 60}s
                        </span>,
                      ]}
                    />
                    <div className="text-[11px] font-mono tabular-nums mt-1 text-[var(--aero-accent-text)] font-medium">
                      {priorBestScore === 0
                        ? `+${submittedResult.score * 3} XP awarded (first completion)`
                        : submittedResult.score > priorBestScore
                          ? `+${(submittedResult.score - priorBestScore) * 3} improvement XP awarded (new personal best!)`
                          : `Practice Retake · +0 XP (prior best ${priorBestScore}/${submittedResult.totalMarks} marks kept)`}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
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

              {submittedResult.weakTopics.length > 0 && (
                <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-xs text-[var(--aero-warning-text)] flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Topics for review: {submittedResult.weakTopics.join(' · ')}. Your cohort leaderboard and progress metrics have been updated.
                  </span>
                </div>
              )}
            </AeroPanel>
          )}
        </AeroReveal>

        <div className="space-y-4">
          {questionsOrder.map((q, idx) => {
            const userVal = answers[q.id] || '';
            const isCorrect =
              userVal.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();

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

                {q.image && (
                  <div className="rounded-[var(--aero-radius-lg)] overflow-hidden border border-[var(--aero-border)] max-w-xl bg-[var(--aero-surface-subtle)]">
                    <img
                      src={q.image}
                      alt={q.prompt}
                      referrerPolicy="no-referrer"
                      className="w-full h-56 object-cover"
                    />
                  </div>
                )}

                <p className="text-sm font-medium text-[var(--aero-text-primary)] leading-relaxed">
                  {q.prompt}
                </p>

                {q.options && q.options.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt) => {
                      const selected = userVal === opt;
                      const isRightOpt =
                        opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                      let style =
                        'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)]';
                      if (!submittedResult && selected) {
                        style =
                          'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)] font-semibold';
                      } else if (submittedResult) {
                        if (isRightOpt) {
                          style =
                            'bg-[var(--aero-success-soft)] border-[var(--aero-success)] text-[var(--aero-success-text)] font-semibold';
                        } else if (selected) {
                          style =
                            'bg-[var(--aero-error-soft)] border-[var(--aero-error)] text-[var(--aero-error-text)]';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={!!submittedResult}
                          onClick={() => {
                            aeroAudio.playUiSound('quizSelect');
                            setAnswers((prev) => ({ ...prev, [q.id]: opt }));
                          }}
                          className={`text-left px-4 py-3 text-xs rounded-[var(--aero-radius-lg)] border aero-transition aero-focus-ring active:scale-[0.99] motion-reduce:active:scale-100 cursor-pointer disabled:cursor-default ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="max-w-md">
                    <AeroInput
                      type="text"
                      disabled={!!submittedResult}
                      value={userVal}
                      onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder="Type your exact engineering answer..."
                    />
                  </div>
                )}

                {submittedResult && (
                  <div
                    className={`p-3.5 rounded-[var(--aero-radius-lg)] border text-xs flex items-start gap-2.5 ${
                      isCorrect
                        ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)] text-[var(--aero-success-text)]'
                        : 'bg-[var(--aero-error-soft)] border-[var(--aero-error-border)] text-[var(--aero-error-text)]'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-semibold">
                        {isCorrect ? 'Correct:' : `Expected Answer: ${q.correctAnswer}.`}
                      </span>{' '}
                      {q.explanation}
                    </div>
                  </div>
                )}
              </AeroPanel>
            );
          })}
        </div>

        {!submittedResult && (
          <div className="flex justify-end">
            <AeroButton variant="accent" size="lg" onClick={handleSubmitQuiz}>
              Submit Assessment &amp; Grade
            </AeroButton>
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="quiz"
        eyebrow="ASSESSMENT ARENA"
        title="Quiz & Examination Centre"
        description="Objective quizzes, image/component identification, technical scenarios, and timed mock examinations."
        backdropImageUrl={AERO_SECTION_THEME_BACKDROPS.quiz.photoUrl}
        backdropAlt={AERO_SECTION_THEME_BACKDROPS.quiz.alt}
        actions={
          <label className="inline-flex items-center gap-2 text-xs text-violet-100 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={randomizeOrder}
              onChange={(e) => setRandomizeOrder(e.target.checked)}
              className="accent-amber-400"
            />
            Randomize question order
          </label>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quizzes.map((quiz) => {
          const totalMarks = quiz.questions.reduce((acc, q) => acc + q.marks, 0);
          const bestAttempt = bestAttemptByQuizId.get(quiz.id);
          return (
            <AeroPanel
              key={quiz.id}
              interactive
              padding="default"
              className="flex flex-col justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <AeroMetadataLine
                    items={[
                      <span key="cat" className="text-[var(--aero-accent-text)] font-medium">
                        {quiz.category}
                      </span>,
                      quiz.difficulty,
                    ]}
                  />
                  {quiz.isExam && <AeroStatusBadge tone="engineering" label="Full Mock Exam" />}
                </div>
                <h2 className="aero-section-title text-[var(--aero-text-primary)]">{quiz.title}</h2>
                <AeroMetadataLine
                  className="font-mono tabular-nums pt-0.5"
                  items={[
                    `${quiz.questions.length} questions`,
                    `${totalMarks} marks`,
                    `${quiz.timeLimitMin} min countdown`,
                  ]}
                />
                {bestAttempt && (
                  <div className="text-[11px] font-mono tabular-nums text-[var(--aero-success-text)]">
                    Best: {bestAttempt.score}/{bestAttempt.totalMarks} ({bestAttempt.percentage}%) · Retake improves XP only if score increases
                  </div>
                )}
              </div>

              <AeroButton
                variant={quiz.questions.length === 0 ? 'secondary' : 'primary'}
                size="md"
                fullWidth
                disabled={quiz.questions.length === 0}
                onClick={() => startQuiz(quiz)}
                leftIcon={<Play className="w-3.5 h-3.5" />}
              >
                {quiz.questions.length === 0
                  ? 'No Persisted Questions'
                  : bestAttempt
                    ? `Practice Retake (${quiz.isExam ? 'Exam' : 'Quiz'})`
                    : `Start ${quiz.isExam ? 'Examination' : 'Quiz'}`}
              </AeroButton>
            </AeroPanel>
          );
        })}
      </div>

      <AeroPanel padding="default" className="space-y-4">
        <h2 className="aero-section-title text-[var(--aero-text-primary)]">
          Recorded Quiz &amp; Exam History
        </h2>
        {recentHistory.length === 0 ? (
          <div className="text-xs text-[var(--aero-text-muted)] py-6 text-center">
            No attempts recorded yet. Select any assessment above to begin.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--aero-border)] text-[var(--aero-text-muted)]">
                  <th className="py-2.5 pr-4 font-semibold">Assessment</th>
                  <th className="py-2.5 px-4 font-semibold">Category</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Marks</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Score %</th>
                  <th className="py-2.5 pl-4 font-semibold text-right">Duration</th>
                </tr>
              </thead>
              <tbody>
                {recentHistory.map((item) => (
                  <tr key={item.id} className="border-b border-[var(--aero-border-subtle)]">
                    <td className="py-3 pr-4 font-medium text-[var(--aero-text-primary)]">
                      {item.quizTitle}
                    </td>
                    <td className="py-3 px-4 text-[var(--aero-text-secondary)]">
                      {item.category}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[var(--aero-text-secondary)]">
                      {item.score}/{item.totalMarks}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[var(--aero-accent-text)]">
                      {item.percentage}%
                    </td>
                    <td className="py-3 pl-4 text-right font-mono tabular-nums text-[var(--aero-text-muted)]">
                      {Math.round(item.timeTakenSec / 60)}m {item.timeTakenSec % 60}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AeroPanel>
    </div>
  );
};
