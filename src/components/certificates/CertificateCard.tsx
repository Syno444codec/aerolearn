import React from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { formatCertificateDate } from '../../lib/certificates';
import { CertificateCatalogItem } from '../../types/certificates';
import {
  AERO_MOTION,
  AeroButton,
  AeroMetadataLine,
  AeroProgressBar,
  AeroStatusBadge,
} from '../ui';

interface CertificateCardProps {
  item: CertificateCatalogItem;
  onPreview: (item: CertificateCatalogItem) => void;
  onDownloadPdf: (item: CertificateCatalogItem) => void;
  downloadingId?: string | null;
}

const CATEGORY_LABEL: Record<string, string> = {
  academics: 'Curriculum & Assessments',
  practice: 'Engineering Calculations',
  diagnostics: 'Engine Inspection & Diagnostics',
  consistency: 'Academy Study Discipline',
};

export const CertificateCard: React.FC<CertificateCardProps> = ({
  item,
  onPreview,
  onDownloadPdf,
  downloadingId,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { achievement, tierSpec, unlocked, issuedRecord } = item;
  const isDownloading = Boolean(issuedRecord && downloadingId === issuedRecord.certificateId);

  return (
    <motion.article
      whileHover={prefersReducedMotion ? undefined : { y: -2 }}
      transition={{ duration: 0.18, ease: AERO_MOTION.easings.settle }}
      className={`h-full rounded-[var(--aero-radius-xl)] border p-5 flex flex-col justify-between gap-4 aero-transition ${
        unlocked
          ? `bg-[var(--aero-surface)] ${tierSpec.cardBorderClasses} shadow-[var(--aero-shadow-sm)] hover:shadow-[var(--aero-shadow-md)]`
          : 'bg-[var(--aero-surface-subtle)] border-[var(--aero-border)]'
      }`}
    >
      {/* Top Tier Crest & Status */}
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-[var(--aero-radius-lg)] border flex items-center justify-center shrink-0 shadow-[var(--aero-shadow-sm)] ${
                unlocked
                  ? tierSpec.crestBgClasses
                  : 'bg-[var(--aero-surface)] text-[var(--aero-text-muted)] border-[var(--aero-border)]'
              }`}
            >
              {unlocked ? (
                <Award className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4" aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-[var(--aero-radius-full)] border text-[10px] font-semibold uppercase tracking-wide ${tierSpec.badgeClasses}`}
                >
                  {tierSpec.name} Tier
                </span>
                <span className="text-[11px] text-[var(--aero-text-muted)] truncate">
                  {CATEGORY_LABEL[achievement.category] ?? achievement.category}
                </span>
              </div>
              <h3 className="text-base font-display font-semibold text-[var(--aero-text-primary)] mt-1 truncate">
                {achievement.title}
              </h3>
            </div>
          </div>

          <div className="shrink-0">
            {unlocked ? (
              <AeroStatusBadge
                tone="nominal"
                label="Issued"
                icon={<CheckCircle2 className="w-3 h-3 shrink-0" />}
              />
            ) : (
              <AeroStatusBadge
                tone="neutral"
                label="Locked"
                icon={<Lock className="w-3 h-3 shrink-0" />}
              />
            )}
          </div>
        </div>

        <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
          {achievement.description}
        </p>

        {/* Credential Metadata or Eligibility Progress */}
        {unlocked && issuedRecord ? (
          <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--aero-text-muted)]">Certificate ID</span>
              <span className="font-mono tabular-nums font-semibold text-[var(--aero-text-primary)] truncate">
                {issuedRecord.certificateId}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--aero-text-muted)] inline-flex items-center gap-1">
                <Calendar className="w-3 h-3 shrink-0" aria-hidden="true" />
                Issued
              </span>
              <span className="font-mono tabular-nums text-[var(--aero-text-secondary)]">
                {formatCertificateDate(issuedRecord.issuedAt)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--aero-text-muted)] inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 shrink-0 text-[var(--aero-accent-text)]" aria-hidden="true" />
                Verification
              </span>
              <span className="text-[11px] font-medium text-[var(--aero-accent-text)]">
                QR Ready (Session Record)
              </span>
            </div>
          </div>
        ) : (
          <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface)] border border-[var(--aero-border)] space-y-2">
            <AeroMetadataLine
              items={[
                <span key="req" className="font-medium text-[var(--aero-text-secondary)]">
                  Requirement: {achievement.requirementLabel}
                </span>,
              ]}
            />
            <AeroProgressBar
              value={achievement.progressCurrent}
              max={achievement.progressTarget}
              label="Eligibility Progress"
              valueLabel={`${achievement.progressCurrent.toLocaleString()} / ${achievement.progressTarget.toLocaleString()} (${achievement.progressPct}%)`}
              tone="cyan"
              size="sm"
            />
          </div>
        )}
      </div>

      {/* Actions */}
      {unlocked && issuedRecord ? (
        <div className="pt-2 border-t border-[var(--aero-border-subtle)] flex items-center gap-2">
          <AeroButton
            variant="navy"
            size="sm"
            className="flex-1"
            onClick={() => onPreview(item)}
            leftIcon={<Eye className="w-3.5 h-3.5" />}
          >
            Preview
          </AeroButton>
          <AeroButton
            variant="secondary"
            size="sm"
            className="flex-1"
            disabled={isDownloading}
            onClick={() => onDownloadPdf(item)}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            {isDownloading ? 'Exporting...' : 'PDF'}
          </AeroButton>
        </div>
      ) : (
        <div className="pt-2 border-t border-[var(--aero-border-subtle)] text-[11px] text-[var(--aero-text-muted)]">
          Unlock the <strong className="text-[var(--aero-text-secondary)]">{achievement.title}</strong> achievement to issue this {tierSpec.name} certificate.
        </div>
      )}
    </motion.article>
  );
};
