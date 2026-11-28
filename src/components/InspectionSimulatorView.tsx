import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  ZoomIn,
  ZoomOut,
  FileText,
  Wrench,
} from 'lucide-react';
import { INSPECTION_SCENARIOS } from '../data/curriculum';
import {
  InspectionChecklistStatus,
  InspectionReport,
  InspectionScenario,
} from '../types/aerolearn';

interface InspectionSimulatorViewProps {
  studentName: string;
  reports: InspectionReport[];
  onSubmitReport: (report: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'>) => void;
  onOpenRepairBay?: () => void;
}

const STATUS_OPTIONS: InspectionChecklistStatus[] = [
  'Satisfactory',
  'Unsatisfactory',
  'Requires Further Inspection',
  'Not Applicable',
];

export const InspectionSimulatorView: React.FC<InspectionSimulatorViewProps> = ({
  studentName,
  reports,
  onSubmitReport,
  onOpenRepairBay,
}) => {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(INSPECTION_SCENARIOS[0].id);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [activeHotspotIdx, setActiveHotspotIdx] = useState<number | null>(0);
  const [checklistState, setChecklistState] = useState<
    Record<string, InspectionChecklistStatus>
  >({});
  const [selectedDefects, setSelectedDefects] = useState<string[]>([]);
  const [observations, setObservations] = useState<string>('');
  const [generatedReport, setGeneratedReport] = useState<Omit<
    InspectionReport,
    'id' | 'userId' | 'createdAt'
  > | null>(null);

  const activeScenario: InspectionScenario = useMemo(
    () =>
      INSPECTION_SCENARIOS.find((s) => s.id === selectedScenarioId) || INSPECTION_SCENARIOS[0],
    [selectedScenarioId]
  );

  const handleSelectScenario = (sc: InspectionScenario) => {
    setSelectedScenarioId(sc.id);
    setZoomLevel(1);
    setActiveHotspotIdx(0);
    setChecklistState({});
    setSelectedDefects([]);
    setObservations('');
    setGeneratedReport(null);
  };

  const toggleDefect = (defect: string) => {
    setSelectedDefects((prev) =>
      prev.includes(defect) ? prev.filter((d) => d !== defect) : [...prev, defect]
    );
  };

  const handleSubmitInspection = (e: React.FormEvent) => {
    e.preventDefault();
    let correctChecks = 0;
    activeScenario.checklist.forEach((item) => {
      if (checklistState[item.id] === item.expectedStatus) {
        correctChecks += 1;
      }
    });

    const checklistScore =
      (correctChecks / Math.max(activeScenario.checklist.length, 1)) * 70;
    const defectMatches = activeScenario.expectedDefects.filter((d) =>
      selectedDefects.includes(d)
    ).length;
    const defectScore =
      (defectMatches / Math.max(activeScenario.expectedDefects.length, 1)) * 30;

    const marksAwarded = Math.round(checklistScore + defectScore);
    const overallAssessment =
      marksAwarded >= 85
        ? 'Thorough Simulated Finding Accuracy'
        : marksAwarded >= 60
          ? 'Acceptable Training Inspection'
          : 'Needs Additional Borescope & Visual Practice';

    const reportPayload: Omit<InspectionReport, 'id' | 'userId' | 'createdAt'> = {
      studentName,
      engineModel: activeScenario.engineModel,
      category: activeScenario.category,
      marksAwarded,
      defectsIdentified: selectedDefects.length,
      totalItems: activeScenario.checklist.length,
      observations:
        observations.trim() ||
        'Simulated checklist completed without supplemental text remarks.',
      overallAssessment,
    };

    setGeneratedReport(reportPayload);
    onSubmitReport(reportPayload);
  };

  return (
    <div className="space-y-6">
      {/* Mandatory Aviation Safety Disclaimer */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <span className="font-semibold">Simulated Educational Exercise Only:</span> This aircraft engine inspection simulator is strictly for academic training. Never treat a simulated checklist or report as an approved maintenance release, airworthiness certification, or actual maintenance sign-off. Actual aircraft maintenance must always follow the current approved Aircraft Maintenance Manual (AMM) and authorised personnel procedures.
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Aircraft Engine Inspection Simulator
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Simulated Visual, Fan, Compressor, Combustion, Turbine, Exhaust, and Engine Systems checklists.
          </p>
        </div>
        {onOpenRepairBay && (
          <button
            type="button"
            onClick={onOpenRepairBay}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B192C] hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <Wrench className="w-4 h-4 text-amber-400" />
            Launch Playable 3D Repair Bay
          </button>
        )}
      </div>

      {/* Scenario Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {INSPECTION_SCENARIOS.map((sc) => {
          const isActive = sc.id === activeScenario.id;
          return (
            <button
              key={sc.id}
              onClick={() => handleSelectScenario(sc)}
              className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#0B192C] text-white border-[#0B192C]'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-sky-400'
              }`}
            >
              <div className={`text-[11px] ${isActive ? 'text-sky-300' : 'text-sky-700'}`}>
                {sc.code}
              </div>
              <div className="text-sm font-semibold mt-0.5 truncate">{sc.engineModel}</div>
              <div className={`text-xs mt-1 truncate ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                {sc.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split: Zoomable Inspection Image + Interactive Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Zoomable Image Stage */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-sky-700">{activeScenario.code}</div>
              <h2 className="text-base font-semibold text-slate-900">{activeScenario.title}</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono-num px-2 text-slate-700">{zoomLevel}x</span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))))}
                className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 h-80">
            <div
              className="w-full h-full transition-transform duration-200 ease-out origin-center relative"
              style={{ transform: `scale(${zoomLevel})` }}
            >
              <img
                src={activeScenario.image}
                alt={activeScenario.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              {activeScenario.focusAreas.map((fa, idx) => (
                <button
                  key={fa.label}
                  type="button"
                  onClick={() => setActiveHotspotIdx(idx)}
                  style={{ left: `${fa.xPct}%`, top: `${fa.yPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold cursor-pointer ${
                    activeHotspotIdx === idx
                      ? 'bg-amber-500 border-white text-slate-950'
                      : 'bg-sky-600/90 border-white text-white'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {activeHotspotIdx !== null && activeScenario.focusAreas[activeHotspotIdx] && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                <Search className="w-3.5 h-3.5 text-sky-600" />
                Zone {activeHotspotIdx + 1}: {activeScenario.focusAreas[activeHotspotIdx].label}
              </div>
              <p className="text-slate-600 mt-1">
                {activeScenario.focusAreas[activeHotspotIdx].note}
              </p>
            </div>
          )}

          <p className="text-xs text-slate-600">{activeScenario.summary}</p>
        </div>

        {/* Right: Inspection Checklist & Findings Form */}
        <form
          onSubmit={handleSubmitInspection}
          className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 space-y-5"
        >
          <h3 className="text-base font-semibold text-slate-900">
            Simulated Inspection Checklist
          </h3>

          <div className="space-y-3">
            {activeScenario.checklist.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-900">{item.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{item.guidance}</div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {STATUS_OPTIONS.map((st) => {
                    const selected = checklistState[item.id] === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() =>
                          setChecklistState((prev) => ({ ...prev, [item.id]: st }))
                        }
                        className={`px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#0B192C] text-white border-[#0B192C]'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Defect Selection */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-900">
              Identify Potential Defects Observed
            </div>
            <div className="space-y-1.5">
              {[
                ...activeScenario.expectedDefects,
                'No defect detected — full assembly serviceable',
              ].map((defect) => (
                <label
                  key={defect}
                  className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedDefects.includes(defect)}
                    onChange={() => toggleDefect(defect)}
                    className="accent-sky-600"
                  />
                  <span>{defect}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-900 mb-1.5">
              Inspection Observations
            </label>
            <textarea
              rows={3}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Document simulated findings, locations, and recommended next study/AMM reference step..."
              className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-sky-600"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium rounded-xl transition-colors cursor-pointer"
          >
            Generate Simulated Inspection Report
          </button>

          {generatedReport && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 text-xs">
              <div className="font-semibold text-emerald-950 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                Simulated Training Report Logged · Score {generatedReport.marksAwarded}%
              </div>
              <div className="text-emerald-900">
                Trainee: {generatedReport.studentName} · Engine: {generatedReport.engineModel} · Assessment: {generatedReport.overallAssessment}
              </div>
              <div className="text-[11px] text-emerald-800">
                Educational simulator record only — not valid for actual airworthiness release.
              </div>
            </div>
          )}
        </form>
      </div>

      {/* Logged Reports History */}
      {reports.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <FileText className="w-4 h-4 text-sky-600" />
            Simulated Inspection Logbook
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="p-3.5 rounded-xl border border-slate-200 text-xs space-y-1"
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>{rep.engineModel}</span>
                  <span className="font-mono-num text-sky-700">{rep.marksAwarded}%</span>
                </div>
                <div className="text-slate-500">
                  {rep.category} · {rep.overallAssessment}
                </div>
                <p className="text-slate-700 pt-1">{rep.observations}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
