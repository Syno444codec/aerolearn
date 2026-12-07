import React from 'react';
import {
  AERO_SECTION_THEME_BACKDROPS,
  AeroSectionThemeId,
} from '../../design-system/tokens';
import { AeroMetadataLine } from './StatusBadge';

export interface AeroPageStatItem {
  label: string;
  value: React.ReactNode;
  tone?: 'default' | 'cyan' | 'emerald' | 'amber';
}

export interface AeroSectionHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  meta?: string[];
  stepNumber?: string;
  icon?: React.ReactNode;
  stats?: AeroPageStatItem[];
  backdropImageUrl?: string;
  backdropAlt?: string;
  variant?: 'command' | 'minimal';
  theme?: AeroSectionThemeId;
  actions?: React.ReactNode;
  size?: 'section' | 'page';
  className?: string;
}

interface ThemeSkin {
  isDarkHeader: boolean;
  containerClass: string;
  overlayClass: string;
  iconClass: string;
  eyebrowClass: string;
  titleClass: string;
  descClass: string;
  statBoxClass: string;
  statLabelClass: string;
  statTones: Record<NonNullable<AeroPageStatItem['tone']>, string>;
}

const SECTION_SKINS: Record<AeroSectionThemeId, ThemeSkin> = {
  dashboard: {
    isDarkHeader: false,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-sky-200/80 dark:border-sky-800/60 bg-gradient-to-br from-[#F4FAFF] via-white to-[#ECFEFF] dark:from-[#0E1826] dark:via-[#121F30] dark:to-[#0D2129]',
    overlayClass:
      'bg-gradient-to-r from-[#F4FAFF]/95 via-white/90 to-[#ECFEFF]/84 dark:from-[#0E1826]/95 dark:via-[#121F30]/90 dark:to-[#0D2129]/84',
    iconClass:
      'bg-sky-500/15 border border-sky-500/30 text-sky-700 dark:text-sky-300',
    eyebrowClass: 'text-sky-700 dark:text-sky-300',
    titleClass: 'text-slate-900 dark:text-white',
    descClass: 'text-slate-600 dark:text-slate-300',
    statBoxClass:
      'bg-white/85 dark:bg-slate-900/75 border border-sky-200/90 dark:border-sky-800/60',
    statLabelClass: 'text-slate-600 dark:text-slate-300',
    statTones: {
      default: 'text-slate-900 dark:text-white',
      cyan: 'text-sky-700 dark:text-sky-300',
      emerald: 'text-emerald-700 dark:text-emerald-300',
      amber: 'text-amber-700 dark:text-amber-300',
    },
  },
  hangar: {
    isDarkHeader: true,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-amber-500/35 bg-gradient-to-br from-[#161311] via-[#211A14] to-[#2C2014] text-white',
    overlayClass:
      'bg-gradient-to-r from-[#14110F]/95 via-[#1F1813]/88 to-[#2C2014]/82',
    iconClass: 'bg-amber-500/20 border border-amber-400/45 text-amber-300',
    eyebrowClass: 'text-amber-300',
    titleClass: 'text-white',
    descClass: 'text-stone-300',
    statBoxClass: 'bg-black/40 border border-amber-400/25',
    statLabelClass: 'text-stone-300',
    statTones: {
      default: 'text-white',
      cyan: 'text-sky-300',
      emerald: 'text-emerald-300',
      amber: 'text-amber-300',
    },
  },
  explorer: {
    isDarkHeader: true,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-cyan-500/35 bg-gradient-to-br from-[#0D1117] via-[#111A24] to-[#0F242B] text-white',
    overlayClass:
      'bg-gradient-to-r from-[#0D1117]/95 via-[#111A24]/90 to-[#0F242B]/84',
    iconClass: 'bg-cyan-500/20 border border-cyan-400/40 text-cyan-300',
    eyebrowClass: 'text-cyan-300',
    titleClass: 'text-white',
    descClass: 'text-slate-300',
    statBoxClass: 'bg-slate-900/75 border border-cyan-500/25',
    statLabelClass: 'text-slate-300',
    statTones: {
      default: 'text-white',
      cyan: 'text-cyan-300',
      emerald: 'text-emerald-300',
      amber: 'text-amber-300',
    },
  },
  notes: {
    isDarkHeader: false,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-emerald-200/90 dark:border-emerald-800/60 bg-gradient-to-br from-[#F4FBF7] via-[#FDFCF8] to-[#ECFDF5] dark:from-[#0C1915] dark:via-[#11201B] dark:to-[#0E241C]',
    overlayClass:
      'bg-gradient-to-r from-[#F4FBF7]/96 via-[#FDFCF8]/92 to-[#ECFDF5]/86 dark:from-[#0C1915]/95 dark:via-[#11201B]/90 dark:to-[#0E241C]/86',
    iconClass:
      'bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
    eyebrowClass: 'text-emerald-700 dark:text-emerald-300',
    titleClass: 'text-slate-900 dark:text-white',
    descClass: 'text-slate-600 dark:text-slate-300',
    statBoxClass:
      'bg-white/85 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60',
    statLabelClass: 'text-slate-600 dark:text-slate-300',
    statTones: {
      default: 'text-slate-900 dark:text-white',
      cyan: 'text-teal-700 dark:text-teal-300',
      emerald: 'text-emerald-700 dark:text-emerald-300',
      amber: 'text-amber-700 dark:text-amber-300',
    },
  },
  quiz: {
    isDarkHeader: true,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-violet-400/35 bg-gradient-to-br from-[#1A132B] via-[#251842] to-[#1E1B38] text-white',
    overlayClass:
      'bg-gradient-to-r from-[#1A132B]/95 via-[#251842]/88 to-[#1E1B38]/84',
    iconClass: 'bg-violet-500/25 border border-violet-300/45 text-violet-200',
    eyebrowClass: 'text-violet-200',
    titleClass: 'text-white',
    descClass: 'text-violet-100/80',
    statBoxClass: 'bg-black/30 border border-violet-300/25',
    statLabelClass: 'text-violet-200',
    statTones: {
      default: 'text-white',
      cyan: 'text-sky-300',
      emerald: 'text-emerald-300',
      amber: 'text-amber-300',
    },
  },
  activities: {
    isDarkHeader: true,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-orange-500/35 bg-gradient-to-br from-[#191513] via-[#241914] to-[#1D2026] text-white',
    overlayClass:
      'bg-gradient-to-r from-[#191513]/95 via-[#241914]/90 to-[#1D2026]/84',
    iconClass: 'bg-orange-500/22 border border-orange-400/45 text-orange-300',
    eyebrowClass: 'text-orange-300',
    titleClass: 'text-white',
    descClass: 'text-stone-300',
    statBoxClass: 'bg-black/35 border border-orange-400/25',
    statLabelClass: 'text-stone-300',
    statTones: {
      default: 'text-white',
      cyan: 'text-cyan-300',
      emerald: 'text-emerald-300',
      amber: 'text-orange-300',
    },
  },
  achievements: {
    isDarkHeader: false,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-amber-300/80 dark:border-amber-700/60 bg-gradient-to-br from-[#FFFDF4] via-[#FEF7DC] to-[#FDEFC7] dark:from-[#1B150B] dark:via-[#241C0E] dark:to-[#18140C]',
    overlayClass:
      'bg-gradient-to-r from-[#FFFDF4]/95 via-[#FEF7DC]/90 to-[#FDEFC7]/84 dark:from-[#1B150B]/95 dark:via-[#241C0E]/90 dark:to-[#18140C]/84',
    iconClass:
      'bg-amber-500/20 border border-amber-500/40 text-amber-800 dark:text-amber-300',
    eyebrowClass: 'text-amber-800 dark:text-amber-300',
    titleClass: 'text-stone-900 dark:text-amber-50',
    descClass: 'text-stone-700 dark:text-stone-300',
    statBoxClass:
      'bg-white/85 dark:bg-black/35 border border-amber-300 dark:border-amber-700/50',
    statLabelClass: 'text-stone-600 dark:text-stone-300',
    statTones: {
      default: 'text-stone-900 dark:text-white',
      cyan: 'text-sky-700 dark:text-sky-300',
      emerald: 'text-emerald-700 dark:text-emerald-300',
      amber: 'text-amber-700 dark:text-amber-300',
    },
  },
  leaderboard: {
    isDarkHeader: false,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-teal-200/90 dark:border-teal-800/60 bg-gradient-to-br from-[#F2FCFA] via-white to-[#FEF6EE] dark:from-[#0E1E1C] dark:via-[#122222] dark:to-[#1D1812]',
    overlayClass:
      'bg-gradient-to-r from-[#F2FCFA]/95 via-white/90 to-[#FEF6EE]/85 dark:from-[#0E1E1C]/95 dark:via-[#122222]/90 dark:to-[#1D1812]/85',
    iconClass:
      'bg-teal-500/15 border border-teal-500/35 text-teal-700 dark:text-teal-300',
    eyebrowClass: 'text-teal-700 dark:text-teal-300',
    titleClass: 'text-slate-900 dark:text-white',
    descClass: 'text-slate-600 dark:text-slate-300',
    statBoxClass:
      'bg-white/85 dark:bg-slate-900/60 border border-teal-200 dark:border-teal-800/60',
    statLabelClass: 'text-slate-600 dark:text-slate-300',
    statTones: {
      default: 'text-slate-900 dark:text-white',
      cyan: 'text-teal-700 dark:text-teal-300',
      emerald: 'text-emerald-700 dark:text-emerald-300',
      amber: 'text-amber-700 dark:text-amber-300',
    },
  },
  profile: {
    isDarkHeader: false,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-slate-200 dark:border-slate-700 bg-gradient-to-br from-[#F8FAF9] via-white to-[#F0F9FF] dark:from-[#101720] dark:via-[#131C27] dark:to-[#102029]',
    overlayClass:
      'bg-gradient-to-r from-[#F8FAF9]/95 via-white/92 to-[#F0F9FF]/86 dark:from-[#101720]/95 dark:via-[#131C27]/90 dark:to-[#102029]/86',
    iconClass:
      'bg-sky-500/15 border border-sky-500/30 text-sky-700 dark:text-sky-300',
    eyebrowClass: 'text-sky-700 dark:text-sky-300',
    titleClass: 'text-slate-900 dark:text-white',
    descClass: 'text-slate-600 dark:text-slate-300',
    statBoxClass:
      'bg-white/85 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700',
    statLabelClass: 'text-slate-600 dark:text-slate-300',
    statTones: {
      default: 'text-slate-900 dark:text-white',
      cyan: 'text-sky-700 dark:text-sky-300',
      emerald: 'text-emerald-700 dark:text-emerald-300',
      amber: 'text-amber-700 dark:text-amber-300',
    },
  },
  community: {
    isDarkHeader: false,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-indigo-200/90 dark:border-indigo-800/60 bg-gradient-to-br from-[#F6F7FF] via-white to-[#F2FBF9] dark:from-[#131524] dark:via-[#171A2C] dark:to-[#102024]',
    overlayClass:
      'bg-gradient-to-r from-[#F6F7FF]/95 via-white/92 to-[#F2FBF9]/86 dark:from-[#131524]/95 dark:via-[#171A2C]/90 dark:to-[#102024]/86',
    iconClass:
      'bg-indigo-500/15 border border-indigo-500/30 text-indigo-700 dark:text-indigo-300',
    eyebrowClass: 'text-indigo-700 dark:text-indigo-300',
    titleClass: 'text-slate-900 dark:text-white',
    descClass: 'text-slate-600 dark:text-slate-300',
    statBoxClass:
      'bg-white/85 dark:bg-slate-900/70 border border-indigo-200 dark:border-indigo-800/60',
    statLabelClass: 'text-slate-600 dark:text-slate-300',
    statTones: {
      default: 'text-slate-900 dark:text-white',
      cyan: 'text-indigo-700 dark:text-indigo-300',
      emerald: 'text-emerald-700 dark:text-emerald-300',
      amber: 'text-amber-700 dark:text-amber-300',
    },
  },
  settings: {
    isDarkHeader: false,
    containerClass:
      'rounded-[var(--aero-radius-xl)] border border-[var(--aero-border)] bg-[var(--aero-surface)]',
    overlayClass:
      'bg-gradient-to-r from-[var(--aero-surface)]/95 via-[var(--aero-surface)]/90 to-[var(--aero-surface-subtle)]/85',
    iconClass:
      'bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-[var(--aero-text-primary)]',
    eyebrowClass: 'text-[var(--aero-text-muted)]',
    titleClass: 'text-[var(--aero-text-primary)]',
    descClass: 'text-[var(--aero-text-secondary)]',
    statBoxClass:
      'bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]',
    statLabelClass: 'text-[var(--aero-text-muted)]',
    statTones: {
      default: 'text-[var(--aero-text-primary)]',
      cyan: 'text-sky-700 dark:text-sky-300',
      emerald: 'text-emerald-700 dark:text-emerald-300',
      amber: 'text-amber-700 dark:text-amber-300',
    },
  },
};

function inferThemeFromCopy(eyebrow?: string, title?: string): AeroSectionThemeId {
  const hay = `${eyebrow || ''} ${title || ''}`.toLowerCase();
  if (hay.includes('hangar') || hay.includes('aircraft')) return 'hangar';
  if (hay.includes('360') || hay.includes('explorer')) return 'explorer';
  if (hay.includes('note') || hay.includes('study') || hay.includes('flashcard') || hay.includes('chapter'))
    return 'notes';
  if (hay.includes('quiz') || hay.includes('exam') || hay.includes('assessment')) return 'quiz';
  if (
    hay.includes('engine') ||
    hay.includes('repair') ||
    hay.includes('inspection') ||
    hay.includes('problem') ||
    hay.includes('lab')
  )
    return 'activities';
  if (hay.includes('achievement') || hay.includes('certificate') || hay.includes('badge'))
    return 'achievements';
  if (hay.includes('leaderboard') || hay.includes('ranking')) return 'leaderboard';
  if (hay.includes('progress') || hay.includes('weakness') || hay.includes('profile'))
    return 'profile';
  if (hay.includes('friend') || hay.includes('forum') || hay.includes('assistant') || hay.includes('campus'))
    return 'community';
  if (hay.includes('setting')) return 'settings';
  return 'dashboard';
}

export const AeroSectionHeader: React.FC<AeroSectionHeaderProps> = ({
  title,
  description,
  eyebrow,
  stepNumber,
  actions,
  size = 'section',
  className = '',
}) => {
  const HeadingTag = size === 'page' ? 'h1' : 'h2';

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 ${className}`}
    >
      <div className="min-w-0 space-y-1">
        {(eyebrow || stepNumber) && (
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--aero-accent-text)]">
            {stepNumber && <span className="font-mono tabular-nums">{stepNumber}</span>}
            {stepNumber && eyebrow && <span aria-hidden="true">·</span>}
            {eyebrow && <span>{eyebrow}</span>}
          </div>
        )}
        <HeadingTag
          className={`${
            size === 'page'
              ? 'aero-page-title text-[var(--aero-text-primary)]'
              : 'aero-section-title text-[var(--aero-text-primary)]'
          }`}
        >
          {title}
        </HeadingTag>
        {description && (
          <p className="text-xs sm:text-sm text-[var(--aero-text-muted)] max-w-2xl leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
};

export const AeroPageHeader: React.FC<Omit<AeroSectionHeaderProps, 'size'>> = ({
  title,
  description,
  eyebrow,
  meta,
  stepNumber,
  icon,
  stats,
  backdropImageUrl,
  backdropAlt,
  variant = 'command',
  theme,
  actions,
  className = '',
}) => {
  if (variant === 'minimal') {
    return (
      <AeroSectionHeader
        title={title}
        description={description}
        eyebrow={eyebrow}
        stepNumber={stepNumber}
        actions={actions}
        size="page"
        className={className}
      />
    );
  }

  const resolvedTheme = theme ?? inferThemeFromCopy(eyebrow, title);
  const skin = SECTION_SKINS[resolvedTheme];
  const defaultBackdrop = AERO_SECTION_THEME_BACKDROPS[resolvedTheme];
  const resolvedImage = backdropImageUrl || defaultBackdrop.photoUrl;
  const resolvedAlt = backdropAlt || defaultBackdrop.alt;

  const metaItems: string[] = [];
  if (stepNumber) metaItems.push(stepNumber);
  if (eyebrow) metaItems.push(eyebrow);
  if (meta && meta.length > 0) metaItems.push(...meta);

  return (
    <header
      className={`relative p-4 sm:p-6 shadow-[var(--aero-shadow-md)] overflow-hidden ${skin.containerClass} ${className}`}
    >
      <div className="absolute inset-0 rounded-[var(--aero-radius-xl)] overflow-hidden pointer-events-none">
        {resolvedImage && (
          <img
            src={resolvedImage}
            alt={resolvedAlt}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover ${
              skin.isDarkHeader ? 'opacity-22' : 'opacity-12 dark:opacity-18'
            }`}
          />
        )}
        <div className={`absolute inset-0 ${skin.overlayClass}`} />
        <div className="absolute inset-0 aero-blueprint-grid opacity-35" />
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 sm:gap-5">
        <div className="space-y-2 max-w-2xl min-w-0">
          {metaItems.length > 0 && (
            <AeroMetadataLine
              inverted={skin.isDarkHeader}
              items={metaItems}
              className={skin.eyebrowClass}
            />
          )}
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div
                className={`w-10 h-10 rounded-[var(--aero-radius-lg)] flex items-center justify-center shrink-0 ${skin.iconClass}`}
              >
                {icon}
              </div>
            )}
            <h1 className={`aero-page-title truncate ${skin.titleClass}`}>{title}</h1>
          </div>
          {description && (
            <p className={`text-xs sm:text-sm leading-relaxed ${skin.descClass}`}>{description}</p>
          )}
        </div>

        {(stats && stats.length > 0) || actions ? (
          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row sm:items-center lg:items-end xl:items-center gap-3 shrink-0">
            {stats && stats.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 w-full sm:w-auto">
                {stats.map((st) => (
                  <div
                    key={st.label}
                    className={`rounded-[var(--aero-radius-lg)] px-3 py-2 min-w-[92px] ${skin.statBoxClass}`}
                  >
                    <div className={`text-[11px] whitespace-nowrap ${skin.statLabelClass}`}>
                      {st.label}
                    </div>
                    <div
                      className={`text-base sm:text-lg font-display font-bold tabular-nums mt-0.5 whitespace-nowrap ${
                        skin.statTones[st.tone ?? 'default']
                      }`}
                    >
                      {st.value}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {actions && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>
            )}
          </div>
        ) : null}
      </div>
    </header>
  );
};
