import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { UserProfile } from '../types/aerolearn';
import {
  CertificateCatalogItem,
  CertificateTier,
  CertificateTierSpec,
  IssuedCertificateRecord,
  PublicCertificateLookupResult,
  UserCertificateRegistry,
} from '../types/certificates';
import { AchievementStatus } from '../types/gamification';

export const ISSUING_ORGANISATION = 'AeroLearn — Aircraft Engineering Academy';
const REGISTRY_STORAGE_PREFIX = 'aerolearn_certificates_v1_';
export const CERTIFICATE_ID_REGEX = /^AERO-(BRZ|SLV|GLD|PLT|DMD)-[A-Z0-9]{4}-[A-F0-9]{12}$/;

export function normalizeCertificateId(certificateId: string): string {
  return certificateId.trim().toUpperCase();
}

export function isValidCertificateIdFormat(certificateId: string): boolean {
  return CERTIFICATE_ID_REGEX.test(normalizeCertificateId(certificateId));
}

export function isValidCertificateTier(tier: unknown): tier is CertificateTier {
  return (
    typeof tier === 'string' &&
    Object.prototype.hasOwnProperty.call(CERTIFICATE_TIER_SPECS, tier)
  );
}

export function validateIssuedCertificateRecord(
  rec: unknown,
  expectedUid?: string
): IssuedCertificateRecord | null {
  if (!rec || typeof rec !== 'object') return null;
  const candidate = rec as Partial<IssuedCertificateRecord>;
  if (
    typeof candidate.certificateId !== 'string' ||
    typeof candidate.achievementId !== 'string' ||
    typeof candidate.userId !== 'string' ||
    typeof candidate.issuedAt !== 'string' ||
    !isValidCertificateTier(candidate.tier)
  ) {
    return null;
  }

  const normalizedId = normalizeCertificateId(candidate.certificateId);
  if (!normalizedId) return null;
  if (expectedUid && candidate.userId !== expectedUid) return null;

  return {
    ...(candidate as IssuedCertificateRecord),
    certificateId: normalizedId,
  };
}

export const CERTIFICATE_TIER_ORDER: CertificateTier[] = [
  'bronze',
  'silver',
  'gold',
  'platinum',
  'diamond',
];

export const CERTIFICATE_TIER_SPECS: Record<CertificateTier, CertificateTierSpec> = {
  bronze: {
    id: 'bronze',
    name: 'Bronze',
    code: 'BRZ',
    rankOrder: 1,
    tagline: 'Foundational Aviation Readiness',
    badgeClasses:
      'bg-[#FEF3C7] text-[#78350F] border-[#F59E0B] dark:bg-amber-900/35 dark:text-[#FCD34D] dark:border-amber-500/45',
    cardBorderClasses: 'border-[#F59E0B]/60 dark:border-amber-500/40',
    crestBgClasses:
      'bg-gradient-to-br from-[#B45309] to-[#78350F] text-white border-[#FCD34D]/50',
    previewAccentHex: '#B45309',
    pdfPrimaryRgb: [146, 64, 14],
    pdfAccentRgb: [217, 119, 6],
    pdfTintRgb: [255, 251, 235],
  },
  silver: {
    id: 'silver',
    name: 'Silver',
    code: 'SLV',
    rankOrder: 2,
    tagline: 'Applied Engineering Proficiency',
    badgeClasses:
      'bg-[#F1F5F9] text-[#1E293B] border-[#94A3B8] dark:bg-slate-700/40 dark:text-[#E2E8F0] dark:border-slate-400/45',
    cardBorderClasses: 'border-[#94A3B8]/80 dark:border-slate-400/40',
    crestBgClasses:
      'bg-gradient-to-br from-[#64748B] to-[#334155] text-white border-[#CBD5E1]/60',
    previewAccentHex: '#475569',
    pdfPrimaryRgb: [51, 65, 85],
    pdfAccentRgb: [100, 116, 139],
    pdfTintRgb: [248, 250, 252],
  },
  gold: {
    id: 'gold',
    name: 'Gold',
    code: 'GLD',
    rankOrder: 3,
    tagline: 'Senior Academy Distinction',
    badgeClasses:
      'bg-[#FEF9C3] text-[#713F12] border-[#EAB308] dark:bg-yellow-500/20 dark:text-[#FDE047] dark:border-yellow-400/50',
    cardBorderClasses: 'border-[#EAB308]/80 dark:border-yellow-400/45',
    crestBgClasses:
      'bg-gradient-to-br from-[#CA8A04] to-[#854D0E] text-white border-[#FDE047]/60',
    previewAccentHex: '#CA8A04',
    pdfPrimaryRgb: [133, 77, 14],
    pdfAccentRgb: [202, 138, 4],
    pdfTintRgb: [254, 252, 232],
  },
  platinum: {
    id: 'platinum',
    name: 'Platinum',
    code: 'PLT',
    rankOrder: 4,
    tagline: 'High-Precision Technical Excellence',
    badgeClasses:
      'bg-[#E0F2FE] text-[#075985] border-[#38BDF8] dark:bg-sky-500/20 dark:text-[#7DD3FC] dark:border-sky-400/50',
    cardBorderClasses: 'border-[#0284C7]/70 dark:border-sky-400/45',
    crestBgClasses:
      'bg-gradient-to-br from-[#0284C7] to-[#0B192C] text-white border-[#7DD3FC]/60',
    previewAccentHex: '#0284C7',
    pdfPrimaryRgb: [7, 89, 133],
    pdfAccentRgb: [2, 132, 199],
    pdfTintRgb: [240, 249, 255],
  },
  diamond: {
    id: 'diamond',
    name: 'Diamond',
    code: 'DMD',
    rankOrder: 5,
    tagline: 'Apex Aerospace Fellowship Recognition',
    badgeClasses:
      'bg-[#CFFAFE] text-[#155E75] border-[#06B6D4] dark:bg-cyan-500/20 dark:text-[#67E8F9] dark:border-cyan-400/55',
    cardBorderClasses: 'border-[#06B6D4]/80 dark:border-cyan-400/50',
    crestBgClasses:
      'bg-gradient-to-br from-[#0891B2] via-[#0B192C] to-[#0E7490] text-white border-[#67E8F9]/65',
    previewAccentHex: '#0891B2',
    pdfPrimaryRgb: [14, 116, 144],
    pdfAccentRgb: [6, 182, 212],
    pdfTintRgb: [236, 254, 255],
  },
};

