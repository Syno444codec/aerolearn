import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Gift,
  Sparkles,
  Target,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ViewId } from '../../types/aerolearn';
import { ChallengeFrequency, ChallengeStatus, GamificationSnapshot } from '../../types/gamification';
import {
  AERO_MOTION,
  AeroButton,
  AeroPanel,
  AeroProgressBar,
  AeroSectionHeader,
  AeroStatusBadge,
  AeroTabs,
} from '../ui';

interface ChallengesPanelProps {
  snapshot: GamificationSnapshot;
  onClaimChallenge: (challenge: ChallengeStatus) => void;
  onNavigateModule: (view: ViewId) => void;
}

export const ChallengesPanel: React.FC<ChallengesPanelProps> = ({
  snapshot,
  onClaimChallenge,
  onNavigateModule,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ChallengeFrequency>('daily');
  const [recentlyClaimedKey, setRecentlyClaimedKey] = useState<string | null>(null);

  const list = activeTab === 'daily' ? snapshot.dailyChallenges : snapshot.weeklyChallenges;
  const resetLabel =
    activeTab === 'daily' ? snapshot.dailyCountdownLabel : snapshot.weeklyCountdownLabel;

  const readyCount = [...snapshot.dailyChallenges, ...snapshot.weeklyChallenges].filter(
    (c) => c.completed && !c.claimed
  ).length;

  const handleClaim = (challenge: ChallengeStatus) => {
    setRecentlyClaimedKey(`${challenge.periodKey}::${challenge.id}`);
    onClaimChallenge(challenge);
  };

  return (
    <AeroPanel padding="default" className="space-y-4">
      <AeroSectionHeader
        eyebrow="Missions & Sorties"
        title="Daily & Weekly Engineering Challenges"
        description="Complete verified curriculum tasks to earn bonus XP. Each period reward can only be claimed once."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {readyCount > 0 && (
              <AeroStatusBadge
                tone="nominal"
                label={`${readyCount} Ready to Claim`}
                icon={<Gift className="w-3 h-3 shrink-0" />}
              />
            )}
            <AeroTabs
              ariaLabel="Challenge frequency"
              value={activeTab}
              onChange={setActiveTab}
              items={[
                {
                  id: 'daily',
                  label: 'Daily',
                  count: snapshot.dailyChallenges.filter((c) => c.completed && !c.claimed).length,
                },
                {
                  id: 'weekly',
                  label: 'Weekly',
                  count: snapshot.weeklyChallenges.filter((c) => c.completed && !c.claimed).length,
                },
              ]}
            />
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs">
        <span className="text-[var(--aero-text-secondary)] inline-flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5 text-[var(--aero-secondary)]" aria-hidden="true" />
          {activeTab === 'daily'
            ? `Daily Period (${snapshot.dailyPeriodKey})`
            : `Weekly Period (${snapshot.weeklyPeriodKey})`}
        </span>
        <span className="font-mono tabular-nums text-[var(--aero-text-muted)] inline-flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[var(--aero-accent-text)]" aria-hidden="true" />
          Resets in {resetLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {list.map((challenge) => {
          const claimKey = `${challenge.periodKey}::${challenge.id}`;
          const justClaimed = recentlyClaimedKey === claimKey && challenge.claimed;

          return (
            <motion.div
              key={claimKey}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: AERO_MOTION.easings.settle }}
              className={`rounded-[var(--aero-radius-xl)] border p-4 flex flex-col justify-between gap-3 aero-transition ${
                challenge.claimed
                  ? 'bg-[var(--aero-surface-subtle)] border-[var(--aero-success-border)]'
                  : challenge.completed
                    ? 'bg-[var(--aero-info-soft)] border-[var(--aero-info-border)] shadow-[var(--aero-shadow-sm)]'
                    : 'bg-[var(--aero-surface)] border-[var(--aero-border)]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] font-mono tabular-nums text-[11px] font-semibold text-[var(--aero-accent-text)]">
                    +{challenge.xpReward} XP
                  </span>
                  {challenge.claimed ? (
                    <AeroStatusBadge
                      tone="nominal"
                      label="Claimed"
                      icon={<CheckCircle2 className="w-3 h-3 shrink-0" />}
                    />
                  ) : challenge.completed ? (
                    <AeroStatusBadge
                      tone="info"
                      label="Ready"
                      icon={<Sparkles className="w-3 h-3 shrink-0" />}
                    />
                  ) : (
                    <AeroStatusBadge tone="neutral" label="In Progress" />
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-display font-semibold text-[var(--aero-text-primary)]">
                    {challenge.title}
                  </h3>
                  <p className="text-xs text-[var(--aero-text-muted)] mt-1 leading-relaxed">
                    {challenge.description}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <AeroProgressBar
                  value={challenge.current}
                  max={challenge.target}
                  label="Objective Progress"
                  valueLabel={`${challenge.current}/${challenge.target}`}
                  tone={challenge.claimed || challenge.completed ? 'success' : 'cyan'}
                  size="sm"
                />

                {challenge.completed && !challenge.claimed ? (
                  <AeroButton
                    variant="accent"
                    size="sm"
                    fullWidth
                    onClick={() => handleClaim(challenge)}
                    leftIcon={<Gift className="w-3.5 h-3.5" />}
                  >
                    Claim +{challenge.xpReward} XP
                  </AeroButton>
                ) : challenge.claimed ? (
                  <div
                    className={`w-full py-1.5 px-3 rounded-[var(--aero-radius-md)] border border-[var(--aero-success-border)] bg-[var(--aero-success-soft)] text-[var(--aero-success-text)] text-xs font-semibold text-center ${
                      justClaimed && !prefersReducedMotion ? 'animate-pulse' : ''
                    }`}
                  >
                    Reward Credited ({challenge.xpReward} XP)
                  </div>
                ) : (
                  <AeroButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => onNavigateModule(challenge.targetView)}
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    {challenge.actionLabel}
                  </AeroButton>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </AeroPanel>
  );
};
