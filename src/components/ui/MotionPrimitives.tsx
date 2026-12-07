import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AERO_MOTION } from '../../design-system/tokens';

export interface AeroAnimatedNumberProps {
  value: number;
  durationMs?: number;
  format?: (val: number) => string;
  className?: string;
}

/**
 * Smoothly interpolates displayed integers/floats on mount and updates
 * using requestAnimationFrame. Strictly preserves exact target value
 * and falls back immediately when prefers-reduced-motion is active.
 */
export const AeroAnimatedNumber: React.FC<AeroAnimatedNumberProps> = ({
  value,
  durationMs = 460,
  format = (n) => Math.round(n).toLocaleString(),
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(value);
  const currentRef = useRef<number>(value);

  useEffect(() => {
    if (prefersReducedMotion || !Number.isFinite(value)) {
      currentRef.current = value;
      setDisplayValue(value);
      return;
    }

    const from = currentRef.current;
    if (from === value) return;

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic settle curve matching AERO_MOTION.easings.settle feel
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (value - from) * eased;
      currentRef.current = next;
      setDisplayValue(next);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentRef.current = value;
        setDisplayValue(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, prefersReducedMotion]);

  return <span className={`tabular-nums ${className}`}>{format(displayValue)}</span>;
};

export interface AeroViewTransitionProps {
  viewKey: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Lightweight entrance transition for active main views.
 * Intentionally entrance-only (no exit hold) so heavy WebGL contexts
 * unmount immediately when switching away from 3D labs.
 */
export const AeroViewTransition: React.FC<AeroViewTransitionProps> = ({
  viewKey,
  children,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <div key={viewKey} className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      key={viewKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: AERO_MOTION.easings.settle }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface AeroRevealProps {
  show: boolean;
  children: React.ReactNode;
  className?: string;
  yOffset?: number;
}

export const AeroReveal: React.FC<AeroRevealProps> = ({
  show,
  children,
  className = '',
  yOffset = 6,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: yOffset }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -yOffset / 2 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.08 }
              : { duration: 0.18, ease: AERO_MOTION.easings.settle }
          }
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export interface AeroStaggerGroupProps {
  children: React.ReactNode;
  className?: string;
  delayChildren?: number;
  staggerChildren?: number;
}

export const AeroStaggerGroup: React.FC<AeroStaggerGroupProps> = ({
  children,
  className = '',
  delayChildren = 0.02,
  staggerChildren = 0.035,
}) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: {
            delayChildren,
            staggerChildren,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface AeroStaggerItemProps {
  children: React.ReactNode;
  className?: string;
}

export const AeroStaggerItem: React.FC<AeroStaggerItemProps> = ({
  children,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 8 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.2, ease: AERO_MOTION.easings.settle },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export interface AeroCelebrationBurstProps {
  triggerKey: number;
}

/**
 * Lightweight 60fps canvas celebration burst triggered on milestone completions
 * (quiz pass, chapter completion, correct verification, inspection debrief).
 * Automatically skipped when prefers-reduced-motion is enabled.
 */
export const AeroCelebrationBurst: React.FC<AeroCelebrationBurstProps> = ({ triggerKey }) => {
  const prefersReducedMotion = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!triggerKey || prefersReducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ['#0EA5E9', '#22D3EE', '#F59E0B', '#10B981', '#38BDF8'];
    const particles = Array.from({ length: 34 }, (_, idx) => {
      const spread = (Math.random() - 0.5) * 1.4;
      const speed = 4 + Math.random() * 6;
      return {
        x: width * (0.35 + Math.random() * 0.3),
        y: height * 0.28,
        vx: Math.sin(spread) * speed * 1.35,
        vy: -Math.cos(spread) * speed - 1.5,
        size: 4 + Math.random() * 4,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        color: colors[idx % colors.length],
        alpha: 1,
      };
    });

    let rafId = 0;
    const startedAt = performance.now();
    const maxDurationMs = 1550;

    const frame = (now: number) => {
      const elapsed = now - startedAt;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.vy += 0.24;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rotation += p.vr;
        p.alpha = Math.max(0, 1 - elapsed / maxDurationMs);

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        ctx.restore();
      }

      if (elapsed < maxDurationMs) {
        rafId = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [triggerKey, prefersReducedMotion]);

  if (!triggerKey || prefersReducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none w-full h-full"
    />
  );
};

export const AeroTypingDots: React.FC<{ className?: string }> = ({ className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <span className={`inline-flex items-center gap-1 ${className}`} aria-hidden="true">
        <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 opacity-75" />
        <span className="w-1.5 h-1.5 rounded-full bg-sky-400 opacity-50" />
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1 ${className}`} aria-hidden="true">
      {[0, 1, 2].map((idx) => (
        <motion.span
          key={idx}
          className="w-1.5 h-1.5 rounded-full bg-sky-400"
          animate={{ opacity: [0.35, 1, 0.35], y: [0, -2.5, 0] }}
          transition={{
            duration: 0.9,
            repeat: Infinity,
            delay: idx * 0.16,
            ease: 'easeInOut',
          }}
        />
      ))}
    </span>
  );
};