export function createEmptyCertificateRegistry(): UserCertificateRegistry {
  return {
    recordsByAchievementId: {},
    usedCertificateIds: [],
  };
}

export function loadCertificateRegistry(uid: string): UserCertificateRegistry {
  if (typeof window === 'undefined' || !uid) return createEmptyCertificateRegistry();
  try {
    const raw = window.localStorage.getItem(`${REGISTRY_STORAGE_PREFIX}${uid}`);
    if (!raw) return createEmptyCertificateRegistry();
    const parsed = JSON.parse(raw) as Partial<UserCertificateRegistry>;
    const recordsByAchievementId: Record<string, IssuedCertificateRecord> = {};
    const claimedIds = new Set<string>();
    const usedSet = new Set<string>(
      Array.isArray(parsed.usedCertificateIds)
        ? parsed.usedCertificateIds
            .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
            .map((id) => normalizeCertificateId(id))
        : []
    );

    if (parsed.recordsByAchievementId && typeof parsed.recordsByAchievementId === 'object') {
      for (const [achId, rec] of Object.entries(parsed.recordsByAchievementId)) {
        const validated = validateIssuedCertificateRecord(rec, uid);
        if (!validated || validated.achievementId !== achId) continue;
        if (claimedIds.has(validated.certificateId)) continue;
        claimedIds.add(validated.certificateId);
        recordsByAchievementId[achId] = validated;
        usedSet.add(validated.certificateId);
      }
    }

    return {
      recordsByAchievementId,
      usedCertificateIds: Array.from(usedSet),
    };
  } catch {
    return createEmptyCertificateRegistry();
  }
}

export function saveCertificateRegistry(uid: string, registry: UserCertificateRegistry): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(`${REGISTRY_STORAGE_PREFIX}${uid}`, JSON.stringify(registry));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function getRandomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export function generateUniqueCertificateId(
  tier: CertificateTier,
  achievementId: string,
  usedIds: Set<string>
): string {
  const tierCode = CERTIFICATE_TIER_SPECS[tier].code;
  const achCode = achievementId
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, 4)
    .toUpperCase()
    .padEnd(4, 'X');

  let candidate = '';
  let attempts = 0;
  do {
    const suffix = getRandomHex(6); // 12 uppercase hex chars (48 bits entropy)
    candidate = `AERO-${tierCode}-${achCode}-${suffix}`;
    attempts += 1;
  } while (usedIds.has(candidate) && attempts < 20);

  return candidate;
}

export function buildCertificateVerificationUrl(certificateId: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://aerolearn-aircraft-engineering-academy.ai.studio';
  return `${origin}/?verifyCert=${encodeURIComponent(certificateId)}`;
}

