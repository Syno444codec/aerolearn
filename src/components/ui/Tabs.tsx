import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { AERO_MOTION } from '../../design-system/tokens';
import { aeroAudio } from '../../lib/audio';

export interface AeroTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  count?: number;
  disabled?: boolean;
}

export interface AeroTabsProps<T extends string = string> {
  items: AeroTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  variant?: 'segmented' | 'underline';
  ariaLabel?: string;
  className?: string;
  silent?: boolean;
}

export function AeroTabs<T extends string = string>({
  items,
  value,
  onChange,
  variant = 'segmented',
  ariaLabel = 'Section tabs',
  className = '',
  silent = false,
}: AeroTabsProps<T>) {
  const prefersReducedMotion = useReducedMotion();
  const tabGroupId = React.useId();

  const handleSelectTab = (itemId: T) => {
    if (!silent && itemId !== value) {
      aeroAudio.playUiSound('tab');
    }
    onChange(itemId);
  };

  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={`flex items-center gap-5 border-b border-[var(--aero-border)] overflow-x-auto aero-scroll-strip max-w-full ${className}`}
      >
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={item.disabled}
              onClick={() => handleSelectTab(item.id)}
              className={`relative inline-flex items-center gap-2 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 aero-transition aero-focus-ring cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                active
                  ? 'text-[var(--aero-accent-text)]'
                  : 'text-[var(--aero-text-muted)] hover:text-[var(--aero-text-primary)]'
              }`}
            >
              {item.icon && <span className="shrink-0">{item.icon}</span>}
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span className="font-mono tabular-nums text-[11px] opacity-90">
                  ({item.count})
                </span>
              )}
              {active && (
                <motion.span
                  layoutId={prefersReducedMotion ? undefined : `aero-tab-underline-${tabGroupId}`}
                  transition={{ duration: 0.18, ease: AERO_MOTION.easings.settle }}
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--aero-secondary)] rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`inline-flex flex-wrap items-center gap-1 p-1 max-w-full bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] rounded-[var(--aero-radius-lg)] ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={item.disabled}
            onClick={() => handleSelectTab(item.id)}
            className={`relative inline-flex items-center justify-center gap-1.5 min-h-9 px-3 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] whitespace-nowrap shrink-0 aero-transition aero-focus-ring cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              active
                ? 'text-[var(--aero-text-primary)]'
                : 'text-[var(--aero-text-muted)] hover:text-[var(--aero-text-primary)]'
            }`}
          >
            {active && (
              <motion.span
                layoutId={prefersReducedMotion ? undefined : `aero-tab-pill-${tabGroupId}`}
                transition={{ duration: 0.18, ease: AERO_MOTION.easings.settle }}
                aria-hidden="true"
                className="absolute inset-0 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] dark:bg-[#172E4D] border border-[var(--aero-border)] dark:border-[#355480] shadow-[var(--aero-shadow-sm)]"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {item.icon && <span className="shrink-0">{item.icon}</span>}
              <span>{item.label}</span>
              {typeof item.count === 'number' && (
                <span className="font-mono tabular-nums text-[11px] opacity-90">
                  {item.count}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
