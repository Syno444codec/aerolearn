import { APU_SPECIFICATIONS, ENGINE_MODELS } from './curriculum';

// ============================================================================
// SHARED PHASE 4 REVIEW INTERFACE
// ============================================================================

export interface Phase4IncorrectReviewItem {
  id: string;
  section: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanation: string;
  topic: string;
}

// ============================================================================
// LEVEL 04 — START-UP SIMULATOR (ATA 75 / 77 / 80)
// ============================================================================

export const STARTUP_EDUCATIONAL_DISCLAIMER =
  'Generic conceptual turbine-starting simulation for educational learning ONLY. Displayed gauge levels are qualitative illustrative trends — NOT real aircraft operating limits, starter cut-out percentages, or fuel scheduling laws. Real engine starts and abnormal recoveries must strictly follow approved Aircraft Maintenance Manual (AMM) or Flight Crew Operating Manual (FCOM) procedures.';

export type StartComponentId =
  | 'air-source'
  | 'pneumatic-manifold'
  | 'start-valve'
  | 'air-turbine-starter'
  | 'accessory-gearbox'
  | 'core-rotation'
  | 'starter-cutout';

export interface StartComponentSpec {
  id: StartComponentId;
  order: number;
  name: string;
  shortName: string;
  energyForm: string;
  functionSummary: string;
  detailedPrinciple: string;
  safetyNote: string;
}

export const STARTUP_SYSTEM_COMPONENTS: readonly StartComponentSpec[] = [
  {
    id: 'air-source',
    order: 1,
    name: 'Pneumatic Air Source (APU / Ground Cart / Cross-Bleed)',
    shortName: 'Air Source',
    energyForm: 'Compressed Pneumatic Air Supply',
    functionSummary:
      'Supplies high-mass, regulated compressed bleed air so the starter can motor the engine core without an external electric high-torque motor.',
    detailedPrinciple:
      'Common pneumatic sources include the onboard Auxiliary Power Unit (APU load compressor), an external ramp air-start unit (ASU), or bleed air cross-fed from an already running opposite engine. Exact supply pressure requirements depend on the aircraft and engine model.',
    safetyNote:
      'Confirm ground personnel clearance and intake/exhaust safety zones before pressurizing pneumatic start manifolds.',
  },
  {
    id: 'pneumatic-manifold',
    order: 2,
    name: 'Pneumatic Start Manifold & Ducting',
    shortName: 'Manifold',
    energyForm: 'Ducted Compressed Airflow',
    functionSummary:
      'Routes pressurized air from the aircraft pneumatic distribution bus into the engine pylon toward the starter shutoff valve.',
    detailedPrinciple:
      'Check valves and pressure-regulating shutoff valves keep bleed air flowing cleanly in one direction while protecting upstream airframe ducts from excessive pressure or thermal leaks.',
    safetyNote:
      'Inspect duct couplings, thermal blankets, and overheat detection loops for leaks per approved AMM tasks.',
  },
  {
    id: 'start-valve',
    order: 3,
    name: 'Pneumatic Engine Start Valve',
    shortName: 'Start Valve',
    energyForm: 'Controlled Pneumatic Flow Gate',
    functionSummary:
      'Electrically commanded butterfly or poppet valve that opens to admit compressed air into the Air Turbine Starter and closes automatically at cut-out.',
    detailedPrinciple:
      'When the cockpit start switch is placed in the start position, an electrical solenoid signals the start valve open (usually pneumatically assisted). Most aircraft valves also include a manual override access for approved maintenance dispatch when electrical actuation fails.',
    safetyNote:
      'Verify valve position indication closes cleanly after starter disengagement; a valve stuck open risks starter overspeed.',
  },
  {
    id: 'air-turbine-starter',
    order: 4,
    name: 'Air Turbine Starter (ATS)',
    shortName: 'Air Starter',
    energyForm: 'Pneumatic Energy → Mechanical Shaft Torque',
    functionSummary:
      'Converts expanding compressed air across a high-speed turbine rotor and internal planetary reduction gears into high-torque shaft rotation.',
    detailedPrinciple:
      'High-pressure air accelerates through nozzles onto a compact impulse/reaction starter turbine wheel. Internal reduction gearing steps that extreme turbine RPM down into useful starting torque delivered to the starter output shaft.',
    safetyNote:
      'Starters are duty-cycle limited to prevent heat soak and lubrication breakdown; observe cooling intervals listed in aircraft documentation.',
  },
  {
    id: 'accessory-gearbox',
    order: 5,
    name: 'Accessory Gearbox & Radial Drive Shaft',
    shortName: 'Gearbox Drive',
    energyForm: 'Mechanical Gear Train Coupling',
    functionSummary:
      'Transmits starter torque from the external accessory mount through bevel gears and a radial tower shaft to spin the high-pressure compressor spool.',
    detailedPrinciple:
      'On twin-spool engines (e.g., CFM56-7B), the accessory gearbox couples directly to the N2 high-pressure core; on three-spool engines (e.g., Trent 700), it couples to the N3 core. Turning the core also drives attached fuel and oil pumps.',
    safetyNote:
      'Never inspect or touch starter drive pads until rotor motion has completely stopped and start isolation switches are safe.',
  },
  {
    id: 'core-rotation',
    order: 6,
    name: 'Engine Core Rotation & Airflow Development',
    shortName: 'Core Airflow',
    energyForm: 'Compressor Mass Flow & Pressure Ratio',
    functionSummary:
      'Builds sufficient cool compressed airflow through the combustor and turbine BEFORE fuel and spark are introduced.',
    detailedPrinciple:
      'A gas turbine cannot self-sustain at rest: introducing fuel without adequate compressor airflow causes immediate extreme turbine overtemperature (Hot Start). Motoring clears residual fuel vapors and establishes cooling air mass flow.',
    safetyNote:
      'Verify positive core rotation indication (N2 / N3) and developing oil pressure before fuel introduction.',
  },
  {
    id: 'starter-cutout',
    order: 7,
    name: 'Starter Cut-Out & Overrunning Clutch Disengagement',
    shortName: 'Cut-Out',
    energyForm: 'Self-Sustaining Transition & Mechanical Decoupling',
    functionSummary:
      'Closes the start valve and mechanically uncouples the starter via a pawl/sprag overrunning clutch once turbine combustion assists acceleration.',
    detailedPrinciple:
      'After light-off, expanding combustion gas accelerates the turbine faster than the starter drive. An overrunning clutch prevents the engine from overspeeding the starter turbine, while the start system commands valve closure once self-sustaining acceleration is achieved.',
    safetyNote:
      'Monitor start valve indication after cut-out; exact cut-out speed thresholds belong strictly to aircraft-specific documentation.',
  },
] as const;

export interface StarterArchitectureComparison {
  id: string;
  name: string;
  typicalUsage: string;
  workingPrinciple: string;
  keyConsideration: string;
}

export const STARTER_ARCHITECTURE_NOTES: readonly StarterArchitectureComparison[] = [
  {
    id: 'arch-pneumatic',
    name: 'Pneumatic Air Turbine Starter (ATS)',
    typicalUsage: 'Many commercial twin/widebody turbofans (e.g., CFM56-7B, Trent 700)',
    workingPrinciple:
      'Uses compressed bleed air from an APU, ground air cart, or cross-bleed engine to spin an impulse turbine and gearbox pad.',
    keyConsideration:
      'High power-to-weight ratio for massive turbofan cores; requires pneumatic ducting and start valve integrity.',
  },
  {
    id: 'arch-electric',
    name: 'Electric Starter-Generator / Bleedless Electric Start',
    typicalUsage: 'Turboprops (e.g., PT6A), APUs, helicopters, and modern electric-start airliners (e.g., 787)',
    workingPrinciple:
      'Battery, GPU, or APU electrical power drives a DC or variable-frequency starter-generator coupled to the core gearbox, then transitions into an electrical generator after start.',
    keyConsideration:
      'Eliminates heavy pneumatic start ducts, though battery/GPU amperage limits and electrical cooling still require strict monitoring.',
  },
  {
    id: 'arch-hydraulic-other',
    name: 'Hydraulic & Specialized Starters',
    typicalUsage: 'Selected military, rotorcraft, or auxiliary installations',
    workingPrinciple:
      'Pressurized hydraulic accumulator fluid or dedicated self-contained energy drives a motor geared to the core shaft when pneumatic/electric ground support is unavailable.',
    keyConsideration:
      'Not every aircraft uses identical start hardware — always check the specific type design and AMM.',
  },
] as const;

export interface StartLearningStageSpec {
  step: number;
  id: string;
  title: string;
  phaseFocus: string;
  whatHappensConceptually: string;
  indicationCue: string;
  whyItMatters: string;
}

