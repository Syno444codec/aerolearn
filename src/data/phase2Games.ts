import { ENGINE_MODELS } from './curriculum';
import { EngineComponentSpec, EngineModelSpec } from '../types/aerolearn';

// ============================================================================
// LEVEL 1 — CYCLE BUILDER DATA & THERMODYNAMIC EVALUATORS
// ============================================================================

export type CycleStageId =
  | 'intake'
  | 'compression'
  | 'combustion'
  | 'turbine'
  | 'exhaust';

export type BraytonProcessId =
  | 'isentropic-compression'
  | 'constant-pressure-heat-addition'
  | 'isentropic-expansion'
  | 'constant-pressure-heat-rejection';

export interface CycleStageSpec {
  id: CycleStageId;
  order: 1 | 2 | 3 | 4 | 5;
  code: string;
  label: string;
  shortTitle: string;
  braytonProcessId: BraytonProcessId;
  mechanicalSummary: string;
  thermodynamicAction: string;
  pressureChange: 'Slight Ram Rise' | 'Sharp Increase (Peak)' | 'Nearly Constant (High)' | 'Drop via Work Extraction' | 'Drop to Ambient';
  temperatureChange: 'Ambient / Slight Rise' | 'Compression Heating' | 'Extreme Peak Heat Addition' | 'Controlled Drop' | 'High Residual Exhaust Temp';
  velocityChange: 'Decelerated (Diffused)' | 'Controlled Axial Flow' | 'Low Flame-Zone Speed' | 'Accelerated Through Stators' | 'High Exit Jet Velocity';
  ductGeometry: string;
  keyTakeaway: string;
  ataRef: string;
}

export interface BraytonProcessSpec {
  id: BraytonProcessId;
  stepCode: string;
  title: string;
  shortLabel: string;
  mappedPhysicalStages: string;
  pvPathSummary: string;
  heatOrWorkTransfer: string;
  entropyNote: string;
  curveColor: string;
  /** SVG coordinates inside viewBox 0 0 420 270 for analytical ideal P-V loop */
  svgPathD: string;
  arrowPoint: { x: number; y: number; angleDeg: number };
  stateStart: { label: string; x: number; y: number };
  tooltip: string;
}

export interface StationComparisonSpec {
  stationId: CycleStageId;
  stationNumber: number;
  label: string;
  stationName: string;
  /** Normalized illustrative indices (0-100) for qualitative physics intuition only — NOT OEM engine limits */
  pressureIndex: number;
  temperatureIndex: number;
  velocityIndex: number;
  pressureLabel: string;
  temperatureLabel: string;
  velocityLabel: string;
  physicsExplanation: string;
}

export interface StationComparisonQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topicTag: string;
}

export interface CycleAssessmentQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topicTag: string;
}

export const CYCLE_STAGES: readonly CycleStageSpec[] = [
  {
    id: 'intake',
    order: 1,
    code: 'STAGE 01',
    label: 'INTAKE',
    shortTitle: 'Inlet & Ram Diffusion',
    braytonProcessId: 'constant-pressure-heat-rejection',
    mechanicalSummary:
      'Captures freestream ambient air smoothly with minimal turbulence or total-pressure loss before compressor blades.',
    thermodynamicAction:
      'Divergent subsonic inlet duct slows incoming airspeed, converting dynamic kinetic energy into static pressure recovery.',
    pressureChange: 'Slight Ram Rise',
    temperatureChange: 'Ambient / Slight Rise',
    velocityChange: 'Decelerated (Diffused)',
    ductGeometry: 'Divergent subsonic diffuser duct',
    keyTakeaway:
      'Air must arrive at the compressor face uniform and subsonic to prevent compressor blade stall or distortion.',
    ataRef: 'Station 1 → 2 (Intake)',
  },
  {
    id: 'compression',
    order: 2,
    code: 'STAGE 02',
    label: 'COMPRESSION',
    shortTitle: 'Axial / Centrifugal Compressor',
    braytonProcessId: 'isentropic-compression',
    mechanicalSummary:
      'Alternating rotating rotor blades add kinetic energy while stationary stator vanes diffuse velocity into static pressure rise.',
    thermodynamicAction:
      'Ideal Process 1→2 (Isentropic Compression): Volume decreases while pressure and temperature rise sharply via shaft work Wc.',
    pressureChange: 'Sharp Increase (Peak)',
    temperatureChange: 'Compression Heating',
    velocityChange: 'Controlled Axial Flow',
    ductGeometry: 'Converging annulus as density increases',
    keyTakeaway:
      'Compressor outlet is the peak static pressure station of the gas turbine before fuel is burned.',
    ataRef: 'Station 2 → 3 (Compressor)',
  },
  {
    id: 'combustion',
    order: 3,
    code: 'STAGE 03',
    label: 'COMBUSTION',
    shortTitle: 'Annular Combustor Heat Addition',
    braytonProcessId: 'constant-pressure-heat-addition',
    mechanicalSummary:
      'Atomized Jet-A1 fuel mixes with primary air (while ~70–80% secondary/dilution air cools combustor walls and tempers peak flame gas).',
    thermodynamicAction:
      'Ideal Process 2→3 (Constant-Pressure Heat Addition): Chemical heat Qin raises gas temperature dramatically and expands specific volume at nearly constant high pressure.',
    pressureChange: 'Nearly Constant (High)',
    temperatureChange: 'Extreme Peak Heat Addition',
    velocityChange: 'Low Flame-Zone Speed',
    ductGeometry: 'Swirlers + perforated flame liner + dilution zone',
    keyTakeaway:
      'Combustion happens continuously at essentially constant pressure (with ~3–6% liner loss), NOT in an enclosed constant-volume piston chamber.',
    ataRef: 'Station 3 → 4 (Combustor)',
  },
  {
    id: 'turbine',
    order: 4,
    code: 'STAGE 04',
    label: 'TURBINE',
    shortTitle: 'HPT & LPT Work Extraction',
    braytonProcessId: 'isentropic-expansion',
    mechanicalSummary:
      'Stationary turbine nozzle guide vanes accelerate and turn hot gas onto rotating turbine blades to spin the compressor (and front fan/gearbox).',
    thermodynamicAction:
      'Ideal Process 3→4 (Isentropic Expansion — Mechanical Work): Gas expands, causing pressure and temperature to fall as enthalpy converts to shaft work Wt.',
    pressureChange: 'Drop via Work Extraction',
    temperatureChange: 'Controlled Drop',
    velocityChange: 'Accelerated Through Stators',
    ductGeometry: 'Diverging turbine blade annulus as gas expands',
    keyTakeaway:
      'The turbine must extract roughly two-thirds of total gas work solely to keep the compressor turning.',
    ataRef: 'Station 4 → 5 (Turbine)',
  },
  {
    id: 'exhaust',
    order: 5,
    code: 'STAGE 05',
    label: 'EXHAUST',
    shortTitle: 'Propelling Nozzle & Atmospheric Closure',
    braytonProcessId: 'constant-pressure-heat-rejection',
    mechanicalSummary:
      'Convergent exhaust nozzle and tailcone convert remaining gas pressure energy into a high-velocity rearward propulsive jet.',
    thermodynamicAction:
      'Completes expansion to exhaust jet momentum while atmosphere absorbs residual thermal energy (ideal closure Process 4→1 back to ambient State 1).',
    pressureChange: 'Drop to Ambient',
    temperatureChange: 'High Residual Exhaust Temp',
    velocityChange: 'High Exit Jet Velocity',
    ductGeometry: 'Convergent propelling nozzle (subsonic/choked jet)',
    keyTakeaway:
      'In a convergent nozzle, static pressure falls toward ambient while gas velocity reaches its maximum exit momentum.',
    ataRef: 'Station 5 → 8/9 (Exhaust)',
  },
] as const;

