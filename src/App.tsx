import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Award,
  Bell,
  BookOpen,
  Box,
  Calculator,
  Calendar,
  ClipboardCheck,
  Flame,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plane,
  SearchCheck,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  auth,
  consumeGoogleRedirectResult,
  db,
  formatFirebaseAuthError,
  getCurrentIdToken,
  handleFirestoreError,
  OperationType,
  registerWithEmail,
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  buildFirestoreLeaderboardPayload,
  buildFirestoreUserProfilePayload,
  isProductionAuthenticatedUser,
  validateOnboardingInput,
} from './lib/onboarding';
import {
  CHAPTERS,
  HANGAR_HERO_IMG,
  TURBOFAN_CUTAWAY_IMG,
  INSPECT_FAN_FOD_IMG,
  INSPECT_TURBINE_THERMAL_IMG,
  INITIAL_DEMO_CONNECTIONS,
  INITIAL_DEMO_MESSAGES,
  INITIAL_FORUM_POSTS,
  MALAYSIAN_IPTA_UNIVERSITIES,
  QUIZ_SETS,
  SAMPLE_DEMO_PROBLEM_ATTEMPTS,
  SAMPLE_DEMO_QUIZ_ATTEMPTS,
  SAMPLE_LEADERBOARD,
} from './data/curriculum';
import { buildRankedLeaderboard, computeUserStats, STREAK_MILESTONES } from './lib/analytics';
import { evaluateCareerRank } from './lib/careerRank';
import {
  canClaimChallengeReward,
  computeGamificationSnapshot,
  createEmptyGamificationLedger,
  getChallengeClaimKey,
  loadGamificationLedger,
  POWERPLANT_GAME_TITLES,
  REMEDIAL_EXERCISE_XP_REWARD,
  recordPowerplantGameResult,
  recordRemedialExerciseResult,
  saveGamificationLedger,
  toLocalDayKey,
} from './lib/gamification';
import {
  ChallengeStatus,
  RemedialExerciseSubmission,
  UserGamificationLedger,
} from './types/gamification';
import {
  AchievementUnlockEventData,
  AchievementUnlockModal,
  LevelUpCelebrationModal,
  LevelUpEventData,
  XpGainFeedbackItem,
  XpGainToast,
} from './components/gamification';
import {
  CERTIFICATE_TIER_SPECS,
  createEmptyCertificateRegistry,
  loadCertificateRegistry,
  reconcileIssuedCertificates,
  saveCertificateRegistry,
} from './lib/certificates';
import {
  CertificateCatalogItem,
  UserCertificateRegistry,
} from './types/certificates';
import {
  CertificateGalleryView,
  CertificatePreviewModal,
  CertificateVerificationView,
} from './components/certificates';
import { normalizeInstitutionId, resolveProfileInstitutionId } from './lib/institutions';
import {
  Chapter,
  DirectMessage,
  ForumPost,
  FriendConnection,
  InspectionReport,
  InstitutionMembership,
  LeaderboardEntry,
  NotificationItem,
  PlannerTask,
  PowerplantGameCompletionPayload,
  ProblemAttempt,
  QuizAttempt,
  QuizQuestion,
  QuizSet,
  UserProfile,
  UserRole,
  ViewId,
  Institution,
  AcademicClass,
  SubjectItem,
  RegistrationRequest,
  AnnouncementItem,
  AuditLogEntry,
} from './types/aerolearn';
import { LoginOnboardingSelection, LoginView } from './components/LoginView';
import {
  CampusOnboardingInitialValues,
  CampusOnboardingView,
} from './components/CampusOnboardingView';
import { DashboardView } from './components/DashboardView';
import { PowerplantHubView } from './components/PowerplantHubView';
import { CycleBuilderGameView } from './components/games/CycleBuilderGameView';
import { BuildEngineGameView } from './components/games/BuildEngineGameView';
import { OilJourneyGameView } from './components/games/OilJourneyGameView';
import { StartUpSimulatorGameView } from './components/games/StartUpSimulatorGameView';
import { EngineTypeSorterGameView } from './components/games/EngineTypeSorterGameView';
import { FireEmergencyGameView } from './components/games/FireEmergencyGameView';
import { FaultDetectiveGameView } from './components/games/FaultDetectiveGameView';
import { ChapterNotesView } from './components/ChapterNotesView';
import { EngineLabView } from './components/EngineLabView';
import { AircraftHangarView } from './components/aircraft/AircraftHangarView';
import { ProblemSolvingView } from './components/ProblemSolvingView';
import { QuizCentreView } from './components/QuizCentreView';
import { InspectionSimulatorView } from './components/InspectionSimulatorView';
import { RepairBayView } from './components/RepairBayView';
import { LeaderboardView } from './components/LeaderboardView';
import { WeaknessAnalysisView } from './components/WeaknessAnalysisView';
import { AiAssistantView } from './components/AiAssistantView';
import { ProgressAnalyticsView } from './components/ProgressAnalyticsView';
import { StudyToolsView } from './components/StudyToolsView';
import { FriendsIptaView } from './components/FriendsIptaView';
import { AdminLecturerPanel } from './components/AdminLecturerPanel';
import { AdminPortalView } from './components/admin/AdminPortalView';
import { AudioSettingsModal } from './components/audio';
import { aeroAudio } from './lib/audio';
import type { AeroAudioSection } from './types/audio';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import {
  AERO_MOTION,
  AeroAnimatedNumber,
  AeroButton,
  AeroIconButton,
  AeroNavItem,
  AeroNavItemTone,
  AeroPanel,
  AeroSectionThemeId,
  AeroStatusBadge,
  AeroThemeMode,
  AeroViewTransition,
  applyAeroTheme,
  getSidebarCardDesign,
  getStoredAeroTheme,
  resolveAeroTheme,
} from './components/ui';

function mapViewToSectionTheme(view: ViewId): AeroSectionThemeId {
  switch (view) {
    case 'aircraft-hangar':
      return 'hangar';
    case 'chapter-notes':
    case 'study-planner':
    case 'flashcards-glossary':
      return 'notes';
    case 'quiz-centre':
      return 'quiz';
    case 'powerplant-hub':
    case 'cycle-builder':
    case 'build-the-engine':
    case 'oil-journey':
    case 'start-up-simulator':
    case 'engine-type-sorter':
    case 'fire-emergency-mission':
    case 'fault-detective':
    case 'engine-lab':
    case 'repair-bay':
    case 'engine-inspection':
    case 'problem-solving':
      return 'activities';
    case 'certificates':
      return 'achievements';
    case 'leaderboard':
      return 'leaderboard';
    case 'my-progress':
    case 'weakness-analysis':
      return 'profile';
    case 'friends':
    case 'forum':
    case 'ai-assistant':
      return 'community';
    case 'settings':
    case 'admin-portal':
    case 'admin-panel':
      return 'settings';
    default:
      return 'dashboard';
  }
}

function mapViewToAudioSection(view: ViewId): AeroAudioSection {
  if (view === 'admin-portal' || view === 'admin-panel') {
    return 'settings';
  }
  return view;
}

const PENDING_ONBOARDING_STORAGE_KEY = 'aerolearn_pending_onboarding';

function readStoredPendingOnboarding(): LoginOnboardingSelection | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_ONBOARDING_STORAGE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PENDING_ONBOARDING_STORAGE_KEY);
    return JSON.parse(raw) as LoginOnboardingSelection;
  } catch {
    return null;
  }
}

function savePendingOnboarding(onboarding: LoginOnboardingSelection) {
  try {
    window.sessionStorage.setItem(PENDING_ONBOARDING_STORAGE_KEY, JSON.stringify(onboarding));
  } catch {
    // Ignore storage restrictions
  }
}

