import { INSPECT_FAN_FOD_IMG, INSPECT_TURBINE_THERMAL_IMG, TURBOFAN_CUTAWAY_IMG } from './curriculum';
import { INDICATION_PATTERNS } from './phase4Games';
import { REPAIR_ENGINES } from '../lib/repairBayScene';

// ============================================================================
// LEVEL 07 — FAULT DETECTIVE (ATA 71 / 10 — ECM, FAULT DIAGNOSIS & STORAGE)
// ============================================================================

export const FAULT_DETECTIVE_DISCLAIMER =
  'Conceptual Educational Training Simulation Only — Not an OEM Operating Limit, Approved Maintenance Procedure, AMM, FIM or Preservation Schedule.';

export interface Phase5IncorrectReviewItem {
  id: string;
  section: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  topic: string;
}

// ----------------------------------------------------------------------------
// TAB 1: ENGINE CONDITION MONITORING (ECM) & TREND SIGNATURES
// ----------------------------------------------------------------------------

export type TrendSignatureId =
  | 'nominal-baseline'
  | 'compressor-fouling'
  | 'hot-section-deterioration'
  | 'fan-fod-imbalance'
  | 'sensor-indication-fault';

export type TrendPatternKind =
  | 'baseline'
  | 'gradual-drift'
  | 'step-change'
  | 'erratic-single-channel';

export interface TrendCyclePoint {
  cycle: string;
  /** Qualitative 0–100 educational index ONLY — NOT real OEM EGT, fuel flow, RPM, or IPS units */
  egtIndex: number;
  fuelFlowIndex: number;
  n2Index: number;
  vibrationIndex: number;
}

export interface TrendSignatureSpec {
  id: TrendSignatureId;
  title: string;
  patternKind: TrendPatternKind;
  patternBadgeLabel: string;
  egtMarginTrend: string;
  fuelFlowTrend: string;
  n2Trend: string;
  vibrationTrend: string;
  summary: string;
  physicalInterpretation: string;
  escalationGuidance: string;
  points: readonly TrendCyclePoint[];
}

export const TREND_SIGNATURES: readonly TrendSignatureSpec[] = [
  {
    id: 'nominal-baseline',
    title: 'Stabilized Nominal Baseline',
    patternKind: 'baseline',
    patternBadgeLabel: 'Baseline Reference',
    egtMarginTrend: 'Steady around baseline',
    fuelFlowTrend: 'Steady around baseline',
    n2Trend: 'Steady corrected core speed',
    vibrationTrend: 'Low & flat across cycles',
    summary:
      'Normalized cruise/takeoff snapshots stay closely clustered around the engine’s established healthy baseline across consecutive cycles.',
    physicalInterpretation:
      'Clean compressor airfoils, intact turbine tip clearances, balanced rotors, and reliable instrumentation yield repeatable performance.',
    escalationGuidance:
      'Continue routine ECM data logging; no unscheduled troubleshooting or maintenance escalation triggered.',
    points: [
      { cycle: 'C1', egtIndex: 42, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 15 },
      { cycle: 'C2', egtIndex: 43, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 16 },
      { cycle: 'C3', egtIndex: 42, fuelFlowIndex: 46, n2Index: 71, vibrationIndex: 15 },
      { cycle: 'C4', egtIndex: 43, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 16 },
      { cycle: 'C5', egtIndex: 42, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 15 },
      { cycle: 'C6', egtIndex: 43, fuelFlowIndex: 46, n2Index: 72, vibrationIndex: 16 },
    ],
  },
  {
    id: 'compressor-fouling',
    title: 'Gradual Compressor Fouling Drift',
    patternKind: 'gradual-drift',
    patternBadgeLabel: 'Gradual Drift',
    egtMarginTrend: 'Progressive upward creep (margin eroding)',
    fuelFlowTrend: 'Gradual upward creep',
    n2Trend: 'Slight gradual downward sag',
    vibrationTrend: 'Minimal / essentially flat',
    summary:
      'Over multiple flights, EGT and fuel flow drift steadily upward while corrected N2 sags slightly, yet vibration stays calm.',
    physicalInterpretation:
      'Atmospheric salt, oil mist, or dust coating compressor blades reduces pressure ratio and compressor efficiency, forcing fuel control to burn more fuel to hold thrust.',
    escalationGuidance:
      'Verify borescope/airfoil cleanliness and evaluate scheduled compressor water-wash recovery per approved AMM; avoid premature hot-section removal.',
    points: [
      { cycle: 'C1', egtIndex: 43, fuelFlowIndex: 46, n2Index: 72, vibrationIndex: 16 },
      { cycle: 'C2', egtIndex: 47, fuelFlowIndex: 49, n2Index: 71, vibrationIndex: 17 },
      { cycle: 'C3', egtIndex: 52, fuelFlowIndex: 53, n2Index: 69, vibrationIndex: 17 },
      { cycle: 'C4', egtIndex: 58, fuelFlowIndex: 58, n2Index: 67, vibrationIndex: 18 },
      { cycle: 'C5', egtIndex: 64, fuelFlowIndex: 63, n2Index: 65, vibrationIndex: 18 },
      { cycle: 'C6', egtIndex: 71, fuelFlowIndex: 68, n2Index: 63, vibrationIndex: 19 },
    ],
  },
  {
    id: 'hot-section-deterioration',
    title: 'Progressive / Stepped Hot-Section Distress',
    patternKind: 'gradual-drift',
    patternBadgeLabel: 'Thermal Escalation',
    egtMarginTrend: 'Pronounced EGT rise & lost margin',
    fuelFlowTrend: 'Elevated fuel demand',
    n2Trend: 'Noticeable core droop under load',
    vibrationTrend: 'Mild to moderate upward trend if tip/vane distortion occurs',
    summary:
      'EGT rises sharply relative to baseline alongside higher fuel burn and falling N2 margin; compressor water-wash alone fails to restore margin.',
    physicalInterpretation:
      'Turbine blade tip erosion, HPT nozzle guide vane burning, or seal clearance opening reduces turbine expansion efficiency.',
    escalationGuidance:
      'Escalate to borescope hot-section inspection and verify EGT margin disposition strictly per approved AMM/FIM.',
    points: [
      { cycle: 'C1', egtIndex: 44, fuelFlowIndex: 46, n2Index: 72, vibrationIndex: 17 },
      { cycle: 'C2', egtIndex: 49, fuelFlowIndex: 50, n2Index: 70, vibrationIndex: 19 },
      { cycle: 'C3', egtIndex: 56, fuelFlowIndex: 55, n2Index: 68, vibrationIndex: 23 },
      { cycle: 'C4', egtIndex: 68, fuelFlowIndex: 62, n2Index: 64, vibrationIndex: 28 },
      { cycle: 'C5', egtIndex: 77, fuelFlowIndex: 68, n2Index: 61, vibrationIndex: 33 },
      { cycle: 'C6', egtIndex: 85, fuelFlowIndex: 73, n2Index: 58, vibrationIndex: 38 },
    ],
  },
  {
    id: 'fan-fod-imbalance',
    title: 'Sudden Step-Change Vibration (FOD / Imbalance)',
    patternKind: 'step-change',
    patternBadgeLabel: 'Step Change',
    egtMarginTrend: 'Essentially unchanged from baseline',
    fuelFlowTrend: 'Essentially unchanged',
    n2Trend: 'Stable core RPM',
    vibrationTrend: 'Abrupt vertical step jump after specific flight/event',
    summary:
      'All thermodynamic parameters stay steady while rotor vibration jumps sharply from one flight cycle to the next.',
    physicalInterpretation:
      'An acute mechanical event—such as runway FOD impacting a fan leading edge, ice shedding, or a lost balance weight—creates sudden rotor mass asymmetry.',
    escalationGuidance:
      'Do not wait for multi-flight averaging: inspect fan/inlet path, evaluate blend/damage limits, and follow AMM vibration/FOD troubleshooting before dispatch.',
    points: [
      { cycle: 'C1', egtIndex: 42, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 15 },
      { cycle: 'C2', egtIndex: 43, fuelFlowIndex: 46, n2Index: 72, vibrationIndex: 16 },
      { cycle: 'C3', egtIndex: 42, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 15 },
      { cycle: 'C4', egtIndex: 44, fuelFlowIndex: 46, n2Index: 71, vibrationIndex: 74 },
      { cycle: 'C5', egtIndex: 44, fuelFlowIndex: 46, n2Index: 71, vibrationIndex: 76 },
      { cycle: 'C6', egtIndex: 45, fuelFlowIndex: 47, n2Index: 71, vibrationIndex: 75 },
    ],
  },
  {
    id: 'sensor-indication-fault',
    title: 'Single-Channel Sensor / Harness Anomaly',
    patternKind: 'erratic-single-channel',
    patternBadgeLabel: 'Isolated Channel Spike',
    egtMarginTrend: 'Erratic single-channel drop/spike',
    fuelFlowTrend: 'Completely steady at baseline',
    n2Trend: 'Completely steady at baseline',
    vibrationTrend: 'Completely flat / normal',
    summary:
      'One cockpit/ECM channel (such as EGT) jumps or drops wildly while fuel flow, N2, N1, and vibration show zero corroborating thermodynamic shift.',
    physicalInterpretation:
      'A genuine gas-path thermal event alters multiple thermodynamic and mechanical parameters together; an isolated erratic trace frequently points toward thermocouple harness chafing, moisture ingress, or transducer wiring faults.',
    escalationGuidance:
      'Cross-check independent indications and inspect sensor harness/connectors per the FIM before scheduling major hot-section teardowns.',
    points: [
      { cycle: 'C1', egtIndex: 43, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 16 },
      { cycle: 'C2', egtIndex: 42, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 15 },
      { cycle: 'C3', egtIndex: 19, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 16 },
      { cycle: 'C4', egtIndex: 78, fuelFlowIndex: 46, n2Index: 72, vibrationIndex: 15 },
      { cycle: 'C5', egtIndex: 24, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 16 },
      { cycle: 'C6', egtIndex: 43, fuelFlowIndex: 45, n2Index: 72, vibrationIndex: 16 },
    ],
  },
] as const;