export const STARTUP_SEQUENCE_STAGES: readonly StartLearningStageSpec[] = [
  {
    step: 1,
    id: 'pre-start-safety',
    title: '1. Pre-Start Readiness & Safety Concept',
    phaseFocus: 'Area Clear · Brakes/Chocks · Fire Protection Verified',
    whatHappensConceptually:
      'Confirm intake/exhaust danger zones are clear, cowlings latched, oil quantity verified, and fire protection/intercom active before energizing systems.',
    indicationCue: 'Zero engine warning lights; core static (zero uncommanded windmilling concern).',
    whyItMatters:
      'Starting a turbine creates intense intake suction and high-temperature exhaust blast; external safety checks cannot be skipped.',
  },
  {
    step: 2,
    id: 'energy-source',
    title: '2. Availability of Starting Energy Source',
    phaseFocus: 'APU / External Air Cart / Cross-Bleed Online',
    whatHappensConceptually:
      'Verify sufficient pneumatic duct pressure (or adequate electrical supply on electric-start architectures) is stable before opening the start valve.',
    indicationCue: 'Pneumatic duct source indicates healthy, steady availability.',
    whyItMatters:
      'Insufficient starting energy causes sluggish motoring, weak airflow, and high risk of a Hung Start or Hot Start.',
  },
  {
    step: 3,
    id: 'starter-engage',
    title: '3. Starter Engagement Concept',
    phaseFocus: 'Start Switch Selected · Start Valve Opens',
    whatHappensConceptually:
      'Commanding start opens the pneumatic start valve, directing compressed air into the Air Turbine Starter to apply breakaway torque to the core.',
    indicationCue: 'Start valve open advisory illuminates; initial core RPM begins rising smoothly.',
    whyItMatters:
      'Confirming positive start valve opening ensures torque reaches the core before later start steps occur.',
  },
  {
    step: 4,
    id: 'core-airflow',
    title: '4. Engine Rotation & Airflow Development',
    phaseFocus: 'Core Motoring · N2/N3 Rising · Oil Pressure Rising',
    whatHappensConceptually:
      'The compressor accelerates cleanly while cool ambient air sweeps through the combustor and turbine; gearbox-driven oil pumps build initial pressure.',
    indicationCue: 'Core RPM climbs steadily; N1 fan begins rotating behind core airflow; oil pressure moves upward.',
    whyItMatters:
      'Adequate core airflow prevents flame concentration from overheating turbine blades once fuel enters.',
  },
  {
    step: 5,
    id: 'ignition-fuel',
    title: '5. Ignition & Fuel Introduction Concept',
    phaseFocus: 'High-Energy Igniters + Metered Fuel Flow',
    whatHappensConceptually:
      'Once core rotation reaches the aircraft-specified motoring readiness window, high-energy igniter plugs spark continuously and fuel metering introduces fine atomized spray.',
    indicationCue: 'Ignition active advisory + positive initial fuel flow indication.',
    whyItMatters:
      'Introducing fuel without spark or adequate airflow risks wet-fuel pooling (torch hazard) or immediate thermal over-temp.',
  },
  {
    step: 6,
    id: 'light-off',
    title: '6. Light-Off Recognition',
    phaseFocus: 'Positive EGT Rise Following Fuel Flow',
    whatHappensConceptually:
      'Atomized fuel ignites inside the steady compressor airflow stream, creating hot expanding gas that begins driving the turbine stages.',
    indicationCue: 'EGT begins rising smoothly after fuel flow appears (within expected rate, no vertical spike).',
    whyItMatters:
      'Zero EGT response after fuel introduction signals failed ignition (No Light-Off), requiring prompt termination to prevent unburned fuel accumulation.',
  },
  {
    step: 7,
    id: 'accel-stabilize',
    title: '7. Engine Acceleration & Stabilization',
    phaseFocus: 'Core Speed Climbs · EGT Peaks & Moderates',
    whatHappensConceptually:
      'Turbine torque combines with starter assistance to accelerate the compressor smoothly toward self-sustaining speed; increasing airflow naturally caps and moderates EGT.',
    indicationCue: 'Core RPM accelerates steadily without stalling; EGT crests well inside normal teaching band and settles.',
    whyItMatters:
      'Stalled RPM acceleration with rising EGT signals a Hung Start; surging EGT signals a Hot Start.',
  },
  {
    step: 8,
    id: 'starter-disengage',
    title: '8. Starter Disengagement Concept',
    phaseFocus: 'Self-Sustaining Speed · Start Valve Closes',
    whatHappensConceptually:
      'Once the turbine produces enough torque to sustain acceleration independently, the start valve closes and the starter overrunning clutch decouples smoothly.',
    indicationCue: 'Start valve advisory extinguishes; core continues accelerating smoothly to stabilized ground idle.',
    whyItMatters:
      'Verifying disengagement confirms the starter is protected from destructive overspeed at higher engine RPM.',
  },
  {
    step: 9,
    id: 'post-start-monitor',
    title: '9. Indication Monitoring & Post-Start Assessment',
    phaseFocus: 'All Parameters Steady Within Normal Teaching Band',
    whatHappensConceptually:
      'Cross-check N1, N2 (and N3 where fitted), EGT, fuel flow, oil pressure, oil temperature, and vibration once stabilized at idle.',
    indicationCue: 'Stable idle speeds, steady EGT, healthy oil pressure/temp, minimal vibration.',
    whyItMatters:
      'Normal stabilization confirms the engine is thermally balanced and mechanically sound before taxi or power checks.',
  },
] as const;

export type StartOrderMilestoneId =
  | 'pre-start-check'
  | 'starter-engage'
  | 'airflow-buildup'
  | 'ignition-fuel'
  | 'light-off-accel'
  | 'cutout-stabilize';

export const EXPECTED_START_MILESTONE_ORDER: readonly StartOrderMilestoneId[] = [
  'pre-start-check',
  'starter-engage',
  'airflow-buildup',
  'ignition-fuel',
  'light-off-accel',
  'cutout-stabilize',
] as const;

export interface StartOrderMilestoneSpec {
  id: StartOrderMilestoneId;
  title: string;
  hint: string;
}

export const STARTUP_ORDERING_MILESTONES: readonly StartOrderMilestoneSpec[] = [
  {
    id: 'pre-start-check',
    title: 'Pre-Start Safety & Energy Source Check',
    hint: 'Clear area and confirm pneumatic air or electric start energy is available.',
  },
  {
    id: 'starter-engage',
    title: 'Command Starter & Open Start Valve',
    hint: 'Direct pressurized air into the Air Turbine Starter to initiate breakaway torque.',
  },
  {
    id: 'airflow-buildup',
    title: 'Core Rotation & Compressor Airflow Build-Up',
    hint: 'Verify core RPM climbing and cooling air sweeping through the combustor first.',
  },
  {
    id: 'ignition-fuel',
    title: 'Energize Ignition & Introduce Metered Fuel',
    hint: 'Supply high-energy spark and controlled fuel spray only once motoring airflow is established.',
  },
  {
    id: 'light-off-accel',
    title: 'Verify Light-Off & Monitor EGT / Acceleration',
    hint: 'Watch for prompt controlled EGT rise alongside continued core acceleration.',
  },
  {
    id: 'cutout-stabilize',
    title: 'Starter Disengagement & Stabilized Idle Check',
    hint: 'Confirm start valve closes at self-sustaining speed and monitor all stabilized parameters.',
  },
] as const;

export function evaluateStartSequenceOrder(order: readonly StartOrderMilestoneId[]) {
  const perPositionCorrect = EXPECTED_START_MILESTONE_ORDER.map(
    (expected, idx) => order[idx] === expected
  );
  const correctPositions = perPositionCorrect.filter(Boolean).length;
  const totalPositions = EXPECTED_START_MILESTONE_ORDER.length;
  const accuracyPercent = Math.round((correctPositions / totalPositions) * 100);
  return {
    correctPositions,
    totalPositions,
    accuracyPercent,
    isAllCorrect: correctPositions === totalPositions,
    perPositionCorrect,
  };
}

export type IndicationPatternId =
  | 'normal-start'
  | 'slow-accel'
  | 'no-light-off'
  | 'hot-start'
  | 'hung-start'
  | 'abnormal-oil'
  | 'unstable-failed';

export type GaugeToneStatus = 'nominal' | 'caution' | 'critical' | 'inactive';

export interface ConceptualGaugeReading {
  label: string;
  /** Qualitative 0-100 visual bar level ONLY — NOT real aircraft RPM/temp units */
  visualLevelPct: number;
  descriptiveState: string;
  status: GaugeToneStatus;
}

export interface IndicationPatternSpec {
  id: IndicationPatternId;
  title: string;
  categoryLabel: string;
  summary: string;
  educationalInterpretation: string;
  recommendedConceptualAction: string;
  gauges: {
    n1: ConceptualGaugeReading;
    n2: ConceptualGaugeReading;
    n3: ConceptualGaugeReading;
    egt: ConceptualGaugeReading;
    oilPressure: ConceptualGaugeReading;
    oilTemperature: ConceptualGaugeReading;
    vibration: ConceptualGaugeReading;
    fuelFlow: ConceptualGaugeReading;
  };
}

