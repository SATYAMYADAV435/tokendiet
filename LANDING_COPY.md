# Landing copy

## Hero (≤10 words)

**Your LLM bill is probably 40% fat.** (7 words)

## Sub-headline (≤25 words)

Paste your workload. We check every major provider's real prices and
show exactly what to downgrade, cache, batch and route — with the
maths, not vibes. (25 words)

## Primary CTA

**Find my savings** — free, no signup to see your number.

Secondary CTA: **Copy shareable report link** (after results).

## Social proof (mock — labelled)

> _Mock social proof for layout purposes only. Meterline is fictional
> and these quotes are placeholders, not real customers._
>
> "We were running a flagship model for support replies. TokenDiet
> showed us the downgrade + caching maths in a minute; our bill
> dropped by more than half." — _Placeholder, Head of Engineering,
> fictional SaaS_
>
> "The first cost tool that told us we were already lean. That honesty
> is why we came back when our volume grew." — _Placeholder, Founder,
> fictional AI startup_

## FAQ

**1. Is TokenDiet really free?**
Yes. The report, the share link and the price-drop alerts are free.
Meterline makes money only if you later buy committed capacity
through it. No card, no signup wall before your number.

**2. What data do you store?**
Your workload inputs live in your browser (localStorage) and in any
share link you create — share links contain models and volumes only,
never your email. We store your email/company only if you submit the
lead form, and then only with the headline figures from your report.
Plain-English descriptions are sent to an LLM provider for parsing
only when AI parsing is enabled; the manual form sends nothing.

**3. How accurate is the estimate?**
It uses published list prices checked against official provider
pages (dated in PRICING_SOURCES.md) and stated assumptions: 60% of
requests are "easy" enough to route down, caching counts only on the
non-batch share, cache writes/storage and negotiated discounts are
not modelled. Treat it as a credible directional number, then
validate any model swap on your own evals before moving production
traffic.

**4. Which providers are covered?**
OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and open-weight
models via Groq and Together — flagship, mid and small tiers each,
where a public price exists. If a model has no verifiable public
price, we exclude it rather than guess.

**5. What if I'm already efficient?**
We say so. If we find under $50/mo, you get the honest message and an
offer of price-drop alerts instead of a sales pitch. If we find over
$1,000/mo, we'll offer a Meterline committed-capacity quote that
takes a further flat 20% off the optimised figure.
