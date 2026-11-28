import {
  ActionStep,
  BlindSpot,
  DimensionScores,
  VerdictReport,
  VerdictStatus,
} from '../types/verdict';

export type ScenarioModifierId =
  | 'cut-scope'
  | 'crunch-48h'
  | 'validate-first'
  | 'enterprise-hardening';

export interface ScenarioModifier {
  id: ScenarioModifierId;
  label: string;
  description: string;
}

export const SCENARIO_MODIFIERS: ScenarioModifier[] = [
  {
    id: 'cut-scope',
    label: 'Cut Scope 50%',
    description: 'Focus strictly on the core happy path and defer secondary integrations.',
  },
  {
    id: 'validate-first',
    label: '5-User Pre-Test',
    description: 'Run 5 structured user interviews or prototype walkthroughs before coding.',
  },
  {
    id: 'crunch-48h',
    label: '48h Crunch Mode',
    description: 'Compress delivery into a single weekend sprint.',
  },
  {
    id: 'enterprise-hardening',
    label: 'Strict Compliance',
    description: 'Add audit logging, RBAC boundaries, and formal security sign-off.',
  },
];

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function computeVerdict(readinessScore: number, risk: number): VerdictStatus {
  if (readinessScore >= 76 && risk <= 48) return 'Proceed';
  if (readinessScore >= 60 && risk <= 64) return 'Proceed with Caution';
  if (readinessScore >= 44) return 'Validate First';
  return 'Reconsider';
}

export function applyScenarioModifiers(
  base: VerdictReport,
  activeModifiers: ScenarioModifierId[],
  appliedMitigationIds: string[],
  completedMitigationStepIds: string[] = []
): VerdictReport {
  if (activeModifiers.length === 0 && appliedMitigationIds.length === 0) {
    return base;
  }

  let { clarity, feasibility, impact, risk } = base.scores;
  const notes: string[] = [];

  if (activeModifiers.includes('cut-scope')) {
    feasibility += 14;
    clarity += 6;
    risk -= 10;
    impact -= 4;
    notes.push('Scope reduced by 50%');
  }

  if (activeModifiers.includes('validate-first')) {
    clarity += 12;
    risk -= 12;
    impact += 4;
    feasibility += 3;
    notes.push('Pre-build validation locked');
  }

  if (activeModifiers.includes('crunch-48h')) {
    feasibility -= 14;
    risk += 12;
    impact -= 2;
    notes.push('48-hour crunch constraint');
  }

  if (activeModifiers.includes('enterprise-hardening')) {
    feasibility -= 10;
    risk -= 14;
    impact += 6;
    clarity += 4;
    notes.push('Strict compliance & security gates');
  }

  // Each applied blind spot mitigation measurably reduces risk & improves clarity
  if (appliedMitigationIds.length > 0) {
    risk -= appliedMitigationIds.length * 7;
    clarity += appliedMitigationIds.length * 4;
    feasibility += appliedMitigationIds.length * 3;
  }

  const nextScores: DimensionScores = {
    clarity: clamp(clarity, 18, 98),
    feasibility: clamp(feasibility, 18, 98),
    impact: clamp(impact, 20, 98),
    risk: clamp(risk, 10, 92),
  };

  const riskControl = 100 - nextScores.risk;
  const nextReadiness = clamp(
    nextScores.clarity * 0.28 +
      nextScores.feasibility * 0.28 +
      nextScores.impact * 0.26 +
      riskControl * 0.18,
    18,
    98
  );

  const nextVerdict = computeVerdict(nextReadiness, nextScores.risk);

  const mitigationSteps: ActionStep[] = appliedMitigationIds
    .map((bsId): ActionStep | null => {
      const found: BlindSpot | undefined = base.blindSpots.find((b) => b.id === bsId);
      if (!found) return null;
      const stepId = `mit-${bsId}`;
      return {
        id: stepId,
        phase: 'Mitigation',
        task: `Lock safeguard for "${found.title}": ${found.mitigation}`,
        owner: 'Lead',
        effort: 'Priority',
        completed: completedMitigationStepIds.includes(stepId),
      };
    })
    .filter((s): s is ActionStep => s !== null);

  return {
    ...base,
    scores: nextScores,
    readinessScore: nextReadiness,
    verdict: nextVerdict,
    executiveSummary:
      notes.length > 0 || mitigationSteps.length > 0
        ? `${base.executiveSummary} [Simulated with ${[...notes, mitigationSteps.length > 0 ? `${mitigationSteps.length} mitigation(s) applied` : ''].filter(Boolean).join(', ')}.]`
        : base.executiveSummary,
    actionPlan: [...mitigationSteps, ...base.actionPlan],
  };
}
