/**
 * AEROLEARN — Master Design System Token Registry
 * Multi-theme aviation visual identity: Warm Pearl, Graphite Charcoal,
 * Sky Turquoise, Academic Emerald, Arena Violet, Signal Amber, Exhibition Copper,
 * and Champagne Gold — preserving clean 60-30-10 clarity in Light and Dark modes.
 */

export type AeroThemeMode = 'light' | 'dark' | 'system';

export type AeroSectionThemeId =
  | 'dashboard'
  | 'hangar'
  | 'explorer'
  | 'notes'
  | 'quiz'
  | 'activities'
  | 'achievements'
  | 'leaderboard'
  | 'profile'
  | 'community'
  | 'settings';

export const AERO_THEME_STORAGE_KEY = 'aerolearn_theme_mode';

export const AERO_SECTION_THEME_BACKDROPS: Record<
  AeroSectionThemeId,
  {
    photoUrl: string;
    alt: string;
    accentHex: string;
    label: string;
  }
> = {
  dashboard: {
    photoUrl: '/assets/aircraft/airbus-a350/photo.jpg',
    alt: 'Airbus A350 widebody flight deck & airframe showcase',
    accentHex: '#0284C7',
    label: 'Flight Deck',
  },
  hangar: {
    photoUrl: '/assets/aircraft/lockheed-c130/photo.jpg',
    alt: 'Lockheed C-130 Hercules heavy airframe exhibition',
    accentHex: '#B45309',
    label: 'Exhibition Hangar',
  },
  explorer: {
    photoUrl: '/assets/aircraft/lockheed-f16/photo.jpg',
    alt: 'F-16 aerodynamic silhouette & 360° telemetry stage',
    accentHex: '#06B6D4',
    label: '360° Airframe Studio',
  },
  notes: {
    photoUrl: '/assets/aircraft/cessna-172/photo.jpg',
    alt: 'Cessna 172 training aircraft academic study banner',
    accentHex: '#059669',
    label: 'Academic Curriculum',
  },
  quiz: {
    photoUrl: '/assets/aircraft/boeing-787/photo.jpg',
    alt: 'Boeing 787 Dreamliner composite systems assessment arena',
    accentHex: '#7C3AED',
    label: 'Assessment Arena',
  },
  activities: {
    photoUrl: '/assets/aircraft/boeing-fa18/photo.jpg',
    alt: 'F/A-18 turbine maintenance and propulsion bay',
    accentHex: '#EA580C',
    label: 'Propulsion & Bay',
  },
  achievements: {
    photoUrl: '/assets/aircraft/boeing-747/photo.jpg',
    alt: 'Boeing 747 Queen of the Skies distinction showcase',
    accentHex: '#CA8A04',
    label: 'Honours & Credentials',
  },
  leaderboard: {
    photoUrl: '/assets/aircraft/airbus-a320/photo.jpg',
    alt: 'Airbus A320 fleet cohort ranking climb',
    accentHex: '#0D9488',
    label: 'Cohort Rankings',
  },
  profile: {
    photoUrl: '/assets/aircraft/airbus-a380/photo.jpg',
    alt: 'Airbus A380 long-range engineering career telemetry',
    accentHex: '#0369A1',
    label: 'Student Telemetry',
  },
  community: {
    photoUrl: '/assets/aircraft/boeing-737/photo.jpg',
    alt: 'Boeing 737 inter-campus engineering network',
    accentHex: '#6366F1',
    label: 'Campus Network',
  },
  settings: {
    photoUrl: '/assets/aircraft/beechcraft-king-air/photo.jpg',
    alt: 'Beechcraft King Air turboprop instrument workspace',
    accentHex: '#475569',
    label: 'Workspace Controls',
  },
};

export const AERO_PALETTE = {
  brand: {
    navy950: '#090D16',
    navy900: '#101624',
    navy800: '#172033',
    navy700: '#212D45',
    aerospaceBlue600: '#0284C7',
    aerospaceBlue500: '#0EA5E9',
    electricCyan500: '#06B6D4',
    electricCyan400: '#22D3EE',
    amberHighlight600: '#D97706',
    amberHighlight500: '#F59E0B',
    emerald600: '#059669',
    violet600: '#7C3AED',
    copper600: '#B45309',
  },
  neutrals: {
    titanium50: '#FAF9F5',
    titanium100: '#F3F2EC',
    titanium200: '#E5E3DA',
    titanium300: '#CBC8BC',
    silver400: '#94A3B8',
    silver500: '#64748B',
    slate700: '#334155',
    slate900: '#0F172A',
  },
  semantic: {
    success: '#059669',
    warning: '#D97706',
    error: '#DC2626',
    info: '#0284C7',
  },
  tiers: {
    bronze: { primary: '#B45309', accent: '#F59E0B', surface: '#FFFBEB', text: '#78350F' },
    silver: { primary: '#475569', accent: '#94A3B8', surface: '#F8FAFC', text: '#1E293B' },
    gold: { primary: '#B45309', accent: '#FBBF24', surface: '#FEFCE8', text: '#713F12' },
    platinum: { primary: '#0369A1', accent: '#38BDF8', surface: '#F0F9FF', text: '#0C4A6E' },
    diamond: { primary: '#0E7490', accent: '#22D3EE', surface: '#ECFEFF', text: '#164E63' },
  },
} as const;

export const AERO_TYPOGRAPHY = {
  families: {
    display: 'var(--font-display)',
    sans: 'var(--font-sans)',
    mono: 'var(--font-mono)',
  },
  roles: {
    display: 'aero-display',
    pageTitle: 'aero-page-title',
    sectionTitle: 'aero-section-title',
    body: 'aero-body',
    support: 'aero-support',
    label: 'aero-label',
    data: 'aero-data',
  },
} as const;

export const AERO_MOTION = {
  durations: {
    fastMs: 120,
    normalMs: 180,
    slowMs: 280,
  },
  easings: {
    settle: [0.16, 1, 0.3, 1] as const,
    standard: [0.4, 0, 0.2, 1] as const,
  },
  transitions: {
    interactive: { duration: 0.16, ease: [0.16, 1, 0.3, 1] as const },
    panelEnter: { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const },
    modalEnter: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
  },
} as const;

export const AERO_LAYOUT = {
  maxContentWidthPx: 1440,
  desktopSidebarWidthPx: 256,
  mobileBottomNavHeightPx: 64,
  breakpoints: {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
  },
} as const;

export function resolveAeroTheme(mode: AeroThemeMode): 'light' | 'dark' {
  if (mode === 'system' && typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return mode === 'dark' ? 'dark' : 'light';
}

export function applyAeroTheme(mode: AeroThemeMode): void {
  if (typeof document === 'undefined') return;
  const resolved = resolveAeroTheme(mode);
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  try {
    localStorage.setItem(AERO_THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getStoredAeroTheme(): AeroThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const raw = localStorage.getItem(AERO_THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}
