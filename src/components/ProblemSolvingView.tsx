import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { ENGINEERING_PROBLEMS } from '../data/curriculum';
import { aeroAudio } from '../lib/audio';
import { DifficultyLevel, EngineeringProblem, ProblemAttempt } from '../types/aerolearn';
import {
  AERO_MOTION,
  AeroAnimatedNumber,
  AeroButton,
  AeroCelebrationBurst,
  AeroEmptyState,
  AeroInput,
  AeroMetadataLine,
  AeroPageHeader,
  AeroPanel,
  AeroReveal,
  AeroSelect,
  AeroTabs,
} from './ui';

interface ProblemSolvingViewProps {
  problemAttempts: ProblemAttempt[];
  initialCategory?: string;
  onRecordAttempt: (attempt: Omit<ProblemAttempt, 'id' | 'userId' | 'createdAt'>) => void;
}

export const PROBLEM_CATEGORIES = [
  'All',
  'Basic Mathematics',
  'Engineering Mathematics',
  'Aircraft Weight and Balance',
  'Pressure and Temperature',
  'Fluid Mechanics',
  'Thermodynamics',
  'Electrical Calculations',
  'Gas Turbine Performance',
  'Mechanical Principles',
  'Unit Conversion',
];

export function resolveProblemCategoryFilter(inputCategory?: string): string {
  const raw = (inputCategory || '').trim();
  if (!raw || raw.toLowerCase() === 'all') return 'All';

  const exact = PROBLEM_CATEGORIES.find(
    (cat) => cat.toLowerCase() === raw.toLowerCase()
  );
  if (exact) return exact;

  const lower = raw.toLowerCase();
  if (
    /gas turbine|propulsion|jet|turbofan|turbojet|turboprop|turboshaft|compressor|combustor|nozzle|thrust|brayton|egt|spool|apu|bypass/.test(
      lower
    )
  ) {
    return 'Gas Turbine Performance';
  }
  if (/electrical|avionics|400\s*hz|generator|ohm|circuit|bus|reactance|impedance|voltage|current/.test(lower)) {
    return 'Electrical Calculations';
  }
  if (/thermo|enthalpy|entropy|heat|carnot|otto|specific heat|joule/.test(lower)) {
    return 'Thermodynamics';
  }
  if (/fluid|bernoulli|venturi|mach|airflow|dynamic pressure|continuity|mass flow/.test(lower)) {
    return 'Fluid Mechanics';
  }
  if (/weight|balance|cg|center of gravity|centre of gravity|moment|datum|structure|arm|station/.test(lower)) {
    return 'Aircraft Weight and Balance';
  }
  if (/pressure|temperature|isa|altitude|barometric|kelvin|boyle|charles/.test(lower)) {
    return 'Pressure and Temperature';
  }
  if (/unit|conversion|knot|psi|pascal|fahrenheit|rankine/.test(lower)) {
    return 'Unit Conversion';
  }
  if (/engineering math|calculus|trigonometry|logarithm|vector/.test(lower)) {
    return 'Engineering Mathematics';
  }
  if (/basic math|ratio|percentage|fraction|algebra/.test(lower)) {
    return 'Basic Mathematics';
  }
  if (
    /mechanical|maintenance|inspection|piston|torque|fod|corrosion|oil|lubrication|ignition|fire|human factors|safety|gear|lever/.test(
      lower
    )
  ) {
    return 'Mechanical Principles';
  }

  return 'All';
}

