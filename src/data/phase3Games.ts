import { APU_SPECIFICATIONS, ENGINE_MODELS } from './curriculum';
import { AIRCRAFT_CATALOGUE } from './aircraftCatalogue';
import { ENGINE_PROCESS_SPECS } from '../lib/repairBayScene';
import { ApuSpecification, EngineModelSpec } from '../types/aerolearn';

// ============================================================================
// LEVEL 03 — OIL JOURNEY (Dry-Sump Lubrication & Fuel Delivery Basics)
// ============================================================================

export type OilCircuitNodeId =
  | 'oil-tank'
  | 'pressure-pump'
  | 'oil-filter'
  | 'bearings-sumps'
  | 'scavenge-mcd'
  | 'oil-cooler';

export type OilLoopSide = 'pressure_supply' | 'lubrication_zone' | 'scavenge_return';

export interface OilCircuitNodeSpec {
  id: OilCircuitNodeId;
  order: number;
  name: string;
  shortName: string;
  loopSide: OilLoopSide;
  loopLabel: string;
  typicalState: string;
  functionSummary: string;
  detailedExplanation: string;
  maintenanceCheckpoint: string;
}

export const EXPECTED_OIL_FLOW_ORDER: readonly OilCircuitNodeId[] = [
  'oil-tank',
  'pressure-pump',
  'oil-filter',
  'bearings-sumps',
  'scavenge-mcd',
  'oil-cooler',
] as const;

export const OIL_SIMULATION_DISCLAIMER =
  'Simplified educational lubrication and fuel flow schematic for conceptual learning. Actual engine plumbing, bypass valves, and oil cooler placement vary by engine type — always follow the approved Aircraft Maintenance Manual (AMM).';

export const OIL_CIRCUIT_NODES: readonly OilCircuitNodeSpec[] = [
  {
    id: 'oil-tank',
    order: 1,
    name: 'Oil Tank / Reservoir',
    shortName: 'Oil Tank',
    loopSide: 'pressure_supply',
    loopLabel: 'Reservoir & Deaerator',
    typicalState: '70–95°C · Slightly Pressurized (~5–15 psi)',
    functionSummary:
      'Stores synthetic turbine oil externally (dry-sump) and separates entrained air via a deaerator tray before gravity/suction feed to the pressure pump.',
    detailedExplanation:
      'Unlike wet-sump piston crankcases, gas turbines store oil in an external tank mounted on the fan or core case. A sight glass or dipstick confirms service level within 15–60 minutes after shutdown before thermal oil drains into sumps.',
    maintenanceCheckpoint:
      'Never mix incompatible MIL-PRF-23699 / HTS oil brands; check sight glass within the AMM post-shutdown window.',
  },
  {
    id: 'pressure-pump',
    order: 2,
    name: 'Pressure Supply Pump',
    shortName: 'Pressure Pump',
    loopSide: 'pressure_supply',
    loopLabel: 'Pressure Supply Loop',
    typicalState: '40–90 psi Regulated Supply Pressure',
    functionSummary:
      'Positive-displacement gear or gerotor pump draws deaerated oil from the tank and delivers pressurized flow toward the filter and bearing jets.',
    detailedExplanation:
      'Driven mechanically off the N2 accessory gearbox, the pressure pump includes a pressure-regulating relief valve that prevents excessive cold-start overpressure while ensuring stable jet velocity across idle and takeoff RPM.',
    maintenanceCheckpoint:
      'Low oil pressure at normal tank quantity points toward relief valve hang-up, sheared pump shaft, or clogged suction inlet.',
  },
  {
    id: 'oil-filter',
    order: 3,
    name: 'Main Pressure Oil Filter',
    shortName: 'Oil Filter',
    loopSide: 'pressure_supply',
    loopLabel: 'Pressure Supply Loop',
    typicalState: 'Fine Filtration (10–25 microns) · ΔP Monitored',
    functionSummary:
      'Traps microscopic wear particles before oil reaches precision bearing spray nozzles; includes a differential-pressure (ΔP) bypass valve.',
    detailedExplanation:
      'If debris clogs the filter element, ΔP rises and triggers a cockpit filter-clog alert or mechanical pop-out button before opening the internal bypass valve so bearings never run dry.',
    maintenanceCheckpoint:
      'Inspect filter pleats for carbon sludge or metallic glitter if ΔP warning illuminates.',
  },
  {
    id: 'bearings-sumps',
    order: 4,
    name: 'Engine Bearings & Gearbox Jets',
    shortName: 'Bearings & Jets',
    loopSide: 'lubrication_zone',
    loopLabel: 'Friction & Cooling Zone',
    typicalState: 'Hot Sump · Oil Film Cushion + Heat Absorption',
    functionSummary:
      'Spray nozzles direct high-velocity oil jets onto main N1/N2 ball and roller bearings, bevel gears, and squeeze-film dampers.',
    detailedExplanation:
      'Lubrication oil serves four simultaneous roles here: reducing rolling/sliding friction, removing intense thermal conduction from hot turbine shafts, dampening rotor vibration, and flushing micro-debris.',
    maintenanceCheckpoint:
      'Carbon-seal air pressure keeps oil inside sumps; worn labyrinth/carbon seals produce acrid oil smell in bleed air.',
  },
  {
    id: 'scavenge-mcd',
    order: 5,
    name: 'Scavenge Pumps & Magnetic Chip Detectors',
    shortName: 'Scavenge & MCD',
    loopSide: 'scavenge_return',
    loopLabel: 'Scavenge Return Loop',
    typicalState: 'Capacity ~2:1 to 3:1 > Pressure Pump',
    functionSummary:
      'Multiple scavenge pumps evacuate frothy, hot oil from every bearing sump past Magnetic Chip Detectors (MCDs) so sumps never flood.',
    detailedExplanation:
      'Because returning oil is aerated with sump seal air, total scavenge pumping capacity must exceed pressure pump capacity (typically 2:1–3:1). Bayonet MCD plugs trap ferrous flakes from bearing races or gear teeth for early failure detection.',
    maintenanceCheckpoint:
      'Inspect MCDs after high-vibration reports and always safety-wire bayonet plugs securely after oil checks.',
  },
  {
    id: 'oil-cooler',
    order: 6,
    name: 'Oil Cooler (FCOC) & Return to Tank',
    shortName: 'Oil Cooler (FCOC)',
    loopSide: 'scavenge_return',
    loopLabel: 'Scavenge Return Loop → Tank',
    typicalState: 'Oil Cooled (~150°C → ~85°C) · Deaerates in Tank',
    functionSummary:
      'Fuel-Cooled Oil Cooler (FCOC) transfers excess oil heat into cold Jet-A1 fuel across sealed plates before returning cooled oil to the tank deaerator.',
    detailedExplanation:
      'The FCOC delivers a dual engineering win: it rejects engine oil heat safely without large aerodynamic drag ducts, while simultaneously warming cold high-altitude fuel above water-freezing ice risk. Cooled oil then re-enters the tank deaerator tray to complete the closed cycle.',
    maintenanceCheckpoint:
      'High oil temperature alongside normal pressure often indicates FCOC fouling, air-oil cooler blockage, or failing thermal bypass valve.',
  },
] as const;

export type FuelNodeId =
  | 'fuel-tank'
  | 'lp-fcoc'
  | 'fuel-filter'
  | 'hmu-metering'
  | 'fuel-nozzles'
  | 'combustor-burn';