export const INDICATION_PATTERNS: readonly IndicationPatternSpec[] = [
  {
    id: 'normal-start',
    title: 'Normal Conceptual Start Progression',
    categoryLabel: 'Nominal Trend',
    summary:
      'Core speed climbs smoothly through motoring and light-off into stabilized idle while EGT crests moderately and settles.',
    educationalInterpretation:
      'Balanced compressor airflow matches metered fuel heat release; oil pressure and vibration remain steady within normal illustrative bands.',
    recommendedConceptualAction:
      'GO — Continue monitoring through starter cut-out and verify stabilized idle parameters per approved checklist.',
    gauges: {
      n1: { label: 'N1 / Fan Speed', visualLevelPct: 38, descriptiveState: 'Steady Idle Rotation', status: 'nominal' },
      n2: { label: 'N2 / Core Speed', visualLevelPct: 68, descriptiveState: 'Smoothly Stabilized', status: 'nominal' },
      n3: { label: 'N3 (If 3-Spool)', visualLevelPct: 72, descriptiveState: 'Matched Core Idle', status: 'nominal' },
      egt: { label: 'EGT', visualLevelPct: 48, descriptiveState: 'Crested & Settling', status: 'nominal' },
      oilPressure: { label: 'Oil Pressure', visualLevelPct: 66, descriptiveState: 'Positive Green Band', status: 'nominal' },
      oilTemperature: { label: 'Oil Temperature', visualLevelPct: 44, descriptiveState: 'Gradual Warm-Up', status: 'nominal' },
      vibration: { label: 'Vibration', visualLevelPct: 16, descriptiveState: 'Low / Smooth', status: 'nominal' },
      fuelFlow: { label: 'Fuel Flow', visualLevelPct: 35, descriptiveState: 'Controlled Idle Flow', status: 'nominal' },
    },
  },
  {
    id: 'slow-accel',
    title: 'Slow Acceleration Concept',
    categoryLabel: 'Degraded Acceleration',
    summary:
      'Core RPM rises noticeably slower than expected during motoring/early acceleration due to weak pneumatic pressure or headwind/bleed drag.',
    educationalInterpretation:
      'Lower starter torque reduces compressor mass flow buildup; prolonged sluggish acceleration risks escalating into a Hung Start or thermal rise.',
    recommendedConceptualAction:
      'NO-GO / ABORT CHECK — Verify starting air source adequacy and abort before thermal distress if acceleration remains below expected progression.',
    gauges: {
      n1: { label: 'N1 / Fan Speed', visualLevelPct: 14, descriptiveState: 'Lagging Rotation', status: 'caution' },
      n2: { label: 'N2 / Core Speed', visualLevelPct: 31, descriptiveState: 'Sluggish / Slow Climb', status: 'caution' },
      n3: { label: 'N3 (If 3-Spool)', visualLevelPct: 33, descriptiveState: 'Slow Acceleration', status: 'caution' },
      egt: { label: 'EGT', visualLevelPct: 62, descriptiveState: 'Slowly Trending Warm', status: 'caution' },
      oilPressure: { label: 'Oil Pressure', visualLevelPct: 36, descriptiveState: 'Low-Normal Motoring', status: 'caution' },
      oilTemperature: { label: 'Oil Temperature', visualLevelPct: 30, descriptiveState: 'Ambient / Low', status: 'nominal' },
      vibration: { label: 'Vibration', visualLevelPct: 20, descriptiveState: 'Normal Range', status: 'nominal' },
      fuelFlow: { label: 'Fuel Flow', visualLevelPct: 38, descriptiveState: 'Active Start Flow', status: 'nominal' },
    },
  },
  {
    id: 'no-light-off',
    title: 'No Light-Off Concept',
    categoryLabel: 'Ignition / Fuel Failure',
    summary:
      'Starter motors the core and fuel flow appears, yet EGT remains flat at ambient with zero combustion rise.',
    educationalInterpretation:
      'Fuel is entering the combustor without ignition (igniter fault, failed fuel nozzle atomization, or shutoff fault), accumulating unburned vapor/liquid fuel.',
    recommendedConceptualAction:
      'NO-GO — Terminate fuel introduction immediately per checklist and dry-motor to clear unburned fuel before maintenance troubleshooting.',
    gauges: {
      n1: { label: 'N1 / Fan Speed', visualLevelPct: 15, descriptiveState: 'Motoring Drag Only', status: 'caution' },
      n2: { label: 'N2 / Core Speed', visualLevelPct: 28, descriptiveState: 'Stuck at Starter Motor Speed', status: 'caution' },
      n3: { label: 'N3 (If 3-Spool)', visualLevelPct: 30, descriptiveState: 'Starter Motoring Plateau', status: 'caution' },
      egt: { label: 'EGT', visualLevelPct: 10, descriptiveState: 'Flat / No Rise After Fuel', status: 'critical' },
      oilPressure: { label: 'Oil Pressure', visualLevelPct: 34, descriptiveState: 'Motoring Pressure Only', status: 'nominal' },
      oilTemperature: { label: 'Oil Temperature', visualLevelPct: 22, descriptiveState: 'Cold / Unchanged', status: 'nominal' },
      vibration: { label: 'Vibration', visualLevelPct: 14, descriptiveState: 'Low', status: 'nominal' },
      fuelFlow: { label: 'Fuel Flow', visualLevelPct: 34, descriptiveState: 'Fuel Entering Unburned', status: 'caution' },
    },
  },
  {
    id: 'hot-start',
    title: 'Hot-Start Concept',
    categoryLabel: 'Thermal Exceedance Hazard',
    summary:
      'After light-off, EGT climbs steeply toward or into the upper caution/red zone while core airflow cannot carry heat away fast enough.',
    educationalInterpretation:
      'Excess fuel relative to available compressor airflow (e.g., tailwind into exhaust, faulty HMU metering, weak battery/pneumatic motoring) threatens HPT blade warping.',
    recommendedConceptualAction:
      'NO-GO — Immediately cut off fuel per approved procedure while keeping starter motoring airflow moving to cool the hot section.',
    gauges: {
      n1: { label: 'N1 / Fan Speed', visualLevelPct: 20, descriptiveState: 'Rising Slowly', status: 'caution' },
      n2: { label: 'N2 / Core Speed', visualLevelPct: 36, descriptiveState: 'Lagging Behind Heat', status: 'caution' },
      n3: { label: 'N3 (If 3-Spool)', visualLevelPct: 38, descriptiveState: 'Slow Acceleration', status: 'caution' },
      egt: { label: 'EGT', visualLevelPct: 95, descriptiveState: 'Rapid Spike · Over-Temp Risk', status: 'critical' },
      oilPressure: { label: 'Oil Pressure', visualLevelPct: 40, descriptiveState: 'Motoring Band', status: 'nominal' },
      oilTemperature: { label: 'Oil Temperature', visualLevelPct: 48, descriptiveState: 'Rising', status: 'nominal' },
      vibration: { label: 'Vibration', visualLevelPct: 24, descriptiveState: 'Minor Rise', status: 'nominal' },
      fuelFlow: { label: 'Fuel Flow', visualLevelPct: 68, descriptiveState: 'Excess Start Fuel', status: 'critical' },
    },
  },
  {
    id: 'hung-start',
    title: 'Hung-Start Concept',
    categoryLabel: 'Stagnated Core Speed',
    summary:
      'Light-off succeeds and EGT rises moderately high, but core RPM stagnates well below self-sustaining idle speed.',
    educationalInterpretation:
      'Starter cut-out or low pneumatic pressure drops torque prematurely, or compressor fouling/bleed fault starves mass flow so turbine torque cannot accelerate the core.',
    recommendedConceptualAction:
      'NO-GO — Abort start before stagnant high temperature overheats turbine vanes; investigate starter air supply and compressor condition.',
    gauges: {
      n1: { label: 'N1 / Fan Speed', visualLevelPct: 18, descriptiveState: 'Stagnated Low', status: 'caution' },
      n2: { label: 'N2 / Core Speed', visualLevelPct: 42, descriptiveState: 'Stalled Below Idle Plateau', status: 'critical' },
      n3: { label: 'N3 (If 3-Spool)', visualLevelPct: 44, descriptiveState: 'Stagnated Sub-Idle', status: 'critical' },
      egt: { label: 'EGT', visualLevelPct: 78, descriptiveState: 'Elevated / Creeping Upward', status: 'caution' },
      oilPressure: { label: 'Oil Pressure', visualLevelPct: 42, descriptiveState: 'Sub-Idle Pressure', status: 'caution' },
      oilTemperature: { label: 'Oil Temperature', visualLevelPct: 46, descriptiveState: 'Warming', status: 'nominal' },
      vibration: { label: 'Vibration', visualLevelPct: 22, descriptiveState: 'Steady', status: 'nominal' },
      fuelFlow: { label: 'Fuel Flow', visualLevelPct: 46, descriptiveState: 'Sustained Start Metering', status: 'caution' },
    },
  },
  {
    id: 'abnormal-oil',
    title: 'Abnormal Indication (Low Oil Pressure / High Vibration)',
    categoryLabel: 'Mechanical / Lubrication Alert',
    summary:
      'Combustion acceleration begins normally, yet oil pressure fails to enter the positive band or rotor vibration climbs abnormally.',
    educationalInterpretation:
      'High-speed shaft bearings require immediate pressurized oil film; high vibration may indicate fan ice/FOD imbalance, bowed rotor thermal rub, or bearing distress.',
    recommendedConceptualAction:
      'NO-GO — Discontinue engine start immediately; never run an engine at power with missing oil pressure or abnormal rotor vibration.',
    gauges: {
      n1: { label: 'N1 / Fan Speed', visualLevelPct: 32, descriptiveState: 'Accelerating', status: 'nominal' },
      n2: { label: 'N2 / Core Speed', visualLevelPct: 54, descriptiveState: 'Accelerating', status: 'nominal' },
      n3: { label: 'N3 (If 3-Spool)', visualLevelPct: 56, descriptiveState: 'Accelerating', status: 'nominal' },
      egt: { label: 'EGT', visualLevelPct: 50, descriptiveState: 'Normal Thermal Band', status: 'nominal' },
      oilPressure: { label: 'Oil Pressure', visualLevelPct: 10, descriptiveState: 'Critically Low / Zero Rise', status: 'critical' },
      oilTemperature: { label: 'Oil Temperature', visualLevelPct: 38, descriptiveState: 'Normal', status: 'nominal' },
      vibration: { label: 'Vibration', visualLevelPct: 86, descriptiveState: 'Abnormal Spike Alert', status: 'critical' },
      fuelFlow: { label: 'Fuel Flow', visualLevelPct: 36, descriptiveState: 'Start Flow', status: 'nominal' },
    },
  },
  {
    id: 'unstable-failed',
    title: 'Unstable or Failed Start',
    categoryLabel: 'Compressor Surge / Fluctuating Idle',
    summary:
      'Engine reaches near-idle but exhibits fluctuating RPM, erratic fuel flow oscillations, and popping EGT pulses.',
    educationalInterpretation:
      'Aerodynamic stall/surge (e.g., stuck VSV/bleed valve) or unstable fuel metering prevents smooth equilibrium between compressor supply and turbine load.',
    recommendedConceptualAction:
      'NO-GO — Shut down immediately per checklist and inspect bleed valves, VSV actuators, and fuel control scheduling via approved AMM.',
    gauges: {
      n1: { label: 'N1 / Fan Speed', visualLevelPct: 30, descriptiveState: 'Hunting / Oscillating', status: 'critical' },
      n2: { label: 'N2 / Core Speed', visualLevelPct: 52, descriptiveState: 'Unstable Fluctuations', status: 'critical' },
      n3: { label: 'N3 (If 3-Spool)', visualLevelPct: 50, descriptiveState: 'Hunting Oscillation', status: 'critical' },
      egt: { label: 'EGT', visualLevelPct: 82, descriptiveState: 'Pulsing High', status: 'critical' },
      oilPressure: { label: 'Oil Pressure', visualLevelPct: 48, descriptiveState: 'Fluctuating', status: 'caution' },
      oilTemperature: { label: 'Oil Temperature', visualLevelPct: 54, descriptiveState: 'Rising', status: 'caution' },
      vibration: { label: 'Vibration', visualLevelPct: 68, descriptiveState: 'Elevated Buffeting', status: 'caution' },
      fuelFlow: { label: 'Fuel Flow', visualLevelPct: 60, descriptiveState: 'Erratic Swings', status: 'critical' },
    },
  },
] as const;

export function classifyIndicationPattern(
  selectedPatternId: IndicationPatternId | undefined,
  targetPatternId: IndicationPatternId
): boolean {
  return selectedPatternId === targetPatternId;
}

export interface StartQuestionItem {
  id: string;
  section: 'component_id' | 'assessment';
  prompt: string;
  options: readonly string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
}

export const STARTUP_COMPONENT_ID_QUESTIONS: readonly StartQuestionItem[] = [
  {
    id: 'st-id-1',
    section: 'component_id',
    prompt:
      'Which component converts compressed pneumatic bleed air into high mechanical torque for the accessory gearbox during turbine starting?',
    options: [
      'Air Turbine Starter (ATS)',
      'EGT Thermocouple Ring',
      'Fuel-Cooled Oil Cooler',
      'Thrust Reverser Blocker Door',
    ],
    correctAnswer: 'Air Turbine Starter (ATS)',
    explanation:
      'The Air Turbine Starter expands pressurized air across an impulse/reaction turbine and internal reduction gearing to turn the core.',
    topic: 'Air Turbine Starter Principle',
  },
  {
    id: 'st-id-2',
    section: 'component_id',
    prompt:
      'Which mechanism allows the engine core to accelerate past starter speed after light-off without driving the starter to destructive overspeed?',
    options: [
      'Overrunning Clutch & Start Valve Cut-Out',
      'Magnetic Chip Detector',
      'Fuel Boost Pump',
      'Cabin Outflow Valve',
    ],
    correctAnswer: 'Overrunning Clutch & Start Valve Cut-Out',
    explanation:
      'The overrunning clutch uncouples mechanically when core speed exceeds starter drive speed while the start valve closes at cut-out.',
    topic: 'Starter Disengagement Concept',
  },
  {
    id: 'st-id-3',
    section: 'component_id',
    prompt:
      'On a twin-spool commercial turbofan like the CFM56-7B, which rotating spool is directly turned by the Air Turbine Starter via the accessory gearbox?',
    options: [
      'High-Pressure Core Spool (N2)',
      'Wide-Chord Front Fan Only (N1)',
      'Tailcone APU Generator',
      'Propeller Reduction Hub',
    ],
    correctAnswer: 'High-Pressure Core Spool (N2)',
    explanation:
      'Turning N2 drives the HP compressor, accessory fuel/oil pumps, and establishes core airflow; N1 follows aerodynamically.',
    topic: 'Core Gearbox Coupling',
  },
  {
    id: 'st-id-4',
    section: 'component_id',
    prompt:
      'How do electric-start architectures (e.g., many turboprops like PT6A or modern bleedless aircraft) differ from pneumatic ATS starting?',
    options: [
      'They rotate the core using an electric starter-generator powered by battery/GPU/APU instead of ducted compressed bleed air',
      'They eliminate all fuel and ignition during start',
      'They spin the core backwards from exhaust to intake',
      'They operate without any cockpit monitoring indications',
    ],
    correctAnswer:
      'They rotate the core using an electric starter-generator powered by battery/GPU/APU instead of ducted compressed bleed air',
    explanation:
      'Different aircraft architectures use pneumatic, electric, or hydraulic start systems—always consult the aircraft-specific AMM/FCOM.',
    topic: 'Starter Architecture Diversity',
  },
] as const;