export const ProblemSolvingView: React.FC<ProblemSolvingViewProps> = ({
  problemAttempts,
  initialCategory = 'All',
  onRecordAttempt,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [categoryFilter, setCategoryFilter] = useState<string>(() =>
    resolveProblemCategoryFilter(initialCategory)
  );

  useEffect(() => {
    setCategoryFilter(resolveProblemCategoryFilter(initialCategory));
  }, [initialCategory]);
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [selectedProblemId, setSelectedProblemId] = useState<string>(ENGINEERING_PROBLEMS[0].id);
  const [answerInput, setAnswerInput] = useState('');
  const [showSolution, setShowSolution] = useState(false);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; message: string } | null>(null);
  const [celebrateKey, setCelebrateKey] = useState(0);

  const filteredProblems = useMemo(() => {
    const normalizedFilter = categoryFilter.trim().toLowerCase();
    return ENGINEERING_PROBLEMS.filter((p) => {
      const catOk =
        categoryFilter === 'All' ||
        p.category.trim().toLowerCase() === normalizedFilter;
      const diffOk = difficultyFilter === 'All' || p.difficulty === difficultyFilter;
      return catOk && diffOk;
    });
  }, [categoryFilter, difficultyFilter]);

  const activeProblem: EngineeringProblem | null = useMemo(
    () =>
      filteredProblems.find((p) => p.id === selectedProblemId) ||
      filteredProblems[0] ||
      null,
    [filteredProblems, selectedProblemId]
  );

  useEffect(() => {
    const stillVisible = filteredProblems.some((p) => p.id === selectedProblemId);
    if (!stillVisible) {
      setSelectedProblemId(filteredProblems[0]?.id ?? '');
      setAnswerInput('');
      setShowSolution(false);
      setFeedback(null);
    }
  }, [filteredProblems, selectedProblemId]);

  const solvedProblemIds = useMemo(
    () => new Set(problemAttempts.filter((a) => a.isCorrect).map((a) => a.problemId)),
    [problemAttempts]
  );
  const attemptedProblemIds = useMemo(
    () => new Set(problemAttempts.map((a) => a.problemId)),
    [problemAttempts]
  );
  const solvedCount = solvedProblemIds.size;
  const accuracyPct =
    attemptedProblemIds.size > 0
      ? Math.min(100, Math.round((solvedCount / attemptedProblemIds.size) * 100))
      : 0;
  const isActiveProblemSolved = activeProblem ? solvedProblemIds.has(activeProblem.id) : false;

  const handleSelectProblem = (prob: EngineeringProblem) => {
    aeroAudio.playUiSound('card');
    setSelectedProblemId(prob.id);
    setAnswerInput('');
    setShowSolution(false);
    setFeedback(null);
  };

  const handleSubmitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProblem) return;
    const numericVal = parseFloat(answerInput.replace(/,/g, '').trim());
    if (Number.isNaN(numericVal)) {
      aeroAudio.playUiSound('error');
      setFeedback({
        isCorrect: false,
        message: 'Please enter a valid numeric value.',
      });
      return;
    }

    const diff = Math.abs(numericVal - activeProblem.numericAnswer);
    const isCorrect = diff <= activeProblem.tolerance;

    if (isCorrect) {
      setCelebrateKey((k) => k + 1);
      aeroAudio.playUiSound('quizCorrect');
    } else {
      aeroAudio.playUiSound('quizWrong');
    }

    if (isActiveProblemSolved) {
      setFeedback({
        isCorrect,
        message: isCorrect
          ? `Correct! Verified in Practice Mode (${numericVal} ${activeProblem.unit} matches ${activeProblem.numericAnswer} ${activeProblem.unit}). +45 XP already claimed for this problem.`
          : `Practice check: your entry (${numericVal} ${activeProblem.unit}) differs from the expected value. Review the solution below.`,
      });
      return;
    }

    setFeedback({
      isCorrect,
      message: isCorrect
        ? `Correct! ${numericVal} ${activeProblem.unit} is within tolerance of ${activeProblem.numericAnswer} ${activeProblem.unit}. (+45 XP)`
        : `Not quite. Your entry (${numericVal} ${activeProblem.unit}) differs from the expected value. Review the formula or step-by-step solution.`,
    });

    onRecordAttempt({
      problemId: activeProblem.id,
      category: activeProblem.category,
      difficulty: activeProblem.difficulty,
      isCorrect,
      submittedAnswer: String(numericVal),
    });
  };

  return (
    <div className="aero-section-stack">
      <AeroCelebrationBurst triggerKey={celebrateKey} />
      {/* Header */}
      <AeroPageHeader
        theme="activities"
        eyebrow="APPLIED AEROSPACE CALCULATIONS"
        title="Engineering Problem Solving Lab"
        description="Practise weight & balance, gas turbine thermodynamics, fluid mechanics, and 400 Hz electrical calculations."
        actions={
          <AeroPanel padding="compact" className="flex items-center gap-4 text-xs !py-2.5">
            <div>
              <span className="text-[var(--aero-text-muted)]">Attempts:</span>{' '}
              <span className="font-mono tabular-nums font-semibold text-[var(--aero-text-primary)]">
                <AeroAnimatedNumber value={problemAttempts.length} />
              </span>
            </div>
            <span aria-hidden="true" className="text-[var(--aero-border-strong)]">|</span>
            <div>
              <span className="text-[var(--aero-text-muted)]">Solved:</span>{' '}
              <span className="font-mono tabular-nums font-semibold text-[var(--aero-success-text)]">
                <AeroAnimatedNumber value={solvedCount} />
              </span>
            </div>
            <span aria-hidden="true" className="text-[var(--aero-border-strong)]">|</span>
            <div>
              <span className="text-[var(--aero-text-muted)]">Accuracy:</span>{' '}
              <span className="font-mono tabular-nums font-semibold text-[var(--aero-accent-text)]">
                <AeroAnimatedNumber value={accuracyPct} format={(n) => `${Math.round(n)}%`} />
              </span>
            </div>
          </AeroPanel>
        }
      />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <AeroSelect
          aria-label="Filter by engineering category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="sm:w-72 text-xs"
        >
          {PROBLEM_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All 10 Engineering Categories' : c}
            </option>
          ))}
        </AeroSelect>

        <AeroTabs
          ariaLabel="Filter by difficulty"
          value={difficultyFilter}
          onChange={setDifficultyFilter}
          items={[
            { id: 'All', label: 'All' },
            { id: 'Beginner', label: 'Beginner' },
            { id: 'Intermediate', label: 'Intermediate' },
            { id: 'Advanced', label: 'Advanced' },
          ]}
        />
      </div>

      {/* Main Split: Problem List + Workspace */}
      {filteredProblems.length === 0 || !activeProblem ? (
        <AeroEmptyState
          icon={<SlidersHorizontal className="w-6 h-6" />}
          title="No problems match the selected filters"
          description={`No engineering calculation drills found for "${categoryFilter}" at "${difficultyFilter}" difficulty.`}
          action={
            <AeroButton
              variant="secondary"
              size="sm"
              onClick={() => {
                setCategoryFilter('All');
                setDifficultyFilter('All');
              }}
            >
              Reset Problem Filters
            </AeroButton>
          }
        />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-4 space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
          {filteredProblems.map((prob) => {
            const isSelected = prob.id === activeProblem.id;
            const solved = problemAttempts.some((a) => a.problemId === prob.id && a.isCorrect);
            return (
              <button
                key={prob.id}
                type="button"
                onClick={() => handleSelectProblem(prob)}
                className={`w-full text-left p-3.5 rounded-[var(--aero-radius-xl)] border aero-transition aero-focus-ring cursor-pointer ${
                  isSelected
                    ? 'bg-[image:var(--aero-gradient-navy)] text-white border-[#1E3352] dark:border-[#38BDF8] shadow-[var(--aero-shadow-md)]'
                    : 'bg-[var(--aero-surface)] text-[var(--aero-text-primary)] border-[var(--aero-border)] hover:border-[var(--aero-secondary)] shadow-[var(--aero-shadow-sm)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={isSelected ? 'text-sky-300 font-medium' : 'text-[var(--aero-accent-text)] font-medium'}>
                    {prob.category}
                  </span>
                  <span className={isSelected ? 'text-slate-300' : 'text-[var(--aero-text-muted)]'}>
                    {prob.difficulty}
                  </span>
                </div>
                <div className="text-sm font-semibold mt-1 flex items-center justify-between gap-2">
                  <span className="truncate">{prob.title}</span>
                  {solved && (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${isSelected ? 'text-emerald-300' : 'text-[var(--aero-success)]'}`}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Center/Right Problem Workspace */}
        <div className="lg:col-span-8 space-y-6">
          <AeroPanel padding="spacious" className="space-y-5">
            <motion.div
              key={activeProblem.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: AERO_MOTION.easings.settle }}
              className="space-y-5"
            >
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--aero-border)]">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <AeroMetadataLine
                    items={[
                      <span key="cat" className="text-[var(--aero-accent-text)] font-medium">
                        {activeProblem.category}
                      </span>,
                      activeProblem.difficulty,
                    ]}
                  />
                  {isActiveProblemSolved && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[var(--aero-radius-sm)] bg-[var(--aero-success-soft)] border border-[var(--aero-success-border)] text-[11px] font-mono tabular-nums font-semibold text-[var(--aero-success-text)]">
                      Solved · +45 XP Claimed
                    </span>
                  )}
                </div>
                <h2 className="aero-page-title text-[var(--aero-text-primary)]">
                  {activeProblem.title}
                </h2>
              </div>
              <AeroButton
                variant="secondary"
                size="sm"
                onClick={() => setShowSolution((s) => !s)}
                leftIcon={showSolution ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              >
                {showSolution ? 'Hide Solution' : 'Show Solution'}
              </AeroButton>
            </div>

            <p className="text-sm text-[var(--aero-text-secondary)] leading-relaxed">
              {activeProblem.statement}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AeroPanel variant="subtle" padding="compact" className="space-y-1.5">
                <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                  Given Information
                </div>
                {activeProblem.givenInfo.map((g) => (
                  <div key={g} className="text-xs font-mono tabular-nums text-[var(--aero-text-secondary)]">
                    • {g}
                  </div>
                ))}
              </AeroPanel>
              <AeroPanel variant="subtle" padding="compact" className="space-y-2">
                <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                  Required Calculation
                </div>
                <p className="text-xs text-[var(--aero-text-secondary)]">
                  {activeProblem.requiredCalc}
                </p>
                <div className="p-2.5 rounded-[var(--aero-radius-md)] bg-[#0B192C] dark:bg-[#06101E] border border-[#1E3352] dark:border-[#2C4870] text-sky-200 font-mono text-xs">
                  {activeProblem.formula}
                </div>
              </AeroPanel>
            </div>

            {/* Answer Form */}
            <form onSubmit={handleSubmitAnswer} className="flex flex-col sm:flex-row gap-3 pt-1">
              <div className="flex-1">
                <AeroInput
                  type="text"
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder={`Enter numeric answer (${activeProblem.unit})`}
                  unit={activeProblem.unit}
                />
              </div>
              <AeroButton type="submit" variant="accent" size="md">
                Verify Answer
              </AeroButton>
            </form>

            <AeroReveal show={!!feedback}>
              {feedback && (
                <div
                  role="status"
                  className={`p-3.5 rounded-[var(--aero-radius-lg)] border text-xs flex items-start gap-2.5 ${
                    feedback.isCorrect
                      ? 'bg-[var(--aero-success-soft)] border-[var(--aero-success-border)] text-[var(--aero-success-text)]'
                      : 'bg-[var(--aero-error-soft)] border-[var(--aero-error-border)] text-[var(--aero-error-text)]'
                  }`}
                >
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}
            </AeroReveal>

            <AeroReveal show={showSolution}>
              <AeroPanel variant="subtle" padding="compact" className="space-y-2.5">
                <div className="text-xs font-semibold text-[var(--aero-text-primary)]">
                  Step-by-Step Solution
                </div>
                <ol className="space-y-1.5 list-decimal list-inside text-xs text-[var(--aero-text-secondary)] font-mono">
                  {activeProblem.steps.map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ol>
                <div className="pt-2.5 border-t border-[var(--aero-border)] text-xs text-[var(--aero-text-secondary)]">
                  <span className="font-semibold text-[var(--aero-text-primary)]">Final Answer:</span>{' '}
                  <span className="font-mono tabular-nums font-semibold text-[var(--aero-accent-text)]">
                    {activeProblem.numericAnswer} {activeProblem.unit}
                  </span>{' '}
                  — {activeProblem.explanation}
                </div>
              </AeroPanel>
            </AeroReveal>
            </motion.div>
          </AeroPanel>
        </div>
      </div>
      )}
    </div>
  );
};
