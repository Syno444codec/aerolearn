import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Box,
  Camera,
  Compass,
  Cpu,
  Palette,
  Plane,
  Radio,
  Search,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AIRCRAFT_CATALOGUE,
  getAircraftByCategory,
  getAircraftById,
  getAssetVerificationSummary,
  isAircraftModelVerifiedReady,
  isAircraftPhotoVerifiedReady,
} from '../../data/aircraftCatalogue';
import {
  getDefaultLiveryForAircraft,
  getLiveriesForAircraft,
} from '../../data/aircraftLiveries';
import { AERO_SECTION_THEME_BACKDROPS } from '../../design-system/tokens';
import { aeroAudio } from '../../lib/audio';
import { AircraftCategory } from '../../types/aircraft';
import { FlybyPlaybackHandle, HangarAmbientProfile } from '../../types/audio';
import {
  AeroButton,
  AeroEmptyState,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroStatusBadge,
  AeroTabItem,
  AeroTabs,
} from '../ui';
import { AircraftExplorerView } from './AircraftExplorerView';

export interface AircraftHangarViewProps {
  onOpenEngineLab: () => void;
  onOpenRepairBay: () => void;
  onExplorerActiveChange?: (active: boolean) => void;
}

type CategoryFilter = 'All' | AircraftCategory;

function categoryToAmbientProfile(cat: CategoryFilter): HangarAmbientProfile {
  switch (cat) {
    case 'Commercial Aircraft':
      return 'commercial';
    case 'Military Aircraft':
      return 'military';
    case 'Helicopters':
      return 'helicopters';
    case 'General Aviation':
      return 'general-aviation';
    default:
      return 'hangar-default';
  }
}

