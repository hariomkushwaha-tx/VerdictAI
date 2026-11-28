import React from 'react';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';

export interface WalkthroughStep {
  step: number;
  title: string;
  description: string;
  actionLabel: string;
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    step: 1,
    title: 'Load a Realistic Idea',
    description:
      'Start in Input Studio by loading the Offline Field PWA preset with 48-hour hackathon constraints.',
    actionLabel: 'Load Preset',
  },
  {
    step: 2,
    title: 'Generate Structured Verdict',
    description:
      'Run the evaluation engine to produce a Readiness Score, 4 dimension bars, Blind Spots, and a Trade-Off Matrix.',
    actionLabel: 'Run Evaluation',
  },
  {
    step: 3,
    title: 'Execute Action Checklist',
    description:
      'Check off the first step in your Action Plan—progress saves automatically to localStorage.',
    actionLabel: 'Complete Step 1',
  },
  {
    step: 4,
    title: 'Inspect Saved History & Export',
    description:
      'Open the Saved Verdicts archive or export clean Markdown / JSON summaries for your team or pitch deck.',
    actionLabel: 'Open Saved Drawer',
  },
];

interface DemoWalkthroughProps {
  currentStepIndex: number | null;
  onRunStep: (stepIndex: number) => void;
  onClose: () => void;
}

export const DemoWalkthrough: React.FC<DemoWalkthroughProps> = ({
  currentStepIndex,
  onRunStep,
  onClose,
}) => {
  if (currentStepIndex === null) return null;

  const isDone = currentStepIndex >= WALKTHROUGH_STEPS.length;
  const activeStep = isDone
    ? WALKTHROUGH_STEPS[WALKTHROUGH_STEPS.length - 1]
    : WALKTHROUGH_STEPS[currentStepIndex];

  return (
    <aside
      aria-label="Interactive 60-second walkthrough"
      className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-mono tabular-nums font-medium text-indigo-600 dark:text-indigo-400">
            {isDone ? 'Walkthrough Complete' : `Demo Step ${activeStep.step} of ${WALKTHROUGH_STEPS.length}`}
          </span>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 mt-0.5">
            {isDone ? 'Ready to evaluate your own idea' : activeStep.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close walkthrough"
          className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 leading-relaxed">
        {isDone
          ? 'You have completed the end-to-end flow: Input -> Evaluation -> Action Checklist -> Saved History. Edit the prompt anytime to test a new scenario.'
          : activeStep.description}
      </p>

      {/* Progress dots */}
      <div className="mt-4 flex items-center gap-1.5">
        {WALKTHROUGH_STEPS.map((s, idx) => (
          <div
            key={s.step}
            className={`h-1 flex-1 rounded-sm transition-colors ${
              idx < currentStepIndex
                ? 'bg-emerald-500'
                : idx === currentStepIndex
                  ? 'bg-indigo-600 dark:bg-indigo-400'
                  : 'bg-slate-200 dark:bg-slate-800'
            }`}
          />
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 cursor-pointer"
        >
          Dismiss
        </button>

        {isDone ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Finish Tour</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onRunStep(currentStepIndex)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer"
          >
            <span>{activeStep.actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </aside>
  );
};
