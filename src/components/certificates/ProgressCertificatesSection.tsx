import React, { useState } from 'react';
import { ArrowRight, Award, Download, Eye, ShieldCheck } from 'lucide-react';
import {
  CERTIFICATE_TIER_ORDER,
  CERTIFICATE_TIER_SPECS,
  downloadCertificatePdf,
  formatCertificateDate,
} from '../../lib/certificates';
import { CertificateCatalogItem } from '../../types/certificates';
import { AeroButton, AeroPanel, AeroSectionHeader } from '../ui';

interface ProgressCertificatesSectionProps {
  catalog: CertificateCatalogItem[];
  onPreviewCertificate: (item: CertificateCatalogItem) => void;
  onOpenGallery: () => void;
}

export const ProgressCertificatesSection: React.FC<ProgressCertificatesSectionProps> = ({
  catalog,
  onPreviewCertificate,
  onOpenGallery,
}) => {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const issuedHistory = catalog
    .filter((c) => c.unlocked && c.issuedRecord)
    .sort((a, b) =>
      (b.issuedRecord?.issuedAt ?? '').localeCompare(a.issuedRecord?.issuedAt ?? '')
    );

  const handleDownload = async (item: CertificateCatalogItem) => {
    if (!item.issuedRecord || !item.verificationUrl) return;
    setDownloadingId(item.issuedRecord.certificateId);
    setErrorMsg(null);
    try {
      await downloadCertificatePdf(item.issuedRecord, item.verificationUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'PDF download failed. Please try again.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <AeroPanel padding="default" className="space-y-4">
      <AeroSectionHeader
        eyebrow="Credential History"
        title="Digital Certificates & Earned Tiers"
        description="Official AeroLearn digital learning credentials issued from your verified curriculum achievements."
        actions={
          <AeroButton
            variant="navy"
            size="sm"
            onClick={onOpenGallery}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Open Full Gallery
          </AeroButton>
        }
      />

      {/* Five Earned Tier Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {CERTIFICATE_TIER_ORDER.map((tierId) => {
          const spec = CERTIFICATE_TIER_SPECS[tierId];
          const items = catalog.filter((c) => c.tierSpec.id === tierId);
          const earned = items.filter((c) => c.unlocked).length;
          return (
            <div
              key={tierId}
              className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] flex items-center justify-between gap-2"
            >
              <span
                className={`px-2 py-0.5 rounded-[var(--aero-radius-full)] border text-[10px] font-semibold uppercase ${spec.badgeClasses}`}
              >
                {spec.name}
              </span>
              <span className="font-mono tabular-nums text-xs font-bold text-[var(--aero-text-primary)]">
                {earned}/{items.length}
              </span>
            </div>
          );
        })}
      </div>

      {errorMsg && (
        <div className="px-3 py-2 rounded-[var(--aero-radius-md)] bg-[var(--aero-error-soft)] border border-[var(--aero-error-border)] text-xs text-[var(--aero-error-text)]">
          {errorMsg}
        </div>
      )}

      {/* Issued Certificate History */}
      {issuedHistory.length > 0 ? (
        <div className="space-y-2.5">
          {issuedHistory.map((item) => {
            const rec = item.issuedRecord!;
            const isDownloading = downloadingId === rec.certificateId;
            return (
              <div
                key={rec.certificateId}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-[var(--aero-radius-md)] border flex items-center justify-center shrink-0 ${item.tierSpec.crestBgClasses}`}
                  >
                    <Award className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--aero-text-primary)]">
                        {rec.title}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-[var(--aero-radius-full)] border text-[10px] font-semibold ${item.tierSpec.badgeClasses}`}
                      >
                        {item.tierSpec.name}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[var(--aero-text-muted)]">
                      ID: {rec.certificateId} · Issued {formatCertificateDate(rec.issuedAt)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <AeroButton
                    variant="secondary"
                    size="sm"
                    onClick={() => onPreviewCertificate(item)}
                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                  >
                    Preview
                  </AeroButton>
                  <AeroButton
                    variant="navy"
                    size="sm"
                    disabled={isDownloading}
                    onClick={() => handleDownload(item)}
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                  >
                    {isDownloading ? 'Exporting...' : 'PDF'}
                  </AeroButton>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs text-[var(--aero-text-muted)] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[var(--aero-accent-text)] shrink-0" aria-hidden="true" />
          <span>
            Complete quizzes, chapters, problem sets, or engine inspections to earn your first digital certificate.
          </span>
        </div>
      )}
    </AeroPanel>
  );
};