export interface TrendQuestionSpec {
  id: string;
  prompt: string;
  options: readonly string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
}

export const TREND_BRIEFING_QUESTIONS: readonly TrendQuestionSpec[] = [
  {
    id: 'tr-q1',
    prompt:
      'Which ECM trend signature most strongly distinguishes recoverable compressor fouling from acute fan leading-edge FOD?',
    options: [
      'Gradual multi-cycle EGT and fuel-flow climb with calm vibration (fouling) vs. sudden step-change vibration with steady EGT (fan FOD)',
      'Compressor fouling causes instant zero oil pressure while FOD drops EGT to ambient',
      'Both always produce identical flat lines across every channel',
      'Fan FOD can only be detected after long-term engine preservation',
    ],
    correctAnswer:
      'Gradual multi-cycle EGT and fuel-flow climb with calm vibration (fouling) vs. sudden step-change vibration with steady EGT (fan FOD)',
    explanation:
      'Fouling erodes aerodynamic efficiency gradually across cycles; physical blade FOD alters rotor mass distribution abruptly at the instant of impact.',
    topic: 'Gradual Drift vs. Step Change',
  },
  {
    id: 'tr-q2',
    prompt:
      'When analyzing an ECM anomaly, why must engineers correlate multiple parameters together rather than reacting to one gauge alone?',
    options: [
      'To distinguish genuine thermodynamic/mechanical deterioration (which shifts multiple linked gauges) from an isolated sensor or wiring fault',
      'Because single gauges never fail on aircraft gas turbines',
      'So technicians can skip consulting the AMM/FIM entirely',
      'To convert jet engines from Brayton cycle to four-stroke Otto cycle',
    ],
    correctAnswer:
      'To distinguish genuine thermodynamic/mechanical deterioration (which shifts multiple linked gauges) from an isolated sensor or wiring fault',
    explanation:
      'True gas-path faults link EGT, fuel flow, and spool speed; when only one channel jumps while linked gauges stay rock steady, indication wiring must be verified.',
    topic: 'Multi-Parameter ECM Correlation',
  },
  {
    id: 'tr-q3',
    prompt:
      'What does a stabilized ECM baseline represent in Condition Monitoring?',
    options: [
      'An individual engine’s normalized reference snapshot collected at steady operating conditions to measure future parameter drift against',
      'A universal OEM redline copied identically across every aircraft fleet worldwide',
      'The static temperature of an engine sealed in long-term warehouse storage',
      'A replacement for mandatory borescope and chip-detector inspections',
    ],
    correctAnswer:
      'An individual engine’s normalized reference snapshot collected at steady operating conditions to measure future parameter drift against',
    explanation:
      'Every engine has slight build tolerances; ECM compares each engine against its own normalized healthy baseline to expose subtle early deterioration.',
    topic: 'Stabilized ECM Baseline',
  },
] as const;

// ----------------------------------------------------------------------------
// TAB 2: DIAGNOSTIC CASEBOOK (6 AUDITED FAULT DETECTIVE CASES)
// ----------------------------------------------------------------------------

export type FaultEvidenceType =
  | 'telemetry-log'
  | 'borescope-visual'
  | 'sensor-mcd-hardware';

export interface FaultEvidenceItem {
  id: string;
  type: FaultEvidenceType;
  label: string;
  sourceRef: string;
  summary: string;
  observation: string;
  visualImage?: string;
}

export interface FaultDetectiveCaseSpec {
  id: string;
  code: string;
  title: string;
  engineReference: string;
  aircraftContext: string;
  categoryLabel: string;
  reportedSymptom: string;
  observedIndications: readonly string[];
  possibleFaultCategories: readonly string[];
  evidenceItems: readonly FaultEvidenceItem[];
  hypothesisOptions: readonly string[];
  correctHypothesis: string;
  confirmedFindings: string;
  actionOptions: readonly string[];
  correctAction: string;
  ammFimVerification: string;
  singleSymptomPitfall: string;
  relatedLinks: {
    chapterId: string;
    inspectionScenarioId?: string;
    repairEngineId?: string;
  };
  topic: string;
}

const cfmEngine = REPAIR_ENGINES.find((e) => e.id === 'turbofan');
const tpEngine = REPAIR_ENGINES.find((e) => e.id === 'turboprop');
const hotStartPattern = INDICATION_PATTERNS.find((p) => p.id === 'hot-start');
const unstablePattern = INDICATION_PATTERNS.find((p) => p.id === 'unstable-failed');

