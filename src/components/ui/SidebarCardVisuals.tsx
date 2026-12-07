import React from 'react';
import { ViewId } from '../../types/aerolearn';
import type { AeroNavItemTone } from './NavItem';

export interface SidebarCardDesignSpec {
  id: ViewId;
  accentTone: AeroNavItemTone;
  visualKey: string;
  renderVisual: () => React.ReactNode;
}

/**
 * Precision bespoke SVG technical illustrations for every AeroLearn sidebar card.
 * Each destination receives a distinct vector emblem positioned in the right atmospheric zone
 * so cards never repeat photography and communicate their real functionality at a glance.
 */
export const SIDEBAR_CARD_DESIGNS: Readonly<Partial<Record<ViewId, SidebarCardDesignSpec>>> = {
  dashboard: {
    id: 'dashboard',
    accentTone: 'cyan',
    visualKey: 'telemetry-attitude-sparkline',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-sky-400"
        fill="none"
        aria-hidden="true"
      >
        {/* Cockpit telemetry dial arcs & rising flight trend sparkline */}
        <circle cx="96" cy="34" r="26" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 3" />
        <path
          d="M78 48 A 22 22 0 1 1 114 48"
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M52 54 L66 44 L76 47 L90 29 L103 33 L114 17"
          stroke="#22D3EE"
          strokeOpacity="0.65"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="90" cy="29" r="2.2" fill="#22D3EE" fillOpacity="0.7" />
        <circle cx="114" cy="17" r="2.6" fill="#F59E0B" fillOpacity="0.85" />
      </svg>
    ),
  },

  'powerplant-hub': {
    id: 'powerplant-hub',
    accentTone: 'amber',
    visualKey: 'powerplant-seven-level-spine',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-amber-400"
        fill="none"
        aria-hidden="true"
      >
        {/* 7-stage ascending turbine propulsion progression spine & concentric compressor ring */}
        <circle cx="95" cy="34" r="22" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="3 3" />
        <path
          d="M52 50 L63 45 L73 41 L82 35 L91 29 L101 22 L111 15"
          stroke="currentColor"
          strokeOpacity="0.7"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="52" cy="50" r="2.1" fill="#FBBF24" fillOpacity="0.65" />
        <circle cx="63" cy="45" r="2.1" fill="#FBBF24" fillOpacity="0.72" />
        <circle cx="73" cy="41" r="2.1" fill="#FBBF24" fillOpacity="0.78" />
        <circle cx="82" cy="35" r="2.2" fill="#38BDF8" fillOpacity="0.82" />
        <circle cx="91" cy="29" r="2.3" fill="#38BDF8" fillOpacity="0.88" />
        <circle cx="101" cy="22" r="2.4" fill="#34D399" fillOpacity="0.9" />
        <circle cx="111" cy="15" r="2.8" fill="#F59E0B" fillOpacity="0.95" />
      </svg>
    ),
  },

  'chapter-notes': {
    id: 'chapter-notes',
    accentTone: 'blue',
    visualKey: 'airfoil-dossier-manuscript',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-sky-300"
        fill="none"
        aria-hidden="true"
      >
        {/* Open study dossier pages + aerodynamic NACA airfoil lift streamline */}
        <rect x="64" y="10" width="46" height="48" rx="3" stroke="currentColor" strokeOpacity="0.34" strokeWidth="1.2" />
        <line x1="72" y1="20" x2="102" y2="20" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
        <line x1="72" y1="27" x2="96" y2="27" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.2" />
        {/* Airfoil camber profile */}
        <path
          d="M68 44 C76 34, 93 36, 106 43 C93 46, 76 46, 68 44 Z"
          fill="#0EA5E9"
          fillOpacity="0.22"
          stroke="#38BDF8"
          strokeOpacity="0.6"
          strokeWidth="1.3"
        />
        <path d="M58 37 Q84 29 112 37" stroke="#7DD3FC" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="2 2" />
      </svg>
    ),
  },

  'aircraft-hangar': {
    id: 'aircraft-hangar',
    accentTone: 'cyan',
    visualKey: 'hangar-360-orbit-ring',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-sky-300"
        fill="none"
        aria-hidden="true"
      >
        {/* Subtle 360° airframe azimuth ring complement over genuine hangar bay photo */}
        <ellipse cx="94" cy="46" rx="22" ry="7" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="3 2" />
        <path d="M94 14 L94 46" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="2 2" />
        <path d="M84 22 L94 18 L104 22" stroke="#F59E0B" strokeOpacity="0.5" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    ),
  },

  'engine-lab': {
    id: 'engine-lab',
    accentTone: 'blue',
    visualKey: 'axial-cutaway-shaft',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-sky-300"
        fill="none"
        aria-hidden="true"
      >
        {/* Axial turbofan centerline axis & exploded compressor stage rings over cutaway photo */}
        <line x1="56" y1="34" x2="115" y2="34" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="4 2" />
        <ellipse cx="86" cy="34" rx="5" ry="18" stroke="currentColor" strokeOpacity="0.38" strokeWidth="1.2" />
        <ellipse cx="98" cy="34" rx="4" ry="13" stroke="#22D3EE" strokeOpacity="0.4" strokeWidth="1.1" />
      </svg>
    ),
  },

  'repair-bay': {
    id: 'repair-bay',
    accentTone: 'amber',
    visualKey: 'torque-hex-arc',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-amber-400"
        fill="none"
        aria-hidden="true"
      >
        {/* Fastener hex bolt & calibrated torque wrench sweep over repair bay photo */}
        <polygon
          points="95,16 108,24 108,40 95,48 82,40 82,24"
          stroke="currentColor"
          strokeOpacity="0.42"
          strokeWidth="1.3"
        />
        <path
          d="M74 32 A 22 22 0 0 1 112 20"
          stroke="#FBBF24"
          strokeOpacity="0.55"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },

  'engine-inspection': {
    id: 'engine-inspection',
    accentTone: 'amber',
    visualKey: 'borescope-thermal-reticle',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-amber-400"
        fill="none"
        aria-hidden="true"
      >
        {/* Thermal borescope inspection reticle & scan ticks over turbine blade photo */}
        <circle cx="94" cy="34" r="18" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.2" />
        <line x1="94" y1="11" x2="94" y2="21" stroke="#F87171" strokeOpacity="0.65" strokeWidth="1.3" />
        <line x1="94" y1="47" x2="94" y2="57" stroke="#F87171" strokeOpacity="0.65" strokeWidth="1.3" />
        <line x1="71" y1="34" x2="81" y2="34" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
        <line x1="107" y1="34" x2="117" y2="34" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.3" />
      </svg>
    ),
  },

  'problem-solving': {
    id: 'problem-solving',
    accentTone: 'blue',
    visualKey: 'propulsion-math-plot',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-sky-400"
        fill="none"
        aria-hidden="true"
      >
        {/* XY Propulsion Thrust Curve & Force Vector Triangle */}
        <path d="M62 12 V54 H114" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.3" strokeLinecap="round" />
        <path
          d="M64 50 C76 48, 86 24, 112 16"
          stroke="#38BDF8"
          strokeOpacity="0.72"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Vector triangle */}
        <polygon
          points="72,46 98,46 98,30"
          fill="#F59E0B"
          fillOpacity="0.16"
          stroke="#F59E0B"
          strokeOpacity="0.6"
          strokeWidth="1.2"
        />
        <circle cx="98" cy="30" r="2" fill="#FBBF24" />
      </svg>
    ),
  },

  'ai-assistant': {
    id: 'ai-assistant',
    accentTone: 'purple',
    visualKey: 'neural-reasoning-nodes',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-purple-400"
        fill="none"
        aria-hidden="true"
      >
        {/* Interconnected aviation AI neural constellation & reasoning wave */}
        <path d="M64 34 L82 18 L104 26 L96 49 L74 47 Z" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.1" />
        <line x1="64" y1="34" x2="104" y2="26" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.1" />
        <line x1="82" y1="18" x2="96" y2="49" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.1" />
        <circle cx="64" cy="34" r="3" fill="#A78BFA" fillOpacity="0.7" />
        <circle cx="82" cy="18" r="3.2" fill="#38BDF8" fillOpacity="0.75" />
        <circle cx="104" cy="26" r="3.5" fill="#C084FC" fillOpacity="0.8" />
        <circle cx="96" cy="49" r="2.8" fill="#38BDF8" fillOpacity="0.7" />
        <circle cx="74" cy="47" r="2.5" fill="#A78BFA" fillOpacity="0.65" />
      </svg>
    ),
  },

  leaderboard: {
    id: 'leaderboard',
    accentTone: 'amber',
    visualKey: 'championship-xp-podium',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-amber-400"
        fill="none"
        aria-hidden="true"
      >
        {/* 1st / 2nd / 3rd Podium Bars + Winged Rank Chevron */}
        <rect x="64" y="34" width="13" height="22" rx="2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.1" />
        <rect x="81" y="22" width="15" height="34" rx="2" fill="currentColor" fillOpacity="0.28" stroke="#FBBF24" strokeOpacity="0.8" strokeWidth="1.3" />
        <rect x="100" y="39" width="13" height="17" rx="2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.1" />
        <path d="M82 14 L88.5 9 L95 14" stroke="#FDE047" strokeOpacity="0.85" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },

  friends: {
    id: 'friends',
    accentTone: 'emerald',
    visualKey: 'campus-comms-beacons',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-emerald-400"
        fill="none"
        aria-hidden="true"
      >
        {/* Dual radio-linked campus peer speech & VHF wave arcs */}
        <rect x="60" y="14" width="30" height="18" rx="5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" />
        <rect x="82" y="36" width="30" height="18" rx="5" fill="#38BDF8" fillOpacity="0.16" stroke="#38BDF8" strokeOpacity="0.55" strokeWidth="1.2" />
        <path d="M95 18 Q106 18 108 29" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M98 13 Q112 14 114 29" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    ),
  },

  forum: {
    id: 'forum',
    accentTone: 'purple',
    visualKey: 'threaded-forum-tree',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-purple-300"
        fill="none"
        aria-hidden="true"
      >
        {/* Structured topic rail & branching reply hierarchy */}
        <line x1="69" y1="14" x2="69" y2="52" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.3" />
        <path d="M69 26 H80 M69 44 H84" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.3" strokeLinecap="round" />
        <rect x="64" y="12" width="44" height="9" rx="3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.1" />
        <rect x="80" y="23" width="30" height="8" rx="3" fill="#38BDF8" fillOpacity="0.16" stroke="#38BDF8" strokeOpacity="0.48" strokeWidth="1.1" />
        <rect x="84" y="39" width="26" height="8" rx="3" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.1" />
      </svg>
    ),
  },

  certificates: {
    id: 'certificates',
    accentTone: 'amber',
    visualKey: 'credential-seal-diploma',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-amber-300"
        fill="none"
        aria-hidden="true"
      >
        {/* Framed official engineering certificate & embossed wax seal rosette */}
        <rect x="62" y="12" width="48" height="36" rx="3" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.3" />
        <line x1="69" y1="22" x2="90" y2="22" stroke="#F8FAFC" strokeOpacity="0.35" strokeWidth="1.2" />
        <line x1="69" y1="29" x2="86" y2="29" stroke="#F8FAFC" strokeOpacity="0.22" strokeWidth="1.2" />
        <circle cx="98" cy="34" r="9" fill="#F59E0B" fillOpacity="0.25" stroke="#FBBF24" strokeOpacity="0.8" strokeWidth="1.4" />
        <path d="M94 42 L91 56 L98 51 L105 56 L102 42" fill="#F59E0B" fillOpacity="0.35" stroke="#FBBF24" strokeOpacity="0.7" strokeWidth="1.1" />
      </svg>
    ),
  },

  'my-progress': {
    id: 'my-progress',
    accentTone: 'emerald',
    visualKey: 'mastery-ring-bars',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-emerald-400"
        fill="none"
        aria-hidden="true"
      >
        {/* Mastery completion arc + stepped module accuracy bars */}
        <circle cx="76" cy="34" r="14" stroke="currentColor" strokeOpacity="0.22" strokeWidth="3.5" />
        <path
          d="M76 20 A 14 14 0 1 1 63 40"
          stroke="#34D399"
          strokeOpacity="0.82"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <rect x="96" y="34" width="5" height="18" rx="1.5" fill="#38BDF8" fillOpacity="0.5" />
        <rect x="103" y="26" width="5" height="26" rx="1.5" fill="#34D399" fillOpacity="0.65" />
        <rect x="110" y="18" width="5" height="34" rx="1.5" fill="#34D399" fillOpacity="0.85" />
      </svg>
    ),
  },

  settings: {
    id: 'settings',
    accentTone: 'default',
    visualKey: 'avionics-rotary-sliders',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-slate-300"
        fill="none"
        aria-hidden="true"
      >
        {/* Precision avionics slider tracks & calibrated control detents */}
        <line x1="62" y1="20" x2="112" y2="20" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <circle cx="94" cy="20" r="4" fill="#0B192C" stroke="#38BDF8" strokeWidth="1.8" />
        <line x1="62" y1="34" x2="112" y2="34" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <circle cx="77" cy="34" r="4" fill="#0B192C" stroke="#F59E0B" strokeWidth="1.8" />
        <line x1="62" y1="48" x2="112" y2="48" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <circle cx="101" cy="48" r="4" fill="#0B192C" stroke="#34D399" strokeWidth="1.8" />
      </svg>
    ),
  },

  'admin-portal': {
    id: 'admin-portal',
    accentTone: 'cyan',
    visualKey: 'rbac-governance-shield',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-sky-400"
        fill="none"
        aria-hidden="true"
      >
        {/* Faceted governance shield & institutional RBAC hierarchy nodes */}
        <path
          d="M92 12 L108 18 V32 C108 43 101 51 92 55 C83 51 76 43 76 32 V18 Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeOpacity="0.65"
          strokeWidth="1.4"
        />
        <path d="M86 33 L90.5 37.5 L99 28" stroke="#38BDF8" strokeOpacity="0.85" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },

  'admin-panel': {
    id: 'admin-panel',
    accentTone: 'purple',
    visualKey: 'curriculum-blueprint-blocks',
    renderVisual: () => (
      <svg
        viewBox="0 0 120 68"
        className="w-full h-full text-purple-400"
        fill="none"
        aria-hidden="true"
      >
        {/* Modular curriculum chapter & assessment blocks blueprint */}
        <rect x="64" y="14" width="22" height="16" rx="3" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.2" />
        <rect x="90" y="14" width="22" height="16" rx="3" fill="#F59E0B" fillOpacity="0.18" stroke="#F59E0B" strokeOpacity="0.55" strokeWidth="1.2" />
        <rect x="64" y="35" width="48" height="18" rx="3" fill="#38BDF8" fillOpacity="0.12" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.2" />
        <line x1="71" y1="44" x2="102" y2="44" stroke="#E2E8F0" strokeOpacity="0.4" strokeWidth="1.3" />
      </svg>
    ),
  },
};

export function getSidebarCardDesign(viewId: ViewId): SidebarCardDesignSpec | undefined {
  return SIDEBAR_CARD_DESIGNS[viewId];
}
