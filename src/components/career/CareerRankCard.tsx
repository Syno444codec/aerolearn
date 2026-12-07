import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ShieldCheck,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { CAREER_PATHWAYS } from '../../data/careerRanks';
import { CareerPathwayId, CareerRankEvaluation } from '../../types/careerRank';
import { CareerRankBadge } from './CareerRankBadge';
import {
  AERO_MOTION,
  AeroButton,
  AeroMetadataLine,
  AeroPanel,
  AeroProgressBar,
  AeroReveal,
  AeroTabs,
} from '../ui';

interface CareerRankCardProps {
  evaluation: CareerRankEvaluation;
  variant?: 'compact' | 'detailed';
  onOpenDetails?: () => void;
}

export const CareerRankCard: React.FC<CareerRankCardProps> = ({
  evaluation,
  variant = 'compact',
  onOpenDetails,
}) => {
  const [inspectPathway, setInspectPathway] = useState<CareerPathwayId>(evaluation.pathway);
  const [showLadder, setShowLadder] = useState(variant === 'detailed');

  const prefersReducedMotion = useReducedMotion();
  const isVerified = evaluation.status === 'verified';
  const pathwayRanks = CAREER_PATHWAYS[inspectPathway].ranks;

  if (variant === 'compact') {
    return (
      <AeroPanel
        as="section"
        aria-label="Career Rank Overview"
        padding="compact"
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.24, ease: AERO_MOTION.easings.settle }}
            className="p-2 rounded-[var(--aero-radius-lg)] bg-[#0B192C] border border-[#1E3352] shrink-0"
          >
            <CareerRankBadge
              rank={evaluation.currentRank}
              size="md"
              provisional={!isVerified}
            />
          </motion.div>

          <div className="min-w-0 space-y-1">
            <AeroMetadataLine
              items={[
                <span key="pw" className="font-medium text-[var(--aero-accent-text)]">
                  {evaluation.pathwayLabel}
                </span>,
                <span key="lvl" className="font-mono tabular-nums">
                  Level {evaluation.currentRank.level} of 10 ({evaluation.currentRank.code})
                </span>,
                <span
                  key="status"
                  className={`inline-flex items-center gap-1 font-medium ${
                    isVerified ? 'text-[var(--aero-success-text)]' : 'text-[var(--aero-warning-text)]'
                  }`}
                >
                  {isVerified ? (
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                  )}
                  {evaluation.statusLabel}
                </span>,
              ]}
            />

            <h2 className="aero-section-title text-[var(--aero-text-primary)] truncate">
              {evaluation.currentRank.title}
            </h2>

            <p className="text-xs text-[var(--aero-text-muted)] line-clamp-2">
              {evaluation.statusExplanation}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row sm:items-center gap-4 lg:items-end xl:items-center shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-[var(--aero-border)]">
          <div className="min-w-[220px] max-w-xs space-y-1.5">
            {evaluation.progressPct !== null ? (
              <AeroProgressBar
                value={evaluation.progressPct}
                max={100}
                label={
                  evaluation.nextRank
                    ? `Next: ${evaluation.nextRank.shortTitle}`
                    : 'Highest Framework Rank'
                }
                valueLabel={`${evaluation.progressPct}%`}
                tone="navy"
                size="md"
              />
            ) : (
              <>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--aero-text-muted)] truncate">
                    {evaluation.nextRank
                      ? `Next: ${evaluation.nextRank.shortTitle}`
                      : 'Highest Framework Rank'}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[var(--aero-text-primary)] shrink-0">
                    Provisional
                  </span>
                </div>
                <div className="text-[11px] text-[var(--aero-text-muted)]">
                  Complete a quiz, calculation, or inspection to track verified progress.
                </div>
              </>
            )}
          </div>

          {onOpenDetails && (
            <AeroButton
              variant="navy"
              size="sm"
              onClick={onOpenDetails}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              View Pathway
            </AeroButton>
          )}
        </div>
      </AeroPanel>
    );
  }

  return (
    <AeroPanel
      as="section"
      aria-label="Aviation Career Rank Progression"
      padding="none"
      className="overflow-hidden"
    >
      {/* Top Hero Banner */}
      <div className="bg-[image:var(--aero-gradient-navy)] aero-blueprint-grid text-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-[#1E3352]">
        <div className="flex items-start sm:items-center gap-5 min-w-0">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: AERO_MOTION.easings.settle }}
            className="p-2.5 rounded-[var(--aero-radius-xl)] bg-[#06101E]/85 border border-[#1E3352] shrink-0"
          >
            <CareerRankBadge
              rank={evaluation.currentRank}
              size="lg"
              provisional={!isVerified}
            />
          </motion.div>

          <div className="space-y-1.5 min-w-0">
            <AeroMetadataLine
              inverted
              items={[
                <span key="pw" className="font-medium">
                  {evaluation.pathwayLabel}
                </span>,
                <span key="rk" className="font-mono tabular-nums">
                  Rank {evaluation.currentRank.level}/10 ({evaluation.currentRank.code})
                </span>,
                <span
                  key="st"
                  className={`inline-flex items-center gap-1 font-semibold ${
                    isVerified ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {isVerified ? (
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                  )}
                  {evaluation.statusLabel}
                </span>,
              ]}
            />

            <h2 className="aero-page-title text-white">{evaluation.currentRank.title}</h2>

            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {evaluation.currentRank.description}
            </p>
            <p className="text-xs text-slate-300">{evaluation.statusExplanation}</p>
          </div>
        </div>

        {/* Next Rank & Reliable Progress Card */}
        <div className="bg-[#06101E]/65 border border-[#1E3352] rounded-[var(--aero-radius-lg)] p-4 lg:w-80 shrink-0 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">Next Progression Rank</span>
            <span className="font-mono tabular-nums text-sky-300 font-medium">
              {evaluation.nextRank ? evaluation.nextRank.code : 'MAX TIER'}
            </span>
          </div>

          {evaluation.nextRank ? (
            <div className="flex items-center gap-3">
              <CareerRankBadge rank={evaluation.nextRank} size="sm" provisional />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  {evaluation.nextRank.title}
                </div>
                <div className="text-[11px] text-slate-300 truncate">
                  {evaluation.nextRank.frameworkStageLabel}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-sm font-semibold text-amber-300">
              Apex Pathway Rank Reached
            </div>
          )}

          {evaluation.progressPct !== null ? (
            <div className="space-y-1.5 pt-1">
              <AeroProgressBar
                value={evaluation.progressPct}
                max={100}
                label="Framework Mastery Progress"
                valueLabel={`${evaluation.progressPct}%`}
                tone="amber"
                size="md"
                inverted
              />
              <div className="text-[11px] text-slate-300">{evaluation.progressSummary}</div>
            </div>
          ) : (
            <div className="text-[11px] text-amber-200 leading-relaxed pt-1.5 border-t border-white/10">
              {evaluation.progressSummary}
            </div>
          )}
        </div>
      </div>

      {/* Mastery Evidence & Achievements */}
      <div className="p-5 sm:p-6 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--aero-text-primary)]">
                  Demonstrated Mastery Evidence Categories
                </h3>
                <p className="text-xs text-[var(--aero-text-muted)]">
                  Rank progression evaluates multi-module competence rather than XP alone.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-[var(--aero-text-secondary)]">
                {evaluation.verifiedCategoriesCount} core pillars recorded
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {evaluation.evidenceCategories.map((cat) => (
                <AeroPanel
                  key={cat.id}
                  variant="subtle"
                  padding="compact"
                  className="space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--aero-text-primary)]">
                      {cat.label}
                    </span>
                    <span
                      className={`text-[11px] font-medium font-mono tabular-nums shrink-0 ${
                        cat.reliability === 'verified'
                          ? 'text-[var(--aero-success-text)]'
                          : cat.reliability === 'partial'
                            ? 'text-[var(--aero-warning-text)]'
                            : 'text-[var(--aero-text-muted)]'
                      }`}
                    >
                      {cat.scorePct !== null
                        ? `${cat.scorePct}%`
                        : cat.reliability === 'partial'
                          ? 'Partial'
                          : 'Not Recorded'}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--aero-text-secondary)]">{cat.summaryText}</div>
                  <div className="text-[11px] text-[var(--aero-text-muted)]">
                    {cat.frameworkRole}
                  </div>
                </AeroPanel>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <AeroPanel variant="subtle" padding="compact" className="space-y-3">
              <h3 className="text-sm font-semibold text-[var(--aero-text-primary)] flex items-center gap-2">
                <Award className="w-4 h-4 text-[var(--aero-highlight)] shrink-0" />
                Relevant Learning Achievements
              </h3>
              {evaluation.relevantAchievements.length > 0 ? (
                <ul className="space-y-2 text-xs text-[var(--aero-text-secondary)]">
                  {evaluation.relevantAchievements.map((ach) => (
                    <li key={ach} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--aero-success)] shrink-0 mt-0.5" />
                      <span>{ach}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[var(--aero-text-muted)] leading-relaxed">
                  No verified learning milestones recorded yet. Complete syllabus chapters, quizzes, calculations, or inspections to populate achievements.
                </p>
              )}
            </AeroPanel>

            <AeroPanel variant="default" padding="compact" className="space-y-2 text-xs">
              <div className="font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-[var(--aero-secondary)] shrink-0" />
                Pathway Assignment
              </div>
              <p className="text-[var(--aero-text-secondary)] leading-relaxed">
                {evaluation.pathwayInferenceNote}
              </p>
              <p className="text-[11px] text-[var(--aero-text-muted)]">
                Note: Evaluates provisional &amp; verified rank progression without altering XP formulas or regulatory licensing rules.
              </p>
            </AeroPanel>
          </div>
        </div>

        {/* Full 10-Rank Pathway Explorer */}
        <div className="pt-4 border-t border-[var(--aero-border)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setShowLadder((prev) => !prev)}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--aero-text-primary)] hover:text-[var(--aero-accent-text)] aero-transition cursor-pointer"
            >
              <span>Complete Aviation Career Rank Pathway (Levels 1–10)</span>
              {showLadder ? (
                <ChevronUp className="w-4 h-4 text-[var(--aero-text-muted)]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[var(--aero-text-muted)]" />
              )}
            </button>

            <AeroTabs
              ariaLabel="Inspect career pathway"
              value={inspectPathway}
              onChange={(pid) => {
                setInspectPathway(pid);
                setShowLadder(true);
              }}
              items={(Object.keys(CAREER_PATHWAYS) as CareerPathwayId[]).map((pid) => ({
                id: pid,
                label: `${CAREER_PATHWAYS[pid].shortLabel}${pid === evaluation.pathway ? ' (Yours)' : ''}`,
              }))}
            />
          </div>

          <AeroReveal show={showLadder}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {pathwayRanks.map((rank) => {
                const isSamePathway = inspectPathway === evaluation.pathway;
                const isCurrent = isSamePathway && rank.id === evaluation.currentRank.id;
                const isUnlocked =
                  isSamePathway &&
                  evaluation.hasReliableAssessmentData &&
                  rank.level <= evaluation.currentRank.level;

                return (
                  <div
                    key={rank.id}
                    className={`p-3.5 rounded-[var(--aero-radius-lg)] border flex flex-col justify-between gap-3 aero-transition hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 ${
                      isCurrent
                        ? 'bg-[var(--aero-info-soft)] border-[var(--aero-secondary)] shadow-[var(--aero-shadow-glow-cyan)]'
                        : isUnlocked
                          ? 'bg-[var(--aero-surface)] border-[var(--aero-border-strong)]'
                          : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="p-1.5 rounded-[var(--aero-radius-md)] bg-[#0B192C] shrink-0">
                        <CareerRankBadge
                          rank={rank}
                          size="sm"
                          provisional={!isUnlocked || !isVerified}
                        />
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] font-mono tabular-nums text-[var(--aero-text-muted)]">
                          {rank.code}
                        </div>
                        {isCurrent && (
                          <div className="text-[11px] font-semibold text-[var(--aero-accent-text)]">
                            {isVerified ? 'Current' : 'Provisional'}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[var(--aero-text-primary)] leading-snug">
                        {rank.level}. {rank.title}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-muted)] leading-relaxed">
                        {rank.frameworkCriteriaSummary}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </AeroReveal>
        </div>
      </div>
    </AeroPanel>
  );
};
