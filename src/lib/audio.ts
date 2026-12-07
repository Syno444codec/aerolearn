import {
  AeroAudioSection,
  AudioPreferences,
  AviationSoundKind,
  FlybyOptions,
  FlybyPlaybackHandle,
  HangarAmbientProfile,
  UiSoundKind,
} from '../types/audio';

const AUDIO_PREFS_STORAGE_KEY = 'aerolearn_audio_prefs_v1';

export const DEFAULT_AUDIO_PREFERENCES: AudioPreferences = {
  masterVolume: 0.8,
  musicVolume: 0.42,
  sfxVolume: 0.78,
  ambientVolume: 0.36,
  muted: false,
  musicEnabled: false, // Never auto-play before explicit user intent or preference toggle
  ambientEnabled: false,
  sfxEnabled: true,
};

function clampVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

export function loadAudioPreferences(): AudioPreferences {
  if (typeof window === 'undefined') return DEFAULT_AUDIO_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AudioPreferences>;
    return {
      masterVolume: clampVolume(parsed.masterVolume, DEFAULT_AUDIO_PREFERENCES.masterVolume),
      musicVolume: clampVolume(parsed.musicVolume, DEFAULT_AUDIO_PREFERENCES.musicVolume),
      sfxVolume: clampVolume(parsed.sfxVolume, DEFAULT_AUDIO_PREFERENCES.sfxVolume),
      ambientVolume: clampVolume(parsed.ambientVolume, DEFAULT_AUDIO_PREFERENCES.ambientVolume),
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_AUDIO_PREFERENCES.muted,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean'
          ? parsed.musicEnabled
          : DEFAULT_AUDIO_PREFERENCES.musicEnabled,
      ambientEnabled:
        typeof parsed.ambientEnabled === 'boolean'
          ? parsed.ambientEnabled
          : DEFAULT_AUDIO_PREFERENCES.ambientEnabled,
      sfxEnabled:
        typeof parsed.sfxEnabled === 'boolean'
          ? parsed.sfxEnabled
          : DEFAULT_AUDIO_PREFERENCES.sfxEnabled,
    };
  } catch {
    return DEFAULT_AUDIO_PREFERENCES;
  }
}

export function saveAudioPreferences(prefs: AudioPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

interface SectionMusicProfile {
  chords: number[][];
  waveform: OscillatorType;
  intervalMs: number;
  noteDurSec: number;
  filterHz: number;
  baseGain: number;
  maxLoops?: number;
}

const SECTION_MUSIC_PROFILES: Record<string, SectionMusicProfile> = {
  study: {
    // Calm, distraction-free study ambience (Notes, Study Planner, Flashcards, Settings)
    chords: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 261.63, 329.63],
      [196.0, 293.66, 392.0],
    ],
    waveform: 'sine',
    intervalMs: 5200,
    noteDurSec: 4.8,
    filterHz: 850,
    baseGain: 0.042,
  },
  command: {
    // Uplifting modern daylight flight-deck atmosphere (Dashboard, Progress, Weakness)
    chords: [
      [220.0, 277.18, 329.63, 440.0],
      [196.0, 246.94, 293.66, 392.0],
      [174.61, 220.0, 261.63, 349.23],
      [146.83, 220.0, 293.66, 329.63],
    ],
    waveform: 'triangle',
    intervalMs: 4400,
    noteDurSec: 4.1,
    filterHz: 1150,
    baseGain: 0.04,
  },
  exhibition: {
    // Atmospheric aerospace exhibition pad (Aircraft Hangar, 360 Explorer, Engine Lab)
    chords: [
      [146.83, 220.0, 329.63, 440.0],
      [130.81, 196.0, 293.66, 392.0],
      [110.0, 164.81, 246.94, 329.63],
      [130.81, 196.0, 261.63, 392.0],
    ],
    waveform: 'sine',
    intervalMs: 4800,
    noteDurSec: 4.5,
    filterHz: 1050,
    baseGain: 0.048,
  },
  assessment: {
    // Focused kinetic pulse (Quiz Centre, Problem Solving)
    chords: [
      [246.94, 329.63, 369.99],
      [220.0, 293.66, 329.63],
      [196.0, 261.63, 329.63],
      [220.0, 277.18, 329.63],
    ],
    waveform: 'triangle',
    intervalMs: 3600,
    noteDurSec: 3.3,
    filterHz: 950,
    baseGain: 0.036,
  },
  workshop: {
    // Grounded engineering workshop warmth (Repair Bay, Borescope Inspection)
    chords: [
      [130.81, 196.0, 246.94],
      [146.83, 220.0, 261.63],
      [110.0, 164.81, 220.0],
      [130.81, 196.0, 261.63],
    ],
    waveform: 'triangle',
    intervalMs: 4600,
    noteDurSec: 4.2,
    filterHz: 780,
    baseGain: 0.038,
  },
  celebration: {
    // Bright gold/champagne milestone atmosphere (Achievements, Certificates, Leaderboard)
    chords: [
      [261.63, 329.63, 392.0, 493.88],
      [293.66, 369.99, 440.0, 523.25],
      [329.63, 392.0, 493.88, 587.33],
      [261.63, 329.63, 392.0, 523.25],
    ],
    waveform: 'sine',
    intervalMs: 4000,
    noteDurSec: 3.7,
    filterHz: 1400,
    baseGain: 0.045,
    maxLoops: 6, // Celebration cadence settles cleanly instead of tiring loop
  },
};

