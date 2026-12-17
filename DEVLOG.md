# Devlog

## 2026-12-17 — TokenDiet core

Named it **TokenDiet**: "Your LLM bill is probably 40% fat." The name
does the positioning work — everyone suspects waste, nobody knows
where. Meterline stays the parent brand ("a free tool by Meterline")
and the monetisation (committed capacity, −20%) is deliberately kept
out of the headline saving so the free number stays credible.

Biggest surprise of the day: the model landscape moved. Llama is no
longer publicly priced on Groq or Together serverless, Mistral has
no Medium/Codestral chat pricing, DeepSeek replaced chat/reasoner
with peak/off-peak V4 models. A cost tool seeded from memory would
have shipped fiction. Rule adopted: **if a price is not on an
official page today, it is null in the catalogue and earns $0** —
PRICING_SOURCES.md is the audit trail.

Engine design decision worth defending: levers apply in a fixed order
(downgrade → routing → batch → caching), each on the remainder, so
contributions sum exactly to the headline. Caching only counts on
the non-batch share — conservative where providers let them stack,
correct where they don't (Groq). There's a test that would fail if
anyone reorders this carelessly.

The intake is the only LLM call in the product, and it's extraction
only. It degrades in three honest steps: AI parse → heuristic parse →
manual form, with the UI naming which one ran and which fields were
guessed. Same philosophy for lead capture: no env vars, no fake
success — a 503 that tells the truth.

Next: deploy, screenshots, demo video, customer conversations, and
one real improvement per day until submission on 21 Dec.

## 2026-12-18 — Code is on GitHub; CI caught a real bug

All 49 files are now in the public repo (11 commits, uploaded via
the GitHub web UI after the app-permission route 403'd). CI run #1
failed immediately at `npm ci`: eslint peer ranges disagreed
across the tree. Fixed by pinning eslint ^9.39.5 and
@types/node ^22 (matching CI's Node 22), regenerating the
lockfile, and re-verifying clean `npm ci` + lint + typecheck +
14/14 tests + production build locally. Lesson: green locally
means nothing if a clean install can't reproduce it.
