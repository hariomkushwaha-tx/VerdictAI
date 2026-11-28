import {
  ActionStep,
  BlindSpot,
  DimensionRationales,
  DimensionScores,
  EvaluationInput,
  GOAL_LABELS,
  RISK_LABELS,
  TIMEFRAME_LABELS,
  TradeOffRow,
  VerdictReport,
  VerdictStatus,
} from '../types/verdict';

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function extractTopicTitle(prompt: string, goal: EvaluationInput['goal']): string {
  const cleaned = prompt.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return `${GOAL_LABELS[goal]} Evaluation`;
  }

  const vsMatch = cleaned.match(/(.{8,48}?)\s+(?:vs\.?|versus|or)\s+(.{6,48}?)(?:[,.?]|$)/i);
  if (vsMatch) {
    const left = vsMatch[1].replace(/^(should we|whether to|comparing|build)\s+/i, '').trim();
    const right = vsMatch[2].replace(/\s+(before|for|with|when).*$/i, '').trim();
    if (left.length > 3 && right.length > 3) {
      return `${capitalizeFirst(left)} vs. ${capitalizeFirst(right)}`.slice(0, 72);
    }
  }

  const firstSentence = cleaned.split(/[.!?\n]/)[0].trim();
  const words = firstSentence.split(/\s+/).slice(0, 9).join(' ');
  const trimmed = words.replace(/[,;:\-]+$/, '');
  return trimmed.length > 64 ? `${trimmed.slice(0, 61)}...` : capitalizeFirst(trimmed);
}

function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

interface SignalProfile {
  hasTargetUser: boolean;
  hasMetricOrTarget: boolean;
  hasComparison: boolean;
  hasTechComplexity: boolean;
  hasComplianceOrSecurity: boolean;
  hasMarketplaceLiquidity: boolean;
  hasPricingChange: boolean;
  hasOfflineOrHardware: boolean;
  hasAiDependency: boolean;
  optionA: string;
  optionB: string;
}

function analyzeSignals(prompt: string): SignalProfile {
  const lower = prompt.toLowerCase();

  const hasTargetUser =
    /\b(users?|customers?|teams?|founders?|engineers?|developers?|technicians?|students?|doctors?|clinics?|merchants?|creators?|buyers?|sellers?|startups?|b2b|b2c|enterprise|solo)\b/.test(
      lower
    );

  const hasMetricOrTarget =
    /(\d+%|\$\d+|\d+\s*(users?|customers?|teams?|seconds?|ms|days?|hours?|weeks?|months?)|retention|conversion|latency|revenue|arr|mrr|nps|metric)/.test(
      lower
    );

  const vsMatch = prompt.match(/([^.!?\n]{5,44}?)\s+(?:vs\.?|versus|\bor\b)\s+([^.!?\n]{5,44})/i);
  const hasComparison = Boolean(vsMatch);

  const optionA = vsMatch
    ? capitalizeFirst(vsMatch[1].replace(/^(should (our|we)|do we|building|use)\s+/i, '').trim()).slice(0, 42)
    : 'Full-Scope Implementation';
  const optionB = vsMatch
    ? capitalizeFirst(vsMatch[2].replace(/\s+(before|when|after|to|for)\s+.*$/i, '').trim()).slice(0, 42)
    : 'Lean Phased Rollout';

  const hasTechComplexity =
    /\b(microservices?|distributed|kubernetes|k8s|blockchain|custom model|fine-tun|multi-tenant|real-time|sync|compiler|federated|event-driven|migration|rewrite)\b/.test(
      lower
    );

  const hasComplianceOrSecurity =
    /\b(hipaa|gdpr|soc2|pci|compliance|medical|patient|financial|payment|auth|security|encryption|pii)\b/.test(
      lower
    );

  const hasMarketplaceLiquidity =
    /\b(marketplace|two-sided|buyers? and sellers?|matching|network effect|community platform)\b/.test(
      lower
    );

  const hasPricingChange = /\b(pricing|monetiz|subscription|usage-based|freemium|tier|seat|billing|charge)\b/.test(
    lower
  );

  const hasOfflineOrHardware = /\b(offline|pwa|indexeddb|sync|hardware|iot|sensor|bluetooth|camera|drone|edge)\b/.test(
    lower
  );

  const hasAiDependency = /\b(ai|llm|agent|gpt|gemini|rag|embedding|vector|copilot|ml|model)\b/.test(lower);

  return {
    hasTargetUser,
    hasMetricOrTarget,
    hasComparison,
    hasTechComplexity,
    hasComplianceOrSecurity,
    hasMarketplaceLiquidity,
    hasPricingChange,
    hasOfflineOrHardware,
    hasAiDependency,
    optionA,
    optionB,
  };
}

