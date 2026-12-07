import React from 'react';
import { aeroAudio } from '../../lib/audio';

export type AeroNavItemTone = 'cyan' | 'amber' | 'emerald' | 'purple' | 'blue' | 'default';

export interface AeroNavItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  count?: number;
  variant?: 'sidebar' | 'mobile';
  subtitle?: string;
  description?: string;
  bgImage?: string;
  visual?: React.ReactNode;
  badgeText?: string;
  accentTone?: AeroNavItemTone;
}

const TONE_ICON_BOX: Record<AeroNavItemTone, { active: string; inactive: string }> = {
  cyan: {
    active: 'bg-sky-400/22 border-sky-300 text-sky-200',
    inactive:
      'bg-[#131924]/95 border-[#2B374C] text-sky-400 group-hover:border-sky-400/70 group-hover:text-sky-200',
  },
  amber: {
    active: 'bg-amber-400/22 border-amber-300 text-amber-200',
    inactive:
      'bg-[#1A1713]/95 border-[#463620] text-amber-400 group-hover:border-amber-400/70 group-hover:text-amber-200',
  },
  emerald: {
    active: 'bg-emerald-400/22 border-emerald-300 text-emerald-200',
    inactive:
      'bg-[#111D19]/95 border-[#21453A] text-emerald-400 group-hover:border-emerald-400/70 group-hover:text-emerald-200',
  },
  purple: {
    active: 'bg-violet-400/22 border-violet-300 text-violet-200',
    inactive:
      'bg-[#181526]/95 border-[#3A2E57] text-violet-300 group-hover:border-violet-400/70 group-hover:text-violet-200',
  },
  blue: {
    active: 'bg-teal-400/22 border-teal-300 text-teal-200',
    inactive:
      'bg-[#121B22]/95 border-[#243E52] text-teal-300 group-hover:border-teal-400/70 group-hover:text-white',
  },
  default: {
    active: 'bg-stone-400/20 border-stone-300 text-white',
    inactive:
      'bg-[#171A22]/95 border-[#313847] text-stone-300 group-hover:border-stone-400 group-hover:text-white',
  },
};

const TONE_CARD_SURFACE: Record<
  AeroNavItemTone,
  { active: string; inactive: string; subtitle: string; activeTint: string }
> = {
  cyan: {
    active: 'border-sky-400 bg-[#142234] shadow-[var(--aero-shadow-glow-cyan)]',
    inactive: 'border-[#253042] bg-[#161D2B] hover:border-sky-400/75 hover:bg-[#192639]',
    subtitle: 'text-sky-300',
    activeTint: 'from-sky-500/18 via-transparent to-cyan-400/10',
  },
  amber: {
    active: 'border-amber-400 bg-[#272017] shadow-[var(--aero-shadow-glow-amber)]',
    inactive: 'border-[#332A1F] bg-[#1A1817] hover:border-amber-400/75 hover:bg-[#231E18]',
    subtitle: 'text-amber-300',
    activeTint: 'from-amber-500/18 via-transparent to-orange-400/10',
  },
  emerald: {
    active:
      'border-emerald-400 bg-[#122923] shadow-[0_0_0_1px_rgba(52,211,153,0.28),0_8px_22px_-6px_rgba(16,185,129,0.22)]',
    inactive: 'border-[#213832] bg-[#15201E] hover:border-emerald-400/75 hover:bg-[#162925]',
    subtitle: 'text-emerald-300',
    activeTint: 'from-emerald-500/18 via-transparent to-teal-400/10',
  },
  purple: {
    active:
      'border-violet-400 bg-[#221B3A] shadow-[0_0_0_1px_rgba(167,139,250,0.3),0_8px_22px_-6px_rgba(139,92,246,0.24)]',
    inactive: 'border-[#2D2745] bg-[#181726] hover:border-violet-400/75 hover:bg-[#201C36]',
    subtitle: 'text-violet-300',
    activeTint: 'from-violet-500/18 via-transparent to-indigo-400/10',
  },
  blue: {
    active: 'border-teal-400 bg-[#12282E] shadow-[var(--aero-shadow-glow-cyan)]',
    inactive: 'border-[#233442] bg-[#151E28] hover:border-teal-400/75 hover:bg-[#172834]',
    subtitle: 'text-teal-300',
    activeTint: 'from-teal-500/18 via-transparent to-sky-400/10',
  },
  default: {
    active: 'border-stone-300 bg-[#232834] shadow-[var(--aero-shadow-sm)]',
    inactive: 'border-[#2B313F] bg-[#181C24] hover:border-stone-400/75 hover:bg-[#202531]',
    subtitle: 'text-stone-300',
    activeTint: 'from-stone-400/12 via-transparent to-amber-400/10',
  },
};

