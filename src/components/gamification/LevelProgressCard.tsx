import React from 'react';
import { CheckCircle2, Compass, Layers, Lock, Sparkles, TrendingUp, Zap } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { LEVEL_MILESTONE_TIERS, getXpThresholdForLevel } from '../../lib/gamification';
import { GamificationSnapshot } from '../../types/gamification';
import {
  AERO_MOTION,
  AeroAnimatedNumber,
  AeroButton,
  AeroMetadataLine,
  AeroPanel,
  AeroXpMeter,
} from '../ui';

interface LevelProgressCardProps {
  snapshot: GamificationSnapshot;
  variant?: 'compact' | 'detailed';
  recentXpDelta?: number;
  onOpenProgress?: () => void;
}

export const LevelProgressCard: React.FC<LevelProgressCardProps> = ({
  snapshot,
  variant = 'compact',
  recentXpDelta = 0,
  onOpenProgress,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const {
    levelInfo,
    baseXp,
    challengeBonusXp,
    achievementBonusXp,
    powerplantGameBonusXp,
    remedialBonusXp,
  } = snapshot;

  return (
    <AeroPanel
      as="section"
      aria-label="Student XP Level Progression"
      padding={variant === 'detailed' ? 'default' : 'compact'}
      className="space-y-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <motion.div
            key={levelInfo.level}
            initial={prefersReducedMotion ? false : { scale: 0.9, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.25, ease: AERO_MOTION.easings.settle }}
            className="w-14 h-14 rounded-[var(--aero-radius-xl)] bg-[#0B192C] border border-[#25446C] text-white flex flex-col items-center justify-center shrink-0 shadow-[var(--aero-shadow-sm)]"
          >
            <span className="text-[10px] font-mono uppercase tracking-wider text-sky-300 leading-none">
              LVL
            </span>
            <span className="text-xl font-display font-bold tabular-nums leading-tight text-white">
              {levelInfo.level}
            </span>
          </motion.div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-[var(--aero-radius-full)] border text-[11px] font-semibold ${levelInfo.tierBadgeClasses}`}
              >
                <Compass className="w-3 h-3 shrink-0" aria-hidden="true" />
                {levelInfo.tierName}
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[var(--aero-text-muted)]">
                XP Track · Lv {levelInfo.level}/{levelInfo.maxLevel}
              </span>
              {recentXpDelta > 0 && (
                <motion.span
                  initial={prefersReducedMotion ? false : { scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--aero-radius-full)] bg-[var(--aero-success-soft)] border border-[var(--aero-success-border)] text-[11px] font-mono font-semibold text-[var(--aero-success-text)]"
                >
                  <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
                  +{recentXpDelta} XP
                </motion.span>
              )}
            </div>

            <h2 className="aero-section-title text-[var(--aero-text-primary)]">
              Student Level {levelInfo.level} — {levelInfo.tierName}
            </h2>

            <AeroMetadataLine
              items={[
                <span key="desc">{levelInfo.tierDescription}</span>,
                levelInfo.nextMilestoneTier ? (
                  <span key="next-tier" className="font-mono tabular-nums text-[var(--aero-accent-text)] font-medium">
                    Next tier Lv {levelInfo.nextMilestoneTier.level} ({levelInfo.nextMilestoneTier.tierName}) in{' '}
                    {levelInfo.nextMilestoneTier.xpRemaining.toLocaleString()} XP
                  </span>
                ) : (
                  <span key="max-tier" className="font-medium text-[var(--aero-success-text)]">
                    Maximum Academy Tier Reached
                  </span>
                ),
              ]}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2 shrink-0">
          <div className="text-left sm:text-right">
            <div className="text-[11px] text-[var(--aero-text-muted)]">
              Separate from Career Rank (AME / AERO)
            </div>
            <div className="text-xs font-mono tabular-nums font-semibold text-[var(--aero-text-primary)] mt-0.5">
              {levelInfo.isMaxLevel ? (
                'Level 50 Ceiling Achieved'
              ) : (
                <>
                  <AeroAnimatedNumber value={levelInfo.xpToNextLevel} /> XP to Level{' '}
                  {levelInfo.level + 1}
                </>
              )}
            </div>
          </div>

          {onOpenProgress && variant === 'compact' && (
            <AeroButton
              variant="secondary"
              size="sm"
              onClick={onOpenProgress}
              leftIcon={<TrendingUp className="w-3.5 h-3.5" />}
            >
              View Milestones
            </AeroButton>
          )}
        </div>
      </div>

      <AeroXpMeter
        currentXp={levelInfo.totalXp}
        level={levelInfo.level}
        levelTitle={levelInfo.tierName}
        currentLevelFloorXp={levelInfo.currentLevelFloorXp}
        nextLevelXp={levelInfo.nextLevelXp}
        nextLevelLabel={
          levelInfo.isMaxLevel
            ? `Max Level (${levelInfo.nextLevelXp.toLocaleString()} XP)`
            : `Level ${levelInfo.level + 1}: ${levelInfo.nextLevelXp.toLocaleString()} XP`
        }
      />

      {variant === 'detailed' && (
        <div className="pt-3 border-t border-[var(--aero-border)] space-y-4">
          {/* Verified XP Source Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[11px] text-[var(--aero-text-muted)]">Core Study & Assessment XP</div>
              <div className="text-base font-mono tabular-nums font-semibold text-[var(--aero-text-primary)] mt-0.5">
                <AeroAnimatedNumber value={baseXp} /> XP
              </div>
              <div className="text-[11px] text-[var(--aero-text-muted)] mt-0.5">
                Chapters, quizzes, problems, inspections & streak
              </div>
            </div>
            <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[11px] text-[var(--aero-text-muted)]">Powerplant Missions XP</div>
              <div className="text-base font-mono tabular-nums font-semibold text-[var(--aero-highlight)] mt-0.5">
                +<AeroAnimatedNumber value={powerplantGameBonusXp} /> XP
              </div>
              <div className="text-[11px] text-[var(--aero-text-muted)] mt-0.5">
                First-pass interactive curriculum missions
              </div>
            </div>
            <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[11px] text-[var(--aero-text-muted)]">AI Remedial Mastery</div>
              <div className="text-base font-mono tabular-nums font-semibold text-indigo-600 dark:text-indigo-300 mt-0.5">
                +<AeroAnimatedNumber value={remedialBonusXp} /> XP
              </div>
              <div className="text-[11px] text-[var(--aero-text-muted)] mt-0.5">
                Unique verified remedial exercises (+25 XP each)
              </div>
            </div>
            <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[11px] text-[var(--aero-text-muted)]">Daily & Weekly Challenges</div>
              <div className="text-base font-mono tabular-nums font-semibold text-[var(--aero-accent-text)] mt-0.5">
                +<AeroAnimatedNumber value={challengeBonusXp} /> XP
              </div>
              <div className="text-[11px] text-[var(--aero-text-muted)] mt-0.5">
                Verified mission claims ({snapshot.dailyChallenges.filter((c) => c.claimed).length +
                  snapshot.weeklyChallenges.filter((c) => c.claimed).length}{' '}
                this period)
              </div>
            </div>
            <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]">
              <div className="text-[11px] text-[var(--aero-text-muted)]">Achievement Rewards</div>
              <div className="text-base font-mono tabular-nums font-semibold text-[var(--aero-success-text)] mt-0.5">
                +<AeroAnimatedNumber value={achievementBonusXp} /> XP
              </div>
              <div className="text-[11px] text-[var(--aero-text-muted)] mt-0.5">
                {snapshot.unlockedAchievements.length}/{snapshot.achievements.length} badges unlocked
              </div>
            </div>
          </div>

          {/* Level 1-50 Milestone Tier Roadmap */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--aero-text-primary)]">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[var(--aero-secondary)]" aria-hidden="true" />
                Levels 1–50 Milestone Roadmap
              </span>
              <span className="font-mono tabular-nums text-[var(--aero-text-muted)]">
                Level 50 Target: {getXpThresholdForLevel(50).toLocaleString()} XP
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
              {LEVEL_MILESTONE_TIERS.map((spec) => {
                const isCurrent =
                  levelInfo.level >= spec.minLevel && levelInfo.level <= spec.maxLevel;
                const isReached = levelInfo.level > spec.maxLevel;
                const minXp = getXpThresholdForLevel(spec.minLevel);

                return (
                  <div
                    key={spec.tier}
                    className={`p-3 rounded-[var(--aero-radius-lg)] border aero-transition ${
                      isCurrent
                        ? 'bg-[var(--aero-info-soft)] border-[var(--aero-info-border)]'
                        : isReached
                          ? 'bg-[var(--aero-surface)] border-[var(--aero-success-border)]'
                          : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--aero-text-primary)]">
                        {spec.tierName}
                      </span>
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--aero-accent-text)]">
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          Active
                        </span>
                      ) : isReached ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--aero-success-text)]">
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          Cleared
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--aero-text-muted)]">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          Lv {spec.minLevel}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[var(--aero-text-muted)] mt-1">
                      Levels {spec.minLevel}–{spec.maxLevel} · Unlocks at {minXp.toLocaleString()} XP
                    </div>
                    <p className="text-[11px] text-[var(--aero-text-secondary)] mt-1 leading-relaxed">
                      {spec.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AeroPanel>
  );
};