function clearPendingOnboarding() {
  try {
    window.sessionStorage.removeItem(PENDING_ONBOARDING_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [pendingRegistration, setPendingRegistration] = useState<{
    user: User;
    resolvedRole: UserRole;
    initialValues: CampusOnboardingInitialValues;
  } | null>(null);
  const [onboardingSubmitting, setOnboardingSubmitting] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [activeChapterId, setActiveChapterId] = useState<string>(CHAPTERS[0].id);
  const [problemInitCat, setProblemInitCat] = useState<string>('All');
  const [engineLabInitId, setEngineLabInitId] = useState<string | undefined>(undefined);
  const [inspectionInitScenarioId, setInspectionInitScenarioId] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [audioSettingsOpen, setAudioSettingsOpen] = useState(false);
  const [audioMuted, setAudioMuted] = useState(() => aeroAudio.getPreferences().muted);
  const [hangarExplorerOpen, setHangarExplorerOpen] = useState(false);
  const [themeMode, setThemeMode] = useState<AeroThemeMode>(() => getStoredAeroTheme());
  const [leaderboardTimeframe, setLeaderboardTimeframe] = useState<
    'global' | 'weekly' | 'monthly'
  >('global');

  useEffect(() => {
    applyAeroTheme(themeMode);
  }, [themeMode]);

  useEffect(() => {
    return aeroAudio.subscribe((prefs) => {
      setAudioMuted(prefs.muted);
    });
  }, []);

  useEffect(() => {
    const isExplorer = activeView === 'aircraft-hangar' && hangarExplorerOpen;
    if (activeView !== 'aircraft-hangar' && hangarExplorerOpen) {
      setHangarExplorerOpen(false);
    }
    aeroAudio.setActiveSection(
      profile
        ? isExplorer
          ? '360-explorer'
          : mapViewToAudioSection(activeView)
        : 'login'
    );
  }, [activeView, hangarExplorerOpen, profile]);

  const resolvedTheme = resolveAeroTheme(themeMode);
  const handleToggleTheme = () => {
    aeroAudio.playUiSound('click');
    setThemeMode(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  // Academic & Platform State
  const [customChapters, setCustomChapters] = useState<Chapter[]>([]);
  const [customQuizzes, setCustomQuizzes] = useState<QuizSet[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);
  const [problemAttempts, setProblemAttempts] = useState<ProblemAttempt[]>([]);
  const [inspectionReports, setInspectionReports] = useState<InspectionReport[]>([]);
  const [remoteLeaderboard, setRemoteLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [friendConnections, setFriendConnections] = useState<FriendConnection[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [friendsInitialTab, setFriendsInitialTab] = useState<
    'same-ipta' | 'all-ipta' | 'friends' | 'requests' | 'chat'
  >('same-ipta');
  const pendingOnboardingRef = useRef<LoginOnboardingSelection | null>(null);
  const [forumPosts, setForumPosts] = useState<ForumPost[]>(INITIAL_FORUM_POSTS);
  const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [classes, setClasses] = useState<AcademicClass[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [registrationRequests, setRegistrationRequests] = useState<RegistrationRequest[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [memberships, setMemberships] = useState<InstitutionMembership[]>([]);
  const [activeMembershipId, setActiveMembershipId] = useState<string>('');
  const [usersDirectory, setUsersDirectory] = useState<UserProfile[]>([]);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const [gamificationLedger, setGamificationLedger] = useState<UserGamificationLedger>(() =>
    createEmptyGamificationLedger()
  );
  const [xpFeedback, setXpFeedback] = useState<XpGainFeedbackItem | null>(null);
  const [recentXpDelta, setRecentXpDelta] = useState<number>(0);
  const [levelUpEvent, setLevelUpEvent] = useState<LevelUpEventData | null>(null);
  const [achievementQueue, setAchievementQueue] = useState<AchievementUnlockEventData[]>([]);
  const lastCelebratedLevelRef = useRef<number>(1);
  const [certificateRegistry, setCertificateRegistry] = useState<UserCertificateRegistry>(() =>
    createEmptyCertificateRegistry()
  );
  const [previewCertificate, setPreviewCertificate] = useState<CertificateCatalogItem | null>(null);
  const [verifyCertId, setVerifyCertId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const param = new URLSearchParams(window.location.search).get('verifyCert');
    return param && param.trim().length > 0 ? param.trim() : null;
  });

  useEffect(() => {
    setLevelUpEvent(null);
    if (!profile?.uid) {
      lastCelebratedLevelRef.current = 1;
      setGamificationLedger(createEmptyGamificationLedger());
      setCertificateRegistry(createEmptyCertificateRegistry());
      setPreviewCertificate(null);
      setAchievementQueue([]);
      setRecentXpDelta(0);
      return;
    }
    let storedLevel = 1;
    try {
      const raw = window.localStorage.getItem(`aerolearn_last_level_v1_${profile.uid}`);
      const parsed = raw ? Number(raw) : 1;
      if (Number.isFinite(parsed) && parsed >= 1) {
        storedLevel = Math.floor(parsed);
      }
    } catch {
      storedLevel = 1;
    }
    lastCelebratedLevelRef.current = storedLevel;
    setGamificationLedger(loadGamificationLedger(profile.uid));
    setCertificateRegistry(loadCertificateRegistry(profile.uid));
    setPreviewCertificate(null);
    setAchievementQueue([]);
    setRecentXpDelta(0);
  }, [profile?.uid]);

  useEffect(() => {
    if (!xpFeedback) return;
    const timer = window.setTimeout(() => setXpFeedback(null), 4200);
    return () => window.clearTimeout(timer);
  }, [xpFeedback]);

  const activeInstitutionScopedId = useMemo(() => {
    const activeMembership =
      memberships.find((m) => m.id === activeMembershipId && m.status === 'approved') ||
      memberships.find((m) => m.status === 'approved');
    if (activeMembership) return normalizeInstitutionId(activeMembership.institutionId);
    if (profile?.isDemo || profile?.role === 'super_admin') return resolveProfileInstitutionId(profile);
    return 'unclassified';
  }, [memberships, activeMembershipId, profile]);

  const writeAuditLog = async (params: {
    action: string;
    targetId: string;
    targetName: string;
    institutionId?: string;
    previousValue?: string;
    updatedValue?: string;
    result?: 'success' | 'denied';
  }) => {
    const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const instId =
      params.institutionId ||
      (activeInstitutionScopedId !== 'unclassified' ? activeInstitutionScopedId : undefined);
    const localEntry: AuditLogEntry = {
      id: logId,
      adminId: profile?.uid || 'system',
      institutionId: instId,
      action: params.action,
      targetId: params.targetId,
      targetName: params.targetName,
      previousValue: params.previousValue,
      updatedValue: params.updatedValue,
      result: params.result || 'success',
      createdAt: new Date().toISOString(),
    };
    setAuditLogs((prev) => [localEntry, ...prev]);
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'auditLogs', logId), {
          adminId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          action: params.action.slice(0, 120),
          targetId: params.targetId.slice(0, 128),
          targetName: params.targetName.slice(0, 200),
          ...(params.previousValue ? { previousValue: params.previousValue.slice(0, 300) } : {}),
          ...(params.updatedValue ? { updatedValue: params.updatedValue.slice(0, 300) } : {}),
          result: params.result || 'success',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `auditLogs/${logId}`);
      }
    }
  };

  const handlePostAnnouncement = async (ann: Omit<AnnouncementItem, 'id' | 'createdAt'>) => {
    const id = `ann_${Date.now()}`;
    const resolvedInst =
      normalizeInstitutionId(ann.institutionId) !== 'unclassified'
        ? normalizeInstitutionId(ann.institutionId)
        : activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : 'pbs';
    const newAnn: AnnouncementItem = {
      ...ann,
      institutionId: resolvedInst,
      id,
      createdAt: new Date().toISOString(),
    };
    setAnnouncements((prev) => [newAnn, ...prev]);
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'announcements', id), {
          institutionId: resolvedInst,
          targetScope: newAnn.targetScope,
          ...(newAnn.targetId ? { targetId: newAnn.targetId } : {}),
          title: newAnn.title,
          body: newAnn.body,
          authorId: profile.uid,
          authorName: profile.fullName,
          authorRole: profile.role,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`);
      }
    }
  };
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'n-1',
      title: '3D Hangar Repair Bay Ready',
      detail: 'Inspect live turbine and piston engine defects inside the 3D maintenance bay.',
      timeLabel: 'Today',
      unread: true,
      targetView: 'repair-bay',
    },
    {
      id: 'n-2',
      title: 'New Lab Notice: CFM56-7B Cutaway',
      detail: 'Test Exploded View & Section Cut inside the 3D Engine Lab.',
      timeLabel: 'Today',
      unread: true,
      targetView: 'engine-lab',
    },
  ]);

  // Auto-hide bottom navigation bar on scroll
  const [isBottomNavVisible, setIsBottomNavVisible] = useState(true);
  const lastScrollYRef = useRef(0);

  // Reset bottom navigation bar to visible whenever the active view or chapter changes
  useEffect(() => {
    setIsBottomNavVisible(true);
    lastScrollYRef.current = typeof window !== 'undefined' ? window.scrollY : 0;
  }, [activeView, activeChapterId]);

  // Intelligent scroll direction detection with threshold to avoid flickering
  useEffect(() => {
    let ticking = false;
    const scrollThreshold = 10; // Minimum scroll delta (px) to trigger visibility change

    const handleScroll = (event?: Event) => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          ticking = false;

          let currentY = window.scrollY || document.documentElement.scrollTop || 0;

          // If a specific scrollable container is being scrolled (e.g. within long reading panes)
          if (event && event.target && event.target !== document && event.target !== window) {
            const targetEl = event.target as HTMLElement;
            if (
              targetEl &&
              typeof targetEl.scrollTop === 'number' &&
              targetEl.scrollHeight > targetEl.clientHeight + 40
            ) {
              currentY = targetEl.scrollTop;
            }
          }

          // Always restore bottom navigation when reaching near the top of the page
          if (currentY <= 25) {
            setIsBottomNavVisible(true);
            lastScrollYRef.current = Math.max(0, currentY);
            return;
          }

          const scrollDiff = currentY - lastScrollYRef.current;

          // Only update state if movement exceeds the threshold
          if (Math.abs(scrollDiff) >= scrollThreshold) {
            if (scrollDiff > 0) {
              // Scrolling DOWN: smoothly hide navigation bar to maximize reading area
              setIsBottomNavVisible(false);
            } else {
              // Scrolling UP: smoothly restore navigation bar
              setIsBottomNavVisible(true);
            }
            lastScrollYRef.current = Math.max(0, currentY);
          }
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('scroll', handleScroll, { capture: true });
    };
  }, []);

  // Consume mobile redirect auth results & listen to Firebase Auth State
  useEffect(() => {
    void consumeGoogleRedirectResult().then(({ error }) => {
      if (error) {
        setAuthError(error);
      }
    });

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthError(null);
      if (!user) {
        setPendingRegistration(null);
        setProfile(null);
        setMemberships([]);
        setActiveMembershipId('');
        setAuthReady(true);
        return;
      }

      const currentUser = user;
      const currentUid = currentUser.uid;

      try {
        const userRef = doc(db, 'users', currentUid);
        let snap;
        try {
          snap = await getDoc(userRef);
        } catch (err: unknown) {
          const code = (err as { code?: string })?.code || '';
          const msg = err instanceof Error ? err.message : String(err);
          handleFirestoreError(err, OperationType.GET, `users/${currentUid}`);
          if (
            code === 'permission-denied' ||
            msg.toLowerCase().includes('permission') ||
            msg.toLowerCase().includes('insufficient')
          ) {
            setAuthError(
              'Access permission denied while reading your user profile. Confirm your account is authorized in Firebase Authentication and Firestore rules are deployed.'
            );
          } else {
            setAuthError(formatFirebaseAuthError(err));
          }
          setProfile(null);
          setPendingRegistration(null);
          return;
        }

        const onboarding = pendingOnboardingRef.current || readStoredPendingOnboarding();
        pendingOnboardingRef.current = null;
        clearPendingOnboarding();

        // 1. Missing profile in Firestore -> route cleanly to Campus Onboarding UI
        if (!snap.exists()) {
          const candidateFullName =
            onboarding?.fullName?.trim() || user.displayName?.trim() || '';
          const candidateStudentId = onboarding?.studentId?.trim() || '';
          const candidateUniversity =
            onboarding?.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name;
          const candidateCourse =
            onboarding?.course || MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0];

          setProfile(null);
          setPendingRegistration({
            user,
            resolvedRole: 'student',
            initialValues: {
              email: user.email || '',
              fullName: candidateFullName,
              studentId: candidateStudentId,
              university: candidateUniversity,
              course: candidateCourse,
              semester: 'Semester 1',
              photoUrl: user.photoURL || '',
            },
          });
          return;
        }

        // 2. Existing profile found - hydrate and resolve roles/memberships safely
        const data = snap.data();
        let resolvedRole: UserRole = (data.role as UserRole) || 'student';
        const verifiedSuperEmail = user.email === 'aliffgamerr@gmail.com' && user.emailVerified;
        let userMemberships: InstitutionMembership[] = [];

        const profileDocInstId = data.institutionId
          ? normalizeInstitutionId(String(data.institutionId))
          : normalizeInstitutionId(data.university || '');

        // Safely fetch user memberships with deterministic fallback
        try {
          const memSnap = await getDocs(
            query(collection(db, 'institutionMemberships'), where('uid', '==', user.uid))
          );
          userMemberships = memSnap.docs.map((d) => {
            const md = d.data();
            return {
              id: d.id,
              uid: md.uid,
              institutionId: md.institutionId,
              role: md.role as UserRole,
              departmentId: md.departmentId,
              status: md.status,
              approvedBy: md.approvedBy,
              createdAt: md.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
        } catch (memErr) {
          handleFirestoreError(memErr, OperationType.LIST, 'institutionMemberships');
          if (profileDocInstId && profileDocInstId !== 'unclassified') {
            try {
              const singleMemRef = doc(db, 'institutionMemberships', `${currentUid}_${profileDocInstId}`);
              const singleMemSnap = await getDoc(singleMemRef);
              if (singleMemSnap.exists()) {
                const md = singleMemSnap.data();
                if (md) {
                  userMemberships = [
                    {
                      id: singleMemSnap.id,
                      uid: md.uid,
                      institutionId: md.institutionId,
                      role: md.role as UserRole,
                      departmentId: md.departmentId,
                      status: md.status,
                      approvedBy: md.approvedBy,
                      createdAt: md.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                    },
                  ];
                }
              }
            } catch (singleErr) {
              handleFirestoreError(
                singleErr,
                OperationType.GET,
                `institutionMemberships/${currentUid}_${profileDocInstId}`
              );
            }
          }
        }

        // 3. Resolve role using authoritative hierarchy
        if (verifiedSuperEmail) {
          resolvedRole = 'super_admin';
        } else {
          try {
            const superSnap = await getDoc(doc(db, 'superAdmins', currentUid));
            if (superSnap.exists()) {
              resolvedRole = 'super_admin';
            }
          } catch (superErr) {
            handleFirestoreError(superErr, OperationType.GET, `superAdmins/${currentUid}`);
          }

          if (resolvedRole !== 'super_admin') {
            const approved = userMemberships.filter((m) => m.status === 'approved');
            if (approved.some((m) => m.role === 'super_admin')) resolvedRole = 'super_admin';
            else if (approved.some((m) => m.role === 'institution_admin')) resolvedRole = 'institution_admin';
            else if (approved.some((m) => m.role === 'admin')) resolvedRole = 'admin';
            else if (approved.some((m) => m.role === 'lecturer')) resolvedRole = 'lecturer';
            else {
              const hasAuthoritativeMembership =
                userMemberships.length > 0 &&
                (profileDocInstId === 'unclassified' ||
                  userMemberships.some((m) => m.institutionId === profileDocInstId));

              if (!hasAuthoritativeMembership) {
                try {
                  const adminSnap = await getDoc(doc(db, 'admins', currentUid));
                  if (adminSnap.exists()) {
                    resolvedRole = 'admin';
                  } else {
                    const lecSnap = await getDoc(doc(db, 'lecturers', currentUid));
                    if (lecSnap.exists()) resolvedRole = 'lecturer';
                  }
                } catch (legacyErr) {
                  handleFirestoreError(legacyErr, OperationType.GET, `roles/${currentUid}`);
                }
              }
            }
          }
        }

        setMemberships(userMemberships);
        const firstApproved = userMemberships.find((m) => m.status === 'approved');
        if (firstApproved) setActiveMembershipId(firstApproved.id);

        const hydratedUniversity =
          data.university || onboarding?.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name;
        const hydratedCourse =
          data.course || onboarding?.course || MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0];
        const resolvedInstId =
          (data.institutionId && normalizeInstitutionId(data.institutionId) !== 'unclassified'
            ? normalizeInstitutionId(data.institutionId)
            : normalizeInstitutionId(hydratedUniversity));

        if (!data.institutionId && resolvedInstId !== 'unclassified') {
          try {
            await updateDoc(userRef, {
              institutionId: resolvedInstId,
              leaderboardOptIn: data.leaderboardOptIn ?? false,
              onlineStatusOptIn: data.onlineStatusOptIn ?? false,
              updatedAt: serverTimestamp(),
            });
          } catch (upErr) {
            handleFirestoreError(upErr, OperationType.UPDATE, `users/${user.uid}`);
          }
        }

        if (resolvedInstId !== 'unclassified') {
          try {
            const lbRef = doc(db, 'leaderboard', user.uid);
            const lbSnap = await getDoc(lbRef);
            if (lbSnap.exists()) {
              const lbData = lbSnap.data();
              if (!lbData.institutionId) {
                await updateDoc(lbRef, {
                  institutionId: resolvedInstId,
                  isPublicOptIn: Boolean(lbData.isPublicOptIn ?? data.leaderboardOptIn ?? false),
                  updatedAt: serverTimestamp(),
                });
              }
            }
          } catch (lbErr) {
            handleFirestoreError(lbErr, OperationType.UPDATE, `leaderboard/${user.uid}`);
          }

          const expectedMembershipId = `${user.uid}_${resolvedInstId}`;
          const hasMembership = userMemberships.some((m) => m.id === expectedMembershipId);
          if (!hasMembership && (resolvedRole === 'student' || resolvedRole === 'super_admin')) {
            const bootstrapMemRole: UserRole =
              resolvedRole === 'super_admin' ? 'super_admin' : 'student';
            try {
              const memRef = doc(db, 'institutionMemberships', expectedMembershipId);
              const existingMemSnap = await getDoc(memRef);
              if (!existingMemSnap.exists()) {
                await setDoc(memRef, {
                  uid: user.uid,
                  institutionId: resolvedInstId,
                  role: bootstrapMemRole,
                  status: 'approved',
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              }
              const bootstrappedMembership: InstitutionMembership = {
                id: expectedMembershipId,
                uid: user.uid,
                institutionId: resolvedInstId,
                role: bootstrapMemRole,
                status: 'approved',
                createdAt: new Date().toISOString(),
              };
              const nextMemberships = [...userMemberships, bootstrappedMembership];
              setMemberships(nextMemberships);
              if (!firstApproved) {
                setActiveMembershipId(expectedMembershipId);
              }
            } catch (memCreateErr) {
              handleFirestoreError(
                memCreateErr,
                OperationType.CREATE,
                `institutionMemberships/${expectedMembershipId}`
              );
            }
          }
        }

        setPendingRegistration(null);
        setProfile({
          uid: user.uid,
          email: data.email || user.email || '',
          fullName: data.fullName || user.displayName || 'AME Trainee',
          studentId: data.studentId || `AME-${user.uid.slice(0, 6).toUpperCase()}`,
          university: hydratedUniversity,
          institutionId: resolvedInstId,
          course: hydratedCourse,
          semester: data.semester || 'Semester 4',
          role: resolvedRole,
          photoUrl: data.photoUrl || user.photoURL || '',
          streakDays: typeof data.streakDays === 'number' ? data.streakDays : 1,
          learningHours: typeof data.learningHours === 'number' ? data.learningHours : 1,
          completedChapters: Array.isArray(data.completedChapters) ? data.completedChapters : [],
          bookmarkedNotes: Array.isArray(data.bookmarkedNotes) ? data.bookmarkedNotes : [],
          bookmarkedComponents: Array.isArray(data.bookmarkedComponents)
            ? data.bookmarkedComponents
            : [],
          leaderboardOptIn: Boolean(data.leaderboardOptIn),
          onlineStatusOptIn: Boolean(data.onlineStatusOptIn),
          isDemo: false,
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        setAuthError(`Authentication initialization error: ${msg}`);
        setProfile(null);
        setPendingRegistration(null);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Firestore real-time listeners ONLY when authenticated with real Firebase Auth (never in Demo Mode)
  useEffect(() => {
    if (!authReady || !isProductionAuthenticatedUser(firebaseUser, profile) || !firebaseUser || !profile) {
      return;
    }

    const uid = firebaseUser.uid;
    const unsubs: (() => void)[] = [];
    const activeInstId = activeInstitutionScopedId;
    const isSuperAdminRole = profile.role === 'super_admin';
    const isInstAdminRole =
      profile.role === 'institution_admin' || profile.role === 'admin' || isSuperAdminRole;
    const isLecturerRole = profile.role === 'lecturer' || isInstAdminRole;
    const hasApprovedInstMembership =
      isSuperAdminRole ||
      (activeInstId !== 'unclassified' &&
        memberships.some((m) => m.institutionId === activeInstId && m.status === 'approved'));

    unsubs.push(
      onSnapshot(
        query(collection(db, 'quizAttempts'), where('userId', '==', uid)),
        (snap) => {
          const list: QuizAttempt[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              institutionId: data.institutionId,
              classId: data.classId,
              quizId: data.quizId,
              quizTitle: data.quizTitle,
              category: data.category,
              difficulty: data.difficulty,
              score: data.score,
              totalMarks: data.totalMarks,
              percentage: data.percentage,
              timeTakenSec: data.timeTakenSec,
              weakTopics: data.weakTopics || [],
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setQuizAttempts(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'quizAttempts')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'problemAttempts'), where('userId', '==', uid)),
        (snap) => {
          const list: ProblemAttempt[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              institutionId: data.institutionId,
              classId: data.classId,
              problemId: data.problemId,
              category: data.category,
              difficulty: data.difficulty,
              isCorrect: data.isCorrect,
              submittedAnswer: data.submittedAnswer,
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setProblemAttempts(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'problemAttempts')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'inspectionReports'), where('userId', '==', uid)),
        (snap) => {
          const list: InspectionReport[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              institutionId: data.institutionId,
              classId: data.classId,
              studentName: data.studentName,
              engineModel: data.engineModel,
              category: data.category,
              marksAwarded: data.marksAwarded,
              defectsIdentified: data.defectsIdentified,
              totalItems: data.totalItems,
              observations: data.observations,
              overallAssessment: data.overallAssessment,
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setInspectionReports(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'inspectionReports')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'plannerTasks'), where('userId', '==', uid)),
        (snap) => {
          const list: PlannerTask[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
              title: data.title,
              subject: data.subject,
              dueDate: data.dueDate,
              targetMinutes: data.targetMinutes,
              completed: data.completed,
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setPlannerTasks(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'plannerTasks')
      )
    );

    const mapLeaderboardDoc = (id: string, data: Record<string, any>): LeaderboardEntry => ({
      uid: data.uid || id,
      fullName: data.fullName,
      studentId: data.studentId,
      university: data.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name,
      institutionId: data.institutionId,
      isPublicOptIn: Boolean(data.isPublicOptIn),
      course: data.course,
      xp: data.xp,
      totalMarks: data.totalMarks,
      quizzesCompleted: data.quizzesCompleted,
      avgQuizScore: data.avgQuizScore,
      problemsSolved: data.problemsSolved,
      inspectionsCompleted: data.inspectionsCompleted,
      streakDays: typeof data.streakDays === 'number' ? data.streakDays : 1,
      badges: data.badges || [],
      weeklyXp: data.weeklyXp || 0,
      monthlyXp: data.monthlyXp || 0,
    });

    if (isSuperAdminRole) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'leaderboard'), orderBy('xp', 'desc')),
          (snap) => {
            setRemoteLeaderboard(snap.docs.map((d) => mapLeaderboardDoc(d.id, d.data())));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
        )
      );
    } else {
      const mergedLeaderboard = new Map<string, LeaderboardEntry>();
      const flushLeaderboard = () => {
        setRemoteLeaderboard(
          Array.from(mergedLeaderboard.values()).sort((a, b) => b.xp - a.xp)
        );
      };

      unsubs.push(
        onSnapshot(
          query(collection(db, 'leaderboard'), where('isPublicOptIn', '==', true)),
          (snap) => {
            for (const d of snap.docs) {
              mergedLeaderboard.set(d.id, mapLeaderboardDoc(d.id, d.data()));
            }
            flushLeaderboard();
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
        )
      );

      if (activeInstId !== 'unclassified' && hasApprovedInstMembership) {
        unsubs.push(
          onSnapshot(
            query(collection(db, 'leaderboard'), where('institutionId', '==', activeInstId)),
            (snap) => {
              for (const d of snap.docs) {
                mergedLeaderboard.set(d.id, mapLeaderboardDoc(d.id, d.data()));
              }
              flushLeaderboard();
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
          )
        );
      }

      unsubs.push(
        onSnapshot(
          doc(db, 'leaderboard', uid),
          (d) => {
            if (d.exists()) {
              mergedLeaderboard.set(d.id, mapLeaderboardDoc(d.id, d.data()));
              flushLeaderboard();
            }
          },
          (err) => handleFirestoreError(err, OperationType.GET, `leaderboard/${uid}`)
        )
      );
    }

    unsubs.push(
      onSnapshot(
        query(collection(db, 'friendConnections'), where('users', 'array-contains', uid)),
        (snap) => {
          const list: FriendConnection[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              users: Array.isArray(data.users) ? data.users : [],
              requesterId: data.requesterId,
              recipientId: data.recipientId,
              requesterName: data.requesterName,
              recipientName: data.recipientName,
              requesterUniversity: data.requesterUniversity,
              recipientUniversity: data.recipientUniversity,
              requesterCourse: data.requesterCourse,
              recipientCourse: data.recipientCourse,
              status: data.status,
              studyNote: data.studyNote || '',
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              updatedAt: data.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setFriendConnections(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'friendConnections')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'directMessages'), where('participants', 'array-contains', uid)),
        (snap) => {
          const list: DirectMessage[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              threadId: data.threadId,
              participants: Array.isArray(data.participants) ? data.participants : [],
              senderId: data.senderId,
              senderName: data.senderName,
              senderRole: data.senderRole,
              recipientId: data.recipientId,
              recipientName: data.recipientName,
              institutionId: data.institutionId,
              body: data.body,
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setDirectMessages(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'directMessages')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'customChapters'), orderBy('title', 'asc')),
        (snap) => {
          const list: Chapter[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              number: 'Faculty Module',
              title: data.title,
              category: data.category,
              estimatedMinutes: 30,
              objectives: data.objectives || [],
              definitions: [],
              subchapters: [
                {
                  id: `sub-${d.id}`,
                  title: 'Faculty Notes',
                  explanation: data.summary,
                  workingPrinciple: 'Published via Lecturer Panel',
                  keyComponents: [data.category],
                  maintenanceNotes: 'Verify tolerances against current AMM.',
                },
              ],
              summary: data.summary,
              revisionQuestions: [],
              verifiedAgainstSyllabus: Boolean(data.verifiedAgainstSyllabus),
              isCustom: true,
              institutionId: data.institutionId,
              classId: data.classId,
            };
          });
          setCustomChapters(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'customChapters')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, 'forumPosts'), orderBy('title', 'asc')),
        (snap) => {
          const list: ForumPost[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: data.authorId,
              institutionId: data.institutionId,
              authorName: data.authorName,
              authorRole: data.authorRole,
              title: data.title,
              body: data.body,
              category: data.category,
              isAnnouncement: Boolean(data.isAnnouncement),
              createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
            };
          });
          setForumPosts([...list, ...INITIAL_FORUM_POSTS]);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'forumPosts')
      )
    );

    const quizSubUnsubs = new Map<string, () => void>();
    const quizSubQuestions = new Map<string, QuizQuestion[]>();
    let latestQuizDocs: Array<{ id: string; data: Record<string, any> }> = [];

    const rebuildCustomQuizzes = () => {
      const list: QuizSet[] = latestQuizDocs.map(({ id, data }) => {
        const cat = String(data.category || 'Turbine Theory');
        const subQs = quizSubQuestions.get(id);
        const legacyQuestions = Array.isArray(data.questions) ? data.questions : [];
        const hydratedQuestions = subQs && subQs.length > 0 ? subQs : legacyQuestions;
        return {
          id,
          title: data.title,
          category: cat,
          difficulty: data.difficulty || 'Intermediate',
          timeLimitMin: typeof data.timeLimitMin === 'number' ? data.timeLimitMin : 10,
          questions: hydratedQuestions,
          isCustom: true,
          institutionId: data.institutionId,
          classId: data.classId,
        };
      });
      setCustomQuizzes(list);
    };

    const parentQuizUnsub = onSnapshot(
      collection(db, 'customQuizzes'),
      (snap) => {
        latestQuizDocs = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
        const activeIds = new Set(latestQuizDocs.map((q) => q.id));

        for (const [existingQuizId, unsubSub] of quizSubUnsubs.entries()) {
          if (!activeIds.has(existingQuizId)) {
            unsubSub();
            quizSubUnsubs.delete(existingQuizId);
            quizSubQuestions.delete(existingQuizId);
          }
        }

        for (const qDoc of latestQuizDocs) {
          if (!quizSubUnsubs.has(qDoc.id)) {
            const subUnsub = onSnapshot(
              query(collection(db, 'customQuizzes', qDoc.id, 'questions'), orderBy('orderIndex', 'asc')),
              (qSnap) => {
                const subList: QuizQuestion[] = qSnap.docs.map((qd) => {
                  const qdData = qd.data();
                  return {
                    id: String(qdData.id || qd.id),
                    format: qdData.format,
                    topic: String(qdData.topic || 'Turbine Theory'),
                    prompt: String(qdData.prompt || ''),
                    options: Array.isArray(qdData.options) ? qdData.options : undefined,
                    image: typeof qdData.image === 'string' ? qdData.image : undefined,
                    correctAnswer: String(qdData.correctAnswer || ''),
                    explanation: String(qdData.explanation || ''),
                    marks: typeof qdData.marks === 'number' ? qdData.marks : 10,
                  };
                });
                quizSubQuestions.set(qDoc.id, subList);
                rebuildCustomQuizzes();
              },
              (err) => handleFirestoreError(err, OperationType.LIST, `customQuizzes/${qDoc.id}/questions`)
            );
            quizSubUnsubs.set(qDoc.id, subUnsub);
          }
        }

        rebuildCustomQuizzes();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'customQuizzes')
    );

    unsubs.push(() => {
      parentQuizUnsub();
      for (const unsubSub of quizSubUnsubs.values()) {
        unsubSub();
      }
      quizSubUnsubs.clear();
    });

    unsubs.push(
      onSnapshot(
        query(collection(db, 'institutionMemberships'), where('uid', '==', uid)),
        (snap) => {
          setMemberships(
            snap.docs.map((d) => {
              const md = d.data();
              return {
                id: d.id,
                uid: md.uid,
                institutionId: md.institutionId,
                role: md.role as UserRole,
                departmentId: md.departmentId,
                status: md.status,
                approvedBy: md.approvedBy,
                createdAt: md.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'institutionMemberships')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'institutions'),
        (snap) => {
          setInstitutions(
            snap.docs.map((d) => {
              const idata = d.data();
              return {
                id: d.id,
                name: idata.name,
                code: idata.code,
                type: idata.type,
                location: idata.location,
                status: idata.status,
                adminUids: idata.adminUids || [],
                createdAt: idata.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                updatedAt: idata.updatedAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'institutions')
      )
    );

    // Scoped Registration Requests
    if (isSuperAdminRole) {
      unsubs.push(
        onSnapshot(
          collection(db, 'registrationRequests'),
          (snap) => {
            setRegistrationRequests(
              snap.docs.map((d) => {
                const rd = d.data();
                return {
                  id: d.id,
                  userId: rd.userId,
                  userEmail: rd.userEmail,
                  fullName: rd.fullName,
                  role: rd.role,
                  institutionId: rd.institutionId,
                  requestType: rd.requestType,
                  requestedUniversity: rd.requestedUniversity,
                  requestedCourse: rd.requestedCourse,
                  requestedSemester: rd.requestedSemester,
                  requestedStudentId: rd.requestedStudentId,
                  status: rd.status,
                  reason: rd.reason,
                  reviewedBy: rd.reviewedBy,
                  reviewedAt: rd.reviewedAt?.toDate?.()?.toISOString(),
                  createdAt: rd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'registrationRequests')
        )
      );
    } else if ((isInstAdminRole || isSuperAdminRole) && activeInstId !== 'unclassified') {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'registrationRequests'), where('institutionId', '==', activeInstId)),
          (snap) => {
            setRegistrationRequests(
              snap.docs.map((d) => {
                const rd = d.data();
                return {
                  id: d.id,
                  userId: rd.userId,
                  userEmail: rd.userEmail,
                  fullName: rd.fullName,
                  role: rd.role,
                  institutionId: rd.institutionId,
                  requestType: rd.requestType,
                  requestedUniversity: rd.requestedUniversity,
                  requestedCourse: rd.requestedCourse,
                  requestedSemester: rd.requestedSemester,
                  requestedStudentId: rd.requestedStudentId,
                  status: rd.status,
                  reason: rd.reason,
                  reviewedBy: rd.reviewedBy,
                  reviewedAt: rd.reviewedAt?.toDate?.()?.toISOString(),
                  createdAt: rd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'registrationRequests')
        )
      );
    } else {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'registrationRequests'), where('userId', '==', uid)),
          (snap) => {
            setRegistrationRequests(
              snap.docs.map((d) => {
                const rd = d.data();
                return {
                  id: d.id,
                  userId: rd.userId,
                  userEmail: rd.userEmail,
                  fullName: rd.fullName,
                  role: rd.role,
                  institutionId: rd.institutionId,
                  requestType: rd.requestType,
                  requestedUniversity: rd.requestedUniversity,
                  requestedCourse: rd.requestedCourse,
                  requestedSemester: rd.requestedSemester,
                  requestedStudentId: rd.requestedStudentId,
                  status: rd.status,
                  reason: rd.reason,
                  reviewedBy: rd.reviewedBy,
                  reviewedAt: rd.reviewedAt?.toDate?.()?.toISOString(),
                  createdAt: rd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'registrationRequests')
        )
      );
    }

    // Scoped Classes, Subjects, Materials, Assignments, Announcements, Submissions
    const classesQuery =
      isSuperAdminRole && activeInstId === 'unclassified'
        ? collection(db, 'academicClasses')
        : (isLecturerRole || isSuperAdminRole) && activeInstId !== 'unclassified'
          ? query(collection(db, 'academicClasses'), where('institutionId', '==', activeInstId))
          : query(collection(db, 'academicClasses'), where('studentUids', 'array-contains', uid));

    unsubs.push(
      onSnapshot(
        classesQuery,
        (snap) => {
          setClasses(
            snap.docs.map((d) => {
              const cd = d.data();
              return {
                id: d.id,
                institutionId: cd.institutionId,
                name: cd.name,
                programme: cd.programme,
                semester: cd.semester,
                lecturerUids: cd.lecturerUids || [],
                studentUids: cd.studentUids || [],
                capacity: cd.capacity || 40,
                createdAt: cd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
              };
            })
          );
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'academicClasses')
      )
    );

    if (isSuperAdminRole || activeInstId !== 'unclassified') {
      const subjectsQuery =
        isSuperAdminRole && activeInstId === 'unclassified'
          ? collection(db, 'subjects')
          : query(collection(db, 'subjects'), where('institutionId', '==', activeInstId));
      unsubs.push(
        onSnapshot(
          subjectsQuery,
          (snap) => {
            setSubjects(
              snap.docs.map((d) => {
                const sd = d.data();
                return {
                  id: d.id,
                  institutionId: sd.institutionId,
                  code: sd.code,
                  name: sd.name,
                  programme: sd.programme,
                  semester: sd.semester,
                  lecturerUid: sd.lecturerUid,
                  createdAt: sd.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'subjects')
        )
      );

      const announcementsQuery =
        isSuperAdminRole && activeInstId === 'unclassified'
          ? collection(db, 'announcements')
          : query(collection(db, 'announcements'), where('institutionId', '==', activeInstId));
      unsubs.push(
        onSnapshot(
          announcementsQuery,
          (snap) => {
            setAnnouncements(
              snap.docs.map((d) => {
                const and = d.data();
                return {
                  id: d.id,
                  institutionId: and.institutionId,
                  targetScope: and.targetScope,
                  targetId: and.targetId,
                  title: and.title,
                  body: and.body,
                  authorId: and.authorId,
                  authorName: and.authorName,
                  authorRole: and.authorRole,
                  createdAt: and.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'announcements')
        )
      );
    }

    if (isInstAdminRole) {
      const usersQuery = isSuperAdminRole
        ? collection(db, 'users')
        : activeInstId !== 'unclassified'
          ? query(collection(db, 'users'), where('institutionId', '==', activeInstId))
          : query(collection(db, 'users'), where('uid', '==', uid));
      unsubs.push(
        onSnapshot(
          usersQuery,
          (snap) => {
            setUsersDirectory(
              snap.docs.map((d) => {
                const u = d.data();
                return {
                  uid: u.uid || d.id,
                  email: u.email || '',
                  fullName: u.fullName || '',
                  studentId: u.studentId || '',
                  university: u.university || '',
                  institutionId: u.institutionId,
                  course: u.course || '',
                  semester: u.semester || '',
                  role: (u.role || 'student') as UserRole,
                  photoUrl: u.photoUrl || '',
                  streakDays: u.streakDays || 1,
                  learningHours: u.learningHours || 1,
                  completedChapters: u.completedChapters || [],
                  bookmarkedNotes: u.bookmarkedNotes || [],
                  bookmarkedComponents: u.bookmarkedComponents || [],
                  leaderboardOptIn: Boolean(u.leaderboardOptIn),
                  onlineStatusOptIn: Boolean(u.onlineStatusOptIn),
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );

      const auditQuery = isSuperAdminRole
        ? query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'))
        : activeInstId !== 'unclassified'
          ? query(collection(db, 'auditLogs'), where('institutionId', '==', activeInstId))
          : null;
      if (auditQuery) {
        unsubs.push(
          onSnapshot(
            auditQuery,
            (snap) => {
              const logs = snap.docs.map((d) => {
                const ld = d.data();
                return {
                  id: d.id,
                  adminId: ld.adminId,
                  institutionId: ld.institutionId,
                  action: ld.action,
                  targetId: ld.targetId,
                  targetName: ld.targetName,
                  previousValue: ld.previousValue,
                  updatedValue: ld.updatedValue,
                  result: ld.result,
                  createdAt: ld.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
                };
              });
              setAuditLogs(logs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
            },
            (err) => handleFirestoreError(err, OperationType.LIST, 'auditLogs')
          )
        );
      }
    }

    return () => unsubs.forEach((u) => u());
  }, [authReady, firebaseUser, profile?.uid, profile?.role, profile?.isDemo, activeInstitutionScopedId]);

  const allChapters = useMemo(() => [...CHAPTERS, ...customChapters], [customChapters]);
  const allQuizzes = useMemo(() => [...QUIZ_SETS, ...customQuizzes], [customQuizzes]);

  const currentUserStats = useMemo(() => {
    if (!profile) {
      return {
        quizzesCompleted: 0,
        avgQuizScore: 0,
        problemsSolved: 0,
        problemAccuracy: 0,
        inspectionsCompleted: 0,
        totalMarks: 0,
        xp: 0,
        badges: [] as string[],
      };
    }
    return computeUserStats(
      quizAttempts,
      problemAttempts,
      inspectionReports,
      profile.completedChapters,
      profile.streakDays
    );
  }, [profile, quizAttempts, problemAttempts, inspectionReports]);

  const careerRankEvaluation = useMemo(() => {
    if (!profile) return null;
    return evaluateCareerRank({
      profile,
      chapters: allChapters,
      quizAttempts,
      problemAttempts,
      inspectionReports,
      powerplantGameRecords: gamificationLedger.powerplantGameRecords,
    });
  }, [
    profile,
    allChapters,
    quizAttempts,
    problemAttempts,
    inspectionReports,
    gamificationLedger.powerplantGameRecords,
  ]);

  const todayKey = toLocalDayKey();
  const checkedInToday = useMemo(() => {
    if (!profile) return false;
    if (gamificationLedger.checkinDates.includes(todayKey)) return true;
    if (profile.isDemo) return false;
    try {
      return window.localStorage.getItem(`aerolearn_checkin_${profile.uid}`) === todayKey;
    } catch {
      return false;
    }
  }, [profile, gamificationLedger.checkinDates, todayKey]);

  const gamificationSnapshot = useMemo(() => {
    if (!profile) return null;
    return computeGamificationSnapshot({
      profile,
      quizAttempts,
      problemAttempts,
      inspectionReports,
      ledger: gamificationLedger,
      checkedInToday,
    });
  }, [
    profile,
    quizAttempts,
    problemAttempts,
    inspectionReports,
    gamificationLedger,
    checkedInToday,
  ]);

  // Keep level baseline synced on passive hydration/refresh so existing level never triggers duplicate popups
  useEffect(() => {
    if (!profile?.uid || !gamificationSnapshot) return;
    const hydratedLevel = gamificationSnapshot.levelInfo.level;
    if (hydratedLevel > lastCelebratedLevelRef.current) {
      lastCelebratedLevelRef.current = hydratedLevel;
      try {
        window.localStorage.setItem(
          `aerolearn_last_level_v1_${profile.uid}`,
          String(hydratedLevel)
        );
      } catch {
        // Ignore storage write restriction
      }
    }
  }, [profile?.uid, gamificationSnapshot]);

  const certificateReconciliation = useMemo(() => {
    if (!profile || !gamificationSnapshot) return null;
    return reconcileIssuedCertificates({
      profile,
      achievements: gamificationSnapshot.achievements,
      registry: certificateRegistry,
    });
  }, [profile, gamificationSnapshot, certificateRegistry]);

  useEffect(() => {
    if (!profile?.uid || !certificateReconciliation?.changed) return;
    setCertificateRegistry(certificateReconciliation.nextRegistry);
    saveCertificateRegistry(profile.uid, certificateReconciliation.nextRegistry);
  }, [profile?.uid, certificateReconciliation]);

  const currentLeaderboardEntry: LeaderboardEntry | null = useMemo(() => {
    if (!profile) return null;
    const resolvedInst =
      activeInstitutionScopedId !== 'unclassified'
        ? activeInstitutionScopedId
        : resolveProfileInstitutionId(profile);
    return {
      uid: profile.uid,
      fullName: profile.fullName,
      studentId: profile.studentId,
      university: profile.university,
      institutionId: resolvedInst !== 'unclassified' ? resolvedInst : undefined,
      isPublicOptIn: Boolean(profile.leaderboardOptIn),
      course: profile.course,
      xp: gamificationSnapshot?.totalXp ?? currentUserStats.xp,
      totalMarks: currentUserStats.totalMarks,
      quizzesCompleted: currentUserStats.quizzesCompleted,
      avgQuizScore: currentUserStats.avgQuizScore,
      problemsSolved: currentUserStats.problemsSolved,
      inspectionsCompleted: currentUserStats.inspectionsCompleted,
      streakDays: profile.streakDays,
      badges: gamificationSnapshot?.unlockedBadgeTitles ?? currentUserStats.badges,
      weeklyXp: gamificationSnapshot?.weeklyXp ?? 0,
      monthlyXp: gamificationSnapshot?.monthlyXp ?? 0,
      isDemo: profile.isDemo,
    };
  }, [profile, activeInstitutionScopedId, currentUserStats, gamificationSnapshot]);

  const rankedLeaderboard = useMemo(() => {
    if (!currentLeaderboardEntry) return [];
    const baseEntries = profile?.isDemo ? SAMPLE_LEADERBOARD : remoteLeaderboard;
    return buildRankedLeaderboard(baseEntries, currentLeaderboardEntry, leaderboardTimeframe);
  }, [profile?.isDemo, remoteLeaderboard, currentLeaderboardEntry, leaderboardTimeframe]);

  const myRank = useMemo(() => {
    if (!profile) return 1;
    const idx = rankedLeaderboard.findIndex((e) => e.uid === profile.uid);
    return idx >= 0 ? idx + 1 : 1;
  }, [rankedLeaderboard, profile]);

  const commitGamificationAction = (params: {
    nextProfile: UserProfile;
    nextQuizAttempts: QuizAttempt[];
    nextProblemAttempts: ProblemAttempt[];
    nextInspections: InspectionReport[];
    nextLedger: UserGamificationLedger;
    nextCheckedInToday: boolean;
    actionLabel: string;
    actionDetail?: string;
  }) => {
    const before = gamificationSnapshot;
    const after = computeGamificationSnapshot({
      profile: params.nextProfile,
      quizAttempts: params.nextQuizAttempts,
      problemAttempts: params.nextProblemAttempts,
      inspectionReports: params.nextInspections,
      ledger: params.nextLedger,
      checkedInToday: params.nextCheckedInToday,
    });

    // Stamp newly unlocked achievements that don't yet have a timestamp
    const nowIso = new Date().toISOString();
    const prevUnlockedIds = new Set((before?.unlockedAchievements ?? []).map((a) => a.id));
    let ledgerUpdated = false;
    const updatedUnlockTimestamps = { ...params.nextLedger.achievementUnlockedAt };
    const newlyUnlocked = after.unlockedAchievements.filter((ach) => !prevUnlockedIds.has(ach.id));

    for (const ach of after.unlockedAchievements) {
      if (!prevUnlockedIds.has(ach.id)) {
        pushNotification(
          `Achievement Unlocked: ${ach.title} (+${ach.xpReward} XP)`,
          ach.description,
          'my-progress'
        );
      }
      if (!updatedUnlockTimestamps[ach.id]) {
        updatedUnlockTimestamps[ach.id] = ach.unlockedAt || nowIso;
        ledgerUpdated = true;
      }
    }

    if (newlyUnlocked.length > 0) {
      const baseTs = Date.now();
      setAchievementQueue((prev) => [
        ...prev,
        ...newlyUnlocked.map((ach, idx) => ({
          achievement: ach,
          celebrationKey: baseTs + idx,
        })),
      ]);
      const hasDiamond = newlyUnlocked.some((ach) => ach.tier === 'diamond');
      const hasRare = newlyUnlocked.some((ach) => ach.tier === 'gold' || ach.tier === 'platinum');
      aeroAudio.playUiSound(
        hasDiamond ? 'achievementMilestone' : hasRare ? 'achievementRare' : 'achievementNormal'
      );
    }

    const finalLedger: UserGamificationLedger = ledgerUpdated
      ? { ...params.nextLedger, achievementUnlockedAt: updatedUnlockTimestamps }
      : params.nextLedger;

    setGamificationLedger(finalLedger);
    saveGamificationLedger(params.nextProfile.uid, finalLedger);

    const certSync = reconcileIssuedCertificates({
      profile: params.nextProfile,
      achievements: after.achievements,
      registry: certificateRegistry,
    });
    if (certSync.changed) {
      setCertificateRegistry(certSync.nextRegistry);
      saveCertificateRegistry(params.nextProfile.uid, certSync.nextRegistry);
      for (const issued of certSync.newlyIssued) {
        if (!prevUnlockedIds.has(issued.achievementId)) {
          pushNotification(
            `Digital Certificate Issued: ${issued.title}`,
            `${CERTIFICATE_TIER_SPECS[issued.tier].name} Tier · ID ${issued.certificateId}`,
            'certificates'
          );
        }
      }
    }

    const prevXp = before?.totalXp ?? 0;
    const xpGained = after.totalXp - prevXp;
    if (xpGained > 0) {
      setRecentXpDelta(xpGained);
      setXpFeedback({
        id: `xpf-${Date.now()}`,
        xpAmount: xpGained,
        label: params.actionLabel,
        detail: params.actionDetail,
      });
    }

    const effectivePrevLevel = Math.max(before?.levelInfo.level ?? 1, lastCelebratedLevelRef.current);
    const didLevelUp = Boolean(before && after.levelInfo.level > effectivePrevLevel);
    if (didLevelUp && before) {
      lastCelebratedLevelRef.current = after.levelInfo.level;
      try {
        window.localStorage.setItem(
          `aerolearn_last_level_v1_${params.nextProfile.uid}`,
          String(after.levelInfo.level)
        );
      } catch {
        // Ignore storage errors
      }
      setLevelUpEvent({
        previousLevel: effectivePrevLevel,
        levelInfo: after.levelInfo,
        celebrationKey: Date.now(),
      });
      aeroAudio.playUiSound('levelup');
      pushNotification(
        `Level Up! Reached Student Level ${after.levelInfo.level}`,
        `${after.levelInfo.tierName} · ${after.totalXp.toLocaleString()} Academy XP`,
        'my-progress'
      );
    } else if (xpGained > 0 && newlyUnlocked.length === 0) {
      aeroAudio.playUiSound('xp');
    }

    return { finalLedger, after };
  };

  const syncLeaderboardToFirestore = async (
    nextCompletedChapters: string[],
    nextQuizAttempts: QuizAttempt[],
    nextProblemAttempts: ProblemAttempt[],
    nextInspections: InspectionReport[],
    nextStreakDays?: number,
    nextLedgerOverride?: UserGamificationLedger,
    nextCheckedInOverride?: boolean
  ) => {
    if (!profile || profile.isDemo || !firebaseUser) return;
    const streakVal = typeof nextStreakDays === 'number' ? nextStreakDays : profile.streakDays;
    const computed = computeUserStats(
      nextQuizAttempts,
      nextProblemAttempts,
      nextInspections,
      nextCompletedChapters,
      streakVal
    );
    const snapshotForSync = computeGamificationSnapshot({
      profile: {
        ...profile,
        completedChapters: nextCompletedChapters,
        streakDays: streakVal,
      },
      quizAttempts: nextQuizAttempts,
      problemAttempts: nextProblemAttempts,
      inspectionReports: nextInspections,
      ledger: nextLedgerOverride ?? gamificationLedger,
      checkedInToday: nextCheckedInOverride ?? checkedInToday,
    });
    try {
      await updateDoc(doc(db, 'leaderboard', profile.uid), {
        fullName: profile.fullName,
        xp: snapshotForSync.totalXp,
        totalMarks: computed.totalMarks,
        quizzesCompleted: computed.quizzesCompleted,
        avgQuizScore: computed.avgQuizScore,
        problemsSolved: computed.problemsSolved,
        inspectionsCompleted: computed.inspectionsCompleted,
        streakDays: streakVal,
        badges: snapshotForSync.unlockedBadgeTitles,
        weeklyXp: snapshotForSync.weeklyXp,
        monthlyXp: snapshotForSync.monthlyXp,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leaderboard/${profile.uid}`);
    }
  };

  const resetClientSessionForAuth = () => {
    setProfile(null);
    setQuizAttempts([]);
    setProblemAttempts([]);
    setInspectionReports([]);
    setFriendConnections([]);
    setDirectMessages([]);
    setPlannerTasks([]);
    setRegistrationRequests([]);
    setAuditLogs([]);
    setUsersDirectory([]);
    setMemberships([]);
    setActiveMembershipId('');
  };

  const handleGoogleLogin = async (
    onboarding: LoginOnboardingSelection,
    options?: { preferRedirect?: boolean }
  ) => {
    setAuthLoading(true);
    setAuthError(null);
    resetClientSessionForAuth();

    pendingOnboardingRef.current = onboarding;
    savePendingOnboarding(onboarding);
    try {
      await signInWithGoogle(options);
    } catch (err) {
      pendingOnboardingRef.current = null;
      clearPendingOnboarding();
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailLogin = async (
    email: string,
    password: string,
    onboarding: LoginOnboardingSelection
  ) => {
    setAuthLoading(true);
    setAuthError(null);
    resetClientSessionForAuth();

    pendingOnboardingRef.current = onboarding;
    savePendingOnboarding(onboarding);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      pendingOnboardingRef.current = null;
      clearPendingOnboarding();
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailRegister = async (params: {
    email: string;
    password: string;
    onboarding: LoginOnboardingSelection;
  }) => {
    setAuthLoading(true);
    setAuthError(null);
    resetClientSessionForAuth();

    pendingOnboardingRef.current = params.onboarding;
    savePendingOnboarding(params.onboarding);
    try {
      await registerWithEmail({
        email: params.email,
        password: params.password,
        fullName: params.onboarding.fullName,
      });
    } catch (err) {
      pendingOnboardingRef.current = null;
      clearPendingOnboarding();
      setAuthError(formatFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePasswordReset = async (email: string) => {
    try {
      await requestPasswordReset(email);
    } catch (err) {
      throw new Error(formatFirebaseAuthError(err));
    }
  };

  const handleCompleteOnboarding = async (values: {
    fullName: string;
    studentId: string;
    university: string;
    course: string;
    semester: string;
  }) => {
    if (!pendingRegistration) return;
    setOnboardingSubmitting(true);
    setOnboardingError(null);
    const { user, resolvedRole } = pendingRegistration;
    const instId = normalizeInstitutionId(values.university);

    try {
      const firestoreProfilePayload = buildFirestoreUserProfilePayload({
        uid: user.uid,
        email: user.email || 'student@aerolearn.edu',
        fullName: values.fullName,
        studentId: values.studentId,
        university: values.university,
        institutionId: instId,
        course: values.course,
        semester: values.semester,
        role: resolvedRole === 'super_admin' ? 'super_admin' : 'student',
        photoUrl: user.photoURL || '',
        leaderboardOptIn: false,
        onlineStatusOptIn: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await setDoc(doc(db, 'users', user.uid), firestoreProfilePayload);

      await setDoc(
        doc(db, 'leaderboard', user.uid),
        buildFirestoreLeaderboardPayload({
          uid: user.uid,
          fullName: values.fullName,
          studentId: values.studentId,
          university: values.university,
          institutionId: instId,
          isPublicOptIn: false,
          course: values.course,
          streakDays: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );

      if (instId !== 'unclassified') {
        const memId = `${user.uid}_${instId}`;
        const memRole: UserRole = resolvedRole === 'super_admin' ? 'super_admin' : 'student';
        try {
          await setDoc(doc(db, 'institutionMemberships', memId), {
            uid: user.uid,
            institutionId: instId,
            role: memRole,
            status: 'approved',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setMemberships([
            {
              id: memId,
              uid: user.uid,
              institutionId: instId,
              role: memRole,
              status: 'approved',
              createdAt: new Date().toISOString(),
            },
          ]);
          setActiveMembershipId(memId);
        } catch (memErr) {
          handleFirestoreError(
            memErr,
            OperationType.CREATE,
            `institutionMemberships/${memId}`
          );
        }
      }

      setPendingRegistration(null);
      setProfile({
        uid: firestoreProfilePayload.uid,
        email: firestoreProfilePayload.email,
        fullName: firestoreProfilePayload.fullName,
        studentId: firestoreProfilePayload.studentId,
        university: firestoreProfilePayload.university,
        institutionId: firestoreProfilePayload.institutionId,
        course: firestoreProfilePayload.course,
        semester: firestoreProfilePayload.semester,
        role: firestoreProfilePayload.role,
        photoUrl: firestoreProfilePayload.photoUrl,
        streakDays: firestoreProfilePayload.streakDays,
        learningHours: firestoreProfilePayload.learningHours,
        completedChapters: [],
        bookmarkedNotes: [],
        bookmarkedComponents: [],
        leaderboardOptIn: false,
        onlineStatusOptIn: false,
        isDemo: false,
      });
    } catch (err) {
      setOnboardingError(formatFirebaseAuthError(err));
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
    } finally {
      setOnboardingSubmitting(false);
    }
  };

  const handleDemoLogin = async (
    role: UserRole,
    customName?: string,
    customId?: string,
    customCourse?: string,
    customUniversity?: string
  ) => {
    // Isolate Demo Mode: sign out of any real Firebase Auth session first
    if (auth.currentUser) {
      await signOutUser();
    }
    setPendingRegistration(null);
    setRemoteLeaderboard([]);

    const resolvedUid = `demo-${role}`;
    const resolvedUniversity = customUniversity || MALAYSIAN_IPTA_UNIVERSITIES[0].name;
    const resolvedInstId = normalizeInstitutionId(resolvedUniversity);
    const resolvedCourse = customCourse || MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0];
    const resolvedName =
      customName?.trim() ||
      (role === 'admin' ? 'Demo Admin Preview' : 'Demo Student Preview');

    const demoProfile: UserProfile = {
      uid: resolvedUid,
      email: `${role}@demo-sandbox.local`,
      fullName: resolvedName,
      studentId:
        customId?.trim() || (role === 'student' ? 'DEMO-STU-01' : `DEMO-${role.toUpperCase()}`),
      university: resolvedUniversity,
      institutionId: resolvedInstId,
      course: resolvedCourse,
      semester: 'Semester 4',
      role,
      photoUrl: '',
      streakDays: 6,
      learningHours: 14.5,
      completedChapters: ['ch-01', 'ch-05'],
      bookmarkedNotes: ['ch-01'],
      bookmarkedComponents: ['cfm-fan'],
      leaderboardOptIn: false,
      onlineStatusOptIn: false,
      isDemo: true,
    };
    setProfile(demoProfile);
    setQuizAttempts(SAMPLE_DEMO_QUIZ_ATTEMPTS);
    setProblemAttempts(SAMPLE_DEMO_PROBLEM_ATTEMPTS);
    setInspectionReports([]);
    setFriendConnections(
      INITIAL_DEMO_CONNECTIONS.map((conn) => ({
        ...conn,
        users: conn.users.map((u) => (u === 'demo-student' ? resolvedUid : u)),
        requesterId: conn.requesterId === 'demo-student' ? resolvedUid : conn.requesterId,
        recipientId: conn.recipientId === 'demo-student' ? resolvedUid : conn.recipientId,
        requesterName:
          conn.requesterId === 'demo-student' ? resolvedName : conn.requesterName,
        recipientName:
          conn.recipientId === 'demo-student' ? resolvedName : conn.recipientName,
        requesterUniversity:
          conn.requesterId === 'demo-student' ? resolvedUniversity : conn.requesterUniversity,
        recipientUniversity:
          conn.recipientId === 'demo-student' ? resolvedUniversity : conn.recipientUniversity,
      }))
    );
    setDirectMessages(
      INITIAL_DEMO_MESSAGES.map((msg) => ({
        ...msg,
        participants: msg.participants.map((u) => (u === 'demo-student' ? resolvedUid : u)),
        recipientId: msg.recipientId === 'demo-student' ? resolvedUid : msg.recipientId,
        recipientName: msg.recipientId === 'demo-student' ? resolvedName : msg.recipientName,
      }))
    );
    setPlannerTasks([
      {
        id: 'demo-pt-1',
        userId: demoProfile.uid,
        title: 'Review Chapter 06: 400 Hz Aircraft Electrical Systems',
        subject: 'Electrical Fundamentals',
        dueDate: '2026-12-01',
        targetMinutes: 45,
        completed: false,
        createdAt: new Date().toISOString(),
      },
    ]);
    setRegistrationRequests([
      {
        id: 'demo-req-1',
        userId: 'demo-pending-1',
        userEmail: 'admin.review@utm.edu.my',
        fullName: 'Dr. Hafiz bin Ismail',
        role: 'institution_admin',
        institutionId: 'utm',
        requestType: 'role_access',
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
    ]);
    setAuditLogs([
      {
        id: 'demo-log-1',
        adminId: 'demo-admin',
        institutionId: resolvedInstId !== 'unclassified' ? resolvedInstId : 'uthm',
        action: 'DEMO_SANDBOX_INITIALIZED',
        targetId: 'demo',
        targetName: 'AeroLearn Sandbox Preview',
        result: 'success',
        createdAt: new Date().toISOString(),
      },
    ]);
    setActiveView('dashboard');
  };

  const handleLogout = async () => {
    if (firebaseUser || auth.currentUser) {
      await signOutUser();
    }
    clearPendingOnboarding();
    setPendingRegistration(null);
    setProfile(null);
    setAuthError(null);
    setQuizAttempts([]);
    setProblemAttempts([]);
    setInspectionReports([]);
    setFriendConnections([]);
    setDirectMessages([]);
    setRemoteLeaderboard([]);
    setPlannerTasks([]);
    setRegistrationRequests([]);
    setAuditLogs([]);
    setUsersDirectory([]);
    setMemberships([]);
    setActiveMembershipId('');
    setCertificateRegistry(createEmptyCertificateRegistry());
    setPreviewCertificate(null);
  };

  const pushNotification = (title: string, detail: string, targetView?: ViewId) => {
    setNotifications((prev) => [
      { id: `notif-${Date.now()}`, title, detail, timeLabel: 'Just now', unread: true, targetView },
      ...prev.slice(0, 8),
    ]);
  };

  const handleLogDailyStudy = async () => {
    if (!profile) return;
    if (!profile.isDemo && checkedInToday) return;

    const nextStreak = Math.min(profile.streakDays + 1, 10000);
    const nextHours = Number((profile.learningHours + 0.5).toFixed(1));
    const nextProfile: UserProfile = { ...profile, streakDays: nextStreak, learningHours: nextHours };
    setProfile(nextProfile);

    if (!profile.isDemo) {
      try {
        window.localStorage.setItem(`aerolearn_checkin_${profile.uid}`, todayKey);
      } catch {
        // Ignore storage restrictions
      }
    }

    const nextCheckinDates = gamificationLedger.checkinDates.includes(todayKey)
      ? gamificationLedger.checkinDates
      : [...gamificationLedger.checkinDates, todayKey];
    const draftLedger: UserGamificationLedger = {
      ...gamificationLedger,
      checkinDates: nextCheckinDates,
    };

    const { finalLedger } = commitGamificationAction({
      nextProfile,
      nextQuizAttempts: quizAttempts,
      nextProblemAttempts: problemAttempts,
      nextInspections: inspectionReports,
      nextLedger: draftLedger,
      nextCheckedInToday: true,
      actionLabel: 'Daily Study Check-In',
      actionDetail: `Study streak extended to ${nextStreak} consecutive days`,
    });

    const hitMilestone = STREAK_MILESTONES.find((m) => m.days === nextStreak);
    if (hitMilestone) {
      pushNotification(
        `Streak Milestone: ${hitMilestone.title}`,
        hitMilestone.reward,
        'dashboard'
      );
    } else {
      pushNotification(
        'Daily Study Check-In Logged (+25 XP)',
        `Study streak extended to ${nextStreak} consecutive days.`,
        'dashboard'
      );
    }

    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          streakDays: nextStreak,
          learningHours: nextHours,
          updatedAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(
          profile.completedChapters,
          quizAttempts,
          problemAttempts,
          inspectionReports,
          nextStreak,
          finalLedger,
          true
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    }
  };

  const handleClaimChallenge = async (challenge: ChallengeStatus) => {
    if (!profile) return;
    if (!canClaimChallengeReward(challenge, gamificationLedger)) return;

    const claimKey = getChallengeClaimKey(challenge.periodKey, challenge.id);
    const nextLedger: UserGamificationLedger = {
      ...gamificationLedger,
      claimedChallengeRecords: [
        ...gamificationLedger.claimedChallengeRecords,
        {
          key: claimKey,
          challengeId: challenge.id,
          periodKey: challenge.periodKey,
          title: challenge.title,
          xpReward: challenge.xpReward,
          claimedAt: new Date().toISOString(),
        },
      ],
    };

    const { finalLedger } = commitGamificationAction({
      nextProfile: profile,
      nextQuizAttempts: quizAttempts,
      nextProblemAttempts: problemAttempts,
      nextInspections: inspectionReports,
      nextLedger,
      nextCheckedInToday: checkedInToday,
      actionLabel: `Challenge Claimed: ${challenge.title}`,
      actionDetail: `${challenge.frequency === 'daily' ? 'Daily' : 'Weekly'} mission reward`,
    });

    pushNotification(
      `Challenge Completed (+${challenge.xpReward} XP)`,
      `${challenge.title} reward added to your Academy XP.`,
      'dashboard'
    );

    if (!profile.isDemo && firebaseUser) {
      await syncLeaderboardToFirestore(
        profile.completedChapters,
        quizAttempts,
        problemAttempts,
        inspectionReports,
        profile.streakDays,
        finalLedger,
        checkedInToday
      );
    }
  };

  const handleToggleChapterComplete = async (chapterId: string) => {
    if (!profile) return;
    const exists = profile.completedChapters.includes(chapterId);
    const nextCompleted = exists
      ? profile.completedChapters.filter((id) => id !== chapterId)
      : [...profile.completedChapters, chapterId];

    const nextProfile: UserProfile = { ...profile, completedChapters: nextCompleted };
    setProfile(nextProfile);

    const nextChapterMap = { ...gamificationLedger.chapterCompletedAt };
    const isFirstChapterCompletion = !exists && !nextChapterMap[chapterId];
    if (!exists) {
      if (!nextChapterMap[chapterId]) {
        nextChapterMap[chapterId] = new Date().toISOString();
      }
      if (isFirstChapterCompletion) {
        pushNotification('Chapter Completed (+120 XP)', `Completed ${chapterId} in Chapter Notes.`, 'my-progress');
      } else {
        pushNotification('Chapter Marked Complete', `Restored ${chapterId} completion status.`, 'my-progress');
      }
    }

    const draftLedger: UserGamificationLedger = {
      ...gamificationLedger,
      chapterCompletedAt: nextChapterMap,
    };

    const { finalLedger } = commitGamificationAction({
      nextProfile,
      nextQuizAttempts: quizAttempts,
      nextProblemAttempts: problemAttempts,
      nextInspections: inspectionReports,
      nextLedger: draftLedger,
      nextCheckedInToday: checkedInToday,
      actionLabel: !exists ? `Chapter ${chapterId.toUpperCase()} Completed` : 'Chapter Updated',
      actionDetail: !exists ? 'Syllabus mastery progress saved' : undefined,
    });

    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          completedChapters: nextCompleted,
          updatedAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(
          nextCompleted,
          quizAttempts,
          problemAttempts,
          inspectionReports,
          profile.streakDays,
          finalLedger,
          checkedInToday
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    }
  };

  const handleToggleBookmarkNote = async (chapterId: string) => {
    if (!profile) return;
    const next = profile.bookmarkedNotes.includes(chapterId)
      ? profile.bookmarkedNotes.filter((id) => id !== chapterId)
      : [...profile.bookmarkedNotes, chapterId];
    setProfile({ ...profile, bookmarkedNotes: next });
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          bookmarkedNotes: next,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    }
  };

  const handleToggleBookmarkComp = async (compId: string) => {
    if (!profile) return;
    const next = profile.bookmarkedComponents.includes(compId)
      ? profile.bookmarkedComponents.filter((id) => id !== compId)
      : [...profile.bookmarkedComponents, compId];
    setProfile({ ...profile, bookmarkedComponents: next });
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          bookmarkedComponents: next,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    }
  };

  const handleRecordQuizAttempt = async (
    attempt: Omit<QuizAttempt, 'id' | 'userId' | 'createdAt'>
  ) => {
    if (!profile) return;
    const id = `qa_${Date.now()}`;
    const newAttempt: QuizAttempt = {
      ...attempt,
      id,
      userId: profile.uid,
      createdAt: new Date().toISOString(),
    };
    const nextList = [...quizAttempts, newAttempt];
    setQuizAttempts(nextList);
    pushNotification(
      `Quiz Graded: ${attempt.percentage}%`,
      `${attempt.quizTitle} recorded to My Progress & Leaderboard.`,
      'my-progress'
    );

    const { finalLedger } = commitGamificationAction({
      nextProfile: profile,
      nextQuizAttempts: nextList,
      nextProblemAttempts: problemAttempts,
      nextInspections: inspectionReports,
      nextLedger: gamificationLedger,
      nextCheckedInToday: checkedInToday,
      actionLabel: `${attempt.quizTitle}`,
      actionDetail: `Scored ${attempt.score}/${attempt.totalMarks} (${attempt.percentage}%)`,
    });

    if (!profile.isDemo && firebaseUser) {
      const instId = activeInstitutionScopedId !== 'unclassified' ? activeInstitutionScopedId : undefined;
      try {
        await setDoc(doc(db, 'quizAttempts', id), {
          userId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          quizId: attempt.quizId,
          quizTitle: attempt.quizTitle,
          category: attempt.category,
          difficulty: attempt.difficulty,
          score: attempt.score,
          totalMarks: attempt.totalMarks,
          percentage: attempt.percentage,
          timeTakenSec: attempt.timeTakenSec,
          weakTopics: attempt.weakTopics,
          createdAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(
          profile.completedChapters,
          nextList,
          problemAttempts,
          inspectionReports,
          profile.streakDays,
          finalLedger,
          checkedInToday
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `quizAttempts/${id}`);
      }
    }
  };

  const handleRecordProblemAttempt = async (
    attempt: Omit<ProblemAttempt, 'id' | 'userId' | 'createdAt'>
  ) => {
    if (!profile) return;
    const id = `pa_${Date.now()}`;
    const newAttempt: ProblemAttempt = {
      ...attempt,
      id,
      userId: profile.uid,
      createdAt: new Date().toISOString(),
    };
    const nextList = [...problemAttempts, newAttempt];
    setProblemAttempts(nextList);

    const { finalLedger } = commitGamificationAction({
      nextProfile: profile,
      nextQuizAttempts: quizAttempts,
      nextProblemAttempts: nextList,
      nextInspections: inspectionReports,
      nextLedger: gamificationLedger,
      nextCheckedInToday: checkedInToday,
      actionLabel: attempt.isCorrect
        ? `${attempt.category} Calculation Verified`
        : `${attempt.category} Attempt Logged`,
      actionDetail: attempt.isCorrect ? '+45 XP Problem Solving reward' : undefined,
    });

    if (!profile.isDemo && firebaseUser) {
      const instId = activeInstitutionScopedId !== 'unclassified' ? activeInstitutionScopedId : undefined;
      try {
        await setDoc(doc(db, 'problemAttempts', id), {
          userId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          problemId: attempt.problemId,
          category: attempt.category,
          difficulty: attempt.difficulty,
          isCorrect: attempt.isCorrect,
          submittedAnswer: attempt.submittedAnswer,
          createdAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(
          profile.completedChapters,
          quizAttempts,
          nextList,
          inspectionReports,
          profile.streakDays,
          finalLedger,
          checkedInToday
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `problemAttempts/${id}`);
      }
    }
  };

  const handleSubmitInspectionReport = async (
    report: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'>
  ) => {
    if (!profile) return;
    const id = `ir_${Date.now()}`;
    const newRep: InspectionReport = {
      ...report,
      id,
      userId: profile.uid,
      createdAt: new Date().toISOString(),
    };
    const nextList = [newRep, ...inspectionReports];
    setInspectionReports(nextList);
    pushNotification(
      'Simulated Inspection Logged',
      `${report.engineModel} · Score ${report.marksAwarded}%`,
      'engine-inspection'
    );

    const { finalLedger } = commitGamificationAction({
      nextProfile: profile,
      nextQuizAttempts: quizAttempts,
      nextProblemAttempts: problemAttempts,
      nextInspections: nextList,
      nextLedger: gamificationLedger,
      nextCheckedInToday: checkedInToday,
      actionLabel: `Inspection: ${report.engineModel}`,
      actionDetail: `${report.defectsIdentified} defects identified (${report.marksAwarded}%)`,
    });

    if (!profile.isDemo && firebaseUser) {
      const instId = activeInstitutionScopedId !== 'unclassified' ? activeInstitutionScopedId : undefined;
      try {
        await setDoc(doc(db, 'inspectionReports', id), {
          userId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          studentName: report.studentName,
          engineModel: report.engineModel,
          category: report.category,
          marksAwarded: report.marksAwarded,
          defectsIdentified: report.defectsIdentified,
          totalItems: report.totalItems,
          observations: report.observations,
          overallAssessment: report.overallAssessment,
          createdAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(
          profile.completedChapters,
          quizAttempts,
          problemAttempts,
          nextList,
          profile.streakDays,
          finalLedger,
          checkedInToday
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `inspectionReports/${id}`);
      }
    }
  };

  const handleCompletePowerplantGame = async (payload: PowerplantGameCompletionPayload) => {
    if (!profile) return;
    const { nextLedger, newlyAwardedXp, isFirstCompletion } = recordPowerplantGameResult(
      gamificationLedger,
      {
        gameId: payload.gameId,
        score: payload.score,
        passed: payload.passed,
      }
    );

    const { finalLedger } = commitGamificationAction({
      nextProfile: profile,
      nextQuizAttempts: quizAttempts,
      nextProblemAttempts: problemAttempts,
      nextInspections: inspectionReports,
      nextLedger,
      nextCheckedInToday: checkedInToday,
      actionLabel: POWERPLANT_GAME_TITLES[payload.gameId],
      actionDetail: payload.summaryNote,
    });

    if (isFirstCompletion && newlyAwardedXp > 0) {
      pushNotification(
        `${POWERPLANT_GAME_TITLES[payload.gameId]} Completed! (+${newlyAwardedXp} XP)`,
        payload.summaryNote,
        'powerplant-hub'
      );
    } else if (payload.passed) {
      pushNotification(
        `${POWERPLANT_GAME_TITLES[payload.gameId]} Replay Logged`,
        `${payload.summaryNote} · First-completion XP already claimed`,
        'powerplant-hub'
      );
    }

    if (!profile.isDemo && firebaseUser) {
      await syncLeaderboardToFirestore(
        profile.completedChapters,
        quizAttempts,
        problemAttempts,
        inspectionReports,
        profile.streakDays,
        finalLedger,
        checkedInToday
      );
    }
  };

  const handleAwardRemedialXp = async (submission: RemedialExerciseSubmission) => {
    if (!profile) return;
    const { nextLedger, newlyAwardedXp, alreadyClaimed } = recordRemedialExerciseResult(
      gamificationLedger,
      submission
    );

    if (newlyAwardedXp <= 0 || alreadyClaimed) {
      return;
    }

    const { finalLedger } = commitGamificationAction({
      nextProfile: profile,
      nextQuizAttempts: quizAttempts,
      nextProblemAttempts: problemAttempts,
      nextInspections: inspectionReports,
      nextLedger,
      nextCheckedInToday: checkedInToday,
      actionLabel: `AI Remedial: ${submission.topic}`,
      actionDetail: `Verified remedial mastery (+${REMEDIAL_EXERCISE_XP_REWARD} XP)`,
    });

    pushNotification(
      `Remedial Mastery Verified (+${REMEDIAL_EXERCISE_XP_REWARD} XP)`,
      `${submission.topic} remedial exercise solved and synced to Academy XP.`,
      'weakness-analysis'
    );

    if (!profile.isDemo && firebaseUser) {
      await syncLeaderboardToFirestore(
        profile.completedChapters,
        quizAttempts,
        problemAttempts,
        inspectionReports,
        profile.streakDays,
        finalLedger,
        checkedInToday
      );
    }
  };

  const handleAddPlannerTask = async (
    task: Omit<PlannerTask, 'id' | 'userId' | 'createdAt'>
  ) => {
    if (!profile) return;
    const id = `pt_${Date.now()}`;
    const newTask: PlannerTask = {
      ...task,
      id,
      userId: profile.uid,
      createdAt: new Date().toISOString(),
    };
    setPlannerTasks((prev) => [newTask, ...prev]);

    if (!profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'plannerTasks', id), {
          userId: profile.uid,
          title: task.title,
          subject: task.subject,
          dueDate: task.dueDate,
          targetMinutes: task.targetMinutes,
          completed: task.completed,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `plannerTasks/${id}`);
      }
    }
  };

  const handleTogglePlannerTask = async (taskId: string) => {
    const target = plannerTasks.find((t) => t.id === taskId);
    if (!target || !profile) return;
    const nextCompleted = !target.completed;
    setPlannerTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, completed: nextCompleted } : t))
    );
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'plannerTasks', taskId), {
          completed: nextCompleted,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `plannerTasks/${taskId}`);
      }
    }
  };

  const handleDeletePlannerTask = async (taskId: string) => {
    if (!profile) return;
    setPlannerTasks((prev) => prev.filter((t) => t.id !== taskId));
    if (!profile.isDemo && firebaseUser) {
      try {
        await deleteDoc(doc(db, 'plannerTasks', taskId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `plannerTasks/${taskId}`);
      }
    }
  };

  const handleAddForumPost = async (
    post: Omit<ForumPost, 'id' | 'authorId' | 'authorName' | 'authorRole' | 'createdAt'>
  ) => {
    if (!profile) return;
    const id = `fp_${Date.now()}`;
    const newPost: ForumPost = {
      ...post,
      id,
      authorId: profile.uid,
      authorName: profile.fullName,
      authorRole: profile.role,
      createdAt: new Date().toISOString(),
    };
    setForumPosts((prev) => [newPost, ...prev]);

    if (!profile.isDemo && firebaseUser) {
      const resolvedInst =
        activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : resolveProfileInstitutionId(profile);
      const instId = resolvedInst !== 'unclassified' ? resolvedInst : undefined;
      try {
        await setDoc(doc(db, 'forumPosts', id), {
          authorId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          authorName: profile.fullName,
          authorRole: profile.role,
          title: post.title,
          body: post.body,
          category: post.category,
          isAnnouncement: post.isAnnouncement,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `forumPosts/${id}`);
      }
    }
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    if (!profile) return;
    if (!profile.isDemo && firebaseUser) {
      const updated = {
        ...profile,
        fullName: updates.fullName !== undefined ? updates.fullName : profile.fullName,
        leaderboardOptIn:
          updates.leaderboardOptIn !== undefined ? updates.leaderboardOptIn : profile.leaderboardOptIn,
        onlineStatusOptIn:
          updates.onlineStatusOptIn !== undefined ? updates.onlineStatusOptIn : profile.onlineStatusOptIn,
      };
      setProfile(updated);
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          fullName: updated.fullName,
          leaderboardOptIn: Boolean(updated.leaderboardOptIn),
          onlineStatusOptIn: Boolean(updated.onlineStatusOptIn),
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'leaderboard', profile.uid), {
          fullName: updated.fullName,
          isPublicOptIn: Boolean(updated.leaderboardOptIn),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    } else {
      setProfile({ ...profile, ...updates });
    }
  };

  const handleRequestProfileChange = async (req: {
    requestedUniversity: string;
    requestedCourse: string;
    requestedSemester: string;
    requestedStudentId: string;
    reason: string;
  }) => {
    if (!profile || profile.isDemo || !firebaseUser) return;
    const reqId = `req_${Date.now()}`;
    const instId =
      activeInstitutionScopedId !== 'unclassified'
        ? activeInstitutionScopedId
        : normalizeInstitutionId(req.requestedUniversity);
    const resolvedInstId = instId !== 'unclassified' ? instId : 'pbs';
    const localReq: RegistrationRequest = {
      id: reqId,
      userId: profile.uid,
      userEmail: profile.email,
      fullName: profile.fullName,
      role: 'student',
      institutionId: resolvedInstId,
      requestType: 'campus_change',
      requestedUniversity: req.requestedUniversity.slice(0, 160),
      requestedCourse: req.requestedCourse.slice(0, 120),
      requestedSemester: req.requestedSemester.slice(0, 40),
      requestedStudentId: req.requestedStudentId.slice(0, 40),
      status: 'pending',
      reason: req.reason.slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    setRegistrationRequests((prev) => [localReq, ...prev]);
    try {
      await setDoc(doc(db, 'registrationRequests', reqId), {
        userId: profile.uid,
        userEmail: profile.email,
        fullName: profile.fullName,
        role: 'student',
        institutionId: resolvedInstId,
        requestType: 'campus_change',
        requestedUniversity: localReq.requestedUniversity,
        requestedCourse: localReq.requestedCourse,
        requestedSemester: localReq.requestedSemester,
        requestedStudentId: localReq.requestedStudentId,
        status: 'pending',
        reason: localReq.reason,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `registrationRequests/${reqId}`);
    }
  };

  const handleRequestRoleAccess = async (req: {
    requestedRole: 'lecturer' | 'institution_admin';
    reason: string;
  }) => {
    if (!profile || profile.isDemo || !firebaseUser) return;
    const reqId = `req_${Date.now()}`;
    const instId = activeInstitutionScopedId !== 'unclassified' ? activeInstitutionScopedId : 'pbs';
    const localReq: RegistrationRequest = {
      id: reqId,
      userId: profile.uid,
      userEmail: profile.email,
      fullName: profile.fullName,
      role: req.requestedRole,
      institutionId: instId,
      requestType: 'role_access',
      status: 'pending',
      reason: req.reason.slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    setRegistrationRequests((prev) => [localReq, ...prev]);
    try {
      await setDoc(doc(db, 'registrationRequests', reqId), {
        userId: profile.uid,
        userEmail: profile.email,
        fullName: profile.fullName,
        role: req.requestedRole,
        institutionId: instId,
        requestType: 'role_access',
        status: 'pending',
        reason: localReq.reason,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `registrationRequests/${reqId}`);
    }
  };

  const handleSendFriendRequest = async (peer: LeaderboardEntry, studyNote: string) => {
    if (!profile || peer.uid === profile.uid) return;
    const pair = [profile.uid, peer.uid].sort();
    const connId = `${pair[0]}_${pair[1]}`;
    if (friendConnections.some((c) => c.id === connId)) {
      pushNotification('Already Connected or Pending', peer.fullName, 'friends');
      return;
    }

    const nowIso = new Date().toISOString();
    const myUni = (profile.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name).slice(0, 160);
    const peerUni = (peer.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name).slice(0, 160);
    const cleanNote = studyNote.trim().slice(0, 300);

    const newConn: FriendConnection = {
      id: connId,
      users: pair,
      requesterId: profile.uid,
      recipientId: peer.uid,
      requesterName: profile.fullName.slice(0, 120),
      recipientName: peer.fullName.slice(0, 120),
      requesterUniversity: myUni,
      recipientUniversity: peerUni,
      requesterCourse: profile.course.slice(0, 120),
      recipientCourse: peer.course.slice(0, 120),
      status: 'pending',
      studyNote: cleanNote,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setFriendConnections((prev) => [newConn, ...prev]);
    pushNotification('Friend Invite Sent', `Invited ${peer.fullName}`, 'friends');

    if (!profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'friendConnections', connId), {
          users: newConn.users,
          requesterId: newConn.requesterId,
          recipientId: newConn.recipientId,
          requesterName: newConn.requesterName,
          recipientName: newConn.recipientName,
          requesterUniversity: newConn.requesterUniversity,
          recipientUniversity: newConn.recipientUniversity,
          requesterCourse: newConn.requesterCourse,
          recipientCourse: newConn.recipientCourse,
          status: 'pending',
          studyNote: newConn.studyNote,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `friendConnections/${connId}`);
      }
    }
  };

  const handleRespondFriendRequest = async (
    connectionId: string,
    decision: 'accepted' | 'declined'
  ) => {
    if (!profile) return;
    setFriendConnections((prev) =>
      prev.map((c) =>
        c.id === connectionId
          ? { ...c, status: decision, updatedAt: new Date().toISOString() }
          : c
      )
    );
    if (decision === 'accepted') {
      pushNotification('Coursemate Connected', 'You can now text and share study notes.', 'friends');
    }
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'friendConnections', connectionId), {
          status: decision,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `friendConnections/${connectionId}`);
      }
    }
  };

  const handleUpdateFriendNote = async (connectionId: string, note: string) => {
    if (!profile) return;
    const clean = note.trim().slice(0, 300);
    setFriendConnections((prev) =>
      prev.map((c) =>
        c.id === connectionId
          ? { ...c, studyNote: clean, updatedAt: new Date().toISOString() }
          : c
      )
    );
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'friendConnections', connectionId), {
          studyNote: clean,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `friendConnections/${connectionId}`);
      }
    }
  };

  const handleRemoveFriendConnection = async (connectionId: string) => {
    if (!profile) return;
    setFriendConnections((prev) => prev.filter((c) => c.id !== connectionId));
    if (!profile.isDemo && firebaseUser) {
      try {
        await deleteDoc(doc(db, 'friendConnections', connectionId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `friendConnections/${connectionId}`);
      }
    }
  };

  const handleSendDirectMessage = async (
    recipient: { uid: string; fullName: string },
    body: string
  ) => {
    if (!profile || recipient.uid === profile.uid) return;
    const cleanBody = body.trim().slice(0, 600);
    if (!cleanBody) return;

    const participants = [profile.uid, recipient.uid].sort();
    const threadId = `${participants[0]}_${participants[1]}`;
    const msgId = `dm_${Date.now()}`;
    const newMessage: DirectMessage = {
      id: msgId,
      threadId,
      participants,
      senderId: profile.uid,
      senderName: profile.fullName.slice(0, 120),
      senderRole: profile.role,
      recipientId: recipient.uid,
      recipientName: recipient.fullName.slice(0, 120),
      body: cleanBody,
      createdAt: new Date().toISOString(),
    };

    setDirectMessages((prev) => [...prev, newMessage]);

    if (!profile.isDemo && firebaseUser) {
      const resolvedInst =
        activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : resolveProfileInstitutionId(profile);
      const instId = resolvedInst !== 'unclassified' ? resolvedInst : undefined;
      try {
        await setDoc(doc(db, 'directMessages', msgId), {
          threadId: newMessage.threadId,
          participants: newMessage.participants,
          senderId: newMessage.senderId,
          senderName: newMessage.senderName,
          senderRole: newMessage.senderRole,
          recipientId: newMessage.recipientId,
          recipientName: newMessage.recipientName,
          ...(instId ? { institutionId: instId } : {}),
          body: newMessage.body,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `directMessages/${msgId}`);
      }
    }
  };

  const handleAddChapter = async (chapter: Chapter) => {
    setCustomChapters((prev) => [...prev, chapter]);
    pushNotification('New Study Chapter Published', chapter.title, 'chapter-notes');
    if (profile && !profile.isDemo && firebaseUser) {
      const resolvedInst =
        activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : resolveProfileInstitutionId(profile);
      const instId = resolvedInst !== 'unclassified' ? resolvedInst : undefined;
      try {
        await setDoc(doc(db, 'customChapters', chapter.id), {
          authorId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          title: chapter.title,
          category: chapter.category,
          objectives: chapter.objectives,
          summary: chapter.summary,
          verifiedAgainstSyllabus: chapter.verifiedAgainstSyllabus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `customChapters/${chapter.id}`);
      }
    }
  };

  const handleAddQuiz = async (quiz: QuizSet) => {
    const boundedQuestions = quiz.questions.slice(0, 50);
    setCustomQuizzes((prev) => [...prev, { ...quiz, questions: boundedQuestions }]);
    pushNotification('New Quiz Available', quiz.title, 'chapter-notes');
    if (profile && !profile.isDemo && firebaseUser) {
      const resolvedInst =
        activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : resolveProfileInstitutionId(profile);
      const instId = resolvedInst !== 'unclassified' ? resolvedInst : undefined;
      try {
        const batch = writeBatch(db);
        const quizRef = doc(db, 'customQuizzes', quiz.id);
        batch.set(quizRef, {
          authorId: profile.uid,
          ...(instId ? { institutionId: instId } : {}),
          ...(quiz.classId ? { classId: quiz.classId } : {}),
          title: quiz.title,
          category: quiz.category,
          difficulty: quiz.difficulty,
          timeLimitMin: quiz.timeLimitMin,
          questionCount: boundedQuestions.length,
          createdAt: serverTimestamp(),
        });

        boundedQuestions.forEach((q, idx) => {
          const rawId = q.id && /^[a-zA-Z0-9_\-]+$/.test(q.id) ? q.id : `cq_${Date.now()}_${idx}`;
          const questionRef = doc(db, 'customQuizzes', quiz.id, 'questions', rawId);
          batch.set(questionRef, {
            quizId: quiz.id,
            authorId: profile.uid,
            ...(instId ? { institutionId: instId } : {}),
            id: rawId,
            orderIndex: idx,
            format: q.format,
            topic: q.topic,
            prompt: q.prompt,
            ...(Array.isArray(q.options) && q.options.length > 0 ? { options: q.options.slice(0, 8) } : {}),
            ...(q.image ? { image: q.image } : {}),
            correctAnswer: q.correctAnswer,
            explanation: q.explanation || '',
            marks: q.marks,
            createdAt: serverTimestamp(),
          });
        });

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `customQuizzes/${quiz.id}`);
      }
    }
  };

  const handleApproveRequest = async (requestId: string, approved: boolean, reason?: string) => {
    const targetReq = registrationRequests.find((r) => r.id === requestId);
    const nextStatus = approved ? 'approved' : 'rejected';
    setRegistrationRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              status: nextStatus,
              reason,
              reviewedBy: profile?.uid,
              reviewedAt: new Date().toISOString(),
            }
          : r
      )
    );

    if (profile && !profile.isDemo && firebaseUser && targetReq) {
      try {
        await updateDoc(doc(db, 'registrationRequests', requestId), {
          status: nextStatus,
          ...(reason ? { reason: reason.slice(0, 400) } : {}),
          reviewedBy: profile.uid,
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (approved) {
          if (targetReq.requestType === 'campus_change') {
            const nextUni = targetReq.requestedUniversity || targetReq.institutionId;
            const nextInstId =
              normalizeInstitutionId(nextUni) !== 'unclassified'
                ? normalizeInstitutionId(nextUni)
                : normalizeInstitutionId(targetReq.institutionId);
            await updateDoc(doc(db, 'users', targetReq.userId), {
              ...(targetReq.requestedUniversity ? { university: targetReq.requestedUniversity } : {}),
              ...(nextInstId !== 'unclassified' ? { institutionId: nextInstId } : {}),
              ...(targetReq.requestedCourse ? { course: targetReq.requestedCourse } : {}),
              ...(targetReq.requestedSemester ? { semester: targetReq.requestedSemester } : {}),
              ...(targetReq.requestedStudentId ? { studentId: targetReq.requestedStudentId } : {}),
              updatedAt: serverTimestamp(),
            });
            try {
              await updateDoc(doc(db, 'leaderboard', targetReq.userId), {
                ...(targetReq.requestedUniversity ? { university: targetReq.requestedUniversity } : {}),
                ...(nextInstId !== 'unclassified' ? { institutionId: nextInstId } : {}),
                ...(targetReq.requestedCourse ? { course: targetReq.requestedCourse } : {}),
                ...(targetReq.requestedStudentId ? { studentId: targetReq.requestedStudentId } : {}),
                updatedAt: serverTimestamp(),
              });
            } catch {
              // Ignore if leaderboard entry does not exist yet
            }
          } else {
            const memId = `${targetReq.userId}_${targetReq.institutionId}`;
            const memRef = doc(db, 'institutionMemberships', memId);
            const existingMem = await getDoc(memRef);
            if (existingMem.exists()) {
              await updateDoc(memRef, {
                role: targetReq.role,
                status: 'approved',
                approvedBy: profile.uid,
                updatedAt: serverTimestamp(),
              });
            } else {
              await setDoc(memRef, {
                uid: targetReq.userId,
                institutionId: targetReq.institutionId,
                role: targetReq.role,
                status: 'approved',
                approvedBy: profile.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await updateDoc(doc(db, 'users', targetReq.userId), {
              role: targetReq.role,
              updatedAt: serverTimestamp(),
            });
            if (targetReq.role === 'lecturer') {
              await setDoc(doc(db, 'lecturers', targetReq.userId), {
                uid: targetReq.userId,
                institutionId: targetReq.institutionId,
                grantedBy: profile.uid,
                createdAt: serverTimestamp(),
              });
            }
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `registrationRequests/${requestId}`);
      }
    }

    await writeAuditLog({
      action: approved ? 'APPROVE_REGISTRATION_REQUEST' : 'REJECT_REGISTRATION_REQUEST',
      targetId: requestId,
      targetName: targetReq?.fullName || 'Registration Request',
      institutionId: targetReq?.institutionId,
      previousValue: targetReq?.status || 'pending',
      updatedValue: nextStatus,
      result: 'success',
    });
  };

  const handleCreateInstitution = async (
    inst: Omit<Institution, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    const cleanCodeId = inst.code.toLowerCase().replace(/[^a-z0-9_-]/g, '') || `inst_${Date.now()}`;
    const newInst: Institution = {
      ...inst,
      id: cleanCodeId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setInstitutions((prev) => [...prev, newInst]);
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'institutions', newInst.id), {
          name: newInst.name,
          code: newInst.code,
          type: newInst.type,
          location: newInst.location,
          status: newInst.status,
          adminUids: newInst.adminUids,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `institutions/${newInst.id}`);
      }
    }
    await writeAuditLog({
      action: 'CREATE_INSTITUTION',
      targetId: newInst.id,
      targetName: newInst.name,
      institutionId: newInst.id,
      updatedValue: newInst.status,
    });
  };

  const handleUpdateInstitutionStatus = async (id: string, status: 'active' | 'suspended') => {
    setInstitutions((prev) =>
      prev.map((i) => (i.id === id || String(i.code) === id ? { ...i, status, updatedAt: new Date().toISOString() } : i))
    );
    const targetInst = institutions.find((i) => i.id === id || String(i.code) === id);
    if (profile && !profile.isDemo && firebaseUser && targetInst) {
      try {
        await updateDoc(doc(db, 'institutions', targetInst.id), {
          status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `institutions/${targetInst.id}`);
      }
    }
    await writeAuditLog({
      action: 'UPDATE_INSTITUTION_STATUS',
      targetId: id,
      targetName: targetInst?.name || id,
      institutionId: targetInst?.id,
      previousValue: targetInst?.status,
      updatedValue: status,
    });
  };

  const handleCreateClass = async (cls: Omit<AcademicClass, 'id' | 'createdAt'>) => {
    const id = `class_${Date.now()}`;
    const resolvedInst =
      normalizeInstitutionId(cls.institutionId) !== 'unclassified'
        ? normalizeInstitutionId(cls.institutionId)
        : activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : 'pbs';
    const newClass: AcademicClass = {
      ...cls,
      institutionId: resolvedInst,
      id,
      createdAt: new Date().toISOString(),
    };
    setClasses((prev) => [...prev, newClass]);
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'academicClasses', id), {
          institutionId: resolvedInst,
          name: newClass.name,
          programme: newClass.programme,
          semester: newClass.semester,
          lecturerUids: newClass.lecturerUids,
          studentUids: newClass.studentUids,
          capacity: newClass.capacity,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `academicClasses/${id}`);
      }
    }
    await writeAuditLog({
      action: 'CREATE_ACADEMIC_CLASS',
      targetId: id,
      targetName: newClass.name,
      institutionId: resolvedInst,
    });
  };

  const handleCreateSubject = async (sub: Omit<SubjectItem, 'id' | 'createdAt'>) => {
    const id = `sub_${Date.now()}`;
    const resolvedInst =
      normalizeInstitutionId(sub.institutionId) !== 'unclassified'
        ? normalizeInstitutionId(sub.institutionId)
        : activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : 'pbs';
    const newSub: SubjectItem = {
      ...sub,
      institutionId: resolvedInst,
      id,
      createdAt: new Date().toISOString(),
    };
    setSubjects((prev) => [...prev, newSub]);
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'subjects', id), {
          institutionId: resolvedInst,
          code: newSub.code,
          name: newSub.name,
          programme: newSub.programme,
          semester: newSub.semester,
          lecturerUid: newSub.lecturerUid,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `subjects/${id}`);
      }
    }
    await writeAuditLog({
      action: 'CREATE_SUBJECT',
      targetId: id,
      targetName: newSub.name,
      institutionId: resolvedInst,
    });
  };

  const handleSendAnnouncement = async (ann: Omit<AnnouncementItem, 'id' | 'createdAt'>) => {
    await handlePostAnnouncement(ann);
    await writeAuditLog({
      action: 'SEND_ANNOUNCEMENT',
      targetId: ann.targetScope,
      targetName: ann.title,
      institutionId: normalizeInstitutionId(ann.institutionId),
    });
  };

  const handleUpdateUserRoleStatus = async (
    uid: string,
    newRole: UserRole,
    statusAction: 'activate' | 'suspend'
  ) => {
    const targetUser = usersDirectory.find((u) => u.uid === uid);
    const targetInstId =
      (targetUser && resolveProfileInstitutionId(targetUser) !== 'unclassified'
        ? resolveProfileInstitutionId(targetUser)
        : activeInstitutionScopedId !== 'unclassified'
          ? activeInstitutionScopedId
          : 'pbs');
    const effectiveRole: UserRole = statusAction === 'suspend' ? 'student' : newRole;
    const memStatus = statusAction === 'suspend' ? 'rejected' : 'approved';

    if (profile && profile.uid === uid) {
      setProfile({ ...profile, role: effectiveRole });
    }
    setUsersDirectory((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, role: effectiveRole } : u))
    );
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        const memRef = doc(db, 'institutionMemberships', `${uid}_${targetInstId}`);
        const existingMem = await getDoc(memRef);
        if (existingMem.exists()) {
          await updateDoc(memRef, {
            role: effectiveRole,
            status: memStatus,
            approvedBy: profile.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(memRef, {
            uid,
            institutionId: targetInstId,
            role: effectiveRole,
            status: memStatus,
            approvedBy: profile.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await updateDoc(doc(db, 'users', uid), {
          role: effectiveRole,
          updatedAt: serverTimestamp(),
        });
        if (effectiveRole === 'lecturer' && statusAction === 'activate') {
          await setDoc(doc(db, 'lecturers', uid), {
            uid,
            institutionId: targetInstId,
            grantedBy: profile.uid,
            createdAt: serverTimestamp(),
          });
        } else {
          try {
            await deleteDoc(doc(db, 'lecturers', uid));
          } catch {
            // Ignore if legacy lecturers/{uid} grant does not exist
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }
    await writeAuditLog({
      action: 'UPDATE_USER_ROLE',
      targetId: uid,
      targetName: targetUser?.fullName || uid,
      institutionId: targetInstId,
      previousValue: targetUser?.role,
      updatedValue: `${effectiveRole}:${statusAction}`,
    });
  };

  const handleExportBackupSnapshot = () => {
    try {
      const snapshot = {
        exportedAt: new Date().toISOString(),
        schemaVersion: 'A2.3.2',
        exportedBy: profile?.uid || 'unknown',
        counts: {
          institutions: institutions.length,
          users: usersDirectory.length,
          classes: classes.length,
          subjects: subjects.length,
          registrationRequests: registrationRequests.length,
          auditLogs: auditLogs.length,
        },
        institutions,
        users: usersDirectory,
        classes,
        subjects,
        registrationRequests,
        auditLogs,
      };
      const serialized = JSON.stringify(snapshot, null, 2);
      const parsedCheck = JSON.parse(serialized);
      if (!parsedCheck || !parsedCheck.exportedAt) {
        setBackupNotice('Backup integrity check failed.');
        return;
      }
      const blob = new Blob([serialized], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `aerolearn-governance-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBackupNotice(
        `Verified JSON snapshot exported (${usersDirectory.length} users, ${auditLogs.length} audit logs).`
      );
      window.setTimeout(() => setBackupNotice(null), 5000);
    } catch {
      setBackupNotice('Failed to export JSON snapshot.');
    }
  };

  const handleCloseVerificationView = () => {
    setVerifyCertId(null);
    if (typeof window !== 'undefined' && window.location.search.includes('verifyCert')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  };

  if (verifyCertId) {
    return (
      <MotionConfig reducedMotion="user">
        <CertificateVerificationView
          certificateId={verifyCertId}
          activeCatalog={certificateReconciliation?.catalog}
          onClose={handleCloseVerificationView}
        />
        <OfflineIndicator />
      </MotionConfig>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0D111A] aero-blueprint-grid text-white flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-12 h-12 rounded-[var(--aero-radius-xl)] bg-[image:var(--aero-gradient-aerospace)] text-[#090D16] font-display font-bold flex items-center justify-center text-lg shadow-[var(--aero-shadow-glow-cyan)]">
            AE
          </div>
          <div className="space-y-1">
            <div className="font-display font-bold text-lg tracking-tight">AEROLEARN</div>
            <div className="text-xs text-sky-300/90">Initializing Academy Telemetry...</div>
          </div>
        </div>
      </div>
    );
  }

  if (pendingRegistration) {
    return (
      <>
        <CampusOnboardingView
          initialValues={pendingRegistration.initialValues}
          submitting={onboardingSubmitting}
          submitError={onboardingError}
          onComplete={handleCompleteOnboarding}
          onSignOut={handleLogout}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (!profile) {
    return (
      <>
        <LoginView
          onGoogleLogin={handleGoogleLogin}
          onEmailLogin={handleEmailLogin}
          onEmailRegister={handleEmailRegister}
          onPasswordReset={handlePasswordReset}
          onDemoLogin={handleDemoLogin}
          authLoading={authLoading}
          authError={authError}
        />
        <OfflineIndicator />
      </>
    );
  }

  const isRealAuthenticated = isProductionAuthenticatedUser(firebaseUser, profile);
  const isDemoMode = !isRealAuthenticated;

  const friendsCount = friendConnections.filter((c) => c.status === 'accepted').length;
  const pendingRequestsCount = friendConnections.filter(
    (c) => c.status === 'pending' && c.recipientId === profile.uid
  ).length;

  const isAdminUser =
    profile.role === 'super_admin' ||
    profile.role === 'institution_admin' ||
    profile.role === 'admin';

  type NavGroup = 'Academy Core' | '3D Labs & Sims' | 'Practice & AI' | 'Campus & Progress' | 'Governance';

  const navItems: {
    id: ViewId;
    label: string;
    group: NavGroup;
    icon: React.ReactNode;
    adminOnly?: boolean;
    count?: number;
    subtitle?: string;
    description?: string;
    bgImage?: string;
    accentTone?: AeroNavItemTone;
    visual?: React.ReactNode;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      group: 'Academy Core',
      icon: <LayoutDashboard className="w-4 h-4" />,
      subtitle: 'Command Centre',
      description: 'Academy telemetry, XP stats, and study streak progress.',
      accentTone: getSidebarCardDesign('dashboard')?.accentTone,
      visual: getSidebarCardDesign('dashboard')?.renderVisual(),
    },
    {
      id: 'powerplant-hub',
      label: 'Powerplant Missions',
      group: 'Academy Core',
      icon: <Flame className="w-4 h-4" />,
      subtitle: '7-Level Curriculum Spine',
      description: 'Progress through all 7 Aircraft Powerplant levels across notes, 3D labs, and exams.',
      accentTone: getSidebarCardDesign('powerplant-hub')?.accentTone,
      visual: getSidebarCardDesign('powerplant-hub')?.renderVisual(),
    },
    {
      id: 'chapter-notes',
      label: 'Chapter Notes',
      group: 'Academy Core',
      icon: <BookOpen className="w-4 h-4" />,
      subtitle: 'Curriculum & Theory',
      description: 'Comprehensive aviation modules, formulas, and study notes.',
      accentTone: getSidebarCardDesign('chapter-notes')?.accentTone,
      visual: getSidebarCardDesign('chapter-notes')?.renderVisual(),
    },
    {
      id: 'aircraft-hangar',
      label: 'Aircraft Hangar',
      group: '3D Labs & Sims',
      icon: <Plane className="w-4 h-4" />,
      subtitle: '360° Explorer',
      description: 'Discover, view and explore different aircraft through an interactive aviation experience.',
      bgImage: HANGAR_HERO_IMG,
      accentTone: getSidebarCardDesign('aircraft-hangar')?.accentTone,
      visual: getSidebarCardDesign('aircraft-hangar')?.renderVisual(),
    },
    {
      id: 'engine-lab',
      label: '3D Engine Lab',
      group: '3D Labs & Sims',
      icon: <Box className="w-4 h-4" />,
      subtitle: 'Turbofan CAD Explorer',
      description: 'Interactive exploded 3D engine components and gas generator.',
      bgImage: TURBOFAN_CUTAWAY_IMG,
      accentTone: getSidebarCardDesign('engine-lab')?.accentTone,
      visual: getSidebarCardDesign('engine-lab')?.renderVisual(),
    },
    {
      id: 'repair-bay',
      label: '3D Repair Bay',
      group: '3D Labs & Sims',
      icon: <Wrench className="w-4 h-4" />,
      subtitle: 'Technician Bay',
      description: 'Step-by-step technician repair procedures and torque specs.',
      bgImage: INSPECT_FAN_FOD_IMG,
      accentTone: getSidebarCardDesign('repair-bay')?.accentTone,
      visual: getSidebarCardDesign('repair-bay')?.renderVisual(),
    },
    {
      id: 'engine-inspection',
      label: 'Engine Inspection',
      group: '3D Labs & Sims',
      icon: <SearchCheck className="w-4 h-4" />,
      subtitle: 'Thermal & FOD Audit',
      description: 'Examine turbine blades for thermal stress and foreign object damage.',
      bgImage: INSPECT_TURBINE_THERMAL_IMG,
      accentTone: getSidebarCardDesign('engine-inspection')?.accentTone,
      visual: getSidebarCardDesign('engine-inspection')?.renderVisual(),
    },
    {
      id: 'problem-solving',
      label: 'Problem Solving',
      group: 'Practice & AI',
      icon: <Calculator className="w-4 h-4" />,
      subtitle: 'Engineering Math',
      description: 'Calculations for thrust, fuel flow, and atmospheric performance.',
      accentTone: getSidebarCardDesign('problem-solving')?.accentTone,
      visual: getSidebarCardDesign('problem-solving')?.renderVisual(),
    },

    {
      id: 'ai-assistant',
      label: 'AI Study Assistant',
      group: 'Practice & AI',
      icon: <Sparkles className="w-4 h-4" />,
      subtitle: 'Generative Tutor',
      description: 'Ask aviation engineering questions and get expert explanations.',
      accentTone: getSidebarCardDesign('ai-assistant')?.accentTone,
      visual: getSidebarCardDesign('ai-assistant')?.renderVisual(),
    },
    {
      id: 'leaderboard',
      label: 'Leaderboard',
      group: 'Campus & Progress',
      icon: <Trophy className="w-4 h-4" />,
      subtitle: 'Rankings & XP',
      description: 'Compare academy XP standings and cohort achievements.',
      accentTone: getSidebarCardDesign('leaderboard')?.accentTone,
      visual: getSidebarCardDesign('leaderboard')?.renderVisual(),
    },
    {
      id: 'friends',
      label: 'Campus Chat',
      group: 'Campus & Progress',
      icon: <Users className="w-4 h-4" />,
      count: pendingRequestsCount,
      subtitle: 'Peer Connections',
      description: 'Connect with aviation students and IPTA peers across Malaysia.',
      accentTone: getSidebarCardDesign('friends')?.accentTone,
      visual: getSidebarCardDesign('friends')?.renderVisual(),
    },
    {
      id: 'forum',
      label: 'Discussion Forum',
      group: 'Campus & Progress',
      icon: <MessageSquare className="w-4 h-4" />,
      subtitle: 'Community',
      description: 'Discuss propulsion systems, aerodynamics, and maintenance.',
      accentTone: getSidebarCardDesign('forum')?.accentTone,
      visual: getSidebarCardDesign('forum')?.renderVisual(),
    },
    {
      id: 'certificates',
      label: 'Certificates',
      group: 'Campus & Progress',
      icon: <Award className="w-4 h-4" />,
      subtitle: 'Verifiable Credentials',
      description: 'View and download professional aviation completion certificates.',
      accentTone: getSidebarCardDesign('certificates')?.accentTone,
      visual: getSidebarCardDesign('certificates')?.renderVisual(),
    },
    {
      id: 'my-progress',
      label: 'My Progress',
      group: 'Campus & Progress',
      icon: <TrendingUp className="w-4 h-4" />,
      subtitle: 'Analytics & Mastery',
      description: 'Track chapter completion, quiz accuracy, and study hours.',
      accentTone: getSidebarCardDesign('my-progress')?.accentTone,
      visual: getSidebarCardDesign('my-progress')?.renderVisual(),
    },
    {
      id: 'settings',
      label: 'Settings',
      group: 'Campus & Progress',
      icon: <Settings className="w-4 h-4" />,
      subtitle: 'Preferences',
      description: 'Configure audio, sound effects, PWA install, and account settings.',
      accentTone: getSidebarCardDesign('settings')?.accentTone,
      visual: getSidebarCardDesign('settings')?.renderVisual(),
    },
    {
      id: 'admin-portal',
      label: 'Admin Portal',
      group: 'Governance',
      icon: <ShieldCheck className="w-4 h-4" />,
      adminOnly: true,
      subtitle: 'Management',
      description: 'Manage institutional users, roles, and curriculum content.',
      accentTone: getSidebarCardDesign('admin-portal')?.accentTone,
      visual: getSidebarCardDesign('admin-portal')?.renderVisual(),
    },
    {
      id: 'admin-panel',
      label: 'Admin Content Panel',
      group: 'Governance',
      icon: <ShieldCheck className="w-4 h-4" />,
      adminOnly: true,
      subtitle: 'Curriculum Editor',
      description: 'Manage curriculum chapters, quizzes, and problem sets.',
      accentTone: getSidebarCardDesign('admin-panel')?.accentTone,
      visual: getSidebarCardDesign('admin-panel')?.renderVisual(),
    },
  ];

  const visibleNavItems = navItems.filter((item) => {
    if (!item.adminOnly) return true;
    return isAdminUser;
  });

  const navGroups: NavGroup[] = [
    'Academy Core',
    '3D Labs & Sims',
    'Practice & AI',
    'Campus & Progress',
    'Governance',
  ];

  const activeNavLabel =
    activeView === 'cycle-builder'
      ? 'Level 01 · Cycle Builder'
      : activeView === 'build-the-engine'
        ? 'Level 02 · Build the Engine'
        : activeView === 'oil-journey'
          ? 'Level 03 · Oil Journey'
          : activeView === 'start-up-simulator'
            ? 'Level 04 · Start-Up Simulator'
            : activeView === 'engine-type-sorter'
              ? 'Level 05 · Engine Type Sorter'
              : activeView === 'fire-emergency-mission'
                ? 'Level 06 · Fire Emergency Mission'
                : activeView === 'fault-detective'
                  ? 'Level 07 · Fault Detective'
                  : navItems.find((item) => item.id === activeView)?.label || activeView.replace(/-/g, ' ');

  const unreadCount = notifications.filter((n) => n.unread).length;
  const userInitials = profile.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'AE';

  const activeSectionTheme =
    activeView === 'aircraft-hangar' && hangarExplorerOpen
      ? 'explorer'
      : mapViewToSectionTheme(activeView);
  const currentAchievementEvent: AchievementUnlockEventData | null =
    achievementQueue.length > 0
      ? {
          ...achievementQueue[0],
          additionalCount: achievementQueue.length > 1 ? achievementQueue.length - 1 : 0,
        }
      : null;

  return (
    <MotionConfig reducedMotion="user">
    <div
      data-aero-section={activeSectionTheme}
      className="min-h-screen bg-[var(--aero-bg)] text-[var(--aero-text-primary)] flex transition-colors duration-300"
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 bg-[#10141E] text-slate-300 flex-col justify-between shrink-0 border-r border-[#222B3E] sticky top-0 h-screen">
        <div className="flex flex-col min-h-0 flex-1">
          <div className="px-5 py-4 border-b border-[#222B3E] flex items-center gap-3 shrink-0">
            <div className="w-9 h-9 rounded-[var(--aero-radius-lg)] bg-[image:var(--aero-gradient-aerospace)] text-[#090D16] font-display font-bold flex items-center justify-center text-sm shadow-[var(--aero-shadow-glow-cyan)] shrink-0">
              AE
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-white text-base tracking-tight truncate">
                AEROLEARN
              </div>
              <div className="text-[11px] text-sky-300/90 truncate">Engineering Academy</div>
            </div>
          </div>

          <nav aria-label="Academy navigation" className="p-3 space-y-4 overflow-y-auto flex-1">
            {navGroups.map((group) => {
              const items = visibleNavItems.filter((item) => item.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group} className="space-y-1">
                  <div className="px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-300">
                    {group}
                  </div>
                  <div className="space-y-1.5">
                    {items.map((item) => (
                      <AeroNavItem
                        key={item.id}
                        label={item.label}
                        icon={item.icon}
                        subtitle={item.subtitle}
                        description={item.description}
                        bgImage={item.bgImage}
                        visual={item.visual}
                        accentTone={item.accentTone}
                        active={activeView === item.id}
                        count={item.count}
                        onClick={() => {
                          if (item.id === 'friends') setFriendsInitialTab('same-ipta');
                          if (item.id === 'problem-solving') setProblemInitCat('All');
                          if (item.id === 'engine-lab') setEngineLabInitId(undefined);
                          if (item.id === 'engine-inspection') setInspectionInitScenarioId(undefined);
                          setActiveView(item.id);
                        }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[#222B3E] bg-[#0B0E17]/65 space-y-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[var(--aero-radius-md)] bg-[#1A2233] border border-[#2C3952] text-sky-300 font-display font-semibold text-xs flex items-center justify-center shrink-0">
              {userInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{profile.fullName}</div>
              <div className="text-[11px] text-slate-300 font-mono truncate">
                {profile.studentId} · {profile.role}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-9 inline-flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium bg-white/10 hover:bg-white/15 text-slate-200 hover:text-white rounded-[var(--aero-radius-md)] aero-transition aero-focus-ring cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16, ease: AERO_MOTION.easings.settle }}
              className="fixed inset-0 bg-[#090D16]/75 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22, ease: AERO_MOTION.easings.settle }}
              className="relative w-72 max-w-[85vw] bg-[#10141E] text-white h-full flex flex-col justify-between p-4 overflow-y-auto border-r border-[#222B3E] shadow-[var(--aero-shadow-lg)]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-[#222B3E]">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-[var(--aero-radius-md)] bg-[image:var(--aero-gradient-aerospace)] text-[#090D16] font-display font-bold flex items-center justify-center text-xs">
                      AE
                    </div>
                    <span className="font-display font-bold text-base tracking-tight">AEROLEARN</span>
                  </div>
                  <AeroIconButton
                    label="Close navigation"
                    variant="navy"
                    size="sm"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <X className="w-4 h-4" />
                  </AeroIconButton>
                </div>

                <nav aria-label="Mobile drawer navigation" className="space-y-4">
                  {navGroups.map((group) => {
                    const items = visibleNavItems.filter((item) => item.group === group);
                    if (items.length === 0) return null;
                    return (
                      <div key={group} className="space-y-1">
                        <div className="px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-300">
                          {group}
                        </div>
                        <div className="space-y-1.5">
                          {items.map((item) => (
                            <AeroNavItem
                              key={item.id}
                              label={item.label}
                              icon={item.icon}
                              subtitle={item.subtitle}
                              description={item.description}
                              bgImage={item.bgImage}
                              visual={item.visual}
                              accentTone={item.accentTone}
                              active={activeView === item.id}
                              count={item.count}
                              onClick={() => {
                                if (item.id === 'friends') setFriendsInitialTab('same-ipta');
                                if (item.id === 'problem-solving') setProblemInitCat('All');
                                if (item.id === 'engine-lab') setEngineLabInitId(undefined);
                                if (item.id === 'engine-inspection') setInspectionInitScenarioId(undefined);
                                setActiveView(item.id);
                                setMobileMenuOpen(false);
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 mt-6 border-t border-[#222B3E] space-y-2.5">
                <div className="text-xs px-1">
                  <div className="font-semibold text-white truncate">{profile.fullName}</div>
                  <div className="text-[11px] text-slate-300 font-mono tabular-nums truncate">
                    {profile.studentId}
                    {gamificationSnapshot ? ` · Lv ${gamificationSnapshot.levelInfo.level}` : ''} ·{' '}
                    {(gamificationSnapshot?.totalXp ?? currentUserStats.xp).toLocaleString()} XP
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full min-h-10 py-2 bg-white/10 hover:bg-white/15 rounded-[var(--aero-radius-md)] text-xs font-medium flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-[var(--aero-glass-bg)] backdrop-blur-md border-b border-[var(--aero-border)] px-2.5 sm:px-5 lg:px-8 py-3 safe-top mobile-landscape-header flex items-center justify-between gap-1.5 sm:gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
            <AeroIconButton
              label="Open navigation"
              variant="secondary"
              size="sm"
              className="lg:hidden !w-7 !h-7 sm:!w-9 sm:!h-9 shrink-0"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="w-4 h-4" />
            </AeroIconButton>

            <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-[var(--aero-text-muted)] min-w-0 truncate">
              <span className="font-display font-semibold text-[var(--aero-text-primary)] tracking-tight truncate">
                AEROLEARN
              </span>
              <span aria-hidden="true" className="hidden sm:inline">/</span>
              <span className="hidden sm:inline font-medium text-[var(--aero-text-secondary)] truncate">
                {activeNavLabel}
              </span>
            </div>

            {profile.isDemo && (
              <AeroStatusBadge
                tone="warning"
                label="Sample Demo Mode"
                className="hidden sm:inline-flex"
              />
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-2.5 shrink-0 relative">
            <PWAInstallButton variant="header" />

            <button
              type="button"
              onClick={() => setActiveView('my-progress')}
              aria-label={`Student Level ${gamificationSnapshot?.levelInfo.level ?? 1} and ${(gamificationSnapshot?.totalXp ?? currentUserStats.xp).toLocaleString()} XP — open My Progress`}
              className="flex md:hidden items-center gap-1 px-1.5 py-1 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-[10px] font-mono tabular-nums text-[var(--aero-text-primary)] whitespace-nowrap shrink-0 cursor-pointer hover:border-[var(--aero-secondary)] aero-transition aero-focus-ring"
            >
              <span className="text-[var(--aero-accent-text)] font-semibold">
                Lv {gamificationSnapshot?.levelInfo.level ?? 1}
              </span>
              <span className="text-[var(--aero-text-muted)]" aria-hidden="true">·</span>
              <span>
                {(gamificationSnapshot?.totalXp ?? currentUserStats.xp).toLocaleString()} XP
              </span>
            </button>

            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs font-mono tabular-nums text-[var(--aero-text-primary)]">
              {gamificationSnapshot && (
                <>
                  <span className="text-[var(--aero-accent-text)] font-semibold">
                    Lv {gamificationSnapshot.levelInfo.level}
                  </span>
                  <span className="text-[var(--aero-text-muted)]" aria-hidden="true">·</span>
                </>
              )}
              <span>
                <AeroAnimatedNumber value={gamificationSnapshot?.totalXp ?? currentUserStats.xp} /> XP
              </span>
              <span className="text-[var(--aero-text-muted)]" aria-hidden="true">·</span>
              <span className="text-[var(--aero-accent-text)] font-semibold">Rank #{myRank}</span>
            </div>

            <AeroIconButton
              label={audioMuted ? 'Unmute all AeroLearn audio' : 'Mute all AeroLearn audio'}
              variant="secondary"
              size="sm"
              className="!w-7 !h-7 sm:!w-9 sm:!h-9"
              onClick={() => {
                const nextPrefs = aeroAudio.toggleMute();
                if (!nextPrefs.muted) {
                  aeroAudio.playUiSound('click');
                }
              }}
            >
              {audioMuted ? (
                <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-500" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--aero-secondary)]" />
              )}
            </AeroIconButton>

            <AeroIconButton
              label="Audio & Hangar Sound Settings"
              variant="secondary"
              size="sm"
              className="!w-7 !h-7 sm:!w-9 sm:!h-9"
              onClick={() => {
                aeroAudio.playUiSound('click');
                setAudioSettingsOpen(true);
              }}
            >
              <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--aero-text-secondary)]" />
            </AeroIconButton>

            <AeroIconButton
              label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark cockpit theme'}
              variant="secondary"
              size="sm"
              className="!w-7 !h-7 sm:!w-9 sm:!h-9"
              onClick={handleToggleTheme}
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              )}
            </AeroIconButton>

            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((o) => {
                  const next = !o;
                  aeroAudio.playUiSound(next ? 'modalOpen' : 'click');
                  return next;
                });
                setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
              }}
              className="relative w-7 h-7 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-text-secondary)] hover:bg-[var(--aero-surface-subtle)] hover:text-[var(--aero-text-primary)] aero-transition aero-focus-ring cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--aero-highlight)] text-[#06101E] text-[10px] font-bold font-mono tabular-nums flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <AnimatePresence>
              {notificationsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: AERO_MOTION.easings.settle }}
                  className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] z-40"
                >
                  <AeroPanel
                    variant="elevated"
                    padding="compact"
                    className="space-y-3 shadow-[var(--aero-shadow-lg)]"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[var(--aero-text-primary)]">
                      <span>Notification Centre</span>
                      <AeroButton
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          aeroAudio.playUiSound('click');
                          setNotificationsOpen(false);
                        }}
                      >
                        Close
                      </AeroButton>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            aeroAudio.playUiSound(n.targetView ? 'nav' : 'click');
                            if (n.targetView) setActiveView(n.targetView);
                            setNotificationsOpen(false);
                          }}
                          className="w-full text-left p-2.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] hover:bg-[var(--aero-info-soft)] border border-[var(--aero-border)] text-xs aero-transition cursor-pointer"
                        >
                          <div className="font-semibold text-[var(--aero-text-primary)]">{n.title}</div>
                          <div className="text-[var(--aero-text-muted)] mt-0.5 leading-relaxed">
                            {n.detail}
                          </div>
                        </button>
                      ))}
                    </div>
                  </AeroPanel>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-5 lg:p-8 pb-24 lg:pb-8 mobile-landscape-main max-w-[1440px] w-full mx-auto">
          <AeroViewTransition viewKey={activeView}>
          {activeView === 'dashboard' && (
            <DashboardView
              profile={profile}
              chapters={allChapters}
              quizzes={allQuizzes}
              quizAttempts={quizAttempts}
              problemAttempts={problemAttempts}
              inspectionReports={inspectionReports}
              leaderboardRank={myRank}
              friendsCount={friendsCount}
              pendingRequestsCount={pendingRequestsCount}
              checkedInToday={checkedInToday}
              onLogDailyStudy={handleLogDailyStudy}
              onNavigate={(view) => {
                if (view === 'friends') setFriendsInitialTab('same-ipta');
                setActiveView(view);
              }}
              onOpenChapter={(id) => {
                setActiveChapterId(id);
                setActiveView('chapter-notes');
              }}
              careerRank={careerRankEvaluation}
              gamification={gamificationSnapshot}
              onClaimChallenge={handleClaimChallenge}
              recentXpDelta={recentXpDelta}
              certificateCatalog={certificateReconciliation?.catalog ?? []}
              onPreviewCertificate={setPreviewCertificate}
            />
          )}

          {activeView === 'powerplant-hub' && (
            <PowerplantHubView
              profile={profile}
              chapters={allChapters}
              quizAttempts={quizAttempts}
              problemAttempts={problemAttempts}
              inspectionReports={inspectionReports}
              powerplantGameRecords={gamificationLedger.powerplantGameRecords}
              onNavigate={(view) => setActiveView(view)}
              onOpenChapter={(chapterId) => {
                setActiveChapterId(chapterId);
                setActiveView('chapter-notes');
              }}
              onOpenEngineLab={(engineId) => {
                setEngineLabInitId(engineId);
                setActiveView('engine-lab');
              }}
              onOpenRepairBay={() => setActiveView('repair-bay')}
              onOpenInspection={(scenarioId) => {
                setInspectionInitScenarioId(scenarioId);
                setActiveView('engine-inspection');
              }}
              onOpenProblems={(cat) => {
                setProblemInitCat(cat || 'All');
                setActiveView('problem-solving');
              }}
              onOpenQuizzes={() => setActiveView('quiz-centre')}
              onOpenHangar={() => setActiveView('aircraft-hangar')}
            />
          )}

          {activeView === 'cycle-builder' && (
            <CycleBuilderGameView
              existingRecord={gamificationLedger.powerplantGameRecords?.['cycle-builder']}
              onCompleteGame={handleCompletePowerplantGame}
              onBackToHub={() => setActiveView('powerplant-hub')}
              onOpenChapter={(chapterId) => {
                setActiveChapterId(chapterId);
                setActiveView('chapter-notes');
              }}
            />
          )}

          {activeView === 'build-the-engine' && (
            <BuildEngineGameView
              existingRecord={gamificationLedger.powerplantGameRecords?.['build-the-engine']}
              onCompleteGame={handleCompletePowerplantGame}
              onBackToHub={() => setActiveView('powerplant-hub')}
              onOpenChapter={(chapterId) => {
                setActiveChapterId(chapterId);
                setActiveView('chapter-notes');
              }}
            />
          )}

          {activeView === 'oil-journey' && (
            <OilJourneyGameView
              existingRecord={gamificationLedger.powerplantGameRecords?.['oil-journey']}
              onCompleteGame={handleCompletePowerplantGame}
              onBackToHub={() => setActiveView('powerplant-hub')}
              onOpenChapter={(chapterId) => {
                setActiveChapterId(chapterId);
                setActiveView('chapter-notes');
              }}
            />
          )}

          {activeView === 'start-up-simulator' && (
            <StartUpSimulatorGameView
              existingRecord={gamificationLedger.powerplantGameRecords?.['start-up-simulator']}
              onCompleteGame={handleCompletePowerplantGame}
              onBackToHub={() => setActiveView('powerplant-hub')}
              onOpenChapter={(chapterId) => {
                setActiveChapterId(chapterId);
                setActiveView('chapter-notes');
              }}
            />
          )}

          {activeView === 'engine-type-sorter' && (
            <EngineTypeSorterGameView
              existingRecord={gamificationLedger.powerplantGameRecords?.['engine-type-sorter']}
              onCompleteGame={handleCompletePowerplantGame}
              onBackToHub={() => setActiveView('powerplant-hub')}
              onOpenChapter={(chapterId) => {
                setActiveChapterId(chapterId);
                setActiveView('chapter-notes');
              }}
              onOpenEngineLab={(engineId) => {
                setEngineLabInitId(engineId);
                setActiveView('engine-lab');
              }}
            />
          )}

          {activeView === 'fire-emergency-mission' && (
            <FireEmergencyGameView
              existingRecord={gamificationLedger.powerplantGameRecords?.['fire-emergency-mission']}
              onCompleteGame={handleCompletePowerplantGame}
              onBackToHub={() => setActiveView('powerplant-hub')}
              onOpenChapter={(chapterId) => {
                setActiveChapterId(chapterId);
                setActiveView('chapter-notes');
              }}
            />
          )}

          {activeView === 'fault-detective' && (
            <FaultDetectiveGameView
              existingRecord={gamificationLedger.powerplantGameRecords?.['fault-detective']}
              onCompleteGame={handleCompletePowerplantGame}
              onBackToHub={() => setActiveView('powerplant-hub')}
              onOpenChapter={(chapterId) => {
                setActiveChapterId(chapterId);
                setActiveView('chapter-notes');
              }}
              onOpenInspection={(scenarioId) => {
                setInspectionInitScenarioId(scenarioId);
                setActiveView('engine-inspection');
              }}
              onOpenRepairBay={() => setActiveView('repair-bay')}
              onOpenEngineLab={(engineId) => {
                setEngineLabInitId(engineId);
                setActiveView('engine-lab');
              }}
              onOpenStartUpSimulator={() => setActiveView('start-up-simulator')}
              onOpenVariableLab={() => setActiveView('dashboard')}
            />
          )}

          {activeView === 'chapter-notes' && (
            <ChapterNotesView
              chapters={allChapters}
              activeChapterId={activeChapterId}
              onSelectChapter={setActiveChapterId}
              completedChapters={profile.completedChapters}
              bookmarkedNotes={profile.bookmarkedNotes}
              onToggleComplete={handleToggleChapterComplete}
              onToggleBookmark={handleToggleBookmarkNote}
              quizzes={allQuizzes}
              quizAttempts={quizAttempts}
              onRecordQuizAttempt={handleRecordQuizAttempt}
              onOpenWeaknessAnalysis={() => setActiveView('weakness-analysis')}
              onOpenFlashcards={() => setActiveView('flashcards-glossary')}
              onOpenStudyPlanner={() => setActiveView('study-planner')}
              onOpenPowerplantHub={() => setActiveView('powerplant-hub')}
            />
          )}

          {activeView === 'aircraft-hangar' && (
            <AircraftHangarView
              onOpenEngineLab={() => setActiveView('engine-lab')}
              onOpenRepairBay={() => setActiveView('repair-bay')}
              onExplorerActiveChange={setHangarExplorerOpen}
            />
          )}

          {activeView === 'engine-lab' && (
            <EngineLabView
              bookmarkedComponents={profile.bookmarkedComponents}
              onToggleBookmarkComponent={handleToggleBookmarkComp}
              onAwardLabXp={(label) => pushNotification('3D Engine Lab Mastery', label, 'engine-lab')}
              initialEngineId={engineLabInitId}
            />
          )}

          {activeView === 'problem-solving' && (
            <ProblemSolvingView
              problemAttempts={problemAttempts}
              initialCategory={problemInitCat}
              onRecordAttempt={handleRecordProblemAttempt}
            />
          )}

          {activeView === 'quiz-centre' && (
            <QuizCentreView
              quizzes={allQuizzes}
              quizAttempts={quizAttempts}
              onRecordQuizAttempt={handleRecordQuizAttempt}
              onOpenWeaknessAnalysis={() => setActiveView('weakness-analysis')}
            />
          )}

          {activeView === 'engine-inspection' && (
            <InspectionSimulatorView
              studentName={profile.fullName}
              reports={inspectionReports}
              onSubmitReport={handleSubmitInspectionReport}
              onOpenRepairBay={() => setActiveView('repair-bay')}
              initialScenarioId={inspectionInitScenarioId}
            />
          )}

          {activeView === 'repair-bay' && (
            <RepairBayView
              studentName={profile.fullName}
              userId={profile.uid}
              isDemoMode={isDemoMode}
              reports={inspectionReports}
              onSubmitReport={handleSubmitInspectionReport}
            />
          )}

          {activeView === 'weakness-analysis' && (
            <WeaknessAnalysisView
              studentName={profile.fullName}
              quizAttempts={quizAttempts}
              problemAttempts={problemAttempts}
              chapters={allChapters}
              isDemoMode={isDemoMode}
              onGetAuthToken={getCurrentIdToken}
              onOpenChapter={(id) => {
                setActiveChapterId(id);
                setActiveView('chapter-notes');
              }}
              onOpenProblems={(cat) => {
                setProblemInitCat(cat || 'All');
                setActiveView('problem-solving');
              }}
              onOpenQuizzes={() => setActiveView('quiz-centre')}
              claimedRemedialKeys={(gamificationLedger.remedialExerciseRecords || []).map((r) => r.key)}
              onAwardRemedialXp={handleAwardRemedialXp}
            />
          )}

          {activeView === 'leaderboard' && (
            <LeaderboardView
              rankedEntries={rankedLeaderboard}
              currentUserId={profile.uid}
              currentUniversity={profile.university}
              currentCourse={profile.course}
              connections={friendConnections}
              timeframe={leaderboardTimeframe}
              onChangeTimeframe={setLeaderboardTimeframe}
              onQuickConnect={(peer) =>
                handleSendFriendRequest(peer, 'Hi from the AEROLEARN Leaderboard!')
              }
              isDemoMode={isDemoMode}
              currentUserCareerRank={careerRankEvaluation}
            />
          )}

          {activeView === 'friends' && (
            <FriendsIptaView
              profile={profile}
              peers={rankedLeaderboard}
              connections={friendConnections}
              messages={directMessages}
              initialTab={friendsInitialTab}
              onSendRequest={handleSendFriendRequest}
              onRespondRequest={handleRespondFriendRequest}
              onUpdateStudyNote={handleUpdateFriendNote}
              onRemoveConnection={handleRemoveFriendConnection}
              onSendDirectMessage={handleSendDirectMessage}
              onOpenSettings={() => setActiveView('settings')}
            />
          )}

          {activeView === 'ai-assistant' && (
            <AiAssistantView
              chapters={allChapters}
              isDemoMode={isDemoMode}
              onGetAuthToken={getCurrentIdToken}
            />
          )}

          {activeView === 'certificates' && (
            <CertificateGalleryView
              catalog={certificateReconciliation?.catalog ?? []}
              onOpenVerificationPreview={(certId) => setVerifyCertId(certId)}
            />
          )}

          {activeView === 'my-progress' && (
            <ProgressAnalyticsView
              profile={profile}
              chapters={allChapters}
              quizAttempts={quizAttempts}
              problemAttempts={problemAttempts}
              inspectionReports={inspectionReports}
              onOpenChapter={(id) => {
                setActiveChapterId(id);
                setActiveView('chapter-notes');
              }}
              onOpenWeaknessAnalysis={() => setActiveView('weakness-analysis')}
              onOpenAiTutor={() => setActiveView('ai-assistant')}
              careerRank={careerRankEvaluation}
              gamification={gamificationSnapshot}
              onClaimChallenge={handleClaimChallenge}
              onNavigate={(view) => setActiveView(view)}
              recentXpDelta={recentXpDelta}
              certificateCatalog={certificateReconciliation?.catalog ?? []}
              onPreviewCertificate={setPreviewCertificate}
            />
          )}

          {(activeView === 'study-planner' ||
            activeView === 'flashcards-glossary' ||
            activeView === 'forum' ||
            activeView === 'settings') && (
            <StudyToolsView
              mode={activeView}
              profile={profile}
              plannerTasks={plannerTasks}
              forumPosts={forumPosts}
              onAddTask={handleAddPlannerTask}
              onToggleTask={handleTogglePlannerTask}
              onDeleteTask={handleDeletePlannerTask}
              onAddForumPost={handleAddForumPost}
              onUpdateProfile={handleUpdateProfile}
              onRequestProfileChange={handleRequestProfileChange}
              onRequestRoleAccess={handleRequestRoleAccess}
              pendingChangeRequests={registrationRequests.filter((r) => r.userId === profile.uid)}
              careerRank={careerRankEvaluation}
              themeMode={themeMode}
              onChangeThemeMode={setThemeMode}
              onOpenAudioSettings={() => setAudioSettingsOpen(true)}
            />
          )}

          {activeView === 'admin-panel' && isAdminUser && (
            <AdminLecturerPanel
              role={profile.role}
              isDemoMode={isDemoMode}
              chapters={allChapters}
              quizzes={allQuizzes}
              leaderboardEntries={rankedLeaderboard}
              inspectionReports={inspectionReports}
              onAddChapter={handleAddChapter}
              onAddQuiz={handleAddQuiz}
            />
          )}

          {activeView === 'admin-portal' &&
            (profile.role === 'super_admin' ||
              profile.role === 'institution_admin' ||
              profile.role === 'admin') && (
              <AdminPortalView
                currentUser={profile}
                institutions={institutions}
                classes={classes}
                subjects={subjects}
                registrationRequests={registrationRequests}
                announcements={announcements}
                auditLogs={auditLogs}
                students={usersDirectory.filter((u) => u.role === 'student')}
                lecturers={usersDirectory.filter((u) => u.role === 'lecturer')}
                institutionScopedId={activeInstitutionScopedId}
                memberships={memberships}
                activeMembershipId={activeMembershipId}
                onSelectMembership={setActiveMembershipId}
                onExportBackupSnapshot={handleExportBackupSnapshot}
                backupNotice={backupNotice}
                onApproveRequest={handleApproveRequest}
                onCreateInstitution={handleCreateInstitution}
                onUpdateInstitutionStatus={handleUpdateInstitutionStatus}
                onCreateClass={handleCreateClass}
                onCreateSubject={handleCreateSubject}
                onSendAnnouncement={handleSendAnnouncement}
                onUpdateUserRoleStatus={handleUpdateUserRoleStatus}
              />
            )}
          </AeroViewTransition>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar / Horizontal Left Rail (iPhone & Android One-Thumb Navigation) */}
      <nav
        aria-label="Mobile navigation"
        className={`lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#10141E]/95 backdrop-blur-md border-t border-[#222B3E] safe-bottom mobile-landscape-rail mobile-nav-transition ${
          isBottomNavVisible ? 'mobile-nav-visible' : 'mobile-nav-hidden'
        }`}
      >
        <div className="grid grid-cols-5 h-16 mobile-landscape-rail-grid">
          {(
            [
              { id: 'dashboard', label: 'Home', icon: <LayoutDashboard className="w-4 h-4" /> },
              { id: 'chapter-notes', label: 'Notes', icon: <BookOpen className="w-4 h-4" /> },
              { id: 'engine-lab', label: '3D Lab', icon: <Box className="w-4 h-4" /> },
              { id: 'repair-bay', label: 'Repair', icon: <Wrench className="w-4 h-4" /> },
              { id: 'friends', label: 'Chat', icon: <Users className="w-4 h-4" /> },
            ] as const
          ).map((tab) => (
            <AeroNavItem
              key={tab.id}
              variant="mobile"
              label={tab.label}
              icon={tab.icon}
              active={activeView === tab.id}
              onClick={() => {
                if (tab.id === 'friends') setFriendsInitialTab('same-ipta');
                setActiveView(tab.id);
              }}
            />
          ))}
        </div>
      </nav>

      <XpGainToast feedback={xpFeedback} onDismiss={() => setXpFeedback(null)} />
      <AchievementUnlockModal
        event={currentAchievementEvent}
        onClose={() => {
          aeroAudio.playUiSound('click');
          setAchievementQueue((prev) => prev.slice(1));
        }}
        onViewCertificates={() => setActiveView('certificates')}
      />
      <LevelUpCelebrationModal
        event={levelUpEvent}
        onClose={() => setLevelUpEvent(null)}
        onViewProgress={() => setActiveView('my-progress')}
      />
      <CertificatePreviewModal
        item={previewCertificate}
        onClose={() => setPreviewCertificate(null)}
        onOpenVerificationPreview={(certId) => {
          setPreviewCertificate(null);
          setVerifyCertId(certId);
        }}
      />
      <AudioSettingsModal
        isOpen={audioSettingsOpen}
        onClose={() => setAudioSettingsOpen(false)}
      />
      <OfflineIndicator />
    </div>
    </MotionConfig>
  );
}