export function evaluateWithHeuristic(input: EvaluationInput): VerdictReport {
  const prompt = input.prompt.trim();
  const words = prompt.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const signals = analyzeSignals(prompt);
  const seed = hashString(`${prompt}|${input.goal}|${input.timeframe}|${input.riskTolerance}`);
  const jitter = (offset: number) => ((seed >> offset) % 5) - 2; // deterministic -2..+2

  // 1. Clarity Score
  let clarity = 42;
  if (wordCount >= 18) clarity += 16;
  else if (wordCount >= 10) clarity += 9;
  else clarity -= 8;
  if (wordCount >= 35) clarity += 8;
  if (signals.hasTargetUser) clarity += 13;
  if (signals.hasMetricOrTarget) clarity += 12;
  if (signals.hasComparison) clarity += 6;
  clarity = clamp(clarity + jitter(1), 28, 96);

  // 2. Feasibility Score
  let feasibility = 72;
  if (input.timeframe === '48-hours') feasibility -= 12;
  if (input.timeframe === '2-weeks') feasibility -= 4;
  if (input.timeframe === '6-months') feasibility += 6;

  if (signals.hasTechComplexity) {
    feasibility -= input.timeframe === '48-hours' ? 24 : input.timeframe === '2-weeks' ? 14 : 7;
  }
  if (signals.hasOfflineOrHardware) {
    feasibility -= input.timeframe === '48-hours' ? 10 : 5;
  }
  if (signals.hasComplianceOrSecurity) feasibility -= 8;
  if (signals.hasMarketplaceLiquidity) feasibility -= 11;
  if (wordCount < 10) feasibility -= 8;
  feasibility = clamp(feasibility + jitter(3), 26, 95);

  // 3. Impact Score
  let impact = 64;
  if (signals.hasTargetUser) impact += 9;
  if (signals.hasMetricOrTarget) impact += 10;
  if (signals.hasPricingChange || input.goal === 'growth-strategy') impact += 7;
  if (signals.hasAiDependency || signals.hasOfflineOrHardware) impact += 6;
  if (input.goal === 'technical-architecture' && signals.hasTechComplexity) impact += 4;
  if (wordCount < 12) impact -= 10;
  impact = clamp(impact + jitter(5), 35, 95);

  // 4. Risk Exposure Score (0 = minimal risk, 100 = severe risk)
  let risk = 34;
  if (signals.hasTechComplexity) risk += 15;
  if (signals.hasComplianceOrSecurity) risk += 14;
  if (signals.hasMarketplaceLiquidity) risk += 18;
  if (signals.hasPricingChange) risk += 12;
  if (signals.hasAiDependency) risk += 9;
  if (signals.hasOfflineOrHardware) risk += 8;
  if (!signals.hasTargetUser) risk += 10;
  if (!signals.hasMetricOrTarget) risk += 7;
  if (input.timeframe === '48-hours' && signals.hasTechComplexity) risk += 12;
  if (input.riskTolerance === 'conservative') risk += 5;
  if (input.riskTolerance === 'aggressive') risk -= 5;
  risk = clamp(risk + jitter(7), 16, 88);

  const scores: DimensionScores = {
    clarity,
    feasibility,
    impact,
    risk,
  };

  // Weighted readiness score: rewards clarity, feasibility, impact, and low risk
  const riskControl = 100 - risk;
  const readinessScore = clamp(
    clarity * 0.28 + feasibility * 0.28 + impact * 0.26 + riskControl * 0.18,
    20,
    96
  );

  let verdict: VerdictStatus;
  if (readinessScore >= 76 && risk <= 48) {
    verdict = 'Proceed';
  } else if (readinessScore >= 60 && risk <= 64) {
    verdict = 'Proceed with Caution';
  } else if (readinessScore >= 44) {
    verdict = 'Validate First';
  } else {
    verdict = 'Reconsider';
  }

  // Conservative risk tolerance raises bar for direct Proceed
  if (input.riskTolerance === 'conservative' && verdict === 'Proceed' && risk > 36) {
    verdict = 'Proceed with Caution';
  }

  const rationales: DimensionRationales = {
    clarity:
      clarity >= 75
        ? 'Problem framing, target user, and success boundaries are concrete enough to execute immediately.'
        : clarity >= 55
          ? 'Core direction is clear, though tightening target user segment and measurable success criteria will prevent drift.'
          : 'Input is still broad; define who the primary user is and what observable outcome proves success.',
    feasibility:
      feasibility >= 75
        ? `Scope aligns well with the ${TIMEFRAME_LABELS[input.timeframe].toLowerCase()} execution window.`
        : feasibility >= 55
          ? `Achievable within ${TIMEFRAME_LABELS[input.timeframe].toLowerCase()}, provided secondary integrations are deferred.`
          : `Ambitious technical or coordination surface for a ${TIMEFRAME_LABELS[input.timeframe].toLowerCase()} horizon; aggressive scoping is essential.`,
    impact:
      impact >= 75
        ? 'High-leverage workflow with clear user value and measurable upside if adoption lands.'
        : 'Moderate upside; sharpen the pain-point urgency so users switch from existing workarounds.',
    risk:
      risk >= 62
        ? 'Elevated execution, adoption, or reliability risk requires staged validation before full commitment.'
        : risk >= 40
          ? 'Manageable risk profile centered on delivery pacing and early user verification.'
          : 'Low structural risk; primary exposure is opportunity cost rather than irreversible technical debt.',
  };

  const title = extractTopicTitle(prompt, input.goal);

  const executiveSummary = buildSummary(title, input, verdict, readinessScore, signals);
  const keyAssumption = buildKeyAssumption(input, signals);
  const blindSpots = buildBlindSpots(input, signals);
  const tradeOffMatrix = buildTradeOffMatrix(input, signals);
  const actionPlan = buildActionPlan(input, signals);

  return {
    id: `vrd-${Date.now().toString(36)}-${(seed % 9999).toString(36)}`,
    createdAt: new Date().toISOString(),
    title,
    input,
    verdict,
    readinessScore,
    executiveSummary,
    keyAssumption,
    scores,
    rationales,
    blindSpots,
    tradeOffOptionATitle: signals.optionA,
    tradeOffOptionBTitle: signals.optionB,
    tradeOffMatrix,
    actionPlan,
    engine: 'heuristic',
    engineLabel: 'Deterministic Heuristic Engine',
  };
}

