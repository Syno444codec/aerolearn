import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Highlighter,
  Search,
  ShieldAlert,
  BookOpen,
} from 'lucide-react';
import { Chapter } from '../types/aerolearn';
import { LEARNING_CATEGORIES } from '../data/curriculum';

interface ChapterNotesViewProps {
  chapters: Chapter[];
  activeChapterId: string;
  onSelectChapter: (id: string) => void;
  completedChapters: string[];
  bookmarkedNotes: string[];
  onToggleComplete: (chapterId: string) => void;
  onToggleBookmark: (chapterId: string) => void;
}

export const ChapterNotesView: React.FC<ChapterNotesViewProps> = ({
  chapters,
  activeChapterId,
  onSelectChapter,
  completedChapters,
  bookmarkedNotes,
  onToggleComplete,
  onToggleBookmark,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [highlightMode, setHighlightMode] = useState(false);
  const [noteTab, setNoteTab] = useState<'overview' | 'subchapters' | 'summary'>('subchapters');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({
    [activeChapterId]: true,
  });

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chapters.filter((ch) => {
      const catMatch = categoryFilter === 'All' || ch.category === categoryFilter;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.category.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        ch.subchapters.some(
          (s) =>
            s.title.toLowerCase().includes(q) || s.explanation.toLowerCase().includes(q)
        )
      );
    });
  }, [chapters, searchQuery, categoryFilter]);

  const activeChapter = useMemo(
    () => chapters.find((c) => c.id === activeChapterId) || filteredChapters[0] || chapters[0],
    [chapters, activeChapterId, filteredChapters]
  );

  const isCompleted = completedChapters.includes(activeChapter.id);
  const isBookmarked = bookmarkedNotes.includes(activeChapter.id);

  const toggleExpand = (id: string) => {
    setExpandedChapters((prev) => ({ ...prev, [id]: !prev[id] }));
    onSelectChapter(id);
  };

  const handleDownloadStudyPack = () => {
    const lines = [
      `AEROLEARN — Aircraft Engineering Academy`,
      `${activeChapter.number}: ${activeChapter.title}`,
      `Category: ${activeChapter.category}`,
      `--------------------------------------------------`,
      `LEARNING OBJECTIVES:`,
      ...activeChapter.objectives.map((o, i) => `${i + 1}. ${o}`),
      ``,
      `KEY DEFINITIONS:`,
      ...activeChapter.definitions.map((d) => `- ${d.term}: ${d.definition}`),
      ``,
      ...activeChapter.subchapters.flatMap((s) => [
        `## ${s.title}`,
        s.explanation,
        `Working Principle: ${s.workingPrinciple}`,
        s.formula ? `Formula: ${s.formula}` : '',
        `Maintenance Note: ${s.maintenanceNotes}`,
        ``,
      ]),
      `SUMMARY:`,
      activeChapter.summary,
      ``,
      `REVISION QUESTIONS:`,
      ...activeChapter.revisionQuestions.map((q, i) => `${i + 1}. ${q}`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeChapter.id}-study-notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">Chapter Notes</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Concise study guides, key formulas, and self-checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            onClick={() => setHighlightMode((h) => !h)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              highlightMode
                ? 'bg-amber-100 border-amber-400 text-amber-950'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Highlighter className="w-3.5 h-3.5" />
            {highlightMode ? 'Highlighted' : 'Highlight'}
          </button>
          <button
            onClick={handleDownloadStudyPack}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-[#0B192C] text-white hover:bg-slate-800 cursor-pointer"
          >
            Print PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Navigation Sidebar */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-3 no-print">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics or formulas..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-sky-600"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-slate-50 text-slate-700"
          >
            <option value="All">All Categories</option>
            {LEARNING_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="space-y-1.5 max-h-[560px] overflow-y-auto pr-1">
            {filteredChapters.map((ch) => {
              const expanded = !!expandedChapters[ch.id];
              const isActive = ch.id === activeChapter.id;
              const done = completedChapters.includes(ch.id);
              return (
                <div
                  key={ch.id}
                  className={`rounded-xl border transition-colors ${
                    isActive
                      ? 'border-sky-500 bg-sky-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <button
                    onClick={() => toggleExpand(ch.id)}
                    className="w-full text-left px-3 py-2.5 flex items-start justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-sky-700">
                        {ch.number} · <span className="text-slate-500">{ch.category}</span>
                      </div>
                      <div className="text-xs font-semibold text-slate-900 mt-0.5 leading-snug">
                        {ch.title}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
                      {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      {expanded ? (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Tabbed Reading Surface (Simplified, Zero Wall of Text) */}
        <article className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 lg:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="text-xs font-medium text-slate-500">
                <span className="text-sky-700 font-semibold">{activeChapter.number}</span> ·{' '}
                {activeChapter.category} · {activeChapter.estimatedMinutes} min
              </div>
              <h2 className="text-xl lg:text-2xl font-display font-semibold text-slate-900 mt-1">
                {activeChapter.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0 no-print">
              <button
                onClick={() => onToggleBookmark(activeChapter.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                  isBookmarked
                    ? 'bg-amber-50 border-amber-300 text-amber-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                {isBookmarked ? 'Saved' : 'Save'}
              </button>

              <button
                onClick={() => onToggleComplete(activeChapter.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  isCompleted
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-sky-600 text-white hover:bg-sky-700'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isCompleted ? 'Completed' : 'Complete (+120 XP)'}
              </button>
            </div>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-sky-700 shrink-0" />
            <span>
              {activeChapter.verifiedAgainstSyllabus
                ? 'Educational reference only · Verify physical aircraft work with approved AMM.'
                : 'Lecturer draft · Verify tolerances against approved AMM.'}
            </span>
          </div>

          {/* Section Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit no-print">
            <button
              type="button"
              onClick={() => setNoteTab('subchapters')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                noteTab === 'subchapters' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Core Notes ({activeChapter.subchapters.length})
            </button>
            <button
              type="button"
              onClick={() => setNoteTab('overview')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                noteTab === 'overview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Goals &amp; Terms ({activeChapter.definitions.length})
            </button>
            <button
              type="button"
              onClick={() => setNoteTab('summary')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                noteTab === 'summary' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Summary &amp; Check
            </button>
          </div>

          {noteTab === 'overview' && (
            <div className="space-y-5">
              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">Objectives</h3>
                <ul className="space-y-1.5">
                  {activeChapter.objectives.map((obj, idx) => (
                    <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                      <span className="font-mono-num text-sky-700 font-semibold">0{idx + 1}.</span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {activeChapter.diagramImage && (
                <figure className="rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
                  <img
                    src={activeChapter.diagramImage}
                    alt={activeChapter.diagramCaption || activeChapter.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto object-cover"
                  />
                  {activeChapter.diagramCaption && (
                    <figcaption className="px-4 py-2 text-xs text-slate-600 border-t border-slate-200">
                      {activeChapter.diagramCaption}
                    </figcaption>
                  )}
                </figure>
              )}

              {activeChapter.definitions.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeChapter.definitions.map((def) => (
                    <div
                      key={def.term}
                      className={`p-3 rounded-xl border border-slate-200 ${
                        highlightMode ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50/60'
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900">{def.term}</div>
                      <p className="text-xs text-slate-600 mt-1">{def.definition}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {noteTab === 'subchapters' && (
            <div className="space-y-4">
              {activeChapter.subchapters.map((sub) => (
                <section
                  id={sub.id}
                  key={sub.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2.5"
                >
                  <h3 className="text-base font-display font-semibold text-slate-900">{sub.title}</h3>
                  <p
                    className={`text-xs leading-relaxed ${
                      highlightMode
                        ? 'bg-amber-50 p-2.5 rounded-lg border border-amber-200 text-slate-900'
                        : 'text-slate-700'
                    }`}
                  >
                    {sub.explanation}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-white border border-slate-200">
                      <div className="font-semibold text-slate-900 mb-1">How It Works</div>
                      <p className="text-slate-600">{sub.workingPrinciple}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-white border border-slate-200">
                      <div className="font-semibold text-slate-900 mb-1">Key Parts</div>
                      <p className="text-slate-600">{sub.keyComponents.join(' · ')}</p>
                    </div>
                  </div>

                  {sub.formula && (
                    <div className="p-3 rounded-lg bg-[#0B192C] text-sky-200 font-mono-num text-xs">
                      {sub.formula}
                    </div>
                  )}

                  <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-amber-950">
                    <span className="font-semibold">Check:</span> {sub.maintenanceNotes}
                  </div>
                </section>
              ))}
            </div>
          )}

          {noteTab === 'summary' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-sky-50/60 border border-sky-200">
                <h3 className="text-xs font-semibold text-sky-900 mb-1">Takeaway</h3>
                <p className="text-xs text-slate-700 leading-relaxed">{activeChapter.summary}</p>
              </div>

              {activeChapter.revisionQuestions.length > 0 && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-sky-600" />
                    Quick Self-Check
                  </div>
                  <ul className="space-y-1.5">
                    {activeChapter.revisionQuestions.map((rq, i) => (
                      <li key={i} className="text-xs text-slate-700">
                        {i + 1}. {rq}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </article>
      </div>
    </div>
  );
};
