import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  Building2,
  Users,
  GraduationCap,
  BookOpen,
  Layers,
  ClipboardCheck,
  TrendingUp,
  Megaphone,
  FileText,
  Activity,
  Settings,
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  Lock,
  Library,
  Sparkles,
  Flame,
  Clock,
} from 'lucide-react';
import {
  AcademicClass,
  AnnouncementItem,
  AuditLogEntry,
  Institution,
  InstitutionMembership,
  RegistrationRequest,
  SubjectItem,
  UserProfile,
  UserRole,
} from '../../types/aerolearn';
import { MALAYSIAN_IPTA_UNIVERSITIES } from '../../data/curriculum';
import {
  GLOBAL_KNOWLEDGE_LIBRARY_COUNTS,
  verifyGlobalKnowledgeLibraryIntegrity,
} from '../../data/globalKnowledgeLibrary';
import {
  PBS_PILOT_DRAFT_BUNDLE,
  PBS_PROPOSED_VERIFICATION_LABEL,
} from '../../data/pbsPilotDraft';
import { normalizeInstitutionId, resolveProfileInstitutionId } from '../../lib/institutions';
import {
  AeroButton,
  AeroEmptyState,
  AeroInput,
  AeroMetadataLine,
  AeroModal,
  AeroPageHeader,
  AeroPanel,
  AeroSelect,
  AeroStatusBadge,
  AeroTextarea,
} from '../ui';

