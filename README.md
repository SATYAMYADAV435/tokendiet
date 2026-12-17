# TokenDiet

**Your LLM bill is probably 40% fat.** TokenDiet is a free LLM cost
optimizer built as a lead-generation tool for Meterline (fictional).
Paste your workload — or describe it in plain English — and it shows
exactly what to downgrade, route, batch and cache across OpenAI,
Anthropic, Google Gemini, Mistral, DeepSeek and open-weight models on
Groq/Together, with the maths shown and no savings invented.

- **Live URL:** [tokendiet-six.vercel.app](https://tokendiet-six.vercel.app)
- **Demo video:** [docs/demo.mp4](docs/demo.mp4) — 25-second screenshot
  walkthrough (landing → results → shareable report), honestly a
  slideshow of the screenshots below, not a screen recording

## Screenshots

![TokenDiet landing page with plain-English workload intake](docs/screenshots/01-landing.png)

![TokenDiet workload form and results breakdown](docs/screenshots/02-results.png)

![TokenDiet shareable savings report](docs/screenshots/03-share-report.png)

## Who it is for

Engineering leads and founders paying $500–$50,000/mo for LLM APIs who
suspect they are overpaying but cannot tell which lever matters. The
tool gives a credible number in under a minute, without signup, and
only asks for an email after showing value. If it finds under $50/mo
of savings it says "you are already lean" and offers price-drop
alerts instead of manufacturing a pitch.

## How it works

1. **Workload input** — multiple lines (provider/model, requests/mo,
   avg input/output tokens, task type, quality requirement, repeated
   prefix %, waitable-24h %), persisted in localStorage. Or describe
   it in plain English: an LLM extracts the fields (schema-validated,
   guesses marked), with a deterministic heuristic fallback so the
   tool works with AI off.
2. **Deterministic cost engine** — no LLM near the maths. Levers in
   fixed order, each on what is left, so nothing double-counts:
   downgrade → routing (60% easy share assumed) → batch → caching
   (non-batch share only). Meterline committed capacity (−20%) is
   shown separately, never inside the headline. Prices checked
   2026-12-17 against official pages: see `PRICING_SOURCES.md`.
   Capability tiers: see `MODEL_TIERS.md`.
3. **Results** — current vs optimised monthly/annual, per-line
   reason, top-3 models per line, lever contribution chart. Savings
   over $1,000/mo surface the Meterline CTA; under $50/mo gets the
   honest message + price-drop signup.
4. **Lead capture** — after results only. Supabase/Postgres storage
   and Resend notification when env vars are set; otherwise the API
   honestly reports "not configured" and stores nothing.
5. **Shareable report** — `/r/<code>` encodes models/volumes only
   (never email/company), with a dynamic OG image and Twitter card.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000 — works with zero env vars
npm test           # vitest
npm run lint
npm run typecheck
npm run build
```

Deployed on Vercel (Hobby/free) at
[https://tokendiet-six.vercel.app](https://tokendiet-six.vercel.app) —
import the repo in Vercel with framework preset Next.js, root
directory `./`, no env vars required; set `NEXT_PUBLIC_SITE_URL` to
the deployment URL for correct OG tags.

## Environment variables

Copy `.env.example` to `.env.local`. Everything is optional:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Public URL for metadata/OG tags |
| `GEMINI_API_KEY` or `OPENAI_API_KEY` | Enables AI intake parsing (else heuristic) |
| `LLM_MODEL` | Intake model override (defaults: gemini-3.5-flash-lite / gpt-6-luna) |
| `LLM_DAILY_BUDGET_USD` | Hard daily intake spend cap (default `1`); past it, heuristic fallback |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Lead storage (table below) |
| `RESEND_API_KEY`, `LEAD_NOTIFY_EMAIL`, `LEAD_FROM_EMAIL` | Lead notification email |

Lead table (Supabase/Postgres):

```sql
create table leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  email text not null,
  company text,
  role text,
  spend_band text,
  intent text not null,
  monthly_saving numeric,
  current_monthly numeric
);
alter table leads enable row level security;
-- No public policies: only the service-role key (server-side) writes.
```

Abuse controls: per-IP rate limits (intake 10/hour, leads 5/hour),
4000-char intake cap, honeypot field on the lead form, zod validation
on every input, daily LLM spend cap.

## Decisions (trade-offs)

1. **Deterministic engine, LLM only for parsing.** An LLM estimating
   savings would be unauditable and occasionally wrong in the
   direction that sells. Trade-off: capability tiers are coarse
   judgement bands (documented in MODEL_TIERS.md), not live evals.
2. **Conservative lever accounting.** Caching only on the non-batch
   share, cache writes/storage unmodelled, unverified prices earn $0.
   Trade-off: headline savings are understated for providers where
   batch+caching stack — deliberately, credibility beats a bigger
   number.
3. **Share links encode the report in the URL.** No database, no PII
   risk, links never expire. Trade-off: long URLs, and anyone with
   the link sees the workload volumes (stated in the UI).
4. **Env-gated backends with honest degradation.** The tool runs and
   demos with zero accounts; lead capture only claims success when
   Supabase/Resend actually accepted the lead. Trade-off: an
   unconfigured deploy loses leads loudly (503) instead of silently.
5. **In-memory rate limiting/spend cap.** Zero-infra and enough to
   stop single-IP abuse of the LLM budget. Trade-off: resets on
   deploy and does not coordinate across instances; ARCHITECTURE.md
   gives the KV/Redis upgrade path.

## Repo guide

`ARCHITECTURE.md` · `BUILD_LOG.md` · `DEVLOG.md` · `RETRO.md` ·
`TESTS.md` · `PRICING_SOURCES.md` · `MODEL_TIERS.md` · `PROMPTS.md` ·
`GTM.md` · `UNIT_ECONOMICS.md` · `CUSTOMER_CONVERSATIONS.md` ·
`LANDING_COPY.md` · `METRICS.md`

Built for the Credex Web Development Intern Round 1 assignment.
Meterline is fictional; estimates use published list prices and the
assumptions stated in the UI.
