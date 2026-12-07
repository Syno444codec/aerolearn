import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  CERTIFICATE_TIER_SPECS,
  formatCertificateDate,
  ISSUING_ORGANISATION,
  verifyLocalCertificateLookup,
} from '../../lib/certificates';
import { CertificateCatalogItem } from '../../types/certificates';
import { AeroButton, AeroPanel, AeroStatusBadge } from '../ui';

interface CertificateVerificationViewProps {
  certificateId: string;
  activeCatalog?: CertificateCatalogItem[];
  onClose: () => void;
}

export const CertificateVerificationView: React.FC<CertificateVerificationViewProps> = ({
  certificateId,
  activeCatalog,
  onClose,
}) => {
  const verification = verifyLocalCertificateLookup({
    certificateId,
    activeCatalog,
  });

  const resolved = verification.status === 'matched_local' ? verification.record : null;
  const tierSpec = resolved?.tier ? CERTIFICATE_TIER_SPECS[resolved.tier] : null;

  return (
    <div className="min-h-screen bg-[var(--aero-bg)] text-[var(--aero-text-primary)] p-4 sm:p-8 flex items-center justify-center">
      <div className="w-full max-w-2xl space-y-5">
        <AeroPanel variant="navy" padding="default" className="aero-blueprint-grid space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[var(--aero-radius-md)] bg-sky-500/20 border border-sky-400/50 flex items-center justify-center text-sky-300 shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-semibold text-sky-300 uppercase tracking-wider">
                  Credential Verification Portal
                </div>
                <h1 className="text-base sm:text-lg font-display font-bold text-white">
                  {ISSUING_ORGANISATION}
                </h1>
              </div>
            </div>

            <AeroButton
              variant="secondary"
              size="sm"
              onClick={onClose}
              leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            >
              Return to AeroLearn
            </AeroButton>
          </div>
        </AeroPanel>

        <AeroPanel padding="default" className="space-y-5">
          {resolved && tierSpec ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--aero-border)]">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2
                    className="w-6 h-6 text-[var(--aero-success-text)] shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="text-sm font-display font-bold text-[var(--aero-text-primary)]">
                      Local Session Credential Matched
                    </div>
                    <div className="text-xs text-[var(--aero-text-muted)]">
                      Record verified against the current device&apos;s issued AeroLearn registry
                    </div>
                  </div>
                </div>
                <AeroStatusBadge tone="info" label="Session Record" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Certificate ID</div>
                  <div className="font-mono tabular-nums font-bold text-[var(--aero-text-primary)] break-all">
                    {resolved.certificateId}
                  </div>
                </div>

                <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Recipient Name</div>
                  <div className="font-semibold text-[var(--aero-text-primary)]">
                    {resolved.recipientName}
                  </div>
                </div>

                <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Certificate Title</div>
                  <div className="font-semibold text-[var(--aero-text-primary)] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[var(--aero-highlight)] shrink-0" aria-hidden="true" />
                    {resolved.title}
                  </div>
                </div>

                <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Credential Tier</div>
                  <div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-[var(--aero-radius-full)] border text-xs font-semibold ${tierSpec.badgeClasses}`}
                    >
                      {tierSpec.name} Tier
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)] inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    Issue Date
                  </div>
                  <div className="font-mono tabular-nums font-medium text-[var(--aero-text-primary)]">
                    {resolved.issuedAt ? formatCertificateDate(resolved.issuedAt) : 'Issued'}
                  </div>
                </div>

                <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] space-y-1">
                  <div className="text-[var(--aero-text-muted)]">Issuing Organisation</div>
                  <div className="font-semibold text-[var(--aero-text-primary)]">
                    {resolved.issuingOrganisation}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-[var(--aero-radius-lg)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-xs text-[var(--aero-warning-text)] flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <div className="font-semibold">Public Registry Verification Notice</div>
                  <p className="leading-relaxed">
                    This certificate is currently confirmed from the local browser registry only. Cross-device public QR verification by external employers or reviewers requires owner approval to deploy the <span className="font-mono">certificateVerifications</span> Firestore collection and verification endpoint.
                  </p>
                </div>
              </div>
            </>
          ) : verification.status === 'invalid_format' ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 pb-4 border-b border-[var(--aero-border)]">
                <ShieldAlert
                  className="w-6 h-6 text-[var(--aero-danger-text)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <div className="text-sm font-display font-bold text-[var(--aero-text-primary)]">
                    Invalid Certificate ID Format
                  </div>
                  <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                    The supplied credential identifier{' '}
                    <span className="font-mono tabular-nums font-semibold text-[var(--aero-text-primary)]">
                      {certificateId || 'Empty'}
                    </span>{' '}
                    does not match the issued AeroLearn credential pattern (<span className="font-mono">AERO-TIER-CODE-12HEX</span>).
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start gap-3 pb-4 border-b border-[var(--aero-border)]">
                <ShieldAlert
                  className="w-6 h-6 text-[var(--aero-warning-text)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <div className="text-sm font-display font-bold text-[var(--aero-text-primary)]">
                    Public Cross-Device Verification Pending Backend Registry Approval
                  </div>
                  <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                    Certificate ID{' '}
                    <span className="font-mono tabular-nums font-semibold text-[var(--aero-text-primary)]">
                      {verification.normalizedId || 'Unknown'}
                    </span>{' '}
                    was not found in this device&apos;s local AeroLearn session registry.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-xs text-[var(--aero-text-secondary)] space-y-2 leading-relaxed">
                <div className="font-semibold text-[var(--aero-text-primary)]">
                  Why external verification cannot confirm this ID yet:
                </div>
                <p>
                  To protect student privacy, production Firestore security rules block unauthenticated queries across <span className="font-mono">users</span>, <span className="font-mono">quizAttempts</span>, and private records. A dedicated <span className="font-mono">certificateVerifications</span> collection and backend lookup route are proposed for owner approval so external QR scans can verify certificate validity without exposing private student data.
                </p>
              </div>
            </div>
          )}
        </AeroPanel>
      </div>
    </div>
  );
};
