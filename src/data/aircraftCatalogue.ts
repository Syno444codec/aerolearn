import * as THREE from 'three';
import { ENGINE_MODELS } from './curriculum';
import {
  AircraftAssetProvenance,
  AircraftCatalogEntry,
  AircraftCategory,
  AircraftPlannedActivity,
  AssetVerificationChecklist,
  AssetVerificationStatus,
  ResolvedAircraftEngineLink,
} from '../types/aircraft';

const ALL_TRUE_CHECKLIST: AssetVerificationChecklist = {
  genuineAssetObtained: true,
  sourceDocumented: true,
  licenseAndRedistributionChecked: true,
  technicalSuitabilityReviewed: true,
  ownerApproved: true,
};

const ALL_FALSE_CHECKLIST: AssetVerificationChecklist = {
  genuineAssetObtained: false,
  sourceDocumented: false,
  licenseAndRedistributionChecked: false,
  technicalSuitabilityReviewed: false,
  ownerApproved: false,
};

interface VerifiedPhotoInput {
  photoUrl: string;
  photoAttribution: string;
  photoLicenseType: string;
  photoLicenseUrl: string;
  photoSourceUrl: string;
  photoVerificationNotes?: string;
}

interface VerifiedModelInput {
  modelPath: string;
  sourceAttribution: string;
  licenseType: string;
  licenseUrl: string;
  modelSourceUrl: string;
  modelAlignmentDeg: [number, number, number];
  modelAlignmentOrder: THREE.EulerOrder;
  verificationNotes: string;
}

interface PendingModelInput {
  status: Exclude<AssetVerificationStatus, 'verified_ready'>;
  verificationNotes: string;
}

function createProvenanceWithVerifiedPhoto(
  photo: VerifiedPhotoInput,
  model: VerifiedModelInput | PendingModelInput
): AircraftAssetProvenance {
  const isModelReady = 'modelPath' in model;
  return {
    modelVerificationStatus: isModelReady ? 'verified_ready' : model.status,
    modelAvailabilityStatus: isModelReady ? 'ready' : 'placeholder_only',
    modelPath: isModelReady ? model.modelPath : null,
    modelSourceUrl: isModelReady ? model.modelSourceUrl : null,
    modelAlignmentDeg: isModelReady ? model.modelAlignmentDeg : undefined,
    modelAlignmentOrder: isModelReady ? model.modelAlignmentOrder : undefined,
    photoVerificationStatus: 'verified_ready',
    photoAvailabilityStatus: 'ready',
    photoUrl: photo.photoUrl,
    photoAttribution: photo.photoAttribution,
    photoLicenseType: photo.photoLicenseType,
    photoLicenseUrl: photo.photoLicenseUrl,
    photoSourceUrl: photo.photoSourceUrl,
    photoVerificationNotes:
      photo.photoVerificationNotes ??
      'Genuine unwatermarked exterior photograph visually verified and stored locally.',
    photoChecklist: { ...ALL_TRUE_CHECKLIST },
    sourceAttribution: isModelReady ? model.sourceAttribution : null,
    licenseType: isModelReady ? model.licenseType : null,
    licenseUrl: isModelReady ? model.licenseUrl : null,
    verificationNotes: model.verificationNotes,
    aiGeneratedAssetProhibited: true,
    checklist: isModelReady ? { ...ALL_TRUE_CHECKLIST } : { ...ALL_FALSE_CHECKLIST },
  };
}

function buildDefaultPlannedActivities(
  aircraftShortName: string,
  walkaroundFocus: string,
  flightProfileLabel: string
): AircraftPlannedActivity[] {
  return [
    {
      id: 'aircraft_identification',
      title: 'Aircraft Type Recognition',
      description: `Identify distinguishing airframe geometry, empennage, and nacelle configuration of the ${aircraftShortName}.`,
      requiresVerifiedModel: false,
    },
    {
      id: 'zone_exploration',
      title: '360° Exterior Zone Exploration',
      description: `Inspect exterior airframe zones, access panels, and primary structural assemblies on the ${aircraftShortName}.`,
      requiresVerifiedModel: true,
    },
    {
      id: 'parts_identification',
      title: 'Airframe Parts Identification',
      description: `Locate primary flight controls, high-lift devices, landing gear, and propulsion mounts on the ${aircraftShortName}.`,
      requiresVerifiedModel: true,
    },
    {
      id: 'walkaround_inspection',
      title: 'Pre-Flight Walkaround Inspection',
      description: `Simulated educational walkaround inspection focusing on ${walkaroundFocus}.`,
      requiresVerifiedModel: true,
    },
    {
      id: 'knowledge_challenge',
      title: 'Airframe & Systems Knowledge Challenge',
      description: `Formative engineering and maintenance concept challenge tailored to the ${aircraftShortName}.`,
      requiresVerifiedModel: false,
    },
    {
      id: 'flight_mission',
      title: `${flightProfileLabel} Flight Mission`,
      description: `Interactive educational flight envelope and systems monitoring mission for the ${aircraftShortName}.`,
      requiresVerifiedModel: true,
    },
  ];
}

