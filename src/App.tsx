import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Bell,
  BookOpen,
  Box,
  Calculator,
  Calendar,
  ClipboardCheck,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  SearchCheck,
  Settings,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './lib/firebase';
import {
  CHAPTERS,
  INITIAL_DEMO_CONNECTIONS,
  INITIAL_DEMO_MESSAGES,
  INITIAL_FORUM_POSTS,
  LECTURER_CONTACTS,
  MALAYSIAN_IPTA_UNIVERSITIES,
  QUIZ_SETS,
  SAMPLE_DEMO_PROBLEM_ATTEMPTS,
  SAMPLE_DEMO_QUIZ_ATTEMPTS,
  SAMPLE_LEADERBOARD,
} from './data/curriculum';
import { buildRankedLeaderboard, computeUserStats, STREAK_MILESTONES } from './lib/analytics';
import {
  Chapter,
  DirectMessage,
  ForumPost,
  FriendConnection,
  InspectionReport,
  LeaderboardEntry,
  NotificationItem,
  PlannerTask,
  ProblemAttempt,
  QuizAttempt,
  QuizSet,
  UserProfile,
  UserRole,
  ViewId,
} from './types/aerolearn';
import { LoginOnboardingSelection, LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { ChapterNotesView } from './components/ChapterNotesView';
import { EngineLabView } from './components/EngineLabView';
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
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [activeChapterId, setActiveChapterId] = useState<string>(CHAPTERS[0].id);
  const [problemInitCat, setProblemInitCat] = useState<string>('All');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [leaderboardTimeframe, setLeaderboardTimeframe] = useState<
    'global' | 'weekly' | 'monthly'
  >('global');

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
    'same-ipta' | 'all-ipta' | 'friends' | 'requests' | 'lecturer'
  >('same-ipta');
  const pendingOnboardingRef = useRef<LoginOnboardingSelection | null>(null);
  const [forumPosts, setForumPosts] = useState<ForumPost[]>(INITIAL_FORUM_POSTS);
  const [plannerTasks, setPlannerTasks] = useState<PlannerTask[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([
    {
      id: 'n-1',
      title: 'Weakness Analysis Ready',
      detail: 'AI diagnostic tracking is linked to your quiz and problem-solving attempts.',
      timeLabel: 'Today',
      unread: true,
      targetView: 'weakness-analysis',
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

  // Listen to Firebase Auth State
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);

        let resolvedRole: UserRole = 'student';
        if (user.email === 'aliffgamerr@gmail.com' && user.emailVerified) {
          resolvedRole = 'admin';
        } else {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          if (adminSnap.exists()) resolvedRole = 'admin';
          else {
            const lecSnap = await getDoc(doc(db, 'lecturers', user.uid));
            if (lecSnap.exists()) resolvedRole = 'lecturer';
          }
        }

        const onboarding = pendingOnboardingRef.current;
        pendingOnboardingRef.current = null;

        if (snap.exists()) {
          const data = snap.data();
          const hydratedUniversity =
            data.university || onboarding?.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name;
          const hydratedCourse =
            data.course || onboarding?.course || MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0];

          if (!data.university && hydratedUniversity) {
            try {
              await updateDoc(userRef, {
                university: hydratedUniversity,
                updatedAt: serverTimestamp(),
              });
            } catch {
              // Ignore if rule prevents migration
            }
          }

          setProfile({
            uid: user.uid,
            email: data.email || user.email || '',
            fullName: data.fullName || user.displayName || 'AME Trainee',
            studentId: data.studentId || `AME-${user.uid.slice(0, 6).toUpperCase()}`,
            university: hydratedUniversity,
            course: hydratedCourse,
            semester: data.semester || 'Semester 4',
            role: resolvedRole !== 'student' ? resolvedRole : data.role || 'student',
            photoUrl: data.photoUrl || user.photoURL || '',
            streakDays: typeof data.streakDays === 'number' ? data.streakDays : 3,
            learningHours: typeof data.learningHours === 'number' ? data.learningHours : 4.5,
            completedChapters: Array.isArray(data.completedChapters) ? data.completedChapters : [],
            bookmarkedNotes: Array.isArray(data.bookmarkedNotes) ? data.bookmarkedNotes : [],
            bookmarkedComponents: Array.isArray(data.bookmarkedComponents)
              ? data.bookmarkedComponents
              : [],
            isDemo: false,
          });
        } else {
          const newProfile: UserProfile = {
            uid: user.uid,
            email: user.email || 'student@aerolearn.edu',
            fullName: onboarding?.fullName?.trim() || user.displayName || 'AME Trainee',
            studentId:
              onboarding?.studentId?.trim() || `AME-${user.uid.slice(0, 6).toUpperCase()}`,
            university: onboarding?.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name,
            course: onboarding?.course || MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0],
            semester: 'Semester 4',
            role: resolvedRole,
            photoUrl: user.photoURL || '',
            streakDays: 1,
            learningHours: 1,
            completedChapters: [],
            bookmarkedNotes: [],
            bookmarkedComponents: [],
            isDemo: false,
          };

          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          await setDoc(doc(db, 'leaderboard', user.uid), {
            uid: newProfile.uid,
            fullName: newProfile.fullName,
            studentId: newProfile.studentId,
            university: newProfile.university,
            course: newProfile.course,
            xp: 25,
            totalMarks: 0,
            quizzesCompleted: 0,
            avgQuizScore: 0,
            problemsSolved: 0,
            inspectionsCompleted: 0,
            streakDays: newProfile.streakDays,
            badges: [],
            weeklyXp: 25,
            monthlyXp: 25,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          setProfile(newProfile);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Firestore real-time listeners when authenticated with Firebase
  useEffect(() => {
    if (!authReady || !firebaseUser || !profile || profile.isDemo) return;

    const uid = firebaseUser.uid;
    const unsubs: (() => void)[] = [];

    unsubs.push(
      onSnapshot(
        query(collection(db, 'quizAttempts'), where('userId', '==', uid)),
        (snap) => {
          const list: QuizAttempt[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: data.userId,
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

    unsubs.push(
      onSnapshot(
        query(collection(db, 'leaderboard'), orderBy('xp', 'desc')),
        (snap) => {
          const list: LeaderboardEntry[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              uid: data.uid,
              fullName: data.fullName,
              studentId: data.studentId,
              university: data.university || MALAYSIAN_IPTA_UNIVERSITIES[0].name,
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
            };
          });
          setRemoteLeaderboard(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
      )
    );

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
        collection(db, 'customChapters'),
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
            };
          });
          setCustomChapters(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'customChapters')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'forumPosts'),
        (snap) => {
          const list: ForumPost[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: data.authorId,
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

    unsubs.push(
      onSnapshot(
        collection(db, 'customQuizzes'),
        (snap) => {
          const list: QuizSet[] = snap.docs.map((d) => {
            const data = d.data();
            const cat = String(data.category || 'Turbine Theory');
            const matchingQuestions =
              QUIZ_SETS.find((q) => q.category === cat)?.questions.slice(0, 2) ||
              QUIZ_SETS[0].questions.slice(0, 2);
            return {
              id: d.id,
              title: data.title,
              category: cat,
              difficulty: data.difficulty || 'Intermediate',
              timeLimitMin: typeof data.timeLimitMin === 'number' ? data.timeLimitMin : 10,
              questions: matchingQuestions,
              isCustom: true,
            };
          });
          setCustomQuizzes(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'customQuizzes')
      )
    );

    return () => unsubs.forEach((u) => u());
  }, [authReady, firebaseUser, profile?.uid, profile?.isDemo]);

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

  const currentLeaderboardEntry: LeaderboardEntry | null = useMemo(() => {
    if (!profile) return null;
    return {
      uid: profile.uid,
      fullName: profile.fullName,
      studentId: profile.studentId,
      university: profile.university,
      course: profile.course,
      xp: currentUserStats.xp,
      totalMarks: currentUserStats.totalMarks,
      quizzesCompleted: currentUserStats.quizzesCompleted,
      avgQuizScore: currentUserStats.avgQuizScore,
      problemsSolved: currentUserStats.problemsSolved,
      inspectionsCompleted: currentUserStats.inspectionsCompleted,
      streakDays: profile.streakDays,
      badges: currentUserStats.badges,
      weeklyXp: Math.round(currentUserStats.xp * 0.45),
      monthlyXp: currentUserStats.xp,
      isDemo: profile.isDemo,
    };
  }, [profile, currentUserStats]);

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

  const syncLeaderboardToFirestore = async (
    nextCompletedChapters: string[],
    nextQuizAttempts: QuizAttempt[],
    nextProblemAttempts: ProblemAttempt[],
    nextInspections: InspectionReport[],
    nextStreakDays?: number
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
    try {
      await updateDoc(doc(db, 'leaderboard', profile.uid), {
        fullName: profile.fullName,
        studentId: profile.studentId,
        university: profile.university,
        course: profile.course,
        xp: computed.xp,
        totalMarks: computed.totalMarks,
        quizzesCompleted: computed.quizzesCompleted,
        avgQuizScore: computed.avgQuizScore,
        problemsSolved: computed.problemsSolved,
        inspectionsCompleted: computed.inspectionsCompleted,
        streakDays: streakVal,
        badges: computed.badges,
        weeklyXp: Math.round(computed.xp * 0.45),
        monthlyXp: computed.xp,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `leaderboard/${profile.uid}`);
    }
  };

  const handleGoogleLogin = async (onboarding: LoginOnboardingSelection) => {
    setAuthLoading(true);
    setAuthError(null);
    pendingOnboardingRef.current = onboarding;
    try {
      await signInWithGoogle();
    } catch (err) {
      pendingOnboardingRef.current = null;
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in popup was cancelled or blocked.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDemoLogin = (
    role: UserRole,
    customName?: string,
    customId?: string,
    customCourse?: string,
    customUniversity?: string
  ) => {
    const resolvedUid = `demo-${role}`;
    const resolvedUniversity = customUniversity || MALAYSIAN_IPTA_UNIVERSITIES[0].name;
    const resolvedCourse = customCourse || MALAYSIAN_IPTA_UNIVERSITIES[0].courses[0];
    const resolvedName =
      customName?.trim() ||
      (role === 'admin'
        ? 'Dr. Azlan Shah (Demo Admin)'
        : role === 'lecturer'
          ? 'Capt. Amirul Syafiq (Demo Lecturer)'
          : 'Aiman Hakimi (Demo Student)');

    const demoProfile: UserProfile = {
      uid: resolvedUid,
      email: `${role}@sample-aerolearn.edu`,
      fullName: resolvedName,
      studentId: customId?.trim() || (role === 'student' ? 'CD240108' : `FAC-${role.toUpperCase()}`),
      university: resolvedUniversity,
      course: resolvedCourse,
      semester: 'Semester 4',
      role,
      photoUrl: '',
      streakDays: 6,
      learningHours: 14.5,
      completedChapters: ['ch-01', 'ch-05'],
      bookmarkedNotes: ['ch-01'],
      bookmarkedComponents: ['cfm-fan'],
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
    setActiveView('dashboard');
  };

  const handleLogout = async () => {
    if (firebaseUser) {
      await signOutUser();
    }
    setProfile(null);
    setQuizAttempts([]);
    setProblemAttempts([]);
    setInspectionReports([]);
    setFriendConnections([]);
    setDirectMessages([]);
    setRemoteLeaderboard([]);
  };

  const pushNotification = (title: string, detail: string, targetView?: ViewId) => {
    setNotifications((prev) => [
      { id: `notif-${Date.now()}`, title, detail, timeLabel: 'Just now', unread: true, targetView },
      ...prev.slice(0, 8),
    ]);
  };

  const todayKey = new Date().toISOString().slice(0, 10);
  const checkedInToday = useMemo(() => {
    if (!profile || profile.isDemo) return false;
    try {
      return window.localStorage.getItem(`aerolearn_checkin_${profile.uid}`) === todayKey;
    } catch {
      return false;
    }
  }, [profile, todayKey]);

  const handleLogDailyStudy = async () => {
    if (!profile) return;
    if (!profile.isDemo && checkedInToday) return;

    const nextStreak = Math.min(profile.streakDays + 1, 10000);
    const nextHours = Number((profile.learningHours + 0.5).toFixed(1));
    setProfile({ ...profile, streakDays: nextStreak, learningHours: nextHours });

    if (!profile.isDemo) {
      try {
        window.localStorage.setItem(`aerolearn_checkin_${profile.uid}`, todayKey);
      } catch {
        // Ignore storage restrictions
      }
    }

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
          nextStreak
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
    }
  };

  const handleToggleChapterComplete = async (chapterId: string) => {
    if (!profile) return;
    const exists = profile.completedChapters.includes(chapterId);
    const nextCompleted = exists
      ? profile.completedChapters.filter((id) => id !== chapterId)
      : [...profile.completedChapters, chapterId];

    setProfile({ ...profile, completedChapters: nextCompleted });
    if (!exists) {
      pushNotification('Chapter Completed (+120 XP)', `Completed ${chapterId} in Chapter Notes.`, 'my-progress');
    }

    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          completedChapters: nextCompleted,
          updatedAt: serverTimestamp(),
        });
        await syncLeaderboardToFirestore(nextCompleted, quizAttempts, problemAttempts, inspectionReports);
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
      `${attempt.quizTitle} recorded to Weakness Analysis & Leaderboard.`,
      'weakness-analysis'
    );

    if (!profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'quizAttempts', id), {
          userId: profile.uid,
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
          inspectionReports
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

    if (!profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'problemAttempts', id), {
          userId: profile.uid,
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
          inspectionReports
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

    if (!profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'inspectionReports', id), {
          userId: profile.uid,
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
          nextList
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `inspectionReports/${id}`);
      }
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
      try {
        await setDoc(doc(db, 'forumPosts', id), {
          authorId: profile.uid,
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
    const updated = { ...profile, ...updates };
    setProfile(updated);
    if (!profile.isDemo && firebaseUser) {
      try {
        await updateDoc(doc(db, 'users', profile.uid), {
          fullName: updated.fullName,
          studentId: updated.studentId,
          university: updated.university,
          course: updated.course,
          semester: updated.semester,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'leaderboard', profile.uid), {
          fullName: updated.fullName,
          studentId: updated.studentId,
          university: updated.university,
          course: updated.course,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${profile.uid}`);
      }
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
      try {
        await setDoc(doc(db, 'directMessages', msgId), {
          threadId: newMessage.threadId,
          participants: newMessage.participants,
          senderId: newMessage.senderId,
          senderName: newMessage.senderName,
          senderRole: newMessage.senderRole,
          recipientId: newMessage.recipientId,
          recipientName: newMessage.recipientName,
          body: newMessage.body,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `directMessages/${msgId}`);
      }
    } else if (profile.isDemo) {
      const lecturer = LECTURER_CONTACTS.find((l) => l.uid === recipient.uid);
      if (lecturer) {
        window.setTimeout(() => {
          const replyMsg: DirectMessage = {
            id: `dm_reply_${Date.now()}`,
            threadId,
            participants,
            senderId: lecturer.uid,
            senderName: lecturer.fullName,
            senderRole: 'lecturer',
            recipientId: profile.uid,
            recipientName: profile.fullName,
            body: `Received your note ("${cleanBody.slice(0, 60)}"). Check Chapter 01–04 notes or bring this to our ${lecturer.university.split('—')[0].trim()} consultation slot!`,
            createdAt: new Date().toISOString(),
          };
          setDirectMessages((prev) => [...prev, replyMsg]);
        }, 550);
      }
    }
  };

  const handleAddChapter = async (chapter: Chapter) => {
    setCustomChapters((prev) => [...prev, chapter]);
    pushNotification('New Study Chapter Published', chapter.title, 'chapter-notes');
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'customChapters', chapter.id), {
          authorId: profile.uid,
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
    setCustomQuizzes((prev) => [...prev, quiz]);
    pushNotification('New Quiz Available', quiz.title, 'quiz-centre');
    if (profile && !profile.isDemo && firebaseUser) {
      try {
        await setDoc(doc(db, 'customQuizzes', quiz.id), {
          authorId: profile.uid,
          title: quiz.title,
          category: quiz.category,
          difficulty: quiz.difficulty,
          timeLimitMin: quiz.timeLimitMin,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `customQuizzes/${quiz.id}`);
      }
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B192C] text-white flex items-center justify-center">
        <div className="text-sm font-medium text-sky-200">Loading AEROLEARN Academy...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <>
        <LoginView
          onGoogleLogin={handleGoogleLogin}
          onDemoLogin={handleDemoLogin}
          authLoading={authLoading}
          authError={authError}
        />
        <OfflineIndicator />
      </>
    );
  }

  const friendsCount = friendConnections.filter((c) => c.status === 'accepted').length;
  const pendingRequestsCount = friendConnections.filter(
    (c) => c.status === 'pending' && c.recipientId === profile.uid
  ).length;

  const navItems: { id: ViewId; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'my-learning', label: 'My Learning', icon: <Target className="w-4 h-4" /> },
    { id: 'chapter-notes', label: 'Chapter Notes', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'engine-lab', label: '3D Engine Lab', icon: <Box className="w-4 h-4" /> },
    { id: 'repair-bay', label: '3D Repair Bay', icon: <Wrench className="w-4 h-4" /> },
    { id: 'problem-solving', label: 'Problem Solving', icon: <Calculator className="w-4 h-4" /> },
    { id: 'quiz-centre', label: 'Quiz Centre', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'engine-inspection', label: 'Engine Inspection', icon: <SearchCheck className="w-4 h-4" /> },
    { id: 'weakness-analysis', label: 'Weakness Analysis', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'leaderboard', label: 'Leaderboard', icon: <Trophy className="w-4 h-4" /> },
    { id: 'friends', label: 'Campus & Lecturer Chat', icon: <Users className="w-4 h-4" /> },
    { id: 'ai-assistant', label: 'AI Study Assistant', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'my-progress', label: 'My Progress', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'study-planner', label: 'Study Planner', icon: <Calendar className="w-4 h-4" /> },
    { id: 'flashcards-glossary', label: 'Flashcards & Glossary', icon: <Layers className="w-4 h-4" /> },
    { id: 'forum', label: 'Discussion Forum', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
    {
      id: 'admin-panel',
      label: profile.role === 'admin' ? 'Admin Panel' : 'Lecturer Panel',
      icon: <ShieldCheck className="w-4 h-4" />,
      adminOnly: true,
    },
  ];

  const visibleNavItems = navItems.filter(
    (item) => !item.adminOnly || profile.role === 'lecturer' || profile.role === 'admin'
  );

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 bg-[#0B192C] text-slate-300 flex-col justify-between shrink-0 border-r border-slate-800">
        <div>
          <div className="px-5 py-5 border-b border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500 text-slate-950 font-display font-bold flex items-center justify-center text-base">
              AE
            </div>
            <div>
              <div className="font-display font-bold text-white text-base tracking-tight">
                AEROLEARN
              </div>
              <div className="text-[11px] text-sky-300">Engineering Academy</div>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {visibleNavItems.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="text-xs">
            <div className="font-semibold text-white truncate">{profile.fullName}</div>
            <div className="text-[11px] text-slate-400 truncate">
              {profile.studentId} · {profile.role}
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-white/10 hover:bg-white/15 text-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 bg-[#0B192C] text-white h-full flex flex-col justify-between p-4 overflow-y-auto">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <span className="font-display font-bold text-lg">AEROLEARN</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {visibleNavItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium ${
                      activeView === item.id ? 'bg-sky-600 text-white' : 'text-slate-300'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>
            <button
              onClick={handleLogout}
              className="mt-6 w-full py-2.5 bg-white/10 rounded-xl text-xs font-medium flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-3 sm:px-4 lg:px-8 py-3 sm:py-3.5 safe-top mobile-landscape-header flex items-center justify-between gap-2 sm:gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-slate-500 truncate">
              <span className="font-semibold text-slate-900">AEROLEARN</span>
              <span className="mx-1.5 sm:mx-2" aria-hidden="true">/</span>
              <span className="capitalize">{activeView.replace('-', ' ')}</span>
              {profile.isDemo && (
                <>
                  <span className="hidden sm:inline mx-2" aria-hidden="true">·</span>
                  <span className="hidden sm:inline text-amber-700 font-medium">Sample Demo Mode</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0 relative">
            <PWAInstallButton variant="header" />

            <div className="hidden sm:block text-xs text-slate-600 font-mono-num">
              {currentUserStats.xp.toLocaleString()} XP · Rank #{myRank}
            </div>

            <button
              onClick={() => {
                setNotificationsOpen((o) => !o);
                setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
              }}
              className="relative p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-2xl shadow-lg p-4 space-y-3 z-40">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                  <span>Notification Centre</span>
                  <button
                    onClick={() => setNotificationsOpen(false)}
                    className="text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        if (n.targetView) setActiveView(n.targetView);
                        setNotificationsOpen(false);
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 text-xs cursor-pointer"
                    >
                      <div className="font-semibold text-slate-900">{n.title}</div>
                      <div className="text-slate-600 mt-0.5">{n.detail}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-3 sm:p-4 lg:p-8 pb-24 lg:pb-8 mobile-landscape-main max-w-[1440px] w-full mx-auto">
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
              onOpenLecturerChat={() => {
                setFriendsInitialTab('lecturer');
                setActiveView('friends');
              }}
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
            />
          )}

          {activeView === 'engine-lab' && (
            <EngineLabView
              bookmarkedComponents={profile.bookmarkedComponents}
              onToggleBookmarkComponent={handleToggleBookmarkComp}
              onAwardLabXp={(label) => pushNotification('3D Engine Lab Mastery', label, 'engine-lab')}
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
            />
          )}

          {activeView === 'repair-bay' && (
            <RepairBayView
              studentName={profile.fullName}
              onSubmitReport={handleSubmitInspectionReport}
            />
          )}

          {activeView === 'weakness-analysis' && (
            <WeaknessAnalysisView
              studentName={profile.fullName}
              quizAttempts={quizAttempts}
              problemAttempts={problemAttempts}
              chapters={allChapters}
              onOpenChapter={(id) => {
                setActiveChapterId(id);
                setActiveView('chapter-notes');
              }}
              onOpenProblems={(cat) => {
                setProblemInitCat(cat || 'All');
                setActiveView('problem-solving');
              }}
              onOpenQuizzes={() => setActiveView('quiz-centre')}
              onAwardRemedialXp={(title) =>
                pushNotification('Remedial Exercise Completed', title, 'weakness-analysis')
              }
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
              isDemoMode={Boolean(profile.isDemo)}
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

          {activeView === 'ai-assistant' && <AiAssistantView chapters={allChapters} />}

          {(activeView === 'my-progress' || activeView === 'my-learning') && (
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
            />
          )}

          {activeView === 'admin-panel' &&
            (profile.role === 'lecturer' || profile.role === 'admin') && (
              <AdminLecturerPanel
                role={profile.role}
                chapters={allChapters}
                quizzes={allQuizzes}
                leaderboardEntries={rankedLeaderboard}
                inspectionReports={inspectionReports}
                onAddChapter={handleAddChapter}
                onAddQuiz={handleAddQuiz}
              />
            )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar / Horizontal Left Rail (iPhone & Android One-Thumb Navigation) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B192C] border-t border-slate-800 safe-bottom mobile-landscape-rail"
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
          ).map((tab) => {
            const isActive = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (tab.id === 'friends') setFriendsInitialTab('same-ipta');
                  setActiveView(tab.id);
                }}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors cursor-pointer ${
                  isActive ? 'text-sky-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
