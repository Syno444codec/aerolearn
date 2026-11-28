import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  Sparkles,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Target,
} from 'lucide-react';
import {
  Chapter,
  ProblemAttempt,
  QuizAttempt,
  WeaknessInsightsResponse,
} from '../types/aerolearn';
import { computeTopicMetrics } from '../lib/analytics';

interface WeaknessAnalysisViewProps {
  studentName: string;
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  chapters: Chapter[];
  onOpenChapter: (chapterId: string) => void;
  onOpenProblems: (category?: string) => void;
  onOpenQuizzes: () => void;
  onAwardRemedialXp: (exerciseTitle: string) => void;
}

export const WeaknessAnalysisView: React.FC<WeaknessAnalysisViewProps> = ({
  studentName,
  quizAttempts,
  problemAttempts,
  chapters,
  onOpenChapter,
  onOpenProblems,
  onOpenQuizzes,
  onAwardRemedialXp,
}) => {
  const topicMetrics = useMemo(
    () => computeTopicMetrics(quizAttempts, problemAttempts),
    [quizAttempts, problemAttempts]
  );

  const [insights, setInsights] = useState<WeaknessInsightsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submittedExercise, setSubmittedExercise] = useState<Record<string, boolean>>({});

  const weakestTopics = useMemo(
    () => topicMetrics.filter((m) => m.combinedAccuracy < 80).slice(0, 3),
    [topicMetrics]
  );

  const strongestTopics = useMemo(
    () => [...topicMetrics].sort((a, b) => b.combinedAccuracy - a.combinedAccuracy).slice(0, 2),
    [topicMetrics]
  );

  const generateAiInsights = async () => {
    if (topicMetrics.length === 0) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/weakness-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName,
          topicMetrics,
          availableChapters: chapters.map((c) => ({
            id: c.id,
            title: `${c.number}: ${c.title}`,
            category: c.category,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate weakness insights.');
      }
      setInsights(data as WeaknessInsightsResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI diagnostic service.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerExercise = (exId: string, idx: number, isCorrect: boolean, topic: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [exId]: idx }));
    if (!submittedExercise[exId]) {
      setSubmittedExercise((prev) => ({ ...prev, [exId]: true }));
      if (isCorrect) {
        onAwardRemedialXp(`Remedial Mastery: ${topic}`);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Weakness Analysis &amp; Remedial Engine
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tracks your quiz scores and problem-solving attempts to pinpoint knowledge gaps, suggest chapters, and generate targeted exercises.
          </p>
        </div>

        <button
          onClick={generateAiInsights}
          disabled={loading || topicMetrics.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#0B192C] text-white rounded-xl hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-400" />}
          {loading ? 'Analyzing Performance...' : 'Generate AI Weakness Insights'}
        </button>
      </div>

      {topicMetrics.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <Target className="w-10 h-10 text-sky-600 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-900">
            No Quiz or Problem Attempts Recorded Yet
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Complete at least one quiz in the Quiz Centre or solve an engineering calculation in the Problem Solving Lab to unlock diagnostic weakness tracking.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={onOpenQuizzes}
              className="px-4 py-2 text-sm font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700 cursor-pointer"
            >
              Take a Quiz
            </button>
            <button
              onClick={() => onOpenProblems()}
              className="px-4 py-2 text-sm font-medium bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Solve Problems
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Live Quantitative Diagnostic Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-slate-500">Tracked Assessment Topics</div>
              <div className="text-2xl font-display font-semibold text-slate-900 mt-1 tabular-nums">
                {topicMetrics.length} Subjects
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {quizAttempts.length} quizzes · {problemAttempts.length} problem attempts
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-emerald-700">Strongest Mastery Area</div>
              <div className="text-lg font-display font-semibold text-slate-900 mt-1 truncate">
                {strongestTopics[0]?.topic || '—'}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                Combined accuracy: {strongestTopics[0]?.combinedAccuracy ?? 0}%
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs font-medium text-amber-700">Primary Priority Gap</div>
              <div className="text-lg font-display font-semibold text-slate-900 mt-1 truncate">
                {weakestTopics[0]?.topic || 'All Topics ≥ 80%'}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {weakestTopics[0]
                  ? `Combined accuracy: ${weakestTopics[0].combinedAccuracy}%`
                  : 'Keep maintaining strong consistency'}
              </div>
            </div>
          </div>

          {/* Chart + Topic Breakdown Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Mastery Accuracy by Engineering Topic
                  </h2>
                  <p className="text-xs text-slate-500">
                    Calculated directly from recorded quiz scores and problem-solving accuracy
                  </p>
                </div>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topicMetrics} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} unit="%" />
                    <YAxis
                      type="category"
                      dataKey="topic"
                      width={150}
                      tick={{ fontSize: 11, fill: '#334155' }}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [`${val ?? 0}%`, 'Combined Mastery']}
                      contentStyle={{ borderRadius: '10px', borderColor: '#CBD5E1', fontSize: '12px' }}
                    />
                    <Bar dataKey="combinedAccuracy" radius={[0, 6, 6, 0]}>
                      {topicMetrics.map((entry) => (
                        <Cell
                          key={entry.topic}
                          fill={
                            entry.combinedAccuracy < 65
                              ? '#DC2626'
                              : entry.combinedAccuracy < 80
                                ? '#D97706'
                                : '#0284C7'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Automated Chapter Review Suggestions */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                Data-Driven Chapter Review Queue
              </h2>
              <p className="text-xs text-slate-500">
                Topics scoring below 80% are automatically paired with corresponding syllabus chapters and calculation drills.
              </p>

              <div className="space-y-3">
                {(weakestTopics.length > 0 ? weakestTopics : topicMetrics.slice(0, 2)).map((m) => {
                  const matchedChapter =
                    chapters.find(
                      (c) =>
                        c.category.toLowerCase().includes(m.topic.toLowerCase().split(' ')[0]) ||
                        m.topic.toLowerCase().includes(c.category.toLowerCase().split(' ')[0])
                    ) || chapters[0];

                  return (
                    <div
                      key={m.topic}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">{m.topic}</span>
                        <span
                          className={`text-xs font-mono-num font-medium ${
                            m.combinedAccuracy < 65 ? 'text-rose-700' : 'text-amber-700'
                          }`}
                        >
                          {m.combinedAccuracy}% Mastery
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">
                        Quiz avg: {m.quizAttempts ? `${m.quizAccuracy}%` : 'N/A'} · Problem solving:{' '}
                        {m.problemAttempts ? `${m.problemAccuracy}%` : 'N/A'}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          onClick={() => onOpenChapter(matchedChapter.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-sky-700 hover:border-sky-400 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Review {matchedChapter.number}
                        </button>
                        <button
                          onClick={() => onOpenProblems(m.topic)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:border-slate-300 cursor-pointer"
                        >
                          Practice Drills
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <div className="font-medium">AI Diagnostic Request Issue</div>
                <div className="text-xs mt-0.5">{error}</div>
              </div>
            </div>
          )}

          {/* AI-Generated Insights & Remedial Exercises */}
          {insights && (
            <div className="space-y-6">
              <div className="bg-[#0B192C] text-white rounded-2xl p-6">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-medium mb-2">
                  <Sparkles className="w-4 h-4" />
                  AI Academic Diagnostic Report
                </div>
                <p className="text-base font-medium leading-relaxed">{insights.headlineSummary}</p>
                {insights.strengths?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap gap-4 text-xs text-slate-300">
                    <span className="font-semibold text-emerald-300">Verified Strengths:</span>
                    <span>{insights.strengths.join(' · ')}</span>
                  </div>
                )}
              </div>

              {/* Priority Gaps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {insights.priorityGaps?.map((gap, i) => (
                  <div
                    key={`${gap.topic}-${i}`}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">{gap.topic}</span>
                        <span
                          className={`text-xs font-medium ${
                            gap.severity === 'Critical' ? 'text-rose-700' : 'text-amber-700'
                          }`}
                        >
                          {gap.severity} Priority
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">{gap.diagnosis}</p>
                      <p className="text-xs text-slate-500 mt-2">
                        Action: {gap.studyAction}
                      </p>
                    </div>
                    {gap.recommendedChapterId && (
                      <button
                        onClick={() => onOpenChapter(gap.recommendedChapterId)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-sky-50 text-sky-800 border border-sky-200 rounded-lg hover:bg-sky-100 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Open {gap.recommendedChapterTitle || 'Recommended Chapter'}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Interactive Remedial Exercises */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    Targeted AI Remedial Exercises
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Practice questions generated specifically from your weakest assessment topics (+25 XP per solved exercise).
                  </p>
                </div>

                <div className="space-y-5">
                  {insights.remedialExercises?.map((ex, idx) => {
                    const picked = selectedAnswers[ex.id];
                    const isSubmitted = !!submittedExercise[ex.id];
                    return (
                      <div
                        key={ex.id || idx}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                      >
                        <div className="text-xs font-medium text-sky-700">
                          Remedial Exercise {idx + 1} · {ex.topic}
                        </div>
                        <div className="text-sm font-medium text-slate-900">{ex.question}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {ex.options?.map((opt, optIdx) => {
                            const isCorrectOpt = optIdx === ex.correctIndex;
                            const isPicked = picked === optIdx;
                            let btnStyle =
                              'bg-white border-slate-200 text-slate-700 hover:border-sky-400';
                            if (isSubmitted) {
                              if (isCorrectOpt) {
                                btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-medium';
                              } else if (isPicked) {
                                btnStyle = 'bg-rose-50 border-rose-400 text-rose-900';
                              }
                            }
                            return (
                              <button
                                key={optIdx}
                                onClick={() =>
                                  handleAnswerExercise(
                                    ex.id,
                                    optIdx,
                                    optIdx === ex.correctIndex,
                                    ex.topic
                                  )
                                }
                                className={`text-left px-3.5 py-2.5 text-xs rounded-lg border transition-colors cursor-pointer ${btnStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {isSubmitted && (
                          <div className="p-3 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{ex.explanation}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