export const AIRCRAFT_CATALOGUE: readonly AircraftCatalogEntry[] = [
  // =========================================================================
  // COMMERCIAL AIRCRAFT (1–8)
  // =========================================================================
  {
    id: 'boeing-737',
    name: 'Boeing 737 (NG / MAX study)',
    shortName: 'Boeing 737',
    category: 'Commercial Aircraft',
    manufacturer: 'Boeing Commercial Airplanes',
    description:
      'Short-to-medium range twin-engine narrowbody airliner family featuring a low-wing configuration, underwing podded high-bypass turbofans, and a forward-retracting tricycle landing gear.',
    specs: {
      role: 'Narrowbody Twin-Jet Commercial Airliner',
      crewOrCapacity: '2 flight crew · ~162–210 passengers (typical 2-class)',
      wingspanOrRotor: '35.79 m (737-800 winglets) / 35.9 m (737 MAX)',
      length: '39.5 m (737-800) / 39.52 m (MAX 8)',
      maxTakeoffWeight: '79,015 kg (737-800) / 82,191 kg (MAX 8)',
      cruiseSpeed: 'Mach 0.785 – 0.79',
      serviceCeiling: '41,000 ft (12,500 m)',
      range: '~2,935 – 3,550 nmi',
      specsVerificationNote:
        'General educational reference specifications (Boeing 737-800 / MAX 8 study comparison); consult OEM Airplane Characteristics for Airport Planning / AMM for exact tail-number limits.',
    },
    engineCompatibility: {
      powerplantSummary: '2 × CFM56-7B (737 NG) / 2 × CFM LEAP-1B (737 MAX)',
      engineCount: 2,
      propulsionFamily: 'Turbofan',
      linkedEngineLabIds: ['cfm56-7b'],
      linkedRepairProfileIds: ['turbofan'],
      compatibilityNote:
        '737 NG directly pairs with the existing CFM56-7B model in the 3D Engine Lab and Turbofan profile in the 3D Repair Bay.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Boeing 737',
      'flat-bottomed nacelle lip clearance, vortex generators, winglet tips, and main gear wheel wells',
      'Narrowbody Short-Haul'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/boeing-737/photo.jpg',
        photoAttribution: 'MarcelX42 via Wikimedia Commons (Berlin Brandenburg Airport Icelandair Boeing 737-8 MAX)',
        photoLicenseType: 'CC BY-SA 4.0',
        photoLicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
        photoSourceUrl:
          'https://commons.wikimedia.org/wiki/File:Berlin_Brandenburg_Airport_Icelandair_Boeing_737-8_MAX_TF-ICY_(DSC07832).jpg',
      },
      {
        modelPath: '/assets/aircraft/boeing-737/model.glb',
        sourceAttribution: 'Andres Morfin Veytia (amvlab/aircraft-models)',
        licenseType: 'CC BY 4.0',
        licenseUrl: 'https://github.com/amvlab/aircraft-models/blob/main/LICENSE',
        modelSourceUrl: 'https://github.com/amvlab/aircraft-models/blob/main/B737.glb',
        modelAlignmentDeg: [0, -90, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified logo-free Boeing 737 GLB (2,670 triangles, embedded texture) from amvlab/aircraft-models under CC BY 4.0 and verified Wikimedia Commons exterior photograph.',
      }
    ),
  },
  {
    id: 'boeing-747',
    name: 'Boeing 747',
    shortName: 'Boeing 747',
    category: 'Commercial Aircraft',
    manufacturer: 'Boeing Commercial Airplanes',
    description:
      'Iconic four-engine widebody transport characterized by its partial double-deck upper fuselage hump, four underwing high-bypass turbofans, and 18-wheel multi-bogie landing gear.',
    specs: {
      role: 'Widebody Quad-Jet Commercial Airliner / Freighter',
      crewOrCapacity: '2 flight crew · ~416–467 passengers (747-400 / 747-8I typical)',
      wingspanOrRotor: '64.4 m (747-400) / 68.4 m (747-8)',
      length: '70.66 m (747-400) / 76.25 m (747-8)',
      maxTakeoffWeight: '396,890 kg (747-400) / 447,700 kg (747-8)',
      cruiseSpeed: 'Mach 0.85 – 0.855',
      serviceCeiling: '45,100 ft (13,700 m)',
      range: '~7,285 – 7,730 nmi',
      specsVerificationNote:
        'General educational reference values across 747-400 and 747-8 series; verify exact variant limits in approved OEM documentation.',
    },
    engineCompatibility: {
      powerplantSummary: '4 × PW4000 / CF6-80C2 / RB211 (747-400) or 4 × GEnx-2B67 (747-8)',
      engineCount: 4,
      propulsionFamily: 'Turbofan',
      linkedEngineLabIds: [],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'No 747-specific powerplant (CF6-80C2, PW4000, RB211, GEnx-2B) currently exists in ENGINE_MODELS; left unlinked until verified.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Boeing 747',
      'inboard/outboard pylon struts, 4-bogie main landing gear doors, and triple-slotted trailing-edge flaps',
      'Heavy Quad-Jet Long-Haul'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/boeing-747/photo.jpg',
        photoAttribution: 'Adrian Pingstone via Wikimedia Commons',
        photoLicenseType: 'Public domain',
        photoLicenseUrl: 'https://wiki.creativecommons.org/wiki/Public_domain',
        photoSourceUrl:
          'https://commons.wikimedia.org/wiki/File:Virgin_atlantic_b747-400_g-vbig_arp.jpg',
      },
      {
        modelPath: '/assets/aircraft/boeing-747/model.glb',
        sourceAttribution: 'Craig Ritchie / Bluebell CSL Project (oktal3700/bluebell)',
        licenseType: 'CC0 1.0 Universal',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        modelSourceUrl:
          'https://github.com/oktal3700/bluebell/blob/master/BB_Boeing/B744/B744_BAW.obj',
        modelAlignmentDeg: [0, 0, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified logo-free Boeing 747-400 GLB (3,508 triangles, CC0 1.0 geometry converted from oktal3700/bluebell; no airline textures bundled) and verified public-domain exterior photograph.',
      }
    ),
  },
  {
    id: 'boeing-777',
    name: 'Boeing 777',
    shortName: 'Boeing 777',
    category: 'Commercial Aircraft',
    manufacturer: 'Boeing Commercial Airplanes',
    description:
      'Long-range widebody twinjet featuring circular cross-section fuselage, six-wheel main landing gear bogies, raked wingtips on extended-range variants, and ultra-high-bypass GE90 turbofans.',
    specs: {
      role: 'Long-Range Widebody Twin-Jet Airliner',
      crewOrCapacity: '2 flight crew · ~317–396 passengers (typical 2-class)',
      wingspanOrRotor: '64.8 m (777-300ER raked wingtips)',
      length: '73.86 m (777-300ER)',
      maxTakeoffWeight: '351,534 kg (777-300ER)',
      cruiseSpeed: 'Mach 0.84',
      serviceCeiling: '43,100 ft (13,140 m)',
      range: '~7,370 nmi (777-300ER)',
      specsVerificationNote:
        'General educational reference values for Boeing 777-300ER; consult OEM documentation for variant-specific limits.',
    },
    engineCompatibility: {
      powerplantSummary: '2 × General Electric GE90-115B (777-300ER / 777-200LR / 777F)',
      engineCount: 2,
      propulsionFamily: 'Turbofan',
      linkedEngineLabIds: ['ge90-115b'],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'Boeing 777-300ER directly pairs with the existing GE90-115B model in the 3D Engine Lab.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Boeing 777',
      '128-inch GE90 composite fan cowl latches, 6-wheel landing gear steering actuators, and tailcone APU exhaust',
      'ETOPS Widebody Twin-Jet'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/boeing-777/photo.jpg',
        photoAttribution: 'Meshari Alawfi via Wikimedia Commons',
        photoLicenseType: 'CC BY 4.0',
        photoLicenseUrl: 'https://creativecommons.org/licenses/by/4.0',
        photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:Saudia_Boeing_777-368ER.jpg',
      },
      {
        modelPath: '/assets/aircraft/boeing-777/model.glb',
        sourceAttribution: 'Craig Ritchie / Bluebell CSL Project (oktal3700/bluebell)',
        licenseType: 'CC0 1.0 Universal',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        modelSourceUrl:
          'https://github.com/oktal3700/bluebell/blob/master/BB_Boeing/B77W/B77W_BAW.obj',
        modelAlignmentDeg: [0, 0, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified logo-free Boeing 777-300ER GLB (3,774 triangles, CC0 1.0 geometry converted from oktal3700/bluebell; no airline textures bundled) and verified CC-BY exterior photograph.',
      }
    ),
  },
  {
    id: 'boeing-787',
    name: 'Boeing 787',
    shortName: 'Boeing 787',
    category: 'Commercial Aircraft',
    manufacturer: 'Boeing Commercial Airplanes',
    description:
      'Composite-primary-structure widebody twinjet utilizing carbon-fiber reinforced polymer fuselage barrels, electrically powered environmental systems (bleedless architecture), and acoustic chevron nacelles.',
    specs: {
      role: 'Composite Widebody Twin-Jet Airliner',
      crewOrCapacity: '2 flight crew · ~248–336 passengers (787-8 / -9 / -10)',
      wingspanOrRotor: '60.12 m',
      length: '62.81 m (787-9)',
      maxTakeoffWeight: '254,011 kg (787-9)',
      cruiseSpeed: 'Mach 0.85',
      serviceCeiling: '43,100 ft (13,140 m)',
      range: '~7,565 nmi (787-9)',
      specsVerificationNote:
        'General educational reference values (Boeing 787-9 baseline); verify exact airframe limitations in OEM manuals.',
    },
    engineCompatibility: {
      powerplantSummary: '2 × General Electric GEnx-1B or 2 × Rolls-Royce Trent 1000',
      engineCount: 2,
      propulsionFamily: 'Turbofan',
      linkedEngineLabIds: [],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'GEnx-1B and Trent 1000 are not yet modeled in ENGINE_MODELS; compatibility link left unassigned.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Boeing 787',
      'serrated chevron exhaust nozzles, composite wing skin lightning strike mesh, and ram-air inlet doors',
      'Composite Long-Range'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/boeing-787/photo.jpg',
        photoAttribution: 'Julian Herzog via Wikimedia Commons',
        photoLicenseType: 'CC BY 4.0',
        photoLicenseUrl: 'https://creativecommons.org/licenses/by/4.0',
        photoSourceUrl:
          'https://commons.wikimedia.org/wiki/File:Qatar_Airways_Boeing_787-8_Dreamliner_A7-BCA_MUC_2015_06.jpg',
      },
      {
        modelPath: '/assets/aircraft/boeing-787/model.glb',
        sourceAttribution: 'Andres Morfin Veytia (amvlab/aircraft-models)',
        licenseType: 'CC BY 4.0',
        licenseUrl: 'https://github.com/amvlab/aircraft-models/blob/main/LICENSE',
        modelSourceUrl: 'https://github.com/amvlab/aircraft-models/blob/main/B787.glb',
        modelAlignmentDeg: [0, -90, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified logo-free Boeing 787 GLB (3,378 triangles, embedded texture) from amvlab/aircraft-models under CC BY 4.0 and verified Wikimedia Commons exterior photograph.',
      }
    ),
  },
  {
    id: 'airbus-a320',
    name: 'Airbus A320',
    shortName: 'Airbus A320',
    category: 'Commercial Aircraft',
    manufacturer: 'Airbus',
    description:
      'Fly-by-wire narrowbody twinjet airliner family featuring sidestick flight controls, wingtip fences or Sharklets, and high-bypass geared or conventional turbofan powerplants.',
    specs: {
      role: 'Narrowbody Fly-by-Wire Twin-Jet Airliner',
      crewOrCapacity: '2 flight crew · ~150–186 passengers',
      wingspanOrRotor: '35.80 m (with Sharklets)',
      length: '37.57 m',
      maxTakeoffWeight: '78,000 kg (A320ceo) / 79,000 kg (A320neo)',
      cruiseSpeed: 'Mach 0.78',
      serviceCeiling: '39,800 ft (12,100 m)',
      range: '~3,300 – 3,400 nmi',
      specsVerificationNote:
        'General educational reference specifications for Airbus A320ceo/neo family study.',
    },
    engineCompatibility: {
      powerplantSummary: '2 × PW1100G-JM (PW1000G Geared Turbofan) / LEAP-1A (neo) or CFM56-5B / V2500 (ceo)',
      engineCount: 2,
      propulsionFamily: 'Turbofan',
      linkedEngineLabIds: ['pw1000g'],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'A320neo directly links to the existing Pratt & Whitney PW1000G Geared Turbofan model in the 3D Engine Lab.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Airbus A320',
      'Sharklet fasteners, avionics bay access doors, static ports, and geared turbofan cowl drains',
      'Fly-by-Wire Narrowbody'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/airbus-a320/photo.jpg',
        photoAttribution: 'Alf van Beem via Wikimedia Commons',
        photoLicenseType: 'Public domain',
        photoLicenseUrl: 'https://wiki.creativecommons.org/wiki/Public_domain',
        photoSourceUrl:
          'https://commons.wikimedia.org/wiki/File:G-EZON_easyJet_Airbus_A320-214(WL)_at_Schiphol_(AMS_-_EHAM),_The_Netherlands_pic2.JPG',
      },
      {
        modelPath: '/assets/aircraft/airbus-a320/model.glb',
        sourceAttribution: 'Andres Morfin Veytia (amvlab/aircraft-models)',
        licenseType: 'CC BY 4.0',
        licenseUrl: 'https://github.com/amvlab/aircraft-models/blob/main/LICENSE',
        modelSourceUrl: 'https://github.com/amvlab/aircraft-models/blob/main/A320.glb',
        modelAlignmentDeg: [0, -90, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified logo-free Airbus A320 GLB (5,229 triangles, embedded texture) from amvlab/aircraft-models under CC BY 4.0 and verified Wikimedia Commons exterior photograph.',
      }
    ),
  },
  {
    id: 'airbus-a330',
    name: 'Airbus A330',
    shortName: 'Airbus A330',
    category: 'Commercial Aircraft',
    manufacturer: 'Airbus',
    description:
      'Medium-to-long-range widebody twinjet featuring swept supercritical wings with blended winglets, digital fly-by-wire flight envelope protection, and three-spool Trent 700 turbofan compatibility on ceo variants.',
    specs: {
      role: 'Widebody Twin-Jet Commercial Airliner',
      crewOrCapacity: '2 flight crew · ~250–300 passengers (typical 2/3-class)',
      wingspanOrRotor: '60.3 m (A330ceo) / 64.0 m (A330neo)',
      length: '63.66 m (A330-300 / -900)',
      maxTakeoffWeight: '242,000 kg (A330-300) / 251,000 kg (A330-900)',
      cruiseSpeed: 'Mach 0.82',
      serviceCeiling: '41,450 ft (12,630 m)',
      range: '~6,350 – 7,200 nmi',
      specsVerificationNote:
        'General educational reference values across A330-300 / -900; consult Airbus ACAP / AMM for exact operational data.',
    },
    engineCompatibility: {
      powerplantSummary: '2 × Rolls-Royce Trent 700 (A330ceo primary study) / CF6-80E1 / PW4000 / Trent 7000 (neo)',
      engineCount: 2,
      propulsionFamily: 'Turbofan',
      linkedEngineLabIds: ['trent-700'],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'Airbus A330 directly pairs with the existing 3-spool Rolls-Royce Trent 700 model in the 3D Engine Lab.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Airbus A330',
      'Trent 700 mixed exhaust nozzle, wing-to-body fairing panels, and 4-wheel main gear oleo struts',
      'Widebody Medium-Long Haul'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/airbus-a330/photo.jpg',
        photoAttribution: 'Julian Herzog via Wikimedia Commons',
        photoLicenseType: 'CC BY 4.0',
        photoLicenseUrl: 'https://creativecommons.org/licenses/by/4.0',
        photoSourceUrl:
          'https://commons.wikimedia.org/wiki/File:Oman_Air_Airbus_A330-343_A4O-DI_MUC_2015_02.jpg',
      },
      {
        modelPath: '/assets/aircraft/airbus-a330/model.glb',
        sourceAttribution: 'Craig Ritchie / Bluebell CSL Project (oktal3700/bluebell)',
        licenseType: 'CC0 1.0 Universal',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        modelSourceUrl:
          'https://github.com/oktal3700/bluebell/blob/master/BB_Airbus/A333/A333_AAL.obj',
        modelAlignmentDeg: [0, 0, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified logo-free Airbus A330-300 GLB (3,151 triangles, CC0 1.0 geometry converted from oktal3700/bluebell; no airline textures bundled) and verified CC-BY exterior photograph.',
      }
    ),
  },
  {
    id: 'airbus-a350',
    name: 'Airbus A350',
    shortName: 'Airbus A350',
    category: 'Commercial Aircraft',
    manufacturer: 'Airbus',
    description:
      'Long-range extra-widebody twinjet constructed predominantly from carbon-fiber composites with swept adaptive winglets, curved windshields, and variable-camber wing aerodynamics.',
    specs: {
      role: 'Ultra-Long-Range Composite Widebody Airliner',
      crewOrCapacity: '2 flight crew · ~300–410 passengers',
      wingspanOrRotor: '64.75 m',
      length: '66.8 m (A350-900) / 73.79 m (A350-1000)',
      maxTakeoffWeight: '283,000 kg (A350-900) / 319,000 kg (A350-1000)',
      cruiseSpeed: 'Mach 0.85',
      serviceCeiling: '43,100 ft (13,140 m)',
      range: '~8,100 – 9,700 nmi (A350-900 / ULR)',
      specsVerificationNote:
        'General educational reference values (A350-900 / -1000); verify exact airframe limitations in OEM manuals.',
    },
    engineCompatibility: {
      powerplantSummary: '2 × Rolls-Royce Trent XWB-84 / Trent XWB-97',
      engineCount: 2,
      propulsionFamily: 'Turbofan',
      linkedEngineLabIds: [],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'Rolls-Royce Trent XWB is not yet modeled in ENGINE_MODELS; no unverified engine mapping added.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Airbus A350',
      'swept composite winglets, adaptive droop-nose hinge fairings, and fuselage composite panel joints',
      'Ultra-Long-Range Widebody'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/airbus-a350/photo.jpg',
        photoAttribution: 'Julian Herzog via Wikimedia Commons',
        photoLicenseType: 'CC BY 4.0',
        photoLicenseUrl: 'https://creativecommons.org/licenses/by/4.0',
        photoSourceUrl:
          'https://commons.wikimedia.org/wiki/File:Airbus_A350-941_F-WWCF_MSN002_ILA_Berlin_2016_17.jpg',
      },
      {
        modelPath: '/assets/aircraft/airbus-a350/model.glb',
        sourceAttribution: 'Andres Morfin Veytia (amvlab/aircraft-models)',
        licenseType: 'CC BY 4.0',
        licenseUrl: 'https://github.com/amvlab/aircraft-models/blob/main/LICENSE',
        modelSourceUrl: 'https://github.com/amvlab/aircraft-models/blob/main/A350.glb',
        modelAlignmentDeg: [0, -90, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified logo-free Airbus A350 GLB (3,710 triangles, embedded texture) from amvlab/aircraft-models under CC BY 4.0 and verified Wikimedia Commons exterior photograph.',
      }
    ),
  },
  {
    id: 'airbus-a380',
    name: 'Airbus A380',
    shortName: 'Airbus A380',
    category: 'Commercial Aircraft',
    manufacturer: 'Airbus',
    description:
      'Full-length double-deck quad-engine super-heavy airliner featuring four wing-mounted high-bypass turbofans, 20-wheel main landing gear arrangement, and wide-span gull-wing root fairings.',
    specs: {
      role: 'Double-Deck Super-Heavy Quad-Jet Airliner',
      crewOrCapacity: '2 flight crew · ~525–853 passengers (certified max)',
      wingspanOrRotor: '79.75 m',
      length: '72.72 m',
      maxTakeoffWeight: '575,000 kg',
      cruiseSpeed: 'Mach 0.85',
      serviceCeiling: '43,000 ft (13,100 m)',
      range: '~8,000 nmi',
      specsVerificationNote:
        'General educational reference values for Airbus A380-800.',
    },
    engineCompatibility: {
      powerplantSummary: '4 × Rolls-Royce Trent 900 or 4 × Engine Alliance GP7200',
      engineCount: 4,
      propulsionFamily: 'Turbofan',
      linkedEngineLabIds: [],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'Trent 900 and GP7200 are not yet modeled in ENGINE_MODELS; left unlinked.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Airbus A380',
      '4-engine pylon mounts, 4-wheel wing gear & 6-wheel body gear assemblies, and dual-deck pressure bulkheads',
      'Super-Heavy Quad-Jet'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/airbus-a380/photo.jpg',
        photoAttribution: 'Ienac via Wikimedia Commons',
        photoLicenseType: 'Public domain',
        photoLicenseUrl: 'https://wiki.creativecommons.org/wiki/Public_domain',
        photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:A_380_meeting.jpg',
      },
      {
        modelPath: '/assets/aircraft/airbus-a380/model.glb',
        sourceAttribution: 'Andres Morfin Veytia (amvlab/aircraft-models)',
        licenseType: 'CC BY 4.0',
        licenseUrl: 'https://github.com/amvlab/aircraft-models/blob/main/LICENSE',
        modelSourceUrl: 'https://github.com/amvlab/aircraft-models/blob/main/A380.glb',
        modelAlignmentDeg: [0, -90, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified logo-free Airbus A380 GLB (3,338 triangles, embedded texture) from amvlab/aircraft-models under CC BY 4.0 and verified Wikimedia Commons exterior photograph.',
      }
    ),
  },

  // =========================================================================
  // MILITARY AIRCRAFT (9–11)
  // =========================================================================
  {
    id: 'lockheed-f16',
    name: 'Lockheed Martin F-16',
    shortName: 'F-16 Fighting Falcon',
    category: 'Military Aircraft',
    manufacturer: 'Lockheed Martin (formerly General Dynamics)',
    description:
      'Single-engine supersonic multirole fighter utilizing a blended wing-body fuselage, frameless bubble canopy, ventral fixed-geometry chin intake, and relaxed static stability fly-by-wire controls.',
    specs: {
      role: 'Supersonic Multirole Tactical Fighter',
      crewOrCapacity: '1 pilot (C/E/V variants) or 2 crew (D/F variants)',
      wingspanOrRotor: '9.96 m',
      length: '15.06 m',
      maxTakeoffWeight: '19,187 kg (F-16C Block 50)',
      cruiseSpeed: 'Supersonic capable (Mach 2.0 max at altitude)',
      serviceCeiling: '50,000+ ft (15,240+ m)',
      range: 'Educational study profile (~2,277 nmi ferry range)',
      specsVerificationNote:
        'Publicly published unclassified general reference specifications for academic study.',
    },
    engineCompatibility: {
      powerplantSummary: '1 × Pratt & Whitney F100-PW-229 or 1 × GE F110-GE-129 afterburning turbofan',
      engineCount: 1,
      propulsionFamily: 'Turbofan',
      linkedEngineLabIds: [],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'F100/F110 afterburning low-bypass military turbofans are not in ENGINE_MODELS; no unverified engine link assigned.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Lockheed Martin F-16',
      'ventral chin air intake lip, leading-edge maneuver flaps, flaperons, and convergent-divergent exhaust petals',
      'Supersonic Single-Jet'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/lockheed-f16/photo.jpg',
        photoAttribution: 'Master Sgt. Andy Dunaway, U.S. Air Force (via Wikimedia Commons)',
        photoLicenseType: 'Public domain',
        photoLicenseUrl: 'https://wiki.creativecommons.org/wiki/Public_domain',
        photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:F-16_June_2008.jpg',
      },
      {
        modelPath: '/assets/aircraft/lockheed-f16/model.glb',
        sourceAttribution: 'Jonathan Jarc via Icosa Gallery (Google Poly Archive)',
        licenseType: 'CC BY 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
        modelSourceUrl: 'https://icosa.gallery/view/c6zCa-WYns8',
        modelAlignmentDeg: [-90, -90, 0],
        modelAlignmentOrder: 'YXZ',
        verificationNotes:
          'Verified F-16 Fighting Falcon GLB (5,956 triangles, PBR solid mesh) by Jonathan Jarc via Icosa Gallery under CC BY 3.0 and verified U.S. Air Force public-domain photograph.',
      }
    ),
  },
  {
    id: 'boeing-fa18',
    name: 'Boeing F/A-18',
    shortName: 'F/A-18 Hornet / Super Hornet',
    category: 'Military Aircraft',
    manufacturer: 'Boeing Defense, Space & Security (formerly McDonnell Douglas)',
    description:
      'Twin-engine carrier-capable supersonic strike fighter distinguished by pronounced Leading Edge Extensions (LEX), canted twin vertical stabilizers, folding outer wing panels, and reinforced arrestor hook.',
    specs: {
      role: 'Carrier-Capable Twin-Engine Multirole Fighter',
      crewOrCapacity: '1 pilot (E) or 2 crew (F)',
      wingspanOrRotor: '13.62 m (Super Hornet)',
      length: '18.31 m (Super Hornet)',
      maxTakeoffWeight: '29,937 kg (F/A-18E/F)',
      cruiseSpeed: 'Mach 1.6+ max speed class',
      serviceCeiling: '50,000+ ft (15,240+ m)',
      range: 'Educational study profile (~1,275 nmi combat radius class)',
      specsVerificationNote:
        'Publicly published unclassified general reference specifications (F/A-18E/F Super Hornet study baseline).',
    },
    engineCompatibility: {
      powerplantSummary: '2 × General Electric F404 (legacy) or 2 × GE F414-GE-400 afterburning turbofans',
      engineCount: 2,
      propulsionFamily: 'Turbofan',
      linkedEngineLabIds: [],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'GE F404/F414 engines are not yet modeled in ENGINE_MODELS; kept unlinked pending dedicated engine addition.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Boeing F/A-18',
      'wing-fold hinge mechanisms, LEX fences, trailing-link carrier landing gear, and arrestor tailhook',
      'Carrier Twin-Jet Strike'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/boeing-fa18/photo.jpg',
        photoAttribution: 'MC2 James R. Evans, U.S. Navy (via Wikimedia Commons)',
        photoLicenseType: 'Public domain',
        photoLicenseUrl: 'https://wiki.creativecommons.org/wiki/Public_domain',
        photoSourceUrl:
          'https://commons.wikimedia.org/wiki/File:F-18F_after_launch_from_USS_Abraham_Lincoln_(CVN-72).jpg',
      },
      {
        modelPath: '/assets/aircraft/boeing-fa18/model.glb',
        sourceAttribution: 'Jonathan Jarc via Icosa Gallery (Google Poly Archive)',
        licenseType: 'CC BY 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
        modelSourceUrl: 'https://icosa.gallery/view/8QZoiVf8UP_',
        modelAlignmentDeg: [-90, -45, 0],
        modelAlignmentOrder: 'YXZ',
        verificationNotes:
          'Verified F/A-18 Hornet GLB (PBR solid CAD mesh) by Jonathan Jarc via Icosa Gallery under CC BY 3.0 and verified U.S. Navy public-domain photograph.',
      }
    ),
  },
  {
    id: 'lockheed-c130',
    name: 'Lockheed C-130',
    shortName: 'C-130 Hercules / Super Hercules',
    category: 'Military Aircraft',
    manufacturer: 'Lockheed Martin',
    description:
      'Four-engine high-wing tactical turboprop airlifter engineered for austere short-field operations, featuring a rear loading ramp, pressurized cargo bay, and fuselage-mounted tandem main landing gear sponsons.',
    specs: {
      role: 'Four-Engine Tactical Turboprop Transport',
      crewOrCapacity: '3 flight crew (C-130J) · cargo/troop transport bay',
      wingspanOrRotor: '40.41 m',
      length: '29.79 m (standard) / 34.37 m (C-130J-30)',
      maxTakeoffWeight: '70,305 kg (C-130J)',
      cruiseSpeed: '348 kt (644 km/h) TAS',
      serviceCeiling: '28,000 ft (with payload)',
      range: '~1,800 – 2,100 nmi (payload dependent)',
      specsVerificationNote:
        'Publicly published unclassified general reference specifications for C-130J study.',
    },
    engineCompatibility: {
      powerplantSummary: '4 × Allison T56-A-15 (legacy) or 4 × Rolls-Royce AE 2100D3 turboprops',
      engineCount: 4,
      propulsionFamily: 'Turboprop',
      linkedEngineLabIds: [],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'T56 and AE 2100D3 turboprops are distinct from the PT6A reverse-flow engine; kept unlinked to avoid inaccurate mapping.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Lockheed C-130',
      '6-blade composite scimitar propellers, high-wing spar attachments, and aft cargo ramp hydraulic actuators',
      'Quad-Turboprop Tactical Transport'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/lockheed-c130/photo.jpg',
        photoAttribution: 'Balon Greyjoy via Wikimedia Commons',
        photoLicenseType: 'CC0 1.0',
        photoLicenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        photoSourceUrl:
          'https://commons.wikimedia.org/wiki/File:20180512_C-130J_Super_Hercules_Dyess_AFB_Air_Show_2018_19.jpg',
      },
      {
        modelPath: '/assets/aircraft/lockheed-c130/model.glb',
        sourceAttribution: 'Henry Tomkiewicz / Bluebell CSL Project (oktal3700/bluebell)',
        licenseType: 'CC0 1.0 Universal',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        modelSourceUrl:
          'https://github.com/oktal3700/bluebell/blob/master/BB_Mil/C130/C130_AU4_06.obj',
        modelAlignmentDeg: [0, 0, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified Lockheed C-130 Hercules GLB (2,929 triangles, CC0 1.0 geometry converted from oktal3700/bluebell) and verified CC0 exterior photograph.',
      }
    ),
  },

  // =========================================================================
  // GENERAL AVIATION (12–13)
  // =========================================================================
  {
    id: 'cessna-172',
    name: 'Cessna 172',
    shortName: 'Cessna 172 Skyhawk',
    category: 'General Aviation',
    manufacturer: 'Cessna (Textron Aviation)',
    description:
      'High-wing, strut-braced, four-seat single-engine piston trainer and utility aircraft with fixed tricycle spring-steel/tubular landing gear and a horizontally opposed air-cooled powerplant.',
    specs: {
      role: 'Single-Engine Piston Trainer & Utility Aircraft',
      crewOrCapacity: '1 pilot + 3 passengers (4 seats)',
      wingspanOrRotor: '11.00 m (36 ft 1 in)',
      length: '8.28 m (27 ft 2 in)',
      maxTakeoffWeight: '1,157 kg (2,550 lb · 172S)',
      cruiseSpeed: '124 kt TAS (230 km/h)',
      serviceCeiling: '14,000 ft (4,267 m)',
      range: '640 nmi (standard tanks)',
      specsVerificationNote:
        'General educational reference values for Cessna 172S Skyhawk SP; consult Pilot Operating Handbook (POH) for aircraft-specific limits.',
    },
    engineCompatibility: {
      powerplantSummary: '1 × Lycoming IO-360-L2A (180 hp · 172S)',
      engineCount: 1,
      propulsionFamily: 'Piston',
      linkedEngineLabIds: ['lycoming-o360'],
      linkedRepairProfileIds: ['piston'],
      compatibilityNote:
        'Cessna 172S directly pairs with the existing Lycoming IO-360 Piston Engine in the 3D Engine Lab and Piston profile in the 3D Repair Bay.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Cessna 172',
      'pitot tube & static port openings, fuel sump drains, wing strut fittings, propeller leading edge, and control hinge pins',
      'GA Piston Trainer'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/cessna-172/photo.jpg',
        photoAttribution: 'Huhu Uet via Wikimedia Commons',
        photoLicenseType: 'CC BY-SA 3.0',
        photoLicenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
        photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:Cessna_172_Skyhawk_(D-EDDX).jpg',
      },
      {
        modelPath: '/assets/aircraft/cessna-172/model.glb',
        sourceAttribution: 'Henry Tomkiewicz / Bluebell CSL Project (oktal3700/bluebell)',
        licenseType: 'CC0 1.0 Universal',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        modelSourceUrl:
          'https://github.com/oktal3700/bluebell/blob/master/BB_GA/C172/C172_r2.obj',
        modelAlignmentDeg: [0, 0, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified Cessna 172 Skyhawk GLB (3,535 triangles, CC0 1.0 geometry converted from oktal3700/bluebell) and verified Wikimedia Commons exterior photograph.',
      }
    ),
  },
  {
    id: 'beechcraft-king-air',
    name: 'Beechcraft King Air',
    shortName: 'Beechcraft King Air',
    category: 'General Aviation',
    manufacturer: 'Beechcraft (Textron Aviation)',
    description:
      'Pressurized twin-turboprop corporate and utility aircraft family (90/200/350 series) powered by Pratt & Whitney Canada PT6A reverse-flow free-turbine engines with a distinctive T-tail on 200/350 models.',
    specs: {
      role: 'Twin-Turboprop Utility & Business Aircraft',
      crewOrCapacity: '1–2 pilots · up to 8–11 passengers (King Air 250 / 350i class)',
      wingspanOrRotor: '17.65 m (King Air 250 / 350)',
      length: '13.34 m (250) / 14.22 m (350)',
      maxTakeoffWeight: '5,670 kg (250) / 6,804 kg (350)',
      cruiseSpeed: '310 – 312 kt TAS',
      serviceCeiling: '35,000 ft (10,668 m)',
      range: '~1,720 – 1,806 nmi',
      specsVerificationNote:
        'General educational reference values across King Air 250/350 family.',
    },
    engineCompatibility: {
      powerplantSummary: '2 × Pratt & Whitney Canada PT6A-52 / PT6A-60A / PT6A-135A',
      engineCount: 2,
      propulsionFamily: 'Turboprop',
      linkedEngineLabIds: ['pt6a'],
      linkedRepairProfileIds: ['turboprop'],
      compatibilityNote:
        'Beechcraft King Air directly pairs with the existing Pratt & Whitney PT6A model in the 3D Engine Lab and Turboprop profile in the 3D Repair Bay.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Beechcraft King Air',
      'PT6A inertial separator intake doors, twin exhaust stacks, de-ice boots, and retractable dual-wheel main gear',
      'Twin-Turboprop IFR'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/beechcraft-king-air/photo.jpg',
        photoAttribution: '100yen via Wikimedia Commons',
        photoLicenseType: 'CC BY-SA 3.0',
        photoLicenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0',
        photoSourceUrl:
          'https://commons.wikimedia.org/wiki/File:JGC_Beechcraft_King_Air_350_ETOPIRIKA.JPG',
      },
      {
        modelPath: '/assets/aircraft/beechcraft-king-air/model.glb',
        sourceAttribution: 'Henry Tomkiewicz / Bluebell CSL Project (oktal3700/bluebell)',
        licenseType: 'CC0 1.0 Universal',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        modelSourceUrl:
          'https://github.com/oktal3700/bluebell/blob/master/BB_GA/BE20/BE20_CAT.obj',
        modelAlignmentDeg: [0, 0, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified Beechcraft King Air 200/350 GLB (2,956 triangles, CC0 1.0 geometry converted from oktal3700/bluebell) and verified Wikimedia Commons exterior photograph.',
      }
    ),
  },

  // =========================================================================
  // HELICOPTERS (14–15)
  // =========================================================================
  {
    id: 'airbus-h125',
    name: 'Airbus H125',
    shortName: 'Airbus H125 (AS350)',
    category: 'Helicopters',
    manufacturer: 'Airbus Helicopters',
    description:
      'High-performance single-engine light utility helicopter (formerly Eurocopter AS350 B3e) featuring a composite Starflex 3-blade main rotor head, conventional 2-blade tail rotor, and tubular skid landing gear.',
    specs: {
      role: 'Single-Engine Light Utility Rotorcraft',
      crewOrCapacity: '1–2 pilots + up to 5–6 passengers',
      wingspanOrRotor: '10.69 m main rotor diameter',
      length: '12.94 m (overall including rotors) / 10.93 m fuselage',
      maxTakeoffWeight: '2,250 kg (internal) / 2,800 kg (with external sling)',
      cruiseSpeed: '136 kt (252 km/h) fast cruise',
      serviceCeiling: '23,000+ ft density altitude capability (high-altitude certified)',
      range: '~340 nmi',
      specsVerificationNote:
        'General educational reference values for Airbus H125 (AS350 B3e); consult Rotorcraft Flight Manual (RFM) for exact weight/altitude charts.',
    },
    engineCompatibility: {
      powerplantSummary: '1 × Safran Helicopter Engines Arriel 2D turboshaft',
      engineCount: 1,
      propulsionFamily: 'Turboshaft',
      linkedEngineLabIds: [],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'Safran Arriel 2D is not yet modeled in ENGINE_MODELS (existing GE T700 is a twin-engine medium-lift UH-60/AH-64 powerplant); left unlinked.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Airbus H125',
      'Starflex composite main rotor sleeves, swashplate pitch links, tail rotor drive shaft cover, and skid wear shoes',
      'Single-Turbine Rotorcraft'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/airbus-h125/photo.jpg',
        photoAttribution: 'U.S. Geological Survey (USGS) via Wikimedia Commons',
        photoLicenseType: 'Public domain',
        photoLicenseUrl: 'https://wiki.creativecommons.org/wiki/Public_domain',
        photoSourceUrl:
          'https://commons.wikimedia.org/wiki/File:Airbus_Helicopters_H125_%C3%89cureuil.jpg',
      },
      {
        modelPath: '/assets/aircraft/airbus-h125/model.glb',
        sourceAttribution: 'Mauricio Villarreal (maurishark22) via Thingiverse / Archive.org (AS350)',
        licenseType: 'CC0 1.0 Universal',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        modelSourceUrl: 'https://archive.org/details/thingiverse-2559111',
        modelAlignmentDeg: [0, 0, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified Airbus H125 / Eurocopter AS350 GLB (48,695 triangles, CC0 1.0 Public Domain CAD mesh converted from as350.stl) and verified USGS public-domain exterior photograph.',
      }
    ),
  },
  {
    id: 'bell-206',
    name: 'Bell 206',
    shortName: 'Bell 206 JetRanger',
    category: 'Helicopters',
    manufacturer: 'Bell Textron',
    description:
      'Widely operated light single-engine utility helicopter incorporating a semi-rigid two-bladed teetering main rotor, anti-torque tail rotor, tubular landing skids, and top-mounted turboshaft transmission deck.',
    specs: {
      role: 'Light Single-Engine Utility & Training Rotorcraft',
      crewOrCapacity: '1 pilot + 4 passengers (206B-3 JetRanger)',
      wingspanOrRotor: '10.16 m main rotor diameter',
      length: '11.82 m (overall) / 9.50 m fuselage',
      maxTakeoffWeight: '1,451 kg (3,200 lb)',
      cruiseSpeed: '115 kt (214 km/h)',
      serviceCeiling: '13,500 ft (hover/service reference)',
      range: '~374 nmi',
      specsVerificationNote:
        'General educational reference values for Bell 206B-3 JetRanger; verify exact tail-number limits in approved Rotorcraft Flight Manual.',
    },
    engineCompatibility: {
      powerplantSummary: '1 × Allison / Rolls-Royce 250-C20J (Model 250 turboshaft)',
      engineCount: 1,
      propulsionFamily: 'Turboshaft',
      linkedEngineLabIds: [],
      linkedRepairProfileIds: [],
      compatibilityNote:
        'Rolls-Royce M250-C20J is not yet modeled in ENGINE_MODELS; kept unlinked to preserve verified propulsion accuracy.',
    },
    plannedActivities: buildDefaultPlannedActivities(
      'Bell 206',
      'teetering rotor hub trunnion, tail rotor gearbox sight glass, oil cooler blower screen, and skid cross-tubes',
      'Light Training Rotorcraft'
    ),
    assetProvenance: createProvenanceWithVerifiedPhoto(
      {
        photoUrl: '/assets/aircraft/bell-206/photo.jpg',
        photoAttribution: 'Matthew Field (Mfield) via Wikimedia Commons',
        photoLicenseType: 'CC BY 2.5',
        photoLicenseUrl: 'https://creativecommons.org/licenses/by/2.5',
        photoSourceUrl: 'https://commons.wikimedia.org/wiki/File:LAPD_Bell_206_Jetranger.jpg',
      },
      {
        modelPath: '/assets/aircraft/bell-206/model.glb',
        sourceAttribution: 'Brett Sumpter / Bluebell CSL Project (oktal3700/bluebell)',
        licenseType: 'CC0 1.0 Universal',
        licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
        modelSourceUrl:
          'https://github.com/oktal3700/bluebell/blob/master/BB_Heli/B06/B06_C-GZPM.obj',
        modelAlignmentDeg: [0, 0, 0],
        modelAlignmentOrder: 'XYZ',
        verificationNotes:
          'Verified Bell 206 JetRanger GLB (19,507 triangles, CC0 1.0 geometry converted from oktal3700/bluebell) and verified Wikimedia Commons exterior photograph.',
      }
    ),
  },
];

