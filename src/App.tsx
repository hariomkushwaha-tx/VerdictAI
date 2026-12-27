import { useCallback, useEffect, useMemo, useState } from 'react';
import { GitCompareArrows, History, Moon, Sun } from 'lucide-react';
import { CompareModal } from './components/CompareModal';
import { DemoWalkthrough } from './components/DemoWalkthrough';
import { Header } from './components/Header';
import { HistoryDrawer } from './components/HistoryDrawer';
import { InputStudio } from './components/InputStudio';
import { MethodologySection } from './components/MethodologySection';
import { VerdictDashboard } from './components/VerdictDashboard';
import { SAMPLE_PRESETS } from './data/presets';
import { buildInitialSeedHistory } from './data/seedHistory';
import { evaluateWithHeuristic } from './engine/heuristicEngine';
import {
  applyScenarioModifiers,
  ScenarioModifierId,
} from './engine/scenarioSimulator';
import { EvaluationInput, SamplePreset, VerdictReport } from './types/verdict';

const HISTORY_STORAGE_KEY = 'verdictai-history-v1';
const INIT_STORAGE_KEY = 'verdictai-seeded-v1';
const THEME_STORAGE_KEY = 'verdictai-theme';

const DEFAULT_INPUT: EvaluationInput = {
  prompt: '',
  goal: 'launch-mvp',
  timeframe: '2-weeks',
  riskTolerance: 'balanced',
};

function loadInitialWorkspace(): {
  history: VerdictReport[];
  activeReport: VerdictReport | null;
  initialInput: EvaluationInput;
  initialPresetId: string | null;
} {
  try {
    const alreadySeeded = localStorage.getItem(INIT_STORAGE_KEY);
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (alreadySeeded) {
      const parsed = raw ? JSON.parse(raw) : [];
      const historyList = Array.isArray(parsed) ? (parsed as VerdictReport[]) : [];
      return {
        history: historyList,
        activeReport: historyList[0] ?? null,
        initialInput: historyList[0]?.input ?? DEFAULT_INPUT,
        initialPresetId: null,
      };
    }

    const seeded = buildInitialSeedHistory();
    localStorage.setItem(INIT_STORAGE_KEY, '1');
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(seeded));
    return {
      history: seeded,
      activeReport: seeded[0] ?? null,
      initialInput: seeded[0]?.input ?? SAMPLE_PRESETS[0].input,
      initialPresetId: SAMPLE_PRESETS[0].id,
    };
  } catch {
    const seeded = buildInitialSeedHistory();
    return {
      history: seeded,
      activeReport: seeded[0] ?? null,
      initialInput: seeded[0]?.input ?? DEFAULT_INPUT,
      initialPresetId: SAMPLE_PRESETS[0].id,
    };
  }
}