function resolveMusicProfile(section: AeroAudioSection): SectionMusicProfile {
  switch (section) {
    case 'chapter-notes':
    case 'study-planner':
    case 'flashcards-glossary':
    case 'settings':
    case 'ai-assistant':
    case 'forum':
    case 'friends':
      return SECTION_MUSIC_PROFILES.study;
    case 'aircraft-hangar':
    case '360-explorer':
    case 'engine-lab':
      return SECTION_MUSIC_PROFILES.exhibition;
    case 'quiz-centre':
    case 'problem-solving':
    case 'cycle-builder':
    case 'engine-type-sorter':
    case 'fire-emergency-mission':
      return SECTION_MUSIC_PROFILES.assessment;
    case 'repair-bay':
    case 'engine-inspection':
    case 'build-the-engine':
    case 'oil-journey':
    case 'start-up-simulator':
    case 'fault-detective':
      return SECTION_MUSIC_PROFILES.workshop;
    case 'achievements':
    case 'certificates':
    case 'leaderboard':
      return SECTION_MUSIC_PROFILES.celebration;
    case 'powerplant-hub':
    default:
      return SECTION_MUSIC_PROFILES.command;
  }
}

class AeroAudioController {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private ambientBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private prefs: AudioPreferences = loadAudioPreferences();
  private activeSection: AeroAudioSection = 'dashboard';
  private activeAmbientProfile: HangarAmbientProfile = 'hangar-default';
  private ambientCleanup: (() => void) | null = null;
  private musicIntervalId: number | null = null;
  private activeFlybys = new Set<() => void>();
  private hasUserGesture = false;
  private listenersBound = false;
  private prefListeners = new Set<(prefs: AudioPreferences) => void>();

  constructor() {
    this.prefs = loadAudioPreferences();
    this.bindFirstGestureUnlock();
  }