export const FAULT_DETECTIVE_CASES: readonly FaultDetectiveCaseSpec[] = [
  {
    id: 'case-unsatisfactory-start',
    code: 'CASE 01',
    title: 'Unsatisfactory Start Follow-Up',
    engineReference: `${cfmEngine?.name ?? 'CFM56-7B'} High-Bypass Turbofan`,
    aircraftContext: 'Post-Aborted Ground Start Investigation',
    categoryLabel: 'Unsatisfactory Start & Hot-Section Trace',
    reportedSymptom:
      'Flight crew aborted Engine #2 start after reporting a rapid EGT spike shortly after fuel introduction (Hot-Start abort).',
    observedIndications: [
      `Start Log Pattern: ${hotStartPattern?.title ?? 'Hot-Start Concept'} — rapid upward EGT climb while N2 acceleration lagged behind combustion heat.`,
      'Fuel flow spiked above normal start schedule during light-off window.',
      'Oil pressure and fan N1 vibration showed no abnormal pre-abort mechanical spike.',
    ],
    possibleFaultCategories: [
      'Asymmetric / partially fouled fuel nozzle causing localized hot streak',
      'Hydro-Mechanical Unit (HMU) excess start fuel metering',
      'Weak pneumatic Air Turbine Starter airflow / tailwind into exhaust',
      'Downstream HPT blade / NGV thermal distress secondary to exceedance',
    ],
    evidenceItems: [
      {
        id: 'ev-c1-1',
        type: 'telemetry-log',
        label: 'Start Log & Phase 4 Trace',
        sourceRef: 'Level 04 Pattern: Hot-Start Concept',
        summary: 'Pneumatic start duct pressure verified normal prior to start switch engagement.',
        observation:
          'Normal duct pressure helps rule out weak external air supply; excess start fuel vs. core airflow occurred right after fuel lever RUN.',
      },
      {
        id: 'ev-c1-2',
        type: 'borescope-visual',
        label: 'Hot-Section Borescope Clue',
        sourceRef: 'Repair Bay tf-hpt-soot + Insp insp-turbine-e',
        summary: 'Borescope inspection through combustor/HPT ports reveals localized carbon streak on one fuel nozzle sector.',
        observation:
          'One nozzle sector shows heavy localized soot streaking and minor thermal discoloration on adjacent HPT vanes rather than uniform cold-section damage.',
        visualImage: INSPECT_TURBINE_THERMAL_IMG,
      },
      {
        id: 'ev-c1-3',
        type: 'sensor-mcd-hardware',
        label: 'Fuel Manifold & Igniter Check',
        sourceRef: 'ATA 73 Fuel Nozzle & Ignition Bench Check',
        summary: 'Dual igniters test serviceable; suspect fuel nozzle flow-test confirms skewed spray pattern.',
        observation:
          'Skewed nozzle atomization plus localized hot-streak soot confirms nozzle fouling alongside mandatory post-overtemp HPT inspection.',
      },
    ],
    hypothesisOptions: [
      'Localized fuel nozzle spray asymmetry causing a hot streak + required hot-section over-temperature borescope evaluation',
      'Broken N1 front fan spinner bolt causing pure cold-section imbalance',
      'Missing long-term warehouse intake blanking cover',
      'Single faulty cockpit EGT indicator lamp with completely clean combustion',
    ],
    correctHypothesis:
      'Localized fuel nozzle spray asymmetry causing a hot streak + required hot-section over-temperature borescope evaluation',
    confirmedFindings:
      'Corroborated evidence confirms localized nozzle spray distortion and hot-streak soot; pneumatic air cart supply was normal, and hot-section borescope disposition is required.',
    actionOptions: [
      'Follow AMM/FIM aborted-start & over-temp inspection tables, replace/flow-verify the suspect fuel nozzle, and complete HPT borescope disposition before release',
      'Immediately re-attempt three consecutive starts at higher throttle to burn off carbon',
      'Ignore the borescope carbon streak because N1 vibration stayed low',
      'Replace the Air Turbine Starter without inspecting fuel nozzles or turbine vanes',
    ],
    correctAction:
      'Follow AMM/FIM aborted-start & over-temp inspection tables, replace/flow-verify the suspect fuel nozzle, and complete HPT borescope disposition before release',
    ammFimVerification:
      'Verify exact EGT over-temperature exceedance bands, borescope blend/serviceability limits, and fuel nozzle leak/run-up checks in the approved AMM/FIM.',
    singleSymptomPitfall:
      'Reacting to "Hot Start" alone by swapping the Air Turbine Starter misses normal duct pressure evidence and leaves a fouled fuel nozzle + uninspected HPT vane area in service.',
    relatedLinks: {
      chapterId: 'ch-13',
      inspectionScenarioId: 'insp-turbine-e',
      repairEngineId: 'turbofan',
    },
    topic: 'Unsatisfactory Start Fault Isolation',
  },
  {
    id: 'case-gradual-egt-drift',
    code: 'CASE 02',
    title: 'Gradual Cruise EGT Margin Drift',
    engineReference: 'GE90-115B / PW1000G Fleet ECM Review',
    aircraftContext: 'Multi-Cycle Condition Monitoring Alert',
    categoryLabel: 'ECM Performance Trend Drift',
    reportedSymptom:
      'Line engineering ECM report flags steady EGT margin shrinkage on Engine #1 across the last six cruise cycles.',
    observedIndications: [
      'Normalized EGT drifted steadily upward over 6 consecutive cycles.',
      'Cruise fuel flow trended upward proportionally with EGT creep.',
      'Corrected N2 sagged mildly while N1/N2 vibration and oil pressure remained entirely normal.',
    ],
    possibleFaultCategories: [
      'Compressor blade contamination (salt/oil/dust fouling)',
      'HPT blade tip erosion or thermal barrier coating spallation',
      'High-pressure pneumatic bleed duct or seal leakage',
      'Global EGT thermocouple harness calibration shift',
    ],
    evidenceItems: [
      {
        id: 'ev-c2-1',
        type: 'telemetry-log',
        label: '6-Cycle ECM Curve',
        sourceRef: 'Trend Signature: Gradual Drift',
        summary: 'Slow progressive rise in both EGT and fuel flow with zero step jumps and flat low vibration.',
        observation:
          'Co-moving EGT + fuel flow + N2 droop rules out a single erratic sensor spike and points toward real aerodynamic/cycle efficiency loss.',
      },
      {
        id: 'ev-c2-2',
        type: 'borescope-visual',
        label: 'Compressor & Hot-Path Borescope',
        sourceRef: 'Inspection Scenario: insp-compressor-cd',
        summary: 'Compressor airfoils show oily salt-dust build-up; HPT leading edges and cooling holes remain clean and unburned.',
        observation:
          'Intact HPT metallurgy shifts primary suspicion away from turbine tip meltdown and confirms compressor airfoil fouling.',
        visualImage: TURBOFAN_CUTAWAY_IMG,
      },
      {
        id: 'ev-c2-3',
        type: 'sensor-mcd-hardware',
        label: 'External Bleed & Oil Drain Check',
        sourceRef: 'External Casing Walkaround (insp-visual-a)',
        summary: 'Bleed manifold couplings and cowl seams show zero hot-air scorching or pneumatic leak residue.',
        observation:
          'Dry bleed flanges eliminate major pneumatic leakage as the primary driver of lost margin.',
      },
    ],
    hypothesisOptions: [
      'Recoverable axial compressor airfoil fouling reducing compression efficiency and shrinking EGT margin',
      'Catastrophic HPT blade tip fracture requiring immediate wing change without washing',
      'Sudden fan blade birdstrike during the final landing rollout',
      'Disconnected cockpit oil temperature gauge',
    ],
    correctHypothesis:
      'Recoverable axial compressor airfoil fouling reducing compression efficiency and shrinking EGT margin',
    confirmedFindings:
      'Gradual EGT + fuel-flow drift paired with contaminated compressor blades, intact HPT airfoils, and dry bleed ducts confirms recoverable compressor fouling.',
    actionOptions: [
      'Perform approved AMM compressor water-wash procedure and verify EGT margin recovery on subsequent ECM baseline snapshots',
      'Replace the entire high-pressure turbine rotor disk immediately without water-wash verification',
      'Leave engine unwashed and tape over the EGT indicator bezel',
      'Perform long-term warehouse oil inhibition while still on active wing dispatch',
    ],
    correctAction:
      'Perform approved AMM compressor water-wash procedure and verify EGT margin recovery on subsequent ECM baseline snapshots',
    ammFimVerification:
      'Consult the approved AMM for compressor wash fluid, motoring intervals, dry-out run checks, and FIM margin-recovery confirmation criteria.',
    singleSymptomPitfall:
      'Seeing "lost EGT margin" and immediately pulling the hot section wastes massive maintenance downtime when borescope evidence shows clean HPT blades and dirty compressor stages.',
    relatedLinks: {
      chapterId: 'ch-13',
      inspectionScenarioId: 'insp-compressor-cd',
    },
    topic: 'ECM Trend Drift & Compressor Fouling',
  },
  {
    id: 'case-step-n1-vibration',
    code: 'CASE 03',
    title: 'Step-Change N1 Vibration',
    engineReference: `${cfmEngine?.name ?? 'CFM56-7B'} Forward Fan Section`,
    aircraftContext: 'Post-Departure Turnaround Vibration Flag',
    categoryLabel: 'Acute Step-Change Rotor Imbalance',
    reportedSymptom:
      'Crew reports sudden step jump in Engine #1 N1 vibration shortly after takeoff from a gravelly runway.',
    observedIndications: [
      'N1 fan vibration jumped abruptly from flat baseline to high alert in one flight cycle.',
      'N2 core vibration, EGT margin, fuel flow, and oil pressure remained steady.',
      'No gradual upward creep appeared in preceding flights.',
    ],
    possibleFaultCategories: [
      'Fan blade leading-edge FOD nick/dent or missing tip material causing rotor imbalance',
      'N1 low-pressure bearing distress or squeeze-film damper oil loss',
      'Acoustic liner delamination / fan spinner weight shift',
      'Purely a loose vibration pickup connector',
    ],
    evidenceItems: [
      {
        id: 'ev-c3-1',
        type: 'telemetry-log',
        label: 'Step-Change Trend Comparison',
        sourceRef: 'Trend Signature: Sudden Step-Change Vibration',
        summary: 'Vibration rose selectively on N1 track after one specific takeoff; oil temp, oil pressure, and EGT stayed steady.',
        observation:
          'Event-locked N1 step shift strongly correlates with intake/fan impact rather than slow core fouling.',
      },
      {
        id: 'ev-c3-2',
        type: 'borescope-visual',
        label: 'Fan Blade Visual Inspection',
        sourceRef: 'Repair Bay tf-fan-nick + Insp insp-fan-b',
        summary: 'Ramp inspection spots a sharp metallic FOD impact nick and chordwise abrasion on Blade #14 leading edge.',
        observation:
          'Physical blade damage explains N1 mass imbalance; adjacent core splitter/LPC stages must also be checked for secondary FOD.',
        visualImage: INSPECT_FAN_FOD_IMG,
      },
      {
        id: 'ev-c3-3',
        type: 'sensor-mcd-hardware',
        label: 'MCD & Oil Filter Verification',
        sourceRef: 'Oil System Check (Level 03)',
        summary: 'Oil pressure normal; forward sump Magnetic Chip Detector is completely clean of ferrous metal.',
        observation:
          'Clean MCD and normal oil pressure help rule out primary bearing failure as the root trigger.',
      },
    ],
    hypothesisOptions: [
      'Fan blade leading-edge FOD damage creating sudden N1 rotor imbalance',
      'Gradual salt build-up across all compressor stages over 200 cycles',
      'Faulty cockpit oil temperature sensor harness',
      'Low pneumatic ground cart air pressure',
    ],
    correctHypothesis:
      'Fan blade leading-edge FOD damage creating sudden N1 rotor imbalance',
    confirmedFindings:
      'Sudden N1 vibration step + physical leading-edge impact nick on Blade #14 + clean MCD confirms intake FOD imbalance rather than bearing wear or gradual fouling.',
    actionOptions: [
      'Measure damage dimensions against AMM blade blend limits, inspect downstream core/LPC for secondary FOD, blend/rebalance or replace blade per AMM before flight',
      'Apply compressor water-wash fluid alone and release aircraft for flight',
      'Reset the vibration monitor breaker without inspecting fan blades',
      'Lock out the thrust reverser indefinitely without repairing the nicked blade',
    ],
    correctAction:
      'Measure damage dimensions against AMM blade blend limits, inspect downstream core/LPC for secondary FOD, blend/rebalance or replace blade per AMM before flight',
    ammFimVerification:
      'Strict compliance with AMM fan blade FOD dimensional blend/moment-weight limits and secondary core borescope rules is mandatory.',
    singleSymptomPitfall:
      'Assuming high N1 vibration is just a faulty transducer—without looking into the intake—leaves a stress-riser nick on a high-energy titanium fan blade.',
    relatedLinks: {
      chapterId: 'ch-08',
      inspectionScenarioId: 'insp-fan-b',
      repairEngineId: 'turbofan',
    },
    topic: 'Step-Change Vibration & FOD Investigation',
  },
  {
    id: 'case-core-vib-oil-mcd',
    code: 'CASE 04',
    title: 'Elevated Core Vibration & Oil / MCD Warning',
    engineReference: `${cfmEngine?.name ?? 'CFM56-7B'} Sump & Bearing Module`,
    aircraftContext: 'Post-Flight Lubrication & Vibration Escalation',
    categoryLabel: 'Lubrication & Bearing Wear Fault',
    reportedSymptom:
      'Post-flight alert reports climbing N2 core vibration accompanied by an oil filter differential pressure (ΔP) advisory.',
    observedIndications: [
      'N2 core vibration trended upward sharply over the last two sectors.',
      'Oil filter ΔP caution illuminated; oil temperature climbed above typical cruise band.',
      'EGT and fuel flow remained near normal baseline.',
    ],
    possibleFaultCategories: [
      'Main shaft bearing race spallation or accessory gearbox tooth wear',
      'Oil filter clogging from non-metallic coking/seal debris only',
      'External fan blade leading-edge FOD nick',
      'Spurious cockpit vibration gauge wiring glitch',
    ],
    evidenceItems: [
      {
        id: 'ev-c4-1',
        type: 'telemetry-log',
        label: 'Co-Moving Vib + Oil ΔP Trend',
        sourceRef: 'Level 03 Oil Filter + N2 Vib Correlation',
        summary: 'N2 vibration and oil ΔP caution appeared together within the same operating window.',
        observation:
          'Independent lubrication and vibration channels triggering together strongly lowers the probability of a single wire fault.',
      },
      {
        id: 'ev-c4-2',
        type: 'sensor-mcd-hardware',
        label: 'Magnetic Chip Detector & Filter Inspection',
        sourceRef: 'Repair Bay tf-mcd-wire + Chapter 09 MCD',
        summary: 'Extracting the sump Magnetic Chip Detector recovers flat, shiny ferrous steel flakes; oil filter pleats show fine metallic paste.',
        observation:
          'Ferrous bearing/gear steel chips alongside ΔP filter load confirm active internal mechanical wear.',
      },
      {
        id: 'ev-c4-3',
        type: 'borescope-visual',
        label: 'External Fan & Case Check',
        sourceRef: 'External Visual Walkaround',
        summary: 'Fan blades and intake acoustic liner are smooth and free of FOD impact damage.',
        observation:
          'Clean fan assembly confirms the vibration source lies inside the core bearing/gearbox oil-wetted assembly.',
      },
    ],
    hypothesisOptions: [
      'Internal main-shaft bearing race or gearbox wear shedding ferrous debris into the scavenge oil system',
      'Harmless intake dust removable with cold water spray',
      'Loose external cowling latch causing vibration only on takeoff',
      'Intermittent EGT thermocouple probe failure',
    ],
    correctHypothesis:
      'Internal main-shaft bearing race or gearbox wear shedding ferrous debris into the scavenge oil system',
    confirmedFindings:
      'Corroborated N2 vibration, oil filter ΔP load, and flat ferrous flakes on the Magnetic Chip Detector confirm active bearing/gearbox distress.',
    actionOptions: [
      'Ground the engine from service and execute AMM/FIM chip-evaluation, sump isolation, and engine removal/teardown disposition',
      'Wipe off the chip detector, top up oil, and dispatch on extended overwater flight without AMM disposition',
      'Blend the external fan spinner cone',
      'Disconnect the oil filter ΔP warning switch',
    ],
    correctAction:
      'Ground the engine from service and execute AMM/FIM chip-evaluation, sump isolation, and engine removal/teardown disposition',
    ammFimVerification:
      'Refer strictly to AMM magnetic chip classification tables (fuzz vs. structural flakes), filter teardown rules, and mandatory removal thresholds.',
    singleSymptomPitfall:
      'Resetting an oil filter ΔP pop-out button or wiping an MCD plug without metallurgical/AMM chip disposition risks catastrophic in-flight bearing seizure.',
    relatedLinks: {
      chapterId: 'ch-09',
      inspectionScenarioId: 'insp-visual-a',
      repairEngineId: 'turbofan',
    },
    topic: 'MCD & Core Bearing Distress Escalation',
  },
  {
    id: 'case-egt-sensor-anomaly',
    code: 'CASE 05',
    title: 'Intermittent EGT Sensor Anomaly',
    engineReference: `${cfmEngine?.name ?? 'CFM56-7B'} EGT Indication Harness`,
    aircraftContext: 'In-Flight Erratic EGT Snag Investigation',
    categoryLabel: 'Instrumentation vs. True Core Fault',
    reportedSymptom:
      'Flight crew logs intermittent, erratic EGT drops and sudden upward recovery spikes during steady climb.',
    observedIndications: [
      'EGT trace drops and spikes erratically within seconds.',
      'N1, N2, Fuel Flow, Oil Pressure, Oil Temp, and Vibration remain rock steady.',
      'No audible compressor bang, airframe yaw, or thrust surge accompanied the trace.',
    ],
    possibleFaultCategories: [
      'Thermocouple harness chafing, moisture ingress, or loose connector pin',
      'Genuine intermittent combustion flameout or lean blowout',
      'Catastrophic HPT nozzle guide vane melting',
      'Stuck Variable Bleed Valve causing compressor surge',
    ],
    evidenceItems: [
      {
        id: 'ev-c5-1',
        type: 'telemetry-log',
        label: 'Multi-Parameter Cross-Check',
        sourceRef: 'Trend Signature: Single-Channel Sensor Anomaly',
        summary: 'Fuel flow, N1, N2, and vibration stayed completely flat across every EGT excursion.',
        observation:
          'Physical combustion loss or compressor surge cannot leave fuel flow, N2, and vibration completely undisturbed; an instrumentation fault is strongly indicated.',
      },
      {
        id: 'ev-c5-2',
        type: 'sensor-mcd-hardware',
        label: 'Harness Continuity & Visual Inspection',
        sourceRef: 'Repair Bay tf-egt-loom (Multimeter Check)',
        summary: 'Inspection along lower core cowl uncovers chafed EGT thermocouple harness shielding rubbing a clamp, giving erratic resistance swings when flexed.',
        observation:
          'Damaged thermocouple loop wiring physically explains intermittent open/short spikes on the cockpit EGT channel.',
      },
      {
        id: 'ev-c5-3',
        type: 'borescope-visual',
        label: 'Confirmatory Hot-Section Borescope',
        sourceRef: 'Borescope Verification',
        summary: 'HPT nozzle guide vanes and Stage 1 blades appear uniform with zero signs of over-temperature melting or carbon streaks.',
        observation:
          'Clean hot section confirms turbine hardware was not damaged.',
      },
    ],
    hypothesisOptions: [
      'EGT thermocouple harness chafing / intermittent sensor circuit fault rather than genuine combustion failure',
      'Severe high-pressure turbine meltdown requiring immediate engine replacement',
      'Runway gravel FOD on fan blade leading edge',
      'Failure to remove intake blanking cover prior to pushback',
    ],
    correctHypothesis:
      'EGT thermocouple harness chafing / intermittent sensor circuit fault rather than genuine combustion failure',
    confirmedFindings:
      'Steady linked core parameters + chafed thermocouple harness resistance fault + clean HPT borescope confirm an instrumentation circuit defect.',
    actionOptions: [
      'Repair/replace damaged EGT harness segment or probe, verify loop resistance/insulation per AMM/FIM, and perform operational indication check',
      'Remove and scrap the combustor and HPT module based solely on the erratic EGT trace',
      'Ignore the harness damage and disable the EGT display permanently',
      'Apply long-term storage inhibitor fluid to the fuel nozzles',
    ],
    correctAction:
      'Repair/replace damaged EGT harness segment or probe, verify loop resistance/insulation per AMM/FIM, and perform operational indication check',
    ammFimVerification:
      'Verify thermocouple loop ohmic tolerance, cannon-plug torque/lockwire, and EICAS/ECAM self-test clearance strictly via the approved AMM/FIM.',
    singleSymptomPitfall:
      'Condemning an entire hot section from one erratic gauge without checking fuel flow, N2 stability, and thermocouple harness continuity causes expensive, unnecessary engine removals.',
    relatedLinks: {
      chapterId: 'ch-13',
      repairEngineId: 'turbofan',
    },
    topic: 'Sensor vs. Gas-Path Fault Isolation',
  },
  {
    id: 'case-unstable-idle-bleed',
    code: 'CASE 06',
    title: 'Unstable Idle & Compressor Bleed Investigation',
    engineReference: `${tpEngine?.name ?? 'PT6A-67'} / Axial-Centrifugal Bleed Section`,
    aircraftContext: 'Post-Maintenance Ground Idle Run Snag',
    categoryLabel: 'Airflow Scheduling & Bleed Leakage',
    reportedSymptom:
      'During post-maintenance idle check, engine fails to settle cleanly: N2/Ng oscillates, EGT pulses warmly, and mild buffeting is felt.',
    observedIndications: [
      `Pattern matches ${unstablePattern?.title ?? 'Unstable or Failed Start'}: hunting core speed, erratic fuel flow compensation, and elevated EGT pulses.`,
      'Oil pressure stays adequate relative to fluctuating RPM; MCD is clean.',
      'Snag occurs only at low-power idle transition where bleed valves regulate stall margin.',
    ],
    possibleFaultCategories: [
      'Compressor bleed valve flange leakage or mis-rigged VSV/bleed actuator',
      'Fuel control / HMU metering oscillation or clogged fuel filter',
      'Faulty external EGT cockpit display alone',
      'Depreservation intake blank still partially blocking inlet',
    ],
    evidenceItems: [
      {
        id: 'ev-c6-1',
        type: 'telemetry-log',
        label: 'Idle Instability Pattern',
        sourceRef: 'Level 04 Pattern: Unstable / Failed Start',
        summary: 'Coordinated swings in core speed, fuel flow, and EGT occur in phase with bleed-transition RPM.',
        observation:
          'Multi-channel oscillation indicates real aerodynamic/fuel equilibrium disturbance rather than a dead display.',
      },
      {
        id: 'ev-c6-2',
        type: 'sensor-mcd-hardware',
        label: 'Bleed Flange & Actuator Inspection',
        sourceRef: 'Repair Bay tp-bleed-nut + Ch.02 VBV/VSV Control',
        summary: 'Inspection reveals backed-off compressor bleed valve flange fasteners with hot-gas soot tracing and sluggish bleed valve seating.',
        observation:
          'Leaking bleed valve flange upsets low-RPM compressor mass-flow balance, forcing fuel governor hunting.',
      },
      {
        id: 'ev-c6-3',
        type: 'borescope-visual',
        label: 'Inlet & Fuel Drain Check',
        sourceRef: 'Pre-Run FOD & Fuel Check',
        summary: 'Intake path is completely clear of covers/FOD; fuel filter ΔP is normal and sample is clean.',
        observation:
          'Clear inlet and clean fuel filter focus corrective action on the compressor bleed valve hardware and rigging.',
      },
    ],
    hypothesisOptions: [
      'Compressor bleed valve flange leak / low-RPM airflow scheduling fault upsetting idle equilibrium',
      'Purely a single cockpit EGT wire break with steady mechanical RPM',
      'Cracked propeller tip nick requiring only tip paint touch-up',
      'Excessive preservation desiccant inside the oil tank',
    ],
    correctHypothesis:
      'Compressor bleed valve flange leak / low-RPM airflow scheduling fault upsetting idle equilibrium',
    confirmedFindings:
      'In-phase RPM/EGT/fuel oscillation + soot trace on backed-off bleed valve mounting flange confirms pneumatic bleed scheduling instability.',
    actionOptions: [
      'Inspect bleed valve seal/actuator rigging, torque and safety fasteners to AMM spec, and verify smooth stabilized idle on approved ground run',
      'Leave the bleed flange leaking and manually advance power above idle to mask oscillation',
      'Replace the fan blades without touching the bleed valve',
      'Remove the fire detection loops',
    ],
    correctAction:
      'Inspect bleed valve seal/actuator rigging, torque and safety fasteners to AMM spec, and verify smooth stabilized idle on approved ground run',
    ammFimVerification:
      'Confirm bleed valve opening/closing schedule, gasket replacement, fastener torque values, and ground test run sign-off in the approved AMM/FIM.',
    singleSymptomPitfall:
      'Immediately swapping an expensive HMU/fuel control for hunting idle without checking bleed valve seating and flange leaks wastes major components and leaves the air leak unfixed.',
    relatedLinks: {
      chapterId: 'ch-02',
      repairEngineId: 'turboprop',
    },
    topic: 'Bleed Scheduling & Unstable Idle Isolation',
  },
] as const;

