import { AchievementCategory, AchievementStatus } from './gamification';

export type CertificateTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export interface CertificateTierSpec {
  id: CertificateTier;
  name: string;
  code: string;
  rankOrder: number;
  tagline: string;
  badgeClasses: string;
  cardBorderClasses: string;
  crestBgClasses: string;
  previewAccentHex: string;
  pdfPrimaryRgb: [number, number, number];
  pdfAccentRgb: [number, number, number];
  pdfTintRgb: [number, number, number];
}

export type CertificateVerificationStatus =
  | 'local_session_verified'
  | 'public_registry_pending_approval'
  | 'locked';

export interface IssuedCertificateRecord {
  certificateId: string;
  achievementId: string;
  userId: string;
  recipientName: string;
  course: string;
  university: string;
  title: string;
  description: string;
  category: AchievementCategory;
  tier: CertificateTier;
  requirementLabel: string;
  issuedAt: string;
}

export interface CertificateCatalogItem {
  achievement: AchievementStatus;
  tierSpec: CertificateTierSpec;
  unlocked: boolean;
  issuedRecord: IssuedCertificateRecord | null;
  verificationUrl: string | null;
  verificationStatus: CertificateVerificationStatus;
}

export interface UserCertificateRegistry {
  recordsByAchievementId: Record<string, IssuedCertificateRecord>;
  usedCertificateIds: string[];
}

export interface PublicCertificateLookupResult {
  found: boolean;
  source: 'local_session' | 'none';
  certificateId: string;
  recipientName?: string;
  title?: string;
  description?: string;
  tier?: CertificateTier;
  issuedAt?: string;
  issuingOrganisation: string;
  course?: string;
}
