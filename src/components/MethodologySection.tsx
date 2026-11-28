import React from 'react';

export const MethodologySection: React.FC = () => {
  return (
    <section
      id="methodology"
      aria-labelledby="methodology-heading"
      className="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
          Evaluation Architecture
        </p>
        <h2
          id="methodology-heading"
          className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 mt-1.5"
        >
          How VerdictAI turns raw notes into structured verdicts
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            01. Weighted Readiness Model
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
            Every proposal is scored across four orthogonal dimensions: Clarity (28%), Feasibility within your chosen timeframe (28%), Strategic Impact (26%), and Risk Control (18%).
          </p>
        </div>

        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            02. Dual-Engine Reliability
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
            When a server-side Gemini API key is configured, VerdictAI routes evaluations through structured JSON schema generation. Without keys, the deterministic heuristic engine runs locally with zero setup.
          </p>
        </div>

        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            03. Local-First Persistence
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
            Evaluations, interactive checklist progress, and theme preferences persist in browser storage so teams can revisit decisions or export clean Markdown and JSON briefs anytime.
          </p>
        </div>
      </div>
    </section>
  );
};