export interface GoNoGoScenarioSpec {
  id: string;
  title: string;
  indicationPatternId: IndicationPatternId;
  observedIndications: readonly string[];
  correctDecision: 'GO' | 'NO-GO';
  explanation: string;
  underlyingPrinciple: string;
  documentationNote: string;
  topic: string;
}

export const STARTUP_GO_NOGO_SCENARIOS: readonly GoNoGoScenarioSpec[] = [
  {
    id: 'gng-1',
    title: 'Scenario 1 · Smooth Acceleration & Settling EGT',
    indicationPatternId: 'normal-start',
    observedIndications: [
      'N2 climbs smoothly; N1 follows',
      'EGT rises steadily after fuel intro and stabilizes comfortably',
      'Oil pressure enters normal positive band; vibration low',
    ],
    correctDecision: 'GO',
    explanation:
      'All key indications progress smoothly in proper sequence through starter cut-out and stable idle without thermal, oil, or vibration anomalies.',
    underlyingPrinciple:
      'Compressor airflow matches fuel energy addition cleanly while turbine torque reaches self-sustaining equilibrium.',
    documentationNote:
      'Confirm post-start idle figures and starter valve closure against the approved aircraft checklist.',
    topic: 'Normal Start Verification',
  },
  {
    id: 'gng-2',
    title: 'Scenario 2 · Insufficient Core Acceleration',
    indicationPatternId: 'slow-accel',
    observedIndications: [
      'Core RPM climbs sluggishly despite active start valve',
      'Pneumatic supply pressure appears lower than normal',
      'EGT begins creeping warmer due to weak cooling airflow',
    ],
    correctDecision: 'NO-GO',
    explanation:
      'Insufficient acceleration indicates weak starter torque or restricted airflow; continuing fuel flow risks a Hung Start or Hot Start.',
    underlyingPrinciple:
      'Without adequate compressor mass flow buildup, fuel combustion heat concentrates inside slow-moving gas.',
    documentationNote:
      'Check approved FCOM/AMM abort criteria and verify APU/external pneumatic air supply pressure.',
    topic: 'Insufficient Acceleration Triage',
  },
  {
    id: 'gng-3',
    title: 'Scenario 3 · Positive Fuel Flow With Zero EGT Rise',
    indicationPatternId: 'no-light-off',
    observedIndications: [
      'Core motoring steady at starter plateau',
      'Fuel flow active, but EGT remains flat near ambient',
      'No light-off occurs within normal expected window',
    ],
    correctDecision: 'NO-GO',
    explanation:
      'Zero EGT rise alongside fuel flow means unburned Jet-A1 is pooling inside the combustor and tailpipe—continuing risks an explosive tailpipe torch fire.',
    underlyingPrinciple:
      'Successful ignition requires spark energy, vaporized fuel, and balanced air velocity; wet-start motoring clears unburned vapor safely.',
    documentationNote:
      'Follow approved aborted-start dry-motoring duration and ignition/nozzle inspection tasks in the AMM.',
    topic: 'No Light-Off Recognition',
  },
  {
    id: 'gng-4',
    title: 'Scenario 4 · Rapid EGT Climb Toward Upper Red Zone',
    indicationPatternId: 'hot-start',
    observedIndications: [
      'Light-off occurs, followed by steep upward EGT spike',
      'Core acceleration lags behind thermal climb',
      'High fuel flow relative to sluggish compressor airflow',
    ],
    correctDecision: 'NO-GO',
    explanation:
      'A classic Hot-Start trend demands immediate fuel shutoff per checklist to prevent catastrophic turbine blade melting or thermal cracking.',
    underlyingPrinciple:
      'Excess fuel-to-air ratio during low-speed rotation overwhelms turbine cooling dilution air.',
    documentationNote:
      'Consult approved over-temperature inspection limits (borescope / EGT exceedance table) before any re-start attempt.',
    topic: 'Hot-Start Protection',
  },
  {
    id: 'gng-5',
    title: 'Scenario 5 · Missing Oil Pressure & Unexpected Vibration',
    indicationPatternId: 'abnormal-oil',
    observedIndications: [
      'Core RPM rising normally after light-off',
      'Oil pressure stays near bottom with no rise',
      'Rotor vibration indicator jumps sharply',
    ],
    correctDecision: 'NO-GO',
    explanation:
      'Running a high-speed rotor without pressurized bearing lubrication or with severe imbalance causes rapid bearing seizure or casing rub.',
    underlyingPrinciple:
      'Synthetic turbine oil lubricates, cools, and dampens shaft bearings; high vibration signals mechanical imbalance or rotor rub.',
    documentationNote:
      'Follow approved AMM oil pressure loss and vibration troubleshooting trees before any further engine motoring.',
    topic: 'Oil Pressure & Vibration Safety',
  },
  {
    id: 'gng-6',
    title: 'Scenario 6 · Stagnated RPM Plateau (Hung Start)',
    indicationPatternId: 'hung-start',
    observedIndications: [
      'Light-off achieved, EGT elevated and creeping higher',
      'Core RPM stalls below self-sustaining idle and stops climbing',
    ],
    correctDecision: 'NO-GO',
    explanation:
      'A Hung Start leaves the engine trapped below self-sustaining speed while burning fuel; continuing overheats hot-section hardware.',
    underlyingPrinciple:
      'Starter cut-out too early, low pneumatic torque, or compressor stall prevents turbine torque from overcoming compressor work.',
    documentationNote:
      'Verify bleed/VSV rigging and pneumatic start valve operation using approved maintenance documentation.',
    topic: 'Hung-Start Recognition',
  },
  {
    id: 'gng-7',
    title: 'Scenario 7 · Engine Fails to Stabilize at Idle',
    indicationPatternId: 'unstable-failed',
    observedIndications: [
      'N1 and N2 oscillate irregularly instead of settling',
      'EGT pulses with erratic fuel flow swings',
      'Noticeable airframe buffeting / vibration elevated',
    ],
    correctDecision: 'NO-GO',
    explanation:
      'Unstable oscillation at idle points to compressor surge/stall or unstable fuel metering—never accept or dispatch an unstabilized engine.',
    underlyingPrinciple:
      'Compressor bleed valves and variable stator vanes must align smoothly with fuel metering for stable idle equilibrium.',
    documentationNote:
      'Shut down per checklist and review FADEC/HMU fault messages and bleed actuator checks in the AMM.',
    topic: 'Unstable Idle Response',
  },
] as const;

export const STARTUP_ASSESSMENT_QUESTIONS: readonly StartQuestionItem[] = [
  {
    id: 'st-ex-1',
    section: 'assessment',
    prompt:
      'Why must an aircraft gas turbine reach adequate core rotation airflow BEFORE fuel and ignition are introduced?',
    options: [
      'To supply cooling air mass flow through the combustor so combustion heat does not melt stationary/rotating turbine blades',
      'So the front fan can reverse thrust during engine start',
      'Because Jet-A1 only burns if oil temperature exceeds EGT',
      'To disconnect the accessory gearbox permanently',
    ],
    correctAnswer:
      'To supply cooling air mass flow through the combustor so combustion heat does not melt stationary/rotating turbine blades',
    explanation:
      'Without established compressor airflow, burning fuel overheats the combustor liner and HPT blades rapidly (Hot Start).',
    topic: 'Airflow Before Fuel Principle',
  },
  {
    id: 'st-ex-2',
    section: 'assessment',
    prompt:
      'Which indication signature clearly differentiates a Hung Start from a No Light-Off condition?',
    options: [
      'A Hung Start shows light-off (EGT rises) while core RPM stagnates below self-sustaining idle; No Light-Off shows flat ambient EGT after fuel introduction',
      'No Light-Off has extreme EGT spikes while Hung Start has zero fuel flow',
      'Hung Start only happens on electric starters, never pneumatic starters',
      'No Light-Off produces supersonic exhaust velocity at rest',
    ],
    correctAnswer:
      'A Hung Start shows light-off (EGT rises) while core RPM stagnates below self-sustaining idle; No Light-Off shows flat ambient EGT after fuel introduction',
    explanation:
      'Watching both EGT response and N2/N3 acceleration speed distinguishes failed ignition (flat EGT) from insufficient acceleration torque (stalled RPM).',
    topic: 'Hung Start vs No Light-Off',
  },
  {
    id: 'st-ex-3',
    section: 'assessment',
    prompt:
      'On a three-spool engine architecture (such as the Trent 700), which speed channel directly tracks the highest-pressure core spool coupled to the starter?',
    options: ['N3', 'N1 only', 'Propeller Beta Angle', 'APU 400 Hz Hz'],
    correctAnswer: 'N3',
    explanation:
      'Three-spool designs track LP (N1), IP (N2), and HP (N3); the starter drives the HP core spool.',
    topic: 'Multi-Spool Indication (N1/N2/N3)',
  },
  {
    id: 'st-ex-4',
    section: 'assessment',
    prompt:
      'Where must technicians or flight crew obtain exact starter duty cycles, starter cut-out values, and maximum EGT limits for a specific aircraft?',
    options: [
      'From the aircraft’s approved maintenance or flight documentation (AMM / AFM / FCOM)',
      'By applying a single universal limit from a generic simulator',
      'By continuing every start past redline to see if it stabilizes',
      'From cabin passenger safety cards',
    ],
    correctAnswer:
      'From the aircraft’s approved maintenance or flight documentation (AMM / AFM / FCOM)',
    explanation:
      'Every engine-airframe combination has certified limits, motoring schedules, and cool-down periods strictly governed by approved documentation.',
    topic: 'Approved Documentation Discipline',
  },
  {
    id: 'st-ex-5',
    section: 'assessment',
    prompt:
      'If an abnormal indication (rapid EGT surge, missing oil pressure, or severe vibration) occurs during a real start, what is the only safe educational rule?',
    options: [
      'Never override approved procedures or continue the start — abort per checklist and inspect before restarting',
      'Increase throttle to idle power immediately to clear the warning',
      'Turn off cockpit engine indications and rely on sound alone',
      'Disconnect the fire detection loop during start',
    ],
    correctAnswer:
      'Never override approved procedures or continue the start — abort per checklist and inspect before restarting',
    explanation:
      'Early termination protects crew safety and prevents secondary hot-section or bearing destruction.',
    topic: 'Abnormal Start Safety Discipline',
  },
] as const;