export const EXPECTED_CYCLE_STAGE_ORDER: readonly CycleStageId[] = [
  'intake',
  'compression',
  'combustion',
  'turbine',
  'exhaust',
];

export const BRAYTON_PROCESSES: readonly BraytonProcessSpec[] = [
  {
    id: 'isentropic-compression',
    stepCode: '1 → 2',
    title: 'Process 1 → 2: Isentropic Compression',
    shortLabel: 'Isentropic Compression',
    mappedPhysicalStages: 'Physical Station: COMPRESSION (Compressor)',
    pvPathSummary: 'Volume decreases (V1 → V2) while Pressure rises steeply along PV^γ = const.',
    heatOrWorkTransfer: 'Mechanical Work Input (Wc) delivered from turbine shaft',
    entropyNote: 'Idealized reversible & adiabatic (S = constant); real compressors experience minor blade/casing losses.',
    curveColor: '#0EA5E9',
    svgPathD: 'M 255 215 Q 195 168 148 74',
    arrowPoint: { x: 196, y: 152, angleDeg: -128 },
    stateStart: { label: 'State 1 · Ambient Inlet', x: 255, y: 215 },
    tooltip: 'Compressor forces air into smaller volume: static P and T rise sharply.',
  },
  {
    id: 'constant-pressure-heat-addition',
    stepCode: '2 → 3',
    title: 'Process 2 → 3: Constant-Pressure Heat Addition',
    shortLabel: 'Isobaric Heat Addition',
    mappedPhysicalStages: 'Physical Station: COMBUSTION (Combustor)',
    pvPathSummary: 'Horizontal upper P-V line: Pressure stays high & nearly constant while specific volume expands cleanly.',
    heatOrWorkTransfer: 'Thermal Heat Input (Qin) via continuous Jet-A1 combustion',
    entropyNote: 'Temperature jumps to peak turbine inlet temperature while volume increases.',
    curveColor: '#F97316',
    svgPathD: 'M 148 74 L 274 74',
    arrowPoint: { x: 212, y: 74, angleDeg: 0 },
    stateStart: { label: 'State 2 · Compressor Exit', x: 148, y: 74 },
    tooltip: 'Fuel burns continuously in an open combustor: P stays nearly steady while gas expands and T peaks.',
  },
  {
    id: 'isentropic-expansion',
    stepCode: '3 → 4',
    title: 'Process 3 → 4: Isentropic Expansion',
    shortLabel: 'Isentropic Expansion',
    mappedPhysicalStages: 'Physical Stations: TURBINE + Propelling Nozzle Expansion',
    pvPathSummary: 'Specific volume increases (V3 → V4) while pressure drops smoothly along PV^γ = const.',
    heatOrWorkTransfer: 'Shaft Work Output (Wt) + Remaining Nozzle Thrust Acceleration',
    entropyNote: 'Enthalpy converts to turbine torque (driving compressor/fan) and exit jet kinetic energy.',
    curveColor: '#F59E0B',
    svgPathD: 'M 274 74 Q 318 158 378 215',
    arrowPoint: { x: 322, y: 154, angleDeg: 47 },
    stateStart: { label: 'State 3 · Turbine Inlet Peak T', x: 274, y: 74 },
    tooltip: 'Hot pressurized gas expands across turbine & nozzle: P & T drop as useful work & jet velocity are produced.',
  },
  {
    id: 'constant-pressure-heat-rejection',
    stepCode: '4 → 1',
    title: 'Process 4 → 1: Constant-Pressure Heat Rejection',
    shortLabel: 'Isobaric Heat Rejection (Open Atmosphere Closure)',
    mappedPhysicalStages: 'Conceptual Closure after EXHAUST / Open-Cycle Ambient Reset → INTAKE',
    pvPathSummary: 'Horizontal lower P-V baseline returning exhaust state conceptually to ambient State 1.',
    heatOrWorkTransfer: 'Heat Rejected (Qout) to atmosphere as fresh ambient air enters intake',
    entropyNote: 'Real aircraft turbines are open cycles discharging into atmosphere rather than recirculating exhaust gas.',
    curveColor: '#10B981',
    svgPathD: 'M 378 215 L 255 215',
    arrowPoint: { x: 316, y: 215, angleDeg: 180 },
    stateStart: { label: 'State 4 · Exhaust Ambient Pressure', x: 378, y: 215 },
    tooltip: 'Ideal thermodynamic closure: exhaust gas cools at ambient pressure while fresh air enters Stage 01 Intake.',
  },
] as const;

export const BRAYTON_PV_MODEL_NOTE =
  'Curriculum Distinction: A jet engine uses 5 physical airflow stations (Intake, Compression, Combustion, Turbine, Exhaust) operating as an open steady-flow cycle, which is modeled analytically by the 4 ideal closed Brayton P-V processes (1→2 Compression, 2→3 Heat Addition, 3→4 Expansion, 4→1 Heat Rejection).';

export const STATION_ILLUSTRATIVE_DISCLAIMER =
  'Illustrative normalized educational indices (0–100 scale) showing relative physical trends only — not calibrated OEM engine test-cell limits.';

