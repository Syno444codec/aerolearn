import React, { useMemo, useState } from 'react';
import { Award, Filter, Search, ShieldCheck } from 'lucide-react';
import {
  CERTIFICATE_TIER_ORDER,
  CERTIFICATE_TIER_SPECS,
  downloadCertificatePdf,
} from '../../lib/certificates';
import { aeroAudio } from '../../lib/audio';
import { CertificateCatalogItem, CertificateTier } from '../../types/certificates';
import {
  AeroButton,
  AeroEmptyState,
  AeroInput,
  AeroPageHeader,
  AeroPanel,
  AeroStaggerGroup,
  AeroStaggerItem,
  AeroTabs,
} from '../ui';
import { CertificateCard } from './CertificateCard';
import { CertificatePreviewModal } from './CertificatePreviewModal';

interface CertificateGalleryViewProps {
  catalog: CertificateCatalogItem[];
  onOpenVerificationPreview?: (certificateId: string) => void;
}

type TierFilter = 'all' | CertificateTier;
type StatusFilter = 'all' | 'unlocked' | 'locked';

export const CertificateGalleryView: React.FC<CertificateGalleryViewProps> = ({
  catalog,
  onOpenVerificationPreview,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [previewItem, setPreviewItem] = useState<CertificateCatalogItem | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [pdfNotice, setPdfNotice] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const unlockedCount = catalog.filter((c) => c.unlocked).length;

  const tierSummaries = useMemo(() => {
    return CERTIFICATE_TIER_ORDER.map((tier) => {
      const items = catalog.filter((c) => c.tierSpec.id === tier);
      const earned = items.filter((c) => c.unlocked).length;
      return {
        spec: CERTIFICATE_TIER_SPECS[tier],
        earned,
        total: items.length,
      };
    });
  }, [catalog]);

  const filteredCatalog = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return catalog
      .filter((item) => {
        if (tierFilter !== 'all' && item.tierSpec.id !== tierFilter) return false;
        if (statusFilter === 'unlocked' && !item.unlocked) return false;
        if (statusFilter === 'locked' && item.unlocked) return false;
        if (!q) return true;
        return (
          item.achievement.title.toLowerCase().includes(q) ||
          item.achievement.description.toLowerCase().includes(q) ||
          item.tierSpec.name.toLowerCase().includes(q) ||
          (item.issuedRecord?.certificateId.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => {
        if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
        return b.tierSpec.rankOrder - a.tierSpec.rankOrder;
      });
  }, [catalog, searchTerm, tierFilter, statusFilter]);

  const handleDownloadPdf = async (item: CertificateCatalogItem) => {
    if (!item.issuedRecord || !item.verificationUrl) return;
    aeroAudio.playUiSound('certificate');
    setDownloadingId(item.issuedRecord.certificateId);
    setPdfNotice(null);
    try {
      const filename = await downloadCertificatePdf(item.issuedRecord, item.verificationUrl);
      aeroAudio.playUiSound('success');
      setPdfNotice({
        tone: 'success',
        message: `Certificate PDF saved as ${filename}`,
      });
    } catch (err) {
      aeroAudio.playUiSound('error');
      setPdfNotice({
        tone: 'error',
        message:
          err instanceof Error
            ? `Unable to export PDF: ${err.message}`
            : 'PDF generation failed. Please try again.',
      });
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="aero-section-stack">
      <AeroPageHeader
        theme="achievements"
        eyebrow="Digital Credentials"
        title="AeroLearn Digital Certificates & Achievements"
        description="Earn verified digital credentials across five progressive tiers as you complete syllabus chapters, diagnostic quizzes, engineering calculations, and engine inspections."
        actions={
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--aero-radius-lg)] bg-[#231B0E] text-amber-100 border border-amber-400/50 text-xs font-mono tabular-nums shadow-sm">
            <Award className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>
              {unlockedCount} / {catalog.length} Issued
            </span>
          </div>
        }
      />

      {/* Five Certificate Tiers Interactive Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {tierSummaries.map(({ spec, earned, total }) => {
          const isSelected = tierFilter === spec.id;
          return (
            <button
              key={spec.id}
              type="button"
              onClick={() => setTierFilter(isSelected ? 'all' : spec.id)}
              className={`text-left p-3.5 rounded-[var(--aero-radius-xl)] border aero-transition aero-focus-ring cursor-pointer flex flex-col justify-between gap-2 ${
                isSelected
                  ? 'bg-[var(--aero-info-soft)] border-[var(--aero-info-border)] shadow-[var(--aero-shadow-sm)]'
                  : 'bg-[var(--aero-surface)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-[var(--aero-radius-full)] border text-[10px] font-semibold uppercase ${spec.badgeClasses}`}
                >
                  {spec.name}
                </span>
                <span className="font-mono tabular-nums text-xs font-bold text-[var(--aero-text-primary)]">
                  {earned}/{total}
                </span>
              </div>
              <div className="text-[11px] text-[var(--aero-text-muted)] line-clamp-2">
                {spec.tagline}
              </div>
            </button>
          );
        })}
      </div>

      {/* Integrity Notice */}
      <AeroPanel variant="subtle" padding="compact" className="flex items-start gap-2.5 text-xs text-[var(--aero-text-secondary)]">
        <ShieldCheck
          className="w-4 h-4 text-[var(--aero-accent-text)] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <span>
          Certificates are issued strictly from verified learning achievements with unique, persistent Certificate IDs. AeroLearn certificates recognise digital academy milestones and are not aviation regulatory licences.
        </span>
      </AeroPanel>

      {pdfNotice && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-[var(--aero-radius-lg)] border text-xs font-medium ${
            pdfNotice.tone === 'success'
              ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)] text-[var(--aero-success-text)]'
              : 'bg-[var(--aero-error-soft)] border-[var(--aero-error-border)] text-[var(--aero-error-text)]'
          }`}
        >
          {pdfNotice.message}
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <AeroPanel padding="compact" className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="w-full lg:max-w-xs">
          <AeroInput
            aria-label="Search certificates"
            placeholder="Search by title, tier, or Certificate ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="w-3.5 h-3.5" />}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs text-[var(--aero-text-muted)]">
            <Filter className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Status:</span>
          </div>
          <AeroTabs
            ariaLabel="Filter certificate status"
            value={statusFilter}
            onChange={setStatusFilter}
            items={[
              { id: 'all', label: 'All', count: catalog.length },
              { id: 'unlocked', label: 'Issued', count: unlockedCount },
              { id: 'locked', label: 'Locked', count: catalog.length - unlockedCount },
            ]}
          />
          {tierFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setTierFilter('all')}
              className="text-xs font-medium text-[var(--aero-accent-text)] hover:underline cursor-pointer px-2 py-1"
            >
              Clear {CERTIFICATE_TIER_SPECS[tierFilter].name} filter
            </button>
          )}
        </div>
      </AeroPanel>

      {/* Gallery Grid */}
      {filteredCatalog.length === 0 ? (
        <AeroEmptyState
          title="No matching certificates"
          description="Try clearing your search query or switching tier/status filters to view available AeroLearn certificates."
          icon={<Award className="w-6 h-6" />}
          action={
            <AeroButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearchTerm('');
                setTierFilter('all');
                setStatusFilter('all');
              }}
            >
              Reset Filters
            </AeroButton>
          }
        />
      ) : (
        <AeroStaggerGroup
          key={`${tierFilter}-${statusFilter}`}
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
        >
          {filteredCatalog.map((item) => (
            <AeroStaggerItem key={item.achievement.id} className="h-full">
              <CertificateCard
                item={item}
                onPreview={(selected) => {
                  aeroAudio.playUiSound('certificate');
                  setPreviewItem(selected);
                }}
                onDownloadPdf={handleDownloadPdf}
                downloadingId={downloadingId}
              />
            </AeroStaggerItem>
          ))}
        </AeroStaggerGroup>
      )}

      <CertificatePreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onOpenVerificationPreview={onOpenVerificationPreview}
      />
    </div>
  );
};