export const AeroNavItem: React.FC<AeroNavItemProps> = ({
  label,
  icon,
  active = false,
  count,
  variant = 'sidebar',
  subtitle,
  description,
  bgImage,
  visual,
  badgeText,
  accentTone = 'cyan',
  className = '',
  type = 'button',
  onClick,
  ...props
}) => {
  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    aeroAudio.playUiSound('nav');
    onClick?.(e);
  };

  if (variant === 'mobile') {
    return (
      <button
        type={type}
        aria-current={active ? 'page' : undefined}
        onClick={handleClick}
        className={`relative flex flex-col items-center justify-center gap-1 min-h-11 px-1 text-[11px] font-medium aero-transition aero-focus-ring active:scale-95 motion-reduce:active:scale-100 cursor-pointer ${
          active ? 'text-amber-300' : 'text-stone-300 hover:text-white'
        } ${className}`}
        {...props}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute top-0 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full bg-amber-300"
          />
        )}
        <span className="shrink-0">{icon}</span>
        <span className="truncate max-w-full">{label}</span>
      </button>
    );
  }

  const toneSurface = TONE_CARD_SURFACE[accentTone] ?? TONE_CARD_SURFACE.cyan;
  const toneIconBox = TONE_ICON_BOX[accentTone] ?? TONE_ICON_BOX.cyan;

  return (
    <button
      type={type}
      aria-current={active ? 'page' : undefined}
      onClick={handleClick}
      className={`group relative w-full text-left overflow-hidden rounded-[var(--aero-radius-lg)] border p-2.5 min-h-[56px] aero-transition aero-focus-ring active:scale-[0.99] motion-reduce:active:scale-100 cursor-pointer ${
        active ? toneSurface.active : toneSurface.inactive
      } ${className}`}
      {...props}
    >
      {bgImage && (
        <img
          src={bgImage}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-22 group-hover:opacity-34 aero-transition pointer-events-none"
        />
      )}

      <div className="absolute inset-0 aero-blueprint-grid opacity-25 pointer-events-none" />
      <div
        className={`absolute inset-0 bg-gradient-to-r ${
          active
            ? toneSurface.activeTint
            : 'from-[#11151E]/88 via-[#171C28]/74 to-transparent'
        } pointer-events-none`}
      />

      {visual && (
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 right-0 w-[112px] pointer-events-none aero-transition ${
            active ? 'opacity-95 scale-[1.02]' : 'opacity-75 group-hover:opacity-95 group-hover:scale-[1.02]'
          }`}
        >
          {visual}
        </div>
      )}

      <div className="relative z-10 flex items-start gap-2.5 pr-4">
        <div
          className={`w-8 h-8 rounded-[var(--aero-radius-md)] flex items-center justify-center shrink-0 border aero-transition ${
            active ? toneIconBox.active : toneIconBox.inactive
          }`}
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1">
            <div className="text-xs font-display font-bold text-white leading-tight truncate">
              {label}
            </div>
            {typeof count === 'number' && count > 0 && (
              <span className="text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-[var(--aero-radius-sm)] bg-emerald-500/25 text-emerald-200 border border-emerald-400/40 shrink-0">
                {count}
              </span>
            )}
            {badgeText && !count && (
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-[var(--aero-radius-sm)] bg-white/10 text-sky-200 border border-white/15 shrink-0">
                {badgeText}
              </span>
            )}
          </div>
          {subtitle && (
            <div className={`text-[11px] font-medium mt-0.5 leading-tight truncate ${toneSurface.subtitle}`}>
              {subtitle}
            </div>
          )}
          {description && (
            <p className="text-[10px] text-stone-300/95 mt-1 leading-snug line-clamp-2">
              {description}
            </p>
          )}
        </div>
      </div>
    </button>
  );
};