export const STATION_COMPARISONS: readonly StationComparisonSpec[] = [
  {
    stationId: 'intake',
    stationNumber: 1,
    label: 'Inlet',
    stationName: 'Station 1–2 · Inlet Diffuser Exit',
    pressureIndex: 18,
    temperatureIndex: 14,
    velocityIndex: 35,
    pressureLabel: 'Ambient + Slight Ram Recovery',
    temperatureLabel: 'Near Ambient',
    velocityLabel: 'Decelerated / Diffused',
    physicsExplanation:
      'Subsonic divergent inlet slows airflow prior to compressor blades, trading excess ram velocity for smooth static pressure recovery.',
  },
  {
    stationId: 'compression',
    stationNumber: 2,
    label: 'Compressor Outlet',
    stationName: 'Station 3 · Compressor Discharge',
    pressureIndex: 96,
    temperatureIndex: 48,
    velocityIndex: 28,
    pressureLabel: 'Peak Cycle Static Pressure',
    temperatureLabel: 'Significant Compression Heat',
    velocityLabel: 'Low Axial Diffused Speed',
    physicsExplanation:
      'Work from rotor stages plus diffusion in stator passages achieves peak engine pressure while keeping velocity moderate for stable flame holding.',
  },
  {
    stationId: 'combustion',
    stationNumber: 3,
    label: 'Combustor Outlet',
    stationName: 'Station 4 · Turbine Entry (TIT Zone)',
    pressureIndex: 91,
    temperatureIndex: 98,
    velocityIndex: 38,
    pressureLabel: 'High (~Constant, Minor Liner Drop)',
    temperatureLabel: 'Maximum Gas-Path Temperature',
    velocityLabel: 'Controlled Subsonic Mixing',
    physicsExplanation:
      'Continuous fuel burning raises thermal energy and specific volume dramatically at nearly constant pressure (~4% liner loss).',
  },
  {
    stationId: 'turbine',
    stationNumber: 4,
    label: 'Turbine Outlet',
    stationName: 'Station 5 · Post-Turbine Exit',
    pressureIndex: 42,
    temperatureIndex: 66,
    velocityIndex: 62,
    pressureLabel: 'Drop Due to Shaft Work Extraction',
    temperatureLabel: 'Reduced After Enthalpy Extraction',
    velocityLabel: 'Increased Across Guide Vanes',
    physicsExplanation:
      'Gas gives up pressure and temperature across HPT/LPT stages to drive the compressor/fan spool while beginning rearward acceleration.',
  },
  {
    stationId: 'exhaust',
    stationNumber: 5,
    label: 'Exhaust',
    stationName: 'Station 8–9 · Exhaust Nozzle Exit',
    pressureIndex: 15,
    temperatureIndex: 54,
    velocityIndex: 95,
    pressureLabel: 'Expanded to Near Ambient',
    temperatureLabel: 'Still Hot (Heat Rejected to Air)',
    velocityLabel: 'Peak Propulsive Jet Velocity',
    physicsExplanation:
      'Convergent propelling nozzle drops remaining pressure down toward ambient to produce high exit velocity and net forward thrust.',
  },
] as const;

export const STATION_CHALLENGES: readonly StationComparisonQuestion[] = [
  {
    id: 'st-q1',
    prompt: 'Across the five gas-turbine stations, where does static gas PRESSURE reach its highest peak?',
    options: [
      'Inlet diffuser entry',
      'Compressor outlet (Station 3)',
      'Turbine outlet',
      'Exhaust nozzle exit plane',
    ],
    correctAnswer: 'Compressor outlet (Station 3)',
    explanation:
      'The multi-stage compressor compresses air to peak static pressure before it enters the combustor, where slight burner liner drag causes pressure to dip marginally.',
    topicTag: 'Pressure Profile',
  },
  {
    id: 'st-q2',
    prompt: 'At which station does gas TEMPERATURE reach its cycle maximum?',
    options: [
      'Inlet',
      'Compressor outlet',
      'Combustor outlet / Turbine Entry',
      'Exhaust exit',
    ],
    correctAnswer: 'Combustor outlet / Turbine Entry',
    explanation:
      'Isobaric chemical combustion adds thermal energy (Qin), pushing gas temperature to its absolute cycle peak right at combustor exit / turbine inlet.',
    topicTag: 'Temperature Profile',
  },
  {
    id: 'st-q3',
    prompt: 'Why does a subsonic intake duct slow airflow velocity just ahead of the compressor face?',
    options: [
      'To raise kinetic energy before burning fuel',
      'To convert ram velocity into smooth static pressure rise and avoid blade stall',
      'Because compressor blades cannot spin at high altitude',
      'To create a vacuum inside the diffuser',
    ],
    correctAnswer: 'To convert ram velocity into smooth static pressure rise and avoid blade stall',
    explanation:
      'A divergent subsonic inlet slows air gently, recovering static pressure while ensuring stable subsonic flow into the first compressor stage.',
    topicTag: 'Inlet Diffusion',
  },
  {
    id: 'st-q4',
    prompt: 'What happens inside the convergent EXHAUST nozzle to generate thrust momentum?',
    options: [
      'Pressure climbs back to compressor outlet pressure while velocity drops',
      'Temperature increases to melt the exhaust cone',
      'Remaining static pressure drops toward ambient while gas velocity accelerates sharply',
      'Airflow reverses toward the combustor',
    ],
    correctAnswer: 'Remaining static pressure drops toward ambient while gas velocity accelerates sharply',
    explanation:
      'Following conservation of energy in a subsonic convergent duct, pressure energy is converted into high exit velocity (F ≈ ṁ(Vj − V0)).',
    topicTag: 'Nozzle Velocity Trade-off',
  },
];

export const CYCLE_BUILDER_ASSESSMENT: readonly CycleAssessmentQuestion[] = [
  {
    id: 'cb-a1',
    prompt:
      'Why does an ideal Brayton cycle diagram show 4 processes even though a jet engine has 5 physical stages (Intake, Compression, Combustion, Turbine, Exhaust)?',
    options: [
      'Turbines skip exhaust expansion entirely in real aircraft',
      'Ideal Brayton models an open steady-flow engine using 4 closed thermodynamic legs (compression, isobaric heat addition, expansion, ambient heat rejection)',
      'Intake and combustion occur inside the same rotating disk',
      'Compression is excluded from thermodynamic P-V analysis',
    ],
    correctAnswer:
      'Ideal Brayton models an open steady-flow engine using 4 closed thermodynamic legs (compression, isobaric heat addition, expansion, ambient heat rejection)',
    explanation:
      'In closed-cycle analysis, atmospheric discharge and fresh intake air are bridged by conceptual constant-pressure heat rejection (4→1), while turbine shaft work and nozzle expansion belong to Process 3→4.',
    topicTag: 'Brayton 4-Process vs 5-Stage Mapping',
  },
  {
    id: 'cb-a2',
    prompt:
      'On a Brayton P-V diagram, what is true along Process 2 → 3 (Combustion heat addition)?',
    options: [
      'Volume remains fixed like an Otto piston engine while pressure spikes vertically',
      'Pressure stays essentially constant while specific volume and temperature expand sharply',
      'Pressure drops rapidly while temperature freezes',
      'Entropy remains strictly zero throughout fuel burning',
    ],
    correctAnswer:
      'Pressure stays essentially constant while specific volume and temperature expand sharply',
    explanation:
      'Because a gas turbine combustor is open at both ends, burning gas is free to expand downstream—producing near-isobaric heat addition rather than a constant-volume pressure explosion.',
    topicTag: 'Constant-Pressure Heat Addition',
  },
  {
    id: 'cb-a3',
    prompt:
      'Why does turbine entry gas still require high-pressure energy leaving the turbine toward the nozzle?',
    options: [
      'Only ~1% of turbine energy goes to the compressor',
      'The turbine only extracts sufficient work to drive the compressor/fan and accessories, leaving residual pressure for exhaust jet thrust',
      'The exhaust nozzle adds extra fuel at the tailcone without an afterburner',
      'The intake requires bleed pressure to close completely',
    ],
    correctAnswer:
      'The turbine only extracts sufficient work to drive the compressor/fan and accessories, leaving residual pressure for exhaust jet thrust',
    explanation:
      'In a pure jet/turbofan core, HPT/LPT extract compressor/fan shaft work first; remaining pressure drives exhaust jet acceleration (or on turboprops/turboshafts, nearly all remaining energy goes to the free power turbine).',
    topicTag: 'Turbine-Compressor Work Balance',
  },
  {
    id: 'cb-a4',
    prompt:
      'If compressor Pressure Ratio is high cleanly (Process 1→2), what happens to enclosed P-V loop area (net work capacity) assuming safe turbine metal limits?',
    options: [
      'Higher pressure ratio widens useful Brayton thermodynamic efficiency and cycle work',
      'Higher pressure ratio makes combustion constant-volume',
      'Compressor work drops to zero',
      'Combustor outlet temperature automatically drops below ambient',
    ],
    correctAnswer:
      'Higher pressure ratio widens useful Brayton thermodynamic efficiency and cycle work',
    explanation:
      'Ideal Brayton thermal efficiency increases directly with pressure ratio (η = 1 − 1/r_p^((γ−1)/γ)).',
    topicTag: 'Brayton Efficiency & Pressure Ratio',
  },
  {
    id: 'cb-a5',
    prompt:
      'Which physical pairing correctly describes how a single axial compressor stage (rotor + stator) works?',
    options: [
      'Stator spins to heat air; rotor cools air',
      'Rotor blades accelerate air (adding kinetic energy); downstream stator vanes diffuse velocity into static pressure rise',
      'Rotor lowers static pressure; stator burns fuel',
      'Stator blocks airflow completely until surge',
    ],
    correctAnswer:
      'Rotor blades accelerate air (adding kinetic energy); downstream stator vanes diffuse velocity into static pressure rise',
    explanation:
      'Each compressor stage uses diverging rotor and stator passages to step static pressure upward cleanly across every stage.',
    topicTag: 'Compression Stage Mechanics',
  },
];

