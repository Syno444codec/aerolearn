import React, { useState } from 'react';
import { BookPlus, CheckCircle2, ClipboardPlus, ShieldCheck, Users } from 'lucide-react';
import { LEARNING_CATEGORIES } from '../data/curriculum';
import {
  Chapter,
  DifficultyLevel,
  InspectionReport,
  LeaderboardEntry,
  QuizSet,
  UserRole,
} from '../types/aerolearn';

interface AdminLecturerPanelProps {
  role: UserRole;
  chapters: Chapter[];
  quizzes: QuizSet[];
  leaderboardEntries: LeaderboardEntry[];
  inspectionReports: InspectionReport[];
  onAddChapter: (chapter: Chapter) => void;
  onAddQuiz: (quiz: QuizSet) => void;
}

export const AdminLecturerPanel: React.FC<AdminLecturerPanelProps> = ({
  role,
  chapters,
  quizzes,
  leaderboardEntries,
  inspectionReports,
  onAddChapter,
  onAddQuiz,
}) => {
  const [tab, setTab] = useState<'chapters' | 'quizzes' | 'monitoring' | 'admin'>('chapters');

  // New Chapter Form
  const [chTitle, setChTitle] = useState('');
  const [chCategory, setChCategory] = useState<string>(LEARNING_CATEGORIES[2]);
  const [chSummary, setChSummary] = useState('');
  const [chObjective, setChObjective] = useState('');
  const [chVerified, setChVerified] = useState(true);
  const [chCreated, setChCreated] = useState(false);

  // New Quiz Form
  const [qTitle, setQTitle] = useState('');
  const [qCategory, setQCategory] = useState<string>(LEARNING_CATEGORIES[2]);
  const [qDifficulty, setQDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [qTimeLimit, setQTimeLimit] = useState(10);
  const [qPrompt, setQPrompt] = useState('');
  const [qOpt1, setQOpt1] = useState('');
  const [qOpt2, setQOpt2] = useState('');
  const [qOpt3, setQOpt3] = useState('');
  const [qCreated, setQCreated] = useState(false);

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

  const handleCreateQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qTitle.trim() || !qPrompt.trim() || !qOpt1.trim()) return;
    const options = [qOpt1.trim(), qOpt2.trim() || 'Option B', qOpt3.trim() || 'Option C'];
    const newQuiz: QuizSet = {
      id: `quiz-custom-${Date.now()}`,
      title: qTitle.trim(),
      category: qCategory,
      difficulty: qDifficulty,
      timeLimitMin: qTimeLimit,
      isCustom: true,
      questions: [
        {
          id: `cq-${Date.now()}`,
          format: 'MCQ',
          topic: qCategory,
          prompt: qPrompt.trim(),
          options,
          correctAnswer: options[0],
          explanation: 'Authored by faculty in the Lecturer Quiz Builder.',
          marks: 10,
        },
      ],
    };
    onAddQuiz(newQuiz);
    setQTitle('');
    setQPrompt('');
    setQOpt1('');
    setQOpt2('');
    setQOpt3('');
    setQCreated(true);
    window.setTimeout(() => setQCreated(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            {role === 'admin' ? 'Admin & Lecturer Control Panel' : 'Lecturer Content & Grading Panel'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Author verified chapter notes, publish timed quizzes, monitor class performance, and review inspection logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {[
            { id: 'chapters', label: 'Chapter Authoring' },
            { id: 'quizzes', label: 'Quiz Builder' },
            { id: 'monitoring', label: 'Class Monitoring' },
            ...(role === 'admin' ? [{ id: 'admin', label: 'System & Roles' }] : []),
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'chapters' && (
        <form
          onSubmit={handleCreateChapter}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 max-w-3xl"
        >
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <BookPlus className="w-5 h-5 text-sky-600" />
            Publish New Study Chapter
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Chapter Title</label>
              <input
                type="text"
                required
                value={chTitle}
                onChange={(e) => setChTitle(e.target.value)}
                placeholder="e.g. FADEC Fault Isolation Principles"
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subject Category</label>
              <select
                value={chCategory}
                onChange={(e) => setChCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {LEARNING_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Primary Learning Objective</label>
            <input
              type="text"
              value={chObjective}
              onChange={(e) => setChObjective(e.target.value)}
              placeholder="e.g. Explain dual-channel FADEC sensor redundancy."
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Technical Explanation &amp; Summary</label>
            <textarea
              rows={4}
              required
              value={chSummary}
              onChange={(e) => setChSummary(e.target.value)}
              placeholder="Enter verified technical notes..."
              className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={chVerified}
              onChange={(e) => setChVerified(e.target.checked)}
              className="accent-sky-600"
            />
            Verified against approved training syllabus and manufacturer reference
          </label>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-5 py-2.5 bg-sky-600 text-white text-xs font-medium rounded-xl hover:bg-sky-700 cursor-pointer"
            >
              Publish Chapter to Library
            </button>
            {chCreated && (
              <span className="text-xs text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Chapter added!
              </span>
            )}
          </div>
        </form>
      )}

      {tab === 'quizzes' && (
        <form
          onSubmit={handleCreateQuiz}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 max-w-3xl"
        >
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <ClipboardPlus className="w-5 h-5 text-sky-600" />
            Create Timed Quiz Assessment ({quizzes.length} Active)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Quiz Title</label>
              <input
                type="text"
                required
                value={qTitle}
                onChange={(e) => setQTitle(e.target.value)}
                placeholder="e.g. Turbine Cooling Systems Check"
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Time Limit (Min)</label>
              <input
                type="number"
                min={2}
                max={120}
                value={qTimeLimit}
                onChange={(e) => setQTimeLimit(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={qCategory}
              onChange={(e) => setQCategory(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {LEARNING_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={qDifficulty}
              onChange={(e) => setQDifficulty(e.target.value as DifficultyLevel)}
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Question Prompt</label>
            <input
              type="text"
              required
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder="Enter engineering question..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={qOpt1}
              onChange={(e) => setQOpt1(e.target.value)}
              placeholder="Correct Answer Option"
              className="px-3 py-2 text-xs border border-emerald-300 bg-emerald-50/40 rounded-lg"
            />
            <input
              type="text"
              value={qOpt2}
              onChange={(e) => setQOpt2(e.target.value)}
              placeholder="Distractor Option 2"
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              value={qOpt3}
              onChange={(e) => setQOpt3(e.target.value)}
              placeholder="Distractor Option 3"
              className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#0B192C] text-white text-xs font-medium rounded-xl hover:bg-slate-800 cursor-pointer"
            >
              Publish Quiz to Quiz Centre
            </button>
            {qCreated && (
              <span className="text-xs text-emerald-700 inline-flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Quiz published!
              </span>
            )}
          </div>
        </form>
      )}

      {tab === 'monitoring' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">Class Performance Overview</h2>
            <div className="space-y-2">
              {leaderboardEntries.map((st) => (
                <div
                  key={st.uid}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-200 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{st.fullName}</div>
                    <div className="text-slate-500">
                      {st.studentId} · {st.quizzesCompleted} quizzes
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="font-semibold text-sky-700">{st.avgQuizScore}% avg</div>
                    <div className="text-slate-500">{st.xp} XP</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-semibold text-slate-900">
              Recent Inspection Simulator Submissions
            </h2>
            {inspectionReports.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No inspection reports submitted yet.</p>
            ) : (
              <div className="space-y-2">
                {inspectionReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-3 rounded-xl border border-slate-200 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between font-semibold text-slate-900">
                      <span>
                        {rep.studentName} · {rep.engineModel}
                      </span>
                      <span className="font-mono-num text-sky-700">{rep.marksAwarded}%</span>
                    </div>
                    <div className="text-slate-500">{rep.overallAssessment}</div>
                    <div className="text-slate-700">{rep.observations}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'admin' && role === 'admin' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <ShieldCheck className="w-5 h-5 text-sky-600" />
            Platform Administration Summary
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Total Curriculum Chapters</div>
              <div className="text-xl font-display font-semibold text-slate-900 mt-1 tabular-nums">
                {chapters.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Active Quiz &amp; Exam Sets</div>
              <div className="text-xl font-display font-semibold text-slate-900 mt-1 tabular-nums">
                {quizzes.length}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-slate-500">Registered Leaderboard Accounts</div>
              <div className="text-xl font-display font-semibold text-slate-900 mt-1 tabular-nums">
                {leaderboardEntries.length}
              </div>
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
            <Users className="w-4 h-4 text-slate-500 shrink-0" />
            <span>
              Firestore security rules enforce Zero-Trust RBAC: role grants are verified server-side via `/admins` and `/lecturers` collections.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