export interface FuelDeliveryNodeSpec {
  id: FuelNodeId;
  order: number;
  name: string;
  shortName: string;
  pressureStage: string;
  functionSummary: string;
  keyDistinctionFromOil: string;
}

export const FUEL_DELIVERY_NODES: readonly FuelDeliveryNodeSpec[] = [
  {
    id: 'fuel-tank',
    order: 1,
    name: 'Aircraft Fuel Tank & Boost Pump',
    shortName: 'Fuel Tank & Boost',
    pressureStage: 'Low Boost Pressure (~15–35 psi)',
    functionSummary:
      'Submerged electric boost pumps feed liquid Jet-A1 continuously to the engine firewall shutoff valve, preventing high-altitude vapor lock.',
    keyDistinctionFromOil:
      'Fuel is consumed one-way during flight; lubrication oil recirculates continuously inside a closed engine loop.',
  },
  {
    id: 'lp-fcoc',
    order: 2,
    name: 'Engine LP Pump & FCOC Interface',
    shortName: 'LP Pump & FCOC',
    pressureStage: 'Intermediate Feed · Thermal Exchange',
    functionSummary:
      'Engine-driven LP stage pushes fuel through the Fuel-Cooled Oil Cooler (FCOC), absorbing oil heat to prevent fuel ice crystals.',
    keyDistinctionFromOil:
      'Fuel and oil remain strictly separated by sealed heat-exchanger cores; fuel is kept at higher pressure than scavenge oil or monitored for seal leakage.',
  },
  {
    id: 'fuel-filter',
    order: 3,
    name: 'Main Fuel Filter',
    shortName: 'Fuel Filter',
    pressureStage: 'Filtered Clean Fuel (ΔP Monitored)',
    functionSummary:
      'Removes fine contaminants and residual particulates before fuel enters tight-tolerance servo valves inside the HMU.',
    keyDistinctionFromOil:
      'Protects precision fuel metering servos and tiny nozzle spray orifices rather than mechanical shaft bearings.',
  },
  {
    id: 'hmu-metering',
    order: 4,
    name: 'HP Fuel Pump & HMU / FADEC Metering',
    shortName: 'HMU / FADEC',
    pressureStage: 'High Pressure (500–1,000+ psi) · Metered Wf',
    functionSummary:
      'Raises fuel pressure and meters exact mass flow rate (Wf) using FADEC torque-motor commands plus N2, P3, and EGT protections.',
    keyDistinctionFromOil:
      'Fuel is actively throttled with power demand (Wf) and also provides muscle pressure for VSV/VBV actuators; oil pressure stays regulated to protect bearings.',
  },
  {
    id: 'fuel-nozzles',
    order: 5,
    name: 'Flow Divider & Duplex Fuel Nozzles',
    shortName: 'Fuel Nozzles',
    pressureStage: 'Primary + Secondary Atomization',
    functionSummary:
      'Pressurizing/dump valve opens at start light-off pressure and distributes fuel evenly around the annular spray manifold.',
    keyDistinctionFromOil:
      'Nozzles atomize fuel into fine combustible mist; bearing oil jets spray coherent cooling streams onto rotating hardware.',
  },
  {
    id: 'combustor-burn',
    order: 6,
    name: 'Combustion Chamber Atomization',
    shortName: 'Combustor Burn',
    pressureStage: 'Continuous Constant-Pressure Heat Addition',
    functionSummary:
      'Atomized Jet-A1 ignites during start and burns continuously in compressed core air to expand gas energy through the turbine.',
    keyDistinctionFromOil:
      'Fuel is chemically oxidized for propulsion energy; oil must NEVER enter the combustor gas path or vaporize inside hot seals.',
  },
] as const;

export interface OilQuestionItem {
  id: string;
  category: 'identification' | 'troubleshooting' | 'assessment';
  symptomBadge?: string;
  prompt: string;
  options: readonly string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
}

export const OIL_COMPONENT_ID_CHALLENGES: readonly OilQuestionItem[] = [
  {
    id: 'oil-id-1',
    category: 'identification',
    prompt:
      'Which component generates regulated supply pressure off the N2 accessory gearbox to feed main bearing spray nozzles?',
    options: [
      'Pressure Supply Pump',
      'Magnetic Chip Detector',
      'Deaerator Tray',
      'Scavenge Return Pump',
    ],
    correctAnswer: 'Pressure Supply Pump',
    explanation:
      'The gear/gerotor Pressure Supply Pump draws deaerated oil from the reservoir and builds supply pressure through the filter to bearing jets.',
    topic: 'Pressure Supply Loop',
  },
  {
    id: 'oil-id-2',
    category: 'identification',
    prompt:
      'Which component contains a ΔP pop-out indicator and bypass valve to keep oil flowing to bearings even if the element clogs?',
    options: [
      'Main Pressure Oil Filter',
      'Fuel-Cooled Oil Cooler (FCOC)',
      'Oil Tank Sight Glass',
      'HMU Torque Motor',
    ],
    correctAnswer: 'Main Pressure Oil Filter',
    explanation:
      'A clogged Main Pressure Oil Filter triggers a differential pressure (ΔP) warning and opens its bypass valve so bearings never suffer oil starvation.',
    topic: 'Oil Filtration & Bypass',
  },
  {
    id: 'oil-id-3',
    category: 'identification',
    prompt:
      'Which sump-mounted magnetic plug captures ferrous steel flakes to give early warning of bearing race or gearbox tooth distress?',
    options: [
      'Magnetic Chip Detector (MCD)',
      'Duplex Fuel Nozzle',
      'Pressure Relief Valve',
      'Fuel Boost Pump',
    ],
    correctAnswer: 'Magnetic Chip Detector (MCD)',
    explanation:
      'Magnetic Chip Detectors (MCDs) sit along the scavenge return lines to trap metallic wear debris before oil reaches the tank.',
    topic: 'Scavenge & Chip Detection',
  },
  {
    id: 'oil-id-4',
    category: 'identification',
    prompt:
      'Which heat exchanger rejects hot scavenge oil heat into cold Jet-A1 fuel without allowing either fluid to mix?',
    options: [
      'Fuel-Cooled Oil Cooler (FCOC)',
      'Inlet Particle Separator',
      'Pressurizing & Dump Valve',
      'Accessory Gearbox Breather',
    ],
    correctAnswer: 'Fuel-Cooled Oil Cooler (FCOC)',
    explanation:
      'The FCOC warms fuel against ice crystals while cooling hot engine oil across sealed plates.',
    topic: 'Thermal Management (FCOC)',
  },
  {
    id: 'oil-id-5',
    category: 'identification',
    prompt:
      'Which fuel-system unit receives FADEC signals to meter exact Jet-A1 mass flow (Wf) to combustor nozzles?',
    options: [
      'Hydro-Mechanical Unit (HMU / FMU)',
      'Scavenge Screen Assembly',
      'Deaerator Reservoir',
      'Squeeze-Film Damper',
    ],
    correctAnswer: 'Hydro-Mechanical Unit (HMU / FMU)',
    explanation:
      'The HMU / Fuel Metering Unit translates FADEC electrical signals into precise fuel metering valve displacement.',
    topic: 'Fuel Metering Basics',
  },
] as const;