export function evaluateCycleSequence(submittedOrder: CycleStageId[]): {
  isCompleteOrder: boolean;
  isAllCorrect: boolean;
  correctPositions: number;
  totalPositions: number;
  accuracyPercent: number;
  positionFeedback: { stageId: CycleStageId; expectedId: CycleStageId; isCorrect: boolean }[];
} {
  const totalPositions = EXPECTED_CYCLE_STAGE_ORDER.length;
  const positionFeedback = EXPECTED_CYCLE_STAGE_ORDER.map((expectedId, idx) => {
    const stageId = submittedOrder[idx];
    return {
      stageId,
      expectedId,
      isCorrect: stageId === expectedId,
    };
  });
  const correctPositions = positionFeedback.filter((p) => p.isCorrect).length;
  const isCompleteOrder =
    submittedOrder.length === totalPositions && new Set(submittedOrder).size === totalPositions;
  const isAllCorrect = isCompleteOrder && correctPositions === totalPositions;
  const accuracyPercent = Math.round((correctPositions / totalPositions) * 100);
  return {
    isCompleteOrder,
    isAllCorrect,
    correctPositions,
    totalPositions,
    accuracyPercent,
    positionFeedback,
  };
}

export function evaluateBraytonMapping(
  assignments: Partial<Record<BraytonProcessId, CycleStageId>>
): {
  correctCount: number;
  totalCount: number;
  accuracyPercent: number;
  details: Record<BraytonProcessId, { expectedStage: CycleStageId; isCorrect: boolean }>;
} {
  // Canonical physical station primary match for each of the 4 Brayton legs
  const canonicalMatch: Record<BraytonProcessId, CycleStageId> = {
    'isentropic-compression': 'compression',
    'constant-pressure-heat-addition': 'combustion',
    'isentropic-expansion': 'turbine',
    'constant-pressure-heat-rejection': 'exhaust',
  };

  let correctCount = 0;
  const details = {} as Record<BraytonProcessId, { expectedStage: CycleStageId; isCorrect: boolean }>;

  (Object.keys(canonicalMatch) as BraytonProcessId[]).forEach((pid) => {
    const expectedStage = canonicalMatch[pid];
    // For heat rejection closure, accept either exhaust or intake as sound reasoning? Wait: Exhaust is primary discharge closure, Intake is reset. Let's state clearly in UI "Exhaust (Atmosphere Discharge Closure)" so it's 100% unambiguous!
    const isCorrect = assignments[pid] === expectedStage;
    if (isCorrect) correctCount += 1;
    details[pid] = { expectedStage, isCorrect };
  });

  const totalCount = 4;
  return {
    correctCount,
    totalCount,
    accuracyPercent: Math.round((correctCount / totalCount) * 100),
    details,
  };
}

export interface CycleBuilderSummaryReport {
  overallScore: number;
  passed: boolean;
  sequenceAccuracy: number;
  braytonAccuracy: number;
  stationAccuracy: number;
  assessmentAccuracy: number;
  correctCount: number;
  incorrectCount: number;
  recommendedTopics: string[];
}

export function computeCycleBuilderSummary(params: {
  sequenceOrder: CycleStageId[];
  braytonAssignments: Partial<Record<BraytonProcessId, CycleStageId>>;
  stationAnswers: Record<string, string>;
  assessmentAnswers: Record<string, string>;
}): CycleBuilderSummaryReport {
  const seqRes = evaluateCycleSequence(params.sequenceOrder);
  const brayRes = evaluateBraytonMapping(params.braytonAssignments);

  let stationCorrect = 0;
  const weakTopics = new Set<string>();

  if (!seqRes.isAllCorrect) {
    weakTopics.add('Gas-Turbine 5-Station Physical Flow Order (Intake → Exhaust)');
  }
  if (brayRes.correctCount < brayRes.totalCount) {
    weakTopics.add('4 Ideal Brayton P-V Processes vs Open Jet Stations');
  }

  for (const q of STATION_CHALLENGES) {
    if (params.stationAnswers[q.id] === q.correctAnswer) {
      stationCorrect += 1;
    } else {
      weakTopics.add(q.topicTag);
    }
  }

  let assessCorrect = 0;
  for (const q of CYCLE_BUILDER_ASSESSMENT) {
    if (params.assessmentAnswers[q.id] === q.correctAnswer) {
      assessCorrect += 1;
    } else {
      weakTopics.add(q.topicTag);
    }
  }

  const stationAccuracy = Math.round((stationCorrect / STATION_CHALLENGES.length) * 100);
  const assessmentAccuracy = Math.round((assessCorrect / CYCLE_BUILDER_ASSESSMENT.length) * 100);

  const totalItems =
    seqRes.totalPositions +
    brayRes.totalCount +
    STATION_CHALLENGES.length +
    CYCLE_BUILDER_ASSESSMENT.length;
  const correctCount =
    seqRes.correctPositions + brayRes.correctCount + stationCorrect + assessCorrect;
  const incorrectCount = totalItems - correctCount;

  const overallScore = Math.round(
    seqRes.accuracyPercent * 0.25 +
      brayRes.accuracyPercent * 0.25 +
      stationAccuracy * 0.2 +
      assessmentAccuracy * 0.3
  );

  // Require passing composite mastery (>= 70%) AND verified sequence comprehension (>= 80% sequence)
  const passed = overallScore >= 70 && seqRes.accuracyPercent >= 80;

  return {
    overallScore,
    passed,
    sequenceAccuracy: seqRes.accuracyPercent,
    braytonAccuracy: brayRes.accuracyPercent,
    stationAccuracy,
    assessmentAccuracy,
    correctCount,
    incorrectCount,
    recommendedTopics: Array.from(weakTopics),
  };
}

