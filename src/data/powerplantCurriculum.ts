import {
  InspectionReport,
  PowerplantGameId,
  PowerplantLevelNumber,
  PowerplantLevelProgressRecord,
  PowerplantLevelSpec,
  PowerplantProgressionProfile,
  ProblemAttempt,
  QuizAttempt,
} from '../types/aerolearn';
import { PowerplantGameRecord } from '../types/gamification';
import { ENGINE_MODELS, QUIZ_SETS } from './curriculum';

/**
 * Approved 7-Level Aircraft Powerplant Curriculum Spine (Phase 1).
 * Connects existing chapters, Engine Lab assemblies, Repair Bay defects,
 * Inspection Lab borescope drills, Engineering Calculations, Quiz Sets,
 * and Aircraft Hangar models without fabricating unbuilt mini-games or 3D APUs.
 */
export const POWERPLANT_LEVELS: readonly PowerplantLevelSpec[] = [
  {
    level: 1,
    id: 'pp-level-1',
    code: 'LEVEL 01',
    title: 'Fundamentals',
    shortTitle: 'Brayton Cycle & Gas Path Physics',
    gameTitle: 'Cycle Builder',
    gameConcept: 'Interactive Intake -> Compression -> Combustion -> Turbine -> Exhaust & P-V Brayton Cycle Sequencer',
    gameStatus: 'available',
    comingInPhase: 'Phase 2',
    ataChapters: ['ATA 71 / 72 — Turbine Fundamentals'],
    summary:
      'Master how continuous air mass flow moves through intake, compression, combustion, turbine, and exhaust stations while pressure, temperature, and velocity transform across the Brayton cycle.',
    learningFocus: [
      'Intake',
      'Compression',
      'Combustion',
      'Turbine',
      'Exhaust',
      'P-V Diagram',
      'Brayton Cycle',
      'Pressure, temperature and velocity changes',
    ],
    objectives: [
      'Sequence the five core gas-turbine stations in thermodynamic order.',
      'Explain constant-pressure heat addition and adiabatic work extraction on a P-V diagram.',
      'Predict pressure, temperature, and velocity shifts across divergent and convergent ducts.',
    ],
    modules: {
      chapterIds: ['ch-01'],
      recommendedChapterId: 'ch-01',
      engineLabIds: ['cfm56-7b', 'olympus-593'],
      repairEngineTypes: ['turbofan', 'turbojet'],
      inspectionScenarioIds: ['insp-compressor-cd'],
      problemCategories: ['Thermodynamics', 'Fluid Mechanics', 'Pressure and Temperature'],
      problemIds: ['prob-01', 'prob-03', 'prob-05', 'prob-06'],
      quizSetIds: ['quiz-gas-turbine'],
      hangarAircraftIds: ['boeing-737', 'lockheed-f16'],
      hasVariableLabLink: true,
      variableLabNote: 'Adjust N1, Altitude, BPR, and OPR live on the Dashboard Turbofan Telemetry Variable Lab.',
    },
  },
  {
    level: 2,
    id: 'pp-level-2',
    code: 'LEVEL 02',
    title: 'Engine Sections',
    shortTitle: 'Cold & Hot Section Architecture',
    gameTitle: 'Build the Engine',
    gameConcept: 'Guided Inlet, Compressor, Combustor, Turbine & Exhaust Assembly + Start Sequence',
    gameStatus: 'available',
    comingInPhase: 'Phase 2',
    ataChapters: ['ATA 72 — Engine Sections'],
    summary:
      'Identify cold-section and hot-section modules, rotor-stator diffusion, annular combustor zones, single-crystal turbine cooling, and exhaust geometry.',
    learningFocus: [
      'Inlet',
      'Compressor',
      'Combustor',
      'Turbine',
      'Exhaust',
      'Engine component identification and functions',
      'Engine assembly and starting simulation',
    ],
    objectives: [
      'Locate and explain the function of Inlet, Compressor, Combustor, Turbine, and Exhaust sections.',
      'Differentiate N1 fan/LPT and N2 HPC/HPT twin-spool mechanical coupling.',
      'Inspect exploded 3D engine sub-assemblies and identify wear zones.',
    ],
    modules: {
      chapterIds: ['ch-02', 'ch-03', 'ch-04'],
      recommendedChapterId: 'ch-02',
      engineLabIds: ['cfm56-7b', 'ge90-115b', 'trent-700', 'pw1000g'],
      repairEngineTypes: ['turbofan', 'turbojet'],
      inspectionScenarioIds: ['insp-compressor-cd', 'insp-fan-b'],
      problemCategories: ['Gas Turbine Performance'],
      problemIds: ['prob-01', 'prob-03'],
      quizSetIds: ['quiz-gas-turbine', 'exam-ame-final'],
      hangarAircraftIds: ['boeing-777', 'airbus-a350', 'boeing-fa18'],
    },
  },
  {
    level: 3,
    id: 'pp-level-3',
    code: 'LEVEL 03',
    title: 'Oil and Fuel',
    shortTitle: 'Dry-Sump Lubrication & Fuel Flow',
    gameTitle: 'Oil Journey',
    gameConcept: 'Interactive Dry-Sump Oil Circuit, Bearing Cooling, Scavenge & FCOC Path Flow Mission',
    gameStatus: 'available',
    comingInPhase: 'Phase 3',
    ataChapters: ['ATA 73 — Fuel System', 'ATA 79 — Lubrication'],
    summary:
      'Follow engine oil from tank and pressure pump through filter, shaft bearings, magnetic chip detectors, scavenge pumps, and the fuel-cooled oil cooler alongside turbine fuel basics.',
    learningFocus: [
      'Oil tank',
      'Oil pump',
      'Oil filter',
      'Bearings',
      'Scavenge system',
      'Oil cooler',
      'Lubrication flow',
      'Fuel system basics',
    ],
    objectives: [
      'Trace closed dry-sump pressure and scavenge oil loops across engine bearings.',
      'Explain how Fuel-Cooled Oil Coolers (FCOC) exchange heat between oil and Jet-A1 fuel.',
      'Diagnose filter bypass, scavenge pump sizing, and chip detector findings.',
    ],
    modules: {
      chapterIds: ['ch-09', 'ch-03'],
      recommendedChapterId: 'ch-09',
      engineLabIds: ['cfm56-7b', 't700'],
      repairEngineTypes: ['turbofan'],
      inspectionScenarioIds: ['insp-visual-a'],
      problemCategories: ['Fluid Mechanics', 'Unit Conversion'],
      problemIds: ['prob-05', 'prob-08'],
      quizSetIds: ['quiz-gas-turbine'],
      hangarAircraftIds: ['airbus-a320', 'boeing-787'],
    },
  },
  {
    level: 4,
    id: 'pp-level-4',
    code: 'LEVEL 04',
    title: 'Air, Starting and Indication',
    shortTitle: 'Starting Sequence & EICAS Diagnostics',
    gameTitle: 'Start-Up Simulator',
    gameConcept: 'Cockpit Engine Start Switch, Ignition, Fuel Intro, N1/N2/EGT Monitoring & Hot/Hung Start Recovery',
    gameStatus: 'available',
    comingInPhase: 'Phase 4',
    ataChapters: ['ATA 75 — Air / Bleed', 'ATA 77 — Engine Indication', 'ATA 80 — Starting'],
    summary:
      'Execute safe pneumatic starting sequences, interpret N1, N2, EGT, EPR, oil pressure and oil temperature gauges, manage bleed air, and react to Hot Start and Hung Start malfunctions.',
    learningFocus: [
      'Starting sequence',
      'Starting switch',
      'Ignition',
      'Fuel introduction',
      'N1',
      'N2',
      'EGT',
      'EPR',
      'Oil pressure',
      'Oil temperature',
      'Bleed air system',
      'Hot start',
      'Hung start',
    ],
    objectives: [
      'Order pneumatic motoring, ignition energization, fuel introduction, and starter cutout.',
      'Differentiate Hot Start vs Hung Start behavior on N2 and EGT gauges.',
      'Explain EPR thrust indication and pneumatic bleed air extraction.',
    ],
    modules: {
      chapterIds: ['ch-10', 'ch-06'],
      recommendedChapterId: 'ch-10',
      engineLabIds: ['cfm56-7b', 'olympus-593'],
      repairEngineTypes: ['turbojet', 'turbofan'],
      inspectionScenarioIds: ['insp-visual-a'],
      problemCategories: ['Gas Turbine Performance', 'Pressure and Temperature', 'Electrical Calculations'],
      problemIds: ['prob-04', 'prob-06'],
      quizSetIds: ['exam-ame-final', 'quiz-electrical-wb'],
      hangarAircraftIds: ['boeing-737', 'boeing-fa18'],
      hasVariableLabLink: true,
      variableLabNote: 'Test N1 throttle vs EGT temperature response inside the Dashboard Variable Lab.',
    },
  },
  {
    level: 5,
    id: 'pp-level-5',
    code: 'LEVEL 05',
    title: 'Engine Types and APU',
    shortTitle: 'Turbine Families & APU Autonomy',
    gameTitle: 'Engine Type Sorter',
    gameConcept: 'Aircraft-to-Powerplant Matching, APU Bleed & Ground Electrical Power Dispatch Challenge',
    gameStatus: 'available',
    comingInPhase: 'Phase 3',
    ataChapters: ['ATA 49 — Airborne Auxiliary Power', 'ATA 72 — Turbine Architectures'],
    summary:
      'Compare Turbofan, Turbojet, Turboprop, and Turboshaft configurations alongside Auxiliary Power Unit (APU) pneumatic bleed air and ground 400 Hz electrical generation.',
    learningFocus: [
      'Turbofan',
      'Turbojet',
      'Turboprop',
      'Turboshaft',
      'APU',
      'Bleed air',
      'Ground electrical power',
      'Engine differences and aircraft applications',
    ],
    objectives: [
      'Distinguish propulsive thrust vs shaft power architectures across airframes.',
      'Explain how tailcone APUs deliver 115V 400 Hz power and high-flow pneumatic bleed air.',
      'Select matching powerplants for commercial airliners, supersonic fighters, commuter turboprops, and helicopters.',
    ],
    modules: {
      chapterIds: ['ch-11', 'ch-02'],
      recommendedChapterId: 'ch-11',
      engineLabIds: ['cfm56-7b', 'olympus-593', 'pt6a', 't700'],
      repairEngineTypes: ['turbofan', 'turbojet', 'turboprop', 'turboshaft'],
      inspectionScenarioIds: ['insp-compressor-cd'],
      problemCategories: ['Gas Turbine Performance', 'Engineering Mathematics'],
      problemIds: ['prob-01', 'prob-10'],
      quizSetIds: ['quiz-gas-turbine', 'quiz-electrical-wb', 'exam-ame-final'],
      hangarAircraftIds: ['boeing-737', 'lockheed-c130', 'beechcraft-king-air', 'airbus-h125', 'bell-206'],
    },
  },
  {
    level: 6,
    id: 'pp-level-6',
    code: 'LEVEL 06',
    title: 'Installation and Fire',
    shortTitle: 'Nacelle Mounts, Reversers & Fire Suppression',
    gameTitle: 'Fire Emergency Mission',
    gameConcept: 'Nacelle Overheat/Fire Bell Triage, Fire Handle Isolation & Dual Halon Fire Bottle Workflow',
    gameStatus: 'available',
    comingInPhase: 'Phase 4',
    ataChapters: ['ATA 26 — Fire Protection', 'ATA 71 — Powerplant Installation', 'ATA 78 — Thrust Reverser'],
    summary:
      'Understand structural engine mounts, cowling maintenance access, thrust reverser operation and lockout safety, dual-loop overheat/fire detection, fire bell alerts, and dual-bottle Halon suppression.',
    learningFocus: [
      'Engine mounts',
      'Cowling',
      'Thrust reverser',
      'Fire detection loops',
      'Fire bottles',
      'Overheat warning',
      'Fire bell / master warning',
      'Engine fire emergency workflow',
    ],
    objectives: [
      'Identify thrust, vertical, and torque load paths across pylon engine mounts.',
      'Apply mandatory Thrust Reverser Lockout Pin precautions before nacelle maintenance.',
      'Execute dual-loop fire warning confirmation, fluid/electrical isolation, and Bottle 1/2 discharge sequence.',
    ],
    modules: {
      chapterIds: ['ch-12', 'ch-08'],
      recommendedChapterId: 'ch-12',
      engineLabIds: ['ge90-115b', 'trent-700'],
      repairEngineTypes: ['turbofan', 'turboprop'],
      inspectionScenarioIds: ['insp-turbine-e', 'insp-visual-a'],
      problemCategories: ['Mechanical Principles'],
      problemIds: ['prob-07'],
      quizSetIds: ['quiz-inspection-fod', 'exam-ame-final'],
      hangarAircraftIds: ['boeing-747', 'airbus-a380', 'airbus-a330'],
    },
  },
  {
    level: 7,
    id: 'pp-level-7',
    code: 'LEVEL 07',
    title: 'Monitoring and Storage',
    shortTitle: 'Condition Monitoring, Borescope & Preservation',
    gameTitle: 'Fault Detective',
    gameConcept: 'Engine Trend Analysis, Vibration & EGT Margin Triage + Preservation/Depreservation Protocol',
    gameStatus: 'available',
    comingInPhase: 'Phase 5',
    ataChapters: ['ATA 71 / 10 — ECM, Preservation & Storage'],
    summary:
      'Diagnose engine deterioration using borescope imaging, rotor vibration spectrums, EGT margin and ECM trend monitoring, and execute short-term vs long-term inhibition and depreservation storage.',
    learningFocus: [
      'Engine monitoring',
      'Borescope inspection',
      'Vibrations',
      'EGT margin',
      'Trend monitoring',
      'Engine preservation',
      'Inhibition',
      'Depreservation',
      'Short-term vs long-term storage',
    ],
    objectives: [
      'Correlate declining EGT margin and rising N1/N2 vibration with compressor fouling or HPT distress.',
      'Interpret borescope FOD and thermal oxidation evidence against inspection criteria.',
      'Contrast short-term desiccant/cover preservation with long-term oil/fuel inhibition and depreservation run-up.',
    ],
    modules: {
      chapterIds: ['ch-13', 'ch-04', 'ch-08'],
      recommendedChapterId: 'ch-13',
      engineLabIds: ['ge90-115b', 'pw1000g'],
      repairEngineTypes: ['turbofan', 'turboshaft'],
      inspectionScenarioIds: ['insp-fan-b', 'insp-turbine-e', 'insp-compressor-cd'],
      problemCategories: ['Gas Turbine Performance'],
      problemIds: ['prob-01', 'prob-03'],
      quizSetIds: ['quiz-ecm-preservation', 'quiz-inspection-fod', 'exam-ame-final'],
      hangarAircraftIds: ['boeing-777', 'airbus-a350'],
      hasVariableLabLink: true,
      variableLabNote: 'Test N1 throttle vs EGT temperature response inside the Dashboard Variable Lab.',
    },
    syllabusCoverageNote:
      'Connected to Chapter 13 (Condition Monitoring, Fault Diagnosis & Preservation), Chapter 04 (Hot-Section Metallurgy), Chapter 08 (NDT/Human Factors), the Engine Inspection Lab, and Level 07 Fault Detective.',
  },
];

