import React from 'react';
import { Award, Compass, Crown, Sparkles, TrendingUp, Trophy, Zap } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AchievementStatus, StudentLevelInfo } from '../../types/gamification';
import {
  AERO_MOTION,
  AeroAnimatedNumber,
  AeroButton,
  AeroCelebrationBurst,
  AeroModal,
  AeroProgressBar,
  AeroStatusBadge,
} from '../ui';

export interface XpGainFeedbackItem {
  id: string;
  xpAmount: number;
  label: string;
  detail?: string;
}

interface XpGainToastProps {
  feedback: XpGainFeedbackItem | null;
  onDismiss: () => void;
}

export const XpGainToast: React.FC<XpGainToastProps> = ({ feedback, onDismiss }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-live="polite"
      className="fixed top-20 right-4 z-50 pointer-events-none flex flex-col items-end gap-2"
    >
      <AnimatePresence>
        {feedback && (
          <motion.div
            key={feedback.id}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.94 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.22, ease: AERO_MOTION.easings.settle }}
            onClick={onDismiss}
            className="pointer-events-auto cursor-pointer rounded-[var(--aero-radius-xl)] bg-[#141A24] border border-amber-400/60 text-white px-4 py-3 shadow-[var(--aero-shadow-glow-amber)] flex items-center gap-3 max-w-xs"
          >
            <div className="w-9 h-9 rounded-[var(--aero-radius-lg)] bg-amber-400/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-amber-300" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-mono tabular-nums font-bold text-amber-300">
                +<AeroAnimatedNumber value={feedback.xpAmount} durationMs={320} /> XP Earned
              </div>
              <div className="text-xs font-semibold text-white truncate">{feedback.label}</div>
              {feedback.detail && (
                <div className="text-[11px] text-slate-300 truncate">{feedback.detail}</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export interface AchievementUnlockEventData {
  achievement: AchievementStatus;
  celebrationKey: number;
  additionalCount?: number;
}

interface AchievementUnlockModalProps {
  event: AchievementUnlockEventData | null;
  onClose: () => void;
  onViewCertificates: () => void;
}

export const AchievementUnlockModal: React.FC<AchievementUnlockModalProps> = ({
  event,
  onClose,
  onViewCertificates,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const tier = event?.achievement.tier ?? 'gold';
  const isRare = tier === 'gold' || tier === 'platinum' || tier === 'diamond';

  return (
    <>
      <AeroCelebrationBurst triggerKey={event?.celebrationKey ?? 0} />
      <AeroModal
        open={Boolean(event)}
        onClose={onClose}
        title="Achievement Unlocked"
        description="Official AeroLearn Student Milestone"
        size="md"
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2.5 w-full">
            {event?.additionalCount && event.additionalCount > 0 ? (
              <span className="text-xs font-medium text-[var(--aero-text-muted)]">
                +{event.additionalCount} additional unlock queued
              </span>
            ) : (
              <span className="text-xs font-medium text-[var(--aero-text-muted)]">
                Recorded on your Academy Certificate Ledger
              </span>
            )}
            <div className="flex items-center gap-2 ml-auto">
              <AeroButton variant="secondary" size="sm" onClick={onClose}>
                Continue
              </AeroButton>
              <AeroButton
                variant="accent"
                size="sm"
                onClick={() => {
                  onClose();
                  onViewCertificates();
                }}
                leftIcon={<Award className="w-3.5 h-3.5" />}
              >
                View Certificates
              </AeroButton>
            </div>
          </div>
        }
      >
        {event && (
          <div className="space-y-4">
            <motion.div
              initial={prefersReducedMotion ? false : { scale: 0.92, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: AERO_MOTION.easings.settle }}
              className={`relative overflow-hidden rounded-[var(--aero-radius-xl)] p-5 border ${
                isRare
                  ? 'bg-gradient-to-br from-[#231B0E] via-[#2F2312] to-[#1A1612] border-amber-400/60 text-white'
                  : 'bg-gradient-to-br from-[#132028] via-[#172830] to-[#111921] border-teal-400/50 text-white'
              }`}
            >
              <div className="relative z-10 flex items-center gap-4">
                <motion.div
                  initial={prefersReducedMotion ? false : { rotate: -14, scale: 0.8 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ duration: 0.38, ease: AERO_MOTION.easings.settle }}
                  className={`w-16 h-16 rounded-2xl flex flex-col items-center justify-center shrink-0 shadow-[var(--aero-shadow-lg)] ${
                    isRare
                      ? 'bg-gradient-to-br from-amber-300 via-amber-400 to-yellow-600 text-stone-950'
                      : 'bg-gradient-to-br from-teal-300 to-emerald-500 text-slate-950'
                  }`}
                >
                  {tier === 'diamond' || tier === 'platinum' ? (
                    <Crown className="w-7 h-7" aria-hidden="true" />
                  ) : (
                    <Trophy className="w-7 h-7" aria-hidden="true" />
                  )}
                </motion.div>

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <AeroStatusBadge
                      tone={isRare ? 'warning' : 'nominal'}
                      label={`${tier.toUpperCase()} TIER`}
                      icon={<Sparkles className="w-3 h-3" aria-hidden="true" />}
                    />
                    <span className="text-[11px] font-mono uppercase tracking-wider text-amber-200/90">
                      {event.achievement.category}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-display font-bold text-white leading-tight">
                    {event.achievement.title}
                  </h3>
                  <p className="text-xs text-stone-200 leading-relaxed">
                    {event.achievement.description}
                  </p>
                </div>
              </div>
            </motion.div>

            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs">
              <span className="text-[var(--aero-text-secondary)]">
                Criteria Met: <strong className="text-[var(--aero-text-primary)]">{event.achievement.requirementLabel}</strong>
              </span>
              <span className="font-mono font-bold text-amber-600 dark:text-amber-300 shrink-0">
                +{event.achievement.xpReward} XP Bonus
              </span>
            </div>
          </div>
        )}
      </AeroModal>
    </>
  );
};

export interface LevelUpEventData {
  previousLevel: number;
  levelInfo: StudentLevelInfo;
  celebrationKey: number;
}

interface LevelUpCelebrationModalProps {
  event: LevelUpEventData | null;
  onClose: () => void;
  onViewProgress: () => void;
}

export const LevelUpCelebrationModal: React.FC<LevelUpCelebrationModalProps> = ({
  event,
  onClose,
  onViewProgress,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <>
      <AeroCelebrationBurst triggerKey={event?.celebrationKey ?? 0} />
      <AeroModal
        open={Boolean(event)}
        onClose={onClose}
        title={event ? `Student Level ${event.levelInfo.level} Unlocked` : 'Level Up'}
        description="Academy XP Progression Milestone"
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2.5">
            <AeroButton variant="secondary" size="sm" onClick={onClose}>
              Continue Learning
            </AeroButton>
            <AeroButton
              variant="accent"
              size="sm"
              onClick={() => {
                onClose();
                onViewProgress();
              }}
              leftIcon={<TrendingUp className="w-3.5 h-3.5" />}
            >
              View My Progress
            </AeroButton>
          </div>
        }
      >
        {event && (
          <div className="space-y-4">
            <motion.div
              initial={prefersReducedMotion ? false : { scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.25, ease: AERO_MOTION.easings.settle }}
              className="rounded-[var(--aero-radius-xl)] bg-gradient-to-br from-[#1C1610] via-[#261E14] to-[#121923] aero-blueprint-grid border border-amber-400/55 p-5 text-white flex items-center gap-4"
            >
              <div className="w-16 h-16 rounded-[var(--aero-radius-xl)] bg-gradient-to-br from-amber-300 to-amber-500 text-stone-950 flex flex-col items-center justify-center shrink-0 shadow-[var(--aero-shadow-md)]">
                <span className="text-[10px] font-mono uppercase font-bold leading-none">LVL</span>
                <span className="text-2xl font-display font-bold tabular-nums leading-tight">
                  {event.levelInfo.level}
                </span>
              </div>
              <div className="min-w-0 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Promoted from Level {event.previousLevel} to Level {event.levelInfo.level}
                </div>
                <div className="text-lg font-display font-bold text-white">
                  {event.levelInfo.tierName}
                </div>
                <p className="text-xs text-stone-200 leading-relaxed">
                  {event.levelInfo.tierDescription}
                </p>
              </div>
            </motion.div>

            <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--aero-text-primary)]">
                  <Compass className="w-3.5 h-3.5 text-[var(--aero-secondary)]" aria-hidden="true" />
                  Total Academy XP
                </span>
                <span className="font-mono tabular-nums font-bold text-[var(--aero-accent-text)]">
                  {event.levelInfo.totalXp.toLocaleString()} XP
                </span>
              </div>
              <AeroProgressBar
                value={event.levelInfo.xpIntoLevel}
                max={event.levelInfo.xpNeededForLevel}
                tone="cyan"
                size="sm"
                label={
                  event.levelInfo.isMaxLevel
                    ? 'Maximum Level Reached'
                    : `Progress toward Level ${event.levelInfo.level + 1}`
                }
                valueLabel={
                  event.levelInfo.isMaxLevel
                    ? 'MAX'
                    : `${event.levelInfo.xpToNextLevel.toLocaleString()} XP remaining`
                }
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-[var(--aero-text-muted)]">
              <Award className="w-4 h-4 text-[var(--aero-highlight)] shrink-0" aria-hidden="true" />
              <span>
                Student XP Level tracks your Academy gamification progression independently from Career Rank (AME / AERO).
              </span>
            </div>
          </div>
        )}
      </AeroModal>
    </>
  );
};