// ============================================================================
// LEVEL 2 — BUILD THE ENGINE DATA & ARCHITECTURE VALIDATORS
// ============================================================================

export type BuildEngineId = 'cfm56-7b' | 'ge90-115b' | 'trent-700' | 'pw1000g' | 'pt6a';

export interface EngineAssemblyStepSpec {
  stepNumber: number;
  componentId: string;
  sectionRole:
    | 'Inlet / Fan'
    | 'Geared Fan Reduction'
    | 'Compression'
    | 'Combustion'
    | 'Turbine Drive'
    | 'Exhaust'
    | 'Accessory & Systems'
    | 'Propeller Reduction';
  spoolLink: string;
  fitmentInstruction: string;
  mechanicalRationale: string;
  slotPositionLabel: string;
}

export interface EngineSpoolGaugeConcept {
  label: string;
  spoolName: string;
  idlePercentConcept: number;
  behaviorNote: string;
}

export interface EngineAssemblyProfile {
  engineId: BuildEngineId;
  architectureTag: string;
  architectureDifferenceNote: string;
  flowDirection: 'front-to-rear' | 'reverse-flow-aft-to-front';
  spoolTopologyLabel: string;
  assemblySteps: EngineAssemblyStepSpec[];
  gaugesConcept: EngineSpoolGaugeConcept[];
  educationalDisclaimer: string;
}

