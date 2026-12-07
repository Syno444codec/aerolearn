import React from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  ClipboardCheck,
  Flame,
  Gift,
  SearchCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { XpActivityEvent, XpActivitySource } from '../../types/gamification';
import { AeroPanel, AeroSectionHeader } from '../ui';

interface XpActivityFeedProps {
  events: XpActivityEvent[];
  maxItems?: number;
}

const SOURCE_ICON: Record<XpActivitySource, React.ReactNode> = {
  chapter: <BookOpen className="w-4 h-4 text-[var(--aero-secondary)]" aria-hidden="true" />,
  quiz: <ClipboardCheck className="w-4 h-4 text-[var(--aero-accent-text)]" aria-hidden="true" />,
  problem: <Calculator className="w-4 h-4 text-[var(--aero-secondary)]" aria-hidden="true" />,
  inspection: <SearchCheck className="w-4 h-4 text-[var(--aero-highlight)]" aria-hidden="true" />,
  streak: <Flame className="w-4 h-4 text-[var(--aero-highlight)]" aria-hidden="true" />,
  challenge: <Gift className="w-4 h-4 text-[var(--aero-success-text)]" aria-hidden="true" />,
  achievement: <Award className="w-4 h-4 text-[var(--aero-highlight)]" aria-hidden="true" />,
  powerplant_game: <Zap className="w-4 h-4 text-[var(--aero-accent-text)]" aria-hidden="true" />,
  remedial: <Sparkles className="w-4 h-4 text-[var(--aero-secondary)]" aria-hidden="true" />,
};

function formatEventTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Logged';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export const XpActivityFeed: React.FC<XpActivityFeedProps> = ({ events, maxItems = 6 }) => {
  const visible = events.slice(0, maxItems);

  return (
    <AeroPanel padding="default" className="space-y-3">
      <AeroSectionHeader
        eyebrow="Verified Ledger"
        title="Recent XP Earning Activity"
        description="Real-time audit log of XP awarded from quizzes, calculations, chapters, inspections, and claimed challenges."
      />

      {visible.length === 0 ? (
        <div className="py-6 text-center text-xs text-[var(--aero-text-muted)]">
          Complete a chapter, quiz, problem, or engine inspection to record verified XP activity.
        </div>
      ) : (
        <div className="space-y-2">
          {visible.map((ev) => (
            <div
              key={ev.id}
              className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-[var(--aero-radius-md)] bg-[var(--aero-surface)] border border-[var(--aero-border)] flex items-center justify-center shrink-0">
                  {SOURCE_ICON[ev.source]}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--aero-text-primary)] truncate">
                    {ev.title}
                  </div>
                  <div className="text-[11px] text-[var(--aero-text-muted)] truncate">
                    {ev.detail} · <span className="font-mono tabular-nums">{formatEventTimestamp(ev.timestamp)}</span>
                  </div>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-success-soft)] border border-[var(--aero-success-border)] text-[11px] font-mono tabular-nums font-semibold text-[var(--aero-success-text)] shrink-0">
                <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />+{ev.xpAmount} XP
              </span>
            </div>
          ))}
        </div>
      )}
    </AeroPanel>
  );
};
