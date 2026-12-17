# Pricing sources

All prices are USD per 1M tokens, standard tier, short-context unless
noted. Checked **2026-12-17** against official provider pages. Where a
figure could not be verified on an official page, it is marked
**UNVERIFIED** and the engine treats it as absent (no saving claimed)
rather than guessing.

## OpenAI — https://platform.openai.com/pricing and https://developers.openai.com/api/docs/pricing

Read directly on the official pricing page (crawl dated 2026-12-05,
re-checked 2026-12-17):

| Model | Input | Cached input | Output | Batch |
|---|---:|---:|---:|---|
| gpt-6.3-astra | $8.00 | $0.40 | $40.00 | 50% off |
| gpt-6.2-sol | $2.00 | $0.10 | $10.00 | 50% off |
| gpt-6.1-terra | $1.00 | $0.05 | $5.00 | 50% off |
| gpt-6-luna | $0.10 | $0.01 | $0.50 | 50% off |

Notes: Terra/Luna rows were corroborated across multiple secondary
sources quoting the same official page; the fetched official table
rendered only the top rows. Cache writes are charged (30-min write =
1.25× input); the engine models cache reads only and says so.
Long-context requests (>272K input tokens) re-price higher; not
modelled. Batch = 50% off input and output.

## Anthropic — https://platform.claude.com/docs/en/about-claude/pricing and https://platform.claude.com/docs/en/models/overview

Model ids, positioning and input/output prices read on the official
models overview; cache-read and batch figures from the official
pricing page as corroborated by multiple December 2026 sources:

| Model | Input | Cache read | Output | Batch |
|---|---:|---:|---:|---|
| claude-fable-5-2 | $8.00 | $0.20 | $40.00 | 50% off |
| claude-opus-5-5 | $4.00 | $0.20 | $20.00 | 50% off |
| claude-sonnet-5-5 | $2.00 | $0.10 | $10.00 | 50% off |
| claude-haiku-5-5 | $0.10 | $0.01 | $0.50 | 50% off |

Notes: Haiku 5.5 rate is for prompts up to 100K tokens; longer prompts
pay $0.50/$2.50 (cache read $0.05). Cache writes cost 1.25× (5-min) or
2× (1-hour) input; engine models reads only. Batch and caching stack
at Anthropic; the engine still applies caching only to the non-batch
share, which is conservative.

## Google Gemini — https://ai.google.dev/gemini-api/docs/pricing

Read directly on the official pricing page on 2026-12-17 (paid tier):

| Model | Input | Cached input | Output | Batch |
|---|---:|---:|---:|---|
| gemini-4-carbon | $4.00 | $0.20 | $20.00 | 50% off |
| gemini-4-neon | $3.00 | $0.15 | $15.00 | 50% off |
| gemini-4-hydrogen | $1.50 | $0.075 | $7.50 | 50% off |
| gemini-3.8-flash | $0.75 | $0.075 | $3.75 | 50% off |
| gemini-3.5-flash-lite | $0.30 | $0.03 | $2.50 | 50% off |

Notes: Gemini 3.8 Flash price doubles on 2027-01-01. Cache storage is
charged per hour on some models; not modelled. Output includes
thinking tokens.

## Mistral — https://docs.mistral.ai/inference/pricing and https://mistral.ai/pricing/

| Model | Input | Cached input | Output | Batch |
|---|---:|---:|---:|---|
| mistral-large-4 | $0.70 | $0.07 | $2.10 | 50% off |
| Mistral Small 4 | $0.15 | UNVERIFIED (not listed) | $0.60 | 50% off |
| Ministral 3 (3B) | $0.10 | UNVERIFIED (not listed) | $0.10 | 50% off |

Notes: exact API ids for Small 4 / Ministral 3 were not shown on the
fetched official pages, so the catalogue uses descriptive slugs.
Regional inference adds 10%; not modelled.

## DeepSeek — https://api-docs.deepseek.com/quick_start/pricing/

Peak/off-peak pricing (peak = 01:00–04:00 and 06:00–10:00 UTC,
Mon–Fri excl. Chinese public holidays; off-peak = half of peak). The
engine uses **peak** rates, which is conservative:

| Model | Input (peak) | Cached input (peak) | Output (peak) | Batch |
|---|---:|---:|---:|---|
| deepseek-v4-pro | $1.32 | $0.044 | $3.96 | none listed |
| deepseek-flash (V4.1 Flash) | $0.30 | $0.006 | $1.20 | none listed |

Off-peak is exactly half of each figure. No batch discount is listed;
scheduling work off-peak is DeepSeek's equivalent lever and is noted
in the UI copy/docs but not auto-applied.

## Groq (open-weight) — https://console.groq.com/docs/models

| Model | Input | Cached input | Output | Batch |
|---|---:|---:|---:|---|
| openai/gpt-oss-120b | $0.33 | $0.17 | $0.71 | 50% off |
| openai/gpt-oss-20b | $0.17 | $0.09 | $0.36 | 50% off |

Notes: Llama 3.3 70B / 3.1 8B are now Enterprise "Contact Sales" on
Groq with no public per-token price — **UNVERIFIED**, so they are not
in the catalogue. Groq batch and caching discounts do not stack; the
engine's lever order models that for every provider.

## Together (open-weight) — https://www.together.ai/pricing

| Model | Input | Cached input | Output | Batch |
|---|---:|---:|---:|---|
| zai-org/GLM-5.3 | $1.26 | $0.234 | $3.96 | UNVERIFIED for this model |
| DeepSeek V4.1 Flash | $0.24 | $0.0048 | $0.96 | UNVERIFIED for this model |
| Qwen/Qwen3.5-9B | $0.17 | not listed | $0.25 | UNVERIFIED for this model |

Notes: Llama 3.3 70B Turbo and Llama 3.1 8B Turbo were removed from
Together serverless (2026-10-22 and 2026-03-06) and are now
dedicated-endpoint/contact-sales — no current official serverless
price exists, so they are excluded rather than priced from memory.
Together's batch API advertised an introductory 50% discount for an
older model lineup; eligibility for the models above is UNVERIFIED,
so batch is null for Together in the engine.

## What the engine deliberately does not model

- Cache **write** charges and cache storage rent (reads only).
- Long-context re-pricing tiers, regional/data-residency uplifts,
  priority/fast tiers, negotiated discounts.
- DeepSeek off-peak scheduling (noted, not auto-applied).
- Tokenizer differences between providers for the same text.

Each omission makes the estimate conservative or is disclosed in the
UI footer. Prices change often; this file is the audit trail for the
numbers in `src/lib/models.ts` as of 2026-12-17.