export const ENGINE_ASSEMBLY_PROFILES: Record<BuildEngineId, EngineAssemblyProfile> = {
  'cfm56-7b': {
    engineId: 'cfm56-7b',
    architectureTag: 'Twin-Spool High-Bypass Turbofan (Complete 9-Module Build)',
    architectureDifferenceNote:
      'Standard commercial axial twin-spool turbofan: cold section (Fan + Compressor) leads straight back into Annular Combustor, HPT/LPT Turbines, Convergent Nozzle, and external Accessory/Fuel/Oil/Ignition systems.',
    flowDirection: 'front-to-rear',
    spoolTopologyLabel: 'Twin Concentric Spools: N1 (Fan + Booster + LPT) & N2 (HPC + HPT + Gearbox)',
    assemblySteps: [
      {
        stepNumber: 1,
        componentId: 'cfm-fan',
        sectionRole: 'Inlet / Fan',
        spoolLink: 'N1 Low-Pressure Spool (Forward)',
        fitmentInstruction:
          'Mount the titanium fan assembly, acoustic intake cowl, and anti-ice lip at the forward intake station.',
        mechanicalRationale:
          'Establishes primary bypass mass flow and shields the core inlet face.',
        slotPositionLabel: 'Station 1 · Nose Intake',
      },
      {
        stepNumber: 2,
        componentId: 'cfm-compressor',
        sectionRole: 'Compression',
        spoolLink: 'N1 Booster + N2 9-Stage HPC Core',
        fitmentInstruction:
          'Align the axial booster and 9-stage HP compressor behind the fan splitter hub.',
        mechanicalRationale:
          'Builds high-pressure core air prior to fuel mixing; driven internally by N2/N1 shafts.',
        slotPositionLabel: 'Station 2–3 · Cold Core',
      },
      {
        stepNumber: 3,
        componentId: 'cfm-combustor',
        sectionRole: 'Combustion',
        spoolLink: 'Static Core Hot Section',
        fitmentInstruction:
          'Install the continuous annular combustion chamber downstream of the compressor diffuser.',
        mechanicalRationale:
          'Maintains stable flame zones for constant-pressure heat addition.',
        slotPositionLabel: 'Station 4 · Burner Core',
      },
      {
        stepNumber: 4,
        componentId: 'cfm-turbine',
        sectionRole: 'Turbine Drive',
        spoolLink: 'HPT (drives N2) & 4-Stage LPT (drives N1 Fan)',
        fitmentInstruction:
          'Seat the HPT & LPT rotor stages, coupling concentric drive shafts forward to compressor and fan.',
        mechanicalRationale:
          'Extracts thermal enthalpy to sustain continuous compressor and fan rotation.',
        slotPositionLabel: 'Station 5 · Hot Turbine',
      },
      {
        stepNumber: 5,
        componentId: 'cfm-nozzle',
        sectionRole: 'Exhaust',
        spoolLink: 'Aft Exhaust Frame',
        fitmentInstruction:
          'Attach the Inconel tailcone plug and core exhaust nozzle to complete the main gas path.',
        mechanicalRationale:
          'Shapes core exhaust jet expansion and velocity profile downstream of LPT.',
        slotPositionLabel: 'Station 8 · Core Exhaust',
      },
      {
        stepNumber: 6,
        componentId: 'cfm-gearbox',
        sectionRole: 'Accessory & Systems',
        spoolLink: 'Mechanically Coupled to N2 Spool via Radial Drive',
        fitmentInstruction:
          'Bolt the lower accessory gearbox beneath the fan/compressor case to receive starter & N2 torque.',
        mechanicalRationale:
          'Transmits pneumatic starter cranking torque into N2 during start and drives IDG/hydraulic/oil pumps in flight.',
        slotPositionLabel: 'Lower Fan Cowl Case',
      },
      {
        stepNumber: 7,
        componentId: 'cfm-oil',
        sectionRole: 'Accessory & Systems',
        spoolLink: 'Dry-Sump Bearing Lubrication Circuit',
        fitmentInstruction:
          'Install the oil tank, supply/scavenge plumbing to main N1/N2 bearing sumps.',
        mechanicalRationale:
          'Protects high-speed spool bearings against heat and friction prior to rotation.',
        slotPositionLabel: 'Upper-Left Accessory Pad',
      },
      {
        stepNumber: 8,
        componentId: 'cfm-fuel',
        sectionRole: 'Accessory & Systems',
        spoolLink: 'FADEC Hydro-Mechanical Unit & Spray Ring',
        fitmentInstruction:
          'Connect the HMU metering unit and fuel manifold lines feeding combustor nozzles.',
        mechanicalRationale:
          'Meters pressurized Jet-A1 precisely according to N2 speed and throttle schedule.',
        slotPositionLabel: 'Core Casing → Burner',
      },
      {
        stepNumber: 9,
        componentId: 'cfm-ignition',
        sectionRole: 'Accessory & Systems',
        spoolLink: 'Dual-Channel High-Energy Exciter',
        fitmentInstruction:
          'Complete assembly by fitting the ignition exciters and shielded leads to combustor igniter plugs.',
        mechanicalRationale:
          'Provides high-energy spark to ignite fuel-air mixture once N2 reaches light-off motoring speed.',
        slotPositionLabel: 'Lower-Aft Combustor Case',
      },
    ],
    gaugesConcept: [
      {
        label: 'N1 Fan Spool',
        spoolName: 'Low-Pressure Fan + 3-Stage LPC',
        idlePercentConcept: 24,
        behaviorNote: 'Rotates smoothly via LPT aerodynamic gas coupling as exhaust flow builds.',
      },
      {
        label: 'N2 Core Spool',
        spoolName: '9-Stage HPC + HPT + Starter Drive',
        idlePercentConcept: 62,
        behaviorNote: 'Cranked first by starter via AGB, reaches self-sustaining speed first after light-off.',
      },
      {
        label: 'EGT / Gas Temp',
        spoolName: 'Turbine Gas Indication Concept',
        idlePercentConcept: 48,
        behaviorNote: 'Rises cleanly at fuel ignition, then stabilizes smoothly once starter cuts out.',
      },
    ],
    educationalDisclaimer:
      'Simplified educational assembly sequence illustrating gas-path and system relationships — NOT an approved AMM installation manual.',
  },

  'ge90-115b': {
    engineId: 'ge90-115b',
    architectureTag: 'Ultra-High-Bypass Twin-Spool Composite Turbofan',
    architectureDifferenceNote:
      'Features 22 composite wide-chord fan blades driving a 9:1 bypass ratio, twin-annular low-NOx combustor (DAC), and 6-stage LPT.',
    flowDirection: 'front-to-rear',
    spoolTopologyLabel: 'Heavy Twin-Spool (N1 Composite Fan + 6-LPT / N2 9-HPC + 2-HPT)',
    assemblySteps: [
      {
        stepNumber: 1,
        componentId: 'ge90-fan',
        sectionRole: 'Inlet / Fan',
        spoolLink: 'N1 Composite Fan Rotor',
        fitmentInstruction: 'Install the 22-blade carbon-composite fan with titanium leading edges.',
        mechanicalRationale: 'Delivers massive cold bypass airflow around the compact core.',
        slotPositionLabel: 'Forward Fan Frame',
      },
      {
        stepNumber: 2,
        componentId: 'ge90-compressor',
        sectionRole: 'Compression',
        spoolLink: 'N1 Booster + N2 High-Ratio HPC',
        fitmentInstruction: 'Seat the 4-stage booster and 9-stage high-pressure axial compressor.',
        mechanicalRationale: 'Delivers high overall core pressure ratio ahead of the DAC burner.',
        slotPositionLabel: 'Core Compression Case',
      },
      {
        stepNumber: 3,
        componentId: 'ge90-combustor',
        sectionRole: 'Combustion',
        spoolLink: 'Static Twin-Annular DAC Combustor',
        fitmentInstruction: 'Mount the double-annular low-emission combustor liner.',
        mechanicalRationale: 'Stages pilot and main fuel zones to curb NOx at high takeoff thrust.',
        slotPositionLabel: 'Mid-Core Burner',
      },
      {
        stepNumber: 4,
        componentId: 'ge90-turbine',
        sectionRole: 'Turbine Drive',
        spoolLink: '2-HPT (N2) + 6-Stage LPT (N1 Fan)',
        fitmentInstruction: 'Couple the 2-stage HPT and 6-stage LPT section.',
        mechanicalRationale: 'Large 6-stage LPT recovers sufficient torque to turn the massive composite fan.',
        slotPositionLabel: 'Aft Turbine Section',
      },
      {
        stepNumber: 5,
        componentId: 'ge90-nozzle',
        sectionRole: 'Exhaust',
        spoolLink: 'Core Exhaust Cone',
        fitmentInstruction: 'Attach the lightweight acoustic core nozzle and tailcone.',
        mechanicalRationale: 'Directs expanded core flow cleanly rearward.',
        slotPositionLabel: 'Rear Exhaust Plane',
      },
      {
        stepNumber: 6,
        componentId: 'ge90-gearbox',
        sectionRole: 'Accessory & Systems',
        spoolLink: 'N2 Radial Transfer & Accessory Gearbox',
        fitmentInstruction: 'Fit the lower transfer & accessory gearbox module.',
        mechanicalRationale: 'Couples pneumatic starter torque to N2 and drives FADEC PMAs & IDGs.',
        slotPositionLabel: 'Lower Core Casing',
      },
    ],
    gaugesConcept: [
      {
        label: 'N1 Fan Spool',
        spoolName: '22-Blade Composite Fan + 6-LPT',
        idlePercentConcept: 22,
        behaviorNote: 'High rotational inertia spins up steadily after N2 stabilization.',
      },
      {
        label: 'N2 Core Spool',
        spoolName: '9-Stage HPC + 2-Stage HPT',
        idlePercentConcept: 60,
        behaviorNote: 'Driven initially by starter through transfer gearbox.',
      },
      {
        label: 'EGT / Gas Temp',
        spoolName: 'Turbine Exhaust Indication Concept',
        idlePercentConcept: 46,
        behaviorNote: 'Monitored closely during DAC pilot-zone light-off.',
      },
    ],
    educationalDisclaimer:
      'Simplified educational assembly sequence illustrating ultra-high-bypass core & fan coupling — NOT an approved AMM procedure.',
  },

  'trent-700': {
    engineId: 'trent-700',
    architectureTag: 'Rolls-Royce Three-Spool Turbofan (N1 / N2 / N3)',
    architectureDifferenceNote:
      'Signature Rolls-Royce 3-spool layout: independent N1 Fan, N2 Intermediate-Pressure Compressor (IPC), and N3 High-Pressure Compressor (HPC) each turn on 3 concentric shafts at optimized speeds.',
    flowDirection: 'front-to-rear',
    spoolTopologyLabel: 'Triple Concentric Spools: N1 (LP), N2 (IP), & N3 (HP)',
    assemblySteps: [
      {
        stepNumber: 1,
        componentId: 'tr-fan',
        sectionRole: 'Inlet / Fan',
        spoolLink: 'N1 Independent Low-Pressure Spool',
        fitmentInstruction: 'Install the 26-blade hollow titanium wide-chord fan on the N1 LP shaft.',
        mechanicalRationale: 'Operates at optimal slower aerodynamic tip speed independent of IPC/HPC.',
        slotPositionLabel: 'Forward Fan Case',
      },
      {
        stepNumber: 2,
        componentId: 'tr-compressor',
        sectionRole: 'Compression',
        spoolLink: 'N2 (8-IPC) & N3 (6-HPC) Concentric Spools',
        fitmentInstruction: 'Fit the dual-spool 8-stage IP & 6-stage HP compressor module.',
        mechanicalRationale: 'Splitting compression across N2 & N3 minimizes variable stator complexity.',
        slotPositionLabel: 'Core IPC / HPC Section',
      },
      {
        stepNumber: 3,
        componentId: 'tr-combustor',
        sectionRole: 'Combustion',
        spoolLink: 'Tiled Annular Burner',
        fitmentInstruction: 'Install the segmented heat-shield tiled annular combustor.',
        mechanicalRationale: 'Cast removable tiles shield outer liner from peak combustion temperatures.',
        slotPositionLabel: 'Burner Section',
      },
      {
        stepNumber: 4,
        componentId: 'tr-turbine',
        sectionRole: 'Turbine Drive',
        spoolLink: '1-HP (N3), 1-IP (N2), & 4-LP (N1) Concentric Drives',
        fitmentInstruction: 'Seat the 3-spool turbine assembly linking HP→N3, IP→N2, and LP→N1.',
        mechanicalRationale: 'Each turbine wheel drives its dedicated concentric shaft independently.',
        slotPositionLabel: 'Hot Turbine Module',
      },
      {
        stepNumber: 5,
        componentId: 'tr-nozzle',
        sectionRole: 'Exhaust',
        spoolLink: 'Forced Lobed Mixer & Exhaust Frame',
        fitmentInstruction: 'Finish with the lobed forced mixer blending core and bypass exhaust streams.',
        mechanicalRationale: 'Reduces exhaust jet shear noise and improves net propulsive efficiency.',
        slotPositionLabel: 'Aft Exhaust Frame',
      },
    ],
    gaugesConcept: [
      {
        label: 'N1 LP Fan',
        spoolName: 'Wide-Chord Fan + 4-LPT',
        idlePercentConcept: 23,
        behaviorNote: 'Spins slowest due to large fan diameter on outer N1 concentric shaft.',
      },
      {
        label: 'N2 IP Spool',
        spoolName: '8-IPC + 1-IPT',
        idlePercentConcept: 49,
        behaviorNote: 'Intermediate compression spool bridges LP and HP speeds smoothly.',
      },
      {
        label: 'N3 HP Spool',
        spoolName: '6-HPC + 1-HPT',
        idlePercentConcept: 65,
        behaviorNote: 'Core high-pressure spool cranked by starter during engine start.',
      },
    ],
    educationalDisclaimer:
      'Simplified educational 3-spool concept visualizer (N1/N2/N3) — NOT an approved AMM procedure.',
  },

  'pw1000g': {
    engineId: 'pw1000g',
    architectureTag: 'Geared Turbofan (GTF) with 3:1 Planetary Reduction',
    architectureDifferenceNote:
      'Unique fan-drive gearbox directly behind the fan hub decouples fan speed from the LPT: the LPT spins 3x faster and compactly while the massive fan turns slowly at ultra-high 12:1 bypass ratio.',
    flowDirection: 'front-to-rear',
    spoolTopologyLabel: 'Geared Twin-Spool (Fan @ 1/3 LPT Speed via 3:1 FDGS + Fast N2 Core)',
    assemblySteps: [
      {
        stepNumber: 1,
        componentId: 'pw-fan',
        sectionRole: 'Inlet / Fan',
        spoolLink: 'Slow-Turning Geared Fan (Output of FDGS)',
        fitmentInstruction: 'Mount the 18-blade ultra-high-bypass geared fan forward of the gear housing.',
        mechanicalRationale: 'Low tip speed yields 12:1 bypass thrust with minimal fan noise.',
        slotPositionLabel: 'Forward Fan Frame',
      },
      {
        stepNumber: 2,
        componentId: 'pw-gearbox',
        sectionRole: 'Geared Fan Reduction',
        spoolLink: '3:1 Star-Planetary Fan Drive Gear System (FDGS)',
        fitmentInstruction: 'Install the 3:1 Fan Drive Gear System right behind the fan hub.',
        mechanicalRationale: 'Allows high-speed LPT & LPC to spin efficiently while stepping down RPM to the fan.',
        slotPositionLabel: 'Behind Fan Hub',
      },
      {
        stepNumber: 3,
        componentId: 'pw-compressor',
        sectionRole: 'Compression',
        spoolLink: 'Fast-Spinning 3-LPC (coupled to LPT) + 8-HPC',
        fitmentInstruction: 'Install the compact high-speed 3-stage LPC and 8-stage HPC core.',
        mechanicalRationale: 'Fast rotational speed boosts per-stage pressure work with fewer stages.',
        slotPositionLabel: 'Core Compressor',
      },
      {
        stepNumber: 4,
        componentId: 'pw-combustor',
        sectionRole: 'Combustion',
        spoolLink: 'TALON X Rich-Quench-Lean Combustor',
        fitmentInstruction: 'Seat the TALON X low-emission RQL annular combustor.',
        mechanicalRationale: 'Rapid quench air minimizes peak NOx residence time.',
        slotPositionLabel: 'Mid-Engine Burner',
      },
      {
        stepNumber: 5,
        componentId: 'pw-turbine',
        sectionRole: 'Turbine Drive',
        spoolLink: '2-HPT (N2) + Compact 3-Stage High-Speed LPT (FDGS Input)',
        fitmentInstruction: 'Assemble the 2-stage HPT & compact 3-stage fast LPT driving the FDGS sun gear.',
        mechanicalRationale: 'Replaces 6 heavy LPT stages with 3 compact high-speed stages.',
        slotPositionLabel: 'Aft Turbine Section',
      },
    ],
    gaugesConcept: [
      {
        label: 'N1 Fan (Geared)',
        spoolName: 'Slow Fan Output (~1/3 LPT Speed)',
        idlePercentConcept: 21,
        behaviorNote: 'Steps down 3:1 across FDGS so large blades operate quietly and efficiently.',
      },
      {
        label: 'N2 Core Spool',
        spoolName: '8-HPC + 2-HPT',
        idlePercentConcept: 63,
        behaviorNote: 'High-speed core requires steady bowed-rotor cooling discipline before light-off.',
      },
      {
        label: 'FDGS Oil Flow',
        spoolName: 'Gearbox Thermal Protection Concept',
        idlePercentConcept: 74,
        behaviorNote: 'Dedicated lubrication cools star gears transmitting tens of thousands of horsepower.',
      },
    ],
    educationalDisclaimer:
      'Simplified educational Geared Turbofan (GTF) architectural demonstration — NOT an approved AMM procedure.',
  },

  pt6a: {
    engineId: 'pt6a',
    architectureTag: 'Reverse-Flow Free-Turbine Turboprop Architecture',
    architectureDifferenceNote:
      'Airflow travels BACK-TO-FRONT! Ambient air enters aft behind the firewall plenum, flows forward through rear compressor → reverse-flow combustor → forward turbines → and turns a front planetary reduction gearbox & propeller. There is NO mechanical shaft connecting gas-generator Ng to propeller Np.',
    flowDirection: 'reverse-flow-aft-to-front',
    spoolTopologyLabel: 'Split Free-Turbine: Gas Generator (Ng, Aft) & Free Power Turbine + Propeller (Np, Forward)',
    assemblySteps: [
      {
        stepNumber: 1,
        componentId: 'pt6-compressor',
        sectionRole: 'Compression',
        spoolLink: 'Aft Gas-Generator Shaft (Ng)',
        fitmentInstruction:
          'Install the 3-axial + 1-centrifugal compressor at the REAR gas-generator intake section.',
        mechanicalRationale:
          'On a PT6A reverse-flow engine, air enters aft near the firewall and compresses forward.',
        slotPositionLabel: 'Aft Gas Generator',
      },
      {
        stepNumber: 2,
        componentId: 'pt6-combustor',
        sectionRole: 'Combustion',
        spoolLink: 'Reverse-Flow 180° Folded Annular Plenum',
        fitmentInstruction:
          'Fit the folded annular combustor that reverses airflow 180° around the outer plenum into fuel nozzles.',
        mechanicalRationale:
          'Compact folded gas path shortens engine length and places power section forward near propeller.',
        slotPositionLabel: 'Mid-Engine Plenum',
      },
      {
        stepNumber: 3,
        componentId: 'pt6-turbine',
        sectionRole: 'Turbine Drive',
        spoolLink: 'Gas-Generator Turbine (Ng) + Mechanically Independent Free Power Turbine (Np)',
        fitmentInstruction:
          'Seat the compressor turbine and counter-rotating free power turbine forward of the combustor.',
        mechanicalRationale:
          'Hot gases expand forward across two mechanically uncoupled turbines (aero-coupled only).',
        slotPositionLabel: 'Forward Hot Section',
      },
      {
        stepNumber: 4,
        componentId: 'pt6-propeller',
        sectionRole: 'Propeller Reduction',
        spoolLink: '2-Stage Planetary Reduction Gearbox (~16:1) & Prop Hub',
        fitmentInstruction:
          'Complete assembly by bolting the forward 2-stage planetary reduction gearbox and propeller hub to the free power turbine.',
        mechanicalRationale:
          'Steps ~33,000 power turbine RPM down to usable ~1,700–2,000 propeller RPM.',
        slotPositionLabel: 'Forward Nose Section',
      },
    ],
    gaugesConcept: [
      {
        label: 'Ng Gas Generator',
        spoolName: 'Aft Compressor + Compressor Turbine (No Mech Link to Prop)',
        idlePercentConcept: 54,
        behaviorNote: 'Cranked by starter-generator first; drives compressor completely independently of propeller.',
      },
      {
        label: 'Np Propeller RPM',
        spoolName: 'Free Power Turbine via 2-Stage Reduction Gear',
        idlePercentConcept: 58,
        behaviorNote: 'Aero-driven by gas flow hitting free power turbine—even if held slow on start!',
      },
      {
        label: 'Propeller Torque',
        spoolName: 'Hydraulic Torquemeter Indication Concept',
        idlePercentConcept: 28,
        behaviorNote: 'Senses shaft twist thrust output delivered through nose reduction gearbox.',
      },
    ],
    educationalDisclaimer:
      'Simplified educational reverse-flow turboprop assembly — illustrates Ng vs free Np independence, NOT an approved AMM procedure.',
  },
};