export default function App() {
  const initialState = useMemo(() => loadInitialWorkspace(), []);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  const [input, setInput] = useState<EvaluationInput>(initialState.initialInput);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    initialState.initialPresetId
  );
  const [activeReport, setActiveReport] = useState<VerdictReport | null>(
    initialState.activeReport
  );
  const [history, setHistory] = useState<VerdictReport[]>(initialState.history);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [demoStep, setDemoStep] = useState<number | null>(null);

  const [activeModifiers, setActiveModifiers] = useState<ScenarioModifierId[]>([]);
  const [appliedMitigations, setAppliedMitigations] = useState<string[]>([]);
  const [completedMitigationSteps, setCompletedMitigationSteps] = useState<string[]>([]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
      })
      .catch(() => {
        // Static deployment or offline mode: deterministic heuristic engine remains ready
      });
    return () => {
      active = false;
    };
  }, []);

  const displayedReport = useMemo(() => {
    if (!activeReport) return null;
    return applyScenarioModifiers(
      activeReport,
      activeModifiers,
      appliedMitigations,
      completedMitigationSteps
    );
  }, [activeReport, activeModifiers, appliedMitigations, completedMitigationSteps]);

  const saveReport = useCallback((report: VerdictReport) => {
    setActiveReport(report);
    setActiveModifiers([]);
    setAppliedMitigations([]);
    setCompletedMitigationSteps([]);
    setHistory((prev) => [report, ...prev.filter((item) => item.id !== report.id)].slice(0, 30));
  }, []);

  const runEvaluation = useCallback(
    async (overrideInput?: EvaluationInput) => {
      const payload = overrideInput ?? input;
      if (payload.prompt.trim().length < 8) return;

      setIsEvaluating(true);
      setFallbackNotice(null);

      try {
        const res = await fetch('/api/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await res.json();
          if (res.ok && data.configured && data.report) {
            saveReport(data.report as VerdictReport);
            setIsEvaluating(false);
            return;
          }
          if (!res.ok && data.error) {
            setFallbackNotice(
              `${data.error} — Evaluated with local deterministic engine.`
            );
          }
        }
      } catch {
        // Static / serverless-free hosting falls through cleanly to local heuristic engine
      }

      await new Promise((resolve) => setTimeout(resolve, 260));
      const localReport = evaluateWithHeuristic(payload);
      saveReport(localReport);
      setIsEvaluating(false);
    },
    [input, saveReport]
  );

  const handleSelectPreset = (preset: SamplePreset) => {
    setActivePresetId(preset.id);
    setInput(preset.input);
    runEvaluation(preset.input);
  };

  const handleClearInput = () => {
    setInput(DEFAULT_INPUT);
    setActivePresetId(null);
  };

  const handleToggleModifier = (id: ScenarioModifierId) => {
    setActiveModifiers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleMitigation = (blindSpotId: string) => {
    setAppliedMitigations((prev) =>
      prev.includes(blindSpotId)
        ? prev.filter((item) => item !== blindSpotId)
        : [...prev, blindSpotId]
    );
  };

  const handleResetSimulation = () => {
    setActiveModifiers([]);
    setAppliedMitigations([]);
    setCompletedMitigationSteps([]);
  };

  const handleToggleStep = (stepId: string) => {
    if (!activeReport) return;

    if (stepId.startsWith('mit-')) {
      setCompletedMitigationSteps((prev) =>
        prev.includes(stepId) ? prev.filter((id) => id !== stepId) : [...prev, stepId]
      );
      return;
    }

    const updatedReport: VerdictReport = {
      ...activeReport,
      actionPlan: activeReport.actionPlan.map((step) =>
        step.id === stepId ? { ...step, completed: !step.completed } : step
      ),
    };

    setActiveReport(updatedReport);
    setHistory((prev) =>
      prev.map((item) => (item.id === updatedReport.id ? updatedReport : item))
    );
  };

  const handleSelectHistoryReport = (report: VerdictReport) => {
    setActiveReport(report);
    setInput(report.input);
    setActivePresetId(null);
    setFallbackNotice(null);
    setActiveModifiers([]);
    setAppliedMitigations([]);
    setCompletedMitigationSteps([]);
  };

  const handleDeleteHistoryReport = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeReport?.id === id) {
      setActiveReport(null);
      setActiveModifiers([]);
      setAppliedMitigations([]);
      setCompletedMitigationSteps([]);
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    setActiveReport(null);
    setActiveModifiers([]);
    setAppliedMitigations([]);
    setCompletedMitigationSteps([]);
  };

  const handleStartDemo = () => {
    setDemoStep(0);
  };

  const handleRunDemoStep = async (stepIndex: number) => {
    const demoPreset = SAMPLE_PRESETS[0];

    if (stepIndex === 0) {
      setActivePresetId(demoPreset.id);
      setInput(demoPreset.input);
      setDemoStep(1);
      return;
    }

    if (stepIndex === 1) {
      setActivePresetId(demoPreset.id);
      setInput(demoPreset.input);
      await runEvaluation(demoPreset.input);
      setDemoStep(2);
      return;
    }

    if (stepIndex === 2) {
      setActiveReport((prev) => {
        if (!prev || prev.actionPlan.length === 0) return prev;
        const firstId = prev.actionPlan[0].id;
        const updated: VerdictReport = {
          ...prev,
          actionPlan: prev.actionPlan.map((s) =>
            s.id === firstId ? { ...s, completed: true } : s
          ),
        };
        setHistory((hist) =>
          hist.map((h) => (h.id === updated.id ? updated : h))
        );
        return updated;
      });
      setDemoStep(3);
      return;
    }

    if (stepIndex === 3) {
      setIsHistoryOpen(true);
      setDemoStep(4);
    }
  };

  return (
    <div id="top" className="min-h-screen w-full overflow-x-clip flex flex-col">
      <Header
        onStartDemo={handleStartDemo}
        onOpenHistory={() => setIsHistoryOpen(true)}
        historyCount={history.length}
      />

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {/* Editorial Hero Intro + Workspace Control Strip */}
        <section className="pb-8 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              Arbiter Hacks V1
              <span aria-hidden="true" className="mx-1.5">·</span>
              Open Innovation Decision Workspace
            </p>
            <h1
              className="font-display font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-2 text-balance leading-[1.12]"
              style={{ fontSize: 'clamp(2rem, 3.4vw, 3rem)' }}
            >
              Turn raw, uncertain ideas into clear, structured decisions.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              Enter an idea or choose a one-click sample to immediately get a Readiness Score, hidden risks, trade-off comparisons, and an interactive action checklist—built to work reliably out of the box.
            </p>
          </div>

          {/* Workspace Toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 min-w-0 lg:shrink-0">
            <span className="w-full sm:w-auto text-xs text-slate-500 dark:text-slate-400 sm:mr-1">
              {geminiConfigured ? 'Engine: Gemini Live + Local Fallback' : 'Engine: Deterministic Heuristic'}
            </span>

            {history.length >= 2 && (
              <button
                type="button"
                onClick={() => setIsCompareOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GitCompareArrows className="w-4 h-4" aria-hidden="true" />
                <span>Compare</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-4 h-4" aria-hidden="true" />
              <span>Saved Verdicts</span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                ({history.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Primary Asymmetric 2-Column Workspace */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
          <div className="min-w-0 w-full lg:col-span-5 lg:sticky lg:top-24">
            <InputStudio
              input={input}
              onChange={(next) => {
                setInput(next);
                if (activePresetId) setActivePresetId(null);
              }}
              onEvaluate={runEvaluation}
              onClear={handleClearInput}
              isEvaluating={isEvaluating}
              activePresetId={activePresetId}
              onSelectPreset={handleSelectPreset}
            />
          </div>

          <div className="min-w-0 w-full lg:col-span-7">
            <VerdictDashboard
              baseReport={activeReport}
              report={displayedReport}
              isEvaluating={isEvaluating}
              fallbackNotice={fallbackNotice}
              activeModifiers={activeModifiers}
              appliedMitigations={appliedMitigations}
              canCompare={history.length >= 2}
              onToggleModifier={handleToggleModifier}
              onToggleMitigation={handleToggleMitigation}
              onResetSimulation={handleResetSimulation}
              onOpenCompare={() => setIsCompareOpen(true)}
              onToggleStep={handleToggleStep}
              onQuickStartSample={() => handleSelectPreset(SAMPLE_PRESETS[0])}
              onStartDemo={handleStartDemo}
            />
          </div>
        </div>

        <MethodologySection />
      </main>

      <footer className="mt-12 border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-[#0B0F17]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            VerdictAI
            <span aria-hidden="true" className="mx-1.5">·</span>
            Arbiter Hacks V1 (Open Innovation)
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <a
              href="#top"
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              Back to Top
            </a>
            <a
              href="#studio"
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              Input Studio
            </a>
            {history.length >= 2 && (
              <button
                type="button"
                onClick={() => setIsCompareOpen(true)}
                className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
              >
                Compare Verdicts
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              Saved Verdicts
            </button>
          </div>
        </div>
      </footer>

      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        activeReportId={activeReport?.id ?? null}
        onSelectReport={handleSelectHistoryReport}
        onDeleteReport={handleDeleteHistoryReport}
        onClearAll={handleClearHistory}
      />

      <CompareModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        reports={history}
        initialPrimaryId={activeReport?.id ?? null}
        onSelectWinner={handleSelectHistoryReport}
      />

      <DemoWalkthrough
        currentStepIndex={demoStep}
        onRunStep={handleRunDemoStep}
        onClose={() => setDemoStep(null)}
      />
    </div>
  );
}