export function getPowerplantLevelByNumber(
  level: PowerplantLevelNumber
): PowerplantLevelSpec | undefined {
  return POWERPLANT_LEVELS.find((item) => item.level === level);
}

const LEVEL_TO_GAME_ID: Partial<Record<PowerplantLevelNumber, PowerplantGameId>> = {
  1: 'cycle-builder',
  2: 'build-the-engine',
  3: 'oil-journey',
  4: 'start-up-simulator',
  5: 'engine-type-sorter',
  6: 'fire-emergency-mission',
  7: 'fault-detective',
};

/**
 * Curriculum progression evaluator derived strictly from existing persisted student records
 * (`completedChapters`, `quizAttempts`, `problemAttempts`, `inspectionReports`) plus verified
 * interactive Powerplant game completion records when available.
 * Never mutates XP or marks a level completed merely for opening the Hub or launching a game.
 */
export function evaluatePowerplantProgression(params: {
  completedChapters: string[];
  quizAttempts: QuizAttempt[];
  problemAttempts: ProblemAttempt[];
  inspectionReports: InspectionReport[];
  powerplantGameRecords?: Partial<Record<PowerplantGameId, PowerplantGameRecord>>;
}): PowerplantProgressionProfile {
  const completedSet = new Set(params.completedChapters);

  const levels: PowerplantLevelProgressRecord[] = POWERPLANT_LEVELS.map((spec) => {
    const requiredChapters = spec.modules.chapterIds;
    const completedChapterCount = requiredChapters.filter((id) => completedSet.has(id)).length;
    const theoryCompleted =
      requiredChapters.length > 0 && completedSet.has(spec.modules.recommendedChapterId);

    const matchingProblems = params.problemAttempts.filter((attempt) =>
      spec.modules.problemIds.includes(attempt.problemId)
    );
    const matchingInspections = params.inspectionReports.filter((report) => {
      const lowerEngine = report.engineModel.toLowerCase();
      return (
        spec.modules.engineLabIds.some((id) =>
          lowerEngine.includes(
            ENGINE_MODELS.find((m) => m.id === id)?.name.toLowerCase().split(' ')[0] || '___'
          )
        ) ||
        (spec.modules.inspectionScenarioIds.length > 0 && lowerEngine.includes('inspection'))
      );
    });

    const practiceActivityCount = matchingProblems.length + matchingInspections.length;

    const matchingQuizzes = params.quizAttempts.filter(
      (attempt) =>
        spec.modules.quizSetIds.includes(attempt.quizId) ||
        QUIZ_SETS.some(
          (q) =>
            spec.modules.quizSetIds.includes(q.id) &&
            q.category.toLowerCase() === attempt.category.toLowerCase()
        )
    );

    const assessmentAttemptsCount = matchingQuizzes.length;
    const bestAssessmentPercentage =
      assessmentAttemptsCount > 0
        ? Math.max(...matchingQuizzes.map((a) => a.percentage))
        : null;

    const hasPassingAssessment =
      bestAssessmentPercentage !== null && bestAssessmentPercentage >= 60;

    const mappedGameId = LEVEL_TO_GAME_ID[spec.level];
    const gameRecord = mappedGameId ? params.powerplantGameRecords?.[mappedGameId] : undefined;
    const gameCompleted = Boolean(gameRecord?.completed);
    const earnedGameXp = gameRecord?.completed && gameRecord?.rewardClaimed ? gameRecord.awardedXp : 0;
    const gameAttemptsCount = gameRecord?.attempts ?? 0;
    const gameBestScore = gameRecord && gameRecord.attempts > 0 ? gameRecord.bestScore : null;

    const status =
      (theoryCompleted && hasPassingAssessment) || (theoryCompleted && gameCompleted)
        ? 'completed'
        : completedChapterCount > 0 ||
            practiceActivityCount > 0 ||
            assessmentAttemptsCount > 0 ||
            gameAttemptsCount > 0
          ? 'in_progress'
          : 'not_started';

    // Preserve readiness weighting (40% chapters, 30% practice/game, 30% assessment/game mastery)
    const chapterRatio =
      requiredChapters.length > 0 ? completedChapterCount / requiredChapters.length : 0;
    const practiceRatio = Math.min(1, (practiceActivityCount + (gameCompleted ? 1 : 0)) / 1);
    const assessmentRatio = hasPassingAssessment || gameCompleted
      ? 1
      : bestAssessmentPercentage !== null
        ? Math.min(0.8, bestAssessmentPercentage / 100)
        : gameBestScore !== null
          ? Math.min(0.8, gameBestScore / 100)
          : 0;
    const completionPercent = Math.round(
      chapterRatio * 40 + practiceRatio * 30 + assessmentRatio * 30
    );

    return {
      level: spec.level,
      levelId: spec.id,
      status,
      theoryCompleted,
      completedChapterCount,
      requiredChapterCount: requiredChapters.length,
      practiceActivityCount,
      assessmentAttemptsCount,
      bestAssessmentPercentage,
      gameStatus: spec.gameStatus,
      gameCompleted,
      earnedGameXp,
      gameBestScore,
      gameAttemptsCount,
      gameFirstCompletedAt: gameRecord?.firstCompletedAt,
      gameLastPlayedAt: gameRecord?.lastPlayedAt,
      completionPercent,
    };
  });

  const levelsWithTheoryCompleted = levels.filter((l) => l.theoryCompleted).length;
  const levelsCompleted = levels.filter((l) => l.status === 'completed').length;
  const overallCompletionPercent = Math.round(
    levels.reduce((sum, l) => sum + l.completionPercent, 0) / levels.length
  );
  const firstIncomplete = levels.find((l) => l.status !== 'completed');

  return {
    version: 1,
    currentSuggestedLevel: firstIncomplete ? firstIncomplete.level : 7,
    overallCompletionPercent,
    levelsWithTheoryCompleted,
    levelsCompleted,
    levels,
  };
}
