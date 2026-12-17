# Model tiers and capability placement

## What the numbers are

Each model has a **capability index (0–100) per task type** in
`src/lib/models.ts`. This is documented judgement, not a benchmark
score and not a provider claim. It exists so the engine can answer one
question: "is this cheaper model plausibly good enough for this task
at the quality bar the user set?" Quality bars map to thresholds:

| Quality requirement | Minimum index |
|---|---:|
| Frontier — quality is the product | 88 |
| Balanced | 74 |
| Good enough — cost first | 55 |

Routing sends an assumed 60% "easy" share to the cheapest model one
notch lower (frontier→balanced, balanced→good-enough). That assumption
is stated in the UI and in `src/lib/engine.ts`.

## Placement sources

Placements triangulate three kinds of public evidence. No single
leaderboard is treated as ground truth, and no benchmark score is
copied into the index — the index is a banding judgement:

1. **Provider positioning** (what each tier is sold for):
   - Anthropic models overview — Fable "demanding reasoning and
     long-horizon agentic work", Opus "long-running agentic coding",
     Sonnet "best combination of speed and intelligence", Haiku
     "high-volume classification, extraction, routing":
     https://platform.claude.com/docs/en/models/overview
   - Google Gemini pricing/model pages — Carbon "most capable
     reasoning model… complex software engineering", Flash-Lite
     "cost-efficient… simple data processing":
     https://ai.google.dev/gemini-api/docs/pricing
   - OpenAI pricing/models pages — Astra flagship, Sol everyday work,
     Terra high-volume, Luna cost-sensitive high-volume:
     https://platform.openai.com/pricing
   - Mistral / DeepSeek / Groq / Together pricing pages (see
     PRICING_SOURCES.md) for tier structure.
2. **Public leaderboards** for relative ordering within a task family
   (checked as orientation, not transcribed):
   - LMArena leaderboard: https://lmarena.ai/leaderboard
   - SWE-bench (coding): https://www.swebench.com/
   - Artificial Analysis (quality vs price): https://artificialanalysis.ai/
3. **Task-shape judgement**: small models score relatively higher on
   extraction/classification and support (pattern-heavy, forgiving)
   and lower on reasoning/coding (multi-step, brittle). That is why
   e.g. Haiku 5.5 is 84 on extraction but 70 on reasoning.

## Bands used

| Band | Index | Who sits there |
|---|---:|---|
| Frontier flagships | 92–97 | GPT-6.3 Astra, Claude Fable 5.2 / Opus 5.5, Gemini 4 Carbon/Neon |
| Strong mid | 85–92 | GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 4 Hydrogen, Mistral Large 4, DeepSeek V4 Pro, GLM-5.3 |
| Efficient mid | 76–87 | GPT-6.1 Terra, Gemini 3.8 Flash, GPT-OSS 120B, DeepSeek Flash, Mistral Small 4 |
| Small / high-volume | 55–84 | GPT-6 Luna, Claude Haiku 5.5, Gemini 3.5 Flash-Lite, GPT-OSS 20B, Qwen3.5 9B, Ministral 3 |

## Honest limitations

- The index compresses real quality differences; two models at 86 and
  88 are not meaningfully separable. Thresholds are therefore coarse
  on purpose.
- Capability is task- and prompt-dependent. A model that clears the
  bar here can still fail a specific production eval. The UI tells
  users to validate on their own evals before switching, and the
  top-3 table shows the trade-off instead of hiding it.
- Open-weight models served by Groq/Together can differ from the same
  weights elsewhere (quantisation, context limits). We price the
  hosted offering we list.
- Placements should be revisited whenever a provider ships a new
  generation; PRICING_SOURCES.md records the check date.
