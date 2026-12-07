import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Music,
  Plane,
  RotateCcw,
  Sliders,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { aeroAudio, DEFAULT_AUDIO_PREFERENCES } from '../../lib/audio';
import { AudioPreferences } from '../../types/audio';
import { AeroButton, AeroModal } from '../ui';

interface AudioSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AudioSettingsModal: React.FC<AudioSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [prefs, setPrefs] = useState<AudioPreferences>(() => aeroAudio.getPreferences());
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setPrefs(aeroAudio.getPreferences());
    return aeroAudio.subscribe((updated) => setPrefs(updated));
  }, []);

  const updateAndSync = (next: Partial<AudioPreferences>) => {
    const updated = { ...prefs, ...next };
    setPrefs(updated);
    aeroAudio.updatePreferences(next);
  };

  const handleReset = () => {
    setPrefs(DEFAULT_AUDIO_PREFERENCES);
    aeroAudio.updatePreferences(DEFAULT_AUDIO_PREFERENCES);
    setFeedback('Audio preferences reset to default settings.');
    window.setTimeout(() => setFeedback(null), 3000);
  };

  return (
    <AeroModal
      open={isOpen}
      onClose={onClose}
      title="AeroLearn Immersive Sound System"
      description="Control adaptive background music, Hangar atmosphere, jet Doppler flyby & UI sound effects."
      size="lg"
    >
      <div className="space-y-5">
        {feedback && (
          <div className="px-3.5 py-2.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-success-soft)] border border-[var(--aero-success-border)] text-xs text-[var(--aero-success-text)] font-medium flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{feedback}</span>
          </div>
        )}

        {/* Master Audio Control & Global Mute */}
        <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-accent-text)] flex items-center justify-center">
                {prefs.muted ? (
                  <VolumeX className="w-4 h-4 text-[var(--aero-error-text)]" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--aero-text-primary)]">
                  Master Audio &amp; Global Mute
                </div>
                <div className="text-xs text-[var(--aero-text-muted)]">
                  Saved locally across sessions · respects browser gesture rules
                </div>
              </div>
            </div>
            <AeroButton
              variant={prefs.muted ? 'danger' : 'secondary'}
              size="sm"
              onClick={() => updateAndSync({ muted: !prefs.muted })}
            >
              {prefs.muted ? 'Muted All' : 'Active (Unmuted)'}
            </AeroButton>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--aero-border-subtle)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--aero-text-secondary)]">Master Volume</span>
              <span className="font-mono tabular-nums text-[var(--aero-text-muted)]">
                {Math.round(prefs.masterVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={prefs.masterVolume}
              aria-label="Master Volume"
              onChange={(e) => updateAndSync({ masterVolume: parseFloat(e.target.value) })}
              className="w-full accent-[var(--aero-secondary)] cursor-pointer"
            />
          </div>
        </div>

        {/* Section-Adaptive Background Music */}
        <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-secondary)] flex items-center justify-center">
                <Music className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--aero-text-primary)]">
                  Adaptive Section Music
                </div>
                <div className="text-xs text-[var(--aero-text-muted)]">
                  Transitions smoothly between calm study notes, hangar exhibition &amp; quiz focus
                </div>
              </div>
            </div>
            <AeroButton
              variant={prefs.musicEnabled ? 'navy' : 'secondary'}
              size="sm"
              onClick={() => {
                const next = !prefs.musicEnabled;
                updateAndSync({ musicEnabled: next, muted: next ? false : prefs.muted });
                if (next) aeroAudio.startBackgroundMusic();
                else aeroAudio.stopBackgroundMusic();
              }}
            >
              {prefs.musicEnabled ? 'Music On' : 'Music Off'}
            </AeroButton>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--aero-border-subtle)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--aero-text-secondary)]">Music Volume</span>
              <span className="font-mono tabular-nums text-[var(--aero-text-muted)]">
                {Math.round(prefs.musicVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={prefs.musicVolume}
              aria-label="Music Volume"
              onChange={(e) => updateAndSync({ musicVolume: parseFloat(e.target.value) })}
              className="w-full accent-[var(--aero-secondary)] cursor-pointer"
            />
          </div>
        </div>

        {/* Ambient Hangar Atmosphere */}
        <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-highlight)] flex items-center justify-center">
                <Wind className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--aero-text-primary)]">
                  Hangar Atmosphere &amp; Airframe Ambience
                </div>
                <div className="text-xs text-[var(--aero-text-muted)]">
                  Distant hangar airflow, turbine hum &amp; subtle environmental acoustics
                </div>
              </div>
            </div>
            <AeroButton
              variant={prefs.ambientEnabled ? 'navy' : 'secondary'}
              size="sm"
              onClick={() => {
                const next = !prefs.ambientEnabled;
                updateAndSync({ ambientEnabled: next, muted: next ? false : prefs.muted });
                if (next) aeroAudio.startAmbientHangar();
                else aeroAudio.stopAmbientHangar();
              }}
            >
              {prefs.ambientEnabled ? 'Hangar On' : 'Hangar Off'}
            </AeroButton>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[var(--aero-border-subtle)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--aero-text-secondary)]">Ambient Volume</span>
              <span className="font-mono tabular-nums text-[var(--aero-text-muted)]">
                {Math.round(prefs.ambientVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={prefs.ambientVolume}
              aria-label="Ambient Volume"
              onChange={(e) => updateAndSync({ ambientVolume: parseFloat(e.target.value) })}
              className="w-full accent-[var(--aero-secondary)] cursor-pointer"
            />
          </div>
        </div>

        {/* Interactive SFX & Acoustic Previews */}
        <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-accent-cyan)] flex items-center justify-center">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--aero-text-primary)]">
                  UI, Quiz, Aircraft &amp; Flyby SFX
                </div>
                <div className="text-xs text-[var(--aero-text-muted)]">
                  Varied interaction feedback, quiz cues, 3D explorer servos &amp; jet flybys
                </div>
              </div>
            </div>
            <AeroButton
              variant={prefs.sfxEnabled ? 'navy' : 'secondary'}
              size="sm"
              onClick={() => updateAndSync({ sfxEnabled: !prefs.sfxEnabled })}
            >
              {prefs.sfxEnabled ? 'SFX Enabled' : 'SFX Off'}
            </AeroButton>
          </div>

          <div className="space-y-3 pt-2 border-t border-[var(--aero-border-subtle)]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--aero-text-secondary)]">SFX Volume</span>
              <span className="font-mono tabular-nums text-[var(--aero-text-muted)]">
                {Math.round(prefs.sfxVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={prefs.sfxVolume}
              aria-label="SFX Volume"
              onChange={(e) => updateAndSync({ sfxVolume: parseFloat(e.target.value) })}
              className="w-full accent-[var(--aero-secondary)] cursor-pointer"
            />

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-xs text-[var(--aero-text-muted)] mr-1">Preview Cues:</span>
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={() => aeroAudio.playUiSound('quizCorrect')}
              >
                Quiz Correct
              </AeroButton>
              <AeroButton
                variant="secondary"
                size="sm"
                leftIcon={<Award className="w-3.5 h-3.5" />}
                onClick={() => aeroAudio.playUiSound('achievementMilestone')}
              >
                Milestone Fanfare
              </AeroButton>
              <AeroButton
                variant="secondary"
                size="sm"
                leftIcon={<Plane className="w-3.5 h-3.5" />}
                onClick={() =>
                  aeroAudio.playFlybySequence({
                    category: 'Military Aircraft',
                    durationSec: 2.6,
                    direction: 'ltr',
                  })
                }
              >
                Test Doppler Flyby
              </AeroButton>
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={() => aeroAudio.playAviationSound('startup')}
              >
                Jet Spool
              </AeroButton>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[var(--aero-border)]">
          <AeroButton
            variant="ghost"
            size="sm"
            onClick={handleReset}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Reset Defaults
          </AeroButton>
          <AeroButton variant="navy" onClick={onClose}>
            Close Audio Settings
          </AeroButton>
        </div>
      </div>
    </AeroModal>
  );
};
