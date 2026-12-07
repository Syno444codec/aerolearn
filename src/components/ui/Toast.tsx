import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AERO_MOTION } from '../../design-system/tokens';

export type AeroToastTone = 'info' | 'success' | 'warning' | 'error';

export interface AeroToastItem {
  id: string;
  title: string;
  detail?: string;
  tone?: AeroToastTone;
  actionLabel?: string;
  onAction?: () => void;
}

export interface AeroToastProps {
  toast: AeroToastItem;
  onDismiss?: (id: string) => void;
}

const TOAST_TONE_CLASSES: Record<AeroToastTone, string> = {
  info: 'bg-[var(--aero-surface-elevated)] border-[var(--aero-info-border)] text-[var(--aero-text-primary)]',
  success:
    'bg-[var(--aero-surface-elevated)] border-[var(--aero-success-border)] text-[var(--aero-text-primary)]',
  warning:
    'bg-[var(--aero-surface-elevated)] border-[var(--aero-warning-border)] text-[var(--aero-text-primary)]',
  error:
    'bg-[var(--aero-surface-elevated)] border-[var(--aero-error-border)] text-[var(--aero-text-primary)]',
};

const TOAST_ICONS: Record<AeroToastTone, React.ReactNode> = {
  info: <Info className="w-4 h-4 text-[var(--aero-info)] shrink-0 mt-0.5" aria-hidden="true" />,
  success: (
    <CheckCircle2
      className="w-4 h-4 text-[var(--aero-success)] shrink-0 mt-0.5"
      aria-hidden="true"
    />
  ),
  warning: (
    <AlertTriangle
      className="w-4 h-4 text-[var(--aero-warning)] shrink-0 mt-0.5"
      aria-hidden="true"
    />
  ),
  error: (
    <AlertCircle className="w-4 h-4 text-[var(--aero-error)] shrink-0 mt-0.5" aria-hidden="true" />
  ),
};

export const AeroToast: React.FC<AeroToastProps> = ({ toast, onDismiss }) => {
  const tone = toast.tone ?? 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`w-full max-w-sm rounded-[var(--aero-radius-lg)] border p-3.5 shadow-[var(--aero-shadow-lg)] flex items-start gap-3 aero-transition ${TOAST_TONE_CLASSES[tone]}`}
    >
      {TOAST_ICONS[tone]}
      <div className="flex-1 min-w-0 space-y-1">
        <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
          {toast.title}
        </div>
        {toast.detail && (
          <div className="text-xs text-[var(--aero-text-muted)] leading-relaxed">
            {toast.detail}
          </div>
        )}
        {toast.actionLabel && toast.onAction && (
          <button
            type="button"
            onClick={toast.onAction}
            className="text-xs font-semibold text-[var(--aero-accent-text)] hover:underline cursor-pointer pt-0.5"
          >
            {toast.actionLabel}
          </button>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Dismiss notification"
          className="p-1 rounded-[var(--aero-radius-sm)] text-[var(--aero-text-muted)] hover:text-[var(--aero-text-primary)] hover:bg-[var(--aero-surface-subtle)] cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};

export const AeroToastStack: React.FC<{
  toasts: AeroToastItem[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      aria-label="Notifications"
      className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => (
          <motion.div
            key={item.id}
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 20, scale: 0.97 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 16, scale: 0.97 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.08 }
                : { duration: 0.18, ease: AERO_MOTION.easings.settle }
            }
            className="pointer-events-auto"
          >
            <AeroToast toast={item} onDismiss={onDismiss} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