export const OIL_TROUBLESHOOTING_CASES: readonly OilQuestionItem[] = [
  {
    id: 'oil-ts-1',
    category: 'troubleshooting',
    symptomBadge: 'SYMPTOM: Flat Shiny Steel Flakes on Scavenge Plug',
    prompt:
      'After a high-vibration engine report, maintenance removes the master Magnetic Chip Detector and finds flat, shiny steel flakes. What is the most likely issue?',
    options: [
      'Spalling / flaking wear on a main shaft bearing race or gearbox gear tooth',
      'Normal harmless synthetic oil oxidation',
      'Slightly overfilled oil tank sight glass',
      'Fuel boost pump cavitation in the wing tank',
    ],
    correctAnswer: 'Spalling / flaking wear on a main shaft bearing race or gearbox gear tooth',
    explanation:
      'Shiny flat steel flakes indicate rolling-contact fatigue spalling inside bearings or gears; fine fuzzy paste is mild wear, whereas flakes require immediate AMM evaluation.',
    topic: 'MCD Chip Analysis',
  },
  {
    id: 'oil-ts-2',
    category: 'troubleshooting',
    symptomBadge: 'SYMPTOM: Rising Oil Temp + Normal Pressure',
    prompt:
      'During cruise, engine oil pressure remains steady in the green arc, but oil temperature steadily climbs toward yellow caution. Which subsystem requires priority inspection?',
    options: [
      'Oil cooling path — FCOC fouling, air-oil cooler blockage, or thermal bypass valve stuck open',
      'Aircraft wing boost pump voltage',
      'Fuel nozzle spray cone angle',
      'Cockpit EGT thermocouple ring',
    ],
    correctAnswer:
      'Oil cooling path — FCOC fouling, air-oil cooler blockage, or thermal bypass valve stuck open',
    explanation:
      'Steady pressure with climbing oil temperature points directly to lost heat rejection across the FCOC / oil cooler or a cooler bypass valve failing to route hot oil through the core.',
    topic: 'Oil Temperature Diagnostics',
  },
  {
    id: 'oil-ts-3',
    category: 'troubleshooting',
    symptomBadge: 'SYMPTOM: Oil Filter ΔP Caution Light',
    prompt:
      'An EICAS "ENG OIL FILTER BYPASS" / high ΔP message illuminates in flight. What physical condition is occurring inside the pressure loop?',
    options: [
      'Contaminants are restricting the filter element, creating a pressure drop across the media before bypass opens',
      'The oil tank has run completely empty',
      'Fuel has mixed into the combustor nozzles',
      'Scavenge capacity has dropped below zero at the APU',
    ],
    correctAnswer:
      'Contaminants are restricting the filter element, creating a pressure drop across the media before bypass opens',
    explanation:
      'High differential pressure (ΔP) across the filter warns that debris is clogging the element; a spring-loaded bypass opens only as a last resort to preserve oil flow.',
    topic: 'Filter Differential Pressure',
  },
  {
    id: 'oil-ts-4',
    category: 'troubleshooting',
    symptomBadge: 'SYMPTOM: Sump Flooding & Missing Tank Oil',
    prompt:
      'An engine shows abnormally low tank level without external cowl leaks, accompanied by blue oil smoke from seals. Why are dry-sump scavenge pumps sized 2:1 to 3:1 larger than the pressure pump?',
    options: [
      'To evacuate foamy, air-laden hot oil fast enough that bearing sumps never flood',
      'To pump cold Jet-A1 fuel directly into the bearings',
      'To raise tank sight-glass pressure above 500 psi',
      'To turn the N1 fan blades during start',
    ],
    correctAnswer: 'To evacuate foamy, air-laden hot oil fast enough that bearing sumps never flood',
    explanation:
      'Scavenge return oil is mixed with labyrinth/carbon seal air, giving much larger volume than solid feed oil. Blocked scavenge screens or weak scavenge pumps flood sumps and starve the tank.',
    topic: 'Scavenge > Pressure Principle',
  },
  {
    id: 'oil-ts-5',
    category: 'troubleshooting',
    symptomBadge: 'SYMPTOM: Low Oil Pressure After Servicing',
    prompt:
      'Right after an oil check, indicated oil pressure drops below minimum idle limits while tank quantity is full. Why must the engine be shut down per checklist before damage occurs?',
    options: [
      'Main shaft bearings rely on continuous pressurized oil film for cooling and load cushioning; dry running causes rapid seizure',
      'Fuel nozzles cannot atomize Jet-A1 unless engine oil enters the combustor',
      'Dry-sump engines require oil pressure to spin the cockpit generator',
      'Low oil pressure causes supersonic shockwaves in the intake',
    ],
    correctAnswer:
      'Main shaft bearings rely on continuous pressurized oil film for cooling and load cushioning; dry running causes rapid seizure',
    explanation:
      'High-speed turbine bearings depend on continuous pressurized lubrication and thermal removal; loss of pressure rapidly overheats and seizes the rotor bearings.',
    topic: 'Oil Pressure Loss Action',
  },
] as const;

export const OIL_KNOWLEDGE_ASSESSMENT: readonly OilQuestionItem[] = [
  {
    id: 'oil-exam-1',
    category: 'assessment',
    prompt:
      'Which sequence correctly traces the Pressure Supply side of a dry-sump engine lubrication system?',
    options: [
      'Oil Tank → Pressure Supply Pump → Main Oil Filter → Bearing Spray Jets',
      'Oil Tank → Scavenge Pump → FCOC → Bearing Spray Jets',
      'Bearing Spray Jets → Oil Filter → Oil Tank → Pressure Pump',
      'Fuel Boost Pump → Oil Filter → Magnetic Chip Detector → Oil Tank',
    ],
    correctAnswer: 'Oil Tank → Pressure Supply Pump → Main Oil Filter → Bearing Spray Jets',
    explanation:
      'Deaerated oil leaves the tank, is pressurized by the pressure pump, cleaned by the main oil filter, and sprayed onto bearings and gears.',
    topic: 'Pressure Supply Loop',
  },
  {
    id: 'oil-exam-2',
    category: 'assessment',
    prompt:
      'Which two simultaneous benefits are achieved inside a Fuel-Cooled Oil Cooler (FCOC)?',
    options: [
      'Hot scavenge oil is cooled while cold engine fuel is warmed above ice-crystal freezing risk',
      'Oil and fuel are blended together to boost turbine thrust',
      'Fuel pressure drops to zero while air enters the oil tank',
      'Bearing wear flakes are magnetically removed from the fuel tank',
    ],
    correctAnswer:
      'Hot scavenge oil is cooled while cold engine fuel is warmed above ice-crystal freezing risk',
    explanation:
      'Heat transfers across sealed metal walls inside the FCOC, protecting both engine oil viscosity and fuel filter icing margins.',
    topic: 'Thermal Management (FCOC)',
  },
  {
    id: 'oil-exam-3',
    category: 'assessment',
    prompt:
      'How does the Fuel Delivery path fundamentally differ from the Dry-Sump Oil path?',
    options: [
      'Fuel is metered one-way by HMU/FADEC and burned in the combustor, whereas engine oil recirculates in a closed loop',
      'Engine oil is burned inside the combustor while Jet-A1 lubricates the main shaft bearings',
      'Both systems pump directly into the same tank after passing through the turbine',
      'Fuel only flows during engine shutdown maintenance checks',
    ],
    correctAnswer:
      'Fuel is metered one-way by HMU/FADEC and burned in the combustor, whereas engine oil recirculates in a closed loop',
    explanation:
      'Fuel delivery is an open consumption circuit ending in combustor atomization; lubrication is a closed recirculating dry-sump loop.',
    topic: 'Fuel vs Oil Separation',
  },
  {
    id: 'oil-exam-4',
    category: 'assessment',
    prompt:
      'Where in the lubrication circuit are Magnetic Chip Detectors (MCDs) installed for earliest bearing wear detection?',
    options: [
      'Along the scavenge return lines leaving bearing sumps and gearboxes',
      'Inside the wing aircraft fuel tank boost pump',
      'Upstream of the intake acoustic fan cowl',
      'Inside the combustor fuel nozzle manifold',
    ],
    correctAnswer: 'Along the scavenge return lines leaving bearing sumps and gearboxes',
    explanation:
      'Positioning MCDs downstream of bearing sumps in the scavenge return loop catches metal flakes immediately after they wash off worn hardware.',
    topic: 'Scavenge & Chip Detection',
  },
  {
    id: 'oil-exam-5',
    category: 'assessment',
    prompt:
      'Why do AMM procedures specify checking turbine engine oil quantity within a strict time window (e.g., 15–60 min) after shutdown?',
    options: [
      'Waiting too long lets residual oil drain slowly into lower sumps, making the tank appear falsely under-serviced',
      'Turbine oil evaporates completely into atmosphere after 60 minutes',
      'The fuel boost pumps drain the oil tank during refuel',
      'Sight glasses become opaque once engine temperature drops below 50°C',
    ],
    correctAnswer:
      'Waiting too long lets residual oil drain slowly into lower sumps, making the tank appear falsely under-serviced',
    explanation:
      'Topping up oil based on a cold-soaked low tank reading leads to over-servicing once scavenge pumps refill the tank on the next start.',
    topic: 'Dry-Sump Servicing Discipline',
  },
] as const;