export const AIRCRAFT_CATALOGUE_MAP: Record<string, AircraftCatalogEntry> = Object.fromEntries(
  AIRCRAFT_CATALOGUE.map((entry) => [entry.id, entry])
);

export function isAircraftModelVerifiedReady(entry: AircraftCatalogEntry): boolean {
  const p = entry.assetProvenance;
  const c = p.checklist;
  return (
    p.aiGeneratedAssetProhibited === true &&
    p.modelVerificationStatus === 'verified_ready' &&
    p.modelAvailabilityStatus === 'ready' &&
    typeof p.modelPath === 'string' &&
    p.modelPath.trim().length > 0 &&
    typeof p.sourceAttribution === 'string' &&
    p.sourceAttribution.trim().length > 0 &&
    typeof p.licenseType === 'string' &&
    p.licenseType.trim().length > 0 &&
    c.genuineAssetObtained &&
    c.sourceDocumented &&
    c.licenseAndRedistributionChecked &&
    c.technicalSuitabilityReviewed &&
    c.ownerApproved
  );
}

export function isAircraftPhotoVerifiedReady(entry: AircraftCatalogEntry): boolean {
  const p = entry.assetProvenance;
  const attribution = p.photoAttribution ?? p.sourceAttribution;
  const license = p.photoLicenseType ?? p.licenseType;
  const checklist = p.photoChecklist ?? p.checklist;
  return (
    p.aiGeneratedAssetProhibited === true &&
    p.photoVerificationStatus === 'verified_ready' &&
    p.photoAvailabilityStatus === 'ready' &&
    typeof p.photoUrl === 'string' &&
    p.photoUrl.trim().length > 0 &&
    typeof attribution === 'string' &&
    attribution.trim().length > 0 &&
    typeof license === 'string' &&
    license.trim().length > 0 &&
    checklist.genuineAssetObtained &&
    checklist.sourceDocumented &&
    checklist.licenseAndRedistributionChecked &&
    checklist.technicalSuitabilityReviewed &&
    checklist.ownerApproved
  );
}

