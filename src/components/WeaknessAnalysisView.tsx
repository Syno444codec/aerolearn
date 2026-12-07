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
  ExternalLink,
} from 'lucide-react';
import {
  Chapter,
  ProblemAttempt,
  QuizAttempt,
  WeaknessInsightsResponse,
} from '../types/aerolearn';
import { computeTopicMetrics } from '../lib/analytics';
import { buildRemedialExerciseKey, REMEDIAL_EXERCISE_XP_REWARD } from '../lib/gamification';
import { aeroAudio } from '../lib/audio';
import { getCurrentIdToken } from '../lib/firebase';
import {
  isPreviewCookieVerificationError,
  parseApiJsonResponse,
} from '../lib/apiResponse';
import { RemedialExerciseSubmission } from '../types/gamification';
import { AeroButton, AeroPageHeader } from './ui';

interface WeaknessAnalysisViewProps {
  studentName: string;
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  chapters: Chapter[];
  isDemoMode?: boolean;
  claimedRemedialKeys?: string[];
  onGetAuthToken?: () => Promise<string | null>;
  onOpenChapter: (chapterId: string) => void;
  onOpenProblems: (category?: string) => void;
  onOpenQuizzes: () => void;
  onAwardRemedialXp: (submission: RemedialExerciseSubmission) => void;
}