interface AdminPortalViewProps {
  currentUser: UserProfile;
  institutions: Institution[];
  classes: AcademicClass[];
  subjects: SubjectItem[];
  registrationRequests: RegistrationRequest[];
  announcements: AnnouncementItem[];
  auditLogs: AuditLogEntry[];
  students: UserProfile[];
  lecturers: UserProfile[];
  institutionScopedId?: string;
  memberships?: InstitutionMembership[];
  activeMembershipId?: string;
  onSelectMembership?: (id: string) => void;
  onExportBackupSnapshot?: () => void;
  backupNotice?: string | null;
  onApproveRequest: (requestId: string, approved: boolean, reason?: string) => void;
  onCreateInstitution: (inst: Omit<Institution, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateInstitutionStatus: (id: string, status: 'active' | 'suspended') => void;
  onCreateClass: (cls: Omit<AcademicClass, 'id' | 'createdAt'>) => void;
  onCreateSubject: (sub: Omit<SubjectItem, 'id' | 'createdAt'>) => void;
  onSendAnnouncement: (ann: Omit<AnnouncementItem, 'id' | 'createdAt'>) => void;
  onUpdateUserRoleStatus: (uid: string, newRole: UserRole, statusAction: 'activate' | 'suspend') => void;
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  currentUser,
  institutions,
  classes,
  subjects,
  registrationRequests,
  announcements,
  auditLogs,
  students,
  lecturers,
  institutionScopedId,
  memberships = [],
  activeMembershipId,
  onSelectMembership,
  onExportBackupSnapshot,
  backupNotice,
  onApproveRequest,
  onCreateInstitution,
  onUpdateInstitutionStatus,
  onCreateClass,
  onCreateSubject,
  onSendAnnouncement,
  onUpdateUserRoleStatus,
}) => {
  const isSuperAdmin =
    currentUser.role === 'super_admin' || currentUser.email === 'aliffgamerr@gmail.com';
  const resolvedInstitutionId =
    (institutionScopedId && normalizeInstitutionId(institutionScopedId)) ||
    (resolveProfileInstitutionId(currentUser) !== 'unclassified'
      ? resolveProfileInstitutionId(currentUser)
      : 'unclassified');

  const [activeTab, setActiveTab] = useState<
    | 'dashboard'
    | 'institutions'
    | 'students'
    | 'lecturers'
    | 'classes'
    | 'subjects'
    | 'approvals'
    | 'monitoring'
    | 'announcements'
    | 'audit'
    | 'settings'
  >('dashboard');

  const [searchQuery, setSearchQuery] = useState('');
  const [approvalFilter, setApprovalFilter] = useState<
    'pending' | 'approved' | 'rejected' | 'all'
  >('pending');
  const [healthStatus, setHealthStatus] = useState<{
    rateLimitMode: string;
    status: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) {
          setHealthStatus({
            rateLimitMode: String(data.rateLimitMode || 'in-memory-fallback'),
            status: String(data.status || 'ok'),
          });
        }
      })
      .catch(() => {
        // Ignore network errors cleanly
      });
    return () => {
      active = false;
    };
  }, []);

  // New Institution Modal / Form State
  const [showInstModal, setShowInstModal] = useState(false);
  const [instName, setInstName] = useState('');
  const [instCode, setInstCode] = useState('');
  const [instType, setInstType] = useState<'IPTA' | 'Politeknik'>('IPTA');
  const [instLocation, setInstLocation] = useState('');

  // New Class Form State
  const [showClassModal, setShowClassModal] = useState(false);
  const [className, setClassName] = useState('');
  const [classProgramme, setClassProgramme] = useState('B.Eng Aerospace Engineering');
  const [classSemester, setClassSemester] = useState('Semester 4');
  const [classCapacity, setClassCapacity] = useState(40);
  const [classInstTarget, setClassInstTarget] = useState<string>(
    resolvedInstitutionId !== 'unclassified' ? resolvedInstitutionId : 'pbs'
  );

  // New Subject Form State
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subProgramme, setSubProgramme] = useState(
    'Diploma in Aircraft Maintenance Engineering (DAM)'
  );
  const [subSemester, setSubSemester] = useState('Semester 4');
  const [subLecturerUid, setSubLecturerUid] = useState(currentUser.uid);
  const [subInstTarget, setSubInstTarget] = useState<string>(
    resolvedInstitutionId !== 'unclassified' ? resolvedInstitutionId : 'pbs'
  );
  const [showPbsDraftExplorer, setShowPbsDraftExplorer] = useState(false);

  // Announcement Form State
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annScope, setAnnScope] = useState<AnnouncementItem['targetScope']>('institution');

  const gklIntegrity = useMemo(() => verifyGlobalKnowledgeLibraryIntegrity(), []);

  const scopedStudents = useMemo(() => {
    const base = isSuperAdmin
      ? students
      : students.filter((s) => resolveProfileInstitutionId(s) === resolvedInstitutionId);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.course.toLowerCase().includes(q)
    );
  }, [students, isSuperAdmin, resolvedInstitutionId, searchQuery]);

  const scopedLecturers = useMemo(() => {
    const base = isSuperAdmin
      ? lecturers
      : lecturers.filter((l) => resolveProfileInstitutionId(l) === resolvedInstitutionId);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (l) =>
        l.fullName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.university.toLowerCase().includes(q)
    );
  }, [lecturers, isSuperAdmin, resolvedInstitutionId, searchQuery]);

  const scopedRequests = useMemo(() => {
    if (isSuperAdmin) return registrationRequests;
    return registrationRequests.filter(
      (r) => normalizeInstitutionId(r.institutionId) === resolvedInstitutionId
    );
  }, [registrationRequests, isSuperAdmin, resolvedInstitutionId]);

  const scopedClasses = useMemo(() => {
    if (isSuperAdmin) return classes;
    return classes.filter((c) => normalizeInstitutionId(c.institutionId) === resolvedInstitutionId);
  }, [classes, isSuperAdmin, resolvedInstitutionId]);

  const scopedSubjects = useMemo(() => {
    if (isSuperAdmin) return subjects;
    return subjects.filter((s) => normalizeInstitutionId(s.institutionId) === resolvedInstitutionId);
  }, [subjects, isSuperAdmin, resolvedInstitutionId]);

  const scopedAuditLogs = useMemo(() => {
    if (isSuperAdmin) return auditLogs;
    return auditLogs.filter(
      (l) => !l.institutionId || normalizeInstitutionId(l.institutionId) === resolvedInstitutionId
    );
  }, [auditLogs, isSuperAdmin, resolvedInstitutionId]);

  const monitoringSummary = useMemo(() => {
    const roster = isSuperAdmin
      ? students
      : students.filter((s) => resolveProfileInstitutionId(s) === resolvedInstitutionId);
    const totalChaptersCompleted = roster.reduce(
      (sum, stu) => sum + (stu.completedChapters?.length || 0),
      0
    );
    const totalHours = roster.reduce((sum, stu) => sum + (stu.learningHours || 0), 0);
    const activeStreakCount = roster.filter((stu) => (stu.streakDays || 0) >= 1).length;
    const avgChapters =
      roster.length > 0 ? Number((totalChaptersCompleted / roster.length).toFixed(1)) : 0;
    return {
      roster,
      totalChaptersCompleted,
      totalHours: Math.round(totalHours),
      activeStreakCount,
      avgChapters,
    };
  }, [students, isSuperAdmin, resolvedInstitutionId]);

  const pendingApprovalsCount = scopedRequests.filter((r) => r.status === 'pending').length;

  const handleCreateInstitutionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instName.trim() || !instCode.trim()) return;
    onCreateInstitution({
      name: instName.trim(),
      code: instCode.trim().toUpperCase(),
      type: instType,
      location: instLocation.trim() || 'Malaysia',
      status: 'active',
      adminUids: [currentUser.uid],
    });
    setInstName('');
    setInstCode('');
    setInstLocation('');
    setShowInstModal(false);
  };

  const handleCreateClassSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim()) return;
    const targetInstId = isSuperAdmin
      ? normalizeInstitutionId(classInstTarget) !== 'unclassified'
        ? normalizeInstitutionId(classInstTarget)
        : classInstTarget
      : resolvedInstitutionId;
    onCreateClass({
      institutionId: targetInstId !== 'unclassified' ? targetInstId : 'pbs',
      name: className.trim(),
      programme: classProgramme.trim(),
      semester: classSemester.trim(),
      lecturerUids: [currentUser.uid],
      studentUids: [],
      capacity: classCapacity,
    });
    setClassName('');
    setShowClassModal(false);
  };

  const handleCreateSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subCode.trim() || !subName.trim() || !subProgramme.trim() || !subSemester.trim()) {
      return;
    }
    const targetInstId = isSuperAdmin
      ? normalizeInstitutionId(subInstTarget) !== 'unclassified'
        ? normalizeInstitutionId(subInstTarget)
        : subInstTarget
      : resolvedInstitutionId;
    onCreateSubject({
      institutionId: targetInstId !== 'unclassified' ? targetInstId : 'pbs',
      code: subCode.trim().toUpperCase().slice(0, 40),
      name: subName.trim().slice(0, 160),
      programme: subProgramme.trim().slice(0, 120),
      semester: subSemester.trim().slice(0, 40),
      lecturerUid: subLecturerUid || currentUser.uid,
    });
    setSubCode('');
    setSubName('');
    setShowSubjectModal(false);
  };

  const handleSendAnnouncementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    const targetInstId =
      resolvedInstitutionId !== 'unclassified' ? resolvedInstitutionId : 'pbs';
    onSendAnnouncement({
      institutionId: targetInstId,
      targetScope: annScope,
      title: annTitle.trim(),
      body: annBody.trim(),
      authorId: currentUser.uid,
      authorName: currentUser.fullName,
      authorRole: currentUser.role,
    });
    setAnnTitle('');
    setAnnBody('');
  };

  return (
    <div className="aero-section-stack">
      {/* Header Bar */}
      <AeroPageHeader
        theme="settings"
        eyebrow={isSuperAdmin ? 'SUPER ADMIN PLATFORM CONTROL CENTER' : 'INSTITUTION ADMIN PORTAL'}
        title="AeroLearn Administrative & Governance System"
        description="Managing Malaysian IPTAs and Politekniks, student enrollments, academic classes & subjects, lecturer assignments, and audit compliance."
        stats={[
          { label: 'Students', value: scopedStudents.length },
          { label: 'Pending Approvals', value: pendingApprovalsCount },
        ]}
        actions={
          <div className="text-right">
            <div className="text-xs font-semibold text-white">{currentUser.fullName}</div>
            <div className="text-[11px] text-sky-300 capitalize">
              {currentUser.role.replace('_', ' ')}
            </div>
          </div>
        }
      />

      {/* Admin Module Navigation Tabs */}
      <AeroPanel padding="none" className="p-1.5 flex flex-wrap items-center gap-1.5 overflow-x-auto">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: <Activity className="w-4 h-4" /> },
          ...(isSuperAdmin
            ? [{ id: 'institutions', label: 'Institutions', icon: <Building2 className="w-4 h-4" /> }]
            : []),
          { id: 'students', label: 'Students', icon: <Users className="w-4 h-4" /> },
          { id: 'lecturers', label: 'Lecturers', icon: <GraduationCap className="w-4 h-4" /> },
          { id: 'classes', label: 'Classes', icon: <Layers className="w-4 h-4" /> },
          { id: 'subjects', label: 'Subjects', icon: <BookOpen className="w-4 h-4" /> },
          {
            id: 'approvals',
            label: `Approval Center (${pendingApprovalsCount})`,
            icon: <ClipboardCheck className="w-4 h-4" />,
            badge: pendingApprovalsCount,
          },
          { id: 'monitoring', label: 'Academic Monitoring', icon: <TrendingUp className="w-4 h-4" /> },
          { id: 'announcements', label: 'Announcements', icon: <Megaphone className="w-4 h-4" /> },
          { id: 'audit', label: 'Audit Logs', icon: <FileText className="w-4 h-4" /> },
          { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-[var(--aero-radius-md)] aero-transition cursor-pointer whitespace-nowrap aero-focus-ring ${
                active
                  ? 'bg-[var(--aero-secondary)] text-[var(--aero-secondary-contrast)] shadow-[var(--aero-shadow-sm)]'
                  : 'text-[var(--aero-text-secondary)] hover:bg-[var(--aero-surface-subtle)] hover:text-[var(--aero-text-primary)]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-stone-950 text-[10px] font-bold">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </AeroPanel>

      {memberships.length > 1 && onSelectMembership && (
        <AeroPanel
          padding="compact"
          className="flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <span className="font-medium text-[var(--aero-text-secondary)]">
            Active Administrative Scope:
          </span>
          <AeroSelect
            aria-label="Active administrative scope"
            value={activeMembershipId || memberships[0]?.id || ''}
            onChange={(e) => onSelectMembership(e.target.value)}
            className="sm:w-64 text-xs"
          >
            {memberships.map((m) => (
              <option key={m.id} value={m.id}>
                {m.institutionId.toUpperCase()} · {m.role.replace('_', ' ')}
              </option>
            ))}
          </AeroSelect>
        </AeroPanel>
      )}

      {/* MODULE 1: ADMIN DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AeroPanel padding="default">
              <div className="text-xs font-medium text-[var(--aero-text-muted)]">
                Registered Institutions
              </div>
              <div className="text-3xl font-display font-semibold text-[var(--aero-text-primary)] mt-1 tabular-nums">
                {institutions.length}
              </div>
              <div className="text-xs text-[var(--aero-accent-text)] mt-1">
                Supports {MALAYSIAN_IPTA_UNIVERSITIES.length} Malaysian IPTA &amp; Politeknik campuses
              </div>
            </AeroPanel>

            <AeroPanel padding="default">
              <div className="text-xs font-medium text-[var(--aero-text-muted)]">
                Registered Students
              </div>
              <div className="text-3xl font-display font-semibold text-[var(--aero-text-primary)] mt-1 tabular-nums">
                {scopedStudents.length}
              </div>
              <div className="text-xs text-[var(--aero-success-text)] mt-1">Verified scope count</div>
            </AeroPanel>

            <AeroPanel padding="default">
              <div className="text-xs font-medium text-[var(--aero-text-muted)]">
                Faculty Lecturers
              </div>
              <div className="text-3xl font-display font-semibold text-[var(--aero-text-primary)] mt-1 tabular-nums">
                {scopedLecturers.length}
              </div>
              <div className="text-xs text-[var(--aero-accent-text)] mt-1">
                Authorized instructors in scope
              </div>
            </AeroPanel>

            <AeroPanel padding="default">
              <div className="text-xs font-medium text-[var(--aero-text-muted)]">
                Pending Approvals
              </div>
              <div className="text-3xl font-display font-semibold text-[var(--aero-highlight-text)] mt-1 tabular-nums">
                {pendingApprovalsCount}
              </div>
              <div className="text-xs text-[var(--aero-text-muted)] mt-1">
                Awaiting verification in Approval Center
              </div>
            </AeroPanel>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <AeroPanel padding="default" className="lg:col-span-8 space-y-4">
              <h2 className="aero-section-title text-[var(--aero-text-primary)]">
                Recent Administrative Actions
              </h2>
              <div className="space-y-3">
                {scopedAuditLogs.length === 0 ? (
                  <p className="text-xs text-[var(--aero-text-muted)] py-4">
                    No administrative actions recorded yet.
                  </p>
                ) : (
                  scopedAuditLogs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] flex items-center justify-between text-xs gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--aero-text-primary)] truncate">
                          {log.action}
                        </div>
                        <div className="text-[var(--aero-text-muted)] mt-0.5 truncate">
                          Target: {log.targetName} ({log.targetId})
                        </div>
                      </div>
                      <div className="text-right font-mono-num shrink-0">
                        <span className="text-[var(--aero-success-text)] font-medium">
                          {log.result}
                        </span>
                        <div className="text-[11px] text-[var(--aero-text-muted)]">
                          {log.createdAt.slice(0, 10)}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </AeroPanel>

            <AeroPanel padding="default" className="lg:col-span-4 space-y-4">
              <h2 className="aero-section-title text-[var(--aero-text-primary)]">System Health</h2>
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-success-soft)] border border-[var(--aero-success-border)] text-[var(--aero-success-text)] flex items-center justify-between">
                  <span>Firebase Auth Verification</span>
                  <span className="font-semibold">Operational</span>
                </div>
                <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-success-soft)] border border-[var(--aero-success-border)] text-[var(--aero-success-text)] flex items-center justify-between">
                  <span>Firestore Security Rules</span>
                  <span className="font-semibold">Primary RBAC</span>
                </div>
                <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-[var(--aero-text-secondary)] flex items-center justify-between gap-2">
                  <span>API Rate Limiter</span>
                  <span className="font-semibold text-right text-[var(--aero-text-primary)]">
                    {healthStatus ? healthStatus.rateLimitMode : 'Checking...'}
                  </span>
                </div>
                <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-[var(--aero-warning-text)] flex items-center justify-between gap-2">
                  <span>Admin SDK Firestore</span>
                  <span className="font-semibold text-right">Starter Tier Limited</span>
                </div>
              </div>
            </AeroPanel>
          </div>
        </div>
      )}

      {/* MODULE 2: INSTITUTION MANAGEMENT (Super Admin Only) */}
      {activeTab === 'institutions' && isSuperAdmin && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Malaysian IPTA &amp; Politeknik Directory
            </h2>
            <AeroButton
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setShowInstModal(true)}
            >
              Register Institution
            </AeroButton>
          </div>

          <AeroPanel padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--aero-surface-subtle)] text-[var(--aero-text-secondary)] border-b border-[var(--aero-border)]">
                    <th className="p-3.5 font-semibold">Institution Name</th>
                    <th className="p-3.5 font-semibold">Code</th>
                    <th className="p-3.5 font-semibold">Type</th>
                    <th className="p-3.5 font-semibold">Location</th>
                    <th className="p-3.5 font-semibold">Status</th>
                    <th className="p-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aero-border)]">
                  {(institutions.length > 0
                    ? institutions
                    : (MALAYSIAN_IPTA_UNIVERSITIES as unknown as Institution[])
                  ).map((inst, idx) => (
                    <tr
                      key={inst.id || idx}
                      className="hover:bg-[var(--aero-surface-subtle)] aero-transition"
                    >
                      <td className="p-3.5 font-medium text-[var(--aero-text-primary)]">
                        {inst.name}
                      </td>
                      <td className="p-3.5 font-mono font-semibold text-[var(--aero-accent-text)]">
                        {inst.code || 'IPTA'}
                      </td>
                      <td className="p-3.5">
                        <AeroStatusBadge tone="info" label={inst.type || 'IPTA'} />
                      </td>
                      <td className="p-3.5 text-[var(--aero-text-secondary)]">
                        {inst.location || 'Malaysia'}
                      </td>
                      <td className="p-3.5">
                        <AeroStatusBadge
                          tone={inst.status === 'suspended' ? 'warning' : 'nominal'}
                          label={inst.status || 'active'}
                        />
                      </td>
                      <td className="p-3.5 text-right">
                        <AeroButton
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            onUpdateInstitutionStatus(
                              inst.id || String(idx),
                              inst.status === 'suspended' ? 'active' : 'suspended'
                            )
                          }
                        >
                          {inst.status === 'suspended' ? 'Activate' : 'Suspend'}
                        </AeroButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODULE 3: STUDENT MANAGEMENT */}
      {activeTab === 'students' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Student Account Management
            </h2>
            <AeroInput
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search students..."
              aria-label="Search students"
              leftIcon={<Search className="w-4 h-4" />}
              className="sm:w-64"
            />
          </div>

          <div className="divide-y divide-[var(--aero-border)]">
            {scopedStudents.length === 0 ? (
              <p className="text-xs text-[var(--aero-text-muted)] py-6 text-center">
                No student records matched in your scope.
              </p>
            ) : (
              scopedStudents.map((stu) => (
                <div
                  key={stu.uid}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--aero-text-primary)]">
                      {stu.fullName}
                    </div>
                    <div className="text-xs text-[var(--aero-text-muted)]">
                      {stu.studentId} · {stu.university} · {stu.course}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <AeroStatusBadge tone="nominal" label="Active Student" />
                    <AeroButton
                      variant="secondary"
                      size="sm"
                      onClick={() => onUpdateUserRoleStatus(stu.uid, 'lecturer', 'activate')}
                    >
                      Promote to Lecturer
                    </AeroButton>
                  </div>
                </div>
              ))
            )}
          </div>
        </AeroPanel>
      )}

      {/* MODULE 4: LECTURER MANAGEMENT */}
      {activeTab === 'lecturers' && (
        <AeroPanel padding="default" className="space-y-4">
          <h2 className="aero-section-title text-[var(--aero-text-primary)]">
            Faculty Lecturer Management
          </h2>
          <div className="divide-y divide-[var(--aero-border)]">
            {scopedLecturers.length === 0 ? (
              <p className="text-xs text-[var(--aero-text-muted)] py-6 text-center">
                No lecturers registered yet. Approve or promote lecturers via the Approval Center.
              </p>
            ) : (
              scopedLecturers.map((lec) => (
                <div
                  key={lec.uid}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[var(--aero-text-primary)]">
                      {lec.fullName}
                    </div>
                    <div className="text-xs text-[var(--aero-text-muted)]">
                      {lec.email} · {lec.university}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <AeroStatusBadge tone="info" label="Verified Lecturer" />
                    {lec.uid !== currentUser.uid && (
                      <AeroButton
                        variant="danger"
                        size="sm"
                        onClick={() => onUpdateUserRoleStatus(lec.uid, 'student', 'suspend')}
                      >
                        Demote / Suspend
                      </AeroButton>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </AeroPanel>
      )}

      {/* MODULE 5: CLASS MANAGEMENT */}
      {activeTab === 'classes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Academic Classes &amp; Semesters
            </h2>
            <AeroButton
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setShowClassModal(true)}
            >
              Create Class
            </AeroButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scopedClasses.length === 0 ? (
              <div className="md:col-span-2">
                <AeroEmptyState
                  icon={<Layers className="w-6 h-6" />}
                  title="No classes created yet"
                  description='Click "Create Class" above to register an academic cohort or section.'
                />
              </div>
            ) : (
              scopedClasses.map((cls) => (
                <AeroPanel key={cls.id} padding="default" className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--aero-text-primary)]">
                      {cls.name}
                    </span>
                    <AeroStatusBadge tone="info" label={cls.semester} />
                  </div>
                  <div className="text-xs text-[var(--aero-text-secondary)]">{cls.programme}</div>
                  <div className="text-xs text-[var(--aero-text-muted)]">
                    Institution: {cls.institutionId.toUpperCase()} · Capacity: {cls.capacity}{' '}
                    students
                  </div>
                </AeroPanel>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODULE 6: SUBJECT MANAGEMENT */}
      {activeTab === 'subjects' && (
        <div className="space-y-6">
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="aero-section-title text-[var(--aero-text-primary)]">
                  Subject &amp; Syllabus Management
                </h2>
                <p className="text-xs text-[var(--aero-text-muted)] mt-0.5">
                  Register institutional courses and map syllabus semesters in scope.
                </p>
              </div>
              <AeroButton
                variant="primary"
                size="sm"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => setShowSubjectModal(true)}
              >
                Create Subject
              </AeroButton>
            </div>

            <div className="divide-y divide-[var(--aero-border)]">
              {scopedSubjects.length === 0 ? (
                <p className="text-xs text-[var(--aero-text-muted)] py-6 text-center">
                  No institutional subjects registered yet. Standard AME &amp; Aeronautical syllabus
                  modules remain active for all cohorts.
                </p>
              ) : (
                scopedSubjects.map((sub) => (
                  <div
                    key={sub.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-sm font-semibold text-[var(--aero-text-primary)]">
                        {sub.name}
                      </div>
                      <div className="text-xs text-[var(--aero-text-muted)]">
                        {sub.code} · {sub.programme} · {sub.institutionId.toUpperCase()}
                      </div>
                    </div>
                    <AeroStatusBadge tone="info" label={sub.semester} />
                  </div>
                ))
              )}
            </div>
          </AeroPanel>

          {/* Read-Only Global Knowledge Library & Proposed PBS Pilot Blueprint */}
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Library className="w-4 h-4 text-[var(--aero-secondary)]" />
                  <h3 className="aero-section-title text-[var(--aero-text-primary)]">
                    Global Knowledge Library &amp; Proposed Syllabus Architecture
                  </h3>
                </div>
                <p className="text-xs text-[var(--aero-text-muted)]">
                  Institution-neutral curriculum catalog and read-only proposed PBS pilot structure.
                </p>
              </div>
              <AeroStatusBadge
                tone={gklIntegrity.valid ? 'nominal' : 'warning'}
                label={
                  gklIntegrity.valid
                    ? `Catalog Integrity Verified (${GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.total} Assets)`
                    : `${gklIntegrity.missingReferences.length} Missing References`
                }
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {[
                { label: 'Chapters', value: GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.chapters },
                { label: 'Quiz & Exam Sets', value: GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.quizSets },
                { label: 'Calculation Drills', value: GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.engineeringProblems },
                { label: '3D Engine Models', value: GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.engineModels },
                { label: 'Inspection Cases', value: GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.inspectionScenarios },
                { label: 'Repair Profiles', value: GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.repairEngines },
                { label: 'Flashcards', value: GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.flashcards },
                { label: 'Glossary Terms', value: GLOBAL_KNOWLEDGE_LIBRARY_COUNTS.glossaryTerms },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]"
                >
                  <div className="text-[11px] text-[var(--aero-text-muted)]">{stat.label}</div>
                  <div className="text-lg font-display font-bold font-mono tabular-nums text-[var(--aero-text-primary)] mt-0.5">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-[var(--aero-warning-text)]">
                    {PBS_PILOT_DRAFT_BUNDLE.programme.title}
                  </div>
                  <div className="text-[11px] text-[var(--aero-text-secondary)]">
                    {PBS_PROPOSED_VERIFICATION_LABEL} · Auto-enroll:{' '}
                    {PBS_PILOT_DRAFT_BUNDLE.programme.metadata?.autoEnrollStudents
                      ? 'Enabled'
                      : 'Disabled (Read-Only Reference)'}
                  </div>
                </div>
                <AeroButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowPbsDraftExplorer((v) => !v)}
                >
                  {showPbsDraftExplorer ? 'Hide Draft Outline' : 'Inspect Draft Outline (6 Semesters)'}
                </AeroButton>
              </div>

              {showPbsDraftExplorer && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--aero-warning-border)]">
                  {PBS_PILOT_DRAFT_BUNDLE.semesters.map((sem) => {
                    const unit = PBS_PILOT_DRAFT_BUNDLE.syllabusUnits.find((u) =>
                      sem.subjectIds.includes(u.subjectId)
                    );
                    return (
                      <div
                        key={sem.id}
                        className="p-3 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[var(--aero-accent-text)]">
                            {sem.semesterCode}
                          </span>
                          <span className="text-[10px] font-mono text-[var(--aero-text-muted)]">
                            {unit ? `${unit.knowledgeAssetIds.length} mapped assets` : 'Draft'}
                          </span>
                        </div>
                        <div className="font-semibold text-[var(--aero-text-primary)]">
                          {sem.title}
                        </div>
                        <div className="text-[11px] text-[var(--aero-text-muted)]">
                          {sem.description}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODULE 7 & 8: ACCOUNT APPROVAL CENTER */}
      {activeTab === 'approvals' && (
        <AeroPanel padding="default" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Account &amp; Campus Change Approval Center
            </h2>
            <div className="flex items-center gap-1 p-1 bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] rounded-[var(--aero-radius-md)] text-xs w-fit">
              {(['pending', 'approved', 'rejected', 'all'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setApprovalFilter(f)}
                  className={`px-3 py-1 rounded-[var(--aero-radius-sm)] font-medium capitalize cursor-pointer aero-transition ${
                    approvalFilter === f
                      ? 'bg-[var(--aero-surface)] text-[var(--aero-text-primary)] shadow-[var(--aero-shadow-sm)]'
                      : 'text-[var(--aero-text-muted)] hover:text-[var(--aero-text-primary)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {scopedRequests.filter((r) => approvalFilter === 'all' || r.status === approvalFilter)
              .length === 0 ? (
              <p className="text-xs text-[var(--aero-text-muted)] py-6 text-center">
                No requests in this status.
              </p>
            ) : (
              scopedRequests
                .filter((r) => approvalFilter === 'all' || r.status === approvalFilter)
                .map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--aero-text-primary)]">
                          {req.fullName}
                        </span>
                        <AeroStatusBadge
                          tone="info"
                          label={
                            req.requestType === 'campus_change'
                              ? 'Campus / Semester Change'
                              : req.role.replace('_', ' ')
                          }
                        />
                      </div>
                      <div className="text-xs text-[var(--aero-text-muted)]">
                        {req.userEmail} · Institution: {req.institutionId}
                      </div>
                      {req.requestType === 'campus_change' && (
                        <div className="text-xs text-[var(--aero-text-secondary)] bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-[var(--aero-radius-md)] px-2.5 py-1.5">
                          Requested: {req.requestedUniversity} · {req.requestedCourse} ·{' '}
                          {req.requestedSemester} · ID: {req.requestedStudentId}
                        </div>
                      )}
                      {req.reason && (
                        <div className="text-[11px] text-[var(--aero-text-muted)]">
                          Note: {req.reason}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {req.status === 'pending' ? (
                        req.role === 'institution_admin' && !isSuperAdmin ? (
                          <AeroStatusBadge
                            tone="warning"
                            icon={<Lock className="w-3.5 h-3.5" />}
                            label="Super Admin Approval Required"
                          />
                        ) : (
                          <>
                            <AeroButton
                              variant="primary"
                              size="sm"
                              leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                              onClick={() => onApproveRequest(req.id, true)}
                            >
                              Approve
                            </AeroButton>
                            <AeroButton
                              variant="danger"
                              size="sm"
                              leftIcon={<XCircle className="w-3.5 h-3.5" />}
                              onClick={() =>
                                onApproveRequest(req.id, false, 'Administrative rejection')
                              }
                            >
                              Reject
                            </AeroButton>
                          </>
                        )
                      ) : (
                        <AeroStatusBadge
                          tone={req.status === 'approved' ? 'nominal' : 'error'}
                          label={req.status.toUpperCase()}
                        />
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>
        </AeroPanel>
      )}

      {/* MODULE 9 & 10: ACADEMIC MONITORING */}
      {activeTab === 'monitoring' && (
        <div className="space-y-6">
          <AeroPanel padding="default" className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="aero-section-title text-[var(--aero-text-primary)]">
                  Academic Monitoring &amp; Cohort Readiness
                </h2>
                <p className="text-xs text-[var(--aero-text-muted)] mt-0.5">
                  Read-only institutional monitoring of student chapter progression, study hours, and
                  streak consistency across verified cohorts.
                </p>
              </div>
              <AeroStatusBadge
                tone="info"
                icon={<Sparkles className="w-3.5 h-3.5" />}
                label="Read-Only Audit Mode"
              />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                <div className="text-[11px] text-[var(--aero-text-muted)]">Learners in Scope</div>
                <div className="text-2xl font-display font-bold font-mono tabular-nums text-[var(--aero-text-primary)] mt-0.5">
                  {monitoringSummary.roster.length}
                </div>
              </div>
              <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                <div className="text-[11px] text-[var(--aero-text-muted)]">
                  Total Chapters Done
                </div>
                <div className="text-2xl font-display font-bold font-mono tabular-nums text-[var(--aero-accent-text)] mt-0.5">
                  {monitoringSummary.totalChaptersCompleted}
                </div>
              </div>
              <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                <div className="text-[11px] text-[var(--aero-text-muted)]">
                  Avg Chapters / Student
                </div>
                <div className="text-2xl font-display font-bold font-mono tabular-nums text-[var(--aero-success-text)] mt-0.5">
                  {monitoringSummary.avgChapters}
                </div>
              </div>
              <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
                <div className="text-[11px] text-[var(--aero-text-muted)]">
                  Active Study Streaks
                </div>
                <div className="text-2xl font-display font-bold font-mono tabular-nums text-[var(--aero-highlight)] mt-0.5">
                  {monitoringSummary.activeStreakCount}
                </div>
              </div>
            </div>

            {monitoringSummary.roster.length === 0 ? (
              <AeroEmptyState
                icon={<TrendingUp className="w-6 h-6" />}
                title="No learner records in this institutional scope"
                description="Once verified students complete onboarding within your institution, cohort progress telemetry appears here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--aero-border)] text-[var(--aero-text-muted)]">
                      <th className="py-2.5 pr-4 font-semibold">Student</th>
                      <th className="py-2.5 px-3 font-semibold">Programme &amp; Semester</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Chapters</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Hours</th>
                      <th className="py-2.5 pl-3 font-semibold text-right">Streak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--aero-border)]">
                    {monitoringSummary.roster.map((stu) => (
                      <tr
                        key={stu.uid}
                        className="hover:bg-[var(--aero-surface-subtle)] aero-transition"
                      >
                        <td className="py-3 pr-4">
                          <div className="font-semibold text-[var(--aero-text-primary)]">
                            {stu.fullName}
                          </div>
                          <div className="text-[11px] font-mono text-[var(--aero-text-muted)]">
                            {stu.studentId}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-[var(--aero-text-secondary)]">
                          <div>{stu.course}</div>
                          <div className="text-[11px] text-[var(--aero-text-muted)]">
                            {stu.semester} · {resolveProfileInstitutionId(stu).toUpperCase()}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-[var(--aero-accent-text)]">
                          {stu.completedChapters?.length || 0}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-[var(--aero-text-secondary)]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[var(--aero-text-muted)]" />
                            {stu.learningHours || 0}h
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right font-mono tabular-nums text-[var(--aero-highlight)]">
                          <span className="inline-flex items-center gap-1">
                            <Flame className="w-3 h-3" />
                            {stu.streakDays || 0}d
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-info-soft)] border border-[var(--aero-info-border)] text-xs text-[var(--aero-info-text)]">
              All student records are scoped by institutional RBAC and immutable audit logs. No
              unauthorized grade alterations are permitted; individual quiz &amp; borescope grading
              telemetry is available in the Lecturer Grading Panel.
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODULE 11: ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <AeroPanel padding="default" className="lg:col-span-5">
            <form onSubmit={handleSendAnnouncementSubmit} className="space-y-4">
              <h2 className="aero-section-title text-[var(--aero-text-primary)]">
                Publish Broadcast Announcement
              </h2>
              <AeroSelect
                label="Target Scope"
                value={annScope}
                onChange={(e) => setAnnScope(e.target.value as AnnouncementItem['targetScope'])}
              >
                <option value="institution">Entire Institution</option>
                <option value="all_students">All Students</option>
                <option value="all_lecturers">All Lecturers</option>
              </AeroSelect>
              <AeroInput
                label="Announcement Title"
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="e.g. End of Semester Exam Timetable"
              />
              <AeroTextarea
                label="Message Body"
                rows={4}
                required
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                placeholder="Enter notice details..."
              />
              <AeroButton type="submit" variant="primary" fullWidth>
                Send Broadcast Notice
              </AeroButton>
            </form>
          </AeroPanel>

          <AeroPanel padding="default" className="lg:col-span-7 space-y-4">
            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Active Broadcasts ({announcements.length})
            </h2>
            <div className="space-y-3">
              {announcements.length === 0 ? (
                <p className="text-xs text-[var(--aero-text-muted)] py-6 text-center">
                  No active institutional announcements yet.
                </p>
              ) : (
                announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-4 rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--aero-text-primary)]">
                      <span>{ann.title}</span>
                      <AeroStatusBadge tone="info" label={ann.targetScope.toUpperCase()} />
                    </div>
                    <p className="text-xs text-[var(--aero-text-secondary)]">{ann.body}</p>
                    <AeroMetadataLine items={[`By ${ann.authorName}`, ann.createdAt.slice(0, 10)]} />
                  </div>
                ))
              )}
            </div>
          </AeroPanel>
        </div>
      )}

      {/* MODULE 12 & 13: AUDIT LOGS */}
      {activeTab === 'audit' && (
        <AeroPanel padding="default" className="space-y-4">
          <h2 className="aero-section-title text-[var(--aero-text-primary)]">
            Administrative Audit Logs (Immutable)
          </h2>
          <div className="divide-y divide-[var(--aero-border)]">
            {scopedAuditLogs.length === 0 ? (
              <p className="text-xs text-[var(--aero-text-muted)] py-6 text-center">
                No audit entries recorded yet.
              </p>
            ) : (
              scopedAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[var(--aero-text-primary)]">
                      {log.action}
                    </div>
                    <div className="text-[var(--aero-text-muted)]">
                      Admin ID: {log.adminId} · Target: {log.targetName}
                    </div>
                  </div>
                  <div className="text-right font-mono-num text-[var(--aero-text-secondary)]">
                    <div className="text-[var(--aero-success-text)] font-semibold">
                      {log.result.toUpperCase()}
                    </div>
                    <div className="text-[11px] text-[var(--aero-text-muted)]">{log.createdAt}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </AeroPanel>
      )}

      {/* MODULE 14 & 15: SETTINGS */}
      {activeTab === 'settings' && (
        <AeroPanel padding="default" className="space-y-4 max-w-2xl">
          <h2 className="aero-section-title text-[var(--aero-text-primary)]">
            Admin Security &amp; Global Configuration
          </h2>
          <div className="space-y-3 text-xs text-[var(--aero-text-secondary)]">
            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] flex items-center justify-between">
              <span>Firebase ID Token Server-Side Verification</span>
              <span className="font-semibold text-[var(--aero-success-text)]">Enforced</span>
            </div>
            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] flex items-center justify-between">
              <span>Institution Data Isolation</span>
              <span className="font-semibold text-[var(--aero-success-text)]">Active</span>
            </div>
            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] flex items-center justify-between">
              <span>API Rate Limiter Status</span>
              <span className="font-semibold text-[var(--aero-text-primary)]">
                {healthStatus ? healthStatus.rateLimitMode : 'Checking...'}
              </span>
            </div>
          </div>

          {isSuperAdmin && onExportBackupSnapshot && (
            <div className="pt-3 border-t border-[var(--aero-border)] space-y-2.5">
              <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                JSON Governance Backup Snapshot
              </div>
              <p className="text-xs text-[var(--aero-text-muted)]">
                Download a read-only JSON snapshot of loaded institutions, memberships, users,
                classes, and audit logs for verified backup archival.
              </p>
              <AeroButton variant="primary" size="sm" onClick={onExportBackupSnapshot}>
                Download Verified JSON Snapshot
              </AeroButton>
              {backupNotice && (
                <div className="text-xs text-[var(--aero-success-text)] font-medium">
                  {backupNotice}
                </div>
              )}
            </div>
          )}
        </AeroPanel>
      )}

      {/* Create Institution Modal */}
      <AeroModal
        open={showInstModal}
        onClose={() => setShowInstModal(false)}
        title="Register Malaysian IPTA / Politeknik"
        size="md"
      >
        <form onSubmit={handleCreateInstitutionSubmit} className="space-y-4">
          <AeroInput
            label="Institution Name"
            type="text"
            required
            value={instName}
            onChange={(e) => setInstName(e.target.value)}
            placeholder="e.g. Universiti Teknikal Malaysia Melaka"
          />
          <AeroInput
            label="Campus Code"
            type="text"
            required
            value={instCode}
            onChange={(e) => setInstCode(e.target.value)}
            placeholder="e.g. UTeM"
            className="font-mono"
          />
          <AeroSelect
            label="Institution Type"
            value={instType}
            onChange={(e) => setInstType(e.target.value as 'IPTA' | 'Politeknik')}
          >
            <option value="IPTA">Public University (IPTA)</option>
            <option value="Politeknik">Politeknik Malaysia</option>
          </AeroSelect>
          <AeroInput
            label="Location / State"
            type="text"
            value={instLocation}
            onChange={(e) => setInstLocation(e.target.value)}
            placeholder="e.g. Durian Tunggal, Melaka"
          />
          <div className="flex items-center justify-end gap-2 pt-2">
            <AeroButton variant="secondary" size="sm" onClick={() => setShowInstModal(false)}>
              Cancel
            </AeroButton>
            <AeroButton type="submit" variant="primary" size="sm">
              Save Institution
            </AeroButton>
          </div>
        </form>
      </AeroModal>

      {/* Create Class Modal */}
      <AeroModal
        open={showClassModal}
        onClose={() => setShowClassModal(false)}
        title="Create Academic Class"
        size="md"
      >
        <form onSubmit={handleCreateClassSubmit} className="space-y-4">
          {isSuperAdmin && (
            <AeroSelect
              label="Institution"
              value={classInstTarget}
              onChange={(e) => setClassInstTarget(e.target.value)}
            >
              {MALAYSIAN_IPTA_UNIVERSITIES.map((u) => {
                const sid = u.institutionId || u.code.toLowerCase();
                return (
                  <option key={sid} value={sid}>
                    {u.code} — {u.name}
                  </option>
                );
              })}
            </AeroSelect>
          )}
          <AeroInput
            label="Class Name"
            type="text"
            required
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="e.g. AME Section 4A Powerplants"
          />
          <AeroInput
            label="Programme"
            type="text"
            required
            value={classProgramme}
            onChange={(e) => setClassProgramme(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <AeroInput
              label="Semester"
              type="text"
              required
              value={classSemester}
              onChange={(e) => setClassSemester(e.target.value)}
            />
            <AeroInput
              label="Capacity"
              type="number"
              min={5}
              max={200}
              value={classCapacity}
              onChange={(e) => setClassCapacity(Number(e.target.value))}
              className="font-mono-num"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <AeroButton variant="secondary" size="sm" onClick={() => setShowClassModal(false)}>
              Cancel
            </AeroButton>
            <AeroButton type="submit" variant="primary" size="sm">
              Create Class
            </AeroButton>
          </div>
        </form>
      </AeroModal>

      {/* Create Subject Modal */}
      <AeroModal
        open={showSubjectModal}
        onClose={() => setShowSubjectModal(false)}
        title="Create Institutional Subject"
        description="Registers an academic subject under your institutional syllabus scope."
        size="md"
      >
        <form onSubmit={handleCreateSubjectSubmit} className="space-y-4">
          {isSuperAdmin && (
            <AeroSelect
              label="Institution"
              value={subInstTarget}
              onChange={(e) => setSubInstTarget(e.target.value)}
            >
              {MALAYSIAN_IPTA_UNIVERSITIES.map((u) => {
                const sid = u.institutionId || u.code.toLowerCase();
                return (
                  <option key={sid} value={sid}>
                    {u.code} — {u.name}
                  </option>
                );
              })}
            </AeroSelect>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <AeroInput
              label="Subject Code"
              type="text"
              required
              maxLength={40}
              value={subCode}
              onChange={(e) => setSubCode(e.target.value)}
              placeholder="e.g. DJJ40123"
              className="font-mono uppercase"
            />
            <div className="sm:col-span-2">
              <AeroInput
                label="Subject Title"
                type="text"
                required
                maxLength={160}
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="e.g. Gas Turbine Powerplant Systems"
              />
            </div>
          </div>
          <AeroInput
            label="Programme"
            type="text"
            required
            maxLength={120}
            value={subProgramme}
            onChange={(e) => setSubProgramme(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <AeroInput
              label="Semester"
              type="text"
              required
              maxLength={40}
              value={subSemester}
              onChange={(e) => setSubSemester(e.target.value)}
              placeholder="e.g. Semester 4"
            />
            <AeroSelect
              label="Assigned Lecturer"
              value={subLecturerUid}
              onChange={(e) => setSubLecturerUid(e.target.value)}
            >
              <option value={currentUser.uid}>{currentUser.fullName} (Self / Admin)</option>
              {scopedLecturers
                .filter((l) => l.uid !== currentUser.uid)
                .map((l) => (
                  <option key={l.uid} value={l.uid}>
                    {l.fullName}
                  </option>
                ))}
            </AeroSelect>
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <AeroButton variant="secondary" size="sm" onClick={() => setShowSubjectModal(false)}>
              Cancel
            </AeroButton>
            <AeroButton type="submit" variant="primary" size="sm">
              Create Subject
            </AeroButton>
          </div>
        </form>
      </AeroModal>
    </div>
  );
};
