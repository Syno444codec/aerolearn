export type UserRole = 'student' | 'lecturer' | 'institution_admin' | 'super_admin' | 'admin';

export type ViewId =
  | 'dashboard'
  | 'powerplant-hub'
  | 'cycle-builder'
  | 'build-the-engine'
  | 'oil-journey'
  | 'engine-type-sorter'
  | 'start-up-simulator'
  | 'fire-emergency-mission'
  | 'fault-detective'
  | 'chapter-notes'
  | 'aircraft-hangar'
  | 'engine-lab'
  | 'repair-bay'
  | 'problem-solving'
  | 'quiz-centre'
  | 'engine-inspection'
  | 'leaderboard'
  | 'weakness-analysis'
  | 'ai-assistant'
  | 'my-progress'
  | 'certificates'
  | 'study-planner'
  | 'flashcards-glossary'
  | 'forum'
  | 'friends'
  | 'admin-panel'
  | 'admin-portal'
  | 'settings';

export interface UserProfile {
  uid: string;
  email: string;
  fullName: string;
  studentId: string;
  university: string;
  course: string;
  semester: string;
  role: UserRole;
  photoUrl: string;
  streakDays: number;
  learningHours: number;
  completedChapters: string[];
  bookmarkedNotes: string[];
  bookmarkedComponents: string[];
  isDemo?: boolean;
  institutionId?: string;
  leaderboardOptIn?: boolean;
  onlineStatusOptIn?: boolean;
  programmeId?: string;
  cohortId?: string;
  currentSemesterNumber?: number;
  curriculumVerificationStatus?:
    | 'proposed'
    | 'pending_verification'
    | 'institution_verified'
    | 'superseded'
    | 'draft';
}

export interface MalaysianIptaOption {
  code: string;
  name: string;
  campus: string;
  institutionType: 'IPTA' | 'Politeknik';
  courses: string[];
  institutionId?: string;
}

