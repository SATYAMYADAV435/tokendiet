# Unit economics

All figures are stated assumptions for planning, not observed data —
TokenDiet has no users yet. The point is to show the shape of the
maths and where it breaks.

## Cost to serve one report

- **Compute**: results are computed in the visitor's browser; the
  share page is a stateless recomputation. Marginal cost ≈ $0.
- **AI intake**: only if the visitor uses plain-English parsing.
  One small-model call ≈ $0.002 (≤4k chars in, ≤1k tokens out).
  If 50% of visitors use it, average cost per report ≈ $0.001.
  The daily spend cap (default $1) bounds worst-case abuse; past
  the cap the free heuristic parser takes over.
- **Hosting/email/storage**: static hosting plus a leads table and
  transactional email. At 10k reports/day this is tens of dollars
  a month, i.e. <$0.001 per report.

**Fully loaded cost per report: under half a cent.** The tool can
afford to be free forever; distribution, not serving cost, is the
constraint.

## Value of a lead

Meterline sells committed capacity at a flat 20% below the
optimised list-price figure. Assume Meterline keeps a 5-point
spread on the volume it routes (buys at 25% below list via
commitments, sells at 20% below) — an assumption to validate, not
a claim. For a customer whose optimised spend is $5,000/mo:

- Meterline revenue: 5% × $5,000 = **$250/mo**, $3,000/yr.
- At 80% gross margin after support/ops: ~$2,400/yr gross profit
  per converted customer.

## Funnel maths (assumptions, to be replaced by data)

| Step | Assumed rate | Per 10,000 visitors |
|---|---:|---:|
| Run a report | 60% | 6,000 |
| Saving > $1,000/mo (hot) | 10% of reports | 600 |
| Leave email (hot) | 25% | 150 |
| Sales-qualified | 40% | 60 |
| Convert to Meterline | 10% | 6 customers |

6 customers × $3,000/yr = **$18,000 ARR per 10,000 visitors**,
against ~$10 of serving cost. Even if every assumption is 10× too
optimistic, the tool pays for itself; the real question is whether
10,000 qualified visitors can be earned repeatedly (see GTM.md),
and whether the 5-point spread survives contact with providers.

## Sensitivity

- If average optimised spend is $1,000/mo instead of $5,000, revenue
  per customer falls to $50/mo and sales effort must be near-zero
  (self-serve onboarding) for the model to work.
- If the spread is 2 points instead of 5, the same customer is
  worth $100/mo — still fine at this CAC, but churn tolerance drops.
- The dangerous cost is not serving; it is maintaining price
  accuracy. Budget ~2 hours/week to re-verify the catalogue, or
  automate the diff-and-PR flow described in ARCHITECTURE.md.