function buildSummary(
  title: string,
  input: EvaluationInput,
  verdict: VerdictStatus,
  score: number,
  signals: SignalProfile
): string {
  const goalText = GOAL_LABELS[input.goal].toLowerCase();
  const timeText = TIMEFRAME_LABELS[input.timeframe].toLowerCase();

  if (verdict === 'Proceed') {
    return `"${title}" scores ${score}/100 for a ${goalText} initiative over ${timeText}. Strong alignment between user value and delivery constraints makes this ready for immediate execution, provided you lock scope around the core workflow first.`;
  }
  if (verdict === 'Proceed with Caution') {
    const driver = signals.hasTechComplexity
      ? 'architectural complexity'
      : signals.hasPricingChange
        ? 'customer billing sensitivity'
        : signals.hasAiDependency
          ? 'output reliability and latency budgets'
          : 'unvalidated distribution assumptions';
    return `"${title}" scores ${score}/100 as a ${goalText} bet within ${timeText}. The upside is compelling, but ${driver} can quietly stall momentum unless isolated behind an explicit early milestone.`;
  }
  if (verdict === 'Validate First') {
    return `"${title}" scores ${score}/100 under a ${RISK_LABELS[input.riskTolerance].toLowerCase()} risk profile. Key unknowns around ${
      signals.hasTargetUser ? 'feasibility and delivery constraints' : 'target buyer urgency and concrete success metrics'
    } should be tested with a lightweight prototype or customer interviews before committing full engineering cycles.`;
  }
  return `"${title}" scores ${score}/100 because the proposed scope carries high complexity relative to the ${timeText} window and lacks clear validation anchors. Narrow the problem to a single high-pain workflow before building.`;
}