export const BUILD_ENGINE_CHOICES: readonly {
  id: BuildEngineId;
  shortName: string;
  tag: string;
  model: EngineModelSpec;
}[] = (['cfm56-7b', 'pw1000g', 'trent-700', 'pt6a', 'ge90-115b'] as BuildEngineId[]).map(
  (id) => {
    const found = ENGINE_MODELS.find((m) => m.id === id);
    if (!found) {
      throw new Error(`Missing EngineModelSpec for Build the Engine profile "${id}"`);
    }
    return {
      id,
      shortName: found.name,
      tag: ENGINE_ASSEMBLY_PROFILES[id].architectureTag,
      model: found,
    };
  }
);

export function getEngineComponentForProfile(
  engineId: BuildEngineId,
  componentId: string
): EngineComponentSpec | undefined {
  const model = ENGINE_MODELS.find((m) => m.id === engineId);
  return model?.components.find((c) => c.id === componentId);
}

export type AssemblyValidationStatus =
  | 'Assembly Complete'
  | 'Assembly Needs Correction'
  | 'Missing Components';

export interface AssemblyValidationResult {
  status: AssemblyValidationStatus;
  score: number;
  passed: boolean;
  missingComponentIds: string[];
  outOfOrderComponentIds: string[];
  extraInvalidComponentIds: string[];
  architectureMatch: boolean;
  fitmentComplete: boolean;
  checklist: {
    label: string;
    ok: boolean;
    detail: string;
  }[];
  feedbackMessage: string;
}

