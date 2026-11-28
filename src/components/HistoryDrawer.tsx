import React, { useEffect, useState } from 'react';
import { FileText, Search, Trash2, X } from 'lucide-react';
import { GOAL_LABELS, VerdictReport } from '../types/verdict';
import {
  downloadTextFile,
  slugifyFilename,
  verdictToMarkdown,
} from '../utils/exportVerdict';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: VerdictReport[];
  activeReportId: string | null;
  onSelectReport: (report: VerdictReport) => void;
  onDeleteReport: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  history,
  activeReportId,
  onSelectReport,
  onDeleteReport,
  onClearAll,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filtered = history.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.verdict.toLowerCase().includes(q) ||
      item.input.prompt.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-md bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-slate-800 h-full flex flex-col">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2
              id="history-drawer-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              Saved Verdicts
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
              {history.length} evaluation{history.length === 1 ? '' : 's'} stored locally
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved verdicts drawer"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-800">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search saved evaluations..."
              aria-label="Search saved evaluations"
              className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-slate-100 dark:divide-slate-800/80">
          {filtered.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {history.length === 0
                  ? 'No saved evaluations yet.'
                  : 'No evaluations match your search.'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Every generated verdict is automatically archived here.
              </p>
            </div>
          ) : (
            filtered.map((item) => {
              const isActive = item.id === activeReportId;
              const doneCount = item.actionPlan.filter((s) => s.completed).length;
              return (
                <div
                  key={item.id}
                  className={`py-4 first:pt-1 ${
                    isActive ? 'bg-indigo-50/40 dark:bg-indigo-950/20 -mx-3 px-3 rounded-lg' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectReport(item);
                        onClose();
                      }}
                      className="text-left flex-1 min-w-0 cursor-pointer group"
                    >
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {item.verdict}
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        {GOAL_LABELS[item.input.goal]}
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors mt-0.5 truncate">
                        {item.title}
                      </h3>
                      <div className="mt-1.5 flex items-center gap-2 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <span>Score {item.readinessScore}/100</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Tasks {doneCount}/{item.actionPlan.length}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            `${slugifyFilename(item.title)}.md`,
                            verdictToMarkdown(item),
                            'text/markdown;charset=utf-8'
                          )
                        }
                        title="Export as Markdown"
                        aria-label={`Export ${item.title} as Markdown`}
                        className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReport(item.id)}
                        title="Delete evaluation"
                        aria-label={`Delete ${item.title}`}
                        className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {history.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Stored in browser localStorage
            </span>
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Clear History
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
