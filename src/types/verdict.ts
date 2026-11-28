export type EvaluationGoal =
  | 'launch-mvp'
  | 'product-feature'
  | 'technical-architecture'
  | 'growth-strategy'
  | 'pivot-decision';

export type Timeframe = '48-hours' | '2-weeks' | '1-quarter' | '6-months';

export type RiskTolerance = 'conservative' | 'balanced' | 'aggressive';

export type VerdictStatus =
  | 'Proceed'
  | 'Proceed with Caution'
  | 'Validate First'
  | 'Reconsider';

export type SeverityLevel = 'High' | 'Medium' | 'Low';

export interface EvaluationInput {
  prompt: string;
  goal: EvaluationGoal;
  timeframe: Timeframe;
  riskTolerance: RiskTolerance;
}

export interface DimensionScores {
  clarity: number;
  feasibility: number;
  impact: number;
  risk: number;
}

export interface DimensionRationales {
  clarity: string;
  feasibility: string;
  impact: string;
  risk: string;
}

export interface BlindSpot {
  id: string;
  title: string;
  severity: SeverityLevel;
  detail: string;
  mitigation: string;
}

export interface TradeOffRow {
  dimension: string;
  optionA: string;
  optionB: string;
  recommendation: 'Option A' | 'Option B' | 'Hybrid';
}

export interface ActionStep {
  id: string;
  phase: string;
  task: string;
  owner: string;
  effort: string;
  completed: boolean;
}

export interface VerdictReport {
  id: string;
  createdAt: string;
  title: string;
  input: EvaluationInput;
  verdict: VerdictStatus;
  readinessScore: number;
  executiveSummary: string;
  keyAssumption: string;
  scores: DimensionScores;
  rationales: DimensionRationales;
  blindSpots: BlindSpot[];
  tradeOffOptionATitle: string;
  tradeOffOptionBTitle: string;
  tradeOffMatrix: TradeOffRow[];
  actionPlan: ActionStep[];
  engine: 'gemini' | 'heuristic';
  engineLabel: string;
}

export interface SamplePreset {
  id: string;
  label: string;
  category: string;
  summary: string;
  input: EvaluationInput;
}

export const GOAL_LABELS: Record<EvaluationGoal, string> = {
  'launch-mvp': 'Launch MVP',
  'product-feature': 'Ship Product Feature',
  'technical-architecture': 'Technical Architecture',
  'growth-strategy': 'Pricing & Growth',
  'pivot-decision': 'Strategic Pivot',
};

export const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  '48-hours': '48 Hours (Hackathon)',
  '2-weeks': '2 Weeks (Sprint)',
  '1-quarter': '1 Quarter (90 Days)',
  '6-months': '6 Months (Roadmap)',
};

export const RISK_LABELS: Record<RiskTolerance, string> = {
  conservative: 'Conservative',
  balanced: 'Balanced',
  aggressive: 'Aggressive',
};