// ----------------------------------------------------------------------------
// TAB 3: ENGINE PRESERVATION, INHIBITION & DEPRESERVATION STORAGE
// ----------------------------------------------------------------------------

export interface PreservationTopicSpec {
  id: string;
  title: string;
  badge: string;
  summary: string;
  keyPractices: readonly string[];
  ammAuthorityNote: string;
}

export const PRESERVATION_TOPICS: readonly PreservationTopicSpec[] = [
  {
    id: 'pres-corrosion',
    title: 'Why Preservation Matters: Moisture & Corrosion Threat',
    badge: 'Atmospheric Protection',
    summary:
      'When an engine sits idle, ambient humidity, day-night condensation, salt-laden marine air, and acidic combustion residue accelerate pitting corrosion on shaft bearings, gear teeth, compressor disks, and fuel metering spools.',
    keyPractices: [
      'Static oil films drain off vertical bearing races over time, exposing bare steel to moisture.',
      'Sulfur/chloride deposits inside gas paths absorb water vapor and initiate intergranular corrosion.',
      'Dust, insects, birds, and windblown FOD threaten unprotected inlets, exhausts, and drain masts.',
    ],
    ammAuthorityNote:
      'Environmental severity (coastal/tropical vs. dry hangar) drives inspection cadence per the approved AMM.',
  },
  {
    id: 'pres-short-long',
    title: 'Short-Term Parking vs. Long-Term Storage Concepts',
    badge: 'Storage Classification',
    summary:
      'Preservation intensity scales with expected downtime: brief inactive parking uses external barrier protection and scheduled motoring/checks, whereas extended storage requires deep internal oil and fuel system inhibition.',
    keyPractices: [
      'Short-Term Storage: Intake/exhaust blanking covers, drain sealing, desiccant packs if specified, and periodic dry-crank or inspection checks per AMM.',
      'Long-Term Storage: Replaces or treats operational fuel/oil circuits with approved inhibiting fluids/oils, adds sealed vapor barriers, and tracks storage logs continuously.',
      'Exceeding short-term readiness windows requires upgrading preservation level per OEM instructions—never guessing.',
    ],
    ammAuthorityNote:
      'Exact day limits separating short-term from long-term preservation belong strictly to the engine AMM.',
  },
  {
    id: 'pres-openings-desiccant',
    title: 'Openings, Blanking Covers, Desiccants & Storage Monitoring',
    badge: 'Barrier & Humidity Control',
    summary:
      'Physical sealing prevents humid air exchange and pest entry, while desiccant packs absorb trapped internal moisture and humidity indicator cards provide visual verification during periodic storage checks.',
    keyPractices: [
      'Install high-visibility padded intake plugs, exhaust covers, breather caps, and warning streamers.',
      'Place specified desiccant bags inside sealed zones without obstructing hidden cavities undocumented in the log.',
      'Inspect humidity indicator cards and seal integrity on schedule; replace saturated desiccant per AMM.',
    ],
    ammAuthorityNote:
      'Exact relative-humidity color thresholds and desiccant weight charts are governed solely by the AMM.',
  },
  {
    id: 'pres-depreservation',
    title: 'Depreservation, Return-to-Service & Mandatory FOD Accountability',
    badge: 'Return-to-Service Safety',
    summary:
      'Returning a preserved engine to operational service demands methodical reversal of every protective step, complete removal of every blank and desiccant bag, fluid purging/servicing, and functional verification.',
    keyPractices: [
      'Strict FOD Count: Log and verify 100% removal of every intake cover, exhaust plug, tape, port cap, and desiccant pouch before motoring.',
      'Flush/purge preservation oil or fuel inhibitors and service approved operational fluids per AMM.',
      'Execute borescope/leak verification and controlled ground start/idle leak check prior to flight release.',
    ],
    ammAuthorityNote:
      'Never motor or light off an engine until depreservation sign-off confirms zero remaining storage blanks or plugs.',
  },
] as const;