export interface StartUpSummaryReport {
  overallScore: number;
  passed: boolean;
  sequenceAccuracy: number;
  componentIdAccuracy: number;
  indicationMatchAccuracy: number;
  goNoGoAccuracy: number;
  assessmentAccuracy: number;
  incorrectItems: Phase4IncorrectReviewItem[];
  recommendedTopics: string[];
}

export function computeStartUpSimulatorSummary(params: {
  sequenceOrder: readonly StartOrderMilestoneId[];
  componentIdAnswers: Record<string, string>;
  indicationMatchAnswer?: IndicationPatternId;
  indicationMatchTarget?: IndicationPatternId;
  goNoGoAnswers: Record<string, 'GO' | 'NO-GO' | undefined>;
  assessmentAnswers: Record<string, string>;
}): StartUpSummaryReport {
  const incorrectItems: Phase4IncorrectReviewItem[] = [];
  const topicSet = new Set<string>();

  // 1. Sequence ordering
  const seqEval = evaluateStartSequenceOrder(params.sequenceOrder);
  if (!seqEval.isAllCorrect) {
    topicSet.add('Starting Sequence Order');
    const userLabel = params.sequenceOrder
      .map((id) => STARTUP_ORDERING_MILESTONES.find((m) => m.id === id)?.title ?? id)
      .join(' → ');
    const correctLabel = EXPECTED_START_MILESTONE_ORDER.map(
      (id) => STARTUP_ORDERING_MILESTONES.find((m) => m.id === id)?.title ?? id
    ).join(' → ');
    incorrectItems.push({
      id: 'st-seq',
      section: 'Starting Sequence Ordering',
      prompt: 'Order the 6 conceptual stages of a turbine engine start.',
      userAnswer: userLabel,
      correctAnswer: correctLabel,
      explanation:
        'Start safety & energy check → Starter engage → Core rotation & airflow → Ignition & fuel → Light-off & acceleration → Cut-out & stabilized idle.',
      topic: 'Starting Sequence Order',
    });
  }

  // 2. Component ID
  let idCorrect = 0;
  for (const q of STARTUP_COMPONENT_ID_QUESTIONS) {
    const ans = params.componentIdAnswers[q.id] ?? 'Not Answered';
    if (ans === q.correctAnswer) {
      idCorrect++;
    } else {
      topicSet.add(q.topic);
      incorrectItems.push({
        id: q.id,
        section: 'Component Identification',
        prompt: q.prompt,
        userAnswer: ans,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        topic: q.topic,
      });
    }
  }
  const componentIdAccuracy = Math.round(
    (idCorrect / STARTUP_COMPONENT_ID_QUESTIONS.length) * 100
  );

  // 3. Indication classification check (optional interactive bonus/integrated weight)
  const targetPat = params.indicationMatchTarget ?? 'hot-start';
  const indicationMatched = params.indicationMatchAnswer === targetPat;
  const indicationMatchAccuracy = indicationMatched ? 100 : 0;
  if (!indicationMatched) {
    const targetObj = INDICATION_PATTERNS.find((p) => p.id === targetPat);
    const pickedObj = INDICATION_PATTERNS.find((p) => p.id === params.indicationMatchAnswer);
    topicSet.add('Indication Dashboard Pattern Recognition');
    incorrectItems.push({
      id: 'st-ind-match',
      section: 'Indication Interpretation',
      prompt: `Identify the active conceptual indication pattern shown on the diagnostic drill (${targetObj?.summary ?? ''}).`,
      userAnswer: pickedObj?.title ?? 'Not Classified',
      correctAnswer: targetObj?.title ?? targetPat,
      explanation: targetObj?.educationalInterpretation ?? '',
      topic: 'Indication Dashboard Pattern Recognition',
    });
  }

  // 4. GO / NO-GO decisions
  let gngCorrect = 0;
  for (const sc of STARTUP_GO_NOGO_SCENARIOS) {
    const ans = params.goNoGoAnswers[sc.id] ?? 'Not Answered';
    if (ans === sc.correctDecision) {
      gngCorrect++;
    } else {
      topicSet.add(sc.topic);
      incorrectItems.push({
        id: sc.id,
        section: 'GO / NO-GO Decision Training',
        prompt: `${sc.title}: ${sc.observedIndications.join('; ')}`,
        userAnswer: String(ans),
        correctAnswer: sc.correctDecision,
        explanation: `${sc.explanation} (${sc.documentationNote})`,
        topic: sc.topic,
      });
    }
  }
  const goNoGoAccuracy = Math.round((gngCorrect / STARTUP_GO_NOGO_SCENARIOS.length) * 100);

  // 5. Final Assessment
  let examCorrect = 0;
  for (const q of STARTUP_ASSESSMENT_QUESTIONS) {
    const ans = params.assessmentAnswers[q.id] ?? 'Not Answered';
    if (ans === q.correctAnswer) {
      examCorrect++;
    } else {
      topicSet.add(q.topic);
      incorrectItems.push({
        id: q.id,
        section: 'Level 04 Knowledge Assessment',
        prompt: q.prompt,
        userAnswer: ans,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        topic: q.topic,
      });
    }
  }
  const assessmentAccuracy = Math.round((examCorrect / STARTUP_ASSESSMENT_QUESTIONS.length) * 100);

  // Weighted total: 20% seq + 20% component ID + 10% indication ID + 25% GO/NO-GO + 25% assessment
  const overallScore = Math.round(
    seqEval.accuracyPercent * 0.2 +
      componentIdAccuracy * 0.2 +
      indicationMatchAccuracy * 0.1 +
      goNoGoAccuracy * 0.25 +
      assessmentAccuracy * 0.25
  );

  return {
    overallScore,
    passed: overallScore >= 70,
    sequenceAccuracy: seqEval.accuracyPercent,
    componentIdAccuracy,
    indicationMatchAccuracy,
    goNoGoAccuracy,
    assessmentAccuracy,
    incorrectItems,
    recommendedTopics: Array.from(topicSet),
  };
}

// Re-export verified engine & APU references used contextually in Start-Up Simulator
export const STARTUP_REFERENCE_ENGINES = ENGINE_MODELS.filter((m) =>
  ['cfm56-7b', 'trent-700', 'pt6a'].includes(m.id)
);
export const STARTUP_REFERENCE_APUS = APU_SPECIFICATIONS;

// ============================================================================
// LEVEL 06 — FIRE EMERGENCY MISSION (ATA 26 / 71 / 78)
// ============================================================================

export const FIRE_MISSION_DISCLAIMER =
  'Generic conceptual educational training on powerplant installation, fire detection, and fire suppression — NOT an approved aircraft emergency checklist or AMM procedure. Real in-flight or ground fires strictly require the aircraft’s approved QRH / AFM checklist and trained crew execution.';

export type InstallationZoneId =
  | 'engine-mounts'
  | 'firewall'
  | 'nacelle-cowling'
  | 'accessory-zone'
  | 'fuel-oil-interfaces'
  | 'pneumatic-electrical'
  | 'fire-detection-loops'
  | 'fire-extinguishing-system';

export interface InstallationZoneSpec {
  id: InstallationZoneId;
  order: number;
  name: string;
  shortName: string;
  fireZoneConcept: string;
  purposeSummary: string;
  architecturalVariationNote: string;
  inspectionFocus: string;
}

export const INSTALLATION_ZONES: readonly InstallationZoneSpec[] = [
  {
    id: 'engine-mounts',
    order: 1,
    name: 'Forward & Aft Structural Engine Mounts',
    shortName: 'Engine Mounts',
    fireZoneConcept: 'Structural Load Path to Wing / Fuselage Pylon',
    purposeSummary:
      'Transfers forward thrust, vertical weight, side loads, and rotational torque into the airframe pylon while permitting controlled thermal growth.',
    architecturalVariationNote:
      'Mount pin arrangements and vibration-isolation cones vary significantly across wing-mounted turbofans, tail-mounted engines, and turboprops.',
    inspectionFocus:
      'Inspect shear pins, mount bolts, and pylon link safety wiring after hard landings or extreme events.',
  },
  {
    id: 'firewall',
    order: 2,
    name: 'Fireproof Firewall & Zone Separation Seals',
    shortName: 'Firewall',
    fireZoneConcept: 'Thermal & Flame Barrier Partition',
    purposeSummary:
      'Corrosion-resistant titanium or stainless steel bulkheads separate designated fire zones from adjacent airframe structure and non-fire bays.',
    architecturalVariationNote:
      'Multi-zone nacelles partition cooler fan/accessory spaces from hot core sections using fire-rated elastomer and metallic seals.',
    inspectionFocus:
      'Verify zero torn fire seals, missing grommets, or open drain paths that could let flame migrate past the barrier.',
  },
  {
    id: 'nacelle-cowling',
    order: 3,
    name: 'Nacelle Structure & Hinged Access Cowlings',
    shortName: 'Nacelle & Cowl',
    fireZoneConcept: 'Aerodynamic Enclosure & Fire Agent Containment',
    purposeSummary:
      'Streamlines external airflow while enclosing the fire zone tightly enough for discharged extinguishing agent to reach effective concentration.',
    architecturalVariationNote:
      'Larger turbofans often feature split C-duct core cowls, translating thrust reverser sleeves, and dedicated fire-zone ventilation louvers.',
    inspectionFocus:
      'Confirm all cowl latches are flush, reverser lockout pins are installed before servicing, and drain masts remain unobstructed.',
  },
  {
    id: 'accessory-zone',
    order: 4,
    name: 'Engine Accessory Zone (Gearbox & Drives)',
    shortName: 'Accessory Zone',
    fireZoneConcept: 'Designated Fire Zone (Fluid + Electrical Co-Location)',
    purposeSummary:
      'Houses fuel pumps, oil pumps, hydraulic pumps, and generators where high-energy fluids and electrical harnesses coexist.',
    architecturalVariationNote:
      'Some engines mount accessories inside the fan zone, others along the lower core or aft fuselage bay.',
    inspectionFocus:
      'Monitor for weeping fluid seals, chafed clamps, and proper venting around accessory drives.',
  },
  {
    id: 'fuel-oil-interfaces',
    order: 5,
    name: 'Fuel & Oil System Firewall Interfaces',
    shortName: 'Fuel & Oil Lines',
    fireZoneConcept: 'Flammable Fluid Isolation Boundary',
    purposeSummary:
      'Carries pressurized Jet-A1 and hot synthetic oil across the pylon firewall through fireproof hoses and firewall shutoff valves.',
    architecturalVariationNote:
      'Line routing and fire-sleeve protection vary by engine installation, though every firewall shutoff must positively stop flammable supply into the zone.',
    inspectionFocus:
      'Inspect orange/metallic fire sleeves, B-nut torque marks, and firewall shutoff actuator rigging.',
  },
  {
    id: 'pneumatic-electrical',
    order: 6,
    name: 'Pneumatic Bleed & Electrical Firewall Interfaces',
    shortName: 'Bleed & Electric',
    fireZoneConcept: 'High-Temp Ducting & Ignition/Power Source',
    purposeSummary:
      'Passes hot high-pressure bleed air ducts and generator power feeders through shielded seals while minimizing spark or overheat ignition risk.',
    architecturalVariationNote:
      'Bleed duct routing depends on whether the airframe uses pneumatic packs/anti-ice or bleedless electric architectures.',
    inspectionFocus:
      'Check V-band clamps, bleed leak overheat sensors, and separation between electrical cables and fluid lines.',
  },
  {
    id: 'fire-detection-loops',
    order: 7,
    name: 'Continuous Fire & Overheat Detection Loops',
    shortName: 'Detection Loops',
    fireZoneConcept: 'Redundant Dual-Loop Thermal Sensing',
    purposeSummary:
      'Dual independent sensing elements (Loop A & Loop B) wrap critical fire and overheat zones to trigger cockpit alerts rapidly.',
    architecturalVariationNote:
      'Pneumatic gas-expansion tubes and thermistor/eutectic-salt resistance wires operate via different physics, though both monitor abnormal thermal rise.',
    inspectionFocus:
      'Keep sensing elements properly clamped clear of sharp brackets; crushing or chafing causes false warnings or open-loop faults.',
  },
  {
    id: 'fire-extinguishing-system',
    order: 8,
    name: 'Fire-Extinguishing Agent Bottles, Squibs & Nozzles',
    shortName: 'Extinguishing',
    fireZoneConcept: 'Stored Suppression Agent & Zone Distribution',
    purposeSummary:
      'Pressurized extinguishing spheres discharge inert gaseous agent through explosive squib cartridges, manifolds, and zone spray nozzles.',
    architecturalVariationNote:
      'Twin-engine jets often cross-connect two shared wheel-well/pylon bottles to either nacelle; specifics depend strictly on aircraft certification.',
    inspectionFocus:
      'Check bottle pressure gauge vs temperature chart, squib connector security, and fuselage discharge indicator disks.',
  },
] as const;