  private bindFirstGestureUnlock(): void {
    if (typeof window === 'undefined' || this.listenersBound) return;
    this.listenersBound = true;

    const unlock = () => {
      this.hasUserGesture = true;
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (!this.prefs.muted) {
        if (this.prefs.musicEnabled && this.musicIntervalId === null) {
          this.startBackgroundMusic();
        }
        if (this.prefs.ambientEnabled && !this.ambientCleanup) {
          this.startAmbientHangar(this.activeAmbientProfile);
        }
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
  }

  public subscribe(listener: (prefs: AudioPreferences) => void): () => void {
    this.prefListeners.add(listener);
    return () => {
      this.prefListeners.delete(listener);
    };
  }

  private emitPreferences(): void {
    const snap = this.getPreferences();
    this.prefListeners.forEach((fn) => fn(snap));
  }

  public getPreferences(): AudioPreferences {
    return { ...this.prefs };
  }

  public getActiveSection(): AeroAudioSection {
    return this.activeSection;
  }

  public updatePreferences(next: Partial<AudioPreferences>): void {
    this.prefs = {
      ...this.prefs,
      ...next,
      masterVolume:
        next.masterVolume !== undefined
          ? clampVolume(next.masterVolume, this.prefs.masterVolume)
          : this.prefs.masterVolume,
      musicVolume:
        next.musicVolume !== undefined
          ? clampVolume(next.musicVolume, this.prefs.musicVolume)
          : this.prefs.musicVolume,
      sfxVolume:
        next.sfxVolume !== undefined
          ? clampVolume(next.sfxVolume, this.prefs.sfxVolume)
          : this.prefs.sfxVolume,
      ambientVolume:
        next.ambientVolume !== undefined
          ? clampVolume(next.ambientVolume, this.prefs.ambientVolume)
          : this.prefs.ambientVolume,
    };
    saveAudioPreferences(this.prefs);
    this.syncBusGains();

    if (this.prefs.muted || !this.prefs.ambientEnabled) {
      this.stopAmbientHangar();
    } else if (this.prefs.ambientEnabled && !this.ambientCleanup && this.hasUserGesture) {
      this.startAmbientHangar(this.activeAmbientProfile);
    }

    if (this.prefs.muted || !this.prefs.musicEnabled) {
      this.stopBackgroundMusic();
    } else if (this.prefs.musicEnabled && this.musicIntervalId === null && this.hasUserGesture) {
      this.startBackgroundMusic();
    }

    if (this.prefs.muted) {
      this.stopAllFlybys();
    }

    this.emitPreferences();
  }

  public toggleMute(): AudioPreferences {
    this.updatePreferences({ muted: !this.prefs.muted });
    return this.getPreferences();
  }

  public setActiveSection(section: AeroAudioSection): void {
    if (this.activeSection === section) return;
    this.activeSection = section;

    // Reset continuous workshop/hangar ambient tone cleanly across incompatible views
    if (section !== 'aircraft-hangar' && section !== '360-explorer') {
      this.stopAllFlybys();
    }

    if (this.prefs.ambientEnabled && !this.prefs.muted && this.hasUserGesture) {
      if (section === 'aircraft-hangar' || section === '360-explorer' || section === 'engine-lab') {
        this.startAmbientHangar(this.activeAmbientProfile);
      }
    }

    if (this.prefs.musicEnabled && !this.prefs.muted && this.hasUserGesture) {
      // Cross-transition seamlessly without overlapping intervals
      this.stopBackgroundMusic();
      this.startBackgroundMusic();
    }
  }

  private ensureAudioGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      try {
        const ctx = new AudioCtx();
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-16, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.004, ctx.currentTime);
        compressor.release.setValueAtTime(0.18, ctx.currentTime);

        const masterGain = ctx.createGain();
        const musicBus = ctx.createGain();
        const sfxBus = ctx.createGain();
        const ambientBus = ctx.createGain();

        musicBus.connect(compressor);
        sfxBus.connect(compressor);
        ambientBus.connect(compressor);
        compressor.connect(masterGain);
        masterGain.connect(ctx.destination);

        this.ctx = ctx;
        this.compressor = compressor;
        this.masterGain = masterGain;
        this.musicBus = musicBus;
        this.sfxBus = sfxBus;
        this.ambientBus = ambientBus;
        this.syncBusGains();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private syncBusGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const muted = this.prefs.muted;
    this.masterGain?.gain.setTargetAtTime(muted ? 0 : this.prefs.masterVolume, now, 0.04);
    this.musicBus?.gain.setTargetAtTime(
      !muted && this.prefs.musicEnabled ? this.prefs.musicVolume : 0,
      now,
      0.08
    );
    this.sfxBus?.gain.setTargetAtTime(
      !muted && this.prefs.sfxEnabled ? this.prefs.sfxVolume : 0,
      now,
      0.02
    );
    this.ambientBus?.gain.setTargetAtTime(
      !muted && this.prefs.ambientEnabled ? this.prefs.ambientVolume : 0,
      now,
      0.08
    );
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const durationSec = 3;
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    // Pink-weighted aviation air/turbine noise (Paul Kellet's filter)
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
      data[i] = Math.max(-1, Math.min(1, sample));
    }

    this.noiseBuffer = buffer;
    return buffer;
  }

