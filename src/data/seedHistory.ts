import { SAMPLE_PRESETS } from '../data/presets';
import { evaluateWithHeuristic } from '../engine/heuristicEngine';
import { VerdictReport } from '../types/verdict';

export function buildInitialSeedHistory(): VerdictReport[] {
  const now = Date.now();
  const presetsToSeed = [SAMPLE_PRESETS[0], SAMPLE_PRESETS[1], SAMPLE_PRESETS[2]];

  return presetsToSeed.map((preset, idx) => {
    const report = evaluateWithHeuristic(preset.input);
    const createdAt = new Date(now - idx * 1000 * 60 * 38).toISOString();
    return {
      ...report,
      id: `seed-${preset.id}`,
      createdAt,
      actionPlan: report.actionPlan.map((step, sIdx) => ({
        ...step,
        completed: idx === 0 && sIdx === 0,
      })),
    };
  });
}
