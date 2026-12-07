import {
  AircraftCatalogEntry,
  AircraftCategory,
  AircraftLivery,
  LiveryCollectionId,
} from '../types/aircraft';

export interface LiveryCollectionMeta {
  id: LiveryCollectionId;
  label: string;
  shortLabel: string;
  description: string;
}

export const LIVERY_COLLECTIONS: readonly LiveryCollectionMeta[] = [
  {
    id: 'malaysian',
    label: 'Malaysian-Inspired',
    shortLabel: 'Malaysian',
    description:
      'Original heritage palettes inspired by Hibiscus crimson, Royal Songket gold, Langkawi turquoise, and Peninsular twilight skies.',
  },
  {
    id: 'international',
    label: 'International-Inspired',
    shortLabel: 'International',
    description:
      'Original global aviation aesthetics drawing from Alpine azure, Nordic fjord teal, Pacific cobalt, and Kyoto vermilion.',
  },
  {
    id: 'modern',
    label: 'Premium Modern',
    shortLabel: 'Modern',
    description:
      'High-contrast aerospace finishes combining titanium silver, stealth slate, sapphire metallic, and copper pinstripes.',
  },
  {
    id: 'aerolearn',
    label: 'AeroLearn Signature',
    shortLabel: 'AeroLearn',
    description:
      'Exclusive AeroLearn Academy engineering schemes with Mach Cyan telemetry bands and academy navy fuselages.',
  },
  {
    id: 'special',
    label: 'Special Editions',
    shortLabel: 'Special',
    description:
      'Aircraft-specific commemorative and operational schemes tailored to each airframe role and propulsion class.',
  },
] as const;

/**
 * Checks if a hex colour is plain white / near-white (forbidden as a primary hull or standalone livery).
 * White may only ever appear strictly as a micro-accent or never at all; primary colours are always colourful.
 */
