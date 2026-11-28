import { SamplePreset } from '../types/verdict';

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'preset-hackathon-pwa',
    label: 'Offline Field PWA',
    category: 'Hackathon MVP',
    summary: '48-hour offline-first inspection tool with photo sync and PDF export.',
    input: {
      prompt:
        'Build an offline-first field inspection web app for solar site technicians to capture roof photos, annotate safety hazards, and auto-generate client compliance PDFs when connectivity returns. Target launch: functional prototype with 3 test technicians by Sunday.',
      goal: 'launch-mvp',
      timeframe: '48-hours',
      riskTolerance: 'aggressive',
    },
  },
  {
    id: 'preset-arch-split',
    label: 'Monolith vs. Microservices',
    category: 'Architecture',
    summary: 'Whether a 4-person SaaS team should split billing and webhooks early.',
    input: {
      prompt:
        'Should our 4-engineer B2B logistics startup split our TypeScript monolith into separate microservices for billing, webhooks, and shipment tracking before we hit 50 paying customers, or keep a modular monolith with background job queues?',
      goal: 'technical-architecture',
      timeframe: '1-quarter',
      riskTolerance: 'conservative',
    },
  },
  {
    id: 'preset-code-review',
    label: 'PR Risk Copilots',
    category: 'Product Feature',
    summary: 'Automated database migration and security checks on GitHub pull requests.',
    input: {
      prompt:
        'Add an automated PR risk analyzer to our developer platform that flags destructive SQL migrations, missing auth checks, and N+1 queries before merge. Success metric: catch 80% of high-severity regressions without slowing CI under 20 seconds.',
      goal: 'product-feature',
      timeframe: '2-weeks',
      riskTolerance: 'balanced',
    },
  },
  {
    id: 'preset-pricing-pivot',
    label: 'Seat to Usage Pricing',
    category: 'Growth & Pricing',
    summary: 'Switching a B2B workflow tool from $29/seat to metered execution credits.',
    input: {
      prompt:
        'We want to migrate our B2B automation SaaS (currently $29/seat/month across 180 teams) to pure usage-based pricing charged per workflow run, aiming to lift net dollar retention from 104% to 120% within one quarter.',
      goal: 'growth-strategy',
      timeframe: '1-quarter',
      riskTolerance: 'balanced',
    },
  },
];
