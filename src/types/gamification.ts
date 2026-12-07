import { AeroAchievementTier } from '../components/ui/AchievementTile';
import { PowerplantGameId, ViewId } from './aerolearn';

export type LevelMilestoneTier =
  | 'cadet'
  | 'technician'
  | 'specialist'
  | 'engineer'
  | 'inspector'
  | 'fellow';

export interface LevelMilestoneSpec {
  tier: LevelMilestoneTier;
  tierName: string;
  minLevel: number;
  maxLevel: number;
  badgeClasses: string;
  accentHex: string;
  description: string;
}

export interface StudentLevelInfo {
  level: number;
  maxLevel: number;
  isMaxLevel: boolean;
  tier: LevelMilestoneTier;
  tierName: string;
  tierBadgeClasses: string;
  tierDescription: string;
  totalXp: number;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpNeededForLevel: number;
  xpToNextLevel: number;
  progressPct: number;
  nextMilestoneTier: {
    level: number;
    tierName: string;
    xpRemaining: number;
  } | null;
}

export type ChallengeFrequency = 'daily' | 'weekly';

export type ChallengeActionType =
  | 'checkin'
  | 'chapter'
  | 'quiz'
  | 'problem'
  | 'inspection'
  | 'distinct_modules'
  | 'weekly_xp'
  | 'lab_specialist';

export interface ChallengeStatus {
  id: string;
  frequency: ChallengeFrequency;
  periodKey: string;
  title: string;
  description: string;
  actionType: ChallengeActionType;
  targetView: ViewId;
  actionLabel: string;
  current: number;
  target: number;
  progressPct: number;
  xpReward: number;
  completed: boolean;
  claimed: boolean;
  claimedAt?: string;
}

export type AchievementCategory = 'academics' | 'practice' | 'diagnostics' | 'consistency';

export interface AchievementStatus {
  id: string;
  title: string;
  description: string;
  requirementLabel: string;
  category: AchievementCategory;
  tier: AeroAchievementTier;
  xpReward: number;
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
  progressPct: number;
  unlockedAt?: string;
  isLegacyBadge: boolean;
}

export type XpActivitySource =
  | 'chapter'
  | 'quiz'
  | 'problem'
  | 'inspection'
  | 'streak'
  | 'challenge'
  | 'achievement'
  | 'powerplant_game'
  | 'remedial';

export interface XpActivityEvent {
  id: string;
  source: XpActivitySource;
  title: string;
  detail: string;
  xpAmount: number;
  timestamp: string;
}

export interface ClaimedChallengeRecord {
  key: string;
  challengeId: string;
  periodKey: string;
  title: string;
  xpReward: number;
  claimedAt: string;
}

export interface PowerplantGameRecord {
  gameId: PowerplantGameId;
  attempts: number;
  completed: boolean;
  bestScore: number;
  lastScore: number;
  firstCompletedAt?: string;
  lastPlayedAt: string;
  rewardClaimed: boolean;
  awardedXp: number;
}

export interface RemedialExerciseRecord {
  key: string;
  exerciseId: string;
  topic: string;
  question: string;
  xpAwarded: number;
  solvedAt: string;
}

export interface RemedialExerciseSubmission {
  exerciseKey?: string;
  exerciseId: string;
  topic: string;
  question: string;
  isCorrect: boolean;
}

export interface UserGamificationLedger {
  claimedChallengeRecords: ClaimedChallengeRecord[];
  chapterCompletedAt: Record<string, string>;
  checkinDates: string[];
  achievementUnlockedAt: Record<string, string>;
  powerplantGameRecords?: Partial<Record<PowerplantGameId, PowerplantGameRecord>>;
  remedialExerciseRecords?: RemedialExerciseRecord[];
}

export interface GamificationSnapshot {
  baseXp: number;
  achievementBonusXp: number;
  challengeBonusXp: number;
  powerplantGameBonusXp: number;
  remedialBonusXp: number;
  totalXp: number;
  weeklyXp: number;
  monthlyXp: number;
  levelInfo: StudentLevelInfo;
  dailyPeriodKey: string;
  weeklyPeriodKey: string;
  dailyCountdownLabel: string;
  weeklyCountdownLabel: string;
  dailyChallenges: ChallengeStatus[];
  weeklyChallenges: ChallengeStatus[];
  achievements: AchievementStatus[];
  unlockedAchievements: AchievementStatus[];
  recentUnlocks: AchievementStatus[];
  nextMilestoneAchievement: AchievementStatus | null;
  unlockedBadgeTitles: string[];
  recentXpEvents: XpActivityEvent[];
}
