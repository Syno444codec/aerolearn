import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AERO_MOTION } from '../../design-system/tokens';

export interface AeroTooltipProps {
  content: string;
  position?: 'top' | 'bottom';
  children: React.ReactNode;
  className?: string;
}

export const AeroTooltip: React.FC<AeroTooltipProps> = ({
  content,
  position = 'top',
  children,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const tooltipId = React.useId();
  const prefersReducedMotion = useReducedMotion();

  const positionClasses =
    position === 'bottom'
      ? 'top-full mt-2 left-1/2 -translate-x-1/2'
      : 'bottom-full mb-2 left-1/2 -translate-x-1/2';

  const travelY = position === 'bottom' ? -4 : 4;

  return (
    <span
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <span aria-describedby={open ? tooltipId : undefined} className="inline-flex items-center">
        {children}
      </span>
      <AnimatePresence>
        {open && (
          <motion.span
            id={tooltipId}
            role="tooltip"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: travelY, scale: 0.96 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: travelY, scale: 0.96 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.06 }
                : { duration: 0.14, ease: AERO_MOTION.easings.settle }
            }
            className={`pointer-events-none absolute z-50 ${positionClasses} max-w-[220px] px-2.5 py-1.5 rounded-[var(--aero-radius-md)] bg-[#0B192C] text-white border border-[#1E3352] shadow-[var(--aero-shadow-md)] text-[11px] font-medium leading-snug whitespace-normal text-center`}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};