export interface PreservationScenarioSpec {
  id: string;
  title: string;
  prompt: string;
  options: readonly string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
}

export const PRESERVATION_SCENARIOS: readonly PreservationScenarioSpec[] = [
  {
    id: 'ps-1',
    title: 'Scenario 1 · Tropical Ramp Extended Downtime',
    prompt:
      'An airframe parked in a humid coastal hangar faces an extended multi-month maintenance layup beyond short-term storage eligibility. What preservation concept applies?',
    options: [
      'Transition from basic short-term covers to full AMM long-term preservation (oil/fuel inhibition, sealed moisture barriers, desiccant packs, and humidity monitoring)',
      'Leave intake cowls open so humid sea air circulates freely across compressor blades',
      'Spray unapproved automotive grease onto HPT turbine blades',
      'Skip preservation altogether if oil tank sight glass reads full',
    ],
    correctAnswer:
      'Transition from basic short-term covers to full AMM long-term preservation (oil/fuel inhibition, sealed moisture barriers, desiccant packs, and humidity monitoring)',
    explanation:
      'Extended inactive periods in humid air demand internal oil/fuel inhibition and moisture barriers per the AMM to protect precision bearings and fuel internals.',
    topic: 'Short-Term vs. Long-Term Storage',
  },
  {
    id: 'ps-2',
    title: 'Scenario 2 · Periodic Storage Humidity Check',
    prompt:
      'During a scheduled storage inspection, the engine humidity indicator card shows elevated moisture saturation inside the sealed intake barrier. What is the correct conceptual action?',
    options: [
      'Inspect seal integrity for air leaks, replace saturated desiccant packs, re-seal openings, and log inspection findings per the AMM',
      'Ignore the humidity card because external intake covers are still strapped on',
      'Immediately start the engine at takeoff thrust without removing covers',
      'Paint over the indicator window so the color change is hidden',
    ],
    correctAnswer:
      'Inspect seal integrity for air leaks, replace saturated desiccant packs, re-seal openings, and log inspection findings per the AMM',
    explanation:
      'A moisture-indicated card signals compromised sealing or exhausted desiccant—requiring AMM-compliant re-drying, desiccant replacement, and seal repair.',
    topic: 'Storage Monitoring & Humidity Control',
  },
  {
    id: 'ps-3',
    title: 'Scenario 3 · Critical Depreservation Pre-Start Check',
    prompt:
      'During return-to-service depreservation on a stored turbofan, two technicians remove the external intake cover while one desiccant pack count from the preservation log remains unaccounted for. What must happen next?',
    options: [
      'HALT motoring and starting immediately — locate and physically account for every logged desiccant bag, plug, and cover before any rotation',
      'Crank the starter anyway to blow the missing pouch out the exhaust nozzle',
      'Sign off the logbook assuming the missing pack dissolved harmlessly',
      'Cover the intake again and dispatch the aircraft on a short ferry flight',
    ],
    correctAnswer:
      'HALT motoring and starting immediately — locate and physically account for every logged desiccant bag, plug, and cover before any rotation',
    explanation:
      'Unaccounted desiccant pouches, plugs, or blanking plates cause catastrophic FOD ingestion or airflow blockage during initial rotation.',
    topic: 'Depreservation FOD Prevention',
  },
  {
    id: 'ps-4',
    title: 'Scenario 4 · Preservation Documentation Discipline',
    prompt:
      'Where do technicians confirm exact storage-period durations, inhibiting oil/fuel fluids, and dry-crank cycles for an aircraft engine?',
    options: [
      'Strictly from the applicable aircraft/engine Aircraft Maintenance Manual (AMM) and OEM preservation schedule',
      'By applying memorized generic rules identically across piston, turboprop, and high-bypass turbofan models',
      'From cabin emergency briefing cards',
      'By estimating based on ambient cloud cover',
    ],
    correctAnswer:
      'Strictly from the applicable aircraft/engine Aircraft Maintenance Manual (AMM) and OEM preservation schedule',
    explanation:
      'Approved AMM preservation chapters define exact timelines, approved fluids, and return-to-service functional tests for each engine type.',
    topic: 'Approved Preservation Documentation',
  },
] as const;