export type DetectionClassification =
  | 'valid-fire-warning'
  | 'overheat-warning'
  | 'detection-loop-fault'
  | 'conflicting-abnormal';

export interface DetectionCaseSpec {
  id: string;
  title: string;
  loopAState: string;
  loopBState: string;
  cockpitIndication: string;
  classification: DetectionClassification;
  classificationLabel: string;
  whatItRepresents: string;
  systemDifferenceNote: string;
}

export const DETECTION_SYSTEM_CASES: readonly DetectionCaseSpec[] = [
  {
    id: 'det-1',
    title: 'Case A · Dual-Loop Continuous Fire Alert',
    loopAState: 'Loop A: Thermal Fire Condition',
    loopBState: 'Loop B: Thermal Fire Condition',
    cockpitIndication: 'Master Fire Bell + Red Engine Fire Handle Illuminated + EICAS FIRE Warning',
    classification: 'valid-fire-warning',
    classificationLabel: 'Valid Fire Warning',
    whatItRepresents:
      'Both independent sensing loops simultaneously detect an actual high-temperature flame/fire event inside the designated engine zone.',
    systemDifferenceNote:
      'Dual-loop confirmation minimizes false alarms caused by a single pinched wire while guaranteeing positive cockpit fire alerting.',
  },
  {
    id: 'det-2',
    title: 'Case B · Localized Hot Bleed Overheat Alert',
    loopAState: 'Zone Overheat Threshold Reached',
    loopBState: 'No Confirmed Flame Signature',
    cockpitIndication: 'Amber Master Caution + Nacelle / Bleed Overheat Advisory (No Red Fire Bell)',
    classification: 'overheat-warning',
    classificationLabel: 'Overheat Warning',
    whatItRepresents:
      'Elevated ambient bay temperature (such as a leaking hot bleed duct V-band clamp) without confirmed active nacelle fire.',
    systemDifferenceNote:
      'Overheat warnings signal abnormal heat requiring thrust/bleed management per QRH, distinct from active fire extinguishing.',
  },
  {
    id: 'det-3',
    title: 'Case C · Open / Damaged Sensing Element',
    loopAState: 'Loop A: Continuity Open / Fault',
    loopBState: 'Loop B: Normal Monitoring',
    cockpitIndication: 'Amber FIRE DET FAULT / LOOP A FAULT Advisory (No Fire Bell)',
    classification: 'detection-loop-fault',
    classificationLabel: 'Detection-Loop Fault',
    whatItRepresents:
      'A sensing wire break, loose connector, or moisture short degraded Loop A monitoring integrity — NOT an engine fire.',
    systemDifferenceNote:
      'Detection-loop faults affect the warning circuit itself, whereas fire warnings report thermal heat inside the nacelle.',
  },
  {
    id: 'det-4',
    title: 'Case D · Conflicting / Moisture-Induced Single Loop Alert',
    loopAState: 'Loop A: Abrupt Erratic Short Triggered',
    loopBState: 'Loop B: Normal Ambient / No Heat Rise',
    cockpitIndication: 'Conflicting Single-Loop Fault / Unconfirmed Indication (Depends on AND/OR Logic)',
    classification: 'conflicting-abnormal',
    classificationLabel: 'Conflicting or Abnormal Indication',
    whatItRepresents:
      'One loop signals an electrical short or intermittent spike while the redundant second loop and secondary engine parameters remain completely normal.',
    systemDifferenceNote:
      'Depending on aircraft dual-loop AND vs OR configuration, flight crew follow the exact approved checklist to verify integrity rather than guessing.',
  },
] as const;

export type ExtinguishingComponentId =
  | 'ext-bottle'
  | 'pressure-gauge'
  | 'squib-actuator'
  | 'discharge-line'
  | 'zone-nozzles'
  | 'fire-zone-dist'
  | 'discharge-indicator';

export interface ExtinguishingComponentSpec {
  id: ExtinguishingComponentId;
  order: number;
  name: string;
  shortName: string;
  functionSummary: string;
  maintenanceExplanation: string;
}

export const EXTINGUISHING_COMPONENTS: readonly ExtinguishingComponentSpec[] = [
  {
    id: 'ext-bottle',
    order: 1,
    name: 'Pressurized Fire-Extinguisher Bottle',
    shortName: 'Agent Bottle',
    functionSummary:
      'Hermetically sealed spherical container holding pressurized chemical extinguishing agent pressurized with dry nitrogen propellant.',
    maintenanceExplanation:
      'Do not fabricate pressure values; technicians verify bottle serviceability using the pressure gauge vs ambient temperature chart in the approved AMM.',
  },
  {
    id: 'pressure-gauge',
    order: 2,
    name: 'Bottle Pressure & Thermal Relief Indication',
    shortName: 'Pressure Indication',
    functionSummary:
      'Shows whether stored propellant pressure remains intact and includes a thermal relief rupture port protecting the sphere from overheat overpressure.',
    maintenanceExplanation:
      'A low-pressure cockpit advisory or out-of-range bottle gauge indicates leakage or prior discharge requiring bottle replacement.',
  },
  {
    id: 'squib-actuator',
    order: 3,
    name: 'Electrically Fired Squib / Discharge Actuator',
    shortName: 'Squib Actuator',
    functionSummary:
      'Pyrotechnic cartridge triggered by the cockpit discharge circuit to rupture the bottle’s frangible metal seal disc instantaneously.',
    maintenanceExplanation:
      'Squibs are electro-explosive devices handled under strict static/continuity precautions using only approved intrinsically safe testers.',
  },
  {
    id: 'discharge-line',
    order: 4,
    name: 'Discharge Tubing & Check Tee Manifold',
    shortName: 'Discharge Line',
    functionSummary:
      'Routes high-velocity agent cleanly toward the affected engine zone while directional check tees block backflow into inactive bottles or opposite engines.',
    maintenanceExplanation:
      'Inspect lines and check tees for dents, security, and clear passage after maintenance disturbances.',
  },
  {
    id: 'zone-nozzles',
    order: 5,
    name: 'Zone Distribution Nozzle Arrangement',
    shortName: 'Spray Nozzles',
    functionSummary:
      'Strategically angled orifice nozzles disperse vaporizing extinguishing agent evenly around accessory bays and core cavities.',
    maintenanceExplanation:
      'Confirm nozzle orifices are clean and oriented properly per AMM during nacelle work.',
  },
  {
    id: 'fire-zone-dist',
    order: 6,
    name: 'Fire-Zone Agent Flooding & Oxygen/Chain Suppression',
    shortName: 'Zone Flooding',
    functionSummary:
      'Rapidly fills the isolated nacelle zone so chemical agent interrupts the combustion reaction before flame spreads past the firewall.',
    maintenanceExplanation:
      'Agent suppression is effective ONLY when fuel, bleed air, and airflow feeding the fire zone have been isolated first.',
  },
  {
    id: 'discharge-indicator',
    order: 7,
    name: 'External Discharge Indicator Disks (Thermal & Normal)',
    shortName: 'Discharge Indicator',
    functionSummary:
      'Color-coded external fuselage indicator disks (commonly yellow for crew/squib discharge and red for thermal overpressure relief) provide visible discharge proof.',
    maintenanceExplanation:
      'During walkaround or post-event checks, a blown or missing discharge indicator immediately alerts maintenance personnel that a bottle has discharged or thermally vented and requires inspection/replacement per AMM.',
  },
] as const;

export type ExtinguishSequenceStepId =
  | 'confirm-warning'
  | 'isolate-zone-supplies'
  | 'arm-fire-switch'
  | 'actuate-squib-bottle'
  | 'verify-zone-suppression'
  | 'post-event-check';

export const EXPECTED_EXTINGUISH_SEQUENCE: readonly ExtinguishSequenceStepId[] = [
  'confirm-warning',
  'isolate-zone-supplies',
  'arm-fire-switch',
  'actuate-squib-bottle',
  'verify-zone-suppression',
  'post-event-check',
] as const;

export const EXTINGUISH_SEQUENCE_STEPS: readonly {
  id: ExtinguishSequenceStepId;
  title: string;
  hint: string;
}[] = [
  {
    id: 'confirm-warning',
    title: '1. Confirm Engine Fire Zone Warning & Affected Engine',
    hint: 'Identify confirmed dual-loop fire warning and verify exact affected nacelle before acting.',
  },
  {
    id: 'isolate-zone-supplies',
    title: '2. Conceptual Fluid, Bleed & Electrical Isolation',
    hint: 'Close fuel firewall shutoff, bleed air, hydraulics, and trip generator via approved isolation control.',
  },
  {
    id: 'arm-fire-switch',
    title: '3. Arm Extinguisher Discharge Circuit',
    hint: 'Pulling/activating the fire control handle conceptually arms the extinguisher squib firing path.',
  },
  {
    id: 'actuate-squib-bottle',
    title: '4. Trigger Squib & Discharge Extinguishing Agent',
    hint: 'Electrically fire the squib to rupture the bottle seal and flood the isolated zone through nozzles.',
  },
  {
    id: 'verify-zone-suppression',
    title: '5. Monitor Warning & Discharge Indication State',
    hint: 'Confirm bottle discharge indication and observe fire warning status; follow QRH if second shot is required.',
  },
  {
    id: 'post-event-check',
    title: '6. Post-Event Ground Inspection & Approved AMM Review',
    hint: 'Check external discharge disks, firewall seals, mounts, and full zone condition via approved AMM.',
  },
] as const;