export const WeaknessAnalysisView: React.FC<WeaknessAnalysisViewProps> = ({
  studentName,
  quizAttempts,
  problemAttempts,
  chapters,
  isDemoMode = false,
  claimedRemedialKeys = [],
  onGetAuthToken = getCurrentIdToken,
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
  const [needsCookieVerification, setNeedsCookieVerification] = useState(false);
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
    if (isDemoMode) {
      setError('AI Weakness Diagnostics requires a signed-in Google account. Demo Mode cannot call protected AI APIs.');
      return;
    }

    setLoading(true);
    setError(null);
    setNeedsCookieVerification(false);
    try {
      const token = await onGetAuthToken();
      if (!token) {
        throw new Error('Authentication session expired. Please sign in again with Google.');
      }

      const res = await fetch('/api/ai/weakness-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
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
      const data = await parseApiJsonResponse<WeaknessInsightsResponse>(
        res,
        'Failed to generate weakness insights.'
      );
      setInsights(data);
    } catch (err) {
      setNeedsCookieVerification(isPreviewCookieVerificationError(err));
      setError(err instanceof Error ? err.message : 'Unable to reach AI diagnostic service.');
    } finally {
      setLoading(false);
    }
  };

  const claimedKeysSet = useMemo(
    () => new Set(claimedRemedialKeys),
    [claimedRemedialKeys]
  );

  const handleAnswerExercise = (
    exId: string,
    idx: number,
    isCorrect: boolean,
    topic: string,
    question: string
  ) => {
    if (submittedExercise[exId]) return;
    setSelectedAnswers((prev) => ({ ...prev, [exId]: idx }));
    setSubmittedExercise((prev) => ({ ...prev, [exId]: true }));
    if (isCorrect) {
      aeroAudio.playUiSound('quizCorrect');
      onAwardRemedialXp({
        exerciseKey: buildRemedialExerciseKey(topic, question),
        exerciseId: exId,
        topic,
        question,
        isCorrect: true,
      });
    } else {
      aeroAudio.playUiSound('quizWrong');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <AeroPageHeader
        theme="profile"
        eyebrow="Diagnostic Telemetry"
        title="Weakness Analysis & Remedial Engine"
        description="Tracks your quiz scores and problem-solving attempts to pinpoint knowledge gaps, suggest chapters, and generate targeted exercises."
        actions={
          <AeroButton
            variant="accent"
            onClick={() => {
              aeroAudio.playUiSound('click');
              void generateAiInsights();
            }}
            disabled={loading || topicMetrics.length === 0 || isDemoMode}
            leftIcon={
              loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />
            }
          >
            {loading
              ? 'Analyzing Performance...'
              : isDemoMode
                ? 'AI Insights (Google Sign-In Only)'
                : 'Generate AI Weakness Insights'}
          </AeroButton>
        }
      />

      {isDemoMode && (
        <div className="p-3.5 rounded-xl bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-xs text-[var(--aero-warning-text)]">
          Sample Demo Mode: Quantitative topic mastery charts remain active locally, while AI diagnostic API calls require a signed-in Google account.
        </div>
      )}

      {topicMetrics.length === 0 ? (
        <div className="bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-2xl p-8 text-center space-y-4">
          <Target className="w-10 h-10 text-[var(--aero-secondary)] mx-auto" />
          <h2 className="text-lg font-display font-semibold text-[var(--aero-text-primary)]">
            No Quiz or Problem Attempts Recorded Yet
          </h2>
          <p className="text-sm text-[var(--aero-text-muted)] max-w-md mx-auto">
            Complete at least one quiz in the Quiz Centre or solve an engineering calculation in the Problem Solving Lab to unlock diagnostic weakness tracking.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={onOpenQuizzes}
              className="px-4 py-2 text-sm font-medium bg-[var(--aero-secondary)] hover:bg-[var(--aero-secondary-hover)] text-[var(--aero-secondary-contrast)] rounded-lg cursor-pointer"
            >
              Take a Quiz
            </button>
            <button
              onClick={() => onOpenProblems()}
              className="px-4 py-2 text-sm font-medium bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-text-primary)] rounded-lg hover:bg-[var(--aero-surface-subtle)] cursor-pointer"
            >
              Solve Problems
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Live Quantitative Diagnostic Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-xl p-5">
              <div className="text-xs font-medium text-[var(--aero-text-muted)]">Tracked Assessment Topics</div>
              <div className="text-2xl font-display font-semibold text-[var(--aero-text-primary)] mt-1 tabular-nums">
                {topicMetrics.length} Subjects
              </div>
              <div className="text-xs text-[var(--aero-text-muted)] mt-1 tabular-nums">
                {quizAttempts.length} quizzes · {problemAttempts.length} problem attempts
              </div>
            </div>

            <div className="bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-xl p-5">
              <div className="text-xs font-medium text-[var(--aero-success-text)]">Strongest Mastery Area</div>
              <div className="text-lg font-display font-semibold text-[var(--aero-text-primary)] mt-1 truncate">
                {strongestTopics[0]?.topic || '—'}
              </div>
              <div className="text-xs text-[var(--aero-text-muted)] mt-1 tabular-nums">
                Combined accuracy: {strongestTopics[0]?.combinedAccuracy ?? 0}%
              </div>
            </div>

            <div className="bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-xl p-5">
              <div className="text-xs font-medium text-[var(--aero-warning-text)]">Primary Priority Gap</div>
              <div className="text-lg font-display font-semibold text-[var(--aero-text-primary)] mt-1 truncate">
                {weakestTopics[0]?.topic || 'All Topics ≥ 80%'}
              </div>
              <div className="text-xs text-[var(--aero-text-muted)] mt-1 tabular-nums">
                {weakestTopics[0]
                  ? `Combined accuracy: ${weakestTopics[0].combinedAccuracy}%`
                  : 'Keep maintaining strong consistency'}
              </div>
            </div>
          </div>

          {/* Chart + Topic Breakdown Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-display font-semibold text-[var(--aero-text-primary)]">
                    Mastery Accuracy by Engineering Topic
                  </h2>
                  <p className="text-xs text-[var(--aero-text-muted)]">
                    Calculated directly from recorded quiz scores and problem-solving accuracy
                  </p>
                </div>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topicMetrics} layout="vertical" margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--aero-border)" />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      tick={{ fontSize: 12, fill: 'var(--aero-text-muted)' }}
                      unit="%"
                    />
                    <YAxis
                      type="category"
                      dataKey="topic"
                      width={150}
                      tick={{ fontSize: 11, fill: 'var(--aero-text-secondary)' }}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [`${val ?? 0}%`, 'Combined Mastery']}
                      contentStyle={{
                        backgroundColor: 'var(--aero-surface-elevated)',
                        borderRadius: '10px',
                        borderColor: 'var(--aero-border)',
                        color: 'var(--aero-text-primary)',
                        fontSize: '12px',
                      }}
                      itemStyle={{ color: 'var(--aero-text-primary)' }}
                      labelStyle={{ color: 'var(--aero-accent-text)', fontWeight: 600 }}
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
                                : '#0EA5E9'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Automated Chapter Review Suggestions */}
            <div className="lg:col-span-5 bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-2xl p-5 space-y-4">
              <h2 className="text-base font-display font-semibold text-[var(--aero-text-primary)]">
                Data-Driven Chapter Review Queue
              </h2>
              <p className="text-xs text-[var(--aero-text-muted)]">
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
                      className="p-3.5 rounded-xl border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--aero-text-primary)]">{m.topic}</span>
                        <span
                          className={`text-xs font-mono-num font-medium ${
                            m.combinedAccuracy < 65
                              ? 'text-[var(--aero-error-text)]'
                              : 'text-[var(--aero-warning-text)]'
                          }`}
                        >
                          {m.combinedAccuracy}% Mastery
                        </span>
                      </div>
                      <div className="text-xs text-[var(--aero-text-secondary)]">
                        Quiz avg: {m.quizAttempts ? `${m.quizAccuracy}%` : 'N/A'} · Problem solving:{' '}
                        {m.problemAttempts ? `${m.problemAccuracy}%` : 'N/A'}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          onClick={() => onOpenChapter(matchedChapter.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-lg text-[var(--aero-accent-text)] hover:border-[var(--aero-secondary)] cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Review {matchedChapter.number}
                        </button>
                        <button
                          onClick={() => onOpenProblems(m.topic)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-lg text-[var(--aero-text-primary)] hover:border-[var(--aero-border-strong)] cursor-pointer"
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
            <div className="p-4 rounded-xl bg-[var(--aero-error-soft)] border border-[var(--aero-error-border)] text-sm text-[var(--aero-error-text)] flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[var(--aero-error)]" />
              <div className="space-y-2">
                <div className="font-medium">
                  {needsCookieVerification
                    ? 'Preview Session Verification Required'
                    : 'AI Diagnostic Request Issue'}
                </div>
                <div className="text-xs mt-0.5">{error}</div>
                {needsCookieVerification && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <a
                      href={typeof window !== 'undefined' ? window.location.href : '/'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B192C] dark:bg-[#172E4D] text-white border border-[#1E3352] dark:border-[#355480] text-xs font-medium hover:bg-[#172E4D] whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open Preview in New Tab
                    </a>
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--aero-surface)] border border-[var(--aero-error-border)] text-[var(--aero-error-text)] text-xs font-medium hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Refresh Page
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* AI-Generated Insights & Remedial Exercises */}
          {insights && (
            <div className="space-y-6">
              <div className="bg-[image:var(--aero-gradient-navy)] border border-[#1E3352] text-white rounded-2xl p-6">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-medium mb-2">
                  <Sparkles className="w-4 h-4" />
                  AI Academic Diagnostic Report
                </div>
                <p className="text-base font-medium leading-relaxed">{insights.headlineSummary}</p>
                {insights.strengths?.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap gap-4 text-xs text-slate-200">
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
                    className="bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--aero-text-primary)]">{gap.topic}</span>
                        <span
                          className={`text-xs font-medium ${
                            gap.severity === 'Critical'
                              ? 'text-[var(--aero-error-text)]'
                              : 'text-[var(--aero-warning-text)]'
                          }`}
                        >
                          {gap.severity} Priority
                        </span>
                      </div>
                      <p className="text-sm text-[var(--aero-text-secondary)] mt-2 leading-relaxed">{gap.diagnosis}</p>
                      <p className="text-xs text-[var(--aero-text-muted)] mt-2">
                        Action: {gap.studyAction}
                      </p>
                    </div>
                    {gap.recommendedChapterId && (
                      <button
                        onClick={() => onOpenChapter(gap.recommendedChapterId)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-[var(--aero-info-soft)] text-[var(--aero-info-text)] border border-[var(--aero-info-border)] rounded-lg hover:opacity-90 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        Open {gap.recommendedChapterTitle || 'Recommended Chapter'}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Interactive Remedial Exercises */}
              <div className="bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-2xl p-6 space-y-5">
                <div>
                  <h2 className="text-lg font-display font-semibold text-[var(--aero-text-primary)]">
                    Targeted AI Remedial Exercises
                  </h2>
                  <p className="text-xs text-[var(--aero-text-muted)] mt-0.5">
                    Practice questions generated specifically from your weakest assessment topics (+25 XP per solved exercise).
                  </p>
                </div>

                <div className="space-y-5">
                  {insights.remedialExercises?.map((ex, idx) => {
                    const picked = selectedAnswers[ex.id];
                    const isSubmitted = !!submittedExercise[ex.id];
                    const exerciseKey = buildRemedialExerciseKey(ex.topic, ex.question);
                    const isAlreadyClaimed = claimedKeysSet.has(exerciseKey);
                    const wasCorrectThisRun = isSubmitted && picked === ex.correctIndex;
                    return (
                      <div
                        key={ex.id || idx}
                        className="p-4 rounded-xl border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[var(--aero-accent-text)]">
                            Remedial Exercise {idx + 1} · {ex.topic}
                          </span>
                          {isAlreadyClaimed ? (
                            <span className="font-mono tabular-nums text-[11px] font-semibold text-[var(--aero-success-text)]">
                              Solved · +{REMEDIAL_EXERCISE_XP_REWARD} XP Claimed
                            </span>
                          ) : isSubmitted && !wasCorrectThisRun ? (
                            <span className="font-mono tabular-nums text-[11px] font-medium text-[var(--aero-error-text)]">
                              +0 XP (Incorrect)
                            </span>
                          ) : (
                            <span className="font-mono tabular-nums text-[11px] text-[var(--aero-text-muted)]">
                              +{REMEDIAL_EXERCISE_XP_REWARD} XP on solve
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-medium text-[var(--aero-text-primary)]">{ex.question}</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {ex.options?.map((opt, optIdx) => {
                            const isCorrectOpt = optIdx === ex.correctIndex;
                            const isPicked = picked === optIdx;
                            let btnStyle =
                              'bg-[var(--aero-surface)] border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)] hover:text-[var(--aero-text-primary)]';
                            if (isSubmitted) {
                              if (isCorrectOpt) {
                                btnStyle =
                                  'bg-[var(--aero-success-soft)] border-[var(--aero-success)] text-[var(--aero-success-text)] font-medium';
                              } else if (isPicked) {
                                btnStyle =
                                  'bg-[var(--aero-error-soft)] border-[var(--aero-error)] text-[var(--aero-error-text)]';
                              }
                            }
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                disabled={isSubmitted}
                                onClick={() =>
                                  handleAnswerExercise(
                                    ex.id,
                                    optIdx,
                                    optIdx === ex.correctIndex,
                                    ex.topic,
                                    ex.question
                                  )
                                }
                                className={`text-left px-3.5 py-2.5 text-xs rounded-lg border transition-colors ${isSubmitted ? 'cursor-default' : 'cursor-pointer'} ${btnStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {isSubmitted && (
                          <div className="p-3 rounded-lg bg-[var(--aero-surface)] border border-[var(--aero-border)] text-xs text-[var(--aero-text-secondary)] flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 text-[var(--aero-success)] shrink-0 mt-0.5" />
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