/**
 * Reconciles Phase 5 verified achievement unlocks with persistent Phase 6 digital certificate records.
 * - Never issues certificates for locked achievements.
 * - Never duplicates or regenerates an already-issued Certificate ID or issue date.
 */
export function reconcileIssuedCertificates(params: {
  profile: UserProfile;
  achievements: AchievementStatus[];
  registry: UserCertificateRegistry;
  now?: Date;
}): {
  nextRegistry: UserCertificateRegistry;
  newlyIssued: IssuedCertificateRecord[];
  catalog: CertificateCatalogItem[];
  changed: boolean;
} {
  const { profile, achievements, registry, now = new Date() } = params;
  const usedIds = new Set<string>(
    registry.usedCertificateIds
      .filter((id) => typeof id === 'string' && id.trim().length > 0)
      .map((id) => normalizeCertificateId(id))
  );
  const nextRecords: Record<string, IssuedCertificateRecord> = {};
  const claimedIds = new Set<string>();
  let changed = false;

  for (const [achId, rawRec] of Object.entries(registry.recordsByAchievementId)) {
    const validated = validateIssuedCertificateRecord(rawRec, profile.uid);
    if (!validated || validated.achievementId !== achId || claimedIds.has(validated.certificateId)) {
      changed = true;
      continue;
    }
    claimedIds.add(validated.certificateId);
    usedIds.add(validated.certificateId);
    nextRecords[achId] = validated;
  }

  const newlyIssued: IssuedCertificateRecord[] = [];

  for (const ach of achievements) {
    if (!ach.unlocked) continue;
    const existing = nextRecords[ach.id];
    if (existing && existing.userId === profile.uid && isValidCertificateTier(existing.tier)) {
      usedIds.add(existing.certificateId);
      continue;
    }

    const tier: CertificateTier = isValidCertificateTier(ach.tier) ? ach.tier : 'bronze';
    const certificateId = generateUniqueCertificateId(tier, ach.id, usedIds);
    usedIds.add(certificateId);
    claimedIds.add(certificateId);

    const record: IssuedCertificateRecord = {
      certificateId,
      achievementId: ach.id,
      userId: profile.uid,
      recipientName: profile.fullName,
      course: profile.course,
      university: profile.university,
      title: ach.title,
      description: ach.description,
      category: ach.category,
      tier,
      requirementLabel: ach.requirementLabel,
      issuedAt: ach.unlockedAt || now.toISOString(),
    };

    nextRecords[ach.id] = record;
    newlyIssued.push(record);
    changed = true;
  }

  const nextRegistry: UserCertificateRegistry = changed
    ? {
        recordsByAchievementId: nextRecords,
        usedCertificateIds: Array.from(usedIds),
      }
    : registry;

  const catalog: CertificateCatalogItem[] = achievements.map((ach) => {
    const tierSpec = CERTIFICATE_TIER_SPECS[ach.tier];
    const issuedRecord = ach.unlocked ? nextRecords[ach.id] ?? null : null;
    const verificationUrl = issuedRecord
      ? buildCertificateVerificationUrl(issuedRecord.certificateId)
      : null;

    return {
      achievement: ach,
      tierSpec,
      unlocked: Boolean(ach.unlocked && issuedRecord),
      issuedRecord,
      verificationUrl,
      verificationStatus:
        ach.unlocked && issuedRecord ? 'local_session_verified' : 'locked',
    };
  });

  return {
    nextRegistry,
    newlyIssued,
    catalog,
    changed,
  };
}

export async function generateCertificateQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    width: 280,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0B192C',
      light: '#FFFFFF',
    },
  });
}

export function formatCertificateDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Issued';
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function buildCertificatePdfFilename(record: IssuedCertificateRecord): string {
  const safeTier: CertificateTier = isValidCertificateTier(record.tier) ? record.tier : 'bronze';
  const tierName = CERTIFICATE_TIER_SPECS[safeTier].name;
  const cleanTitle = record.title
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'Credential';
  return `AeroLearn_${tierName}_${cleanTitle}_${normalizeCertificateId(record.certificateId)}.pdf`;
}