export type DepreservationStepId =
  | 'review-preservation-logs'
  | 'remove-covers-desiccant-fod'
  | 'purge-inhibitors-service-fluids'
  | 'inspect-hardware-borescope'
  | 'dry-motor-and-ground-run'
  | 'final-leak-and-release';

export const EXPECTED_DEPRESERVATION_ORDER: readonly DepreservationStepId[] = [
  'review-preservation-logs',
  'remove-covers-desiccant-fod',
  'purge-inhibitors-service-fluids',
  'inspect-hardware-borescope',
  'dry-motor-and-ground-run',
  'final-leak-and-release',
] as const;

export interface DepreservationStepSpec {
  id: DepreservationStepId;
  title: string;
  hint: string;
}

export const DEPRESERVATION_SEQUENCE_STEPS: readonly DepreservationStepSpec[] = [
  {
    id: 'review-preservation-logs',
    title: '1. Review Preservation Tag, Inventory & Storage Log',
    hint: 'Identify exact storage level, installed blanks, desiccant quantity, and inhibited systems before touching hardware.',
  },
  {
    id: 'remove-covers-desiccant-fod',
    title: '2. Remove All Covers, Plugs & Desiccants (100% FOD Count)',
    hint: 'Account physically for every blanking plate, breather plug, streamer, and desiccant bag logged during storage.',
  },
  {
    id: 'purge-inhibitors-service-fluids',
    title: '3. Drain/Purge Inhibition Fluids & Service Approved Oil/Fuel',
    hint: 'Flush protective storage fluids and replenish serviceable engine oil and clean fuel per AMM.',
  },
  {
    id: 'inspect-hardware-borescope',
    title: '4. Inspect Intake, Core, Filters & External Connections',
    hint: 'Verify clear gas path, filter security, torque seals, and dry couplings before rotation.',
  },
  {
    id: 'dry-motor-and-ground-run',
    title: '5. Execute Motoring / Depreservation Ground Test Run per AMM',
    hint: 'Observe positive oil pressure, normal N1/N2/EGT progression, and smooth idle stabilization.',
  },
  {
    id: 'final-leak-and-release',
    title: '6. Post-Run Leak Check, Cowl Closure & Airworthiness Sign-Off',
    hint: 'Confirm zero oil/fuel weeps, verify MCD/latches, and record return-to-service log entry.',
  },
] as const;

