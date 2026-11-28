# VerdictAI

**Built for Arbiter Hacks V1 (Open Innovation)**

VerdictAI turns raw, uncertain ideas into clear, structured decisions in seconds. Instead of overthinking or getting stuck in blind spots, builders enter an idea or choose a one-click sample and immediately get a Readiness Score, hidden risks, trade-off comparisons, and an interactive action checklist—built for Arbiter Hacks V1 with an instant, zero-setup experience that works reliably out of the box.

---

## Problem

Builders and hackathon teams spend hours debating direction or diving straight into code without pressure-testing scope, hidden execution risks, or simpler alternatives. Generic chat threads produce walls of prose that are hard to compare, track, or share with teammates.

## Solution

VerdictAI structures raw input into an actionable decision brief in seconds:

- **Input Studio**: Describe an idea, select Goal, Timeframe, and Risk Tolerance, or launch one of **4 Sample Presets** in one click.
- **Structured Verdict Dashboard**:
  - **Verdict Classification & Readiness Score (0–100)** across **Clarity**, **Feasibility**, **Impact**, and **Risk Exposure**.
  - **4-Axis Decision Footprint Radar**: Clean inline SVG footprint chart visualizing clarity, feasibility, impact, and safety balance.
  - **What-If Stress Test Simulator**: Toggle live constraints (`Cut Scope 50%`, `5-User Pre-Test`, `48h Crunch Mode`, `Strict Compliance`) or lock Blind Spot mitigations to see instant Readiness Score deltas.
  - **Key Blind Spots & Risks** with severity labels, concrete mitigations, and one-click mitigation locking.
  - **Trade-Off Matrix** comparing Option A vs. Option B (or Full Build vs. Lean Phased Rollout) with a recommended path.
  - **Actionable Next Steps Checklist** with interactive checkboxes saved to `localStorage`.
- **Head-to-Head Side-by-Side Comparison**: Compare any two saved evaluations with an overlaid radar chart, metric deltas, and winner recommendation.
- **Saved Verdicts History & Export**: Pre-seeded sample archive plus persistent `localStorage` history with search, reload, **Pitch Brief** copy, **Markdown**, and **JSON** exports.
- **60-Second Demo Walkthrough**: Built-in guided 4-step tour (`Demo Tour`) that demonstrates `Input -> Verdict -> Checklist -> Saved History` smoothly for live demos.
- **Light & Dark Editorial Theme**: Persisted theme toggle designed for crisp legibility.

---

## Architecture

VerdictAI uses a **Dual-Engine Evaluation Pipeline** so it works 100% reliably out-of-the-box with zero API keys while supporting live LLM analysis when configured:

```text
React + Tailwind CSS Frontend (Vite)
  ├── InputStudio & Sample Presets
  ├── VerdictDashboard & Interactive Checklist
  ├── HistoryDrawer (localStorage) & Markdown/JSON Exporters
  └── Dual-Engine Client Router
        ├── POST /api/evaluate (Express + @google/genai, if GEMINI_API_KEY is set)
        └── Deterministic Heuristic Engine (src/engine/heuristicEngine.ts fallback)
```

### Why Dual-Engine?
1. **Zero-Key Out-of-the-Box Reliability**: If deployed as a static site (e.g., Vercel static build) or run locally without `GEMINI_API_KEY`, `heuristicEngine.ts` parses target users, metrics, technical complexity, compliance surface, comparisons (`vs` / `or`), and timeframe constraints to produce deterministic, tailored verdicts.
2. **Optional Live Gemini Integration**: When running with `server.ts` and a valid server-side `GEMINI_API_KEY`, `/api/evaluate` uses `@google/genai` (`gemini-4-hydrogen`) with strict JSON `responseSchema` validation. API keys stay strictly on the server.

---

## Project Structure

```text
├── index.html                        # Fonts, metadata, zero-flash theme script
├── server.ts                         # Express server + Vite middleware + /api/evaluate
├── src/
│   ├── App.tsx                       # Main workspace orchestration & state
│   ├── index.css                     # Tailwind CSS v4 + dark variant + typography tokens
│   ├── data/
│   │   └── presets.ts                # 4 one-click sample presets
│   ├── engine/
│   │   └── heuristicEngine.ts        # Deterministic heuristic evaluation engine
│   ├── types/
│   │   └── verdict.ts                # Shared TypeScript interfaces and label maps
│   ├── utils/
│   │   └── exportVerdict.ts          # Markdown, JSON, and summary export helpers
│   └── components/
│       ├── Header.tsx                # Top navigation bar
│       ├── InputStudio.tsx           # Prompt input, presets, and context selectors
│       ├── VerdictDashboard.tsx      # Score bars, blind spots, trade-offs, checklist
│       ├── HistoryDrawer.tsx         # Saved verdicts drawer with search & export
│       ├── DemoWalkthrough.tsx       # 4-step interactive 60-second demo guide
│       └── MethodologySection.tsx    # Scoring model explanation
└── package.json
```

---

## Local Setup & Development

### Prerequisites
- Node.js `>= 20` (tested on Node `22.x`)
- npm

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Locally (Zero-Config Heuristic Mode)
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000). No environment variables or API keys are required.

### 3. Optional: Enable Live Gemini Evaluation
Create a `.env` file (never commit `.env` to Git):
```env
GEMINI_API_KEY="your_gemini_api_key_here"
```
Restart `npm run dev`. VerdictAI will automatically detect `GEMINI_API_KEY` on `/api/health` and route evaluations through `/api/evaluate`.

---

## Verification & Testing

Run TypeScript typechecking and production bundling:
```bash
npm run lint
npm run build
```

Run the production server locally:
```bash
NODE_ENV=production npm start
```

---

## Deploying to Vercel

VerdictAI builds cleanly as a static Vite application with zero required server secrets:

1. Push this repository to GitHub.
2. Import the repository in **Vercel**.
3. Use the default Vite preset:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Deploy—the built-in deterministic heuristic engine runs directly in the browser with zero configuration.
