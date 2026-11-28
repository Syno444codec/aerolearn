import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  RotateCcw,
} from 'lucide-react';
import { ENGINEERING_PROBLEMS } from '../data/curriculum';
import { DifficultyLevel, EngineeringProblem, ProblemAttempt } from '../types/aerolearn';

interface ProblemSolvingViewProps {
  problemAttempts: ProblemAttempt[];
  initialCategory?: string;
  onRecordAttempt: (attempt: Omit<ProblemAttempt, 'id' | 'userId' | 'createdAt'>) => void;
}

const PROBLEM_CATEGORIES = [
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

export const ProblemSolvingView: React.FC<ProblemSolvingViewProps> = ({
  problemAttempts,
  initialCategory = 'All',
  onRecordAttempt,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategory);
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [selectedProblemId, setSelectedProblemId] = useState<string>(ENGINEERING_PROBLEMS[0].id);
  const [answerInput, setAnswerInput] = useState('');
  const [showSolution, setShowSolution] = useState(false);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; message: string } | null>(null);

  // Interactive Engineering Calculator state
  const [calcExpr, setCalcExpr] = useState('');
  const [calcResult, setCalcResult] = useState<string>('0');

  const filteredProblems = useMemo(() => {
    return ENGINEERING_PROBLEMS.filter((p) => {
      const catOk =
        categoryFilter === 'All' ||
        p.category.toLowerCase().includes(categoryFilter.toLowerCase()) ||
        categoryFilter.toLowerCase().includes(p.category.toLowerCase().split(' ')[0]);
      const diffOk = difficultyFilter === 'All' || p.difficulty === difficultyFilter;
      return catOk && diffOk;
    });
  }, [categoryFilter, difficultyFilter]);

  const activeProblem: EngineeringProblem = useMemo(
    () =>
      filteredProblems.find((p) => p.id === selectedProblemId) ||
      filteredProblems[0] ||
      ENGINEERING_PROBLEMS[0],
    [filteredProblems, selectedProblemId]
  );

  const solvedCount = useMemo(
    () => problemAttempts.filter((a) => a.isCorrect).length,
    [problemAttempts]
  );
  const accuracyPct =
    problemAttempts.length > 0 ? Math.round((solvedCount / problemAttempts.length) * 100) : 0;

  const handleSelectProblem = (prob: EngineeringProblem) => {
    setSelectedProblemId(prob.id);
    setAnswerInput('');
    setShowSolution(false);
    setFeedback(null);
  };

  const handleSubmitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const numericVal = parseFloat(answerInput.replace(/,/g, '').trim());
    if (Number.isNaN(numericVal)) {
      setFeedback({
        isCorrect: false,
        message: 'Please enter a valid numeric value.',
      });
      return;
    }

    const diff = Math.abs(numericVal - activeProblem.numericAnswer);
    const isCorrect = diff <= activeProblem.tolerance;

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

  const evaluateCalc = (expr: string) => {
    try {
      const sanitized = expr
        .replace(/π/g, 'Math.PI')
        .replace(/pi/gi, 'Math.PI')
        .replace(/sqrt\(/gi, 'Math.sqrt(')
        .replace(/\^/g, '**');
      if (!/^[0-9+\-*/().\sMathPIsqrt*]+$/.test(sanitized)) {
        setCalcResult('Invalid syntax');
        return;
      }
      const val = Function(`"use strict"; return (${sanitized})`)();
      if (typeof val === 'number' && Number.isFinite(val)) {
        setCalcResult(Number(val.toFixed(4)).toString());
      } else {
        setCalcResult('Error');
      }
    } catch {
      setCalcResult('Error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Engineering Problem Solving Lab
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Practise weight &amp; balance, gas turbine thermodynamics, fluid mechanics, and 400 Hz electrical calculations.
          </p>
        </div>

        <div className="flex items-center gap-4 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs">
          <div>
            <span className="text-slate-500">Attempts:</span>{' '}
            <span className="font-mono-num font-semibold text-slate-900">
              {problemAttempts.length}
            </span>
          </div>
          <span aria-hidden="true" className="text-slate-300">|</span>
          <div>
            <span className="text-slate-500">Solved:</span>{' '}
            <span className="font-mono-num font-semibold text-emerald-700">{solvedCount}</span>
          </div>
          <span aria-hidden="true" className="text-slate-300">|</span>
          <div>
            <span className="text-slate-500">Accuracy:</span>{' '}
            <span className="font-mono-num font-semibold text-sky-700">{accuracyPct}%</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 max-w-xs"
        >
          {PROBLEM_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c === 'All' ? 'All 10 Engineering Categories' : c}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setDifficultyFilter(lvl)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                difficultyFilter === lvl
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Problem List + Workspace & Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredProblems.map((prob) => {
            const isSelected = prob.id === activeProblem.id;
            const solved = problemAttempts.some((a) => a.problemId === prob.id && a.isCorrect);
            return (
              <button
                key={prob.id}
                onClick={() => handleSelectProblem(prob)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#0B192C] text-white border-[#0B192C]'
                    : 'bg-white text-slate-900 border-slate-200 hover:border-sky-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] ${isSelected ? 'text-sky-300' : 'text-sky-700'}`}>
                    {prob.category}
                  </span>
                  <span className={`text-[11px] ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                    {prob.difficulty}
                  </span>
                </div>
                <div className="text-sm font-semibold mt-1 flex items-center justify-between gap-2">
                  <span className="truncate">{prob.title}</span>
                  {solved && (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${isSelected ? 'text-emerald-300' : 'text-emerald-600'}`}
                    />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Center/Right Problem Workspace + Calculator */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="text-xs text-sky-700 font-medium">
                  {activeProblem.category} · {activeProblem.difficulty}
                </div>
                <h2 className="text-xl font-display font-semibold text-slate-900 mt-0.5">
                  {activeProblem.title}
                </h2>
              </div>
              <button
                onClick={() => setShowSolution((s) => !s)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
              >
                {showSolution ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showSolution ? 'Hide Solution' : 'Show Solution'}
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{activeProblem.statement}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-xs font-semibold text-slate-900">Given Information</div>
                {activeProblem.givenInfo.map((g) => (
                  <div key={g} className="text-xs font-mono-num text-slate-700">
                    • {g}
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-slate-900">Required Calculation</div>
                <p className="text-xs text-slate-700">{activeProblem.requiredCalc}</p>
                <div className="p-2 rounded-lg bg-[#0B192C] text-sky-200 font-mono-num text-xs">
                  {activeProblem.formula}
                </div>
              </div>
            </div>

            {/* Answer Form */}
            <form onSubmit={handleSubmitAnswer} className="flex flex-col sm:flex-row gap-3 pt-1">
              <div className="flex-1 flex items-center border border-slate-300 rounded-xl overflow-hidden focus-within:border-sky-600">
                <input
                  type="text"
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder={`Enter numeric answer (${activeProblem.unit})`}
                  className="flex-1 px-4 py-2.5 text-sm font-mono-num focus:outline-none"
                />
                <span className="px-3.5 py-2.5 bg-slate-100 text-xs font-mono-num text-slate-600 border-l border-slate-200">
                  {activeProblem.unit}
                </span>
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-sky-600 text-white text-sm font-medium rounded-xl hover:bg-sky-700 transition-colors cursor-pointer shrink-0"
              >
                Verify Answer
              </button>
            </form>

            {feedback && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
                  feedback.isCorrect
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {feedback.isCorrect ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            {showSolution && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="text-xs font-semibold text-slate-900">Step-by-Step Solution</div>
                <ol className="space-y-1.5 list-decimal list-inside text-xs text-slate-700 font-mono-num">
                  {activeProblem.steps.map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ol>
                <div className="pt-2 border-t border-slate-200 text-xs text-slate-700">
                  <span className="font-semibold">Final Answer:</span>{' '}
                  <span className="font-mono-num font-semibold text-sky-800">
                    {activeProblem.numericAnswer} {activeProblem.unit}
                  </span>{' '}
                  — {activeProblem.explanation}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Engineering Calculator */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Calculator className="w-4 h-4 text-sky-600" />
                Engineering Scientific Calculator
              </div>
              <span className="text-xs text-slate-500">
                Supports +, -, *, /, ^, sqrt(), pi
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={calcExpr}
                onChange={(e) => setCalcExpr(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') evaluateCalc(calcExpr);
                }}
                placeholder="e.g. 288 * (16 ^ 0.2857)"
                className="flex-1 px-3.5 py-2 text-sm font-mono-num border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
              />
              <button
                type="button"
                onClick={() => evaluateCalc(calcExpr)}
                className="px-4 py-2 text-xs font-medium bg-[#0B192C] text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Compute
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalcExpr('');
                  setCalcResult('0');
                }}
                className="px-3 py-2 text-xs font-medium border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 cursor-pointer"
                title="Clear"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900 text-sky-300 rounded-lg font-mono-num text-sm">
              <span className="text-xs text-slate-400">Result</span>
              <button
                type="button"
                onClick={() => setAnswerInput(calcResult)}
                className="hover:underline cursor-pointer"
                title="Click to copy result into answer input"
              >
                {calcResult} (click to paste)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
