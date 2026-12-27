import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  FileJson,
  FileText,
  GitCompareArrows,
  Play,
  Presentation,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  XOctagon,
} from 'lucide-react';
import {
  SCENARIO_MODIFIERS,
  ScenarioModifierId,
} from '../engine/scenarioSimulator';
import {
  GOAL_LABELS,
  RISK_LABELS,
  SeverityLevel,
  TIMEFRAME_LABELS,
  VerdictReport,
  VerdictStatus,
} from '../types/verdict';
import {
  downloadTextFile,
  slugifyFilename,
  verdictToJson,
  verdictToMarkdown,
  verdictToPitchBrief,
  verdictToSummaryText,
} from '../utils/exportVerdict';
import { DecisionRadar } from './DecisionRadar';

interface VerdictDashboardProps {
  baseReport: VerdictReport | null;
  report: VerdictReport | null;
  isEvaluating: boolean;
  fallbackNotice: string | null;
  activeModifiers: ScenarioModifierId[];
  appliedMitigations: string[];
  canCompare: boolean;
  onToggleModifier: (id: ScenarioModifierId) => void;
  onToggleMitigation: (blindSpotId: string) => void;
  onResetSimulation: () => void;
  onOpenCompare: () => void;
  onToggleStep: (stepId: string) => void;
  onQuickStartSample: () => void;
  onStartDemo: () => void;
}

const VERDICT_STYLES: Record<
  VerdictStatus,
  {
    colorClass: string;
    barClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  Proceed: {
    colorClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    barClass: 'bg-emerald-600 dark:bg-emerald-500',
    Icon: CheckCircle2,
  },
  'Proceed with Caution': {
    colorClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70',
    barClass: 'bg-amber-500',
    Icon: AlertTriangle,
  },
  'Validate First': {
    colorClass:
      'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70',
    barClass: 'bg-sky-600 dark:bg-sky-500',
    Icon: Compass,
  },
  Reconsider: {
    colorClass:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
    barClass: 'bg-rose-600 dark:bg-rose-500',
    Icon: XOctagon,
  },
};

function getScoreBand(value: number, invert = false): string {
  if (invert) {
    if (value >= 65) return 'High Exposure';
    if (value >= 40) return 'Moderate';
    return 'Low Exposure';
  }
  if (value >= 75) return 'Strong';
  if (value >= 55) return 'Moderate';
  return 'Needs Work';
}

function getSeverityMeta(severity: SeverityLevel) {
  if (severity === 'High') {
    return {
      textClass: 'text-rose-700 dark:text-rose-400',
      Icon: ShieldAlert,
    };
  }
  if (severity === 'Medium') {
    return {
      textClass: 'text-amber-700 dark:text-amber-400',
      Icon: AlertTriangle,
    };
  }
  return {
    textClass: 'text-slate-600 dark:text-slate-400',
    Icon: Compass,
  };
}

