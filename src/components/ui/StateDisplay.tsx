import React from 'react';
import { Loader2 } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { AERO_MOTION } from '../../design-system/tokens';

export interface AeroSkeletonProps {
  className?: string;
}

export const AeroSkeleton: React.FC<AeroSkeletonProps> = ({ className = 'h-4 w-full' }) => (
  <div
    aria-hidden="true"
    className={`rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] aero-skeleton-shimmer ${className}`}
  />
);

export interface AeroLoadingStateProps {
  label?: string;
  detail?: string;
  compact?: boolean;
  className?: string;
}

export const AeroLoadingState: React.FC<AeroLoadingStateProps> = ({
  label = 'Loading module data',
  detail,
  compact = false,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center rounded-[var(--aero-radius-xl)] border border-[var(--aero-border)] bg-[var(--aero-surface)] ${
        compact ? 'p-6 gap-2' : 'p-10 gap-3'
      } ${className}`}
    >
      <Loader2
        className="w-6 h-6 text-[var(--aero-secondary)] animate-spin motion-reduce:animate-none"
        aria-hidden="true"
      />
      <div className="space-y-1">
        <div className="text-sm font-semibold text-[var(--aero-text-primary)]">{label}</div>
        {detail && <p className="text-xs text-[var(--aero-text-muted)] max-w-sm">{detail}</p>}
      </div>
    </motion.div>
  );
};

export interface AeroEmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export const AeroEmptyState: React.FC<AeroEmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: AERO_MOTION.easings.settle }}
      className={`flex flex-col items-center justify-center text-center rounded-[var(--aero-radius-xl)] border border-dashed border-[var(--aero-border-strong)] bg-[var(--aero-surface-subtle)]/60 px-6 py-10 gap-3 ${className}`}
    >
      <div className="w-11 h-11 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-accent-text)] flex items-center justify-center">
        {icon}
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-sm font-semibold text-[var(--aero-text-primary)]">{title}</h3>
        <p className="text-xs text-[var(--aero-text-muted)] leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </motion.div>
  );
};