export interface SequenceEvalResult {
  correctPositions: number;
  totalPositions: number;
  accuracyPercent: number;
  isAllCorrect: boolean;
  perPositionCorrect: boolean[];
}

export function evaluateOilSequence(order: readonly OilCircuitNodeId[]): SequenceEvalResult {
  const perPositionCorrect = EXPECTED_OIL_FLOW_ORDER.map(
    (expected, idx) => order[idx] === expected
  );
  const correctPositions = perPositionCorrect.filter(Boolean).length;
  const totalPositions = EXPECTED_OIL_FLOW_ORDER.length;
  const accuracyPercent = Math.round((correctPositions / totalPositions) * 100);
  return {
    correctPositions,
    totalPositions,
    accuracyPercent,
    isAllCorrect: correctPositions === totalPositions,
    perPositionCorrect,
  };
}

export interface Phase3IncorrectReviewItem {
  id: string;
  section: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  topic: string;
}

export interface OilJourneySummaryReport {
  overallScore: number;
  passed: boolean;
  sequenceAccuracy: number;
  identificationAccuracy: number;
  troubleshootingAccuracy: number;
  assessmentAccuracy: number;
  incorrectItems: Phase3IncorrectReviewItem[];
  recommendedTopics: string[];
}

export function computeOilJourneySummary(params: {
  sequenceOrder: readonly OilCircuitNodeId[];
  identificationAnswers: Record<string, string>;
  troubleshootingAnswers: Record<string, string>;
  assessmentAnswers: Record<string, string>;
}): OilJourneySummaryReport {
  const seqEval = evaluateOilSequence(params.sequenceOrder);
  const incorrectItems: Phase3IncorrectReviewItem[] = [];
  const topicSet = new Set<string>();

  if (!seqEval.isAllCorrect) {
    topicSet.add('Closed Dry-Sump Oil Sequence');
    const userLabel = params.sequenceOrder
      .map((id) => OIL_CIRCUIT_NODES.find((n) => n.id === id)?.shortName ?? id)
      .join(' → ');
    const correctLabel = EXPECTED_OIL_FLOW_ORDER.map(
      (id) => OIL_CIRCUIT_NODES.find((n) => n.id === id)?.shortName ?? id
    ).join(' → ');
    incorrectItems.push({
      id: 'oil-seq',
      section: 'Lubrication Flow Sequencing',
      prompt: 'Order the 6 stages of the closed dry-sump lubrication circuit from tank to cooler return.',
      userAnswer: userLabel,
      correctAnswer: `${correctLabel} (→ returns to Tank)`,
      explanation:
        'Oil flows from Tank → Pressure Pump → Oil Filter (pressure supply) → Bearings & Gearbox → Scavenge & MCDs → Oil Cooler (FCOC) → back to Tank.',
      topic: 'Closed Dry-Sump Oil Sequence',
    });
  }

  const gradeList = (
    items: readonly OilQuestionItem[],
    answers: Record<string, string>,
    sectionLabel: string
  ) => {
    let correct = 0;
    for (const item of items) {
      const ans = answers[item.id] ?? 'Not Answered';
      if (ans === item.correctAnswer) {
        correct++;
      } else {
        topicSet.add(item.topic);
        incorrectItems.push({
          id: item.id,
          section: sectionLabel,
          prompt: item.prompt,
          userAnswer: ans,
          correctAnswer: item.correctAnswer,
          explanation: item.explanation,
          topic: item.topic,
        });
      }
    }
    return Math.round((correct / items.length) * 100);
  };

  const identificationAccuracy = gradeList(
    OIL_COMPONENT_ID_CHALLENGES,
    params.identificationAnswers,
    'Component Identification'
  );
  const troubleshootingAccuracy = gradeList(
    OIL_TROUBLESHOOTING_CASES,
    params.troubleshootingAnswers,
    'Lubrication Troubleshooting'
  );
  const assessmentAccuracy = gradeList(
    OIL_KNOWLEDGE_ASSESSMENT,
    params.assessmentAnswers,
    'Knowledge Assessment'
  );

  // Weighted score: 25% sequence + 25% component ID + 25% troubleshooting + 25% assessment
  const overallScore = Math.round(
    seqEval.accuracyPercent * 0.25 +
      identificationAccuracy * 0.25 +
      troubleshootingAccuracy * 0.25 +
      assessmentAccuracy * 0.25
  );

  return {
    overallScore,
    passed: overallScore >= 70,
    sequenceAccuracy: seqEval.accuracyPercent,
    identificationAccuracy,
    troubleshootingAccuracy,
    assessmentAccuracy,
    incorrectItems,
    recommendedTopics: Array.from(topicSet),
  };
}

// ============================================================================
// LEVEL 05 — ENGINE TYPE SORTER (Turbojet, Turbofan, Turboprop, Turboshaft, APU)
// ============================================================================

export type EngineArchitectureId =
  | 'turbojet'
  | 'turbofan'
  | 'turboprop'
  | 'turboshaft'
  | 'apu';

export interface EngineArchitectureSpec {
  id: EngineArchitectureId;
  name: string;
  tagline: string;
  energyOutputSplit: string;
  speedEnvelope: string;
  operatingPrinciple: string;
  keyDistinctions: readonly string[];
  linkedEngineIds: readonly string[];
  linkedAircraftIds: readonly string[];
  linkedApuIds: readonly string[];
  modelNote: string;
  accentHex: string;
}