export const AircraftHangarView: React.FC<AircraftHangarViewProps> = ({
  onOpenEngineLab,
  onOpenRepairBay,
  onExplorerActiveChange,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAircraftId, setSelectedAircraftId] = useState<string | null>(null);
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(
    () => aeroAudio.getPreferences().ambientEnabled && !aeroAudio.getPreferences().muted
  );
  const [flybyActive, setFlybyActive] = useState(false);
  const [flybyDirection, setFlybyDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [flybyProgress, setFlybyProgress] = useState(0);
  const flybyAudioRef = useRef<FlybyPlaybackHandle | null>(null);
  const flybyRafRef = useRef<number>(0);

  const summary = useMemo(() => getAssetVerificationSummary(), []);

  useEffect(() => {
    onExplorerActiveChange?.(Boolean(selectedAircraftId));
  }, [onExplorerActiveChange, selectedAircraftId]);

  useEffect(() => {
    const unsub = aeroAudio.subscribe((prefs) => {
      setAmbientEnabled(prefs.ambientEnabled && !prefs.muted);
    });
    return () => {
      unsub();
      onExplorerActiveChange?.(false);
      flybyAudioRef.current?.stop();
      flybyAudioRef.current = null;
      if (flybyRafRef.current) cancelAnimationFrame(flybyRafRef.current);
      aeroAudio.stopAmbientHangar();
    };
  }, [onExplorerActiveChange]);

  const triggerFlybyEvent = (withSound = true) => {
    flybyAudioRef.current?.stop();
    if (flybyRafRef.current) cancelAnimationFrame(flybyRafRef.current);

    const nextDir: 'ltr' | 'rtl' = flybyDirection === 'ltr' ? 'rtl' : 'ltr';
    setFlybyDirection(nextDir);
    setFlybyActive(true);
    setFlybyProgress(0);

    const durationMs = 3100;
    if (withSound) {
      flybyAudioRef.current = aeroAudio.playFlybySequence({
        category: selectedCategory === 'All' ? 'Military Aircraft' : selectedCategory,
        durationSec: durationMs / 1000,
        direction: nextDir,
        intensity: 0.9,
      });
    }

    const startTime = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / durationMs);
      setFlybyProgress(p);
      if (p < 1) {
        flybyRafRef.current = requestAnimationFrame(step);
      } else {
        setFlybyActive(false);
      }
    };
    flybyRafRef.current = requestAnimationFrame(step);
  };

  const handleToggleHangarAudio = () => {
    const current = aeroAudio.getPreferences();
    const enable = !ambientEnabled;
    aeroAudio.updatePreferences({
      muted: enable ? false : current.muted,
      ambientEnabled: enable,
    });
    if (enable) {
      aeroAudio.startAmbientHangar(categoryToAmbientProfile(selectedCategory));
    } else {
      aeroAudio.stopAmbientHangar();
    }
  };

  const categoryTabs = useMemo<AeroTabItem<CategoryFilter>[]>(
    () => [
      { id: 'All', label: 'All Aircraft', count: AIRCRAFT_CATALOGUE.length },
      {
        id: 'Commercial Aircraft' as const,
        label: 'Commercial',
        count: getAircraftByCategory('Commercial Aircraft').length,
      },
      {
        id: 'Military Aircraft' as const,
        label: 'Military',
        count: getAircraftByCategory('Military Aircraft').length,
      },
      {
        id: 'General Aviation' as const,
        label: 'General Aviation',
        count: getAircraftByCategory('General Aviation').length,
      },
      {
        id: 'Helicopters' as const,
        label: 'Helicopters',
        count: getAircraftByCategory('Helicopters').length,
      },
    ],
    []
  );

  const filteredAircraft = useMemo(() => {
    const byCategory = getAircraftByCategory(selectedCategory);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byCategory;
    return byCategory.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.manufacturer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.engineCompatibility.powerplantSummary.toLowerCase().includes(q)
    );
  }, [selectedCategory, searchQuery]);

  const activeAircraft = selectedAircraftId ? getAircraftById(selectedAircraftId) : undefined;

  if (activeAircraft) {
    return (
      <AircraftExplorerView
        aircraft={activeAircraft}
        onSelectAircraft={(id) => {
          const picked = getAircraftById(id);
          if (picked) aeroAudio.playAircraftSelect(picked.category);
          setSelectedAircraftId(id);
        }}
        onBackToHangar={() => {
          aeroAudio.playUiSound('nav');
          setSelectedAircraftId(null);
        }}
        onOpenEngineLab={onOpenEngineLab}
        onOpenRepairBay={onOpenRepairBay}
      />
    );
  }

  const dopplerShiftPct = flybyActive
    ? Math.round((0.24 - 0.52 * (1 / (1 + Math.exp(-(flybyProgress - 0.48) * 9)))) * 100)
    : 0;

  return (
    <div className="aero-section-stack">
      {/* Exhibition Copper/Stone Aircraft Hangar Banner */}
      <AeroPageHeader
        theme="hangar"
        eyebrow="EXHIBITION HANGAR · 360° AIRFRAME STUDIO"
        title="Aircraft Hangar"
        description="Explore 15 commercial, military, general aviation, and rotorcraft airframes through verified photography, interactive 360° 3D models, original liveries, and live Doppler acoustics."
        backdropImageUrl={AERO_SECTION_THEME_BACKDROPS.hangar.photoUrl}
        backdropAlt={AERO_SECTION_THEME_BACKDROPS.hangar.alt}
        icon={<Plane className="w-5 h-5" />}
        stats={[
          { label: 'Catalogue', value: summary.totalAircraft },
          { label: '3D Models Ready', value: summary.verifiedModels, tone: 'amber' },
          { label: 'Verified Photos', value: summary.verifiedPhotos, tone: 'emerald' },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <AeroButton
              variant="accent"
              size="sm"
              onClick={() => triggerFlybyEvent(true)}
              leftIcon={<Plane className="w-3.5 h-3.5" />}
            >
              {flybyActive ? 'Flyby in Progress' : 'Launch Jet Flyby'}
            </AeroButton>
            <AeroButton
              variant="secondary"
              size="sm"
              onClick={handleToggleHangarAudio}
              leftIcon={
                ambientEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-amber-500" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )
              }
            >
              {ambientEnabled ? 'Hangar Ambience On' : 'Hangar Ambience'}
            </AeroButton>
          </div>
        }
      />

      {/* Synchronized Jet Flyby Acoustic & Visual Theatre */}
      <AnimatePresence>
        {flybyActive && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="relative overflow-hidden rounded-[var(--aero-radius-xl)] border border-amber-400/45 bg-gradient-to-r from-[#14110F] via-[#261B12] to-[#131720] text-white p-4 shadow-[var(--aero-shadow-glow-amber)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-3">
              <div className="inline-flex items-center gap-2 font-semibold text-amber-300">
                <Radio className="w-4 h-4" aria-hidden="true" />
                <span>Synchronized Hangar Flyby · Stereo Doppler Pass</span>
              </div>
              <div className="font-mono tabular-nums text-[11px] text-stone-300 flex items-center gap-3">
                <span>
                  Doppler Pitch:{' '}
                  <strong className="text-amber-300">
                    {dopplerShiftPct >= 0 ? `+${dopplerShiftPct}%` : `${dopplerShiftPct}%`}
                  </strong>
                </span>
                <span>
                  Stereo Pan:{' '}
                  <strong className="text-sky-300">
                    {flybyDirection === 'ltr'
                      ? flybyProgress < 0.4
                        ? 'LEFT'
                        : flybyProgress > 0.6
                          ? 'RIGHT'
                          : 'CENTER'
                      : flybyProgress < 0.4
                        ? 'RIGHT'
                        : flybyProgress > 0.6
                          ? 'LEFT'
                          : 'CENTER'}
                  </strong>
                </span>
              </div>
            </div>

            {/* Flight Runway Sky Track */}
            <div className="relative h-12 rounded-[var(--aero-radius-lg)] bg-black/40 border border-amber-400/20 overflow-hidden flex items-center">
              <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 border-t border-dashed border-amber-300/30" />
              <div
                aria-hidden="true"
                className="absolute top-1/2 -translate-y-1/2 flex items-center gap-1.5"
                style={{
                  left: `${
                    flybyDirection === 'ltr'
                      ? -8 + flybyProgress * 108
                      : 102 - flybyProgress * 108
                  }%`,
                  transform: `translate(-50%, -50%) scale(${
                    0.85 + Math.sin(Math.PI * flybyProgress) * 0.45
                  }) ${flybyDirection === 'rtl' ? 'scaleX(-1)' : ''}`,
                }}
              >
                <div className="w-16 h-0.5 bg-gradient-to-r from-transparent via-amber-400/75 to-sky-300" />
                <Plane className="w-6 h-6 text-amber-300 rotate-45" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Asset Verification Summary Strip */}
      <AeroPanel padding="compact" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 text-xs text-[var(--aero-text-secondary)]">
          <ShieldCheck className="w-4 h-4 text-[var(--aero-success)] shrink-0 mt-0.5 sm:mt-0" />
          <span>
            {summary.verifiedModels === summary.totalAircraft
              ? `All ${summary.totalAircraft} aircraft feature verified non-AI 360° 3D models, genuine exterior photographs, and 5 original livery collections.`
              : `All ${summary.totalAircraft} aircraft display verified exterior photographs with ${summary.verifiedModels} interactive 360° 3D airframes.`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <AeroStatusBadge
            tone="nominal"
            label={`${summary.verifiedModels}/${summary.totalAircraft} 3D Ready`}
          />
          <AeroStatusBadge
            tone="info"
            label={`${summary.verifiedPhotos}/${summary.totalAircraft} Photos Verified`}
          />
          <AeroStatusBadge
            tone="neutral"
            icon={<Palette className="w-3 h-3 shrink-0" aria-hidden="true" />}
            label="5 Livery Collections"
          />
        </div>
      </AeroPanel>

      {/* Category Filter Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <AeroTabs<CategoryFilter>
          items={categoryTabs}
          value={selectedCategory}
          silent
          onChange={(tabId) => {
            aeroAudio.playAircraftSelect(tabId === 'All' ? 'Commercial Aircraft' : tabId);
            setSelectedCategory(tabId);
            if (ambientEnabled) {
              aeroAudio.startAmbientHangar(categoryToAmbientProfile(tabId));
            }
          }}
          ariaLabel="Aircraft categories"
        />

        <div className="relative w-full md:w-72 shrink-0">
          <Search
            className="w-4 h-4 text-[var(--aero-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by aircraft or engine..."
            aria-label="Filter aircraft catalogue"
            className="w-full min-h-10 pl-9 pr-3 py-2 text-xs rounded-[var(--aero-radius-md)] border border-[var(--aero-border)] bg-[var(--aero-surface)] text-[var(--aero-text-primary)] placeholder:text-[var(--aero-text-muted)] aero-focus-ring"
          />
        </div>
      </div>

      {/* 15-Aircraft Exhibition Grid */}
      {filteredAircraft.length === 0 ? (
        <AeroEmptyState
          icon={<Plane className="w-6 h-6" />}
          title="No matching aircraft found"
          description="Try clearing the search query or switching to All Aircraft."
          action={
            <AeroButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </AeroButton>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredAircraft.map((aircraft) => {
            const isModelReady = isAircraftModelVerifiedReady(aircraft);
            const isPhotoReady = isAircraftPhotoVerifiedReady(aircraft);
            const hasLinkedEngine = aircraft.engineCompatibility.linkedEngineLabIds.length > 0;
            const liveries = getLiveriesForAircraft(aircraft);
            const defaultLivery = getDefaultLiveryForAircraft(aircraft);

            return (
              <AeroPanel
                key={aircraft.id}
                padding="compact"
                className="group flex flex-col justify-between gap-3.5 overflow-hidden hover:border-[var(--aero-secondary)] hover:shadow-[var(--aero-shadow-md)] aero-transition"
              >
                <div className="space-y-3">
                  {/* Real Exterior Photograph Preview */}
                  <div className="relative -mx-4 -mt-4 mb-2 aspect-[16/9] bg-[#14110F] border-b border-[var(--aero-border)] overflow-hidden">
                    {isPhotoReady && aircraft.assetProvenance.photoUrl ? (
                      <>
                        <img
                          src={aircraft.assetProvenance.photoUrl}
                          alt={`${aircraft.name} exterior photograph`}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-[1.03] aero-transition"
                        />
                        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2 text-[10px] text-stone-200">
                          <span className="truncate font-medium">
                            {aircraft.assetProvenance.photoLicenseType || 'Verified Photo'}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-black/70 border border-white/15 font-mono">
                            {isModelReady ? '360° 3D + Photo' : 'Photo + Specs'}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 gap-1.5">
                        <Plane className="w-6 h-6 text-stone-500" />
                        <span className="text-[11px] font-mono">Photo Pending Verification</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <AeroMetadataLine items={[aircraft.category, aircraft.manufacturer]} />
                      <h2 className="font-display text-base font-semibold text-[var(--aero-text-primary)] truncate">
                        {aircraft.name}
                      </h2>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <AeroStatusBadge
                        tone={isModelReady ? 'nominal' : 'warning'}
                        icon={<Box className="w-3 h-3 shrink-0" aria-hidden="true" />}
                        label={isModelReady ? '3D Ready' : '3D Pending'}
                      />
                      {isPhotoReady && (
                        <AeroStatusBadge
                          tone="info"
                          icon={<Camera className="w-3 h-3 shrink-0" aria-hidden="true" />}
                          label="Photo Ready"
                        />
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed line-clamp-2">
                    {aircraft.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-0.5">
                    <div className="rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] px-2.5 py-2">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--aero-text-muted)]">
                        Powerplant
                      </div>
                      <div className="text-[11px] font-medium text-[var(--aero-text-primary)] truncate mt-0.5">
                        {aircraft.engineCompatibility.propulsionFamily} ·{' '}
                        {aircraft.engineCompatibility.engineCount}×
                      </div>
                    </div>
                    <div className="rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] px-2.5 py-2">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--aero-text-muted)]">
                        {aircraft.category === 'Helicopters' ? 'Rotor Dia.' : 'Wingspan'}
                      </div>
                      <div className="text-[11px] font-mono text-[var(--aero-text-primary)] truncate mt-0.5">
                        {aircraft.specs.wingspanOrRotor || 'Ref. pending'}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[var(--aero-radius-md)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] px-2.5 py-2 flex items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--aero-text-muted)]">
                        {liveries.length} Original Liveries
                      </div>
                      <div className="text-[11px] font-medium text-[var(--aero-text-primary)] truncate mt-0.5">
                        {defaultLivery.name}
                      </div>
                    </div>
                    <svg
                      viewBox="0 0 64 16"
                      className="w-16 h-4 rounded-sm border border-[var(--aero-border)] shrink-0"
                      aria-hidden="true"
                    >
                      <rect x="0" y="0" width="22" height="16" fill={defaultLivery.primaryColor} />
                      <rect x="22" y="0" width="16" height="16" fill={defaultLivery.secondaryColor} />
                      <rect x="38" y="0" width="14" height="16" fill={defaultLivery.accentColor} />
                      <rect x="52" y="0" width="12" height="16" fill={defaultLivery.tailColor} />
                    </svg>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--aero-border)] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--aero-text-muted)] truncate">
                    <Cpu className="w-3.5 h-3.5 shrink-0 text-[var(--aero-secondary)]" />
                    <span className="truncate">
                      {hasLinkedEngine ? 'Engine Lab Linked' : 'Specs & Reference'}
                    </span>
                  </div>

                  <AeroButton
                    variant={isModelReady ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => {
                      aeroAudio.playAircraftSelect(aircraft.category);
                      setSelectedAircraftId(aircraft.id);
                    }}
                    leftIcon={
                      isModelReady ? (
                        <Compass className="w-3.5 h-3.5" />
                      ) : (
                        <Camera className="w-3.5 h-3.5" />
                      )
                    }
                    rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    {isModelReady ? 'Explore 360°' : 'View Photo & Specs'}
                  </AeroButton>
                </div>
              </AeroPanel>
            );
          })}
        </div>
      )}
    </div>
  );
};
