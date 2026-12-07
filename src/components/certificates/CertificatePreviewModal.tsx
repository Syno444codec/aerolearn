import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Download,
  FileText,
  Info,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  buildCertificatePdfBlob,
  downloadCertificatePdf,
  formatCertificateDate,
  generateCertificateQrDataUrl,
  ISSUING_ORGANISATION,
} from '../../lib/certificates';
import { CertificateCatalogItem } from '../../types/certificates';
import {
  AERO_MOTION,
  AeroButton,
  AeroModal,
  AeroStatusBadge,
} from '../ui';

interface CertificatePreviewModalProps {
  item: CertificateCatalogItem | null;
  onClose: () => void;
  onOpenVerificationPreview?: (certificateId: string) => void;
}

export const CertificatePreviewModal: React.FC<CertificatePreviewModalProps> = ({
  item,
  onClose,
  onOpenVerificationPreview,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [shareBusy, setShareBusy] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const record = item?.issuedRecord ?? null;
  const verificationUrl = item?.verificationUrl ?? null;
  const tierSpec = item?.tierSpec ?? null;

  useEffect(() => {
    setFeedback(null);
    setCopiedLink(false);
    if (!verificationUrl) {
      setQrDataUrl(null);
      return;
    }
    let active = true;
    generateCertificateQrDataUrl(verificationUrl)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [verificationUrl]);

  const handleDownloadPdf = async () => {
    if (!record || !verificationUrl) return;
    setPdfBusy(true);
    setFeedback(null);
    try {
      const filename = await downloadCertificatePdf(record, verificationUrl);
      setFeedback({
        tone: 'success',
        text: `PDF downloaded: ${filename}`,
      });
    } catch (err) {
      setFeedback({
        tone: 'error',
        text:
          err instanceof Error
            ? `PDF export failed: ${err.message}`
            : 'Could not generate PDF certificate. Please try again.',
      });
    } finally {
      setPdfBusy(false);
    }
  };

  const handleCopyLink = async () => {
    if (!verificationUrl) return;
    setFeedback(null);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('Clipboard API unavailable in this browser context.');
      }
      await navigator.clipboard.writeText(verificationUrl);
      setCopiedLink(true);
      setFeedback({
        tone: 'success',
        text: 'Verification link copied to clipboard.',
      });
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch (err) {
      setFeedback({
        tone: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Failed to copy verification link.',
      });
    }
  };

  const handleNativeShare = async () => {
    if (!record || !verificationUrl || !tierSpec) return;
    setShareBusy(true);
    setFeedback(null);
    try {
      if (typeof navigator.share !== 'function') {
        setFeedback({
          tone: 'info',
          text: 'Native device sharing is unavailable on this browser. Use Copy Link or Download PDF.',
        });
        return;
      }
      await navigator.share({
        title: `AeroLearn ${tierSpec.name} Certificate — ${record.title}`,
        text: `${record.recipientName} earned the ${record.title} (${tierSpec.name} Tier) digital credential on AeroLearn (${record.certificateId}).`,
        url: verificationUrl,
      });
      setFeedback({
        tone: 'success',
        text: 'Certificate link shared successfully.',
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setFeedback(null);
      } else {
        setFeedback({
          tone: 'error',
          text:
            err instanceof Error
              ? `Sharing failed: ${err.message}`
              : 'Unable to share certificate on this device.',
        });
      }
    } finally {
      setShareBusy(false);
    }
  };

  const handleSharePdf = async () => {
    if (!record || !verificationUrl || !tierSpec) return;
    setShareBusy(true);
    setFeedback(null);
    try {
      if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
        setFeedback({
          tone: 'info',
          text: 'Sharing PDF files directly is not supported by this browser. Download the PDF or use Copy Link instead.',
        });
        return;
      }

      const { blob, filename } = await buildCertificatePdfBlob(record, verificationUrl);
      const pdfFile = new File([blob], filename, { type: 'application/pdf' });

      if (!navigator.canShare({ files: [pdfFile] })) {
        setFeedback({
          tone: 'info',
          text: 'Your device supports sharing links but not PDF file attachments. Please download the PDF directly.',
        });
        return;
      }

      await navigator.share({
        files: [pdfFile],
        title: `AeroLearn ${tierSpec.name} Certificate — ${record.title}`,
        text: `Digital achievement certificate (${record.certificateId}) from ${ISSUING_ORGANISATION}.`,
      });
      setFeedback({
        tone: 'success',
        text: 'Certificate PDF shared successfully.',
      });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setFeedback(null);
      } else {
        setFeedback({
          tone: 'error',
          text:
            err instanceof Error
              ? `PDF sharing failed: ${err.message}`
              : 'Unable to share certificate PDF.',
        });
      }
    } finally {
      setShareBusy(false);
    }
  };

  return (
    <AeroModal
      open={Boolean(item && record && tierSpec)}
      onClose={onClose}
      title={record ? `${record.title} — Digital Certificate` : 'Certificate Preview'}
      description={
        record && tierSpec
          ? `${tierSpec.name} Tier Credential · ID: ${record.certificateId}`
          : undefined
      }
      size="xl"
      footer={
        record && (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={handleCopyLink}
                leftIcon={
                  copiedLink ? (
                    <Check className="w-3.5 h-3.5 text-[var(--aero-success-text)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )
                }
              >
                {copiedLink ? 'Copied' : 'Copy Link'}
              </AeroButton>
              <AeroButton
                variant="secondary"
                size="sm"
                disabled={shareBusy}
                onClick={handleNativeShare}
                leftIcon={<Share2 className="w-3.5 h-3.5" />}
              >
                Share Link
              </AeroButton>
              <AeroButton
                variant="secondary"
                size="sm"
                disabled={shareBusy}
                onClick={handleSharePdf}
                leftIcon={<FileText className="w-3.5 h-3.5" />}
              >
                Share PDF
              </AeroButton>
            </div>

            <div className="flex items-center gap-2">
              {onOpenVerificationPreview && (
                <AeroButton
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onOpenVerificationPreview(record.certificateId);
                  }}
                  leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
                >
                  Open Verification View
                </AeroButton>
              )}
              <AeroButton
                variant="accent"
                size="sm"
                disabled={pdfBusy}
                onClick={handleDownloadPdf}
                leftIcon={<Download className="w-3.5 h-3.5" />}
              >
                {pdfBusy ? 'Generating PDF...' : 'Download PDF'}
              </AeroButton>
            </div>
          </div>
        )
      }
    >
      {item && record && tierSpec && (
        <div className="space-y-4">
          {feedback && (
            <div
              role="status"
              className={`px-3.5 py-2.5 rounded-[var(--aero-radius-md)] border text-xs font-medium flex items-center gap-2 ${
                feedback.tone === 'success'
                  ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)] text-[var(--aero-success-text)]'
                  : feedback.tone === 'error'
                    ? 'bg-[var(--aero-error-soft)] border-[var(--aero-error-border)] text-[var(--aero-error-text)]'
                    : 'bg-[var(--aero-info-soft)] border-[var(--aero-info-border)] text-[var(--aero-info-text)]'
              }`}
            >
              <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Official Digital Certificate Sheet (Archival Light Document Surface for Print/Preview Fidelity) */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.24, ease: AERO_MOTION.easings.settle }}
            className="rounded-[var(--aero-radius-xl)] overflow-hidden bg-white text-[#0B192C] border-2 shadow-[var(--aero-shadow-lg)]"
            style={{ borderColor: tierSpec.previewAccentHex }}
          >
            {/* Top Navy & Tier Banner */}
            <div className="bg-[#0B192C] text-white px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-[var(--aero-radius-md)] border flex items-center justify-center shrink-0 ${tierSpec.crestBgClasses}`}
                >
                  <Award className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-display font-bold tracking-wide text-white">
                    {ISSUING_ORGANISATION}
                  </div>
                  <div className="text-[11px] text-sky-300">
                    Digital Learning Achievement Credential
                  </div>
                </div>
              </div>

              <div className="font-mono tabular-nums text-xs text-sky-200">
                {record.certificateId}
              </div>
            </div>
            <div
              className="h-1.5 w-full"
              style={{ backgroundColor: tierSpec.previewAccentHex }}
            />

            {/* Certificate Document Body */}
            <div className="p-5 sm:p-8 lg:p-10">
              <div
                className="border rounded-[var(--aero-radius-lg)] p-5 sm:p-8 text-center space-y-5"
                style={{ borderColor: `${tierSpec.previewAccentHex}55` }}
              >
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border"
                    style={{
                      color: tierSpec.previewAccentHex,
                      borderColor: `${tierSpec.previewAccentHex}66`,
                      backgroundColor: `${tierSpec.previewAccentHex}12`,
                    }}
                  >
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    {tierSpec.name} Tier · {tierSpec.tagline}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="text-xs uppercase tracking-[0.18em] font-semibold text-[#475569]">
                    Certificate of Achievement
                  </div>
                  <p className="text-xs sm:text-sm text-[#475569]">
                    This digital credential is awarded to
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#0B192C] tracking-tight">
                    {record.recipientName}
                  </h2>
                  <div
                    className="mx-auto w-48 h-0.5"
                    style={{ backgroundColor: tierSpec.previewAccentHex }}
                  />
                  <div className="text-xs text-[#475569] pt-1">
                    {record.course} · {record.university.split('—')[0].trim()}
                  </div>
                </div>

                <div className="max-w-xl mx-auto space-y-2 py-2">
                  <div
                    className="text-lg sm:text-xl font-display font-bold"
                    style={{ color: tierSpec.previewAccentHex }}
                  >
                    {record.title}
                  </div>
                  <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                    {record.description} ({record.requirementLabel}).
                  </p>
                </div>

                <p className="text-[11px] italic text-[#475569] max-w-2xl mx-auto border-t border-slate-200 pt-4">
                  This certificate recognises an AeroLearn digital learning achievement grounded in verified platform study records and does not represent an official aviation regulatory licence.
                </p>

                {/* Metadata + QR Verification Footer */}
                <div className="pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center text-left">
                  <div className="sm:col-span-4 space-y-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        Issuing Organisation
                      </div>
                      <div className="text-xs font-semibold text-[#0B192C]">
                        {ISSUING_ORGANISATION}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        Issue Date
                      </div>
                      <div className="text-xs font-mono tabular-nums text-[#0B192C]">
                        {formatCertificateDate(record.issuedAt)}
                      </div>
                    </div>
                  </div>

                  <div className="sm:col-span-5 space-y-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                        Unique Certificate ID
                      </div>
                      <div className="text-xs font-mono tabular-nums font-bold text-[#0B192C] break-all">
                        {record.certificateId}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <AeroStatusBadge
                        tone="info"
                        label="Session Verified (Public DB Pending Approval)"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-3 flex flex-col items-start sm:items-end justify-center gap-1">
                    {qrDataUrl ? (
                      <div className="p-1.5 rounded-[var(--aero-radius-md)] border border-slate-300 bg-white">
                        <img
                          src={qrDataUrl}
                          alt={`QR code for ${record.certificateId}`}
                          className="w-24 h-24 object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-24 h-24 rounded-[var(--aero-radius-md)] border border-slate-300 bg-slate-50 flex items-center justify-center text-[11px] text-[#64748B]">
                        Generating QR
                      </div>
                    )}
                    <span className="text-[10px] text-[#475569] sm:text-right">
                      QR Verification Code
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Honest QR Verification Scope Note */}
          <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs text-[var(--aero-text-secondary)] flex items-start gap-2.5">
            <ShieldCheck
              className="w-4 h-4 text-[var(--aero-accent-text)] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-0.5">
              <div className="font-semibold text-[var(--aero-text-primary)]">
                Verification Notice
              </div>
              <p className="leading-relaxed">
                Your QR code links directly to the AeroLearn verification view (<span className="font-mono text-[11px]">?verifyCert={record.certificateId}</span>). Cross-device public verification by third parties requires deploying the proposed <span className="font-mono text-[11px]">certificateVerifications</span> Firestore registry and public lookup endpoint, which awaits owner approval.
              </p>
            </div>
          </div>
        </div>
      )}
    </AeroModal>
  );
};