export function getAircraftById(aircraftId: string): AircraftCatalogEntry | undefined {
  return AIRCRAFT_CATALOGUE_MAP[aircraftId];
}

export function getAircraftByCategory(
  category: AircraftCategory | 'All'
): AircraftCatalogEntry[] {
  if (category === 'All') {
    return [...AIRCRAFT_CATALOGUE];
  }
  return AIRCRAFT_CATALOGUE.filter((entry) => entry.category === category);
}

export function resolveAircraftEngineCompatibility(
  aircraftId: string
): ResolvedAircraftEngineLink | null {
  const entry = getAircraftById(aircraftId);
  if (!entry) return null;

  const matchedEngineModels = entry.engineCompatibility.linkedEngineLabIds
    .map((engineId) => ENGINE_MODELS.find((m) => m.id === engineId))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  return {
    aircraftId: entry.id,
    aircraftName: entry.name,
    powerplantSummary: entry.engineCompatibility.powerplantSummary,
    compatibilityNote: entry.engineCompatibility.compatibilityNote,
    matchedEngineModels,
    linkedRepairProfileIds: [...entry.engineCompatibility.linkedRepairProfileIds],
  };
}

export function getAssetVerificationSummary(): {
  totalAircraft: number;
  verifiedModels: number;
  pendingLicenseReview: number;
  pendingAssets: number;
  verifiedPhotos: number;
} {
  let verifiedModels = 0;
  let pendingLicenseReview = 0;
  let pendingAssets = 0;
  let verifiedPhotos = 0;

  for (const entry of AIRCRAFT_CATALOGUE) {
    if (isAircraftModelVerifiedReady(entry)) {
      verifiedModels += 1;
    } else if (entry.assetProvenance.modelVerificationStatus === 'pending_license_review') {
      pendingLicenseReview += 1;
    } else {
      pendingAssets += 1;
    }

    if (isAircraftPhotoVerifiedReady(entry)) {
      verifiedPhotos += 1;
    }
  }

  return {
    totalAircraft: AIRCRAFT_CATALOGUE.length,
    verifiedModels,
    pendingLicenseReview,
    pendingAssets,
    verifiedPhotos,
  };
}
