import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Compass,
  Info,
  MinusCircle,
} from 'lucide-react';

export type AeroStatusTone =
  | 'nominal'
  | 'warning'
  | 'error'
  | 'info'
  | 'neutral'
  | 'engineering';

export interface AeroStatusBadgeProps {
  tone?: AeroStatusTone;
  label: string;
  icon?: React.ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<AeroStatusTone, string> = {
  nominal:
    'bg-[var(--aero-success-soft)] text-[var(--aero-success-text)] border-[var(--aero-success-border)]',
  warning:
    'bg-[var(--aero-warning-soft)] text-[var(--aero-warning-text)] border-[var(--aero-warning-border)]',
  error:
    'bg-[var(--aero-error-soft)] text-[var(--aero-error-text)] border-[var(--aero-error-border)]',
  info:
    'bg-[var(--aero-info-soft)] text-[var(--aero-info-text)] border-[var(--aero-info-border)]',
  neutral:
    'bg-[var(--aero-surface-subtle)] text-[var(--aero-text-secondary)] border-[var(--aero-border)]',
  engineering:
    'bg-[#0B192C] dark:bg-[#132844] text-[#7DD3FC] border-[#1E3352] dark:border-[#355480]',
};

const DEFAULT_ICONS: Record<AeroStatusTone, React.ReactNode> = {
  nominal: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  warning: <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  error: <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  info: <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  neutral: <MinusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
  engineering: <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
};

/**
 * Functional status indicator that always pairs colour with an explicit icon and text label.
 */
export const AeroStatusBadge: React.FC<AeroStatusBadgeProps> = ({
  tone = 'neutral',
  label,
  icon,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--aero-radius-sm)] border text-xs font-medium whitespace-nowrap shrink-0 ${
        TONE_CLASSES[tone]
      } ${className}`}
    >
      {icon ?? DEFAULT_ICONS[tone]}
      <span>{label}</span>
    </span>
  );
};

export interface AeroMetadataLineProps {
  items: (string | React.ReactNode)[];
  inverted?: boolean;
  className?: string;
}

/**
 * Unboxed metadata row separated cleanly by typographic interpuncts (`·`).
 */
export const AeroMetadataLine: React.FC<AeroMetadataLineProps> = ({
  items,
  inverted = false,
  className = '',
}) => {
  const validItems = items.filter((item) => item !== null && item !== undefined && item !== '');
  return (
    <div
      className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs ${
        inverted ? 'text-sky-200' : 'text-[var(--aero-text-muted)]'
      } ${className}`}
    >
      {validItems.map((item, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 && <span aria-hidden="true">·</span>}
          <span>{item}</span>
        </React.Fragment>
      ))}
    </div>
  );
};