export const VerdictDashboard: React.FC<VerdictDashboardProps> = ({
  baseReport,
  report,
  isEvaluating,
  fallbackNotice,
  activeModifiers,
  appliedMitigations,
  canCompare,
  onToggleModifier,
  onToggleMitigation,
  onResetSimulation,
  onOpenCompare,
  onToggleStep,
  onQuickStartSample,
  onStartDemo,
}) => {
  const [copiedState, setCopiedState] = useState<'idle' | 'summary' | 'pitch'>('idle');
  const [exportedFormat, setExportedFormat] = useState<'md' | 'json' | null>(null);

  if (isEvaluating) {
    return (
      <section
        id="verdict-dashboard"
        aria-busy="true"
        aria-label="Evaluating decision"
        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2.5 flex-1">
            <div className="h-5 w-36 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-7 w-3/4 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
          <div className="h-14 w-24 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
        </div>
        <div className="h-16 w-full rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-24 rounded-lg bg-slate-100 dark:bg-slate-800/70 animate-pulse"
            />
          ))}
        </div>
        <div className="h-40 w-full rounded bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
      </section>
    );
  }

  if (!report || !baseReport) {
    return (
      <section
        id="verdict-dashboard"
        aria-label="Verdict Dashboard empty state"
        className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 sm:p-12 flex flex-col justify-center min-h-[460px]"
      >
        <div className="max-w-lg">
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Decision Evaluation Canvas
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50 mt-2 text-balance">
            Your structured verdict will appear here.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
            Pick one of the sample presets in Input Studio, type your own product or engineering decision, or launch the guided 60-second walkthrough to inspect the full workflow.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onQuickStartSample}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Load Sample Verdict</span>
            </button>
            <button
              type="button"
              onClick={onStartDemo}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Run 60s Walkthrough</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const verdictStyle = VERDICT_STYLES[report.verdict];
  const VerdictIcon = verdictStyle.Icon;
  const completedSteps = report.actionPlan.filter((s) => s.completed).length;
  const totalSteps = report.actionPlan.length;
  const checklistPct = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  const isSimulated = activeModifiers.length > 0 || appliedMitigations.length > 0;
  const scoreDelta = report.readinessScore - baseReport.readinessScore;

  const copyText = async (text: string, mode: 'summary' | 'pitch') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedState(mode);
    setTimeout(() => setCopiedState('idle'), 2000);
  };

  const handleExportMarkdown = () => {
    const filename = `${slugifyFilename(report.title)}.md`;
    downloadTextFile(filename, verdictToMarkdown(report), 'text/markdown;charset=utf-8');
    setExportedFormat('md');
    setTimeout(() => setExportedFormat(null), 2000);
  };

  const handleExportJson = () => {
    const filename = `${slugifyFilename(report.title)}.json`;
    downloadTextFile(filename, verdictToJson(report), 'application/json;charset=utf-8');
    setExportedFormat('json');
    setTimeout(() => setExportedFormat(null), 2000);
  };

  const dimensionItems = [
    {
      key: 'clarity',
      label: 'Clarity',
      score: report.scores.clarity,
      band: getScoreBand(report.scores.clarity),
      rationale: report.rationales.clarity,
      barColor: 'bg-indigo-600 dark:bg-indigo-500',
    },
    {
      key: 'feasibility',
      label: 'Feasibility',
      score: report.scores.feasibility,
      band: getScoreBand(report.scores.feasibility),
      rationale: report.rationales.feasibility,
      barColor: 'bg-emerald-600 dark:bg-emerald-500',
    },
    {
      key: 'impact',
      label: 'Impact',
      score: report.scores.impact,
      band: getScoreBand(report.scores.impact),
      rationale: report.rationales.impact,
      barColor: 'bg-sky-600 dark:bg-sky-500',
    },
    {
      key: 'risk',
      label: 'Risk Exposure',
      score: report.scores.risk,
      band: getScoreBand(report.scores.risk, true),
      rationale: report.rationales.risk,
      barColor:
        report.scores.risk >= 65
          ? 'bg-rose-600 dark:bg-rose-500'
          : report.scores.risk >= 40
            ? 'bg-amber-500'
            : 'bg-emerald-600 dark:bg-emerald-500',
    },
  ];

  return (
    <section
      id="verdict-dashboard"
      aria-label="Structured Verdict Dashboard"
      className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-200 dark:divide-slate-800 min-w-0 w-full overflow-hidden"
    >
      {/* Optional transparent fallback notice */}
      {fallbackNotice && (
        <div className="px-4 sm:px-6 py-3 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2 rounded-t-xl">
          <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{fallbackNotice}</span>
        </div>
      )}

      {/* 1. Verdict Header & Overall Readiness Score */}
      <div className="p-4 sm:p-8 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md border ${verdictStyle.colorClass} whitespace-nowrap shrink-0`}
              >
                <VerdictIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{report.verdict}</span>
              </span>

              <span className="text-xs text-slate-500 dark:text-slate-400">
                {GOAL_LABELS[report.input.goal]}
                <span aria-hidden="true" className="mx-1.5">·</span>
                {TIMEFRAME_LABELS[report.input.timeframe]}
                <span aria-hidden="true" className="mx-1.5">·</span>
                {RISK_LABELS[report.input.riskTolerance]} Risk
              </span>
            </div>

            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50 mt-3 text-balance">
              {report.title}
            </h2>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed">
              {report.executiveSummary}
            </p>
          </div>

          {/* Dominant Readiness Score */}
          <div className="sm:text-right shrink-0 sm:pl-5 sm:border-l sm:border-slate-200 sm:dark:border-slate-800">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isSimulated ? 'Simulated Readiness' : 'Readiness Score'}
            </div>
            <div className="mt-1 flex items-baseline sm:justify-end gap-1.5">
              <span className="font-mono text-4xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                {report.readinessScore}
              </span>
              <span className="font-mono text-sm tabular-nums text-slate-400 dark:text-slate-500">
                /100
              </span>
              {isSimulated && scoreDelta !== 0 && (
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ml-1 ${
                    scoreDelta > 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  ({scoreDelta > 0 ? `+${scoreDelta}` : scoreDelta})
                </span>
              )}
            </div>
            <div className="mt-2 w-full sm:w-36 h-2 rounded-sm bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${verdictStyle.barClass}`}
                style={{ width: `${report.readinessScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* Critical Assumption + Export & Compare Actions */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80 flex flex-col gap-4">
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Key assumption to test:{' '}
            </span>
            <span>{report.keyAssumption}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400 dark:text-slate-500">
              {report.engineLabel}
              <span aria-hidden="true" className="mx-1.5">·</span>
              <span className="font-mono tabular-nums">
                {new Date(report.createdAt).toLocaleString()}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {canCompare && (
                <button
                  type="button"
                  onClick={onOpenCompare}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <GitCompareArrows className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Compare</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => copyText(verdictToSummaryText(report), 'summary')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedState === 'summary' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedState === 'summary' ? 'Copied' : 'Summary'}</span>
              </button>

              <button
                type="button"
                onClick={() => copyText(verdictToPitchBrief(report), 'pitch')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedState === 'pitch' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedState === 'pitch' ? 'Pitch Copied' : 'Pitch Brief'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {exportedFormat === 'md' ? (
                  <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{exportedFormat === 'md' ? 'Exported MD' : 'Markdown'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {exportedFormat === 'json' ? (
                  <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{exportedFormat === 'json' ? 'Exported JSON' : 'JSON'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive What-If Scenario Simulator */}
      <div className="px-4 sm:px-8 py-5 bg-slate-50/60 dark:bg-[#0B0F17]/50 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>What-If Stress Test Simulator</span>
          </div>
          {isSimulated && (
            <button
              type="button"
              onClick={onResetSimulation}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset to Baseline ({baseReport.readinessScore}/100)</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {SCENARIO_MODIFIERS.map((mod) => {
            const active = activeModifiers.includes(mod.id);
            return (
              <button
                key={mod.id}
                type="button"
                title={mod.description}
                onClick={() => onToggleModifier(mod.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 dark:bg-indigo-500 dark:border-indigo-500'
                    : 'bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {mod.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Dimension Breakdown + 4-Axis Radar Footprint */}
      <div className="p-4 sm:p-8 min-w-0">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50 mb-5">
          Dimension Breakdown &amp; Decision Footprint
        </h3>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-center">
          <div className="xl:col-span-5 flex justify-center py-2">
            <DecisionRadar
              primaryScores={report.scores}
              primaryLabel={isSimulated ? 'Simulated' : 'Current'}
              secondaryScores={isSimulated ? baseReport.scores : undefined}
              secondaryLabel={isSimulated ? 'Baseline' : undefined}
            />
          </div>

          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {dimensionItems.map((dim) => (
              <div key={dim.key} className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {dim.label}
                  </span>
                  <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                    {dim.score}
                    <span className="text-xs font-normal text-slate-400">/100</span>
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-sm bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${dim.barColor}`}
                    style={{ width: `${dim.score}%` }}
                  />
                </div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {dim.band}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {dim.rationale}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Key Blind Spots & Risks (with Interactive Mitigation Simulation) */}
      <div className="p-4 sm:p-8 min-w-0">
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Key Blind Spots &amp; Risks
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {report.blindSpots.length} identified
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {report.blindSpots.map((spot) => {
            const { textClass, Icon } = getSeverityMeta(spot.severity);
            const isMitigated = appliedMitigations.includes(spot.id);
            return (
              <div key={spot.id} className="py-4 first:pt-1 last:pb-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {spot.title}
                  </h4>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${textClass}`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{spot.severity} Severity</span>
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  {spot.detail}
                </p>
                <div className="mt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed flex-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      Mitigation:{' '}
                    </span>
                    {spot.mitigation}
                  </p>

                  <button
                    type="button"
                    onClick={() => onToggleMitigation(spot.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isMitigated
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isMitigated ? 'Mitigation Locked' : 'Apply Mitigation'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Trade-Off Matrix */}
      <div id="tradeoff-matrix" className="p-4 sm:p-8 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            Trade-Off Matrix
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 break-words">
            Option A: {report.tradeOffOptionATitle}
            <span aria-hidden="true" className="mx-1.5">vs.</span>
            Option B: {report.tradeOffOptionBTitle}
          </span>
        </div>

        <div className="w-full max-w-full overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 w-[18%]">Dimension</th>
                <th className="py-2.5 pr-4 w-[33%]">{report.tradeOffOptionATitle}</th>
                <th className="py-2.5 pr-4 w-[33%]">{report.tradeOffOptionBTitle}</th>
                <th className="py-2.5 text-right w-[16%]">Path</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs sm:text-sm">
              {report.tradeOffMatrix.map((row, idx) => (
                <tr
                  key={`${row.dimension}-${idx}`}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-slate-100 align-top">
                    {row.dimension}
                  </td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top leading-relaxed">
                    {row.optionA}
                  </td>
                  <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 align-top leading-relaxed">
                    {row.optionB}
                  </td>
                  <td className="py-3 text-right font-semibold text-indigo-700 dark:text-indigo-400 align-top whitespace-nowrap">
                    {row.recommendation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Actionable Next Steps Checklist */}
      <div id="action-plan" className="p-4 sm:p-8 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
              Actionable Next Steps
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Checklist progress is saved automatically to local history.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
              {completedSteps} / {totalSteps} completed
            </span>
            <div className="w-24 h-1.5 rounded-sm bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-200"
                style={{ width: `${checklistPct}%` }}
              />
            </div>
          </div>
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {report.actionPlan.map((step) => (
            <li key={step.id} className="py-3 first:pt-1 last:pb-1">
              <label className="flex items-start gap-3.5 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={step.completed}
                  onChange={() => onToggleStep(step.id)}
                  className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500 cursor-pointer shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      {step.phase}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
                      {step.owner} · {step.effort}
                    </span>
                  </div>
                  <p
                    className={`text-sm mt-1 leading-relaxed transition-colors ${
                      step.completed
                        ? 'line-through text-slate-400 dark:text-slate-500'
                        : 'text-slate-800 dark:text-slate-200 group-hover:text-slate-950 dark:group-hover:text-white'
                    }`}
                  >
                    {step.task}
                  </p>
                </div>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