  private scheduleTone(params: {
    ctx: AudioContext;
    bus: AudioNode;
    type: OscillatorType;
    freqStart: number;
    freqEnd?: number;
    gainPeak: number;
    delaySec?: number;
    durationSec: number;
    attackSec?: number;
    filterHz?: number;
    pan?: number;
  }): void {
    const {
      ctx,
      bus,
      type,
      freqStart,
      freqEnd,
      gainPeak,
      delaySec = 0,
      durationSec,
      attackSec = 0.012,
      filterHz,
      pan,
    } = params;
    const t0 = ctx.currentTime + delaySec;
    const tEnd = t0 + durationSec;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freqStart), t0);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), tEnd);
    }

    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(attackSec, durationSec * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, tEnd);

    let tail: AudioNode = osc;
    if (filterHz) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterHz, t0);
      tail.connect(filter);
      tail = filter;
    }

    tail.connect(gain);

    if (typeof pan === 'number' && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t0);
      gain.connect(panner);
      panner.connect(bus);
    } else {
      gain.connect(bus);
    }

    osc.start(t0);
    osc.stop(tEnd + 0.02);
  }

  private scheduleNoiseBurst(params: {
    ctx: AudioContext;
    bus: AudioNode;
    filterType: BiquadFilterType;
    freqStart: number;
    freqEnd?: number;
    q?: number;
    gainPeak: number;
    durationSec: number;
    delaySec?: number;
  }): void {
    const {
      ctx,
      bus,
      filterType,
      freqStart,
      freqEnd,
      q = 1.1,
      gainPeak,
      durationSec,
      delaySec = 0,
    } = params;
    const t0 = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, t0);
    filter.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + durationSec);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.06, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(t0);
    src.stop(t0 + durationSec + 0.02);
  }

  public playUiSound(kind: UiSoundKind): void {
    this.hasUserGesture = true;
    if (this.prefs.muted || !this.prefs.sfxEnabled) return;
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.sfxBus) return;

    const bus = this.sfxBus;

    switch (kind) {
      case 'click':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 520,
          freqEnd: 260,
          gainPeak: 0.14,
          durationSec: 0.055,
          attackSec: 0.004,
        });
        break;

      case 'hoverTick':
        this.scheduleTone({
          ctx,
          bus,
          type: 'triangle',
          freqStart: 880,
          freqEnd: 640,
          gainPeak: 0.035,
          durationSec: 0.028,
          attackSec: 0.003,
        });
        break;

      case 'nav':
        this.scheduleTone({
          ctx,
          bus,
          type: 'triangle',
          freqStart: 392,
          freqEnd: 523.25,
          gainPeak: 0.12,
          durationSec: 0.085,
          attackSec: 0.006,
          filterHz: 1800,
        });
        this.scheduleNoiseBurst({
          ctx,
          bus,
          filterType: 'bandpass',
          freqStart: 1600,
          gainPeak: 0.03,
          durationSec: 0.04,
        });
        break;

      case 'card':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 290,
          freqEnd: 410,
          gainPeak: 0.11,
          durationSec: 0.075,
          attackSec: 0.005,
        });
        break;

      case 'tab':
        this.scheduleTone({
          ctx,
          bus,
          type: 'triangle',
          freqStart: 360,
          freqEnd: 540,
          gainPeak: 0.11,
          durationSec: 0.08,
          attackSec: 0.006,
        });
        break;

      case 'modalOpen':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 440,
          gainPeak: 0.1,
          durationSec: 0.14,
        });
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 659.25,
          gainPeak: 0.09,
          delaySec: 0.05,
          durationSec: 0.18,
        });
        break;

      case 'quizStart':
        [440, 554.37, 659.25].forEach((f, idx) => {
          this.scheduleTone({
            ctx,
            bus,
            type: 'triangle',
            freqStart: f,
            gainPeak: 0.14,
            delaySec: idx * 0.075,
            durationSec: 0.22,
            filterHz: 2400,
          });
        });
        break;

      case 'quizSelect':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 620,
          freqEnd: 740,
          gainPeak: 0.1,
          durationSec: 0.05,
          attackSec: 0.004,
        });
        break;

      case 'quizCorrect':
      case 'success':
      case 'confirm':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 523.25,
          gainPeak: 0.16,
          delaySec: 0,
          durationSec: 0.18,
        });
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 659.25,
          gainPeak: 0.16,
          delaySec: 0.075,
          durationSec: 0.2,
        });
        this.scheduleTone({
          ctx,
          bus,
          type: 'triangle',
          freqStart: 783.99,
          gainPeak: 0.15,
          delaySec: 0.15,
          durationSec: 0.34,
        });
        break;

      case 'quizWrong':
      case 'error':
        this.scheduleTone({
          ctx,
          bus,
          type: 'triangle',
          freqStart: 220,
          freqEnd: 175,
          gainPeak: 0.14,
          delaySec: 0,
          durationSec: 0.16,
          filterHz: 900,
        });
        this.scheduleTone({
          ctx,
          bus,
          type: 'triangle',
          freqStart: 175,
          freqEnd: 138,
          gainPeak: 0.13,
          delaySec: 0.1,
          durationSec: 0.22,
          filterHz: 750,
        });
        break;

      case 'quizComplete':
      case 'moduleComplete':
        [392.0, 493.88, 587.33, 783.99].forEach((f, idx) => {
          this.scheduleTone({
            ctx,
            bus,
            type: 'sine',
            freqStart: f,
            gainPeak: 0.14,
            delaySec: idx * 0.08,
            durationSec: 0.36,
          });
        });
        break;

      case 'xp':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 587.33,
          freqEnd: 932.33,
          gainPeak: 0.14,
          durationSec: 0.17,
        });
        break;

      case 'achievementNormal':
        [523.25, 659.25, 783.99].forEach((f, idx) => {
          this.scheduleTone({
            ctx,
            bus,
            type: 'triangle',
            freqStart: f,
            gainPeak: 0.16,
            delaySec: idx * 0.07,
            durationSec: 0.35,
            filterHz: 2600,
          });
        });
        break;

      case 'achievement':
      case 'achievementRare':
      case 'certificate':
        [440, 554.37, 659.25, 880, 1108.73].forEach((f, idx) => {
          this.scheduleTone({
            ctx,
            bus,
            type: idx >= 3 ? 'sine' : 'triangle',
            freqStart: f,
            gainPeak: 0.17,
            delaySec: idx * 0.075,
            durationSec: 0.48,
            filterHz: 3200,
          });
        });
        break;

      case 'levelup':
      case 'achievementMilestone':
        // Warm brassy root + ascending harmonic bells
        this.scheduleTone({
          ctx,
          bus,
          type: 'sawtooth',
          freqStart: 220,
          gainPeak: 0.11,
          durationSec: 0.72,
          filterHz: 950,
        });
        [440, 554.37, 659.25, 880, 1174.66, 1318.51].forEach((f, idx) => {
          this.scheduleTone({
            ctx,
            bus,
            type: 'triangle',
            freqStart: f,
            gainPeak: 0.17,
            delaySec: idx * 0.085,
            durationSec: 0.56,
            filterHz: 3600,
          });
        });
        break;
    }
  }

  public playAviationSound(kind: AviationSoundKind): void {
    this.hasUserGesture = true;
    if (this.prefs.muted || !this.prefs.sfxEnabled) return;
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.sfxBus) return;

    const bus = this.sfxBus;

    switch (kind) {
      case 'startup':
      case 'takeoff':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sawtooth',
          freqStart: 68,
          freqEnd: 410,
          gainPeak: 0.14,
          durationSec: 1.35,
          attackSec: 0.25,
          filterHz: 1400,
        });
        this.scheduleNoiseBurst({
          ctx,
          bus,
          filterType: 'bandpass',
          freqStart: 240,
          freqEnd: 1650,
          q: 1.4,
          gainPeak: 0.2,
          durationSec: 1.4,
        });
        break;

      case 'shutdown':
      case 'landing':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sawtooth',
          freqStart: 320,
          freqEnd: 55,
          gainPeak: 0.12,
          durationSec: 1.15,
          filterHz: 1100,
        });
        this.scheduleNoiseBurst({
          ctx,
          bus,
          filterType: 'lowpass',
          freqStart: 1200,
          freqEnd: 180,
          gainPeak: 0.16,
          durationSec: 1.15,
        });
        break;

      case 'spoolup':
      case 'accel':
        this.scheduleTone({
          ctx,
          bus,
          type: 'triangle',
          freqStart: 135,
          freqEnd: 620,
          gainPeak: 0.14,
          durationSec: 0.72,
          filterHz: 2000,
        });
        this.scheduleNoiseBurst({
          ctx,
          bus,
          filterType: 'bandpass',
          freqStart: 420,
          freqEnd: 1800,
          gainPeak: 0.14,
          durationSec: 0.7,
        });
        break;

      case 'idle':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 88,
          freqEnd: 92,
          gainPeak: 0.11,
          durationSec: 0.45,
        });
        this.scheduleNoiseBurst({
          ctx,
          bus,
          filterType: 'lowpass',
          freqStart: 320,
          gainPeak: 0.08,
          durationSec: 0.45,
        });
        break;

      case 'rotateTick':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 720,
          freqEnd: 460,
          gainPeak: 0.075,
          durationSec: 0.045,
          attackSec: 0.004,
        });
        break;

      case 'zoomServo':
        this.scheduleNoiseBurst({
          ctx,
          bus,
          filterType: 'bandpass',
          freqStart: 950,
          freqEnd: 1550,
          q: 3.0,
          gainPeak: 0.06,
          durationSec: 0.12,
        });
        break;

      case 'liverySwap':
        this.scheduleNoiseBurst({
          ctx,
          bus,
          filterType: 'highpass',
          freqStart: 2200,
          freqEnd: 3800,
          gainPeak: 0.075,
          durationSec: 0.16,
        });
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 587.33,
          freqEnd: 880,
          gainPeak: 0.1,
          delaySec: 0.04,
          durationSec: 0.18,
        });
        break;

      case 'fullscreenToggle':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 330,
          freqEnd: 660,
          gainPeak: 0.11,
          durationSec: 0.14,
        });
        break;

      case 'scanHotspot':
      case 'inspection':
        this.scheduleTone({
          ctx,
          bus,
          type: 'sine',
          freqStart: 780,
          freqEnd: 1040,
          gainPeak: 0.1,
          durationSec: 0.12,
        });
        break;

      case 'grab':
        this.scheduleTone({
          ctx,
          bus,
          type: 'triangle',
          freqStart: 240,
          freqEnd: 520,
          gainPeak: 0.13,
          durationSec: 0.11,
        });
        break;

      case 'returnTool':
        this.scheduleTone({
          ctx,
          bus,
          type: 'triangle',
          freqStart: 460,
          freqEnd: 220,
          gainPeak: 0.12,
          durationSec: 0.12,
        });
        break;

      case 'ratchet':
        this.scheduleTone({
          ctx,
          bus,
          type: 'square',
          freqStart: 640,
          freqEnd: 290,
          gainPeak: 0.075,
          durationSec: 0.042,
          attackSec: 0.002,
          filterHz: 2200,
        });
        break;

      case 'grind':
        this.scheduleNoiseBurst({
          ctx,
          bus,
          filterType: 'bandpass',
          freqStart: 1200,
          freqEnd: 1700,
          q: 2.2,
          gainPeak: 0.09,
          durationSec: 0.1,
        });
        this.scheduleTone({
          ctx,
          bus,
          type: 'sawtooth',
          freqStart: 195,
          freqEnd: 235,
          gainPeak: 0.06,
          durationSec: 0.1,
          filterHz: 1100,
        });
        break;

      case 'tool':
        this.scheduleTone({
          ctx,
          bus,
          type: 'square',
          freqStart: 360,
          freqEnd: 480,
          gainPeak: 0.08,
          durationSec: 0.1,
          filterHz: 1600,
        });
        break;
    }
  }

  public playAircraftSelect(category: string): void {
    this.hasUserGesture = true;
    if (this.prefs.muted || !this.prefs.sfxEnabled) return;
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.sfxBus) return;

    const bus = this.sfxBus;
    const lower = category.toLowerCase();

    if (lower.includes('military')) {
      // Twin-spool crisp fighter whine + telemetry chirp
      this.scheduleTone({
        ctx,
        bus,
        type: 'sawtooth',
        freqStart: 180,
        freqEnd: 540,
        gainPeak: 0.09,
        durationSec: 0.34,
        filterHz: 1800,
      });
      this.scheduleNoiseBurst({
        ctx,
        bus,
        filterType: 'bandpass',
        freqStart: 600,
        freqEnd: 1900,
        gainPeak: 0.12,
        durationSec: 0.34,
      });
    } else if (lower.includes('helicopter')) {
      // Rhythmic rotor blade pulses
      for (let i = 0; i < 4; i++) {
        this.scheduleNoiseBurst({
          ctx,
          bus,
          filterType: 'lowpass',
          freqStart: 240,
          gainPeak: 0.15,
          durationSec: 0.075,
          delaySec: i * 0.085,
        });
      }
    } else if (lower.includes('general')) {
      // Warm prop hum + crisp avionics chime
      this.scheduleTone({
        ctx,
        bus,
        type: 'triangle',
        freqStart: 115,
        freqEnd: 145,
        gainPeak: 0.11,
        durationSec: 0.28,
        filterHz: 600,
      });
      this.scheduleTone({
        ctx,
        bus,
        type: 'sine',
        freqStart: 523.25,
        gainPeak: 0.09,
        delaySec: 0.05,
        durationSec: 0.18,
      });
    } else {
      // Commercial high-bypass turbofan smooth airflow + subtle cabin chime
      this.scheduleNoiseBurst({
        ctx,
        bus,
        filterType: 'bandpass',
        freqStart: 320,
        freqEnd: 780,
        gainPeak: 0.12,
        durationSec: 0.38,
      });
      this.scheduleTone({
        ctx,
        bus,
        type: 'sine',
        freqStart: 440,
        freqEnd: 659.25,
        gainPeak: 0.08,
        delaySec: 0.04,
        durationSec: 0.24,
      });
    }
  }

  public playFlybySequence(options: FlybyOptions = {}): FlybyPlaybackHandle {
    this.hasUserGesture = true;
    const noop: FlybyPlaybackHandle = { stop: () => {} };
    if (this.prefs.muted || !this.prefs.sfxEnabled) return noop;
    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.sfxBus) return noop;

    const duration = Math.max(1.8, Math.min(6, options.durationSec ?? 3.2));
    const intensity = clampVolume(options.intensity ?? 0.85, 0.85);
    const dir = options.direction === 'rtl' ? -1 : 1;
    const now = ctx.currentTime;
    const isHelicopter = (options.category || '').toLowerCase().includes('helicopter');
    const isMilitary = (options.category || '').toLowerCase().includes('military');

    const panner =
      typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';

    const flybyGain = ctx.createGain();
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = this.getNoiseBuffer(ctx);
    noiseSrc.loop = true;

    osc1.type = isHelicopter ? 'triangle' : 'sawtooth';
    osc2.type = 'sine';

    const oscGain = ctx.createGain();
    const noiseGain = ctx.createGain();
    oscGain.gain.setValueAtTime(isMilitary ? 0.18 : 0.12, now);
    noiseGain.gain.setValueAtTime(isMilitary ? 0.38 : 0.3, now);

    // Distance attenuation + Doppler frequency/filter + L->R stereo pan curve (24 steps)
    const steps = 24;
    const baseFreq1 = isHelicopter ? 64 : isMilitary ? 210 : 145;
    const baseFreq2 = isHelicopter ? 128 : isMilitary ? 640 : 390;

    flybyGain.gain.setValueAtTime(0.0001, now);
    for (let i = 0; i <= steps; i++) {
      const u = i / steps; // 0..1
      const t = now + u * duration;
      const x = (u * 2 - 1) * dir; // -1 -> +1 (or +1 -> -1)
      const absPos = u * 2 - 1;
      const dist = Math.sqrt(absPos * absPos + 0.16);
      const proximity = Math.min(1, 0.18 / (dist * dist));
      // Fade cleanly near entry & exit
      const edgeFade = Math.sin(Math.PI * u);
      const env = Math.max(0.0001, proximity * edgeFade * 0.42 * intensity);

      // Doppler shift: higher approaching (u < 0.5), dropping sharply overhead -> receding (u > 0.5)
      const doppler = 1.24 - 0.52 * (1 / (1 + Math.exp(-(u - 0.48) * 9)));
      const cutoff = 380 + proximity * (isMilitary ? 3200 : 2100);

      flybyGain.gain.linearRampToValueAtTime(env, t);
      osc1.frequency.linearRampToValueAtTime(baseFreq1 * doppler, t);
      osc2.frequency.linearRampToValueAtTime(baseFreq2 * doppler, t);
      filter.frequency.linearRampToValueAtTime(cutoff, t);
      panner?.pan.linearRampToValueAtTime(x * 0.88, t);
    }
    flybyGain.gain.linearRampToValueAtTime(0.0001, now + duration);

    osc1.connect(oscGain);
    osc2.connect(oscGain);
    oscGain.connect(filter);
    noiseSrc.connect(noiseGain);
    noiseGain.connect(filter);
    filter.connect(flybyGain);

    if (panner) {
      flybyGain.connect(panner);
      panner.connect(this.sfxBus);
    } else {
      flybyGain.connect(this.sfxBus);
    }

    osc1.start(now);
    osc2.start(now);
    noiseSrc.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
    noiseSrc.stop(now + duration + 0.05);

    let stopped = false;
    const stop = () => {
      if (stopped) return;
      stopped = true;
      this.activeFlybys.delete(stop);
      try {
        const t = ctx.currentTime;
        flybyGain.gain.cancelScheduledValues(t);
        flybyGain.gain.setTargetAtTime(0.0001, t, 0.04);
        window.setTimeout(() => {
          try {
            osc1.stop();
            osc2.stop();
            noiseSrc.stop();
            osc1.disconnect();
            osc2.disconnect();
            noiseSrc.disconnect();
            flybyGain.disconnect();
          } catch {
            // Ignore already-stopped nodes
          }
        }, 160);
      } catch {
        // Ignore teardown issues
      }
    };

    this.activeFlybys.add(stop);
    window.setTimeout(() => {
      this.activeFlybys.delete(stop);
    }, duration * 1000 + 250);

    return { stop };
  }

  public stopAllFlybys(): void {
    Array.from(this.activeFlybys).forEach((stopFn) => stopFn());
    this.activeFlybys.clear();
  }

  public startAmbientHangar(profile: HangarAmbientProfile = this.activeAmbientProfile): void {
    this.activeAmbientProfile = profile;
    if (typeof window === 'undefined' || this.prefs.muted || !this.prefs.ambientEnabled) return;

    // Ensure no stacked ambient layers ever exist
    if (this.ambientCleanup) {
      this.ambientCleanup();
      this.ambientCleanup = null;
    }

    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.ambientBus) return;

    try {
      const now = ctx.currentTime;
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = this.getNoiseBuffer(ctx);
      noiseSrc.loop = true;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'lowpass';
      const filterHz =
        profile === 'military'
          ? 340
          : profile === 'helicopters'
            ? 240
            : profile === 'commercial'
              ? 300
              : 270;
      noiseFilter.frequency.setValueAtTime(filterHz, now);

      const droneOsc = ctx.createOscillator();
      droneOsc.type = 'sine';
      droneOsc.frequency.setValueAtTime(
        profile === 'helicopters' ? 48 : profile === 'military' ? 68 : 58,
        now
      );

      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.08, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.14, now);

      const layerGain = ctx.createGain();
      layerGain.gain.setValueAtTime(0.0001, now);
      layerGain.gain.linearRampToValueAtTime(1.0, now + 1.2);

      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(layerGain);

      droneOsc.connect(droneGain);
      droneGain.connect(layerGain);

      layerGain.connect(this.ambientBus);
      noiseSrc.start(now);
      droneOsc.start(now);

      let tornDown = false;
      this.ambientCleanup = () => {
        if (tornDown) return;
        tornDown = true;
        try {
          const t = ctx.currentTime;
          layerGain.gain.cancelScheduledValues(t);
          layerGain.gain.setTargetAtTime(0.0001, t, 0.16);
          window.setTimeout(() => {
            try {
              noiseSrc.stop();
              droneOsc.stop();
              noiseSrc.disconnect();
              droneOsc.disconnect();
              layerGain.disconnect();
            } catch {
              // Ignore teardown
            }
          }, 420);
        } catch {
          // Ignore teardown
        }
      };
    } catch {
      this.ambientCleanup = null;
    }
  }

  public stopAmbientHangar(): void {
    if (!this.ambientCleanup) return;
    this.ambientCleanup();
    this.ambientCleanup = null;
  }

  public startBackgroundMusic(): void {
    if (this.musicIntervalId !== null || typeof window === 'undefined') return;
    if (this.prefs.muted || !this.prefs.musicEnabled) return;

    const ctx = this.ensureAudioGraph();
    if (!ctx || !this.musicBus) return;

    const profile = resolveMusicProfile(this.activeSection);
    let chordIndex = 0;
    let loopCount = 0;

    const playChord = () => {
      if (this.prefs.muted || !this.prefs.musicEnabled) return;
      const activeCtx = this.ensureAudioGraph();
      if (!activeCtx || !this.musicBus) return;

      if (profile.maxLoops && loopCount >= profile.maxLoops) {
        this.stopBackgroundMusic();
        return;
      }

      const chord = profile.chords[chordIndex];
      chordIndex = (chordIndex + 1) % profile.chords.length;
      if (chordIndex === 0) loopCount += 1;

      chord.forEach((freq, idx) => {
        this.scheduleTone({
          ctx: activeCtx,
          bus: this.musicBus!,
          type: idx === 0 ? 'sine' : profile.waveform,
          freqStart: freq,
          gainPeak: profile.baseGain * (idx === 0 ? 1.15 : 0.85),
          delaySec: idx * 0.08,
          durationSec: profile.noteDurSec,
          attackSec: 0.9,
          filterHz: profile.filterHz,
        });
      });
    };

    playChord();
    this.musicIntervalId = window.setInterval(playChord, profile.intervalMs);
  }

  public stopBackgroundMusic(): void {
    if (this.musicIntervalId !== null) {
      clearInterval(this.musicIntervalId);
      this.musicIntervalId = null;
    }
  }
}

export const aeroAudio = new AeroAudioController();
