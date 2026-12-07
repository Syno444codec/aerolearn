import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Box,
  Camera,
  Check,
  Compass,
  Cpu,
  ExternalLink,
  Maximize2,
  Minimize2,
  Palette,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Wrench,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AIRCRAFT_CATALOGUE,
  isAircraftModelVerifiedReady,
  isAircraftPhotoVerifiedReady,
  resolveAircraftEngineCompatibility,
} from '../../data/aircraftCatalogue';
import {
  getDefaultLiveryForAircraft,
  getLiveriesForAircraft,
  getLiveryByIdForAircraft,
  LIVERY_COLLECTIONS,
} from '../../data/aircraftLiveries';
import { aeroAudio } from '../../lib/audio';
import {
  AIRCRAFT_CAMERA_PRESETS,
  AircraftCameraPresetId,
  AircraftHangarViewportController,
  createAircraftHangarViewport,
  HangarViewportStatus,
} from '../../lib/three/aircraftHangarScene';
import { LoadedAircraftModel, ModelLoadProgress } from '../../lib/three/assetLoader';
import {
  AircraftCatalogEntry,
  AircraftLivery,
  LiveryCollectionId,
} from '../../types/aircraft';
import { AeroButton, AeroMetadataLine, AeroPanel, AeroProgressBar, AeroStatusBadge } from '../ui';
import { AircraftPlaceholderCard } from './AircraftPlaceholderCard';

export interface AircraftExplorerViewProps {
  aircraft: AircraftCatalogEntry;
  onSelectAircraft: (aircraftId: string) => void;
  onBackToHangar: () => void;
  onOpenEngineLab: () => void;
  onOpenRepairBay: () => void;
}

type ExplorerStageMode = '3d' | 'photo';
type LiveryFilterTab = 'all' | LiveryCollectionId;

