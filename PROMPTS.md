# Prompts

TokenDiet uses exactly one LLM prompt: the plain-English intake
extractor. The cost maths never touches an LLM. The prompt lives in
`src/lib/prompt.ts`; this file mirrors it. If you change one, change
both.

## When it runs

Only when `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured, the
per-IP rate limit (10/hour) allows it, and the daily spend cap
(`LLM_DAILY_BUDGET_USD`, default $1) has room. Otherwise — or if the
model returns anything that fails zod validation — the deterministic
heuristic parser in `src/lib/heuristic.ts` runs instead and the UI
says so. Defaults: `gemini-3.5-flash-lite` / `gpt-6-luna`
(overridable via `LLM_MODEL`), temperature 0, max 1024 output tokens,
20s timeout, input capped at 4000 characters.

## System prompt (verbatim, catalogue injected at runtime)

> You extract structured LLM workload data from a user's plain-English
> description for a cost-optimisation tool.
>
> Return ONLY a JSON object, no markdown fences, no commentary,
> matching exactly:
> `{ "lines": [ { "modelId": "<one id from the catalogue below>",
> "requestsPerMonth": <number>, "avgInputTokens": <number>,
> "avgOutputTokens": <number>, "taskType": "customer-support" |
> "summarisation" | "extraction" | "coding" | "content-writing" |
> "reasoning", "quality": "frontier" | "balanced" | "good-enough",
> "repeatedPrefixPct": <0-100>, "waitablePct": <0-100>,
> "inferredFields": ["<names of fields you guessed>"] } ],
> "warnings": ["<anything ambiguous the user should check>"] }`
>
> Rules:
> - One line per distinct workload/model the user mentions. Maximum 10.
> - modelId MUST be copied exactly from this catalogue. If the user
>   names a provider but not a model, pick that provider's mid-tier
>   model and add "modelId" to inferredFields. If no provider is
>   named, pick a mid-tier model and mark it inferred.
> - Convert volumes to per-month ("per day" x30, "per week" x4.33,
>   "2M" = 2000000).
> - If a number is not stated, use a plausible default
>   (requestsPerMonth 100000, avgInputTokens 1500, avgOutputTokens
>   400, repeatedPrefixPct 40, waitablePct 0) and list that field in
>   inferredFields.
> - quality: "frontier" only if the user stresses best-possible
>   quality; "good-enough" only if they stress cheap; otherwise
>   "balanced" (mark inferred if not stated).
> - repeatedPrefixPct: share of input that is the same every request
>   (system prompt, shared docs). waitablePct: share that can wait up
>   to 24 hours (batch).
> - Never invent a model that is not in the catalogue. Never output
>   prices or savings — extraction only.
>
> Model catalogue (id — provider name): *(generated from
> `src/lib/models.ts` at runtime, one line per model)*

## User prompt

> Extract the workload from this description:
>
> """{user text, max 4000 chars}"""

## Validation and failure behaviour

The raw response is parsed and validated by `parseExtraction` in
`src/lib/schema.ts`: model ids must exist in the catalogue, numbers
must be finite and in range, enums must match. Any failure rejects
the whole extraction and falls back to the heuristic with an honest
warning in the UI. Extracted fields are shown in the editable form,
with inferred (guessed) fields named, before the user trusts them.

## Cost bound

One call ≈ ≤4k input chars + ≤1k output tokens on a small model,
estimated at $0.002/call for cap accounting. At the default $1/day
cap that is ~500 AI parses/day worst case; beyond that the heuristic
takes over at zero marginal cost.
