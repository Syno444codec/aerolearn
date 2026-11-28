import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  MessageSquare,
  Megaphone,
  RotateCw,
  User,
} from 'lucide-react';
import {
  FLASHCARDS,
  GLOSSARY_TERMS,
  LEARNING_CATEGORIES,
  MALAYSIAN_IPTA_UNIVERSITIES,
} from '../data/curriculum';
import { ForumPost, PlannerTask, UserProfile } from '../types/aerolearn';
import { PWAInstallButton } from './PWAControls';

interface StudyToolsViewProps {
  mode: 'study-planner' | 'flashcards-glossary' | 'forum' | 'settings';
  profile: UserProfile;
  plannerTasks: PlannerTask[];
  forumPosts: ForumPost[];
  onAddTask: (task: Omit<PlannerTask, 'id' | 'userId' | 'createdAt'>) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddForumPost: (post: Omit<ForumPost, 'id' | 'authorId' | 'authorName' | 'authorRole' | 'createdAt'>) => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
}

export const StudyToolsView: React.FC<StudyToolsViewProps> = ({
  mode,
  profile,
  plannerTasks,
  forumPosts,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddForumPost,
  onUpdateProfile,
}) => {
  // Planner state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('Gas Turbine Engines');
  const [taskDate, setTaskDate] = useState('2026-12-02');
  const [taskMinutes, setTaskMinutes] = useState(45);

  // Flashcards & Glossary state
  const [subTab, setSubTab] = useState<'flashcards' | 'glossary'>('flashcards');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [glossarySearch, setGlossarySearch] = useState('');

  // Forum state
  const [postTitle, setPostTitle] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postCategory, setPostCategory] = useState('Gas Turbine Engines');
  const [isAnnouncement, setIsAnnouncement] = useState(false);

  // Settings state
  const [editName, setEditName] = useState(profile.fullName);
  const [editStudentId, setEditStudentId] = useState(profile.studentId);
  const [editUniversity, setEditUniversity] = useState(
    profile.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name
  );
  const [editCourse, setEditCourse] = useState(profile.course);
  const [editSemester, setEditSemester] = useState(profile.semester);
  const [savedNotice, setSavedNotice] = useState(false);

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    if (!q) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (g) =>
        g.term.toLowerCase().includes(q) ||
        (g.abbr && g.abbr.toLowerCase().includes(q)) ||
        g.definition.toLowerCase().includes(q)
    );
  }, [glossarySearch]);

  if (mode === 'study-planner') {
    const handleCreateTask = (e: React.FormEvent) => {
      e.preventDefault();
      if (!taskTitle.trim()) return;
      onAddTask({
        title: taskTitle.trim(),
        subject: taskSubject,
        dueDate: taskDate,
        targetMinutes: taskMinutes,
        completed: false,
      });
      setTaskTitle('');
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Weekly Revision Planner &amp; Study Targets
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Schedule engineering revision blocks and track upcoming module assessments.
          </p>
        </div>

        <form
          onSubmit={handleCreateTask}
          className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
        >
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Revision Target</label>
            <input
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Review Chapter 02 Compressor Stall"
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
            <input
              type="text"
              value={taskSubject}
              onChange={(e) => setTaskSubject(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Target Date &amp; Mins</label>
            <div className="flex gap-1.5">
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="flex-1 px-2 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="number"
                min={10}
                max={300}
                value={taskMinutes}
                onChange={(e) => setTaskMinutes(Number(e.target.value))}
                className="w-16 px-2 py-2 text-xs border border-slate-200 rounded-lg font-mono-num"
              />
            </div>
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-[#0B192C] text-white text-xs font-medium rounded-lg hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Target
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          {plannerTasks.length === 0 ? (
            <div className="text-xs text-slate-500 py-6 text-center">
              No revision tasks scheduled yet. Add your first target above.
            </div>
          ) : (
            plannerTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => onToggleTask(task.id)}
                    className={`w-5 h-5 rounded-full border flex items-center justify-center cursor-pointer shrink-0 ${
                      task.completed
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 text-transparent'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium truncate ${
                        task.completed ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>{task.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-num">
                        <Calendar className="w-3 h-3" /> {task.dueDate}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{task.targetMinutes} min</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onDeleteTask(task.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Delete target"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (mode === 'flashcards-glossary') {
    const activeCard = FLASHCARDS[cardIndex % FLASHCARDS.length];
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
              Digital Flashcards &amp; Engineering Glossary
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Rapid active recall for aviation terminology, engine acronyms, and thermodynamic definitions.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
            <button
              onClick={() => setSubTab('flashcards')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                subTab === 'flashcards' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Flashcards ({FLASHCARDS.length})
            </button>
            <button
              onClick={() => setSubTab('glossary')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                subTab === 'glossary' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Glossary ({GLOSSARY_TERMS.length})
            </button>
          </div>
        </div>

        {subTab === 'flashcards' ? (
          <div className="max-w-2xl mx-auto space-y-4">
            <button
              onClick={() => setFlipped((f) => !f)}
              className={`w-full min-h-[260px] rounded-2xl border p-8 text-center flex flex-col items-center justify-center gap-3 transition-colors cursor-pointer ${
                flipped
                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-sky-400'
              }`}
            >
              <div className={`text-xs font-medium ${flipped ? 'text-sky-300' : 'text-sky-700'}`}>
                {activeCard.category} · Card {cardIndex + 1} of {FLASHCARDS.length}
              </div>
              {!flipped ? (
                <>
                  <div className="text-2xl font-display font-semibold">{activeCard.term}</div>
                  <div className="text-xs text-slate-400 inline-flex items-center gap-1 mt-2">
                    <RotateCw className="w-3.5 h-3.5" /> Click card to reveal engineering definition
                  </div>
                </>
              ) : (
                <>
                  <p className="text-base leading-relaxed max-w-lg">{activeCard.definition}</p>
                  {activeCard.formulaOrHint && (
                    <div className="mt-2 px-3 py-1.5 rounded-lg bg-white/10 text-amber-300 font-mono-num text-xs">
                      {activeCard.formulaOrHint}
                    </div>
                  )}
                </>
              )}
            </button>

            <div className="flex items-center justify-between">
              <button
                onClick={() => {
                  setFlipped(false);
                  setCardIndex((i) => (i - 1 + FLASHCARDS.length) % FLASHCARDS.length);
                }}
                className="px-4 py-2 text-xs font-medium border border-slate-200 bg-white rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Previous Card
              </button>
              <button
                onClick={() => {
                  setFlipped(false);
                  setCardIndex((i) => (i + 1) % FLASHCARDS.length);
                }}
                className="px-4 py-2 text-xs font-medium bg-sky-600 text-white rounded-lg hover:bg-sky-700 cursor-pointer"
              >
                Next Card
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={glossarySearch}
                onChange={(e) => setGlossarySearch(e.target.value)}
                placeholder="Search terms or abbreviations (e.g. FADEC, EGT, NDT)..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredGlossary.map((item) => (
                <div
                  key={item.term}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {item.term} {item.abbr ? `(${item.abbr})` : ''}
                    </span>
                    <span className="text-[11px] text-sky-700">{item.category}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{item.definition}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (mode === 'forum') {
    const handlePost = (e: React.FormEvent) => {
      e.preventDefault();
      if (!postTitle.trim() || !postBody.trim()) return;
      onAddForumPost({
        title: postTitle.trim(),
        body: postBody.trim(),
        category: postCategory,
        isAnnouncement: profile.role !== 'student' && isAnnouncement,
      });
      setPostTitle('');
      setPostBody('');
      setIsAnnouncement(false);
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Academic Discussion Forum &amp; Lecturer Notices
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Collaborate with fellow AME trainees and review official lecturer lab announcements.
          </p>
        </div>

        <form
          onSubmit={handlePost}
          className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="Thread title or technical question..."
              className="md:col-span-2 px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
            <input
              type="text"
              value={postCategory}
              onChange={(e) => setPostCategory(e.target.value)}
              className="px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>
          <textarea
            rows={2}
            required
            value={postBody}
            onChange={(e) => setPostBody(e.target.value)}
            placeholder="Share formula tips, inspection questions, or study notes..."
            className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-lg"
          />
          <div className="flex items-center justify-between">
            {profile.role !== 'student' ? (
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnnouncement}
                  onChange={(e) => setIsAnnouncement(e.target.checked)}
                  className="accent-sky-600"
                />
                Pin as Lecturer Announcement
              </label>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-4 py-2 bg-[#0B192C] text-white text-xs font-medium rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Publish Post
            </button>
          </div>
        </form>

        <div className="space-y-3">
          {forumPosts.map((post) => (
            <div
              key={post.id}
              className={`rounded-2xl border p-5 space-y-2 ${
                post.isAnnouncement ? 'bg-amber-50/70 border-amber-300' : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sky-800 inline-flex items-center gap-1.5">
                  {post.isAnnouncement ? (
                    <Megaphone className="w-3.5 h-3.5 text-amber-700" />
                  ) : (
                    <MessageSquare className="w-3.5 h-3.5" />
                  )}
                  {post.isAnnouncement ? 'Lecturer Announcement' : 'Student Thread'} · {post.category}
                </span>
                <span className="text-slate-500">
                  {post.authorName} ({post.authorRole})
                </span>
              </div>
              <h3 className="text-base font-semibold text-slate-900">{post.title}</h3>
              <p className="text-sm text-slate-700 leading-relaxed">{post.body}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Settings & Profile Management
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      fullName: editName.trim() || profile.fullName,
      studentId: editStudentId.trim() || profile.studentId,
      university: editUniversity,
      course: editCourse.trim() || profile.course,
      semester: editSemester.trim() || profile.semester,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const selectedIptaObj =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === editUniversity) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Profile &amp; IPTA / Politeknik Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Manage your student ID, Malaysian IPTA or Politeknik campus, programme, and academic display preferences.
        </p>
      </div>

      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          <div className="w-12 h-12 rounded-full bg-[#0B192C] text-white flex items-center justify-center font-display font-semibold">
            {profile.photoUrl ? (
              <img
                src={profile.photoUrl}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover"
              />
            ) : (
              <User className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900">{profile.fullName}</div>
            <div className="text-xs text-slate-500">
              {profile.email} · Role: <span className="capitalize">{profile.role}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Matric / Student ID</label>
            <input
              type="text"
              value={editStudentId}
              onChange={(e) => setEditStudentId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg font-mono-num"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Malaysian IPTA / Politeknik
            </label>
            <select
              value={editUniversity}
              onChange={(e) => {
                const nextUni = e.target.value;
                setEditUniversity(nextUni);
                const found = MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === nextUni);
                if (found && found.courses.length > 0) {
                  setEditCourse(found.courses[0]);
                }
              }}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <optgroup label="Public Universities (IPTA)">
                {MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === 'IPTA').map(
                  (uni) => (
                    <option key={uni.code} value={uni.name}>
                      {uni.name} ({uni.campus})
                    </option>
                  )
                )}
              </optgroup>
              <optgroup label="Politeknik Malaysia">
                {MALAYSIAN_IPTA_UNIVERSITIES.filter((u) => u.institutionType === 'Politeknik').map(
                  (uni) => (
                    <option key={uni.code} value={uni.name}>
                      {uni.name} ({uni.campus})
                    </option>
                  )
                )}
              </optgroup>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Course / Programme</label>
            <select
              value={
                selectedIptaObj.courses.includes(editCourse)
                  ? editCourse
                  : selectedIptaObj.courses[0]
              }
              onChange={(e) => setEditCourse(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              {selectedIptaObj.courses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Semester</label>
            <input
              type="text"
              value={editSemester}
              onChange={(e) => setEditSemester(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="submit"
            className="px-5 py-2.5 bg-sky-600 text-white text-xs font-medium rounded-xl hover:bg-sky-700 cursor-pointer"
          >
            Save Profile Changes
          </button>
          {savedNotice && (
            <span className="text-xs text-emerald-700 font-medium">Profile saved.</span>
          )}
        </div>
      </form>

      {/* Mobile App Installation & Offline Mode */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900">
            Mobile App (iPhone &amp; Android)
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Install AEROLEARN to your Home Screen for full-screen launch, touch-ready 3D Repair Bay controls, and offline cached study notes.
          </p>
        </div>
        <div className="shrink-0">
          <PWAInstallButton variant="card" />
        </div>
      </div>
    </div>
  );
};
