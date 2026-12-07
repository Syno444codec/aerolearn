import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AeroIconButton } from './Button';
import { AERO_MOTION } from '../../design-system/tokens';

export interface AeroModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: React.ReactNode;
  children: React.ReactNode;
}

const MODAL_SIZE_CLASSES: Record<NonNullable<AeroModalProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export const AeroModal: React.FC<AeroModalProps> = ({
  open,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  children,
}) => {
  const titleId = React.useId();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={
            prefersReducedMotion ? { duration: 0.08 } : { duration: 0.16, ease: AERO_MOTION.easings.settle }
          }
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#06101E]/70 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
        >
          <div className="fixed inset-0" aria-hidden="true" onClick={onClose} />

          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }}
            transition={prefersReducedMotion ? { duration: 0.08 } : AERO_MOTION.transitions.modalEnter}
            className={`relative w-full ${MODAL_SIZE_CLASSES[size]} max-h-[90dvh] flex flex-col bg-[var(--aero-surface-elevated)] border border-[var(--aero-border)] rounded-t-[var(--aero-radius-2xl)] sm:rounded-[var(--aero-radius-2xl)] shadow-[var(--aero-shadow-lg)] overflow-hidden safe-bottom`}
          >
            <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--aero-border)]">
              <div className="min-w-0 space-y-0.5">
                <h2
                  id={titleId}
                  className="text-base sm:text-lg font-display font-semibold text-[var(--aero-text-primary)]"
                >
                  {title}
                </h2>
                {description && (
                  <p className="text-xs text-[var(--aero-text-muted)]">{description}</p>
                )}
              </div>
              <AeroIconButton label="Close dialog" variant="ghost" size="sm" onClick={onClose}>
                <X className="w-4 h-4" />
              </AeroIconButton>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

            {footer && (
              <div className="px-5 py-3.5 border-t border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] flex flex-wrap items-center justify-end gap-2">
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
