import React from 'react';
import { Award } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { AERO_MOTION } from '../../design-system/tokens';
import { AeroAnimatedNumber } from './MotionPrimitives';

export type AeroProgressTone = 'navy' | 'cyan' | 'success' | 'amber';

export interface AeroProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  valueLabel?: string;
  tone?: AeroProgressTone;
  size?: 'sm' | 'md';
  inverted?: boolean;
  className?: string;
}

const FILL_CLASSES: Record<AeroProgressTone, string> = {
  navy: 'bg-[#0B192C] dark:bg-[#0EA5E9]',
  cyan: 'bg-[#0284C7]',
  success: 'bg-[#059669]',
  amber: 'bg-[#D97706]',
};

export const AeroProgressBar: React.FC<AeroProgressBarProps> = ({
  value,
  max = 100,
  label,
  valueLabel,
  tone = 'cyan',
  size = 'md',
  inverted = false,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const safeMax = max > 0 ? max : 100;
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const pct = Math.round(ratio * 100);

  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || valueLabel) && (
        <div className="flex items-center justify-between gap-3 text-xs">
          {label && (
            <span
              className={`truncate ${
                inverted ? 'text-slate-300' : 'text-[var(--aero-text-secondary)]'
              }`}
            >
              {label}
            </span>
          )}
          <span
            className={`font-mono tabular-nums font-semibold shrink-0 ${
              inverted ? 'text-white' : 'text-[var(--aero-text-primary)]'
            }`}
          >
            {valueLabel ?? `${pct}%`}
          </span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label || 'Progress'}
        className={`w-full rounded-[var(--aero-radius-full)] overflow-hidden ${
          size === 'sm' ? 'h-1.5' : 'h-2.5'
        } ${inverted ? 'bg-white/15' : 'bg-[var(--aero-surface-subtle)]'}`}
      >
        <motion.div
          initial={prefersReducedMotion ? false : { scaleX: 0 }}
          animate={{ scaleX: ratio }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 0.45, ease: AERO_MOTION.easings.settle }
          }
          style={{ transformOrigin: 'left center' }}
          className={`h-full w-full rounded-[var(--aero-radius-full)] ${FILL_CLASSES[tone]}`}
        />
      </div>
    </div>
  );
};

export interface AeroXpMeterProps {
  currentXp: number;
  level: number;
  levelTitle?: string;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  nextLevelLabel?: string;
  inverted?: boolean;
  className?: string;
}

export const AeroXpMeter: React.FC<AeroXpMeterProps> = ({
  currentXp,
  level,
  levelTitle,
  currentLevelFloorXp,
  nextLevelXp,
  nextLevelLabel,
  inverted = false,
  className = '',
}) => {
  const span = Math.max(1, nextLevelXp - currentLevelFloorXp);
  const gained = Math.max(0, currentXp - currentLevelFloorXp);
  const remaining = Math.max(0, nextLevelXp - currentXp);

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Award
            className={`w-4 h-4 shrink-0 ${
              inverted ? 'text-amber-400' : 'text-[var(--aero-highlight)]'
            }`}
            aria-hidden="true"
          />
          <span
            className={`text-xs font-semibold truncate ${
              inverted ? 'text-white' : 'text-[var(--aero-text-primary)]'
            }`}
          >
            Level {level}
            {levelTitle ? ` · ${levelTitle}` : ''}
          </span>
        </div>
        <span
          className={`text-xs font-mono tabular-nums font-semibold shrink-0 ${
            inverted ? 'text-sky-300' : 'text-[var(--aero-accent-text)]'
          }`}
        >
          <AeroAnimatedNumber value={currentXp} /> XP
        </span>
      </div>

      <AeroProgressBar
        value={gained}
        max={span}
        tone={inverted ? 'amber' : 'cyan'}
        size="md"
        inverted={inverted}
      />

      <div
        className={`flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
          inverted ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'
        }`}
      >
        <span>
          <AeroAnimatedNumber value={remaining} /> XP remaining
        </span>
        <span>{nextLevelLabel ?? `Target: ${nextLevelXp.toLocaleString()} XP`}</span>
      </div>
    </div>
  );
};