function buildKeyAssumption(input: EvaluationInput, signals: SignalProfile): string {
  if (signals.hasPricingChange) {
    return 'Existing high-usage accounts will expand spend without churning due to unpredictable monthly bills.';
  }
  if (signals.hasMarketplaceLiquidity) {
    return 'You can seed initial supply-side inventory manually before organic buyer demand reaches self-sustaining density.';
  }
  if (signals.hasOfflineOrHardware) {
    return 'Field users will reliably complete the capture-and-sync loop under intermittent connectivity without losing state.';
  }
  if (signals.hasTechComplexity && input.goal === 'technical-architecture') {
    return 'Organizational or scaling bottlenecks justify distributed boundaries more than iteration speed on a single codebase.';
  }
  if (signals.hasAiDependency) {
    return 'Automated outputs meet users’ accuracy bar on edge cases without requiring tedious manual cleanup.';
  }
  if (!signals.hasTargetUser) {
    return 'A specific, reachable buyer segment experiences this problem frequently enough to adopt a dedicated tool.';
  }
  return 'Target users will switch from their current spreadsheet, script, or manual workaround within the first session.';
}

function buildBlindSpots(input: EvaluationInput, signals: SignalProfile): BlindSpot[] {
  const spots: BlindSpot[] = [];

  if (signals.hasTechComplexity) {
    spots.push({
      id: 'bs-complexity',
      title: 'Premature Infrastructure & Coordination Overhead',
      severity: input.timeframe === '48-hours' || input.timeframe === '2-weeks' ? 'High' : 'Medium',
      detail:
        'Splitting services, managing distributed state, or building custom infra early multiplies debugging surface and slows feature iteration.',
      mitigation:
        'Keep one deployable unit with strict internal module boundaries and async queues until real throughput or team size forces a split.',
    });
  }

  if (signals.hasOfflineOrHardware) {
    spots.push({
      id: 'bs-sync',
      title: 'Conflict Resolution & Large Media Sync Failures',
      severity: 'High',
      detail:
        'Offline queues often fail silently when large images, expired auth tokens, or concurrent edits collide on reconnect.',
      mitigation:
        'Store compressed local blobs in IndexedDB with idempotent upload keys, visible sync status, and retry backoff.',
    });
  }

  if (signals.hasAiDependency) {
    spots.push({
      id: 'bs-ai-eval',
      title: 'Silent Hallucinations & Latency Budget Drift',
      severity: 'Medium',
      detail:
        'Unconstrained model outputs or slow reasoning chains degrade user trust and exceed interactive latency expectations.',
      mitigation:
        'Enforce strict JSON schemas, deterministic fallback heuristics when keys/networks fail, and a golden test set of 15 real cases.',
    });
  }

  if (signals.hasPricingChange) {
    spots.push({
      id: 'bs-pricing',
      title: 'Bill Shock & Revenue Cannibalization',
      severity: 'High',
      detail:
        'Sudden switches from predictable seat pricing to metered usage can trigger procurement pushback or cut MRR from low-volume teams.',
      mitigation:
        'Grandfather existing cohorts for 90 days, shadow-bill new usage metrics first, and include a predictable base platform tier + included credits.',
    });
  }

  if (signals.hasComplianceOrSecurity) {
    spots.push({
      id: 'bs-compliance',
      title: 'Data Residency, Auth Boundaries & Audit Trail Gaps',
      severity: 'High',
      detail:
        'Handling regulated or sensitive customer payloads without server-side validation and audit logs blocks enterprise adoption.',
      mitigation:
        'Enforce server-side input validation, explicit role checks, and minimal PII retention from day one.',
    });
  }

  if (!signals.hasTargetUser) {
    spots.push({
      id: 'bs-icp',
      title: 'Undefined Initial Buyer & Distribution Channel',
      severity: 'High',
      detail:
        'Building without naming a concrete first-10 user profile leads to generic features that fail to resonate with any specific buyer.',
      mitigation:
        'Pick one narrow persona with urgent pain and interview 5 practitioners before writing production integration code.',
    });
  }

  if (!signals.hasMetricOrTarget) {
    spots.push({
      id: 'bs-metrics',
      title: 'No Falsifiable Success Threshold',
      severity: 'Medium',
      detail:
        'Without a quantitative target (activation rate, time saved, latency ceiling), it is impossible to tell whether the experiment worked.',
      mitigation:
        'Define 1 primary outcome metric and 1 guardrail metric prior to launch and instrument both on day one.',
    });
  }

  if (spots.length < 3) {
    spots.push({
      id: 'bs-adoption',
      title: 'Day-One Onboarding Friction & Cold-Start Drop-Off',
      severity: 'Medium',
      detail:
        'Even strong solutions lose users in the first 60 seconds if setup requires blank forms, API keys, or heavy manual configuration.',
      mitigation:
        'Ship preloaded sample presets and a guided first-run flow so visitors experience core value immediately.',
    });
  }

  if (spots.length < 4 && input.timeframe === '48-hours') {
    spots.push({
      id: 'bs-demo',
      title: 'Scope Creep Crowding Out End-to-End Polish',
      severity: 'Medium',
      detail:
        'In a 48-hour build, secondary dashboards and auth edge cases frequently leave the primary user journey half-wired at demo time.',
      mitigation:
        'Freeze feature additions 10 hours before submission and rehearse the end-to-end 60-second walkthrough twice.',
    });
  }

  return spots.slice(0, 4);
}

