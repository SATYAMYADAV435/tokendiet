# Tests

Runner: Vitest (`npm test`). CI runs lint, typecheck, tests and the
production build on every push to `main` (`.github/workflows/ci.yml`).

## What is covered (14 tests, 2026-12-17)

### Cost engine — `src/lib/__tests__/engine.test.ts` (8 tests)

1. Current cost computed correctly from list prices (hand-checked
   arithmetic: 200M input + 40M output tokens on GPT-6.2 Astra).
2. Downgrade picks a cheaper model that still meets the balanced
   quality threshold.
3. Frontier quality bar is never violated by the recommendation or
   the top-3 options.
4. **No double-counting**: downgrade + routing + batch + caching
   contributions sum exactly to the headline monthly saving across
   two workload lines; annual = monthly × 12.
5. Caching applies only to the non-batch share (100% waitable ⇒ $0
   caching saving; 0% waitable ⇒ caching saving > 0, batch = $0).
6. No batch saving is claimed for a model with no verified batch
   price (DeepSeek).
7. Already-efficient workload (<$50/mo saving) is flagged honestly.
8. Meterline's 20% is separate from the headline optimised figure.

### LLM-output validation & fallbacks — `src/lib/__tests__/schema.test.ts` (6 tests)

9. Well-formed extraction accepted as object, JSON string, or
   markdown-fenced JSON.
10. Hallucinated model ids are rejected.
11. Out-of-range numbers, bad enums and non-JSON are rejected.
12. Heuristic parser extracts model/volume/tokens/task from a
    realistic sentence and marks guessed fields as inferred.
13. Heuristic parser always returns a schema-valid line, even for
    vague input (the tool works with AI off).
14. Share-link encoding round-trips and tampered codes are rejected.

## Manual smoke checks (2026-12-17, production build)

- `GET /` → 200.
- `POST /api/intake` with no API key → heuristic parse with inferred
  fields named.
- `POST /api/leads` with no Supabase/Resend env → honest 503
  "not configured", nothing stored.
- `GET /r/<code>` → report page with OG/Twitter meta; 
  `GET /r/<code>/opengraph-image` → 1200×630 PNG.

## Not yet covered (known gaps)

- No component/browser tests (form interaction, localStorage restore).
- LLM intake path is tested at the validation layer only; no live
  provider call in CI (no secrets in CI by design).
- Lead storage/email paths need real Supabase/Resend env to test
  end-to-end; the unconfigured path is covered above.
