import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Award, BookOpen, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import {
  Chapter,
  InspectionReport,
  ProblemAttempt,
  QuizAttempt,
  UserProfile,
} from '../types/aerolearn';
import { computeTopicMetrics, computeUserStats } from '../lib/analytics';

interface ProgressAnalyticsViewProps {
  profile: UserProfile;
  chapters: Chapter[];
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  inspectionReports: InspectionReport[];
  onOpenChapter: (id: string) => void;
  onOpenWeaknessAnalysis: () => void;
}

export const ProgressAnalyticsView: React.FC<ProgressAnalyticsViewProps> = ({
  profile,
  chapters,
  quizAttempts,
  problemAttempts,
  inspectionReports,
  onOpenChapter,
  onOpenWeaknessAnalysis,
}) => {
  const stats = useMemo(
    () =>
      computeUserStats(
        quizAttempts,
        problemAttempts,
        inspectionReports,
        profile.completedChapters,
        profile.streakDays
      ),
    [quizAttempts, problemAttempts, inspectionReports, profile.completedChapters, profile.streakDays]
  );

  const topicMetrics = useMemo(
    () => computeTopicMetrics(quizAttempts, problemAttempts),
    [quizAttempts, problemAttempts]
  );

  const weakest = topicMetrics[0];
  const strongest = [...topicMetrics].sort((a, b) => b.combinedAccuracy - a.combinedAccuracy)[0];

  const handlePrintCertificate = (title: string) => {
    const win = window.open('', '_blank', 'width=840,height=600');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`
      <html>
        <head><title>AEROLEARN Achievement Certificate</title></head>
        <body style="font-family: system-ui, sans-serif; padding: 48px; text-align: center; border: 8px solid #0B192C; margin: 24px;">
          <div style="font-size: 13px; letter-spacing: 2px; color: #0284C7; font-weight: 700;">AEROLEARN — AIRCRAFT ENGINEERING ACADEMY</div>
          <h1 style="margin: 24px 0 8px; color: #0F172A;">Certificate of Academic Achievement</h1>
          <p style="color: #475569;">Presented to</p>
          <h2 style="font-size: 28px; color: #0B192C; margin: 8px 0;">${profile.fullName} (${profile.studentId})</h2>
          <p style="color: #334155; max-width: 520px; margin: 16px auto;">For completing <strong>${title}</strong> in ${profile.course}.</p>
          <p style="font-size: 12px; color: #64748B; margin-top: 40px;">Academic training milestone certificate · Educational platform record only (not an aviation regulatory license).</p>
        </body>
      </html>
    `);
    win.document.close();
    win.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Personal Progress &amp; Performance Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Comprehensive breakdown of marks, quiz trends, problem-solving accuracy, inspection scores, and earned certificates.
          </p>
        </div>

        <button
          onClick={onOpenWeaknessAnalysis}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#0B192C] text-white rounded-xl hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <Sparkles className="w-4 h-4 text-amber-400" />
          Open AI Weakness Analysis
        </button>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Marks', value: stats.totalMarks },
          { label: 'Average Quiz', value: `${stats.avgQuizScore}%` },
          { label: 'Chapters Done', value: `${profile.completedChapters.length}/${chapters.length}` },
          { label: 'Problem Accuracy', value: `${stats.problemAccuracy}%` },
          { label: 'Inspections', value: stats.inspectionsCompleted },
          { label: 'Learning Hours', value: `${profile.learningHours}h` },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">{kpi.label}</div>
            <div className="text-xl font-display font-semibold text-slate-900 mt-1 tabular-nums">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* AI Recommendation Strip */}
      <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-sky-800 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            Automated Performance Recommendation
          </div>
          <p className="text-sm text-slate-800">
            {strongest && weakest && strongest.topic !== weakest.topic
              ? `You are performing well in ${strongest.topic} (${strongest.combinedAccuracy}%) but need more practice in ${weakest.topic} (${weakest.combinedAccuracy}%).`
              : 'Keep completing quizzes and engineering calculations across subjects to build your diagnostic profile.'}
          </p>
        </div>
        <button
          onClick={onOpenWeaknessAnalysis}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700 shrink-0 cursor-pointer"
        >
          View Remedial Plan
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Charts + Bookmarks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Subject Mastery Comparison
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="topic" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                <Tooltip />
                <Bar dataKey="quizAccuracy" name="Quiz %" fill="#0284C7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="problemAccuracy" name="Problem %" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bookmarked Notes & Certificates */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 mb-2">
              Bookmarked Study Chapters ({profile.bookmarkedNotes.length})
            </h2>
            {profile.bookmarkedNotes.length === 0 ? (
              <p className="text-xs text-slate-500">
                Bookmark any chapter in Chapter Notes for quick revision access here.
              </p>
            ) : (
              <div className="space-y-2">
                {profile.bookmarkedNotes.map((id) => {
                  const ch = chapters.find((c) => c.id === id);
                  if (!ch) return null;
                  return (
                    <button
                      key={id}
                      onClick={() => onOpenChapter(id)}
                      className="w-full text-left px-3 py-2 rounded-lg border border-slate-200 hover:border-sky-400 text-xs flex items-center justify-between cursor-pointer"
                    >
                      <span className="font-medium text-slate-900 truncate">
                        {ch.number}: {ch.title}
                      </span>
                      <BookOpen className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h2 className="text-base font-semibold text-slate-900 mb-2">
              Certificates &amp; Milestones
            </h2>
            <div className="space-y-2">
              {stats.badges.length > 0 ? (
                stats.badges.map((b) => (
                  <div
                    key={b}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                      <Award className="w-4 h-4 text-amber-500" />
                      {b}
                    </span>
                    <button
                      onClick={() => handlePrintCertificate(b)}
                      className="text-sky-700 hover:underline cursor-pointer"
                    >
                      Print Certificate
                    </button>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-slate-400" />
                  Complete quizzes and chapters to unlock achievement certificates.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
