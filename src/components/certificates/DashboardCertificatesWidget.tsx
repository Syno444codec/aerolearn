import React from 'react';
import { ArrowRight, Award, Eye, Lock, Sparkles } from 'lucide-react';
import {
  CERTIFICATE_TIER_ORDER,
  CERTIFICATE_TIER_SPECS,
  formatCertificateDate,
} from '../../lib/certificates';
import { CertificateCatalogItem } from '../../types/certificates';
import {
  AeroButton,
  AeroPanel,
  AeroProgressBar,
  AeroSectionHeader,
} from '../ui';

interface DashboardCertificatesWidgetProps {
  catalog: CertificateCatalogItem[];
  onOpenGallery: () => void;
  onPreviewCertificate: (item: CertificateCatalogItem) => void;
}

export const DashboardCertificatesWidget: React.FC<DashboardCertificatesWidgetProps> = ({
  catalog,
  onOpenGallery,
  onPreviewCertificate,
}) => {
  const issued = catalog
    .filter((c) => c.unlocked && c.issuedRecord)
    .sort((a, b) =>
      (b.issuedRecord?.issuedAt ?? '').localeCompare(a.issuedRecord?.issuedAt ?? '')
    );

  const recentThree = issued.slice(0, 3);
  const nextEligible =
    [...catalog]
      .filter((c) => !c.unlocked)
      .sort((a, b) => b.achievement.progressPct - a.achievement.progressPct)[0] ?? null;

  return (
    <AeroPanel padding="default" className="space-y-4">
      <AeroSectionHeader
        eyebrow="Digital Credentials"
        title="Digital Certificates"
        description={`${issued.length} of ${catalog.length} achievement certificates issued across 5 progression tiers.`}
        actions={
          <AeroButton
            variant="navy"
            size="sm"
            onClick={onOpenGallery}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Certificate Gallery
          </AeroButton>
        }
      />

      {/* Compact 5-Tier Earned Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {CERTIFICATE_TIER_ORDER.map((tierId) => {
          const spec = CERTIFICATE_TIER_SPECS[tierId];
          const totalTier = catalog.filter((c) => c.tierSpec.id === tierId).length;
          const earnedTier = catalog.filter(
            (c) => c.tierSpec.id === tierId && c.unlocked
          ).length;
          return (
            <span
              key={tierId}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--aero-radius-full)] border text-[11px] font-semibold ${spec.badgeClasses}`}
            >
              <span>{spec.name}</span>
              <span className="font-mono tabular-nums">
                {earnedTier}/{totalTier}
              </span>
            </span>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Recently Unlocked Certificates */}
        <div className="lg:col-span-7 space-y-2.5">
          <div className="text-xs font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[var(--aero-highlight)]" aria-hidden="true" />
            Recently Issued Certificates
          </div>
          {recentThree.length > 0 ? (
            <div className="space-y-2">
              {recentThree.map((item) => (
                <div
                  key={item.achievement.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-[var(--aero-radius-md)] border flex items-center justify-center shrink-0 ${item.tierSpec.crestBgClasses}`}
                    >
                      <Award className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--aero-text-primary)] truncate">
                        {item.achievement.title}
                      </div>
                      <div className="text-[11px] text-[var(--aero-text-muted)] font-mono tabular-nums truncate">
                        {item.tierSpec.name} · {item.issuedRecord?.certificateId} ·{' '}
                        {item.issuedRecord
                          ? formatCertificateDate(item.issuedRecord.issuedAt)
                          : ''}
                      </div>
                    </div>
                  </div>
                  <AeroButton
                    variant="secondary"
                    size="sm"
                    onClick={() => onPreviewCertificate(item)}
                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                  >
                    View
                  </AeroButton>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs text-[var(--aero-text-muted)]">
              Complete chapters, quizzes, calculations, or engine inspections to unlock your first verified AeroLearn certificate.
            </div>
          )}
        </div>

        {/* Next Eligible Certificate Progress */}
        <div className="lg:col-span-5 p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] flex flex-col justify-between gap-3">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[var(--aero-secondary)]" aria-hidden="true" />
              Next Eligible Certificate
            </div>
            {nextEligible ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-display font-semibold text-[var(--aero-text-primary)] truncate">
                    {nextEligible.achievement.title}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-[var(--aero-radius-full)] border text-[10px] font-semibold shrink-0 ${nextEligible.tierSpec.badgeClasses}`}
                  >
                    {nextEligible.tierSpec.name}
                  </span>
                </div>
                <p className="text-xs text-[var(--aero-text-muted)] leading-relaxed">
                  {nextEligible.achievement.description}
                </p>
                <AeroProgressBar
                  value={nextEligible.achievement.progressCurrent}
                  max={nextEligible.achievement.progressTarget}
                  label={nextEligible.achievement.requirementLabel}
                  valueLabel={`${nextEligible.achievement.progressCurrent}/${nextEligible.achievement.progressTarget}`}
                  tone="cyan"
                  size="sm"
                />
              </>
            ) : (
              <div className="text-xs font-medium text-[var(--aero-success-text)]">
                Every available digital certificate has been issued!
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenGallery}
            className="text-left text-xs font-semibold text-[var(--aero-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            Inspect all {catalog.length} certificate credentials
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </AeroPanel>
  );
};