export function evaluateExtinguishSequenceOrder(order: readonly ExtinguishSequenceStepId[]) {
  const perPositionCorrect = EXPECTED_EXTINGUISH_SEQUENCE.map(
    (expected, idx) => order[idx] === expected
  );
  const correctPositions = perPositionCorrect.filter(Boolean).length;
  const totalPositions = EXPECTED_EXTINGUISH_SEQUENCE.length;
  const accuracyPercent = Math.round((correctPositions / totalPositions) * 100);
  return {
    correctPositions,
    totalPositions,
    accuracyPercent,
    isAllCorrect: correctPositions === totalPositions,
    perPositionCorrect,
  };
}

export interface FireScenarioSpec {
  id: string;
  scenarioNumber: number;
  title: string;
  badge: string;
  prompt: string;
  options: readonly string[];
  correctAnswer: string;
  indicationRepresents: string;
  systemInvolved: string;
  whyAppropriate: string;
  documentationToConfirm: string;
  topic: string;
}

export const FIRE_MISSION_SCENARIOS: readonly FireScenarioSpec[] = [
  {
    id: 'fm-sc-1',
    scenarioNumber: 1,
    title: 'Valid Engine Fire Warning Indication',
    badge: 'CONCEPTUAL SCENARIO 01 · FIRE WARNING',
    prompt:
      'Both Loop A and Loop B trigger simultaneously, activating the master fire bell and illuminating Engine Fire Switch #1. Conceptually, what must occur BEFORE discharging the extinguishing bottle?',
    options: [
      'Confirm affected engine and isolate fuel, bleed air, hydraulics, and generator so extinguishing agent is not blown away or overwhelmed by feeding fuel',
      'Discharge both extinguisher bottles immediately while keeping fuel and bleed air flowing at takeoff thrust',
      'Reset the fire bell circuit breaker and continue climbing',
      'Open the nacelle cowlings in flight',
    ],
    correctAnswer:
      'Confirm affected engine and isolate fuel, bleed air, hydraulics, and generator so extinguishing agent is not blown away or overwhelmed by feeding fuel',
    indicationRepresents:
      'Confirmed thermal fire detected across redundant loops inside Fire Zone #1.',
    systemInvolved:
      'Dual-loop Engine Fire Detection (ATA 26) + Firewall Fluid/Air/Electrical Isolation Valves.',
    whyAppropriate:
      'Discharging agent into an un-isolated nacelle allows high-pressure fuel and bleed airflow to feed the flame and sweep extinguishing gas overboard.',
    documentationToConfirm:
      'Verify exact isolation sequence, bottle wait interval, and second-shot criteria in the approved aircraft QRH / AFM.',
    topic: 'Fire Isolation Before Discharge',
  },
  {
    id: 'fm-sc-2',
    scenarioNumber: 2,
    title: 'Overheat Warning Without Confirmed Fire',
    badge: 'CONCEPTUAL SCENARIO 02 · OVERHEAT',
    prompt:
      'An amber Nacelle / Bleed Overheat advisory illuminates without the red fire bell. How should a student conceptually interpret this versus a confirmed fire warning?',
    options: [
      'Abnormal high temperature (e.g., hot bleed leak) requiring checklist power/bleed reduction and monitoring, rather than immediately treating it as a confirmed fire discharge',
      'It is identical to a dual-loop fire warning and automatically fires all squibs',
      'Overheat warnings are decorative indicators that require no action',
      'It means the wing fuel tank is frozen',
    ],
    correctAnswer:
      'Abnormal high temperature (e.g., hot bleed leak) requiring checklist power/bleed reduction and monitoring, rather than immediately treating it as a confirmed fire discharge',
    indicationRepresents:
      'Zone temperature exceeds normal operating band without full fire-zone flame warning.',
    systemInvolved:
      'Pneumatic Bleed / Nacelle Overheat Sensing System (ATA 26 / ATA 75).',
    whyAppropriate:
      'Separating overheat advisories from active fire warnings prevents unnecessary engine shutdowns unless overheat persists or escalates per checklist.',
    documentationToConfirm:
      'Confirm specific overheat versus fire checklist thresholds and bleed-shutoff steps in approved QRH and AMM fault isolation manuals.',
    topic: 'Overheat vs Fire Distinction',
  },
  {
    id: 'fm-sc-3',
    scenarioNumber: 3,
    title: 'Detection-Loop Fault Indication',
    badge: 'CONCEPTUAL SCENARIO 03 · LOOP FAULT',
    prompt:
      'During pre-flight test, an amber FIRE DET LOOP FAULT appears while ambient bay temperatures and engine parameters are normal. What does this signify?',
    options: [
      'A sensing loop continuity/electrical fault inside the detection circuit itself rather than an active nacelle fire',
      'The extinguishing bottle pressure gauge has exploded',
      'Both engine mounts have sheared off the pylon',
      'High-pressure compressor surge during idle',
    ],
    correctAnswer:
      'A sensing loop continuity/electrical fault inside the detection circuit itself rather than an active nacelle fire',
    indicationRepresents:
      'Open conductor, shorted connector, or failed fault-monitoring card on one detection channel.',
    systemInvolved:
      'Fire Detection Control Unit & Continuous Thermal Sensing Loop.',
    whyAppropriate:
      'Recognizing a detection fault avoids false fire declarations while alerting maintenance to restore full redundant loop coverage before dispatch.',
    documentationToConfirm:
      'Check Minimum Equipment List (MEL) dispatch status (if applicable) and AMM loop resistance/continuity troubleshooting procedures.',
    topic: 'Detection-Loop Fault Diagnosis',
  },
  {
    id: 'fm-sc-4',
    scenarioNumber: 4,
    title: 'Extinguisher Discharge Indication Awareness',
    badge: 'CONCEPTUAL SCENARIO 04 · DISCHARGE STATE',
    prompt:
      'During a ramp walkaround, a technician notices a missing/blown external extinguisher discharge indicator disk alongside an active bottle-low cockpit light. What does this communicate?',
    options: [
      'The extinguishing bottle has either been discharged intentionally or vented via thermal relief and cannot be dispatched as serviceable',
      'The aircraft now has double fire-extinguishing capacity available',
      'The engine oil tank is overfilled',
      'Only the cockpit lightbulb needs replacement while flying normally',
    ],
    correctAnswer:
      'The extinguishing bottle has either been discharged intentionally or vented via thermal relief and cannot be dispatched as serviceable',
    indicationRepresents:
      'Loss of stored agent/propellant confirmed by physical indicator blow-out and low-pressure alert.',
    systemInvolved:
      'Fire-Extinguishing Storage Sphere, Thermal/Squib Discharge Indicator Disks & Pressure Switch.',
    whyAppropriate:
      'Visual external discharge indicators give ground crews rapid proof of bottle discharge or overpressure venting without dismantling cowlings.',
    documentationToConfirm:
      'Confirm whether squib discharge or thermal overpressure occurred, inspect manifold lines, and replace/weigh-check bottle per AMM.',
    topic: 'Discharge Indicator Function',
  },
  {
    id: 'fm-sc-5',
    scenarioNumber: 5,
    title: 'Post-Event Maintenance Inspection Concept',
    badge: 'CONCEPTUAL SCENARIO 05 · POST-EVENT INSPECTION',
    prompt:
      'After any nacelle fire warning or extinguisher discharge on ground or flight, which inspection concept is critical before returning the engine to service?',
    options: [
      'Inspect structural engine mounts, titanium firewall seals, wiring harnesses, fluid lines, detection loops, and extinguishing lines per approved AMM',
      'Simply wipe soot off the outside cowling and top up the fuel tank',
      'Start the engine at full takeoff power immediately to blow out extinguishing residue',
      'Skip inspection if the fire warning light turned off after shutdown',
    ],
    correctAnswer:
      'Inspect structural engine mounts, titanium firewall seals, wiring harnesses, fluid lines, detection loops, and extinguishing lines per approved AMM',
    indicationRepresents:
      'Potential hidden heat damage to structural mounts, fire seals, sensor loops, and fluid hoses after thermal stress or agent discharge.',
    systemInvolved:
      'Powerplant Installation (ATA 71), Firewall & Nacelle, Fluid Interfaces, and Fire Protection (ATA 26).',
    whyAppropriate:
      'Thermal events weaken structural alloys, seals, and insulation invisibly; thorough approved inspection restores airworthiness.',
    documentationToConfirm:
      'Follow the AMM Unscheduled Thermal/Fire Event Inspection and Fire Extinguisher Recharge/Replacement procedures.',
    topic: 'Post-Event Maintenance Discipline',
  },
  {
    id: 'fm-sc-6',
    scenarioNumber: 6,
    title: 'Evaluating an Incomplete Decision Sequence',
    badge: 'CONCEPTUAL SCENARIO 06 · SEQUENCE ERROR',
    prompt:
      'A trainee proposes firing Bottle 1 first, then checking which engine is on fire, and leaving the fuel firewall shutoff open until after landing. Why is this sequence unsafe?',
    options: [
      'You could discharge agent into the wrong nacelle while pressurized fuel continues feeding the real fire unisolated',
      'Because extinguishing bottles must only be fired while parked in a hangar with open cowls',
      'Because pulling the fire handle increases fuel pressure to the combustor',
      'Because fire handles are strictly for air-conditioning cooling',
    ],
    correctAnswer:
      'You could discharge agent into the wrong nacelle while pressurized fuel continues feeding the real fire unisolated',
    indicationRepresents:
      'Violated checklist discipline: lack of confirmation and missing flammable-fluid isolation before suppression.',
    systemInvolved:
      'Crew Emergency Discipline, Fire Handle Isolation Switch, and Dual-Engine Bottle Cross-Feed.',
    whyAppropriate:
      'Strict checklist order prevents wasting finite extinguishing bottles on the wrong engine or against continuously flowing Jet-A1.',
    documentationToConfirm:
      'Always execute the aircraft’s exact approved QRH / AFM Engine Fire memory/checklist items in published order.',
    topic: 'Emergency Checklist Discipline',
  },
] as const;

export interface FireQuestionItem {
  id: string;
  section: 'detection_match' | 'assessment';
  prompt: string;
  options: readonly string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
}

