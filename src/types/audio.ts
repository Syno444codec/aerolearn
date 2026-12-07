export interface AudioPreferences {
  masterVolume: number; // 0 to 1
  musicVolume: number;  // 0 to 1
  sfxVolume: number;    // 0 to 1
  ambientVolume: number;// 0 to 1
  muted: boolean;
  musicEnabled: boolean;
  ambientEnabled: boolean;
  sfxEnabled: boolean;
}

export type UiSoundKind =
  | 'click'
  | 'nav'
  | 'card'
  | 'hoverTick'
  | 'tab'
  | 'modalOpen'
  | 'success'
  | 'error'
  | 'confirm'
  | 'xp'
  | 'levelup'
  | 'achievement'
  | 'achievementNormal'
  | 'achievementRare'
  | 'achievementMilestone'
  | 'certificate'
  | 'quizStart'
  | 'quizSelect'
  | 'quizCorrect'
  | 'quizWrong'
  | 'quizComplete'
  | 'moduleComplete';

export type AviationSoundKind =
  | 'startup'
  | 'shutdown'
  | 'spoolup'
  | 'idle'
  | 'accel'
  | 'inspection'
  | 'scanHotspot'
  | 'tool'
  | 'grab'
  | 'returnTool'
  | 'ratchet'
  | 'grind'
  | 'rotateTick'
  | 'zoomServo'
  | 'liverySwap'
  | 'fullscreenToggle'
  | 'takeoff'
  | 'landing';

export type AeroAudioSection =
  | 'login'
  | 'dashboard'
  | 'powerplant-hub'
  | 'cycle-builder'
  | 'build-the-engine'
  | 'oil-journey'
  | 'engine-type-sorter'
  | 'start-up-simulator'
  | 'fire-emergency-mission'
  | 'fault-detective'
  | 'aircraft-hangar'
  | '360-explorer'
  | 'engine-lab'
  | 'chapter-notes'
  | 'quiz-centre'
  | 'problem-solving'
  | 'repair-bay'
  | 'engine-inspection'
  | 'leaderboard'
  | 'achievements'
  | 'certificates'
  | 'my-progress'
  | 'weakness-analysis'
  | 'study-planner'
  | 'flashcards-glossary'
  | 'friends'
  | 'forum'
  | 'ai-assistant'
  | 'settings';

export type HangarAmbientProfile =
  | 'hangar-default'
  | 'commercial'
  | 'military'
  | 'general-aviation'
  | 'helicopters';

export interface FlybyOptions {
  durationSec?: number;
  category?: 'Commercial Aircraft' | 'Military Aircraft' | 'General Aviation' | 'Helicopters' | string;
  direction?: 'ltr' | 'rtl';
  intensity?: number;
}

export interface FlybyPlaybackHandle {
  stop: () => void;
}
