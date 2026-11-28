import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Play,
  RotateCcw,
  Award,
  AlertTriangle,
} from 'lucide-react';
import { QuizAttempt, QuizQuestion, QuizSet } from '../types/aerolearn';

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
  } | null>(null);
  const [randomizeOrder, setRandomizeOrder] = useState(true);

  const startQuiz = (quiz: QuizSet) => {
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
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-[#0B192C] text-white p-5 rounded-2xl">
          <div>
            <div className="text-xs text-sky-300">
              {activeQuiz.category} · {activeQuiz.difficulty} {activeQuiz.isExam ? '· Timed Exam' : ''}
            </div>
            <h1 className="text-xl font-display font-semibold mt-0.5">{activeQuiz.title}</h1>
          </div>

          <div className="flex items-center gap-3">
            {!submittedResult && (
              <div
                className={`px-3.5 py-2 rounded-lg font-mono-num text-sm font-semibold flex items-center gap-2 ${
                  secondsLeft < 60 ? 'bg-rose-600 text-white' : 'bg-white/10 text-amber-300'
                }`}
              >
                <Clock className="w-4 h-4" />
                {formatTimer(secondsLeft)}
              </div>
            )}
            <button
              onClick={() => setActiveQuiz(null)}
              className="px-3.5 py-2 text-xs font-medium bg-white/10 hover:bg-white/20 rounded-lg cursor-pointer"
            >
              Back to Quiz Centre
            </button>
          </div>
        </div>

        {/* Result Summary Banner */}
        {submittedResult && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="flex items-center gap-3">
                <Award className="w-8 h-8 text-amber-500" />
                <div>
                  <h2 className="text-xl font-display font-semibold text-slate-900">
                    Assessment Complete: {submittedResult.percentage}%
                  </h2>
                  <p className="text-xs text-slate-500">
                    Score {submittedResult.score}/{submittedResult.totalMarks} marks ·{' '}
                    {submittedResult.correctCount} correct, {submittedResult.incorrectCount} incorrect ·{' '}
                    Time {Math.round(submittedResult.timeTakenSec / 60)}m {submittedResult.timeTakenSec % 60}s
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => startQuiz(activeQuiz)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retake Quiz
                </button>
                <button
                  onClick={onOpenWeaknessAnalysis}
                  className="px-3.5 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700 cursor-pointer"
                >
                  View Weakness Analysis
                </button>
              </div>
            </div>

            {submittedResult.weakTopics.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Areas requiring review: {submittedResult.weakTopics.join(' · ')}. Your leaderboard and Weakness Analysis dashboard have been updated.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Questions List */}
        <div className="space-y-4">
          {questionsOrder.map((q, idx) => {
            const userVal = answers[q.id] || '';
            const isCorrect =
              userVal.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();

            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Question {idx + 1} · {q.format} · {q.topic}
                  </span>
                  <span className="font-mono-num">{q.marks} Marks</span>
                </div>

                {q.image && (
                  <div className="rounded-xl overflow-hidden border border-slate-200 max-w-xl bg-slate-50">
                    <img
                      src={q.image}
                      alt={q.prompt}
                      referrerPolicy="no-referrer"
                      className="w-full h-56 object-cover"
                    />
                  </div>
                )}

                <p className="text-sm font-medium text-slate-900">{q.prompt}</p>

                {q.options && q.options.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt) => {
                      const selected = userVal === opt;
                      const isRightOpt =
                        opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                      let style =
                        'bg-slate-50 border-slate-200 text-slate-700 hover:border-sky-400';
                      if (!submittedResult && selected) {
                        style = 'bg-sky-50 border-sky-600 text-slate-900 font-medium';
                      } else if (submittedResult) {
                        if (isRightOpt) {
                          style = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-medium';
                        } else if (selected) {
                          style = 'bg-rose-50 border-rose-400 text-rose-950';
                        }
                      }

                      return (
                        <button
                          key={opt}
                          disabled={!!submittedResult}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                          className={`text-left px-4 py-3 text-xs rounded-xl border transition-colors cursor-pointer ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <input
                    type="text"
                    disabled={!!submittedResult}
                    value={userVal}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Type your exact engineering answer..."
                    className="w-full max-w-md px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-sky-600"
                  />
                )}

                {submittedResult && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-start gap-2 ${
                      isCorrect
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <span className="font-semibold">
                        {isCorrect ? 'Correct:' : `Expected Answer: ${q.correctAnswer}.`}
                      </span>{' '}
                      {q.explanation}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {!submittedResult && (
          <div className="flex justify-end">
            <button
              onClick={handleSubmitQuiz}
              className="px-6 py-3 bg-sky-600 text-white text-sm font-medium rounded-xl hover:bg-sky-700 transition-colors cursor-pointer"
            >
              Submit Assessment &amp; Grade
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Quiz &amp; Examination Centre
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Objective quizzes, image/component identification, technical scenarios, and timed mock examinations.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={randomizeOrder}
            onChange={(e) => setRandomizeOrder(e.target.checked)}
            className="accent-sky-600"
          />
          Randomize question order
        </label>
      </div>

      {/* Quiz Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quizzes.map((quiz) => {
          const totalMarks = quiz.questions.reduce((acc, q) => acc + q.marks, 0);
          return (
            <div
              key={quiz.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="text-xs font-medium text-sky-700">
                  {quiz.category} · {quiz.difficulty} {quiz.isExam ? '· Full Mock Exam' : ''}
                </div>
                <h2 className="text-lg font-display font-semibold text-slate-900 mt-1">
                  {quiz.title}
                </h2>
                <div className="text-xs text-slate-500 mt-2 tabular-nums">
                  {quiz.questions.length} questions · {totalMarks} marks · {quiz.timeLimitMin} min countdown
                </div>
              </div>

              <button
                onClick={() => startQuiz(quiz)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#0B192C] text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Start {quiz.isExam ? 'Examination' : 'Quiz'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Quiz History */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Recorded Quiz &amp; Exam History</h2>
        {recentHistory.length === 0 ? (
          <div className="text-xs text-slate-500 py-4 text-center">
            No attempts recorded yet. Select any assessment above to begin.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Assessment</th>
                  <th className="py-2.5 px-4 font-medium">Category</th>
                  <th className="py-2.5 px-4 font-medium text-right">Marks</th>
                  <th className="py-2.5 px-4 font-medium text-right">Score %</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Duration</th>
                </tr>
              </thead>
              <tbody>
                {recentHistory.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100">
                    <td className="py-3 pr-4 font-medium text-slate-900">{item.quizTitle}</td>
                    <td className="py-3 px-4 text-slate-600">{item.category}</td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {item.score}/{item.totalMarks}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-sky-700">
                      {item.percentage}%
                    </td>
                    <td className="py-3 pl-4 text-right font-mono-num text-slate-500">
                      {Math.round(item.timeTakenSec / 60)}m {item.timeTakenSec % 60}s
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
