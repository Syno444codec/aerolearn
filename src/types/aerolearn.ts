export type UserRole = 'student' | 'lecturer' | 'admin';

export type ViewId =
  | 'dashboard'
  | 'my-learning'
  | 'chapter-notes'
  | 'engine-lab'
  | 'repair-bay'
  | 'problem-solving'
  | 'quiz-centre'
  | 'engine-inspection'
  | 'leaderboard'
  | 'weakness-analysis'
  | 'ai-assistant'
  | 'my-progress'
  | 'study-planner'
  | 'flashcards-glossary'
  | 'forum'
  | 'friends'
  | 'admin-panel'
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
}

export interface MalaysianIptaOption {
  code: string;
  name: string;
  campus: string;
  institutionType: 'IPTA' | 'Politeknik';
  courses: string[];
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

export interface LecturerContact {
  uid: string;
  fullName: string;
  title: string;
  university: string;
  specialty: string;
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
  body: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  uid: string;
  fullName: string;
  studentId: string;
  university?: string;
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
  isCustom?: boolean;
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
  questions: QuizQuestion[];
  isCustom?: boolean;
}

export interface QuizAttempt {
  id: string;
  userId: string;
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
}

export interface ProblemAttempt {
  id: string;
  userId: string;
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
}

export interface InspectionReport {
  id: string;
  userId: string;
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