export const FIRE_DETECTION_MATCH_QUESTIONS: readonly FireQuestionItem[] = [
  {
    id: 'fm-det-1',
    section: 'detection_match',
    prompt:
      'How can a technician or pilot conceptually distinguish an active Fire Warning from a Detection-Loop Fault?',
    options: [
      'A fire warning alerts high thermal hazard across confirmed sensing logic (master fire bell/red fire light), whereas a loop fault indicates open/short circuit integrity failure (amber fault advisory)',
      'A fire warning is always green while a loop fault rings the master fire bell continuously',
      'Both produce identical red fire bells and fire bottle discharge',
      'Detection loops only detect fuel quantity inside wing tanks',
    ],
    correctAnswer:
      'A fire warning alerts high thermal hazard across confirmed sensing logic (master fire bell/red fire light), whereas a loop fault indicates open/short circuit integrity failure (amber fault advisory)',
    explanation:
      'Clear cockpit color/audio coding separates active thermal emergencies from sensor wiring faults.',
    topic: 'Warning vs Fault Differentiation',
  },
  {
    id: 'fm-det-2',
    section: 'detection_match',
    prompt:
      'What primary protection role does the titanium firewall serve in a nacelle powerplant installation?',
    options: [
      'Separates designated fire zones containing flammable fuel/oil from adjacent airframe structure and non-fire bays',
      'Supports propeller pitch control oil pressure',
      'Generates 400 Hz electrical power for cabin lighting',
      'Directs bypass fan air forward during thrust reverse',
    ],
    correctAnswer:
      'Separates designated fire zones containing flammable fuel/oil from adjacent airframe structure and non-fire bays',
    explanation:
      'Firewalls and fire seals contain thermal energy within the protected zone until detection and suppression act.',
    topic: 'Firewall & Fire-Zone Separation',
  },
  {
    id: 'fm-det-3',
    section: 'detection_match',
    prompt:
      'Why must cowl panels remain closed and intact for effective fire-extinguishing operation?',
    options: [
      'Closed cowlings retain discharged extinguishing agent concentration around the fire zone instead of letting slipstream blow it away',
      'Closed cowlings turn fuel into fire-extinguishing foam',
      'Open cowlings prevent the fire bell from ringing',
      'Cowlings have zero connection to fire suppression effectiveness',
    ],
    correctAnswer:
      'Closed cowlings retain discharged extinguishing agent concentration around the fire zone instead of letting slipstream blow it away',
    explanation:
      'Nacelle integrity helps hold extinguishing vapor density long enough to extinguish flames after fluids are shut off.',
    topic: 'Nacelle Containment Concept',
  },
] as const;

export const FIRE_MISSION_ASSESSMENT: readonly FireQuestionItem[] = [
  {
    id: 'fm-ex-1',
    section: 'assessment',
    prompt:
      'Which combination correctly lists the four key engine-supplied systems conceptually isolated before discharging extinguishing agent?',
    options: [
      'Fuel supply (firewall shutoff), Pneumatic bleed air, Hydraulic fluid supply, and Electrical generator',
      'Cockpit windshield wipers, landing lights, cabin seats, and cargo door',
      'APU oil cooler, wingtip strobe, pitot heat, and rudder trim',
      'Fan spinner, compressor blades, turbine disks, and exhaust cone',
    ],
    correctAnswer:
      'Fuel supply (firewall shutoff), Pneumatic bleed air, Hydraulic fluid supply, and Electrical generator',
    explanation:
      'Stopping flammable liquids, hot compressed air, and ignition electrical power starves the fire so extinguishing agent succeeds.',
    topic: 'Fire Handle Zone Isolation',
  },
  {
    id: 'fm-ex-2',
    section: 'assessment',
    prompt:
      'In a generic fire-extinguishing system, what triggers release of stored chemical agent from the pressurized bottle?',
    options: [
      'An electrically fired pyrotechnic squib cartridge ruptures the bottle’s sealed discharge disc into the distribution line',
      'The engine oil filter bypass valve opens automatically',
      'A manual hand crank inside the engine nacelle',
      'Bypass airflow pushes directly into the spherical tank',
    ],
    correctAnswer:
      'An electrically fired pyrotechnic squib cartridge ruptures the bottle’s sealed discharge disc into the distribution line',
    explanation:
      'Squibs provide rapid positive opening when armed and commanded by the cockpit fire panel.',
    topic: 'Squib & Discharge Architecture',
  },
  {
    id: 'fm-ex-3',
    section: 'assessment',
    prompt:
      'Why do modern commercial aircraft commonly install dual continuous fire detection loops (Loop A & Loop B) inside each nacelle?',
    options: [
      'To preserve detection redundancy and allow dual-loop verification logic that guards against false warnings from a single damaged wire',
      'So Loop A detects fuel temperature and Loop B pumps hydraulic oil',
      'Because a single loop can only detect cold weather icing',
      'To replace structural engine mounts',
    ],
    correctAnswer:
      'To preserve detection redundancy and allow dual-loop verification logic that guards against false warnings from a single damaged wire',
    explanation:
      'Redundant dual loops sustain airworthy detection even if one loop fails while minimizing spurious false-fire alerts.',
    topic: 'Dual-Loop Fire Detection Logic',
  },
  {
    id: 'fm-ex-4',
    section: 'assessment',
    prompt:
      'During maintenance servicing inside fan cowlings or thrust reverser sleeves, what mandatory safety item from Level 06 prevents inadvertent deployment?',
    options: [
      'Install mechanical Thrust Reverser Lockout Pins and deactivate isolation controls per approved AMM',
      'Discharge Fire Bottle 1 before opening any latches',
      'Cut the continuous fire detection loops cleanly',
      'Start the opposite engine to full power',
    ],
    correctAnswer:
      'Install mechanical Thrust Reverser Lockout Pins and deactivate isolation controls per approved AMM',
    explanation:
      'Positive mechanical lockout pins prevent fatal inadvertent hydraulic/pneumatic actuation of translating reverser sleeves during maintenance.',
    topic: 'Thrust Reverser Lockout Safety',
  },
  {
    id: 'fm-ex-5',
    section: 'assessment',
    prompt:
      'In a real aircraft emergency or maintenance fault isolation, what takes absolute authority over any generic simulator training?',
    options: [
      'The aircraft’s approved emergency checklist (QRH / AFM) or Aircraft Maintenance Manual (AMM) and trained crew procedures',
      'Generic conceptual memory ratios learned online',
      'Guessing bottle pressure from another aircraft model',
      'Skipping post-event inspection if no external smoke is visible',
    ],
    correctAnswer:
      'The aircraft’s approved emergency checklist (QRH / AFM) or Aircraft Maintenance Manual (AMM) and trained crew procedures',
    explanation:
      'Conceptual simulations teach underlying principles; real operations strictly require approved aircraft-specific documentation.',
    topic: 'Approved Emergency Documentation',
  },
] as const;

export interface FireMissionSummaryReport {
  overallScore: number;
  passed: boolean;
  detectionAccuracy: number;
  extinguishingSeqAccuracy: number;
  scenarioAccuracy: number;
  assessmentAccuracy: number;
  incorrectItems: Phase4IncorrectReviewItem[];
  recommendedTopics: string[];
}

export function computeFireMissionSummary(params: {
  detectionMatchAnswers: Record<string, string>;
  extinguishSequenceOrder: readonly ExtinguishSequenceStepId[];
  scenarioAnswers: Record<string, string>;
  assessmentAnswers: Record<string, string>;
}): FireMissionSummaryReport {
  const incorrectItems: Phase4IncorrectReviewItem[] = [];
  const topicSet = new Set<string>();

  // 1. Fire detection matching
  let detCorrect = 0;
  for (const q of FIRE_DETECTION_MATCH_QUESTIONS) {
    const ans = params.detectionMatchAnswers[q.id] ?? 'Not Answered';
    if (ans === q.correctAnswer) {
      detCorrect++;
    } else {
      topicSet.add(q.topic);
      incorrectItems.push({
        id: q.id,
        section: 'Fire Detection & Installation Matching',
        prompt: q.prompt,
        userAnswer: ans,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        topic: q.topic,
      });
    }
  }
  const detectionAccuracy = Math.round(
    (detCorrect / FIRE_DETECTION_MATCH_QUESTIONS.length) * 100
  );

  // 2. Extinguishing sequence
  const seqEval = evaluateExtinguishSequenceOrder(params.extinguishSequenceOrder);
  if (!seqEval.isAllCorrect) {
    topicSet.add('Extinguishing System Sequence');
    const userLabel = params.extinguishSequenceOrder
      .map((id) => EXTINGUISH_SEQUENCE_STEPS.find((s) => s.id === id)?.title ?? id)
      .join(' → ');
    const correctLabel = EXPECTED_EXTINGUISH_SEQUENCE.map(
      (id) => EXTINGUISH_SEQUENCE_STEPS.find((s) => s.id === id)?.title ?? id
    ).join(' → ');
    incorrectItems.push({
      id: 'fm-seq',
      section: 'Extinguishing-System Sequence',
      prompt: 'Order the conceptual fire-extinguishing workflow from warning confirmation to post-event check.',
      userAnswer: userLabel,
      correctAnswer: correctLabel,
      explanation:
        'Confirm warning → Isolate fluids & power → Arm circuit → Fire squib & discharge agent → Verify warning/discharge state → Post-event AMM inspection.',
      topic: 'Extinguishing System Sequence',
    });
  }

  // 3. Fire Mission Scenarios
  let scCorrect = 0;
  for (const sc of FIRE_MISSION_SCENARIOS) {
    const ans = params.scenarioAnswers[sc.id] ?? 'Not Answered';
    if (ans === sc.correctAnswer) {
      scCorrect++;
    } else {
      topicSet.add(sc.topic);
      incorrectItems.push({
        id: sc.id,
        section: 'Fire Emergency Mission Scenarios',
        prompt: `${sc.title}: ${sc.prompt}`,
        userAnswer: ans,
        correctAnswer: sc.correctAnswer,
        explanation: `${sc.whyAppropriate} (${sc.documentationToConfirm})`,
        topic: sc.topic,
      });
    }
  }
  const scenarioAccuracy = Math.round((scCorrect / FIRE_MISSION_SCENARIOS.length) * 100);

  // 4. Final Assessment
  let examCorrect = 0;
  for (const q of FIRE_MISSION_ASSESSMENT) {
    const ans = params.assessmentAnswers[q.id] ?? 'Not Answered';
    if (ans === q.correctAnswer) {
      examCorrect++;
    } else {
      topicSet.add(q.topic);
      incorrectItems.push({
        id: q.id,
        section: 'Level 06 Knowledge Assessment',
        prompt: q.prompt,
        userAnswer: ans,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        topic: q.topic,
      });
    }
  }
  const assessmentAccuracy = Math.round((examCorrect / FIRE_MISSION_ASSESSMENT.length) * 100);

  // Weighted total: 20% detection + 20% sequence + 35% mission scenarios + 25% assessment
  const overallScore = Math.round(
    detectionAccuracy * 0.2 +
      seqEval.accuracyPercent * 0.2 +
      scenarioAccuracy * 0.35 +
      assessmentAccuracy * 0.25
  );

  return {
    overallScore,
    passed: overallScore >= 70,
    detectionAccuracy,
    extinguishingSeqAccuracy: seqEval.accuracyPercent,
    scenarioAccuracy,
    assessmentAccuracy,
    incorrectItems,
    recommendedTopics: Array.from(topicSet),
  };
}