export const ENGINE_ARCHITECTURE_CATEGORIES: readonly EngineArchitectureSpec[] = [
  {
    id: 'turbojet',
    name: 'Turbojet',
    tagline: 'Pure Axial Jet Core · Zero Bypass (0:1)',
    energyOutputSplit: '~100% High-Velocity Jet Exhaust Thrust',
    speedEnvelope: 'High Subsonic to Supersonic (Mach 0.9 – 2.2+)',
    operatingPrinciple: ENGINE_PROCESS_SPECS.turbojet.summary,
    keyDistinctions: [
      'Zero cold bypass fan — 100% of intake air passes through compressor, combustor, and turbine.',
      'High specific fuel consumption at low altitude, unmatched supersonic exhaust velocity with afterburner reheat.',
      'Requires variable convergent-divergent nozzle petals for supersonic expansion (Olympus 593 study).',
    ],
    linkedEngineIds: ['olympus-593'],
    linkedAircraftIds: ['lockheed-f16', 'boeing-fa18'],
    linkedApuIds: [],
    modelNote:
      'Verified 3D Engine Lab model: Rolls-Royce Olympus 593 (pure turbojet). Note: Hangar F-16 & F/A-18 use low-bypass afterburning turbofans for modern efficiency.',
    accentHex: '#EF4444',
  },
  {
    id: 'turbofan',
    name: 'Turbofan',
    tagline: 'Cold Bypass Fan + Hot Core · High Propulsive Efficiency',
    energyOutputSplit: '~75–85% Cold Bypass Fan Thrust + ~15–25% Core Jet',
    speedEnvelope: 'Transonic Cruise (Mach 0.78 – 0.86)',
    operatingPrinciple: ENGINE_PROCESS_SPECS.turbofan.summary,
    keyDistinctions: [
      'Front fan accelerates massive cold air mass around the core nacelle (~5:1 to 12:1 bypass ratio).',
      'Lower exhaust jet velocity reduces acoustic noise and cuts cruise fuel burn dramatically.',
      'Variants include twin-spool (CFM56-7B, GE90-115B), three-spool (Trent 700), and 3:1 geared fan (PW1000G).',
    ],
    linkedEngineIds: ['cfm56-7b', 'pw1000g', 'trent-700', 'ge90-115b'],
    linkedAircraftIds: ['boeing-737', 'airbus-a320', 'airbus-a330', 'boeing-777'],
    linkedApuIds: [],
    modelNote:
      'Verified 3D Engine Lab models: CFM56-7B, PW1000G (GTF), Trent 700 (3-spool), and GE90-115B paired with Hangar airliners.',
    accentHex: '#0EA5E9',
  },
  {
    id: 'turboprop',
    name: 'Turboprop',
    tagline: 'Free Power Turbine + Reduction Gearbox → Propeller',
    energyOutputSplit: '~90% Shaft Horsepower to Propeller + ~10% Residual Exhaust',
    speedEnvelope: 'Low-to-Medium Cruise (220 – 400 KTAS)',
    operatingPrinciple: ENGINE_PROCESS_SPECS.turboprop.summary,
    keyDistinctions: [
      'A high-ratio planetary Reduction Gearbox (~16:1) steps ~30,000 RPM turbine speed down to ~1,700–2,000 prop RPM.',
      'Free power turbine decouples gas-generator RPM from constant-speed propeller governing.',
      'Delivers short-field takeoff acceleration and beta/reverse-pitch braking on regional runways.',
    ],
    linkedEngineIds: ['pt6a'],
    linkedAircraftIds: ['beechcraft-king-air', 'lockheed-c130'],
    linkedApuIds: [],
    modelNote:
      'Verified 3D Engine Lab model: Pratt & Whitney PT6A reverse-flow turboprop paired with King Air & C-130 in Hangar.',
    accentHex: '#10B981',
  },
  {
    id: 'turboshaft',
    name: 'Turboshaft',
    tagline: 'Free Turbine Shaft Torque → Rotor Transmission',
    energyOutputSplit: '~99% Mechanical Shaft Power (Zero Jet Thrust Goal)',
    speedEnvelope: 'Helicopter Hover & Vertical Flight (0 – 170 KTAS)',
    operatingPrinciple: ENGINE_PROCESS_SPECS.turboshaft.summary,
    keyDistinctions: [
      'Extracts virtually all exhaust gas energy across a multi-stage free power turbine into shaft torque.',
      'Coaxial output shaft feeds the helicopter main rotor gearbox and tail rotor drive at governed rotor RPM.',
      'Often includes an Inlet Particle Separator (IPS) scroll to centrifuge desert sand/FOD overboard.',
    ],
    linkedEngineIds: ['t700'],
    linkedAircraftIds: ['airbus-h125', 'bell-206'],
    linkedApuIds: [],
    modelNote:
      'Verified 3D Engine Lab model: General Electric T700 paired with rotorcraft operations (H125 & Bell 206 in Hangar).',
    accentHex: '#F59E0B',
  },
  {
    id: 'apu',
    name: 'Auxiliary Power Unit (APU)',
    tagline: 'Onboard Constant-Speed Gas Turbine · Bleed + 400 Hz Power',
    energyOutputSplit: 'Pneumatic Bleed Air + 115V 400 Hz Electrical Power (Non-Propulsive)',
    speedEnvelope: 'Gate Autonomy & In-Flight Standby Backup',
    operatingPrinciple:
      'Mounted in the aircraft tailcone, a constant-speed small gas turbine holds 100% RPM under varying electrical and pneumatic loads using an Electronic Control Box (ECB).',
    keyDistinctions: [
      'Produces zero propulsive flight thrust — drives a dedicated load compressor (pneumatic bleed) and 400 Hz AC generator.',
      'Supplies compressed bleed air (~42–55 psi) for main engine air-turbine starters and cabin ECS packs.',
      'Includes automated ECB shutdown for overspeed, high EGT, low oil pressure, and tailcone fire.',
    ],
    linkedEngineIds: [],
    linkedAircraftIds: ['boeing-737', 'airbus-a320', 'boeing-747'],
    linkedApuIds: ['apu-131-9b', 'apu-pw901a'],
    modelNote:
      'Educational Data Profile Only (Honeywell 131-9B & PWC PW901A) · No 3D APU GLB Model.',
    accentHex: '#8B5CF6',
  },
] as const;

export function getVerifiedEnginesForArchitecture(archId: EngineArchitectureId): EngineModelSpec[] {
  const arch = ENGINE_ARCHITECTURE_CATEGORIES.find((a) => a.id === archId);
  if (!arch) return [];
  return arch.linkedEngineIds
    .map((id) => ENGINE_MODELS.find((m) => m.id === id))
    .filter((m): m is EngineModelSpec => Boolean(m));
}

export function getVerifiedApusForArchitecture(archId: EngineArchitectureId): ApuSpecification[] {
  const arch = ENGINE_ARCHITECTURE_CATEGORIES.find((a) => a.id === archId);
  if (!arch) return [];
  return arch.linkedApuIds
    .map((id) => APU_SPECIFICATIONS.find((a) => a.id === id))
    .filter((a): a is ApuSpecification => Boolean(a));
}

export function getVerifiedAircraftNamesForArchitecture(archId: EngineArchitectureId): string[] {
  const arch = ENGINE_ARCHITECTURE_CATEGORIES.find((a) => a.id === archId);
  if (!arch) return [];
  return arch.linkedAircraftIds
    .map((id) => AIRCRAFT_CATALOGUE.find((ac) => ac.id === id)?.name)
    .filter((n): n is string => Boolean(n));
}

export interface EngineSortingCard {
  id: string;
  title: string;
  clue: string;
  verifiedReference: string;
  correctCategory: EngineArchitectureId;
  explanation: string;
}

