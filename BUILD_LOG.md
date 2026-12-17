# Build log

## Day 1 — 2026-12-15
Hours: 0
What I did: Nothing. Semester exams (15–26 Dec). Assignment mail
arrived this day; I had not read the brief yet.
What I learned / blockers: None — exam day.

## Day 2 — 2026-12-16
Hours: 0
What I did: Nothing. Exams. The assignment deadline (21 Dec) sits
inside the exam window, so the plan is short focused sessions after
each paper rather than one big block.
What I learned / blockers: None — exam day.

## Day 3 — 2026-12-17
Hours: ~2
What I did: Read the full brief and submission form. Researched
current official pricing for OpenAI, Anthropic, Google Gemini,
Mistral, DeepSeek, Groq and Together (PRICING_SOURCES.md) — several
models I expected (Llama on Groq/Together, Mistral Medium/Codestral,
DeepSeek chat/reasoner) no longer have public serverless prices, so
the catalogue uses what is actually verifiable today. Scaffolded
Next.js + TypeScript + Tailwind, named the product TokenDiet, and
built the core: multi-line workload form with localStorage
persistence, plain-English intake (LLM extraction with zod
validation + heuristic fallback, rate limit, daily spend cap),
deterministic cost engine (downgrade → routing → batch → caching, no
double-counting, Meterline −20% kept out of the headline), results
page with lever chart and top-3 models per line, lead capture
(Supabase/Resend env-gated, honest when unconfigured), shareable
report URLs with dynamic OG image. Wrote 14 tests (engine incl.
no-double-count proof, LLM-output validation, heuristic, share
encoding) and CI. Lint, typecheck, tests and production build all
pass locally; smoke-tested intake fallback, honest lead 503, share
page and OG PNG against the production build.
What I learned / blockers: Next.js 16 prerender rules bit twice
(Date.now() in a client component, dynamic params needing
`instant = false`) and next/og requires explicit `display: flex` on
multi-child divs. Blockers needing accounts/decisions: GitHub repo
creation + Vercel deploy, Supabase/Resend/LLM keys if we want live
lead storage and AI parsing, and the 3 real customer conversations
(still to do — see CUSTOMER_CONVERSATIONS.md).