export function evaluateDepreservationSequence(
  order: readonly DepreservationStepId[]
) {
  const perPositionCorrect = EXPECTED_DEPRESERVATION_ORDER.map(
    (expected, idx) => order[idx] === expected
  );
  const correctPositions = perPositionCorrect.filter(Boolean).length;
  const totalPositions = EXPECTED_DEPRESERVATION_ORDER.length;
  const accuracyPercent = Math.round((correctPositions / totalPositions) * 100);
  return {
    correctPositions,
    totalPositions,
    accuracyPercent,
    isAllCorrect: correctPositions === totalPositions,
    perPositionCorrect,
  };
}

// ----------------------------------------------------------------------------
// TAB 5: FINAL ASSESSMENT & SUMMARY SCORING
// ----------------------------------------------------------------------------

export interface FaultDetectiveAssessmentQuestion {
  id: string;
  prompt: string;
  options: readonly string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
}

export const FAULT_DETECTIVE_ASSESSMENT_QUESTIONS: readonly FaultDetectiveAssessmentQuestion[] = [
  {
    id: 'fd-ex-1',
    prompt:
      'In Condition Monitoring, why is jumping directly to a major hot-section replacement from a single high or erratic EGT report considered poor troubleshooting discipline?',
    options: [
      'Because the symptom could stem from recoverable compressor fouling, a single fouled nozzle, or an EGT thermocouple harness fault—corroborating evidence and FIM verification are required first',
      'Because EGT gauges never correlate with compressor or combustion health',
      'Because FAA/CAAM regulations prohibit inspecting turbine blades with borescopes',
      'Because replacing hot sections is automatically cured by adding desiccant packs',
    ],
    correctAnswer:
      'Because the symptom could stem from recoverable compressor fouling, a single fouled nozzle, or an EGT thermocouple harness fault—corroborating evidence and FIM verification are required first',
    explanation:
      'Fault Detective discipline separates reported symptoms from candidate categories, gathers physical/ECM evidence, and verifies root cause in the AMM/FIM.',
    topic: 'Hypothesis vs. Confirmed Defect Discipline',
  },
  {
    id: 'fd-ex-2',
    prompt:
      'Which combination of evidence confirms internal bearing/gearbox wear rather than external intake fan FOD?',
    options: [
      'Elevated N2 core vibration + oil filter ΔP caution + flat ferrous steel flakes on a Magnetic Chip Detector with intact fan blades',
      'A jagged leading-edge impact nick on Fan Blade #14 with clean MCD and steady oil pressure',
      'Erratic EGT jumps alone while N1, N2, fuel flow, oil pressure, and vibration stay steady',
      'Steady baseline parameters across 6 cycles',
    ],
    correctAnswer:
      'Elevated N2 core vibration + oil filter ΔP caution + flat ferrous steel flakes on a Magnetic Chip Detector with intact fan blades',
    explanation:
      'Corroborated core vibration, oil filter ΔP load, and ferrous MCD debris confirm oil-wetted bearing/gearbox distress.',
    topic: 'MCD & Vibration Fault Correlation',
  },
  {
    id: 'fd-ex-3',
    prompt:
      'After an aborted Hot Start with normal pneumatic air-cart pressure, a borescope reveals localized heavy carbon streaking downstream of one fuel nozzle sector. What does this signify?',
    options: [
      'Likely asymmetric fuel nozzle atomization/fouling requiring nozzle verification and AMM over-temperature hot-section disposition',
      'The engine was properly preserved for long-term storage',
      'Only the cockpit starter switch lightbulb burned out',
      'Normal cruise EGT margin improvement',
    ],
    correctAnswer:
      'Likely asymmetric fuel nozzle atomization/fouling requiring nozzle verification and AMM over-temperature hot-section disposition',
    explanation:
      'Normal air supply rules out weak motoring airflow while localized soot streaking points to asymmetric nozzle spray plus required HPT over-temp inspection.',
    topic: 'Unsatisfactory Start Evidence Synthesis',
  },
  {
    id: 'fd-ex-4',
    prompt:
      'What is the critical difference between short-term engine parking preservation and extended long-term storage?',
    options: [
      'Long-term storage expands beyond covers/desiccants to internal oil and fuel system inhibition plus sealed moisture barrier monitoring per the AMM',
      'Short-term storage requires removing the entire engine fan and HPT rotor',
      'Long-term storage eliminates all covers so ambient moisture evaporates naturally',
      'Neither mode ever requires logbook tags or depreservation checks',
    ],
    correctAnswer:
      'Long-term storage expands beyond covers/desiccants to internal oil and fuel system inhibition plus sealed moisture barrier monitoring per the AMM',
    explanation:
      'Long-term downtime exposes static bearing and fuel internals to prolonged condensation and corrosion, demanding internal fluid inhibition per AMM.',
    topic: 'Short-Term vs. Long-Term Preservation',
  },
  {
    id: 'fd-ex-5',
    prompt:
      'During return-to-service depreservation, what safety rule governs intake/exhaust blanking covers, plugs, and desiccant pouches?',
    options: [
      'Every logged protective cover, plug, and desiccant pack must be physically removed and 100% accounted for before any motoring or engine start',
      'Desiccant bags are designed to disintegrate harmlessly through the compressor during first start',
      'Only intake covers need removal; exhaust plugs blow clear automatically',
      'Covers stay installed until takeoff rotation speed',
    ],
    correctAnswer:
      'Every logged protective cover, plug, and desiccant pack must be physically removed and 100% accounted for before any motoring or engine start',
    explanation:
      'Missing blanks or desiccant bags cause catastrophic FOD ingestion or airflow blockage—100% FOD count accountability is mandatory.',
    topic: 'Depreservation FOD Accountability',
  },
] as const;

