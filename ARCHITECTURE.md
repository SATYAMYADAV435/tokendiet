# Architecture

## Diagram

```mermaid
flowchart TD
    U[Visitor] -->|plain English| INTAKE[POST /api/intake]
    U -->|manual form| UI[Optimizer UI<br/>localStorage persist]
    INTAKE -->|key set + budget left| LLM[Gemini / OpenAI<br/>extraction only]
    LLM --> ZOD{zod schema<br/>valid?}
    ZOD -->|yes| UI
    ZOD -->|no| HEUR[Heuristic parser]
    INTAKE -->|no key / cap hit| HEUR
    HEUR --> UI
    UI --> ENGINE[Deterministic cost engine<br/>downgrade → routing → batch → caching]
    ENGINE --> RESULTS[Results + lever chart<br/>+ top-3 per line]
    RESULTS -->|share| SHARE[/r/code + dynamic OG image/]
    RESULTS -->|email after value| LEADS[POST /api/leads]
    LEADS -->|env set| SB[(Supabase leads table)]
    LEADS -->|env set| RESEND[Resend notification]
    LEADS -->|env unset| HONEST[503 honest status<br/>nothing stored]
```

## Data flow

1. The visitor describes a workload in plain English or fills the
   form. Intake text (≤4000 chars, 10/hour/IP) goes to `/api/intake`.
2. If an LLM key is configured and the daily spend cap has room, the
   model extracts structured fields; zod validation rejects anything
   malformed or referencing an unknown model. Otherwise a
   deterministic heuristic parser extracts what it can. Either way the
   fields land in the editable form with guesses named — the user
   reviews before trusting.
3. The cost engine (`src/lib/engine.ts`) runs in the browser on every
   keystroke: pure functions over the price catalogue
   (`src/lib/models.ts`), no network, no LLM. Lever contributions sum
   exactly to the headline saving (tested).
4. Sharing encodes the workload lines (models/volumes only) into
   `/r/<code>`; the server recomputes the report and renders a
   dynamic OG image via `next/og`.
5. Lead capture posts to `/api/leads` (5/hour/IP, honeypot, zod).
   With env vars it writes to Supabase via PostgREST and/or emails
   via Resend; without them it returns an honest not-configured
   status. Workload numbers are never stored server-side unless the
   user submits the lead form (and then only the headline figures).

## Stack rationale

- **Next.js (App Router) + TypeScript + Tailwind**: one deployable
  unit for UI, API routes and OG images; type safety across the
  engine/schema boundary; no chart library (CSS bars) to keep the
  bundle and dependency surface small.
- **Zod** at every trust boundary: LLM output, API inputs, share-link
  decoding.
- **REST calls instead of provider SDKs** for Gemini/OpenAI/Supabase/
  Resend: four tiny fetch wrappers, no SDK version churn, and the
  whole thing runs with zero keys configured.
- **Vitest** for engine/schema tests; GitHub Actions CI runs lint,
  typecheck, tests, build.

## LLM cost and latency bounds

- One intake call: ≤4000 input chars, ≤1024 output tokens, small
  model (gemini-3.5-flash-lite / gpt-6-luna), temperature 0, 20s
  timeout. Estimated ≤$0.002/call for cap accounting.
- Hard daily cap `LLM_DAILY_BUDGET_USD` (default $1 ≈ 500 parses).
  Past the cap, intake degrades to the free heuristic — the tool
  never breaks and never overspends.
- Latency: intake is the only slow path (typically 1–3s); results
  recompute locally in well under a frame.

## Scaling to 10k reports/day

10k reports/day is ~0.12 reports/sec average, maybe 1–2/sec peak —
trivial for this shape, because reports are computed client-side and
share pages are stateless recomputations:

- **Static/edge**: home page is static; `/r/<code>` is a pure
  function of the URL and can be CDN-cached per code; OG images cache
  the same way.
- **Intake**: worst case 10k LLM parses ≈ $20/day at list prices —
  the spend cap would (correctly) push most traffic to the heuristic
  unless the budget is raised deliberately. Move rate-limit/spend
  state to Redis/KV so caps hold across instances.
- **Leads**: a few hundred writes/day at realistic conversion;
  Supabase/Postgres handles this without thought. Add a queue only
  if email volume demands it.
- **Prices**: catalogue is a typed file; at scale it becomes a
  scheduled job that diffs official pricing pages and opens a PR —
  human-reviewed, because a wrong price silently corrupts every
  report.
- First real bottleneck would be abuse (scraping the intake endpoint
  as a free LLM), addressed by the caps above plus, if needed, a
  CAPTCHA after N free parses per IP.
