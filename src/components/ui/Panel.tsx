import React from 'react';

export type AeroPanelVariant = 'default' | 'subtle' | 'elevated' | 'navy' | 'glass';
export type AeroPanelPadding = 'none' | 'compact' | 'default' | 'spacious';

export interface AeroPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: AeroPanelVariant;
  padding?: AeroPanelPadding;
  interactive?: boolean;
  as?: 'div' | 'section' | 'article';
}

const PANEL_VARIANT_CLASSES: Record<AeroPanelVariant, string> = {
  default:
    'bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-text-primary)] shadow-[var(--aero-shadow-sm)]',
  subtle:
    'bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-[var(--aero-text-primary)]',
  elevated:
    'bg-[var(--aero-surface-elevated)] border border-[var(--aero-border)] text-[var(--aero-text-primary)] shadow-[var(--aero-shadow-md)]',
  navy:
    'bg-[image:var(--aero-gradient-navy)] border border-[var(--aero-border-navy)] text-[var(--aero-text-inverse)] shadow-[var(--aero-shadow-md)]',
  glass:
    'aero-surface-glass text-[var(--aero-text-primary)] shadow-[var(--aero-shadow-sm)]',
};

const PANEL_PADDING_CLASSES: Record<AeroPanelPadding, string> = {
  none: '',
  compact: 'p-3.5 sm:p-4',
  default: 'p-4 sm:p-5 lg:p-6',
  spacious: 'p-5 sm:p-6 lg:p-8',
};

export const AeroPanel: React.FC<AeroPanelProps> = ({
  variant = 'default',
  padding = 'default',
  interactive = false,
  as: Tag = 'div',
  className = '',
  children,
  ...props
}) => {
  return (
    <Tag
      className={`rounded-[var(--aero-radius-xl)] aero-transition ${
        PANEL_VARIANT_CLASSES[variant]
      } ${PANEL_PADDING_CLASSES[padding]} ${
        interactive
          ? 'hover:border-[var(--aero-border-strong)] hover:shadow-[var(--aero-shadow-md)] hover:-translate-y-0.5 motion-reduce:hover:translate-y-0'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
};

export const AeroCard = AeroPanel;

export const AeroDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <hr className={`border-0 border-t border-[var(--aero-border-subtle)] ${className}`} />
);