function buildTradeOffMatrix(input: EvaluationInput, signals: SignalProfile): TradeOffRow[] {
  if (signals.hasComparison) {
    return [
      {
        dimension: 'Delivery Velocity',
        optionA: 'Higher upfront setup and cross-boundary coordination cost',
        optionB: 'Faster iteration loop and simpler local debugging',
        recommendation: input.timeframe === '48-hours' || input.timeframe === '2-weeks' ? 'Option B' : 'Hybrid',
      },
      {
        dimension: 'Operational Complexity',
        optionA: 'More moving parts, failure modes, and monitoring overhead',
        optionB: 'Single runtime surface with lower failure surface',
        recommendation: input.riskTolerance === 'conservative' ? 'Option B' : 'Option B',
      },
      {
        dimension: 'Long-Term Scalability',
        optionA: 'Independent scaling and isolated domain ownership',
        optionB: 'Requires clean internal module boundaries to refactor later',
        recommendation: 'Hybrid',
      },
      {
        dimension: 'Reversibility',
        optionA: 'Costly to consolidate once teams and schemas diverge',
        optionB: 'Easy to extract hot paths once real bottlenecks appear',
        recommendation: 'Option B',
      },
    ];
  }

  return [
    {
      dimension: 'Time to First Signal',
      optionA: `Full build requires ${TIMEFRAME_LABELS[input.timeframe].toLowerCase()} before real feedback`,
      optionB: 'Interactive slice ships in <30% of the timeline for live user testing',
      recommendation: 'Option B',
    },
    {
      dimension: 'Engineering Effort',
      optionA: 'High — custom infrastructure, edge cases, and full automation upfront',
      optionB: 'Focused — core happy path automated, edge cases handled cleanly via fallbacks',
      recommendation: input.timeframe === '48-hours' ? 'Option B' : 'Hybrid',
    },
    {
      dimension: 'User Trust & Reliability',
      optionA: 'Polished end-to-end depth once finished, higher delay risk',
      optionB: 'Consistent deterministic behavior immediately, expandable iteratively',
      recommendation: 'Hybrid',
    },
    {
      dimension: 'Scope Reversibility',
      optionA: 'Harder to pivot if core user assumption misses',
      optionB: 'Low sunk cost; insights directly steer phase two',
      recommendation: 'Option B',
    },
  ];
}

