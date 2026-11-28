import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_GOALS = new Set([
  'launch-mvp',
  'product-feature',
  'technical-architecture',
  'growth-strategy',
  'pivot-decision',
]);

const ALLOWED_TIMEFRAMES = new Set(['48-hours', '2-weeks', '1-quarter', '6-months']);
const ALLOWED_RISKS = new Set(['conservative', 'balanced', 'aggressive']);

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function clampScore(val: unknown, fallback: number): number {
  const num = typeof val === 'number' && Number.isFinite(val) ? val : fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: isGeminiConfigured(),
    });
  });

  app.post('/api/evaluate', async (req, res) => {
    const body = req.body ?? {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const goal = typeof body.goal === 'string' && ALLOWED_GOALS.has(body.goal) ? body.goal : 'launch-mvp';
    const timeframe =
      typeof body.timeframe === 'string' && ALLOWED_TIMEFRAMES.has(body.timeframe)
        ? body.timeframe
        : '2-weeks';
    const riskTolerance =
      typeof body.riskTolerance === 'string' && ALLOWED_RISKS.has(body.riskTolerance)
        ? body.riskTolerance
        : 'balanced';

    if (!prompt || prompt.length < 8) {
      res.status(400).json({ error: 'Please provide at least 8 characters describing your idea or decision.' });
      return;
    }

    if (prompt.length > 6000) {
      res.status(400).json({ error: 'Input exceeds maximum length of 6,000 characters.' });
      return;
    }

    if (!isGeminiConfigured()) {
      res.json({
        configured: false,
        reason: 'GEMINI_API_KEY is not configured; using built-in deterministic engine.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = [
        'You are VerdictAI, a pragmatic senior product strategist and staff software architect.',
        'Evaluate the builder input rigorously and concisely.',
        'Return strictly valid JSON matching the requested schema.',
        'Scores are integers from 0 to 100:',
        '- clarity: how well-defined the user, problem, and success criteria are',
        '- feasibility: how realistic execution is within the given timeframe',
        '- impact: strategic leverage and user value upside',
        '- risk: risk exposure (0 = minimal risk, 100 = severe risk)',
        '- readinessScore: overall go/no-go readiness from 0 to 100',
        'Verdict must be exactly one of: "Proceed", "Proceed with Caution", "Validate First", "Reconsider".',
        'Keep every string crisp, concrete, and tailored specifically to the input—no generic filler.',
      ].join('\n');

      const userContent = [
        `Idea / Decision Input:\n${prompt}`,
        '',
        `Context:`,
        `- Goal: ${goal}`,
        `- Timeframe: ${timeframe}`,
        `- Risk Tolerance: ${riskTolerance}`,
      ].join('\n');

      const callGemini = () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userContent,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                verdict: { type: Type.STRING },
                readinessScore: { type: Type.INTEGER },
                executiveSummary: { type: Type.STRING },
                keyAssumption: { type: Type.STRING },
                scores: {
                  type: Type.OBJECT,
                  properties: {
                    clarity: { type: Type.INTEGER },
                    feasibility: { type: Type.INTEGER },
                    impact: { type: Type.INTEGER },
                    risk: { type: Type.INTEGER },
                  },
                  required: ['clarity', 'feasibility', 'impact', 'risk'],
                },
                rationales: {
                  type: Type.OBJECT,
                  properties: {
                    clarity: { type: Type.STRING },
                    feasibility: { type: Type.STRING },
                    impact: { type: Type.STRING },
                    risk: { type: Type.STRING },
                  },
                  required: ['clarity', 'feasibility', 'impact', 'risk'],
                },
                blindSpots: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      severity: { type: Type.STRING },
                      detail: { type: Type.STRING },
                      mitigation: { type: Type.STRING },
                    },
                    required: ['title', 'severity', 'detail', 'mitigation'],
                  },
                },
                tradeOffOptionATitle: { type: Type.STRING },
                tradeOffOptionBTitle: { type: Type.STRING },
                tradeOffMatrix: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      dimension: { type: Type.STRING },
                      optionA: { type: Type.STRING },
                      optionB: { type: Type.STRING },
                      recommendation: { type: Type.STRING },
                    },
                    required: ['dimension', 'optionA', 'optionB', 'recommendation'],
                  },
                },
                actionPlan: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phase: { type: Type.STRING },
                      task: { type: Type.STRING },
                      owner: { type: Type.STRING },
                      effort: { type: Type.STRING },
                    },
                    required: ['phase', 'task', 'owner', 'effort'],
                  },
                },
              },
              required: [
                'title',
                'verdict',
                'readinessScore',
                'executiveSummary',
                'keyAssumption',
                'scores',
                'rationales',
                'blindSpots',
                'tradeOffOptionATitle',
                'tradeOffOptionBTitle',
                'tradeOffMatrix',
                'actionPlan',
              ],
            },
          },
        });

      let response;
      try {
        response = await callGemini();
      } catch (firstErr) {
        const msg = firstErr instanceof Error ? firstErr.message : '';
        if (msg.includes('503') || msg.includes('429') || msg.includes('UNAVAILABLE')) {
          await new Promise((r) => setTimeout(r, 600));
          response = await callGemini();
        } else {
          throw firstErr;
        }
      }

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText);

      const allowedVerdicts = new Set([
        'Proceed',
        'Proceed with Caution',
        'Validate First',
        'Reconsider',
      ]);
      const verdict = allowedVerdicts.has(parsed.verdict) ? parsed.verdict : 'Proceed with Caution';

      const normalized = {
        configured: true,
        report: {
          id: `vrd-${Date.now().toString(36)}`,
          createdAt: new Date().toISOString(),
          title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'Evaluation Report',
          input: { prompt, goal, timeframe, riskTolerance },
          verdict,
          readinessScore: clampScore(parsed.readinessScore, 70),
          executiveSummary: String(parsed.executiveSummary || ''),
          keyAssumption: String(parsed.keyAssumption || ''),
          scores: {
            clarity: clampScore(parsed.scores?.clarity, 70),
            feasibility: clampScore(parsed.scores?.feasibility, 70),
            impact: clampScore(parsed.scores?.impact, 70),
            risk: clampScore(parsed.scores?.risk, 40),
          },
          rationales: {
            clarity: String(parsed.rationales?.clarity || ''),
            feasibility: String(parsed.rationales?.feasibility || ''),
            impact: String(parsed.rationales?.impact || ''),
            risk: String(parsed.rationales?.risk || ''),
          },
          blindSpots: Array.isArray(parsed.blindSpots)
            ? parsed.blindSpots.slice(0, 5).map((item: Record<string, unknown>, idx: number) => ({
                id: `bs-${idx + 1}`,
                title: String(item.title || 'Execution Risk'),
                severity:
                  item.severity === 'High' || item.severity === 'Medium' || item.severity === 'Low'
                    ? item.severity
                    : 'Medium',
                detail: String(item.detail || ''),
                mitigation: String(item.mitigation || ''),
              }))
            : [],
          tradeOffOptionATitle: String(parsed.tradeOffOptionATitle || 'Option A'),
          tradeOffOptionBTitle: String(parsed.tradeOffOptionBTitle || 'Option B'),
          tradeOffMatrix: Array.isArray(parsed.tradeOffMatrix)
            ? parsed.tradeOffMatrix.slice(0, 5).map((row: Record<string, unknown>) => ({
                dimension: String(row.dimension || 'Trade-off'),
                optionA: String(row.optionA || ''),
                optionB: String(row.optionB || ''),
                recommendation:
                  row.recommendation === 'Option A' ||
                  row.recommendation === 'Option B' ||
                  row.recommendation === 'Hybrid'
                    ? row.recommendation
                    : 'Hybrid',
              }))
            : [],
          actionPlan: Array.isArray(parsed.actionPlan)
            ? parsed.actionPlan.slice(0, 6).map((step: Record<string, unknown>, idx: number) => ({
                id: `step-${idx + 1}`,
                phase: String(step.phase || `Step ${idx + 1}`),
                task: String(step.task || ''),
                owner: String(step.owner || 'Builder'),
                effort: String(step.effort || '1 day'),
                completed: false,
              }))
            : [],
          engine: 'gemini' as const,
          engineLabel: 'Gemini Live Analysis',
        },
      };

      res.json(normalized);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Upstream evaluation error';
      res.status(502).json({
        configured: true,
        error: `Gemini API call failed: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VerdictAI server listening on http://localhost:${PORT}`);
  });
}

startServer();