export async function createCertificatePdfDocument(
  record: IssuedCertificateRecord,
  verificationUrl: string
): Promise<jsPDF> {
  const safeTier: CertificateTier = isValidCertificateTier(record.tier) ? record.tier : 'bronze';
  const tierSpec = CERTIFICATE_TIER_SPECS[safeTier];
  const qrDataUrl = await generateCertificateQrDataUrl(verificationUrl);

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth(); // 297mm
  const pageH = doc.internal.pageSize.getHeight(); // 210mm
  const [pR, pG, pB] = tierSpec.pdfPrimaryRgb;
  const [aR, aG, aB] = tierSpec.pdfAccentRgb;
  const [tR, tG, tB] = tierSpec.pdfTintRgb;

  // Background paper base
  doc.setFillColor(252, 253, 255);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Top & Bottom Aviation Navy + Tier accent bands
  doc.setFillColor(11, 25, 44);
  doc.rect(0, 0, pageW, 18, 'F');
  doc.setFillColor(aR, aG, aB);
  doc.rect(0, 18, pageW, 2.2, 'F');

  // Inner credential border frame
  doc.setDrawColor(pR, pG, pB);
  doc.setLineWidth(1.1);
  doc.rect(10, 26, pageW - 20, pageH - 36);
  doc.setDrawColor(aR, aG, aB);
  doc.setLineWidth(0.35);
  doc.rect(13, 29, pageW - 26, pageH - 42);

  // Subtle corner aviation bracket marks
  doc.setDrawColor(11, 25, 44);
  doc.setLineWidth(0.8);
  const corners: [number, number, number, number][] = [
    [10, 26, 1, 1],
    [pageW - 10, 26, -1, 1],
    [10, pageH - 10, 1, -1],
    [pageW - 10, pageH - 10, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    doc.line(cx, cy, cx + dx * 9, cy);
    doc.line(cx, cy, cx, cy + dy * 9);
  }

  // Header brand text
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.text('AEROLEARN — AIRCRAFT ENGINEERING ACADEMY', 16, 11.5);

  doc.setTextColor(125, 211, 252);
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.text(`ID: ${record.certificateId}`, pageW - 16, 11.5, { align: 'right' });

  // Tier Pill in Center Top
  doc.setFillColor(tR, tG, tB);
  doc.setDrawColor(aR, aG, aB);
  doc.setLineWidth(0.5);
  doc.roundedRect(pageW / 2 - 42, 36, 84, 9.5, 4.5, 4.5, 'FD');
  doc.setTextColor(pR, pG, pB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`${tierSpec.name.toUpperCase()} TIER CREDENTIAL`, pageW / 2, 42.3, {
    align: 'center',
  });

  // Main Title
  doc.setTextColor(11, 25, 44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('CERTIFICATE OF LEARNING ACHIEVEMENT', pageW / 2, 59, { align: 'center' });

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text('This digital credential is proudly presented to', pageW / 2, 70, {
    align: 'center',
  });

  // Recipient Name
  doc.setTextColor(11, 25, 44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(27);
  doc.text(record.recipientName, pageW / 2, 84, { align: 'center' });

  // Underline beneath recipient name
  doc.setDrawColor(aR, aG, aB);
  doc.setLineWidth(0.7);
  doc.line(pageW / 2 - 68, 88.5, pageW / 2 + 68, 88.5);

  // Academic Programme / Institution line
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const instShort = record.university.split('—')[0].trim();
  const progLine = `${record.course} · ${instShort}`;
  doc.text(progLine.slice(0, 95), pageW / 2, 95.5, { align: 'center' });

  // Achievement Title
  doc.setTextColor(pR, pG, pB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(record.title, pageW / 2, 111, { align: 'center' });

  // Achievement Description
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  const descLines = doc.splitTextToSize(
    `${record.description} (${record.requirementLabel}).`,
    190
  );
  doc.text(descLines, pageW / 2, 120, { align: 'center' });

  // Recognition Statement
  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.text(
    'This certificate recognises a verified AeroLearn digital engineering learning achievement and is issued for academic & portfolio records only (not a regulatory aviation licence).',
    pageW / 2,
    136,
    { align: 'center', maxWidth: 220 }
  );

  // Divider above footer metadata
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.line(24, 148, pageW - 24, 148);

  // Left Footer Metadata Block
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ISSUING ORGANISATION', 24, 157);
  doc.setTextColor(11, 25, 44);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(ISSUING_ORGANISATION, 24, 163);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ISSUE DATE', 24, 173);
  doc.setTextColor(11, 25, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(formatCertificateDate(record.issuedAt), 24, 179);

  // Center Footer Certificate ID Block
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('CERTIFICATE ID', 112, 157);
  doc.setTextColor(11, 25, 44);
  doc.setFont('courier', 'bold');
  doc.setFontSize(10.5);
  doc.text(record.certificateId, 112, 163);

  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('CREDENTIAL TIER', 112, 173);
  doc.setTextColor(pR, pG, pB);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`${tierSpec.name} Tier (${tierSpec.tagline})`, 112, 179);

  // Right Footer QR Verification Block
  const qrSize = 32;
  const qrX = pageW - 24 - qrSize;
  const qrY = 152;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(qrX - 2, qrY - 2, qrSize + 4, qrSize + 4, 2, 2, 'FD');
  doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text('Scan to inspect certificate status', qrX + qrSize / 2, qrY + qrSize + 5.5, {
    align: 'center',
  });

  return doc;
}

export async function downloadCertificatePdf(
  record: IssuedCertificateRecord,
  verificationUrl: string
): Promise<string> {
  const doc = await createCertificatePdfDocument(record, verificationUrl);
  const filename = buildCertificatePdfFilename(record);
  doc.save(filename);
  return filename;
}

export async function buildCertificatePdfBlob(
  record: IssuedCertificateRecord,
  verificationUrl: string
): Promise<{ blob: Blob; filename: string }> {
  const doc = await createCertificatePdfDocument(record, verificationUrl);
  const filename = buildCertificatePdfFilename(record);
  const blob = doc.output('blob');
  return { blob, filename };
}

/**
 * Safely checks locally stored certificate registries in the current browser for a matching Certificate ID.
 * Returns strictly minimal non-PII credential fields (no emails, student IDs, or private study logs).
 */
export function findCertificateByIdAcrossLocalRegistries(
  certificateId: string
): PublicCertificateLookupResult {
  const cleanId = normalizeCertificateId(certificateId);
  if (!cleanId || typeof window === 'undefined') {
    return {
      found: false,
      source: 'none',
      certificateId: cleanId,
      issuingOrganisation: ISSUING_ORGANISATION,
    };
  }

  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(REGISTRY_STORAGE_PREFIX)) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as Partial<UserCertificateRegistry>;
      if (!parsed.recordsByAchievementId || typeof parsed.recordsByAchievementId !== 'object') continue;

      for (const rec of Object.values(parsed.recordsByAchievementId)) {
        const validated = validateIssuedCertificateRecord(rec);
        if (validated && validated.certificateId === cleanId) {
          return {
            found: true,
            source: 'local_session',
            certificateId: validated.certificateId,
            recipientName: validated.recipientName,
            title: validated.title,
            description: validated.description,
            tier: validated.tier,
            issuedAt: validated.issuedAt,
            issuingOrganisation: ISSUING_ORGANISATION,
            course: validated.course,
          };
        }
      }
    }
  } catch {
    // Ignore storage access issues
  }

  return {
    found: false,
    source: 'none',
    certificateId: cleanId,
    issuingOrganisation: ISSUING_ORGANISATION,
  };
}

export interface LocalCertificateVerificationOutcome {
  status: 'matched_local' | 'invalid_format' | 'not_found_local_pending_registry';
  normalizedId: string;
  record: PublicCertificateLookupResult | null;
}

export function verifyLocalCertificateLookup(params: {
  certificateId: string;
  activeCatalog?: CertificateCatalogItem[];
}): LocalCertificateVerificationOutcome {
  const normalizedId = normalizeCertificateId(params.certificateId || '');
  if (!normalizedId || !isValidCertificateIdFormat(normalizedId)) {
    return {
      status: 'invalid_format',
      normalizedId,
      record: null,
    };
  }

  const activeMatch = params.activeCatalog?.find(
    (c) =>
      c.issuedRecord &&
      normalizeCertificateId(c.issuedRecord.certificateId) === normalizedId &&
      isValidCertificateTier(c.issuedRecord.tier)
  );

  if (activeMatch?.issuedRecord) {
    return {
      status: 'matched_local',
      normalizedId,
      record: {
        found: true,
        source: 'local_session',
        certificateId: normalizeCertificateId(activeMatch.issuedRecord.certificateId),
        recipientName: activeMatch.issuedRecord.recipientName,
        title: activeMatch.issuedRecord.title,
        description: activeMatch.issuedRecord.description,
        tier: activeMatch.issuedRecord.tier,
        issuedAt: activeMatch.issuedRecord.issuedAt,
        course: activeMatch.issuedRecord.course,
        issuingOrganisation: ISSUING_ORGANISATION,
      },
    };
  }

  const localLookup = findCertificateByIdAcrossLocalRegistries(normalizedId);
  if (localLookup.found) {
    return {
      status: 'matched_local',
      normalizedId,
      record: localLookup,
    };
  }

  return {
    status: 'not_found_local_pending_registry',
    normalizedId,
    record: null,
  };
}