export const ENGINE_SORTING_CARDS: readonly EngineSortingCard[] = [
  {
    id: 'sort-1',
    title: 'CFM56-7B Twin-Spool (5.1:1 Bypass)',
    clue: 'Powers Boeing 737 NG; wide-chord titanium fan produces ~80% of total thrust via cold bypass duct.',
    verifiedReference: 'Engine Lab: CFM56-7B · Hangar: Boeing 737',
    correctCategory: 'turbofan',
    explanation: 'CFM56-7B is a classic twin-spool high-bypass commercial turbofan.',
  },
  {
    id: 'sort-2',
    title: 'Pratt & Whitney PW1000G Geared Fan',
    clue: 'Uses a 3:1 Fan Drive Gear System (FDGS) so an 18-blade 12:1 bypass fan turns slowly while the LPT spins fast.',
    verifiedReference: 'Engine Lab: PW1000G · Hangar: Airbus A320neo',
    correctCategory: 'turbofan',
    explanation: 'PW1000G is an ultra-high-bypass Geared Turbofan (GTF).',
  },
  {
    id: 'sort-3',
    title: 'Rolls-Royce Trent 700 Three-Spool',
    clue: 'Independent LP (N1), IP (N2), and HP (N3) concentric shafts with 5.0:1 bypass ratio and forced acoustic mixer.',
    verifiedReference: 'Engine Lab: Trent 700 · Hangar: Airbus A330',
    correctCategory: 'turbofan',
    explanation: 'Trent 700 is Rolls-Royce’s three-spool high-bypass widebody turbofan.',
  },
  {
    id: 'sort-4',
    title: 'GE90-115B Swept Composite Fan (9.0:1)',
    clue: 'Massive 128-inch carbon-fiber composite fan blades generating 115,300 lbf thrust for long-range widebody flight.',
    verifiedReference: 'Engine Lab: GE90-115B · Hangar: Boeing 777',
    correctCategory: 'turbofan',
    explanation: 'GE90-115B is an ultra-high-bypass widebody turbofan.',
  },
  {
    id: 'sort-5',
    title: 'Rolls-Royce Olympus 593 Pure Axial',
    clue: '0:1 bypass ratio; 100% of intake airflow enters the twin-spool core and exits an afterburning variable petal nozzle at Mach 2.0+.',
    verifiedReference: 'Engine Lab: Olympus 593',
    correctCategory: 'turbojet',
    explanation: 'With zero bypass airflow and pure core + reheat jet exhaust, Olympus 593 is a pure turbojet.',
  },
  {
    id: 'sort-6',
    title: 'Pratt & Whitney PT6A Reverse-Flow',
    clue: 'Rear plenum intake flows forward through a folded combustor and ~16:1 planetary reduction gearbox turning a 4-blade propeller.',
    verifiedReference: 'Engine Lab: PT6A · Hangar: Beechcraft King Air',
    correctCategory: 'turboprop',
    explanation: 'PT6A converts gas energy via a free power turbine and reduction gearbox to spin an aircraft propeller.',
  },
  {
    id: 'sort-7',
    title: 'General Electric T700 Coaxial Drive',
    clue: 'Integral Inlet Particle Separator + 2-stage free power turbine transmitting 1,900 shp via coaxial shaft to a helicopter transmission.',
    verifiedReference: 'Engine Lab: GE T700 · Hangar Rotorcraft Reference',
    correctCategory: 'turboshaft',
    explanation: 'GE T700 delivers virtually 100% shaft torque to helicopter rotor gearboxes without aiming for jet thrust.',
  },
  {
    id: 'sort-8',
    title: 'Honeywell 131-9B Tailcone Unit',
    clue: 'Maintains 100% governing RPM to supply ~42–55 psi pneumatic bleed air for main-engine starts and 90 kVA 115V 400 Hz AC power.',
    verifiedReference: 'APU Profile (Data Profile Only · No 3D Model): Honeywell 131-9B',
    correctCategory: 'apu',
    explanation: 'Honeywell 131-9B is an onboard Auxiliary Power Unit providing non-propulsive pneumatic bleed and 400 Hz electrical power.',
  },
  {
    id: 'sort-9',
    title: 'PWC PW901A Two-Spool Ground Generator',
    clue: 'Twin 90 kVA 400 Hz generators and dedicated high-mass load compressor supporting widebody four-engine air start bleed.',
    verifiedReference: 'APU Profile (Data Profile Only · No 3D Model): PW901A',
    correctCategory: 'apu',
    explanation: 'PW901A is a widebody Auxiliary Power Unit installed in the Boeing 747-400 tailcone.',
  },
  {
    id: 'sort-10',
    title: 'C-130 4-Engine Tactical Propeller Fleet',
    clue: 'Converts turbine shaft horsepower through high-ratio reduction gearboxes into high static propeller pull for short unpaved strips.',
    verifiedReference: 'Hangar: Lockheed C-130',
    correctCategory: 'turboprop',
    explanation: 'Turboprop propulsion maximizes low-speed takeoff thrust and short-field braking via geared propellers.',
  },
] as const;

export interface ComponentMatchItem {
  id: string;
  componentName: string;
  functionClue: string;
  correctCategory: EngineArchitectureId;
  explanation: string;
}

export const COMPONENT_MATCH_ITEMS: readonly ComponentMatchItem[] = [
  {
    id: 'match-1',
    componentName: 'Wide-Chord Cold Bypass Fan & Fan Duct',
    functionClue: 'Moves high mass of cold air around the core to produce ~80% of subsonic airliner thrust quietly.',
    correctCategory: 'turbofan',
    explanation: 'Bypass fans define Turbofan propulsion efficiency and noise reduction.',
  },
  {
    id: 'match-2',
    componentName: 'Fan Drive Gear System (3:1 Star-Planetary)',
    functionClue: 'Decouples an ultra-large slow fan from a compact fast-spinning LPT to hit 12:1 bypass ratio.',
    correctCategory: 'turbofan',
    explanation: 'Unique to Geared Turbofans like the PW1000G.',
  },
  {
    id: 'match-3',
    componentName: '2-Stage Planetary Propeller Reduction Gearbox',
    functionClue: 'Steps 33,000 RPM free-turbine rotation down ~16:1 to ~1,700–2,000 RPM and houses a hydraulic torquemeter.',
    correctCategory: 'turboprop',
    explanation: 'Turboprops require heavy-duty reduction gearboxes so propeller tips do not go supersonic.',
  },
  {
    id: 'match-4',
    componentName: 'Inlet Particle Separator (IPS) Scroll & Coaxial Rotor Shaft',
    functionClue: 'Centrifuges sand/dust away from compressor blades and sends pure shaft torque to helicopter main transmission.',
    correctCategory: 'turboshaft',
    explanation: 'Helicopters operate near ground dust and consume shaft torque rather than jet thrust.',
  },
  {
    id: 'match-5',
    componentName: 'Afterburner Flameholder & Variable Eyelid Nozzle',
    functionClue: 'Ignites extra fuel in oxygen-rich core exhaust and modulates exit area for Mach 2+ jet acceleration.',
    correctCategory: 'turbojet',
    explanation: 'Pure high-velocity jet engines (like Olympus 593) rely on core exhaust velocity and reheat expansion.',
  },
  {
    id: 'match-6',
    componentName: 'Tailcone Load Compressor & 400 Hz Generator',
    functionClue: 'Operates at constant 100% RPM to generate pneumatic bleed for engine starts and 115V AC bus power at the gate.',
    correctCategory: 'apu',
    explanation: 'APUs trade propulsive thrust for autonomous onboard pneumatic bleed and 400 Hz electrical power.',
  },
] as const;

