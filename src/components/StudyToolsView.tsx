import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Music,
  Plus,
  Search,
  Sliders,
  Trash2,
  MessageSquare,
  Megaphone,
  RotateCw,
  User,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  FLASHCARDS,
  GLOSSARY_TERMS,
  MALAYSIAN_IPTA_UNIVERSITIES,
} from '../data/curriculum';
import { ForumPost, PlannerTask, RegistrationRequest, UserProfile } from '../types/aerolearn';
import { AudioPreferences } from '../types/audio';
import { CareerRankEvaluation } from '../types/careerRank';
import { CareerRankBadge } from './career/CareerRankBadge';
import { PWAInstallButton } from './PWAControls';
import { motion, useReducedMotion } from 'motion/react';
import { AERO_MOTION } from '../design-system/tokens';
import { aeroAudio } from '../lib/audio';
import {
  AeroButton,
  AeroIconButton,
  AeroInput,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroReveal,
  AeroSectionHeader,
  AeroSelect,
  AeroStatusBadge,
  AeroTabs,
  AeroTextarea,
  AeroThemeMode,
} from './ui';

interface StudyToolsViewProps {
  mode: 'study-planner' | 'flashcards-glossary' | 'forum' | 'settings';
  profile: UserProfile;
  plannerTasks: PlannerTask[];
  forumPosts: ForumPost[];
  onAddTask: (task: Omit<PlannerTask, 'id' | 'userId' | 'createdAt'>) => void;
  onToggleTask: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onAddForumPost: (
    post: Omit<ForumPost, 'id' | 'authorId' | 'authorName' | 'authorRole' | 'createdAt'>
  ) => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => void;
  onRequestProfileChange?: (req: {
    requestedUniversity: string;
    requestedCourse: string;
    requestedSemester: string;
    requestedStudentId: string;
    reason: string;
  }) => Promise<void>;
  onRequestRoleAccess?: (req: {
    requestedRole: 'institution_admin';
    reason: string;
  }) => Promise<void>;
  pendingChangeRequests?: RegistrationRequest[];
  careerRank?: CareerRankEvaluation | null;
  themeMode?: AeroThemeMode;
  onChangeThemeMode?: (mode: AeroThemeMode) => void;
  onOpenAudioSettings?: () => void;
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
  onRequestProfileChange,
  onRequestRoleAccess,
  pendingChangeRequests = [],
  careerRank,
  themeMode,
  onChangeThemeMode,
  onOpenAudioSettings,
}) => {
  const prefersReducedMotion = useReducedMotion();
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
  const [leaderboardOptIn, setLeaderboardOptIn] = useState(Boolean(profile.leaderboardOptIn));
  const [onlineStatusOptIn, setOnlineStatusOptIn] = useState(Boolean(profile.onlineStatusOptIn));
  const [savedNotice, setSavedNotice] = useState(false);
  const [audioPrefs, setAudioPrefs] = useState<AudioPreferences>(() => aeroAudio.getPreferences());

  useEffect(() => {
    setAudioPrefs(aeroAudio.getPreferences());
    return aeroAudio.subscribe((updated) => setAudioPrefs(updated));
  }, []);

  // Campus / Programme Change Request state
  const [showChangeRequest, setShowChangeRequest] = useState(false);
  const [reqUniversity, setReqUniversity] = useState(
    profile.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name
  );
  const [reqCourse, setReqCourse] = useState(profile.course);
  const [reqSemester, setReqSemester] = useState(profile.semester);
  const [reqStudentId, setReqStudentId] = useState(profile.studentId);
  const [reqReason, setReqReason] = useState('');
  const [reqSentNotice, setReqSentNotice] = useState<string | null>(null);
  const [reqRoleTarget, setReqRoleTarget] = useState<'institution_admin'>('institution_admin');
  const [reqRoleReason, setReqRoleReason] = useState('');

  useEffect(() => {
    setEditName(profile.fullName);
    setEditStudentId(profile.studentId);
    setEditUniversity(profile.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name);
    setEditCourse(profile.course);
    setEditSemester(profile.semester);
    setLeaderboardOptIn(Boolean(profile.leaderboardOptIn));
    setOnlineStatusOptIn(Boolean(profile.onlineStatusOptIn));
    setReqUniversity(profile.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name);
    setReqCourse(profile.course);
    setReqSemester(profile.semester);
    setReqStudentId(profile.studentId);
  }, [
    profile.uid,
    profile.fullName,
    profile.studentId,
    profile.university,
    profile.course,
    profile.semester,
    profile.leaderboardOptIn,
    profile.onlineStatusOptIn,
  ]);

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
        <AeroPageHeader
          theme="notes"
          eyebrow="Study Schedule"
          title="Weekly Revision Planner & Study Targets"
          description="Schedule engineering revision blocks and track upcoming module assessments."
        />

        <AeroPanel as="section">
          <form
            onSubmit={handleCreateTask}
            className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
          >
            <AeroInput
              label="Revision Target"
              type="text"
              required
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="e.g. Review Chapter 02 Compressor Stall"
              className="md:col-span-2"
            />
            <AeroInput
              label="Subject"
              type="text"
              value={taskSubject}
              onChange={(e) => setTaskSubject(e.target.value)}
            />
            <div>
              <label className="block text-xs font-semibold text-[var(--aero-text-secondary)] mb-1.5">
                Target Date &amp; Mins
              </label>
              <div className="flex gap-1.5">
                <input
                  type="date"
                  value={taskDate}
                  onChange={(e) => setTaskDate(e.target.value)}
                  className="flex-1 min-h-10 px-2.5 py-2 text-xs bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-[var(--aero-radius-md)] text-[var(--aero-text-primary)]"
                />
                <input
                  type="number"
                  min={10}
                  max={300}
                  value={taskMinutes}
                  onChange={(e) => setTaskMinutes(Number(e.target.value))}
                  className="w-16 min-h-10 px-2 py-2 text-xs bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-[var(--aero-radius-md)] text-[var(--aero-text-primary)] font-mono tabular-nums"
                />
              </div>
            </div>
            <AeroButton type="submit" variant="navy" leftIcon={<Plus className="w-4 h-4" />}>
              Add Target
            </AeroButton>
          </form>
        </AeroPanel>

        <AeroPanel className="space-y-3">
          {plannerTasks.length === 0 ? (
            <div className="text-xs text-[var(--aero-text-muted)] py-6 text-center">
              No revision tasks scheduled yet. Add your first target above.
            </div>
          ) : (
            plannerTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className={`w-5 h-5 rounded-full border flex items-center justify-center cursor-pointer shrink-0 ${
                      task.completed
                        ? 'bg-[var(--aero-success-solid)] border-[var(--aero-success-solid)] text-[var(--aero-success-contrast)]'
                        : 'border-[var(--aero-border-strong)] bg-[var(--aero-surface)] text-transparent'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium truncate ${
                        task.completed
                          ? 'line-through text-[var(--aero-text-muted)]'
                          : 'text-[var(--aero-text-primary)]'
                      }`}
                    >
                      {task.title}
                    </div>
                    <AeroMetadataLine
                      items={[
                        task.subject,
                        <span
                          key="date"
                          className="inline-flex items-center gap-1 font-mono tabular-nums"
                        >
                          <Calendar className="w-3 h-3" /> {task.dueDate}
                        </span>,
                        <span key="min" className="font-mono tabular-nums">
                          {task.targetMinutes} min
                        </span>,
                      ]}
                    />
                  </div>
                </div>

                <AeroIconButton
                  label="Delete target"
                  variant="ghost"
                  size="sm"
                  onClick={() => onDeleteTask(task.id)}
                  className="hover:!text-[var(--aero-error)]"
                >
                  <Trash2 className="w-4 h-4" />
                </AeroIconButton>
              </div>
            ))
          )}
        </AeroPanel>
      </div>
    );
  }

  if (mode === 'flashcards-glossary') {
    const activeCard = FLASHCARDS[cardIndex % FLASHCARDS.length];
    return (
      <div className="space-y-6">
        <AeroPageHeader
          theme="notes"
          eyebrow="Terminology Deck"
          title="Digital Flashcards & Engineering Glossary"
          description="Rapid active recall for aviation terminology, engine acronyms, and thermodynamic definitions."
          actions={
            <AeroTabs
              ariaLabel="Reference mode"
              value={subTab}
              onChange={setSubTab}
              items={[
                { id: 'flashcards', label: 'Flashcards', count: FLASHCARDS.length },
                { id: 'glossary', label: 'Glossary', count: GLOSSARY_TERMS.length },
              ]}
            />
          }
        />

        {subTab === 'flashcards' ? (
          <div className="max-w-2xl mx-auto space-y-4">
            <button
              type="button"
              onClick={() => {
                aeroAudio.playUiSound('card');
                setFlipped((f) => !f);
              }}
              className={`w-full min-h-[260px] rounded-[var(--aero-radius-xl)] border p-8 text-center flex flex-col items-center justify-center gap-3 aero-transition cursor-pointer ${
                flipped
                  ? 'bg-[#12261E] dark:bg-[#132921] aero-blueprint-grid text-white border-emerald-400/60'
                  : 'bg-[var(--aero-surface)] text-[var(--aero-text-primary)] border-[var(--aero-border)] hover:border-emerald-500/60'
              }`}
            >
              <div
                className={`text-xs font-medium ${
                  flipped ? 'text-sky-300' : 'text-[var(--aero-accent-text)]'
                }`}
              >
                {activeCard.category} · Card {cardIndex + 1} of {FLASHCARDS.length}
              </div>
              {!flipped ? (
                <>
                  <div className="text-2xl font-display font-semibold">{activeCard.term}</div>
                  <div className="text-xs text-[var(--aero-text-muted)] inline-flex items-center gap-1 mt-2">
                    <RotateCw className="w-3.5 h-3.5" /> Click card to reveal engineering definition
                  </div>
                </>
              ) : (
                <>
                  <p className="text-base leading-relaxed max-w-lg">{activeCard.definition}</p>
                  {activeCard.formulaOrHint && (
                    <div className="mt-2 px-3 py-1.5 rounded-[var(--aero-radius-md)] bg-[#172E4D] text-amber-300 font-mono tabular-nums text-xs">
                      {activeCard.formulaOrHint}
                    </div>
                  )}
                </>
              )}
            </button>

            <div className="flex items-center justify-between">
              <AeroButton
                variant="secondary"
                onClick={() => {
                  setFlipped(false);
                  setCardIndex((i) => (i - 1 + FLASHCARDS.length) % FLASHCARDS.length);
                }}
              >
                Previous Card
              </AeroButton>
              <AeroButton
                variant="accent"
                onClick={() => {
                  setFlipped(false);
                  setCardIndex((i) => (i + 1) % FLASHCARDS.length);
                }}
              >
                Next Card
              </AeroButton>
            </div>
          </div>
        ) : (
          <AeroPanel className="space-y-4">
            <AeroInput
              type="text"
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
              placeholder="Search terms or abbreviations (e.g. FADEC, EGT, NDT)..."
              leftIcon={<Search className="w-4 h-4" />}
              className="max-w-md"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredGlossary.map((item) => (
                <AeroPanel
                  key={item.term}
                  variant="subtle"
                  padding="compact"
                  className="space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--aero-text-primary)]">
                      {item.term} {item.abbr ? `(${item.abbr})` : ''}
                    </span>
                    <span className="text-[11px] text-[var(--aero-accent-text)] font-medium">
                      {item.category}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                    {item.definition}
                  </p>
                </AeroPanel>
              ))}
            </div>
          </AeroPanel>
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
        <AeroPageHeader
          theme="community"
          eyebrow="Academic Community"
          title="Academic Discussion Forum & Lecturer Notices"
          description="Collaborate with fellow AME trainees and review official lecturer lab announcements."
        />

        <AeroPanel as="section">
          <form onSubmit={handlePost} className="space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <AeroInput
                label="Thread Title"
                type="text"
                required
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="Thread title or technical question..."
                className="md:col-span-2"
              />
              <AeroInput
                label="Topic / Subject"
                type="text"
                value={postCategory}
                onChange={(e) => setPostCategory(e.target.value)}
              />
            </div>
            <AeroTextarea
              label="Message"
              rows={2}
              required
              value={postBody}
              onChange={(e) => setPostBody(e.target.value)}
              placeholder="Share formula tips, inspection questions, or study notes..."
            />
            <div className="flex items-center justify-between">
              {profile.role !== 'student' ? (
                <label className="inline-flex items-center gap-2 text-xs text-[var(--aero-text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnnouncement}
                    onChange={(e) => setIsAnnouncement(e.target.checked)}
                    className="accent-[var(--aero-secondary)] w-4 h-4"
                  />
                  Pin as Lecturer Announcement
                </label>
              ) : (
                <span />
              )}
              <AeroButton type="submit" variant="navy">
                Publish Post
              </AeroButton>
            </div>
          </form>
        </AeroPanel>

        <div className="space-y-3">
          {forumPosts.map((post) => (
            <motion.div
              key={post.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: AERO_MOTION.easings.settle }}
            >
              <AeroPanel
                className={`space-y-2.5 ${
                  post.isAnnouncement
                    ? 'bg-[var(--aero-warning-soft)] border-[var(--aero-warning-border)]'
                    : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <AeroStatusBadge
                      tone={post.isAnnouncement ? 'warning' : 'info'}
                      label={post.isAnnouncement ? 'Lecturer Announcement' : 'Student Thread'}
                      icon={
                        post.isAnnouncement ? (
                          <Megaphone className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                        )
                      }
                    />
                    <span className="text-[var(--aero-text-muted)] font-medium">{post.category}</span>
                  </div>
                  <AeroMetadataLine
                    items={[post.authorName, post.authorRole.replace('_', ' ')]}
                  />
                </div>
                <h3 className="font-display text-base font-semibold text-[var(--aero-text-primary)]">
                  {post.title}
                </h3>
                <p className="text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                  {post.body}
                </p>
              </AeroPanel>
            </motion.div>
          ))}
        </div>
      </div>
    );
  }

  // Settings & Profile Management
  const isAuthenticatedRecord = !profile.isDemo;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (isAuthenticatedRecord) {
      onUpdateProfile({
        fullName: editName.trim() || profile.fullName,
        leaderboardOptIn,
        onlineStatusOptIn,
      });
    } else {
      onUpdateProfile({
        fullName: editName.trim() || profile.fullName,
        studentId: editStudentId.trim() || profile.studentId,
        university: editUniversity,
        course: editCourse.trim() || profile.course,
        semester: editSemester.trim() || profile.semester,
        leaderboardOptIn,
        onlineStatusOptIn,
      });
    }
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleSubmitChangeRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRequestProfileChange) return;
    await onRequestProfileChange({
      requestedUniversity: reqUniversity,
      requestedCourse: reqCourse.trim() || profile.course,
      requestedSemester: reqSemester.trim() || profile.semester,
      requestedStudentId: reqStudentId.trim() || profile.studentId,
      reason: reqReason.trim() || 'Campus / programme record update request',
    });
    setReqReason('');
    setShowChangeRequest(false);
    setReqSentNotice('Academic record change request submitted for administrator review.');
    window.setTimeout(() => setReqSentNotice(null), 5000);
  };

  const handleSubmitRoleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onRequestRoleAccess) return;
    await onRequestRoleAccess({
      requestedRole: reqRoleTarget,
      reason: reqRoleReason.trim() || `Requesting ${reqRoleTarget.replace('_', ' ')} verification`,
    });
    setReqRoleReason('');
    setReqSentNotice('Elevated role verification request submitted to Institution Admin.');
    window.setTimeout(() => setReqSentNotice(null), 5000);
  };

  const selectedIptaObj =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === editUniversity) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  const requestedIptaObj =
    MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === reqUniversity) ||
    MALAYSIAN_IPTA_UNIVERSITIES[0];

  return (
    <div className="max-w-2xl space-y-6">
      <AeroPageHeader
        theme="settings"
        eyebrow="Account & Cockpit Preferences"
        title="Profile, Privacy & IPTA / Politeknik Settings"
        description="Manage your display name, cockpit theme, privacy preferences, and verified Malaysian IPTA or Politeknik academic records."
      />

      <AeroPanel as="section">
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-[var(--aero-border)]">
            <div className="w-12 h-12 rounded-full bg-[#0B192C] text-white flex items-center justify-center font-display font-semibold shrink-0 border border-[#1E3352]">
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
              <div className="font-display text-sm font-semibold text-[var(--aero-text-primary)]">
                {profile.fullName}
              </div>
              <AeroMetadataLine
                items={[
                  profile.email,
                  <span key="role" className="capitalize">
                    Role: {profile.role.replace('_', ' ')}
                  </span>,
                ]}
              />
            </div>
          </div>

          {careerRank && (
            <AeroPanel variant="subtle" padding="compact" className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-1.5 rounded-[var(--aero-radius-md)] bg-[#0B192C] shrink-0">
                    <CareerRankBadge
                      rank={careerRank.currentRank}
                      size="sm"
                      provisional={careerRank.status !== 'verified'}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--aero-text-muted)]">
                      <span className="font-medium text-[var(--aero-accent-text)]">
                        {careerRank.pathwayLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{careerRank.currentRank.code}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-medium ${
                          careerRank.status === 'verified'
                            ? 'text-[var(--aero-success-text)]'
                            : 'text-[var(--aero-warning-text)]'
                        }`}
                      >
                        {careerRank.statusLabel}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-[var(--aero-text-primary)] truncate">
                      {careerRank.currentRank.title}
                    </div>
                    <div className="text-[11px] text-[var(--aero-text-muted)] line-clamp-1">
                      {careerRank.progressSummary}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-[var(--aero-text-muted)] font-mono tabular-nums shrink-0">
                  Level {careerRank.currentRank.level}/10
                </div>
              </div>
              <p className="text-[11px] text-[var(--aero-text-muted)] border-t border-[var(--aero-border)] pt-2">
                Note: XP and Career Rank are self-study progress indicators computed locally;
                authoritative institutional assessment requires verified faculty records.
              </p>
            </AeroPanel>
          )}

          {isAuthenticatedRecord && (
            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] text-xs text-[var(--aero-info-text)] leading-relaxed">
              Academic campus, programme, semester, and matric ID are locked after onboarding to
              preserve institution isolation. Submit a Change Request below if you transferred
              campuses or changed semester.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AeroInput
              label="Full Name"
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
            <AeroInput
              label={`Matric / Student ID ${isAuthenticatedRecord ? '(Locked)' : ''}`}
              type="text"
              disabled={isAuthenticatedRecord}
              value={editStudentId}
              onChange={(e) => setEditStudentId(e.target.value)}
              className="font-mono"
            />
            <AeroSelect
              label={`Malaysian IPTA / Politeknik ${isAuthenticatedRecord ? '(Locked)' : ''}`}
              disabled={isAuthenticatedRecord}
              value={editUniversity}
              onChange={(e) => {
                const nextUni = e.target.value;
                setEditUniversity(nextUni);
                const found = MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === nextUni);
                if (found && found.courses.length > 0) {
                  setEditCourse(found.courses[0]);
                }
              }}
              className="sm:col-span-2"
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
            </AeroSelect>
            <AeroSelect
              label={`Course / Programme ${isAuthenticatedRecord ? '(Locked)' : ''}`}
              disabled={isAuthenticatedRecord}
              value={
                selectedIptaObj.courses.includes(editCourse)
                  ? editCourse
                  : selectedIptaObj.courses[0]
              }
              onChange={(e) => setEditCourse(e.target.value)}
            >
              {selectedIptaObj.courses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </AeroSelect>
            <AeroInput
              label={`Semester ${isAuthenticatedRecord ? '(Locked)' : ''}`}
              type="text"
              disabled={isAuthenticatedRecord}
              value={editSemester}
              onChange={(e) => setEditSemester(e.target.value)}
            />
          </div>

          {themeMode && onChangeThemeMode && (
            <div className="pt-4 border-t border-[var(--aero-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                  Cockpit Appearance Mode
                </div>
                <div className="text-[11px] text-[var(--aero-text-muted)]">
                  Switch between clean Academy Light, Dark Cockpit, or follow system preference.
                </div>
              </div>
              <AeroTabs
                ariaLabel="Cockpit theme mode"
                value={themeMode}
                onChange={onChangeThemeMode}
                items={[
                  { id: 'light', label: 'Light' },
                  { id: 'dark', label: 'Dark Cockpit' },
                  { id: 'system', label: 'System' },
                ]}
              />
            </div>
          )}

          {/* Privacy Controls */}
          <div className="pt-4 border-t border-[var(--aero-border)] space-y-2.5">
            <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
              Privacy &amp; Visibility Controls
            </div>
            <label className="flex items-start gap-2.5 text-xs text-[var(--aero-text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={leaderboardOptIn}
                onChange={(e) => setLeaderboardOptIn(e.target.checked)}
                className="mt-0.5 accent-[var(--aero-secondary)] w-4 h-4"
              />
              <span>
                <strong className="text-[var(--aero-text-primary)]">
                  Global Leaderboard Opt-In:
                </strong>{' '}
                Allow peers at other Malaysian campuses to view my leaderboard ranking and study
                stats (Default: Off — same-campus only).
              </span>
            </label>
            <label className="flex items-start gap-2.5 text-xs text-[var(--aero-text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={onlineStatusOptIn}
                onChange={(e) => setOnlineStatusOptIn(e.target.checked)}
                className="mt-0.5 accent-[var(--aero-secondary)] w-4 h-4"
              />
              <span>
                <strong className="text-[var(--aero-text-primary)]">
                  Study Presence Visibility:
                </strong>{' '}
                Share active study streak indicator with connected coursemates (Default: Off).
              </span>
            </label>
          </div>

          <div className="flex items-center justify-between pt-2">
            <AeroButton type="submit" variant="accent">
              Save Settings
            </AeroButton>
            <AeroReveal show={savedNotice} yOffset={4}>
              <AeroStatusBadge tone="nominal" label="Settings saved" />
            </AeroReveal>
          </div>
        </form>
      </AeroPanel>

      {isAuthenticatedRecord && (onRequestProfileChange || onRequestRoleAccess) && (
        <AeroPanel className="space-y-4">
          <AeroSectionHeader
            title="Academic Record & Role Requests"
            description="Campus transfers, semester promotions, and faculty access require administrator approval."
            actions={
              onRequestProfileChange ? (
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowChangeRequest((v) => !v)}
                >
                  {showChangeRequest ? 'Hide Change Form' : 'Request Campus / Semester Change'}
                </AeroButton>
              ) : undefined
            }
          />

          <AeroReveal show={Boolean(reqSentNotice)} yOffset={4}>
            <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-success-soft)] border border-[var(--aero-success-border)] text-xs text-[var(--aero-success-text)]">
              {reqSentNotice}
            </div>
          </AeroReveal>

          <AeroReveal show={Boolean(showChangeRequest && onRequestProfileChange)} yOffset={6}>
            <AeroPanel variant="subtle" padding="compact">
              <form onSubmit={handleSubmitChangeRequest} className="space-y-3">
                <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                  New Campus / Programme Change Request
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <AeroSelect
                    label="Requested Institution"
                    value={reqUniversity}
                    onChange={(e) => {
                      const nextUni = e.target.value;
                      setReqUniversity(nextUni);
                      const found = MALAYSIAN_IPTA_UNIVERSITIES.find((u) => u.name === nextUni);
                      if (found && found.courses.length > 0) setReqCourse(found.courses[0]);
                    }}
                    className="sm:col-span-2"
                  >
                    {MALAYSIAN_IPTA_UNIVERSITIES.map((u) => (
                      <option key={u.code} value={u.name}>
                        {u.name}
                      </option>
                    ))}
                  </AeroSelect>
                  <AeroSelect
                    label="Requested Programme"
                    value={
                      requestedIptaObj.courses.includes(reqCourse)
                        ? reqCourse
                        : requestedIptaObj.courses[0]
                    }
                    onChange={(e) => setReqCourse(e.target.value)}
                  >
                    {requestedIptaObj.courses.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </AeroSelect>
                  <AeroInput
                    label="Requested Semester"
                    type="text"
                    required
                    value={reqSemester}
                    onChange={(e) => setReqSemester(e.target.value)}
                  />
                  <AeroInput
                    label="Matric / Student ID"
                    type="text"
                    required
                    value={reqStudentId}
                    onChange={(e) => setReqStudentId(e.target.value)}
                    className="font-mono"
                  />
                  <AeroInput
                    label="Reason / Supporting Note"
                    type="text"
                    required
                    maxLength={300}
                    value={reqReason}
                    onChange={(e) => setReqReason(e.target.value)}
                    placeholder="e.g. Semester promotion or campus transfer"
                  />
                </div>
                <AeroButton type="submit" variant="navy" size="sm">
                  Submit Change Request
                </AeroButton>
              </form>
            </AeroPanel>
          </AeroReveal>

          {profile.role === 'student' && onRequestRoleAccess && (
            <form
              onSubmit={handleSubmitRoleRequest}
              className="pt-3 border-t border-[var(--aero-border)] flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end"
            >
              <AeroSelect
                label="Request Admin Access"
                value={reqRoleTarget}
                onChange={(e) => setReqRoleTarget(e.target.value as 'institution_admin')}
                className="sm:w-48"
              >
                <option value="institution_admin">Institution Admin</option>
              </AeroSelect>
              <AeroInput
                label="Department / Verification Note"
                type="text"
                maxLength={300}
                value={reqRoleReason}
                onChange={(e) => setReqRoleReason(e.target.value)}
                placeholder="Staff ID or teaching department..."
                className="flex-1"
              />
              <AeroButton type="submit" variant="secondary">
                Request Approval
              </AeroButton>
            </form>
          )}

          {pendingChangeRequests.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-[var(--aero-border)]">
              <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                Submitted Requests
              </div>
              {pendingChangeRequests.map((r) => (
                <AeroPanel
                  key={r.id}
                  variant="subtle"
                  padding="compact"
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-[var(--aero-text-primary)]">
                      {r.requestType === 'campus_change'
                        ? `Campus / Semester Change (${r.requestedUniversity || r.institutionId})`
                        : `Role Access Request (${r.role.replace('_', ' ')})`}
                    </div>
                    {r.reason && (
                      <div className="text-[11px] text-[var(--aero-text-muted)]">{r.reason}</div>
                    )}
                  </div>
                  <AeroStatusBadge
                    tone={
                      r.status === 'approved'
                        ? 'nominal'
                        : r.status === 'rejected'
                          ? 'error'
                          : 'warning'
                    }
                    label={r.status.toUpperCase()}
                  />
                </AeroPanel>
              ))}
            </div>
          )}
        </AeroPanel>
      )}

      {/* Audio & Immersive Sound System */}
      <AeroPanel className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="aero-section-title text-[var(--aero-text-primary)]">
                Audio &amp; Immersive Sound System
              </h2>
              <AeroStatusBadge
                tone={audioPrefs.muted ? 'warning' : 'nominal'}
                label={
                  audioPrefs.muted
                    ? 'Muted'
                    : `Active · ${Math.round(audioPrefs.masterVolume * 100)}%`
                }
              />
            </div>
            <p className="text-xs text-[var(--aero-text-muted)] leading-relaxed">
              Manage adaptive section music, Hangar atmosphere, Repair Bay workshop SFX, and master volume levels.
            </p>
          </div>
          {onOpenAudioSettings && (
            <div className="shrink-0">
              <AeroButton
                variant="primary"
                size="sm"
                leftIcon={<Sliders className="w-3.5 h-3.5" />}
                onClick={() => {
                  aeroAudio.playUiSound('modalOpen');
                  onOpenAudioSettings();
                }}
              >
                Open Full Audio Mixer
              </AeroButton>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => {
              const next = aeroAudio.toggleMute();
              if (!next.muted) aeroAudio.playUiSound('click');
            }}
            className={`p-3 rounded-[var(--aero-radius-lg)] border text-left aero-transition aero-focus-ring cursor-pointer ${
              !audioPrefs.muted
                ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)]'
                : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-muted)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              {audioPrefs.muted ? (
                <VolumeX className="w-4 h-4 text-[var(--aero-error-text)]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[var(--aero-accent-text)]" />
              )}
              <span className="text-[10px] font-semibold uppercase tracking-wide">
                {audioPrefs.muted ? 'Muted' : 'On'}
              </span>
            </div>
            <div className="text-xs font-semibold">Master Audio</div>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextEnabled = !audioPrefs.musicEnabled;
              aeroAudio.updatePreferences({ musicEnabled: nextEnabled });
              aeroAudio.playUiSound('click');
            }}
            className={`p-3 rounded-[var(--aero-radius-lg)] border text-left aero-transition aero-focus-ring cursor-pointer ${
              audioPrefs.musicEnabled && !audioPrefs.muted
                ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)]'
                : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-muted)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <Music className="w-4 h-4 text-[var(--aero-accent-text)]" />
              <span className="text-[10px] font-semibold uppercase tracking-wide">
                {audioPrefs.musicEnabled ? 'On' : 'Off'}
              </span>
            </div>
            <div className="text-xs font-semibold">Adaptive Music</div>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextEnabled = !audioPrefs.ambientEnabled;
              aeroAudio.updatePreferences({ ambientEnabled: nextEnabled });
              aeroAudio.playUiSound('click');
            }}
            className={`p-3 rounded-[var(--aero-radius-lg)] border text-left aero-transition aero-focus-ring cursor-pointer ${
              audioPrefs.ambientEnabled && !audioPrefs.muted
                ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)]'
                : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-muted)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <Wind className="w-4 h-4 text-[var(--aero-accent-text)]" />
              <span className="text-[10px] font-semibold uppercase tracking-wide">
                {audioPrefs.ambientEnabled ? 'On' : 'Off'}
              </span>
            </div>
            <div className="text-xs font-semibold">Hangar Ambience</div>
          </button>

          <button
            type="button"
            onClick={() => {
              const nextEnabled = !audioPrefs.sfxEnabled;
              aeroAudio.updatePreferences({ sfxEnabled: nextEnabled });
              if (nextEnabled) aeroAudio.playUiSound('click');
            }}
            className={`p-3 rounded-[var(--aero-radius-lg)] border text-left aero-transition aero-focus-ring cursor-pointer ${
              audioPrefs.sfxEnabled && !audioPrefs.muted
                ? 'bg-[var(--aero-accent-soft)] border-[var(--aero-secondary)] text-[var(--aero-text-primary)]'
                : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)] text-[var(--aero-text-muted)]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-1">
              <Sliders className="w-4 h-4 text-[var(--aero-accent-text)]" />
              <span className="text-[10px] font-semibold uppercase tracking-wide">
                {audioPrefs.sfxEnabled ? 'On' : 'Off'}
              </span>
            </div>
            <div className="text-xs font-semibold">UI &amp; Lab SFX</div>
          </button>
        </div>
      </AeroPanel>

      {/* Mobile App Installation & Offline Mode */}
      <AeroPanel className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="aero-section-title text-[var(--aero-text-primary)]">
            Mobile App (iPhone &amp; Android)
          </h2>
          <p className="text-xs text-[var(--aero-text-muted)] leading-relaxed">
            Install AEROLEARN to your Home Screen for full-screen launch, touch-ready 3D Repair Bay
            controls, and offline cached study notes.
          </p>
        </div>
        <div className="shrink-0">
          <PWAInstallButton variant="card" />
        </div>
      </AeroPanel>
    </div>
  );
};