export interface FaultDetectiveSummaryReport {
  overallScore: number;
  passed: boolean;
  trendAccuracy: number;
  casebookAccuracy: number;
  preservationAccuracy: number;
  depreservationSeqAccuracy: number;
  assessmentAccuracy: number;
  incorrectItems: Phase5IncorrectReviewItem[];
  recommendedTopics: string[];
}

export function computeFaultDetectiveSummary(params: {
  trendAnswers: Record<string, string>;
  caseHypothesisAnswers: Record<string, string>;
  caseActionAnswers: Record<string, string>;
  preservationAnswers: Record<string, string>;
  depreservationOrder: readonly DepreservationStepId[];
  assessmentAnswers: Record<string, string>;
}): FaultDetectiveSummaryReport {
  const incorrectItems: Phase5IncorrectReviewItem[] = [];
  const topicSet = new Set<string>();

  // 1. ECM Trend Briefing literacy (15%)
  let trendCorrect = 0;
  for (const q of TREND_BRIEFING_QUESTIONS) {
    const ans = params.trendAnswers[q.id] ?? 'Not Answered';
    if (ans === q.correctAnswer) {
      trendCorrect++;
    } else {
      topicSet.add(q.topic);
      incorrectItems.push({
        id: q.id,
        section: 'ECM & Trend Briefing',
        prompt: q.prompt,
        userAnswer: ans,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        topic: q.topic,
      });
    }
  }
  const trendAccuracy = Math.round((trendCorrect / TREND_BRIEFING_QUESTIONS.length) * 100);

  // 2. Diagnostic Casebook — 6 cases × 2 checkpoints (hypothesis + action) (40%)
  let caseChecksPassed = 0;
  const totalCaseChecks = FAULT_DETECTIVE_CASES.length * 2;
  for (const c of FAULT_DETECTIVE_CASES) {
    const hypAns = params.caseHypothesisAnswers[c.id] ?? 'Not Answered';
    if (hypAns === c.correctHypothesis) {
      caseChecksPassed++;
    } else {
      topicSet.add(c.topic);
      incorrectItems.push({
        id: `${c.id}-hyp`,
        section: `Diagnostic Casebook (${c.code}) · Root Cause Hypothesis`,
        prompt: `${c.title}: ${c.reportedSymptom}`,
        userAnswer: hypAns,
        correctAnswer: c.correctHypothesis,
        explanation: `${c.confirmedFindings} (${c.singleSymptomPitfall})`,
        topic: c.topic,
      });
    }

    const actAns = params.caseActionAnswers[c.id] ?? 'Not Answered';
    if (actAns === c.correctAction) {
      caseChecksPassed++;
    } else {
      topicSet.add(c.topic);
      incorrectItems.push({
        id: `${c.id}-act`,
        section: `Diagnostic Casebook (${c.code}) · Corrective Action`,
        prompt: `${c.title}: Select appropriate next action & AMM/FIM verification.`,
        userAnswer: actAns,
        correctAnswer: c.correctAction,
        explanation: c.ammFimVerification,
        topic: c.topic,
      });
    }
  }
  const casebookAccuracy = Math.round((caseChecksPassed / totalCaseChecks) * 100);

  // 3. Preservation Scenarios + Depreservation Sequence (25%)
  let presScenCorrect = 0;
  for (const sc of PRESERVATION_SCENARIOS) {
    const ans = params.preservationAnswers[sc.id] ?? 'Not Answered';
    if (ans === sc.correctAnswer) {
      presScenCorrect++;
    } else {
      topicSet.add(sc.topic);
      incorrectItems.push({
        id: sc.id,
        section: 'Preservation & Storage Scenarios',
        prompt: `${sc.title}: ${sc.prompt}`,
        userAnswer: ans,
        correctAnswer: sc.correctAnswer,
        explanation: sc.explanation,
        topic: sc.topic,
      });
    }
  }
  const presScenarioAccuracy = Math.round((presScenCorrect / PRESERVATION_SCENARIOS.length) * 100);

  const seqEval = evaluateDepreservationSequence(params.depreservationOrder);
  if (!seqEval.isAllCorrect) {
    topicSet.add('Depreservation Sequence & FOD Accountability');
    const userLabel = params.depreservationOrder
      .map((id) => DEPRESERVATION_SEQUENCE_STEPS.find((s) => s.id === id)?.title ?? id)
      .join(' → ');
    const correctLabel = EXPECTED_DEPRESERVATION_ORDER.map(
      (id) => DEPRESERVATION_SEQUENCE_STEPS.find((s) => s.id === id)?.title ?? id
    ).join(' → ');
    incorrectItems.push({
      id: 'fd-depres-seq',
      section: 'Depreservation Return-to-Service Sequence',
      prompt: 'Order the 6 conceptual stages of engine depreservation and return to service.',
      userAnswer: userLabel,
      correctAnswer: correctLabel,
      explanation:
        'Review logs → Remove 100% of covers/plugs/desiccants (FOD count) → Purge inhibitors & service fluids → Inspect hardware → Dry motor & ground test run → Final leak check & release.',
      topic: 'Depreservation Sequence & FOD Accountability',
    });
  }
  const preservationAccuracy = Math.round(
    presScenarioAccuracy * 0.6 + seqEval.accuracyPercent * 0.4
  );

  // 4. Final Assessment (20%)
  let examCorrect = 0;
  for (const q of FAULT_DETECTIVE_ASSESSMENT_QUESTIONS) {
    const ans = params.assessmentAnswers[q.id] ?? 'Not Answered';
    if (ans === q.correctAnswer) {
      examCorrect++;
    } else {
      topicSet.add(q.topic);
      incorrectItems.push({
        id: q.id,
        section: 'Level 07 Final Assessment',
        prompt: q.prompt,
        userAnswer: ans,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        topic: q.topic,
      });
    }
  }
  const assessmentAccuracy = Math.round(
    (examCorrect / FAULT_DETECTIVE_ASSESSMENT_QUESTIONS.length) * 100
  );

  const overallScore = Math.round(
    trendAccuracy * 0.15 +
      casebookAccuracy * 0.4 +
      preservationAccuracy * 0.25 +
      assessmentAccuracy * 0.2
  );

  return {
    overallScore,
    passed: overallScore >= 70,
    trendAccuracy,
    casebookAccuracy,
    preservationAccuracy,
    depreservationSeqAccuracy: seqEval.accuracyPercent,
    assessmentAccuracy,
    incorrectItems,
    recommendedTopics: Array.from(topicSet),
  };
}
