import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Sparkles, Target } from 'lucide-react';
import { AchievementStatus, GamificationSnapshot } from '../../types/gamification';
import {
  AeroAchievementTile,
  AeroPanel,
  AeroProgressBar,
  AeroSectionHeader,
  AeroStaggerGroup,
  AeroStaggerItem,
  AeroTabs,
} from '../ui';

interface AchievementsShowcaseProps {
  snapshot: GamificationSnapshot;
  compact?: boolean;
  onOpenAllAchievements?: () => void;
}

type AchievementFilter = 'all' | 'unlocked' | 'locked';

function formatUnlockDate(iso?: string): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return `Unlocked ${d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })}`;
}

export const AchievementsShowcase: React.FC<AchievementsShowcaseProps> = ({
  snapshot,
  compact = false,
  onOpenAllAchievements,
}) => {
  const [statusFilter, setStatusFilter] = useState<AchievementFilter>('all');

  const filteredAchievements = useMemo(() => {
    let base: AchievementStatus[] = snapshot.achievements;
    if (statusFilter === 'unlocked') base = base.filter((a) => a.unlocked);
    if (statusFilter === 'locked') base = base.filter((a) => !a.unlocked);
    if (compact) return base.slice(0, 6);
    return base;
  }, [snapshot.achievements, statusFilter, compact]);

  const unlockedCount = snapshot.unlockedAchievements.length;
  const totalCount = snapshot.achievements.length;
  const nextGoal = snapshot.nextMilestoneAchievement;

  return (
    <AeroPanel padding="default" className="space-y-4">
      <AeroSectionHeader
        eyebrow="Engineering Distinctions"
        title="Achievements & Badge Progression"
        description={`${unlockedCount} of ${totalCount} aviation engineering achievements unlocked (+${snapshot.achievementBonusXp.toLocaleString()} XP total bonus).`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!compact && (
              <AeroTabs
                ariaLabel="Filter achievements"
                value={statusFilter}
                onChange={setStatusFilter}
                items={[
                  { id: 'all', label: 'All', count: totalCount },
                  { id: 'unlocked', label: 'Unlocked', count: unlockedCount },
                  { id: 'locked', label: 'In Progress', count: totalCount - unlockedCount },
                ]}
              />
            )}
            {compact && onOpenAllAchievements && (
              <button
                type="button"
                onClick={onOpenAllAchievements}
                className="text-xs font-medium text-[var(--aero-accent-text)] hover:underline cursor-pointer"
              >
                View All ({totalCount})
              </button>
            )}
          </div>
        }
      />

      {/* Recent Unlocks + Closest Next Milestone */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <div className="lg:col-span-7 p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2">
          <div className="text-xs font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[var(--aero-highlight)]" aria-hidden="true" />
            Recent Achievement Unlocks
          </div>
          {snapshot.recentUnlocks.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {snapshot.recentUnlocks.map((ach) => (
                <span
                  key={ach.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-xs font-medium text-[var(--aero-text-primary)]"
                >
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-[var(--aero-success-text)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>{ach.title}</span>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--aero-accent-text)]">
                    +{ach.xpReward} XP
                  </span>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--aero-text-muted)]">
              Complete chapters, quizzes, calculations, or inspections to unlock your first badge.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-2">
          <div className="text-xs font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-[var(--aero-secondary)]" aria-hidden="true" />
            Closest Next Milestone
          </div>
          {nextGoal ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--aero-text-primary)] truncate">
                  {nextGoal.title}
                </span>
                <span className="font-mono tabular-nums text-[var(--aero-accent-text)] shrink-0">
                  +{nextGoal.xpReward} XP
                </span>
              </div>
              <AeroProgressBar
                value={nextGoal.progressCurrent}
                max={nextGoal.progressTarget}
                label={nextGoal.requirementLabel}
                valueLabel={`${nextGoal.progressCurrent}/${nextGoal.progressTarget}`}
                tone="cyan"
                size="sm"
              />
            </div>
          ) : (
            <div className="text-xs font-medium text-[var(--aero-success-text)] flex items-center gap-1.5">
              <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              All academy achievements unlocked!
            </div>
          )}
        </div>
      </div>

      {/* Achievement Tiles Grid */}
      <AeroStaggerGroup className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {filteredAchievements.map((ach) => (
          <AeroStaggerItem key={ach.id} className="h-full">
            <div className="h-full flex flex-col">
              <AeroAchievementTile
                className="flex-1"
                title={ach.title}
                description={ach.description}
                tier={ach.tier}
                unlocked={ach.unlocked}
                xpReward={ach.xpReward}
                code={ach.requirementLabel}
                unlockedAtLabel={
                  ach.unlocked
                    ? formatUnlockDate(ach.unlockedAt) ?? 'Verified by activity log'
                    : `Progress: ${ach.progressCurrent.toLocaleString()} / ${ach.progressTarget.toLocaleString()} (${ach.progressPct}%)`
                }
                action={
                  !ach.unlocked ? (
                    <div className="w-20">
                      <AeroProgressBar
                        value={ach.progressCurrent}
                        max={ach.progressTarget}
                        tone="cyan"
                        size="sm"
                      />
                    </div>
                  ) : undefined
                }
              />
            </div>
          </AeroStaggerItem>
        ))}
      </AeroStaggerGroup>
    </AeroPanel>
  );
};