export interface PropulsionComparisonRow {
  architectureId: EngineArchitectureId;
  architectureName: string;
  primaryOutput: string;
  propulsiveMechanism: string;
  typicalCruiseRange: string;
  uniqueHardware: string;
}

export const PROPULSION_COMPARISON_MATRIX: readonly PropulsionComparisonRow[] = [
  {
    architectureId: 'turbojet',
    architectureName: 'Turbojet',
    primaryOutput: 'Pure Jet Thrust (~100% core exhaust)',
    propulsiveMechanism: 'Small air mass accelerated to very high jet velocity',
    typicalCruiseRange: 'Mach 0.9 – 2.2+ (High altitude / supersonic)',
    uniqueHardware: 'Zero bypass duct; convergent-divergent reheat nozzle',
  },
  {
    architectureId: 'turbofan',
    architectureName: 'Turbofan',
    primaryOutput: 'Bypass Fan Thrust (~80%) + Core Jet (~20%)',
    propulsiveMechanism: 'Huge cold bypass air mass accelerated gently',
    typicalCruiseRange: 'Mach 0.78 – 0.86 (Commercial jetliners)',
    uniqueHardware: 'Large front fan, bypass cowl, optional 3-spool or 3:1 FDGS',
  },
  {
    architectureId: 'turboprop',
    architectureName: 'Turboprop',
    primaryOutput: 'Propeller Shaft Power (~90%) + Residual Exhaust (~10%)',
    propulsiveMechanism: 'Very large air mass accelerated slightly by geared propeller',
    typicalCruiseRange: '220 – 400 KTAS (Regional / tactical utility)',
    uniqueHardware: 'High-ratio planetary reduction gearbox & pitch-controlled prop',
  },
  {
    architectureId: 'turboshaft',
    architectureName: 'Turboshaft',
    primaryOutput: 'Pure Mechanical Shaft Torque (~99%)',
    propulsiveMechanism: 'Drives external helicopter main/tail rotor transmission',
    typicalCruiseRange: '0 – 170 KTAS (Vertical flight / hover)',
    uniqueHardware: 'Free power turbine output shaft + Inlet Particle Separator',
  },
  {
    architectureId: 'apu',
    architectureName: 'APU (Data Profile Only)',
    primaryOutput: 'Bleed Air + 115V 400 Hz Electrical Power',
    propulsiveMechanism: 'Non-propulsive onboard auxiliary power generation',
    typicalCruiseRange: 'Gate ground autonomy & airborne standby',
    uniqueHardware: 'Load compressor, 400 Hz alternator, ECB auto-shutdown',
  },
] as const;

export interface TypeSorterQuestion {
  id: string;
  section: 'comparison' | 'assessment';
  prompt: string;
  options: readonly string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
}

export const THRUST_SHAFT_QUESTIONS: readonly TypeSorterQuestion[] = [
  {
    id: 'comp-q1',
    section: 'comparison',
    prompt:
      'Why does a high-bypass Turbofan (CFM56-7B / GE90-115B) achieve much better Mach 0.80 cruise fuel efficiency than a pure Turbojet (Olympus 593)?',
    options: [
      'Accelerating a large cold bypass air mass by a moderate velocity increment requires far less kinetic energy than blasting a tiny core stream at extreme speed',
      'Turbofans burn lubrication oil instead of Jet-A1 inside the bypass duct',
      'Turbofans eliminate the compressor and turbine completely',
      'Turbofans disconnect the front fan from any turbine power',
    ],
    correctAnswer:
      'Accelerating a large cold bypass air mass by a moderate velocity increment requires far less kinetic energy than blasting a tiny core stream at extreme speed',
    explanation:
      'Propulsive efficiency rises when exhaust velocity approaches aircraft flight speed. Moving big cold bypass mass slowly wastes less kinetic energy in the wake.',
    topic: 'Bypass Airflow & Propulsive Efficiency',
  },
  {
    id: 'comp-q2',
    section: 'comparison',
    prompt:
      'Why must a Turboprop engine like the PT6A include a ~16:1 planetary Reduction Gearbox between its free power turbine and the propeller?',
    options: [
      'Turbines operate efficiently near 30,000 RPM, whereas propeller blades would hit supersonic tip drag and structural failure if spun faster than ~1,700–2,000 RPM',
      'The gearbox converts Jet-A1 fuel into 400 Hz AC electricity',
      'Without a gearbox, air would flow backward out of the combustor',
      'Reduction gearboxes are only installed to pump scavenge oil',
    ],
    correctAnswer:
      'Turbines operate efficiently near 30,000 RPM, whereas propeller blades would hit supersonic tip drag and structural failure if spun faster than ~1,700–2,000 RPM',
    explanation:
      'High-speed turbine power must be geared down to high torque at safe subsonic propeller tip speeds.',
    topic: 'Turboprop Reduction Gearbox',
  },
  {
    id: 'comp-q3',
    section: 'comparison',
    prompt:
      'How does a Turboshaft Free Power Turbine benefit helicopter rotorcraft operations (GE T700)?',
    options: [
      'It is gas-coupled rather than mechanically locked to the gas generator, letting main rotor RPM stay constant while gas-generator N1 varies with collective load',
      'It produces 100% pure supersonic jet thrust out the tailboom',
      'It forces helicopter pilots to spin the rotor manually before takeoff',
      'It eliminates the helicopter transmission and tail rotor drive',
    ],
    correctAnswer:
      'It is gas-coupled rather than mechanically locked to the gas generator, letting main rotor RPM stay constant while gas-generator N1 varies with collective load',
    explanation:
      'A free power turbine extracts torque solely from expanding hot gas, allowing easy starts and stable governed rotor speed across changing hover power.',
    topic: 'Turboshaft Free Power Turbine',
  },
  {
    id: 'comp-q4',
    section: 'comparison',
    prompt:
      'In aircraft ground operations, which two vital utilities does an APU (e.g., Honeywell 131-9B) supply independently without external ground carts?',
    options: [
      'Regulated pneumatic bleed air (for air-turbine engine starts & cabin packs) and 115V 400 Hz electrical power',
      'Propeller pitch thrust and supersonic afterburner reheat',
      'Wing fuel pumping and landing gear steering hydraulics directly from exhaust velocity',
      'Bypass fan air for forward takeoff roll',
    ],
    correctAnswer:
      'Regulated pneumatic bleed air (for air-turbine engine starts & cabin packs) and 115V 400 Hz electrical power',
    explanation:
      'APUs run at 100% governing speed to drive a constant-frequency 400 Hz generator and a pneumatic load compressor.',
    topic: 'APU Pneumatic & Electrical Autonomy',
  },
] as const;