export function isPlainWhiteHex(hex: string): boolean {
  const cleaned = hex.trim().replace(/^#/, '');
  if (cleaned.length !== 6) return false;
  const r = Number.parseInt(cleaned.slice(0, 2), 16);
  const g = Number.parseInt(cleaned.slice(2, 4), 16);
  const b = Number.parseInt(cleaned.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return false;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  const chroma = max - min;
  // Plain / near-white if bright neutral (high luminance & low colourfulness)
  return luma >= 232 && chroma <= 26;
}

export function validateLiveryNoPlainWhite(livery: AircraftLivery): boolean {
  const forbiddenNames = /classic\s*white|plain\s*white|all\s*white|pure\s*white/i;
  if (forbiddenNames.test(livery.name) || forbiddenNames.test(livery.tagline)) {
    return false;
  }
  if (
    isPlainWhiteHex(livery.primaryColor) ||
    isPlainWhiteHex(livery.tailColor) ||
    isPlainWhiteHex(livery.secondaryColor)
  ) {
    return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// SHARED CORE GLOBAL LIVERIES (tailored cleanly across collections 1–4)
// ---------------------------------------------------------------------------

const MALAYSIAN_COMMERCIAL_LIVERIES: AircraftLivery[] = [
  {
    id: 'my-wau-hibiscus',
    name: 'Wau Hibiscus Crimson',
    collection: 'malaysian',
    collectionLabel: 'Malaysian-Inspired',
    tagline: 'Original Malaysian Wau Bulan & Bunga Raya motif',
    description:
      'Deep sapphire upper crown flowing into a Hibiscus crimson Wau-curved cheatline and royal gold nacelles.',
    finish: 'gloss',
    pattern: 'wau-ribbon',
    primaryColor: '#1E3A8A',
    secondaryColor: '#0EA5E9',
    accentColor: '#E11D48',
    bellyColor: '#0F172A',
    tailColor: '#BE123C',
    trimColor: '#F59E0B',
    canopyColor: '#1E293B',
    categories: ['Commercial Aircraft', 'General Aviation'],
  },
  {
    id: 'my-songket-gold',
    name: 'Royal Songket Azure',
    collection: 'malaysian',
    collectionLabel: 'Malaysian-Inspired',
    tagline: 'Malaysian ceremonial teal & woven gold weave',
    description:
      'Andaman turquoise fuselage paired with ceremonial songket gold tail flash and bronze metallic cheatline.',
    finish: 'metallic',
    pattern: 'dual-cheatline',
    primaryColor: '#0F766E',
    secondaryColor: '#14B8A6',
    accentColor: '#F59E0B',
    bellyColor: '#134E4A',
    tailColor: '#B45309',
    trimColor: '#FDE68A',
    canopyColor: '#0F172A',
    categories: ['Commercial Aircraft', 'General Aviation', 'Helicopters'],
  },
  {
    id: 'my-peninsular-tactical',
    name: 'Peninsular Hornet Indigo',
    collection: 'malaysian',
    collectionLabel: 'Malaysian-Inspired',
    tagline: 'Malaysian tropical maritime & highland dusk camo',
    description:
      'Original Southeast Asian tactical twilight blue-slate fuselage with hibiscus crimson fin flash and amber intake trim.',
    finish: 'satin',
    pattern: 'chevron-sweep',
    primaryColor: '#334155',
    secondaryColor: '#1E40AF',
    accentColor: '#F59E0B',
    bellyColor: '#1E293B',
    tailColor: '#E11D48',
    trimColor: '#38BDF8',
    canopyColor: '#F59E0B',
    categories: ['Military Aircraft', 'Helicopters'],
  },
  {
    id: 'my-sarawak-emerald',
    name: 'Borneo Rainforest Emerald',
    collection: 'malaysian',
    collectionLabel: 'Malaysian-Inspired',
    tagline: 'Kenyan-green rainforest canopy & hornbill amber',
    description:
      'Original Sarawak highland emerald fuselage with golden ochre dorsal spine, jade wings, and dark slate belly.',
    finish: 'satin',
    pattern: 'wau-ribbon',
    primaryColor: '#047857',
    secondaryColor: '#10B981',
    accentColor: '#FBBF24',
    bellyColor: '#064E3B',
    tailColor: '#065F46',
    trimColor: '#DC2626',
    canopyColor: '#1E293B',
    categories: ['General Aviation', 'Helicopters', 'Military Aircraft'],
  },
];

const INTERNATIONAL_LIVERIES: AircraftLivery[] = [
  {
    id: 'intl-nordic-aurora',
    name: 'Nordic Aurora Cobalt',
    collection: 'international',
    collectionLabel: 'International-Inspired',
    tagline: 'Scandinavian fjord azure & northern lights emerald',
    description:
      'Original high-latitude deep arctic blue hull accented by aurora mint sweep bands and warm amber wingtips.',
    finish: 'metallic',
    pattern: 'dual-cheatline',
    primaryColor: '#0369A1',
    secondaryColor: '#38BDF8',
    accentColor: '#2DD4BF',
    bellyColor: '#0C4A6E',
    tailColor: '#0F172A',
    trimColor: '#FBBF24',
    canopyColor: '#1E293B',
  },
  {
    id: 'intl-kyoto-vermilion',
    name: 'Kyoto Vermilion & Indigo',
    collection: 'international',
    collectionLabel: 'International-Inspired',
    tagline: 'Original Japanese lacquer vermilion & indigo weave',
    description:
      'Deep Sumi indigo upper shell paired with luminous torii vermilion empennage and warm champagne-gold trim.',
    finish: 'gloss',
    pattern: 'wau-ribbon',
    primaryColor: '#1D4ED8',
    secondaryColor: '#60A5FA',
    accentColor: '#EA580C',
    bellyColor: '#1E1B4B',
    tailColor: '#DC2626',
    trimColor: '#FDE047',
    canopyColor: '#0F172A',
    categories: ['Commercial Aircraft', 'General Aviation', 'Helicopters'],
  },
  {
    id: 'intl-alpine-copper',
    name: 'Alpine Glacier & Terracotta',
    collection: 'international',
    collectionLabel: 'International-Inspired',
    tagline: 'Trans-Alpine cerulean blue & desert sunset copper',
    description:
      'Glacier steel-blue fuselage paired with rich terracotta tail fin and warm copper nacelle rings.',
    finish: 'satin',
    pattern: 'chevron-sweep',
    primaryColor: '#2563EB',
    secondaryColor: '#0EA5E9',
    accentColor: '#C2410C',
    bellyColor: '#1E293B',
    tailColor: '#9A3412',
    trimColor: '#FDBA74',
    canopyColor: '#0F172A',
    categories: ['Military Aircraft', 'General Aviation', 'Helicopters', 'Commercial Aircraft'],
  },
];

const MODERN_PREMIUM_LIVERIES: AircraftLivery[] = [
  {
    id: 'mod-titanium-cyan',
    name: 'Brushed Titanium & Cyan',
    collection: 'modern',
    collectionLabel: 'Premium Modern',
    tagline: 'Aerospace anodized titanium alloy & electric cyan',
    description:
      'Sleek brushed steel-titanium finish over slate-blue wings with razor-sharp electric cyan telemetry stripes.',
    finish: 'metallic',
    pattern: 'dual-cheatline',
    primaryColor: '#475569',
    secondaryColor: '#64748B',
    accentColor: '#06B6D4',
    bellyColor: '#1E293B',
    tailColor: '#0284C7',
    trimColor: '#67E8F9',
    canopyColor: '#0F172A',
  },
  {
    id: 'mod-carbon-copper',
    name: 'Stealth Carbon & Copper',
    collection: 'modern',
    collectionLabel: 'Premium Modern',
    tagline: 'Next-gen composite weave & burnished copper accent',
    description:
      'Deep anthracite carbon fuselage paired with burnished bronze-copper winglets and obsidian lower skin.',
    finish: 'matte',
    pattern: 'chevron-sweep',
    primaryColor: '#27272A',
    secondaryColor: '#3F3F46',
    accentColor: '#D97706',
    bellyColor: '#18181B',
    tailColor: '#B45309',
    trimColor: '#FBBF24',
    canopyColor: '#D97706',
  },
  {
    id: 'mod-sapphire-magenta',
    name: 'Midnight Sapphire Vector',
    collection: 'modern',
    collectionLabel: 'Premium Modern',
    tagline: 'Deep twilight violet-blue & neon coral flash',
    description:
      'Glossy midnight indigo fuselage sweeping into violet wings and an unmistakable neon coral vertical stabilizer.',
    finish: 'gloss',
    pattern: 'wau-ribbon',
    primaryColor: '#312E81',
    secondaryColor: '#4F46E5',
    accentColor: '#F43F5E',
    bellyColor: '#1E1B4B',
    tailColor: '#E11D48',
    trimColor: '#38BDF8',
    canopyColor: '#0F172A',
  },
];

const AEROLEARN_SIGNATURE_LIVERIES: AircraftLivery[] = [
  {
    id: 'aero-mach-cyan',
    name: 'AeroLearn Mach Cyan Flagship',
    collection: 'aerolearn',
    collectionLabel: 'AeroLearn Signature',
    tagline: 'Official AeroLearn Academy engineering flagship scheme',
    description:
      'AeroLearn Hangar navy crown, luminous Mach Cyan sweeping telemetry ribbon, and amber academy tail fin.',
    finish: 'gloss',
    pattern: 'aerolearn-telemetry',
    primaryColor: '#0C4A6E',
    secondaryColor: '#0284C7',
    accentColor: '#38BDF8',
    bellyColor: '#082F49',
    tailColor: '#0369A1',
    trimColor: '#F59E0B',
    canopyColor: '#0F172A',
  },
  {
    id: 'aero-golden-wing',
    name: 'AeroLearn Royal Gold Scholar',
    collection: 'aerolearn',
    collectionLabel: 'AeroLearn Signature',
    tagline: 'Academy honours livery in royal cobalt & gold',
    description:
      'Deep academy cobalt body paired with burnished engineering gold stabilizer, wings, and telemetry pinstripes.',
    finish: 'metallic',
    pattern: 'aerolearn-telemetry',
    primaryColor: '#1E3A8A',
    secondaryColor: '#2563EB',
    accentColor: '#F59E0B',
    bellyColor: '#0F172A',
    tailColor: '#D97706',
    trimColor: '#38BDF8',
    canopyColor: '#1E293B',
  },
];

// ---------------------------------------------------------------------------
// BESPOKE AIRCRAFT-SPECIFIC SPECIAL EDITIONS (ALL 15 AIRCRAFT COVERED)
// ---------------------------------------------------------------------------

const SPECIAL_EDITION_LIVERIES: AircraftLivery[] = [
  {
    id: 'spec-b737-testbed',
    name: '737 Flight-Test Tangerine',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Boeing 737 experimental flight-test calibration scheme',
    description:
      'Vibrant flight-test tangerine tail and wingtips over cobalt blue crown for airflow & pitot calibration visibility.',
    finish: 'gloss',
    pattern: 'special-heritage',
    primaryColor: '#1D4ED8',
    secondaryColor: '#0EA5E9',
    accentColor: '#F97316',
    bellyColor: '#0F172A',
    tailColor: '#EA580C',
    trimColor: '#FACC15',
    canopyColor: '#0F172A',
    aircraftIds: ['boeing-737'],
  },
  {
    id: 'spec-b747-queen',
    name: '747 Imperial Crimson Crown',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Celebrating the double-deck Queen of the Skies',
    description:
      'Regal burgundy upper-deck hump sweeping down into metallic slate wings, gold cheatline, and crimson quad nacelles.',
    finish: 'metallic',
    pattern: 'special-heritage',
    primaryColor: '#881337',
    secondaryColor: '#334155',
    accentColor: '#F59E0B',
    bellyColor: '#1E293B',
    tailColor: '#9F1239',
    trimColor: '#FDE68A',
    canopyColor: '#0F172A',
    aircraftIds: ['boeing-747'],
  },
  {
    id: 'spec-b777-etops',
    name: '777 Polar Meridian Teal',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'ETOPS ultra-long-range widebody demonstrator',
    description:
      'Oceanic teal-blue hull with emerald nacelle accents and high-visibility amber raked wingtips.',
    finish: 'gloss',
    pattern: 'special-heritage',
    primaryColor: '#0E7490',
    secondaryColor: '#0284C7',
    accentColor: '#10B981',
    bellyColor: '#0F172A',
    tailColor: '#0369A1',
    trimColor: '#F59E0B',
    canopyColor: '#0F172A',
    aircraftIds: ['boeing-777'],
  },
  {
    id: 'spec-b787-composite',
    name: '787 Dream Composite Azure',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Carbon-fiber acoustic chevron aerodynamic edition',
    description:
      'Iridescent sapphire-violet composite shell with glowing cyan chevron engine tips and electric teal wave line.',
    finish: 'metallic',
    pattern: 'wau-ribbon',
    primaryColor: '#1E40AF',
    secondaryColor: '#06B6D4',
    accentColor: '#38BDF8',
    bellyColor: '#091E3A',
    tailColor: '#0284C7',
    trimColor: '#A7F3D0',
    canopyColor: '#0F172A',
    aircraftIds: ['boeing-787'],
  },
  {
    id: 'spec-a320-fbw',
    name: 'A320 Sharklet Citrus Pulse',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Fly-by-wire narrowbody Sharklet aerodynamic scheme',
    description:
      'Electric ocean-blue fuselage contrasted with vibrant lime-citrus Sharklets and deep midnight navy belly.',
    finish: 'gloss',
    pattern: 'special-heritage',
    primaryColor: '#0284C7',
    secondaryColor: '#2563EB',
    accentColor: '#84CC16',
    bellyColor: '#0F172A',
    tailColor: '#0F766E',
    trimColor: '#BEF264',
    canopyColor: '#0F172A',
    aircraftIds: ['airbus-a320'],
  },
  {
    id: 'spec-a330-horizon',
    name: 'A330 Coral Horizon',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Three-spool widebody oceanic sunrise edition',
    description:
      'Warm coral-crimson tail rising from an oceanic blue fuselage with golden sunline along cabin windows.',
    finish: 'gloss',
    pattern: 'dual-cheatline',
    primaryColor: '#1D4ED8',
    secondaryColor: '#0EA5E9',
    accentColor: '#F97316',
    bellyColor: '#0F172A',
    tailColor: '#E11D48',
    trimColor: '#FBBF24',
    canopyColor: '#0F172A',
    aircraftIds: ['airbus-a330'],
  },
  {
    id: 'spec-a350-carbon',
    name: 'A350 XWB Carbon Prototype',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Signature adaptive winglet carbon-test demonstrator',
    description:
      'Graphite carbon fuselage weaving seamlessly into deep cyan swept wingtips and vermilion nose instrumentation.',
    finish: 'metallic',
    pattern: 'special-heritage',
    primaryColor: '#1E293B',
    secondaryColor: '#0369A1',
    accentColor: '#38BDF8',
    bellyColor: '#090D16',
    tailColor: '#0284C7',
    trimColor: '#F43F5E',
    canopyColor: '#0F172A',
    aircraftIds: ['airbus-a350'],
  },
  {
    id: 'spec-a380-superjumbo',
    name: 'A380 Meridian Grand Tourer',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Double-deck super-heavy flagship commemorative',
    description:
      'Rich royal violet-cobalt double-deck spine paired with teal quad nacelles and champagne gold winglet fences.',
    finish: 'metallic',
    pattern: 'wau-ribbon',
    primaryColor: '#3730A3',
    secondaryColor: '#0284C7',
    accentColor: '#F59E0B',
    bellyColor: '#1E1B4B',
    tailColor: '#0F766E',
    trimColor: '#FDE68A',
    canopyColor: '#0F172A',
    aircraftIds: ['airbus-a380'],
  },
  {
    id: 'spec-f16-tiger',
    name: 'F-16 Amber Tiger Aggressor',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Supersonic multirole flight-test & tiger-meet scheme',
    description:
      'Striking supersonic amber-gold dorsal spine over dark tactical slate fuselage, red-orange wingtips, and tinted gold bubble canopy.',
    finish: 'satin',
    pattern: 'special-heritage',
    primaryColor: '#334155',
    secondaryColor: '#475569',
    accentColor: '#F59E0B',
    bellyColor: '#1E293B',
    tailColor: '#EA580C',
    trimColor: '#FACC15',
    canopyColor: '#D97706',
    aircraftIds: ['lockheed-f16'],
  },
  {
    id: 'spec-fa18-centennial',
    name: 'F/A-18 Blue Angel Tribute',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Carrier twin-tail aerial demonstration scheme',
    description:
      'Iconic deep cobalt-navy airframe adorned with brilliant golden-yellow LEX stripes, canted twin fins, and wingtip trails.',
    finish: 'gloss',
    pattern: 'special-heritage',
    primaryColor: '#1E3A8A',
    secondaryColor: '#1D4ED8',
    accentColor: '#FACC15',
    bellyColor: '#172554',
    tailColor: '#1E40AF',
    trimColor: '#FDE047',
    canopyColor: '#38BDF8',
    aircraftIds: ['boeing-fa18'],
  },
  {
    id: 'spec-c130-arctic',
    name: 'C-130 Polar Ski Rescue',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'High-visibility polar & maritime airlift scheme',
    description:
      'High-visibility rescue vermilion empennage and outer wing panels paired with slate-blue tactical hull for whiteout contrast.',
    finish: 'satin',
    pattern: 'special-heritage',
    primaryColor: '#334155',
    secondaryColor: '#1E40AF',
    accentColor: '#EA580C',
    bellyColor: '#1E293B',
    tailColor: '#DC2626',
    trimColor: '#FBBF24',
    canopyColor: '#0F172A',
    aircraftIds: ['lockheed-c130'],
  },
  {
    id: 'spec-c172-academy',
    name: 'C172 Academy Canary Gold',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Flight training high-visibility yellow & academy navy',
    description:
      'High-visibility training saffron-gold upper cowl & wing struts matched with deep navy lower fuselage and crimson tail.',
    finish: 'gloss',
    pattern: 'special-heritage',
    primaryColor: '#CA8A04',
    secondaryColor: '#EAB308',
    accentColor: '#1E3A8A',
    bellyColor: '#0F172A',
    tailColor: '#BE123C',
    trimColor: '#38BDF8',
    canopyColor: '#1E293B',
    aircraftIds: ['cessna-172'],
  },
  {
    id: 'spec-kingair-executive',
    name: 'King Air Emerald Executive',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'VIP twin-turboprop British racing green & gold',
    description:
      'Deep British racing emerald crown sweeping across pressurized cabin into burnished champagne-gold twin nacelles and T-tail.',
    finish: 'metallic',
    pattern: 'dual-cheatline',
    primaryColor: '#065F46',
    secondaryColor: '#047857',
    accentColor: '#F59E0B',
    bellyColor: '#064E3B',
    tailColor: '#0F172A',
    trimColor: '#FDE68A',
    canopyColor: '#0F172A',
    aircraftIds: ['beechcraft-king-air'],
  },
  {
    id: 'spec-h125-rescue',
    name: 'H125 Alpine Medevac Vermilion',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Mountain search-and-rescue high-vis rotorcraft',
    description:
      'Bright alpine rescue scarlet cabin with solar-yellow high-visibility tail boom stripes and dark graphite rotor tips.',
    finish: 'gloss',
    pattern: 'special-heritage',
    primaryColor: '#DC2626',
    secondaryColor: '#B91C1C',
    accentColor: '#FACC15',
    bellyColor: '#1E293B',
    tailColor: '#EA580C',
    trimColor: '#FDE047',
    canopyColor: '#0F172A',
    aircraftIds: ['airbus-h125'],
  },
  {
    id: 'spec-b206-coastguard',
    name: 'Bell 206 Maritime Coastguard',
    collection: 'special',
    collectionLabel: 'Special Editions',
    tagline: 'Offshore patrol cobalt blue & international orange',
    description:
      'Cerulean coastguard fuselage contrasted with bright rescue-orange cabin doors, tail boom, and gold rotor blade tips.',
    finish: 'gloss',
    pattern: 'special-heritage',
    primaryColor: '#0284C7',
    secondaryColor: '#0369A1',
    accentColor: '#F97316',
    bellyColor: '#0F172A',
    tailColor: '#EA580C',
    trimColor: '#FACC15',
    canopyColor: '#1E293B',
    aircraftIds: ['bell-206'],
  },
];

const ALL_LIVERY_POOL: readonly AircraftLivery[] = [
  ...AEROLEARN_SIGNATURE_LIVERIES,
  ...MALAYSIAN_COMMERCIAL_LIVERIES,
  ...INTERNATIONAL_LIVERIES,
  ...MODERN_PREMIUM_LIVERIES,
  ...SPECIAL_EDITION_LIVERIES,
];

/** Default vibrant livery ID per aircraft so ZERO aircraft ever opens in plain white. */
export const DEFAULT_LIVERY_BY_AIRCRAFT: Readonly<Record<string, string>> = {
  'boeing-737': 'my-wau-hibiscus',
  'boeing-747': 'spec-b747-queen',
  'boeing-777': 'spec-b777-etops',
  'boeing-787': 'spec-b787-composite',
  'airbus-a320': 'aero-mach-cyan',
  'airbus-a330': 'my-songket-gold',
  'airbus-a350': 'spec-a350-carbon',
  'airbus-a380': 'spec-a380-superjumbo',
  'lockheed-f16': 'spec-f16-tiger',
  'boeing-fa18': 'spec-fa18-centennial',
  'lockheed-c130': 'spec-c130-arctic',
  'cessna-172': 'spec-c172-academy',
  'beechcraft-king-air': 'spec-kingair-executive',
  'airbus-h125': 'spec-h125-rescue',
  'bell-206': 'spec-b206-coastguard',
};

function matchesAircraft(livery: AircraftLivery, aircraft: AircraftCatalogEntry): boolean {
  if (livery.aircraftIds && livery.aircraftIds.length > 0) {
    return livery.aircraftIds.includes(aircraft.id);
  }
  if (livery.categories && livery.categories.length > 0) {
    return livery.categories.includes(aircraft.category);
  }
  return true;
}

/**
 * Returns all validated, colourful liveries available for a specific aircraft.
 * Guarantees at least one livery per all 5 collections and zero plain-white designs.
 */
export function getLiveriesForAircraft(aircraft: AircraftCatalogEntry): AircraftLivery[] {
  const defaultId = aircraft.defaultLiveryId || DEFAULT_LIVERY_BY_AIRCRAFT[aircraft.id] || 'aero-mach-cyan';
  const matched = ALL_LIVERY_POOL.filter(
    (livery) => matchesAircraft(livery, aircraft) && validateLiveryNoPlainWhite(livery)
  ).map((livery) => ({
    ...livery,
    isDefault: livery.id === defaultId,
  }));

  // Ensure default livery appears first or clearly marked, with deterministic collection ordering
  const orderWeight: Record<LiveryCollectionId, number> = {
    special: 0,
    malaysian: 1,
    aerolearn: 2,
    international: 3,
    modern: 4,
  };

  return matched.sort((a, b) => {
    if (a.isDefault && !b.isDefault) return -1;
    if (!a.isDefault && b.isDefault) return 1;
    return orderWeight[a.collection] - orderWeight[b.collection];
  });
}

export function getDefaultLiveryForAircraft(aircraft: AircraftCatalogEntry): AircraftLivery {
  const liveries = getLiveriesForAircraft(aircraft);
  return liveries.find((l) => l.isDefault) ?? liveries[0];
}

export function getLiveryByIdForAircraft(
  aircraft: AircraftCatalogEntry,
  liveryId: string
): AircraftLivery {
  const liveries = getLiveriesForAircraft(aircraft);
  return liveries.find((l) => l.id === liveryId) ?? getDefaultLiveryForAircraft(aircraft);
}

export function getCategoryPreviewGradient(category: AircraftCategory): string {
  switch (category) {
    case 'Commercial Aircraft':
      return 'from-sky-500 via-blue-600 to-rose-600';
    case 'Military Aircraft':
      return 'from-amber-500 via-slate-600 to-blue-800';
    case 'General Aviation':
      return 'from-emerald-500 via-amber-500 to-indigo-800';
    case 'Helicopters':
      return 'from-red-600 via-amber-500 to-sky-700';
  }
}

export { ALL_LIVERY_POOL };
