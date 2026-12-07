import * as THREE from 'three';
import { EngineModelSpec } from './aerolearn';
import { RepairEngineType } from '../lib/repairBayScene';

export type AircraftCategory =
  | 'Commercial Aircraft'
  | 'Military Aircraft'
  | 'General Aviation'
  | 'Helicopters';

export type AssetVerificationStatus =
  | 'pending_asset'
  | 'pending_license_review'
  | 'verified_ready';

export type AssetAvailabilityStatus =
  | 'unavailable'
  | 'placeholder_only'
  | 'ready';

export type AircraftPlannedActivityId =
  | 'aircraft_identification'
  | 'parts_identification'
  | 'walkaround_inspection'
  | 'zone_exploration'
  | 'knowledge_challenge'
  | 'flight_mission';

export interface AircraftPlannedActivity {
  id: AircraftPlannedActivityId;
  title: string;
  description: string;
  requiresVerifiedModel: boolean;
}

export interface AircraftTechnicalSpecs {
  role: string;
  crewOrCapacity?: string;
  wingspanOrRotor?: string;
  length?: string;
  maxTakeoffWeight?: string;
  cruiseSpeed?: string;
  serviceCeiling?: string;
  range?: string;
  specsVerificationNote: string;
}

export interface AircraftEngineCompatibility {
  powerplantSummary: string;
  engineCount: number;
  propulsionFamily: 'Turbofan' | 'Turboprop' | 'Turboshaft' | 'Piston';
  /** References verified existing ENGINE_MODELS IDs in src/data/curriculum.ts */
  linkedEngineLabIds: string[];
  /** References verified existing RepairEngineType archetypes in src/lib/repairBayScene.ts */
  linkedRepairProfileIds: RepairEngineType[];
  compatibilityNote: string;
}

export interface AssetVerificationChecklist {
  genuineAssetObtained: boolean;
  sourceDocumented: boolean;
  licenseAndRedistributionChecked: boolean;
  technicalSuitabilityReviewed: boolean;
  ownerApproved: boolean;
}

export interface AircraftAssetProvenance {
  modelVerificationStatus: AssetVerificationStatus;
  modelAvailabilityStatus: AssetAvailabilityStatus;
  modelPath: string | null;
  modelSourceUrl?: string | null;
  modelAlignmentDeg?: [number, number, number];
  modelAlignmentOrder?: THREE.EulerOrder;
  photoVerificationStatus: AssetVerificationStatus;
  photoAvailabilityStatus: AssetAvailabilityStatus;
  photoUrl: string | null;
  photoAttribution?: string | null;
  photoLicenseType?: string | null;
  photoLicenseUrl?: string | null;
  photoSourceUrl?: string | null;
  photoVerificationNotes?: string;
  photoChecklist?: AssetVerificationChecklist;
  sourceAttribution: string | null;
  licenseType: string | null;
  licenseUrl: string | null;
  verificationNotes: string;
  aiGeneratedAssetProhibited: true;
  checklist: AssetVerificationChecklist;
}

export type LiveryCollectionId =
  | 'malaysian'
  | 'international'
  | 'modern'
  | 'aerolearn'
  | 'special';

export type LiveryFinish = 'gloss' | 'metallic' | 'satin' | 'matte';

export type LiveryPatternId =
  | 'wau-ribbon'
  | 'dual-cheatline'
  | 'chevron-sweep'
  | 'aerolearn-telemetry'
  | 'special-heritage';

export interface AircraftLivery {
  id: string;
  name: string;
  collection: LiveryCollectionId;
  collectionLabel: string;
  tagline: string;
  description: string;
  finish: LiveryFinish;
  pattern: LiveryPatternId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  bellyColor: string;
  tailColor: string;
  trimColor: string;
  canopyColor: string;
  isDefault?: boolean;
  /** Optional restriction/tailoring by aircraft ID or category */
  aircraftIds?: string[];
  categories?: AircraftCategory[];
}

export interface AircraftCatalogEntry {
  id: string;
  name: string;
  shortName: string;
  category: AircraftCategory;
  manufacturer: string;
  description: string;
  specs: AircraftTechnicalSpecs;
  engineCompatibility: AircraftEngineCompatibility;
  plannedActivities: AircraftPlannedActivity[];
  assetProvenance: AircraftAssetProvenance;
  defaultLiveryId?: string;
}

export interface ResolvedAircraftEngineLink {
  aircraftId: string;
  aircraftName: string;
  powerplantSummary: string;
  compatibilityNote: string;
  matchedEngineModels: EngineModelSpec[];
  linkedRepairProfileIds: RepairEngineType[];
}