export const TYPE_SORTER_ASSESSMENT: readonly TypeSorterQuestion[] = [
  {
    id: 'ts-exam-1',
    section: 'assessment',
    prompt:
      'Which engine family achieves an ultra-high 12:1 bypass ratio by placing a 3:1 Fan Drive Gear System between the LPT and front fan?',
    options: [
      'Geared Turbofan (Pratt & Whitney PW1000G)',
      'Pure Axial Turbojet (Olympus 593)',
      'Reverse-Flow Turboprop (PT6A)',
      'Coaxial Turboshaft (GE T700)',
    ],
    correctAnswer: 'Geared Turbofan (Pratt & Whitney PW1000G)',
    explanation:
      'The PW1000G FDGS allows the large fan to spin slower without tip shock while keeping the compact 3-stage LPT at optimal high RPM.',
    topic: 'Turbofan Variants (GTF)',
  },
  {
    id: 'ts-exam-2',
    section: 'assessment',
    prompt:
      'Which verified Engine Lab powerplant uses a three-spool architecture (LP N1, IP N2, HP N3) on the Airbus A330?',
    options: [
      'Rolls-Royce Trent 700',
      'CFM56-7B',
      'Pratt & Whitney PT6A',
      'Honeywell 131-9B APU',
    ],
    correctAnswer: 'Rolls-Royce Trent 700',
    explanation:
      'Rolls-Royce Trent engines split compression and turbine expansion across three concentric spools (N1, N2, N3).',
    topic: 'Three-Spool Turbofan Architecture',
  },
  {
    id: 'ts-exam-3',
    section: 'assessment',
    prompt:
      'An operator needs an aircraft powerplant optimized for hover endurance and vertical lift via main rotor gearbox transmission. Which architecture fits best?',
    options: [
      'Turboshaft (e.g., GE T700 / Arriel 2D)',
      'Pure Turbojet (Olympus 593)',
      'Ultra-High-Bypass Turbofan (GE90-115B)',
      'Widebody APU (PW901A)',
    ],
    correctAnswer: 'Turboshaft (e.g., GE T700 / Arriel 2D)',
    explanation:
      'Turboshafts extract maximum shaft horsepower rather than jet thrust to turn rotorcraft transmissions.',
    topic: 'Turboshaft Mission Fit',
  },
  {
    id: 'ts-exam-4',
    section: 'assessment',
    prompt:
      'Why does the Electronic Control Box (ECB) keep an APU spinning at 100% constant RPM regardless of cabin pack or electrical load?',
    options: [
      'Alternator output frequency must remain locked tightly at 400 Hz AC while bleed demand fluctuates',
      'To generate forward takeoff thrust from the tailcone exhaust',
      'Because APUs have three variable afterburner petals',
      'To keep main wing propellers feathered at the gate',
    ],
    correctAnswer:
      'Alternator output frequency must remain locked tightly at 400 Hz AC while bleed demand fluctuates',
    explanation:
      'Aircraft AC avionics require stable 400 Hz power; constant 100% governing speed keeps generator frequency exact while fuel flow adjusts to load.',
    topic: 'APU 400 Hz Constant-Speed Control',
  },
  {
    id: 'ts-exam-5',
    section: 'assessment',
    prompt:
      'Which comparison accurately orders propulsive mass-flow vs exhaust-velocity design across jet and shaft turbines?',
    options: [
      'Turbojet accelerates small mass very fast → Turbofan accelerates large bypass mass moderately → Turboprop accelerates huge prop mass gently',
      'Turboprop accelerates small mass faster than Mach 2 → Turbojet uses a 16:1 propeller gearbox',
      'Turboshaft produces 100% pure jet thrust while Turbofan generates zero thrust',
      'APU produces higher flight thrust than GE90-115B',
    ],
    correctAnswer:
      'Turbojet accelerates small mass very fast → Turbofan accelerates large bypass mass moderately → Turboprop accelerates huge prop mass gently',
    explanation:
      'All turbine propulsion obeys Newton’s momentum law (F = ṁ ΔV): increasing bypass or propeller disk area trades ΔV for massive air mass flow.',
    topic: 'Thrust vs Shaft Architecture Trade-offs',
  },
] as const;

export interface EngineTypeSorterSummaryReport {
  overallScore: number;
  passed: boolean;
  sortingAccuracy: number;
  matchingAccuracy: number;
  comparisonAccuracy: number;
  assessmentAccuracy: number;
  incorrectItems: Phase3IncorrectReviewItem[];
  recommendedTopics: string[];
}

export function computeEngineTypeSorterSummary(params: {
  sortingAssignments: Record<string, EngineArchitectureId | undefined>;
  componentMatchAssignments: Record<string, EngineArchitectureId | undefined>;
  comparisonAnswers: Record<string, string>;
  assessmentAnswers: Record<string, string>;
}): EngineTypeSorterSummaryReport {
  const incorrectItems: Phase3IncorrectReviewItem[] = [];
  const topicSet = new Set<string>();

  const archName = (id?: EngineArchitectureId) =>
    ENGINE_ARCHITECTURE_CATEGORIES.find((a) => a.id === id)?.name ?? 'Not Sorted';

  // 1. Sorting cards
  let sortCorrect = 0;
  for (const card of ENGINE_SORTING_CARDS) {
    const picked = params.sortingAssignments[card.id];
    if (picked === card.correctCategory) {
      sortCorrect++;
    } else {
      const topic = `${archName(card.correctCategory)} Identification`;
      topicSet.add(topic);
      incorrectItems.push({
        id: card.id,
        section: 'Description Sorting',
        prompt: `${card.title}: ${card.clue}`,
        userAnswer: archName(picked),
        correctAnswer: archName(card.correctCategory),
        explanation: card.explanation,
        topic,
      });
    }
  }
  const sortingAccuracy = Math.round((sortCorrect / ENGINE_SORTING_CARDS.length) * 100);

  // 2. Component match
  let matchCorrect = 0;
  for (const item of COMPONENT_MATCH_ITEMS) {
    const picked = params.componentMatchAssignments[item.id];
    if (picked === item.correctCategory) {
      matchCorrect++;
    } else {
      const topic = `${archName(item.correctCategory)} Hardware`;
      topicSet.add(topic);
      incorrectItems.push({
        id: item.id,
        section: 'Component Matching',
        prompt: `${item.componentName} — ${item.functionClue}`,
        userAnswer: archName(picked),
        correctAnswer: archName(item.correctCategory),
        explanation: item.explanation,
        topic,
      });
    }
  }
  const matchingAccuracy = Math.round((matchCorrect / COMPONENT_MATCH_ITEMS.length) * 100);

  // 3. Thrust vs Shaft comparison
  let compCorrect = 0;
  for (const q of THRUST_SHAFT_QUESTIONS) {
    const ans = params.comparisonAnswers[q.id] ?? 'Not Answered';
    if (ans === q.correctAnswer) {
      compCorrect++;
    } else {
      topicSet.add(q.topic);
      incorrectItems.push({
        id: q.id,
        section: 'Thrust vs Shaft Comparison',
        prompt: q.prompt,
        userAnswer: ans,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        topic: q.topic,
      });
    }
  }
  const comparisonAccuracy = Math.round((compCorrect / THRUST_SHAFT_QUESTIONS.length) * 100);

  // 4. Final assessment
  let examCorrect = 0;
  for (const q of TYPE_SORTER_ASSESSMENT) {
    const ans = params.assessmentAnswers[q.id] ?? 'Not Answered';
    if (ans === q.correctAnswer) {
      examCorrect++;
    } else {
      topicSet.add(q.topic);
      incorrectItems.push({
        id: q.id,
        section: 'Architecture Assessment',
        prompt: q.prompt,
        userAnswer: ans,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        topic: q.topic,
      });
    }
  }
  const assessmentAccuracy = Math.round((examCorrect / TYPE_SORTER_ASSESSMENT.length) * 100);

  const overallScore = Math.round(
    sortingAccuracy * 0.3 +
      matchingAccuracy * 0.25 +
      comparisonAccuracy * 0.2 +
      assessmentAccuracy * 0.25
  );

  return {
    overallScore,
    passed: overallScore >= 70,
    sortingAccuracy,
    matchingAccuracy,
    comparisonAccuracy,
    assessmentAccuracy,
    incorrectItems,
    recommendedTopics: Array.from(topicSet),
  };
}
