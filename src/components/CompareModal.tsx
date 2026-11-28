import React, { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { VerdictReport } from '../types/verdict';
import { DecisionRadar } from './DecisionRadar';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  reports: VerdictReport[];
  initialPrimaryId: string | null;
  onSelectWinner: (report: VerdictReport) => void;
}

function formatDelta(diff: number, invertBetter = false): { text: string; className: string } {
  if (diff === 0) {
    return { text: '0', className: 'text-slate-500 dark:text-slate-400' };
  }
  const isPositiveOutcome = invertBetter ? diff < 0 : diff > 0;
  const sign = diff > 0 ? '+' : '';
  return {
    text: `${sign}${diff}`,
    className: isPositiveOutcome
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-rose-600 dark:text-rose-400',
  };
}

export const CompareModal: React.FC<CompareModalProps> = ({
  isOpen,
  onClose,
  reports,
  initialPrimaryId,
  onSelectWinner,
}) => {
  const [leftId, setLeftId] = useState<string>('');
  const [rightId, setRightId] = useState<string>('');

  useEffect(() => {
    if (!isOpen || reports.length === 0) return;
    const primary = reports.find((r) => r.id === initialPrimaryId) ?? reports[0];
    const secondary = reports.find((r) => r.id !== primary.id) ?? reports[0];
    setLeftId(primary.id);
    setRightId(secondary.id);
  }, [isOpen, reports, initialPrimaryId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const leftReport = reports.find((r) => r.id === leftId) ?? reports[0];
  const rightReport = reports.find((r) => r.id === rightId) ?? reports[1] ?? reports[0];

  if (!leftReport || !rightReport) {
    return null;
  }

  const scoreDiff = leftReport.readinessScore - rightReport.readinessScore;
  const winner =
    scoreDiff === 0 ? leftReport : scoreDiff > 0 ? leftReport : rightReport;

  const comparisonRows = [
    {
      label: 'Readiness Score',
      left: leftReport.readinessScore,
      right: rightReport.readinessScore,
      invert: false,
    },
    {
      label: 'Clarity',
      left: leftReport.scores.clarity,
      right: rightReport.scores.clarity,
      invert: false,
    },
    {
      label: 'Feasibility',
      left: leftReport.scores.feasibility,
      right: rightReport.scores.feasibility,
      invert: false,
    },
    {
      label: 'Impact',
      left: leftReport.scores.impact,
      right: rightReport.scores.impact,
      invert: false,
    },
    {
      label: 'Risk Exposure',
      left: leftReport.scores.risk,
      right: rightReport.scores.risk,
      invert: true,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="compare-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl divide-y divide-slate-200 dark:divide-slate-800">
        {/* Header */}
        <div className="px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <h2
              id="compare-modal-title"
              className="font-display text-xl font-bold text-slate-900 dark:text-slate-50"
            >
              Side-by-Side Verdict Comparison
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Compare readiness profiles and trade-off advantages across saved evaluations.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison modal"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selectors */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/60 dark:bg-[#0B0F17]/50">
          <div>
            <label
              htmlFor="compare-left"
              className="block text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1.5"
            >
              Option A (Primary)
            </label>
            <select
              id="compare-left"
              value={leftReport.id}
              onChange={(e) => setLeftId(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {reports.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.readinessScore}/100)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="compare-right"
              className="block text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1.5"
            >
              Option B (Challenger)
            </label>
            <select
              id="compare-right"
              value={rightReport.id}
              onChange={(e) => setRightId(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
            >
              {reports.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.readinessScore}/100)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Radar Overlay + Score Comparison Table */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-5 flex justify-center">
            <DecisionRadar
              primaryScores={leftReport.scores}
              primaryLabel={leftReport.title}
              secondaryScores={rightReport.scores}
              secondaryLabel={rightReport.title}
            />
          </div>

          <div className="md:col-span-7 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Metric</th>
                  <th className="py-2 px-3 text-right">Option A</th>
                  <th className="py-2 px-3 text-right">Option B</th>
                  <th className="py-2 pl-3 text-right">Delta (A vs B)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {comparisonRows.map((row) => {
                  const delta = formatDelta(row.left - row.right, row.invert);
                  return (
                    <tr key={row.label}>
                      <td className="py-2.5 pr-3 font-medium text-slate-800 dark:text-slate-200">
                        {row.label}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                        {row.left}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {row.right}
                      </td>
                      <td
                        className={`py-2.5 pl-3 text-right font-mono tabular-nums font-semibold ${delta.className}`}
                      >
                        {delta.text}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  Recommended Lead:{' '}
                </span>
                <span>
                  {winner.title} ({winner.verdict} · {winner.readinessScore}/100)
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectWinner(winner);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open Winner</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