function buildActionPlan(input: EvaluationInput, signals: SignalProfile): ActionStep[] {
  const phaseMap: Record<EvaluationInput['timeframe'], string[]> = {
    '48-hours': ['Hours 0–4', 'Hours 4–16', 'Hours 16–30', 'Hours 30–40', 'Hours 40–48'],
    '2-weeks': ['Days 1–2', 'Days 3–5', 'Days 6–9', 'Days 10–12', 'Days 13–14'],
    '1-quarter': ['Weeks 1–2', 'Weeks 3–5', 'Weeks 6–8', 'Weeks 9–11', 'Week 12'],
    '6-months': ['Month 1', 'Months 2–3', 'Month 4', 'Month 5', 'Month 6'],
  };

  const phases = phaseMap[input.timeframe];

  return [
    {
      id: 'step-1',
      phase: phases[0],
      task: signals.hasTargetUser
        ? 'Write a 1-page decision brief locking the primary user persona, single core workflow, and non-goals.'
        : 'Interview 5 target users to lock the exact buyer persona and confirm willingness to switch.',
      owner: 'Product / Lead',
      effort: input.timeframe === '48-hours' ? '2 hrs' : '2 days',
      completed: false,
    },
    {
      id: 'step-2',
      phase: phases[1],
      task: signals.hasComparison
        ? `Prototype the leaner path (${signals.optionB}) with clean interfaces so the core flow works end-to-end.`
        : 'Build the thin vertical slice covering input -> processing -> structured output with deterministic fallbacks.',
      owner: 'Engineering',
      effort: input.timeframe === '48-hours' ? '10 hrs' : '4 days',
      completed: false,
    },
    {
      id: 'step-3',
      phase: phases[2],
      task: signals.hasAiDependency
        ? 'Validate outputs against 10–15 real edge-case prompts and verify schema stability and latency.'
        : signals.hasPricingChange
          ? 'Run shadow billing simulation across the top 20% and bottom 20% of customer accounts to check margin impact.'
          : 'Run structured usability tests with 3–5 real users and log every point of hesitation or failure.',
      owner: 'Product + Eng',
      effort: input.timeframe === '48-hours' ? '6 hrs' : '3 days',
      completed: false,
    },
    {
      id: 'step-4',
      phase: phases[3],
      task: 'Resolve the top High-severity blind spot and instrument primary activation & error metrics.',
      owner: 'Engineering',
      effort: input.timeframe === '48-hours' ? '6 hrs' : '3 days',
      completed: false,
    },
    {
      id: 'step-5',
      phase: phases[4],
      task: 'Ship to initial cohort, review outcome against success threshold, and record go/no-go decision for phase two.',
      owner: 'Team',
      effort: input.timeframe === '48-hours' ? '4 hrs' : '2 days',
      completed: false,
    },
  ];
}