export interface FriendConnection {
  id: string;
  users: string[];
  requesterId: string;
  recipientId: string;
  requesterName: string;
  recipientName: string;
  requesterUniversity: string;
  recipientUniversity: string;
  requesterCourse: string;
  recipientCourse: string;
  status: 'pending' | 'accepted' | 'declined';
  studyNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface DirectMessage {
  id: string;
  threadId: string;
  participants: string[];
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string;
  recipientName: string;
  institutionId?: string;
  body: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  uid: string;
  fullName: string;
  studentId: string;
  university?: string;
  institutionId?: string;
  isPublicOptIn?: boolean;
  course: string;
  xp: number;
  totalMarks: number;
  quizzesCompleted: number;
  avgQuizScore: number;
  problemsSolved: number;
  inspectionsCompleted: number;
  streakDays?: number;
  badges: string[];
  weeklyXp: number;
  monthlyXp: number;
  isDemo?: boolean;
}

export interface Subchapter {
  id: string;
  title: string;
  explanation: string;
  workingPrinciple: string;
  keyComponents: string[];
  maintenanceNotes: string;
  formula?: string;
}

export interface Chapter {
  id: string;
  number: string;
  title: string;
  category: string;
  estimatedMinutes: number;
  objectives: string[];
  definitions: { term: string; definition: string }[];
  subchapters: Subchapter[];
  summary: string;
  revisionQuestions: string[];
  diagramImage?: string;
  diagramCaption?: string;
  verifiedAgainstSyllabus: boolean;
  powerplantLevel?: PowerplantLevelNumber;
  powerplantLevels?: PowerplantLevelNumber[];
  isCustom?: boolean;
  institutionId?: string;
  classId?: string;
}

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type QuestionFormat =
  | 'MCQ'
  | 'True/False'
  | 'Fill in the Blank'
  | 'Image Identification'
  | 'Component Identification'
  | 'Technical Scenario';

export interface QuizQuestion {
  id: string;
  format: QuestionFormat;
  topic: string;
  prompt: string;
  image?: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  marks: number;
}

export interface QuizSet {
  id: string;
  title: string;
  category: string;
  difficulty: DifficultyLevel;
  timeLimitMin: number;
  isExam?: boolean;
  powerplantLevels?: PowerplantLevelNumber[];
  questions: QuizQuestion[];
  isCustom?: boolean;
  institutionId?: string;
  classId?: string;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  institutionId?: string;
  classId?: string;
  quizId: string;
  quizTitle: string;
  category: string;
  difficulty: DifficultyLevel;
  score: number;
  totalMarks: number;
  percentage: number;
  timeTakenSec: number;
  weakTopics: string[];
  createdAt: string;
}

export interface EngineeringProblem {
  id: string;
  title: string;
  category: string;
  difficulty: DifficultyLevel;
  statement: string;
  givenInfo: string[];
  requiredCalc: string;
  formula: string;
  unit: string;
  numericAnswer: number;
  tolerance: number;
  steps: string[];
  explanation: string;
  powerplantLevels?: PowerplantLevelNumber[];
}

export interface ProblemAttempt {
  id: string;
  userId: string;
  institutionId?: string;
  classId?: string;
  problemId: string;
  category: string;
  difficulty: DifficultyLevel;
  isCorrect: boolean;
  submittedAnswer: string;
  createdAt: string;
}

export type EngineCategory =
  | 'Turbofan Engine'
  | 'Turbojet Engine'
  | 'Turboprop Engine'
  | 'Turboshaft Engine'
  | 'Piston Aircraft Engine';

export interface EngineComponentSpec {
  id: string;
  name: string;
  partType:
    | 'fan'
    | 'compressor'
    | 'combustor'
    | 'turbine'
    | 'nozzle'
    | 'fuel'
    | 'oil'
    | 'gearbox'
    | 'ignition'
    | 'propeller'
    | 'cylinders';
  functionDesc: string;
  location: string;
  workingPrinciple: string;
  characteristics: string[];
  maintenanceConsiderations: string;
  explodeOffset: [number, number, number];
  colorHex: string;
}

export interface EngineModelSpec {
  id: string;
  name: string;
  manufacturer: string;
  category: EngineCategory;
  bypassRatio: string;
  thrustOrPower: string;
  application: string;
  description: string;
  glbNote: string;
  powerplantLevels?: PowerplantLevelNumber[];
  components: EngineComponentSpec[];
}

export type InspectionChecklistStatus =
  | 'Satisfactory'
  | 'Unsatisfactory'
  | 'Requires Further Inspection'
  | 'Not Applicable';

export interface InspectionCheckItem {
  id: string;
  label: string;
  guidance: string;
  expectedStatus: InspectionChecklistStatus;
  defectTag?: string;
}

export interface InspectionScenario {
  id: string;
  code: string;
  category: string;
  engineModel: string;
  title: string;
  image: string;
  summary: string;
  focusAreas: { xPct: number; yPct: number; label: string; note: string }[];
  checklist: InspectionCheckItem[];
  expectedDefects: string[];
  powerplantLevels?: PowerplantLevelNumber[];
}

export interface InspectionReport {
  id: string;
  userId: string;
  institutionId?: string;
  classId?: string;
  studentName: string;
  engineModel: string;
  category: string;
  marksAwarded: number;
  defectsIdentified: number;
  totalItems: number;
  observations: string;
  overallAssessment: string;
  createdAt: string;
}

export interface RepairSession {
  id: string;
  sessionCode: string;
  engineType: 'turbofan' | 'turbojet' | 'turboprop' | 'turboshaft' | 'piston';
  status: 'waiting' | 'active' | 'completed';
  hostId: string;
  hostName: string;
  guestId: string;
  guestName: string;
  participantIds: string[];
  identifiedDefects: string[];
  repairedDefects: string[];
  hostTool: string;
  hostAction: string;
  hostDefectId: string;
  hostPosX: number;
  hostPosZ: number;
  guestTool: string;
  guestAction: string;
  guestDefectId: string;
  guestPosX: number;
  guestPosZ: number;
  lastEventText: string;
  lastActorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface TopicMetric {
  topic: string;
  quizAccuracy: number;
  quizAttempts: number;
  problemAccuracy: number;
  problemAttempts: number;
  combinedAccuracy: number;
  totalAttempts: number;
}

export interface WeaknessInsightsResponse {
  headlineSummary: string;
  strengths: string[];
  priorityGaps: {
    topic: string;
    severity: string;
    diagnosis: string;
    recommendedChapterId: string;
    recommendedChapterTitle: string;
    studyAction: string;
  }[];
  remedialExercises: {
    id: string;
    topic: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
}

export interface ForumPost {
  id: string;
  authorId: string;
  institutionId?: string;
  authorName: string;
  authorRole: UserRole;
  title: string;
  body: string;
  category: string;
  isAnnouncement: boolean;
  createdAt: string;
}

export interface PlannerTask {
  id: string;
  userId: string;
  title: string;
  subject: string;
  dueDate: string;
  targetMinutes: number;
  completed: boolean;
  createdAt: string;
}

export interface FlashcardItem {
  id: string;
  category: string;
  term: string;
  definition: string;
  formulaOrHint?: string;
}

export interface GlossaryItem {
  term: string;
  abbr?: string;
  category: string;
  definition: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timeLabel: string;
  unread: boolean;
  targetView?: ViewId;
}

export interface Institution {
  id: string;
  name: string;
  code: string;
  type: 'IPTA' | 'Politeknik';
  location: string;
  status: 'active' | 'suspended' | 'pending';
  adminUids: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AcademicClass {
  id: string;
  institutionId: string;
  name: string;
  programme: string;
  semester: string;
  lecturerUids: string[];
  studentUids: string[];
  capacity: number;
  createdAt: string;
}

export interface SubjectItem {
  id: string;
  institutionId: string;
  code: string;
  name: string;
  programme: string;
  semester: string;
  lecturerUid: string;
  createdAt: string;
}

export interface RegistrationRequest {
  id: string;
  userId: string;
  userEmail: string;
  fullName: string;
  role: 'student' | 'lecturer' | 'institution_admin';
  institutionId: string;
  requestType?: 'role_access' | 'campus_change';
  requestedUniversity?: string;
  requestedCourse?: string;
  requestedSemester?: string;
  requestedStudentId?: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  reason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface AnnouncementItem {
  id: string;
  institutionId: string;
  targetScope: 'institution' | 'programme' | 'class' | 'all_lecturers' | 'all_students' | 'individual' | 'all';
  targetId?: string;
  title: string;
  body: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  adminId: string;
  institutionId?: string;
  action: string;
  targetId: string;
  targetName: string;
  previousValue?: string;
  updatedValue?: string;
  result: 'success' | 'denied';
  createdAt: string;
}

export interface InstitutionMembership {
  id: string;
  uid: string;
  institutionId: string;
  role: UserRole;
  departmentId?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  approvedBy?: string;
}

export interface UserMembershipDetails {
  verified: boolean;
  uid: string;
  email: string;
  primaryRole: UserRole;
  primaryInstitutionId: string;
  approvedMemberships: InstitutionMembership[];
  pendingMemberships: InstitutionMembership[];
  hasApprovedMembership: boolean;
  status: 'approved' | 'pending' | 'none';
}

export type PowerplantLevelNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type PowerplantGameStatus = 'coming_soon' | 'available';

export type PowerplantLevelProgressStatus = 'not_started' | 'in_progress' | 'completed';

export interface PowerplantModuleLinks {
  chapterIds: string[];
  recommendedChapterId: string;
  engineLabIds: string[];
  repairEngineTypes: ('turbofan' | 'turbojet' | 'turboprop' | 'turboshaft' | 'piston')[];
  inspectionScenarioIds: string[];
  problemCategories: string[];
  problemIds: string[];
  quizSetIds: string[];
  hangarAircraftIds: string[];
  hasVariableLabLink?: boolean;
  variableLabNote?: string;
}

export interface PowerplantLevelSpec {
  level: PowerplantLevelNumber;
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  gameTitle: string;
  gameConcept: string;
  gameStatus: PowerplantGameStatus;
  comingInPhase: 'Phase 2' | 'Phase 3' | 'Phase 4' | 'Phase 5';
  ataChapters: string[];
  summary: string;
  learningFocus: string[];
  objectives: string[];
  modules: PowerplantModuleLinks;
  syllabusCoverageNote?: string;
}

export type PowerplantGameId =
  | 'cycle-builder'
  | 'build-the-engine'
  | 'oil-journey'
  | 'engine-type-sorter'
  | 'start-up-simulator'
  | 'fire-emergency-mission'
  | 'fault-detective';

export interface PowerplantGameCompletionPayload {
  gameId: PowerplantGameId;
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  score: number;
  passed: boolean;
  summaryNote: string;
}

export interface PowerplantLevelProgressRecord {
  level: PowerplantLevelNumber;
  levelId: string;
  status: PowerplantLevelProgressStatus;
  theoryCompleted: boolean;
  completedChapterCount: number;
  requiredChapterCount: number;
  practiceActivityCount: number;
  assessmentAttemptsCount: number;
  bestAssessmentPercentage: number | null;
  gameStatus: PowerplantGameStatus;
  gameCompleted: boolean;
  earnedGameXp: number;
  gameBestScore?: number | null;
  gameAttemptsCount?: number;
  gameFirstCompletedAt?: string;
  gameLastPlayedAt?: string;
  completionPercent: number;
  lastUpdatedAt?: string;
}

export interface PowerplantProgressionProfile {
  version: 1;
  currentSuggestedLevel: PowerplantLevelNumber;
  overallCompletionPercent: number;
  levelsWithTheoryCompleted: number;
  levelsCompleted: number;
  levels: PowerplantLevelProgressRecord[];
}

export interface ApuSpecification {
  id: string;
  name: string;
  manufacturer: string;
  aircraftApplications: string[];
  modelAvailability: 'data_profile_only';
  architecture: string;
  pneumaticOutput: string;
  electricalOutput: string;
  primaryFunctions: string[];
  safetyProtections: string[];
  maintenanceNotes: string;
  powerplantLevel: 5;
}