/**
 * Validates student engine assembly against required architecture components & logical sequential order.
 */
export function validateEngineAssembly(
  engineId: BuildEngineId,
  placedComponentIds: string[]
): AssemblyValidationResult {
  const profile = ENGINE_ASSEMBLY_PROFILES[engineId];
  const expectedIds = profile.assemblySteps.map((s) => s.componentId);
  const expectedSet = new Set(expectedIds);
  const placedSet = new Set(placedComponentIds);

  const missingComponentIds = expectedIds.filter((id) => !placedSet.has(id));
  const extraInvalidComponentIds = placedComponentIds.filter((id) => !expectedSet.has(id));

  const outOfOrderComponentIds: string[] = [];
  expectedIds.forEach((expId, idx) => {
    const placedAtIdx = placedComponentIds[idx];
    if (placedAtIdx && placedAtIdx !== expId) {
      outOfOrderComponentIds.push(placedAtIdx);
    }
  });

  const allRequiredPresent = missingComponentIds.length === 0;
  const sequencePerfect =
    allRequiredPresent &&
    extraInvalidComponentIds.length === 0 &&
    placedComponentIds.length === expectedIds.length &&
    outOfOrderComponentIds.length === 0;

  let status: AssemblyValidationStatus;
  if (!allRequiredPresent) {
    status = 'Missing Components';
  } else if (!sequencePerfect) {
    status = 'Assembly Needs Correction';
  } else {
    status = 'Assembly Complete';
  }

  const matchedPositions = expectedIds.filter((id, idx) => placedComponentIds[idx] === id).length;
  const presenceRatio =
    expectedIds.length > 0
      ? (expectedIds.length - missingComponentIds.length) / expectedIds.length
      : 0;
  const orderRatio = expectedIds.length > 0 ? matchedPositions / expectedIds.length : 0;
  const penalty = extraInvalidComponentIds.length * 10;

  const score = Math.max(
    0,
    Math.min(100, Math.round(presenceRatio * 55 + orderRatio * 45 - penalty))
  );

  const feedbackMessage =
    status === 'Assembly Complete'
      ? `All ${expectedIds.length} ${ENGINE_MODELS.find((m) => m.id === engineId)?.name} sections fitted in verified ${
          profile.flowDirection === 'reverse-flow-aft-to-front'
            ? 'reverse-flow aft-to-forward'
            : 'front-to-rear gas path & accessory'
        } order. Post-assembly educational spin & airflow verification unlocked.`
      : status === 'Missing Components'
        ? `${missingComponentIds.length} required sub-assembl${missingComponentIds.length === 1 ? 'y is' : 'ies are'} still missing from the engine stand.`
        : `All parts are fitted, but ${outOfOrderComponentIds.length} section(s) are out of architectural sequence (review gas path / gearbox order).`;

  return {
    status,
    score,
    passed: status === 'Assembly Complete',
    missingComponentIds,
    outOfOrderComponentIds,
    extraInvalidComponentIds,
    architectureMatch: allRequiredPresent && extraInvalidComponentIds.length === 0,
    fitmentComplete: status === 'Assembly Complete',
    checklist: [
      {
        label: 'Required Sections Present',
        ok: allRequiredPresent,
        detail: allRequiredPresent
          ? `${expectedIds.length}/${expectedIds.length} verified modules installed`
          : `Missing ${missingComponentIds.length} required module(s)`,
      },
      {
        label: 'Architecture Gas-Path Order',
        ok: outOfOrderComponentIds.length === 0 && allRequiredPresent,
        detail:
          profile.flowDirection === 'reverse-flow-aft-to-front'
            ? 'Reverse-flow aft compressor → folded combustor → forward turbine → nose prop reduction'
            : 'Front intake/fan → compressor → combustor → turbine → exhaust → accessories',
      },
      {
        label: 'Spool & Gearbox Fitment',
        ok: status === 'Assembly Complete',
        detail: profile.spoolTopologyLabel,
      },
    ],
    feedbackMessage,
  };
}
