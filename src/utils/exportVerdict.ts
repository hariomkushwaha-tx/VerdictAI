import {
  GOAL_LABELS,
  RISK_LABELS,
  TIMEFRAME_LABELS,
  VerdictReport,
} from '../types/verdict';

export function verdictToMarkdown(report: VerdictReport): string {
  const completedCount = report.actionPlan.filter((s) => s.completed).length;

  const lines: string[] = [
    `# ${report.title}`,
    '',
    `**Verdict:** ${report.verdict} | **Readiness Score:** ${report.readinessScore}/100`,
    `**Context:** ${GOAL_LABELS[report.input.goal]} · ${TIMEFRAME_LABELS[report.input.timeframe]} · ${RISK_LABELS[report.input.riskTolerance]} Risk Tolerance`,
    `**Engine:** ${report.engineLabel} · **Evaluated:** ${new Date(report.createdAt).toLocaleString()}`,
    '',
    `## Executive Summary`,
    report.executiveSummary,
    '',
    `**Critical Assumption to Validate:** ${report.keyAssumption}`,
    '',
    `## Dimension Breakdown`,
    `- **Clarity:** ${report.scores.clarity}/100 — ${report.rationales.clarity}`,
    `- **Feasibility:** ${report.scores.feasibility}/100 — ${report.rationales.feasibility}`,
    `- **Impact:** ${report.scores.impact}/100 — ${report.rationales.impact}`,
    `- **Risk Exposure:** ${report.scores.risk}/100 — ${report.rationales.risk}`,
    '',
    `## Key Blind Spots & Risks`,
    ...report.blindSpots.flatMap((bs) => [
      `### [${bs.severity}] ${bs.title}`,
      `${bs.detail}`,
      `- **Mitigation:** ${bs.mitigation}`,
      '',
    ]),
    `## Trade-Off Matrix`,
    `| Dimension | ${report.tradeOffOptionATitle} | ${report.tradeOffOptionBTitle} | Recommendation |`,
    `| --- | --- | --- | --- |`,
    ...report.tradeOffMatrix.map(
      (row) => `| ${row.dimension} | ${row.optionA} | ${row.optionB} | ${row.recommendation} |`
    ),
    '',
    `## Actionable Next Steps (${completedCount}/${report.actionPlan.length} Completed)`,
    ...report.actionPlan.map(
      (step) =>
        `- [${step.completed ? 'x' : ' '}] **${step.phase}:** ${step.task} _(${step.owner} · ${step.effort})_`
    ),
    '',
    `---`,
    `_Generated with VerdictAI · Arbiter Hacks V1_`,
  ];

  return lines.join('\n');
}

export function verdictToSummaryText(report: VerdictReport): string {
  const topRisks = report.blindSpots
    .slice(0, 2)
    .map((b) => `- [${b.severity}] ${b.title}`)
    .join('\n');

  const nextStep = report.actionPlan.find((s) => !s.completed) ?? report.actionPlan[0];

  return [
    `VerdictAI Report: ${report.title}`,
    `Verdict: ${report.verdict} (${report.readinessScore}/100)`,
    `Scores -> Clarity ${report.scores.clarity} | Feasibility ${report.scores.feasibility} | Impact ${report.scores.impact} | Risk ${report.scores.risk}`,
    '',
    `Summary: ${report.executiveSummary}`,
    '',
    `Top Blind Spots:\n${topRisks}`,
    '',
    nextStep ? `Immediate Next Step (${nextStep.phase}): ${nextStep.task}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function verdictToJson(report: VerdictReport): string {
  return JSON.stringify(report, null, 2);
}

export function verdictToPitchBrief(report: VerdictReport): string {
  const topRisk = report.blindSpots[0];
  const recommendedSteps = report.actionPlan
    .slice(0, 3)
    .map((s, idx) => `${idx + 1}. [${s.phase}] ${s.task}`)
    .join('\n');

  return [
    `PITCH & DECISION BRIEF — ${report.title}`,
    `==================================================`,
    `Verdict: ${report.verdict} (Readiness: ${report.readinessScore}/100)`,
    `Scope: ${GOAL_LABELS[report.input.goal]} | Horizon: ${TIMEFRAME_LABELS[report.input.timeframe]}`,
    '',
    `1. Core Thesis`,
    report.executiveSummary,
    '',
    `2. Score Profile`,
    `Clarity ${report.scores.clarity}/100 · Feasibility ${report.scores.feasibility}/100 · Impact ${report.scores.impact}/100 · Risk ${report.scores.risk}/100`,
    '',
    `3. Primary Risk & Mitigation`,
    topRisk
      ? `${topRisk.title} (${topRisk.severity}): ${topRisk.mitigation}`
      : 'No critical risks flagged.',
    '',
    `4. Critical Assumption to Prove`,
    report.keyAssumption,
    '',
    `5. First 3 Execution Milestones`,
    recommendedSteps,
  ].join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'verdict-report'
  );
}
