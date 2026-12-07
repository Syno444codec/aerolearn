import React from 'react';
import {
  Box,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock3,
  Cpu,
  ExternalLink,
  Plane,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {
  isAircraftModelVerifiedReady,
  isAircraftPhotoVerifiedReady,
  resolveAircraftEngineCompatibility,
} from '../../data/aircraftCatalogue';
import { AircraftCatalogEntry, AssetVerificationStatus } from '../../types/aircraft';
import { AeroButton, AeroMetadataLine, AeroPanel, AeroStatusBadge } from '../ui';

export interface AircraftPlaceholderCardProps {
  aircraft: AircraftCatalogEntry;
  onOpenEngineLab?: (engineId: string) => void;
  onOpenRepairBay?: (repairType: string) => void;
  onStartTheoryActivity?: (activityId: string) => void;
  compact?: boolean;
}

function formatVerificationLabel(status: AssetVerificationStatus): string {
  switch (status) {
    case 'verified_ready':
      return '3D Model Verified';
    case 'pending_license_review':
      return '3D Model · Pending Licence Review';
    case 'pending_asset':
    default:
      return '3D Model Pending Verification';
  }
}

export const AircraftPlaceholderCard: React.FC<AircraftPlaceholderCardProps> = ({
  aircraft,
  onOpenEngineLab,
  onOpenRepairBay,
  onStartTheoryActivity,
  compact = false,
}) => {
  const modelReady = isAircraftModelVerifiedReady(aircraft);
  const photoReady = isAircraftPhotoVerifiedReady(aircraft);
  const engineLink = resolveAircraftEngineCompatibility(aircraft.id);
  const { assetProvenance, specs, plannedActivities } = aircraft;

  const specRows = [
    { label: 'Role', value: specs.role },
    { label: 'Crew / Capacity', value: specs.crewOrCapacity },
    { label: 'Wingspan / Rotor', value: specs.wingspanOrRotor },
    { label: 'Length', value: specs.length },
    { label: 'Max Takeoff Weight', value: specs.maxTakeoffWeight },
    { label: 'Cruise / Speed', value: specs.cruiseSpeed },
    { label: 'Service Ceiling', value: specs.serviceCeiling },
    { label: 'Range', value: specs.range },
  ].filter((row): row is { label: string; value: string } => Boolean(row.value));

  return (
    <AeroPanel padding={compact ? 'compact' : 'default'} className="space-y-5">
      {/* Header: Aircraft Identity & Strict Asset Status */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--aero-border)]">
        <div className="space-y-1 min-w-0">
          <AeroMetadataLine
            items={[aircraft.category, aircraft.manufacturer, aircraft.id]}
            className="text-[var(--aero-accent-text)] font-medium"
          />
          <h2 className="font-display text-xl font-semibold text-[var(--aero-text-primary)]">
            {aircraft.name}
          </h2>
          <p className="text-sm text-[var(--aero-text-secondary)] leading-relaxed max-w-3xl">
            {aircraft.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <AeroStatusBadge
            tone={photoReady ? 'info' : 'neutral'}
            icon={
              photoReady ? (
                <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <CameraOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )
            }
            label={photoReady ? 'Exterior Photo Ready' : 'Photo Pending'}
          />
          <AeroStatusBadge
            tone={modelReady ? 'nominal' : 'warning'}
            icon={<Box className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
            label={formatVerificationLabel(assetProvenance.modelVerificationStatus)}
          />
        </div>
      </div>

      {/* Verified Real Exterior Photograph OR Neutral Visual Fallback */}
      {photoReady && assetProvenance.photoUrl ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 rounded-[var(--aero-radius-lg)] overflow-hidden border border-[var(--aero-border-strong)] bg-[#071324]">
            <div className="aspect-[16/9] w-full bg-[#071324] overflow-hidden">
              <img
                src={assetProvenance.photoUrl}
                alt={`${aircraft.name} genuine exterior reference photograph`}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="px-3.5 py-2.5 bg-[#0B192C] border-t border-[#1E3352] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
              <span className="truncate">
                Photo Credit: {assetProvenance.photoAttribution || 'Verified Source'}
              </span>
              <span className="font-mono text-sky-300 shrink-0">
                Licence: {assetProvenance.photoLicenseType || 'Verified'}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-[var(--aero-radius-lg)] border border-dashed border-[var(--aero-border-strong)] bg-[var(--aero-surface-subtle)] p-4 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-[var(--aero-radius-md)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] flex items-center justify-center shrink-0">
                  <Box className="w-4 h-4 text-[var(--aero-warning-text)]" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--aero-warning-text)]">
                    3D Inspection Unavailable
                  </div>
                  <div className="text-[11px] text-[var(--aero-text-muted)]">
                    Exterior Photo & Technical Specs Active
                  </div>
                </div>
              </div>
              <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                {assetProvenance.verificationNotes}
              </p>
            </div>

            <div className="pt-3 border-t border-[var(--aero-border)] space-y-2">
              <div className="text-[11px] text-[var(--aero-text-muted)]">
                3D Model Source:{' '}
                <span className="font-mono">
                  {assetProvenance.sourceAttribution || 'Unassigned (no verified non-AI GLB yet)'}
                </span>
              </div>
              <AeroStatusBadge
                tone="neutral"
                icon={<ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                label="Zero-AI Asset Policy Enforced"
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-[var(--aero-radius-lg)] border border-dashed border-[var(--aero-border-strong)] bg-[var(--aero-surface-subtle)] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-[var(--aero-radius-md)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] flex items-center justify-center shrink-0">
                <Plane className="w-5 h-5 text-[var(--aero-warning-text)]" />
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--aero-warning-text)]">
                  Neutral Technical Placeholder · 3D Asset Pending
                </div>
                <p className="text-sm text-[var(--aero-text-secondary)] leading-relaxed">
                  {assetProvenance.verificationNotes}
                </p>
                <div className="text-xs text-[var(--aero-text-muted)]">
                  Source Attribution:{' '}
                  <span className="font-mono">
                    {assetProvenance.sourceAttribution || 'Unassigned (awaiting verified source)'}
                  </span>{' '}
                  · Licence:{' '}
                  <span className="font-mono">
                    {assetProvenance.licenseType || 'Pending licence verification'}
                  </span>
                </div>
              </div>
            </div>

            <AeroStatusBadge
              tone="neutral"
              icon={<ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
              label="Zero-AI Asset Policy Enforced"
              className="self-start sm:self-center shrink-0"
            />
          </div>
        </div>
      )}

      {/* Verified Specifications */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
            Reference Technical Specifications
          </h3>
          <span className="text-[11px] text-[var(--aero-text-muted)]">
            {specs.specsVerificationNote}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {specRows.map((row) => (
            <div
              key={row.label}
              className="rounded-[var(--aero-radius-md)] border border-[var(--aero-border)] bg-[var(--aero-surface-elevated)] px-3 py-2"
            >
              <div className="text-[11px] text-[var(--aero-text-muted)]">{row.label}</div>
              <div className="text-xs font-medium font-mono tabular-nums text-[var(--aero-text-primary)] mt-0.5">
                {row.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Powerplant & Existing Engine Lab Integration */}
      <div className="rounded-[var(--aero-radius-lg)] border border-[var(--aero-border)] bg-[var(--aero-surface-subtle)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[var(--aero-secondary)]" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--aero-text-primary)]">
              Powerplant & AeroLearn Engine Lab Mapping
            </h3>
          </div>
          <span className="text-xs font-mono text-[var(--aero-text-secondary)]">
            {aircraft.engineCompatibility.powerplantSummary}
          </span>
        </div>

        <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
          {aircraft.engineCompatibility.compatibilityNote}
        </p>

        {engineLink &&
          (engineLink.matchedEngineModels.length > 0 ||
            engineLink.linkedRepairProfileIds.length > 0) && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {engineLink.matchedEngineModels.map((engine) => (
                <AeroButton
                  key={engine.id}
                  variant="secondary"
                  size="sm"
                  onClick={() => onOpenEngineLab?.(engine.id)}
                  disabled={!onOpenEngineLab}
                  rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
                >
                  Engine Lab: {engine.name}
                </AeroButton>
              ))}
              {engineLink.linkedRepairProfileIds.map((repairType) => (
                <AeroButton
                  key={repairType}
                  variant="ghost"
                  size="sm"
                  onClick={() => onOpenRepairBay?.(repairType)}
                  disabled={!onOpenRepairBay}
                  leftIcon={<Wrench className="w-3.5 h-3.5" />}
                >
                  Repair Bay ({repairType})
                </AeroButton>
              ))}
            </div>
          )}
      </div>

      {/* Planned Activities Status */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--aero-text-muted)]">
          Learning Activities Readiness
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {plannedActivities.map((activity) => {
            const unlocked = !activity.requiresVerifiedModel || modelReady;
            return (
              <div
                key={activity.id}
                className="flex items-start justify-between gap-3 rounded-[var(--aero-radius-md)] border border-[var(--aero-border)] bg-[var(--aero-surface-elevated)] p-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--aero-text-primary)]">
                    {unlocked ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[var(--aero-success)] shrink-0" />
                    ) : (
                      <Clock3 className="w-3.5 h-3.5 text-[var(--aero-warning)] shrink-0" />
                    )}
                    <span className="truncate">{activity.title}</span>
                  </div>
                  <p className="text-xs text-[var(--aero-text-secondary)] leading-relaxed">
                    {activity.description}
                  </p>
                </div>

                {unlocked ? (
                  onStartTheoryActivity ? (
                    <AeroButton
                      variant="secondary"
                      size="sm"
                      onClick={() => onStartTheoryActivity(activity.id)}
                      className="shrink-0"
                    >
                      Open
                    </AeroButton>
                  ) : (
                    <AeroStatusBadge tone="nominal" label="Ready" className="shrink-0" />
                  )
                ) : (
                  <AeroStatusBadge tone="neutral" label="3D Pending" className="shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AeroPanel>
  );
};