export const AircraftExplorerView: React.FC<AircraftExplorerViewProps> = ({
  aircraft,
  onSelectAircraft,
  onBackToHangar,
  onOpenEngineLab,
  onOpenRepairBay,
}) => {
  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const stageMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<AircraftHangarViewportController | null>(null);

  const modelVerified = isAircraftModelVerifiedReady(aircraft);
  const photoVerified = isAircraftPhotoVerifiedReady(aircraft);
  const engineLink = resolveAircraftEngineCompatibility(aircraft.id);

  const availableLiveries = useMemo(() => getLiveriesForAircraft(aircraft), [aircraft]);
  const defaultLivery = useMemo(() => getDefaultLiveryForAircraft(aircraft), [aircraft]);

  const [viewMode, setViewMode] = useState<ExplorerStageMode>(modelVerified ? '3d' : 'photo');
  const [viewportStatus, setViewportStatus] = useState<HangarViewportStatus>(
    modelVerified ? 'loading' : 'placeholder'
  );
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [loadProgress, setLoadProgress] = useState<ModelLoadProgress | null>(null);
  const [modelStats, setModelStats] = useState<LoadedAircraftModel['stats'] | null>(null);
  const [activePreset, setActivePreset] = useState<AircraftCameraPresetId>('isometric');
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [selectedLiveryId, setSelectedLiveryId] = useState<string>(defaultLivery.id);
  const [liveryFilter, setLiveryFilter] = useState<LiveryFilterTab>('all');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const activeLivery = useMemo(
    () => getLiveryByIdForAircraft(aircraft, selectedLiveryId),
    [aircraft, selectedLiveryId]
  );

  const activeLiveryRef = useRef<AircraftLivery>(activeLivery);
  activeLiveryRef.current = activeLivery;

  const filteredLiveries = useMemo(() => {
    if (liveryFilter === 'all') return availableLiveries;
    return availableLiveries.filter((livery) => livery.collection === liveryFilter);
  }, [availableLiveries, liveryFilter]);

  useEffect(() => {
    const nextDefault = getDefaultLiveryForAircraft(aircraft);
    setViewMode(modelVerified ? '3d' : 'photo');
    setActivePreset('isometric');
    setAutoRotate(false);
    setLiveryFilter('all');
    setSelectedLiveryId(nextDefault.id);
    activeLiveryRef.current = nextDefault;
  }, [aircraft, modelVerified]);

  // Listen to native fullscreen exit & ESC key for expanded stage mode
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        }
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  const toggleFullscreen = async () => {
    aeroAudio.playAviationSound('fullscreenToggle');
    const next = !isFullscreen;
    setIsFullscreen(next);
    if (next && stageWrapperRef.current && typeof stageWrapperRef.current.requestFullscreen === 'function') {
      try {
        await stageWrapperRef.current.requestFullscreen();
      } catch {
        // Overlay fullscreen fallback already active via isFullscreen state
      }
    } else if (!next && document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore
      }
    }
  };

  useEffect(() => {
    if (!modelVerified || viewMode !== '3d') {
      if (!modelVerified) {
        setViewportStatus('placeholder');
        setStatusMessage(aircraft.assetProvenance.verificationNotes);
      }
      setLoadProgress(null);
      setModelStats(null);
      return;
    }

    const container = stageMountRef.current;
    if (!container) return;

    const controller = createAircraftHangarViewport(container, {
      onStatusChange: (status, detail) => {
        setViewportStatus(status);
        setStatusMessage(detail || '');
      },
      onProgress: (prog) => setLoadProgress(prog),
      onModelLoaded: (stats) => setModelStats(stats),
      onUserOrbit: () => aeroAudio.playAviationSound('rotateTick'),
      onUserZoom: () => aeroAudio.playAviationSound('zoomServo'),
    });
    controllerRef.current = controller;
    controller.setAutoRotate(autoRotate);
    void controller.loadAircraft(aircraft, activeLiveryRef.current);

    return () => {
      controller.cancelLoading();
      controller.dispose();
      controllerRef.current = null;
    };
  }, [aircraft, modelVerified, viewMode, reloadNonce]);

  useEffect(() => {
    controllerRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  const handleSelectLivery = (livery: AircraftLivery) => {
    aeroAudio.playAviationSound('liverySwap');
    setSelectedLiveryId(livery.id);
    controllerRef.current?.setLivery(livery);
    if (viewMode !== '3d' && modelVerified) {
      setViewMode('3d');
    }
  };

  const handlePresetClick = (presetId: AircraftCameraPresetId) => {
    aeroAudio.playAviationSound('rotateTick');
    setActivePreset(presetId);
    controllerRef.current?.setCameraPreset(presetId);
  };

  const handleResetCamera = () => {
    aeroAudio.playAviationSound('zoomServo');
    setAutoRotate(false);
    setActivePreset('isometric');
    controllerRef.current?.resetView();
  };

  const progressPct =
    loadProgress?.ratio !== null && loadProgress?.ratio !== undefined
      ? Math.round(loadProgress.ratio * 100)
      : 0;

  return (
    <div className="aero-section-stack">
      {/* Explorer HUD Header Bar */}
      <AeroPanel padding="compact" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <AeroButton
            variant="secondary"
            size="sm"
            onClick={() => {
              aeroAudio.playUiSound('nav');
              controllerRef.current?.cancelLoading();
              onBackToHangar();
            }}
            leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
          >
            Back to Hangar
          </AeroButton>

          <div className="min-w-0">
            <AeroMetadataLine items={[aircraft.category, aircraft.manufacturer]} />
            <h1 className="font-display text-lg sm:text-xl font-semibold text-[var(--aero-text-primary)] truncate">
              {aircraft.name} — {modelVerified ? '360° Aerospace Studio' : 'Reference Dossier'}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {modelVerified && (
            <div
              className="inline-flex rounded-[var(--aero-radius-md)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] p-0.5"
              role="group"
              aria-label="Aircraft view mode"
            >
              <button
                type="button"
                onClick={() => {
                  aeroAudio.playUiSound('tab');
                  setViewMode('3d');
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[var(--aero-radius-sm)] aero-transition cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-[var(--aero-primary)] text-white dark:text-[#090D16]'
                    : 'text-[var(--aero-text-secondary)] hover:text-[var(--aero-text-primary)]'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                3D View
              </button>
              <button
                type="button"
                onClick={() => {
                  aeroAudio.playUiSound('tab');
                  setViewMode('photo');
                }}
                disabled={!photoVerified}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[var(--aero-radius-sm)] aero-transition cursor-pointer disabled:opacity-50 ${
                  viewMode === 'photo'
                    ? 'bg-[var(--aero-primary)] text-white dark:text-[#090D16]'
                    : 'text-[var(--aero-text-secondary)] hover:text-[var(--aero-text-primary)]'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                Photo View
              </button>
            </div>
          )}

          <label htmlFor="explorer-aircraft-switch" className="sr-only">
            Switch Aircraft
          </label>
          <select
            id="explorer-aircraft-switch"
            value={aircraft.id}
            onChange={(e) => onSelectAircraft(e.target.value)}
            className="min-h-9 rounded-[var(--aero-radius-md)] border border-[var(--aero-border)] bg-[var(--aero-surface)] px-3 py-1.5 text-xs font-medium text-[var(--aero-text-primary)] aero-focus-ring cursor-pointer"
          >
            {AIRCRAFT_CATALOGUE.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({isAircraftModelVerifiedReady(item) ? '3D + Photo' : 'Photo Only'})
              </option>
            ))}
          </select>

          <AeroStatusBadge
            tone={modelVerified ? 'nominal' : 'warning'}
            label={modelVerified ? '3D Model Verified' : '3D Model Pending'}
          />
        </div>
      </AeroPanel>

      {!modelVerified ? (
        <AircraftPlaceholderCard
          aircraft={aircraft}
          onOpenEngineLab={
            engineLink && engineLink.matchedEngineModels.length > 0
              ? () => onOpenEngineLab()
              : undefined
          }
          onOpenRepairBay={
            engineLink && engineLink.linkedRepairProfileIds.length > 0
              ? () => onOpenRepairBay()
              : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Interactive 360° Aerospace Graphite Stage OR Exterior Photo Mode */}
          <div className="xl:col-span-8 space-y-3">
            {viewMode === 'photo' && photoVerified && aircraft.assetProvenance.photoUrl ? (
              <div className="rounded-[var(--aero-radius-xl)] border border-cyan-500/30 bg-[#0D1117] overflow-hidden shadow-[var(--aero-shadow-lg)]">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-white/10 bg-[#121821]">
                  <div className="flex items-center gap-2 text-xs text-cyan-200 font-medium">
                    <Camera className="w-4 h-4 text-cyan-400" />
                    <span>Verified Genuine Exterior Photograph</span>
                  </div>
                  <AeroButton
                    variant="secondary"
                    size="sm"
                    leftIcon={<Box className="w-3.5 h-3.5" />}
                    onClick={() => {
                      aeroAudio.playUiSound('tab');
                      setViewMode('3d');
                    }}
                  >
                    Switch to 3D View
                  </AeroButton>
                </div>

                <div className="aspect-[16/9] w-full bg-[#090D12] overflow-hidden">
                  <img
                    src={aircraft.assetProvenance.photoUrl}
                    alt={`${aircraft.name} genuine exterior reference photograph`}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="px-4 py-3 border-t border-white/10 bg-[#121821] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
                  <span>
                    Photographer / Source:{' '}
                    <strong className="text-white">
                      {aircraft.assetProvenance.photoAttribution}
                    </strong>
                  </span>
                  <span className="font-mono text-cyan-300">
                    Licence: {aircraft.assetProvenance.photoLicenseType}
                  </span>
                </div>
              </div>
            ) : (
              <div
                ref={stageWrapperRef}
                className={
                  isFullscreen
                    ? 'fixed inset-0 z-50 bg-[#0A0E14] flex flex-col justify-between overflow-hidden'
                    : 'relative rounded-[var(--aero-radius-xl)] border border-cyan-500/30 bg-[#0D1117] overflow-hidden shadow-[var(--aero-shadow-lg)]'
                }
              >
                {/* Solid High-Contrast Aerospace HUD Header (Zero backdrop-blur over WebGL) */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-white/10 bg-[#121821]">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-cyan-200 font-medium">
                    <Compass className="w-4 h-4 text-cyan-400" />
                    <span>Drag 360° · Pinch or scroll zoom</span>
                    <span className="hidden sm:inline text-slate-500">·</span>
                    <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
                      <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                      {activeLivery.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        aeroAudio.playAviationSound('rotateTick');
                        controllerRef.current?.rotateBy(-Math.PI / 6);
                      }}
                      aria-label="Rotate camera left"
                      title="Orbit Left"
                      className="p-1.5 rounded-[var(--aero-radius-sm)] bg-[#1C2432] text-slate-200 hover:bg-[#273347] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        aeroAudio.playAviationSound('rotateTick');
                        controllerRef.current?.rotateBy(Math.PI / 6);
                      }}
                      aria-label="Rotate camera right"
                      title="Orbit Right"
                      className="p-1.5 rounded-[var(--aero-radius-sm)] bg-[#1C2432] text-slate-200 hover:bg-[#273347] cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        aeroAudio.playAviationSound('zoomServo');
                        controllerRef.current?.zoomBy(0.84);
                      }}
                      aria-label="Zoom in"
                      title="Zoom In"
                      className="p-1.5 rounded-[var(--aero-radius-sm)] bg-[#1C2432] text-slate-200 hover:bg-[#273347] cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        aeroAudio.playAviationSound('zoomServo');
                        controllerRef.current?.zoomBy(1.18);
                      }}
                      aria-label="Zoom out"
                      title="Zoom Out"
                      className="p-1.5 rounded-[var(--aero-radius-sm)] bg-[#1C2432] text-slate-200 hover:bg-[#273347] cursor-pointer"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleFullscreen()}
                      aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
                      title={isFullscreen ? 'Exit Full Screen (ESC)' : 'Full-Screen Stage'}
                      className="ml-1 inline-flex items-center gap-1 px-2 py-1.5 rounded-[var(--aero-radius-sm)] bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/30 text-[11px] font-semibold cursor-pointer"
                    >
                      {isFullscreen ? (
                        <>
                          <Minimize2 className="w-3.5 h-3.5" />
                          <span>Exit</span>
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Full Screen</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* WebGL Canvas Container */}
                <div
                  className={
                    isFullscreen
                      ? 'relative flex-1 w-full min-h-[360px]'
                      : 'relative engine-stage-box h-[340px] sm:h-[460px] lg:h-[500px] w-full'
                  }
                >
                  <div
                    ref={stageMountRef}
                    className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
                  />

                  {viewportStatus === 'loading' && (
                    <div className="absolute inset-0 bg-[#0D1117]/90 flex flex-col items-center justify-center p-6 text-center z-10">
                      <div className="w-full max-w-xs space-y-3">
                        <div className="text-sm font-semibold text-white">
                          Loading Verified 3D Aircraft Model...
                        </div>
                        <AeroProgressBar
                          value={progressPct}
                          max={100}
                          label={loadProgress?.phase ? `Phase: ${loadProgress.phase}` : 'Fetching GLB'}
                          valueLabel={loadProgress?.ratio !== null ? `${progressPct}%` : 'Streaming'}
                          tone="cyan"
                          inverted
                        />
                        <AeroButton
                          variant="secondary"
                          size="sm"
                          onClick={() => controllerRef.current?.cancelLoading()}
                        >
                          Cancel Load
                        </AeroButton>
                      </div>
                    </div>
                  )}

                  {(viewportStatus === 'error' ||
                    viewportStatus === 'webgl-unavailable' ||
                    viewportStatus === 'context-lost') && (
                    <div className="absolute inset-0 bg-[#0D1117]/94 flex flex-col items-center justify-center p-6 text-center z-10">
                      <div className="max-w-md space-y-3">
                        <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
                        <div className="text-sm font-semibold text-white">
                          {viewportStatus === 'webgl-unavailable'
                            ? 'WebGL 3D Unavailable on Device'
                            : viewportStatus === 'context-lost'
                              ? 'WebGL Context Interrupted'
                              : 'Failed to Load 3D Aircraft Asset'}
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{statusMessage}</p>
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <AeroButton
                            variant="accent"
                            size="sm"
                            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                            onClick={() => setReloadNonce((n) => n + 1)}
                          >
                            Retry 3D Stage
                          </AeroButton>
                          {photoVerified && (
                            <AeroButton
                              variant="secondary"
                              size="sm"
                              leftIcon={<Camera className="w-3.5 h-3.5" />}
                              onClick={() => setViewMode('photo')}
                            >
                              Open Exterior Photo
                            </AeroButton>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Camera Presets & Auto-Orbit Control Dock */}
                <div className="px-4 py-3 border-t border-white/10 bg-[#121821] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {AIRCRAFT_CAMERA_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handlePresetClick(preset.id)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] border aero-transition cursor-pointer ${
                          activePreset === preset.id
                            ? 'bg-cyan-600 text-white border-cyan-400'
                            : 'bg-[#1C2432] text-slate-200 border-[#2D384B] hover:bg-[#273347]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        aeroAudio.playUiSound('click');
                        setAutoRotate((a) => !a);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] border aero-transition cursor-pointer ${
                        autoRotate
                          ? 'bg-amber-400 text-stone-950 border-amber-300'
                          : 'bg-[#1C2432] text-slate-200 border-[#2D384B] hover:bg-[#273347]'
                      }`}
                    >
                      {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {autoRotate ? 'Auto-Orbit On' : 'Auto-Orbit'}
                    </button>
                    <button
                      type="button"
                      onClick={handleResetCamera}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] bg-[#1C2432] text-slate-200 border border-[#2D384B] hover:bg-[#273347] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Camera
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Global Original Livery Selector Studio */}
            <AeroPanel padding="compact" className="space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[var(--aero-border)]">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-[var(--aero-secondary)] shrink-0" />
                    <h2 className="font-display text-sm sm:text-base font-semibold text-[var(--aero-text-primary)]">
                      Global Livery Studio — {aircraft.shortName}
                    </h2>
                  </div>
                  <p className="text-xs text-[var(--aero-text-secondary)]">
                    Active:{' '}
                    <span className="font-semibold text-[var(--aero-text-primary)]">
                      {activeLivery.name}
                    </span>{' '}
                    · {activeLivery.collectionLabel} ·{' '}
                    <span className="uppercase font-mono text-[11px]">{activeLivery.finish}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-[var(--aero-text-muted)] shrink-0">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  <span>Instant 3D paint swap · Original aviation designs</span>
                </div>
              </div>

              <div
                className="flex flex-wrap items-center gap-1.5"
                role="tablist"
                aria-label="Livery collections"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={liveryFilter === 'all'}
                  onClick={() => {
                    aeroAudio.playUiSound('tab');
                    setLiveryFilter('all');
                  }}
                  className={`min-h-9 px-3 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] border aero-transition cursor-pointer aero-focus-ring ${
                    liveryFilter === 'all'
                      ? 'bg-[var(--aero-primary)] text-white dark:text-[#090D16] border-[var(--aero-primary)]'
                      : 'bg-[var(--aero-surface-subtle)] text-[var(--aero-text-secondary)] border-[var(--aero-border)] hover:text-[var(--aero-text-primary)]'
                  }`}
                >
                  All ({availableLiveries.length})
                </button>
                {LIVERY_COLLECTIONS.map((col) => {
                  const count = availableLiveries.filter((l) => l.collection === col.id).length;
                  if (count === 0) return null;
                  const isTabActive = liveryFilter === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      role="tab"
                      aria-selected={isTabActive}
                      onClick={() => {
                        aeroAudio.playUiSound('tab');
                        setLiveryFilter(col.id);
                      }}
                      className={`min-h-9 px-3 py-1.5 text-xs font-medium rounded-[var(--aero-radius-md)] border aero-transition cursor-pointer aero-focus-ring ${
                        isTabActive
                          ? 'bg-[var(--aero-primary)] text-white dark:text-[#090D16] border-[var(--aero-primary)]'
                          : 'bg-[var(--aero-surface-subtle)] text-[var(--aero-text-secondary)] border-[var(--aero-border)] hover:text-[var(--aero-text-primary)]'
                      }`}
                    >
                      {col.shortLabel} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredLiveries.map((livery) => {
                  const isSelected = livery.id === activeLivery.id;
                  return (
                    <button
                      key={livery.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectLivery(livery)}
                      className={`group text-left p-2.5 rounded-[var(--aero-radius-md)] border aero-transition cursor-pointer aero-focus-ring flex flex-col justify-between gap-2 min-h-[84px] ${
                        isSelected
                          ? 'bg-[#121821] text-white border-cyan-400 shadow-[var(--aero-shadow-sm)]'
                          : 'bg-[var(--aero-surface-subtle)] text-[var(--aero-text-primary)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div
                            className={`text-[10px] uppercase tracking-wider font-mono ${
                              isSelected ? 'text-cyan-300' : 'text-[var(--aero-text-muted)]'
                            }`}
                          >
                            {livery.collectionLabel}
                          </div>
                          <div className="text-xs font-semibold truncate mt-0.5">{livery.name}</div>
                        </div>

                        {isSelected ? (
                          <span className="w-5 h-5 rounded-full bg-cyan-500 text-slate-950 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" aria-hidden="true" />
                          </span>
                        ) : livery.isDefault ? (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--aero-surface)] border border-[var(--aero-border)] text-[var(--aero-text-muted)] shrink-0">
                            Default
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <svg
                          viewBox="0 0 120 18"
                          className="w-28 h-4 rounded-sm border border-black/20 shrink-0"
                          aria-label={`${livery.name} colour scheme preview`}
                        >
                          <rect x="0" y="0" width="42" height="12" fill={livery.primaryColor} />
                          <rect x="0" y="12" width="42" height="6" fill={livery.bellyColor} />
                          <rect x="42" y="0" width="28" height="18" fill={livery.secondaryColor} />
                          <rect x="70" y="0" width="22" height="18" fill={livery.accentColor} />
                          <rect x="92" y="0" width="18" height="18" fill={livery.tailColor} />
                          <rect x="110" y="0" width="10" height="18" fill={livery.trimColor} />
                        </svg>
                        <span
                          className={`text-[10px] font-mono uppercase ${
                            isSelected ? 'text-amber-300' : 'text-[var(--aero-text-muted)]'
                          }`}
                        >
                          {livery.finish}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </AeroPanel>
          </div>

          {/* Right Specifications & Reference Dossier Sidebar */}
          <AeroPanel className="xl:col-span-4 space-y-4">
            {viewMode === '3d' && photoVerified && aircraft.assetProvenance.photoUrl && (
              <button
                type="button"
                onClick={() => {
                  aeroAudio.playUiSound('tab');
                  setViewMode('photo');
                }}
                className="group w-full text-left rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] overflow-hidden bg-[#0D1117] hover:border-[var(--aero-secondary)] aero-transition cursor-pointer"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  <img
                    src={aircraft.assetProvenance.photoUrl}
                    alt={`${aircraft.name} reference photo`}
                    className="w-full h-full object-cover group-hover:scale-[1.02] aero-transition"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2 text-[11px] text-white">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Camera className="w-3.5 h-3.5 text-cyan-300" />
                      Exterior Reference Photo
                    </span>
                    <span className="text-cyan-300 font-mono">Open Photo →</span>
                  </div>
                </div>
              </button>
            )}

            <div className="space-y-1.5 pb-3 border-b border-[var(--aero-border)]">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
                Airframe Briefing
              </div>
              <p className="text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                {aircraft.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {aircraft.specs.wingspanOrRotor && (
                <div className="p-2.5 rounded-[var(--aero-radius-md)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)]">
                  <div className="text-[11px] text-[var(--aero-text-muted)]">Wingspan / Rotor</div>
                  <div className="text-xs font-mono font-medium text-[var(--aero-text-primary)] mt-0.5">
                    {aircraft.specs.wingspanOrRotor}
                  </div>
                </div>
              )}
              {aircraft.specs.length && (
                <div className="p-2.5 rounded-[var(--aero-radius-md)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)]">
                  <div className="text-[11px] text-[var(--aero-text-muted)]">Length</div>
                  <div className="text-xs font-mono font-medium text-[var(--aero-text-primary)] mt-0.5">
                    {aircraft.specs.length}
                  </div>
                </div>
              )}
              {aircraft.specs.cruiseSpeed && (
                <div className="p-2.5 rounded-[var(--aero-radius-md)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)]">
                  <div className="text-[11px] text-[var(--aero-text-muted)]">Cruise Speed</div>
                  <div className="text-xs font-mono font-medium text-[var(--aero-text-primary)] mt-0.5">
                    {aircraft.specs.cruiseSpeed}
                  </div>
                </div>
              )}
              {aircraft.specs.serviceCeiling && (
                <div className="p-2.5 rounded-[var(--aero-radius-md)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)]">
                  <div className="text-[11px] text-[var(--aero-text-muted)]">Ceiling</div>
                  <div className="text-xs font-mono font-medium text-[var(--aero-text-primary)] mt-0.5">
                    {aircraft.specs.serviceCeiling}
                  </div>
                </div>
              )}
            </div>

            {engineLink && (
              <div className="p-3.5 rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--aero-text-primary)]">
                  <Cpu className="w-4 h-4 text-[var(--aero-secondary)]" />
                  <span>{engineLink.powerplantSummary}</span>
                </div>
                <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                  {engineLink.compatibilityNote}
                </p>
                <div className="flex flex-wrap gap-2">
                  {engineLink.matchedEngineModels.map((engine) => (
                    <AeroButton
                      key={engine.id}
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        aeroAudio.playUiSound('nav');
                        onOpenEngineLab();
                      }}
                      rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
                    >
                      Engine Lab: {engine.name}
                    </AeroButton>
                  ))}
                  {engineLink.linkedRepairProfileIds.map((rType) => (
                    <AeroButton
                      key={rType}
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        aeroAudio.playUiSound('nav');
                        onOpenRepairBay();
                      }}
                      leftIcon={<Wrench className="w-3.5 h-3.5" />}
                    >
                      Repair Bay
                    </AeroButton>
                  ))}
                </div>
              </div>
            )}

            <div className="p-3 rounded-[var(--aero-radius-md)] border border-[var(--aero-border)] bg-[var(--aero-surface-elevated)] space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--aero-success-text)]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified Asset Attribution</span>
              </div>
              <div className="text-[var(--aero-text-secondary)]">
                3D Model: {aircraft.assetProvenance.sourceAttribution}
              </div>
              <div className="text-[var(--aero-text-muted)] font-mono">
                3D Licence: {aircraft.assetProvenance.licenseType}
              </div>
              {photoVerified && (
                <>
                  <div className="text-[var(--aero-text-secondary)] pt-1 border-t border-[var(--aero-border)]">
                    Photo: {aircraft.assetProvenance.photoAttribution}
                  </div>
                  <div className="text-[var(--aero-text-muted)] font-mono">
                    Photo Licence: {aircraft.assetProvenance.photoLicenseType}
                  </div>
                </>
              )}
              {modelStats && (
                <div className="text-[11px] font-mono text-[var(--aero-text-muted)] pt-1 border-t border-[var(--aero-border)]">
                  {modelStats.meshCount} meshes · {modelStats.triangleCount.toLocaleString()} tris
                </div>
              )}
            </div>
          </AeroPanel>
        </div>
      )}
    </div>
  );
};
