import React from 'react';
import { Award, CheckCircle2, Lock } from 'lucide-react';
import { AeroMetadataLine } from './StatusBadge';

export type AeroAchievementTier =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond';

export interface AeroAchievementTileProps {
  title: string;
  description: string;
  tier?: AeroAchievementTier;
  unlocked: boolean;
  unlockedAtLabel?: string;
  code?: string;
  xpReward?: number;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const TIER_ACCENT_CLASSES: Record<
  AeroAchievementTier,
  { badge: string; iconWrap: string; label: string }
> = {
  bronze: {
    badge: 'text-[#78350F] dark:text-[#FCD34D]',
    iconWrap:
      'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D] dark:bg-amber-500/15 dark:text-[#FCD34D] dark:border-amber-500/35',
    label: 'Bronze Tier',
  },
  silver: {
    badge: 'text-[#334155] dark:text-[#CBD5E1]',
    iconWrap:
      'bg-[#F1F5F9] text-[#334155] border-[#CBD5E1] dark:bg-slate-400/15 dark:text-[#E2E8F0] dark:border-slate-400/35',
    label: 'Silver Tier',
  },
  gold: {
    badge: 'text-[#78350F] dark:text-[#FDE047]',
    iconWrap:
      'bg-[#FEF9C3] text-[#854D0E] border-[#FACC15] dark:bg-yellow-500/15 dark:text-[#FDE047] dark:border-yellow-500/35',
    label: 'Gold Tier',
  },
  platinum: {
    badge: 'text-[#075985] dark:text-[#7DD3FC]',
    iconWrap:
      'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC] dark:bg-sky-500/15 dark:text-[#7DD3FC] dark:border-sky-500/35',
    label: 'Platinum Tier',
  },
  diamond: {
    badge: 'text-[#155E75] dark:text-[#67E8F9]',
    iconWrap:
      'bg-[#CFFAFE] text-[#0E7490] border-[#67E8F9] dark:bg-cyan-500/15 dark:text-[#67E8F9] dark:border-cyan-500/35',
    label: 'Diamond Tier',
  },
};

/**
 * Reusable display primitive for AeroLearn educational achievements and milestone tiers.
 */
export const AeroAchievementTile: React.FC<AeroAchievementTileProps> = ({
  title,
  description,
  tier = 'silver',
  unlocked,
  unlockedAtLabel,
  code,
  xpReward,
  icon,
  action,
  className = '',
}) => {
  const tierStyle = TIER_ACCENT_CLASSES[tier];

  return (
    <article
      className={`rounded-[var(--aero-radius-xl)] border p-4 flex flex-col justify-between gap-3 aero-transition ${
        unlocked
          ? 'bg-[var(--aero-surface)] border-[var(--aero-border)] shadow-[var(--aero-shadow-sm)]'
          : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)]'
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div
          className={`w-10 h-10 rounded-[var(--aero-radius-lg)] border flex items-center justify-center shrink-0 ${
            unlocked
              ? tierStyle.iconWrap
              : 'bg-[var(--aero-surface)] text-[var(--aero-text-muted)] border-[var(--aero-border)]'
          }`}
        >
          {icon ?? <Award className="w-5 h-5" aria-hidden="true" />}
        </div>

        <div className="flex items-center gap-1.5 text-xs font-medium shrink-0">
          {unlocked ? (
            <span className="inline-flex items-center gap-1 text-[var(--aero-success-text)]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Unlocked
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[var(--aero-text-muted)]">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Locked
            </span>
          )}
        </div>
      </div>

      <div className="space-y-1">
        <AeroMetadataLine
          items={[
            <span key="tier" className={`font-semibold ${tierStyle.badge}`}>
              {tierStyle.label}
            </span>,
            code ? (
              <span key="code" className="font-mono tabular-nums">
                {code}
              </span>
            ) : null,
            typeof xpReward === 'number' ? (
              <span key="xp" className="font-mono tabular-nums">
                +{xpReward} XP
              </span>
            ) : null,
          ]}
        />
        <h3 className="text-sm font-display font-semibold text-[var(--aero-text-primary)]">
          {title}
        </h3>
        <p className="text-xs text-[var(--aero-text-muted)] leading-relaxed">{description}</p>
      </div>

      {(unlockedAtLabel || action) && (
        <div className="pt-2 border-t border-[var(--aero-border-subtle)] flex items-center justify-between gap-2">
          <span className="text-[11px] font-mono tabular-nums text-[var(--aero-text-muted)]">
            {unlockedAtLabel ?? 'Complete criteria to unlock'}
          </span>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
    </article>
  );
};
