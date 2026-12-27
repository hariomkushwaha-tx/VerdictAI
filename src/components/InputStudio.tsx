import React from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { SAMPLE_PRESETS } from '../data/presets';
import {
  EvaluationGoal,
  EvaluationInput,
  GOAL_LABELS,
  RISK_LABELS,
  RiskTolerance,
  SamplePreset,
  TIMEFRAME_LABELS,
  Timeframe,
} from '../types/verdict';

interface InputStudioProps {
  input: EvaluationInput;
  onChange: (next: EvaluationInput) => void;
  onEvaluate: (overrideInput?: EvaluationInput) => void;
  onClear: () => void;
  isEvaluating: boolean;
  activePresetId: string | null;
  onSelectPreset: (preset: SamplePreset) => void;
}

export const InputStudio: React.FC<InputStudioProps> = ({
  input,
  onChange,
  onEvaluate,
  onClear,
  isEvaluating,
  activePresetId,
  onSelectPreset,
}) => {
  const charCount = input.prompt.length;
  const canEvaluate = input.prompt.trim().length >= 8 && !isEvaluating;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canEvaluate) {
      e.preventDefault();
      onEvaluate();
    }
  };

  return (
    <section
      id="studio"
      aria-labelledby="studio-heading"
      className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-7 min-w-0 w-full"
    >
      <div className="flex items-baseline justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <h2
            id="studio-heading"
            className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50"
          >
            Input Studio
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Describe an idea, feature, or architecture trade-off to evaluate.
          </p>
        </div>
        <button
          type="button"
          onClick={onClear}
          disabled={!input.prompt && !activePresetId}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      {/* One-click Sample Presets */}
      <div className="mt-5">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Sample Presets (1-click evaluate)
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            {SAMPLE_PRESETS.length} ready
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {SAMPLE_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                disabled={isEvaluating}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer disabled:opacity-60 ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30 dark:border-indigo-500/70'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40'
                }`}
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {preset.category}
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                  {preset.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Prompt Input */}
      <div className="mt-6">
        <div className="flex items-center justify-between gap-2 mb-2">
          <label
            htmlFor="verdict-prompt"
            className="text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            Idea, Plan, or Decision Question
          </label>
          <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
            {charCount} / 6000
          </span>
        </div>
        <textarea
          id="verdict-prompt"
          rows={6}
          maxLength={6000}
          value={input.prompt}
          onChange={(e) => onChange({ ...input, prompt: e.target.value })}
          onKeyDown={handleKeyDown}
          placeholder="Example: Should we build a custom real-time collaboration engine on WebSockets or ship async comment threads first for our 2-week beta launch?"
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#0B0F17] px-3.5 py-3 text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 dark:focus:border-indigo-400 focus:outline-none transition-colors resize-y"
        />
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          Include target user, constraint, or metric for sharper scoring. Press{' '}
          <span className="font-mono text-slate-700 dark:text-slate-300">Ctrl/Cmd + Enter</span> to run.
        </p>
      </div>

      {/* Optional Context Selectors */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label
            htmlFor="context-goal"
            className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
          >
            Primary Goal
          </label>
          <select
            id="context-goal"
            value={input.goal}
            onChange={(e) =>
              onChange({ ...input, goal: e.target.value as EvaluationGoal })
            }
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B0F17] px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
          >
            {Object.entries(GOAL_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="context-timeframe"
            className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
          >
            Timeframe
          </label>
          <select
            id="context-timeframe"
            value={input.timeframe}
            onChange={(e) =>
              onChange({ ...input, timeframe: e.target.value as Timeframe })
            }
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B0F17] px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
          >
            {Object.entries(TIMEFRAME_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="context-risk"
            className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
          >
            Risk Tolerance
          </label>
          <select
            id="context-risk"
            value={input.riskTolerance}
            onChange={(e) =>
              onChange({
                ...input,
                riskTolerance: e.target.value as RiskTolerance,
              })
            }
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B0F17] px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
          >
            {Object.entries(RISK_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Primary Submit Action */}
      <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {input.prompt.trim().length < 8
            ? 'Enter at least 8 characters'
            : 'Ready to generate verdict'}
        </span>
        <button
          type="button"
          onClick={() => onEvaluate()}
          disabled={!canEvaluate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <span>{isEvaluating ? 'Analyzing...' : 'Generate Verdict'}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
