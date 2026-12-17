# Retro

Written honestly from the end of Day 3 (2026-12-17), with the core
built but deploy, customer conversations and submission still ahead.
Where a question needs experience I have not had yet, I say so.

## 1. What was the hardest part?

Not the code — the pricing data. I started assuming the model
landscape I knew: Llama on Groq and Together, Mistral Medium and
Codestral, DeepSeek chat/reasoner, GPT-5 mini/nano. Checking official
pages on 2026-12-17 showed almost all of that is gone: Llama is
contact-sales on both open-weight hosts, Mistral's lineup is Large 4 /
Small 4 / Ministral, DeepSeek moved to peak/off-peak V4 models, and
OpenAI/Anthropic/Google have new flagship families with cache-write
charges and long-context re-pricing. A cost optimizer seeded from
memory would have been confidently, precisely wrong — the worst kind
of wrong for a lead-gen tool whose entire pitch is trust. The fix
became a rule: if a price is not verifiable on an official page
today, it is null in the catalogue and earns zero saving, with the
gap documented in PRICING_SOURCES.md. That rule cost time on Day 3
and will keep costing a little time every week, but it is the
product. The second-hardest part was scope discipline inside an exam
window: the brief rewards completeness across fourteen documents,
tests, CI and five commit days, so the temptation is to gold-plate
the UI. I kept the UI to one strong page and spent the saved effort
on the engine's no-double-counting proof and honest failure states.

## 2. How did you use AI tools, and where did they mislead you?

Extensively, and I am not going to pretend otherwise. I used an AI
coding assistant (Muse) to scaffold, write most of the application
code and draft documentation, and AI-assisted research to gather
provider pricing — which I then verified against official pages
before any number entered the catalogue. The division of labour that
worked: AI for breadth and boilerplate (form components, API routes,
doc drafts, test scaffolding), me for the decisions that carry risk
(product name and positioning, lever order and accounting rules, the
"unverified = null" pricing rule, honest-degradation behaviour, and
what not to build). Where AI misled: its training-data model of the
market was stale in exactly the ways described above, and left alone
it would happily have priced Llama models that no longer have public
prices. It also produced code that Next.js 16's prerender rules
rejected (Date.now() in a client component, dynamic params), which
only surfaced at production-build time — a reminder that "compiles
and looks right" is not "works". Every claim in this repo that
matters (prices, tests passing, build passing, smoke checks) was
verified by running something, not by trusting generated text. That
verification habit is the skill; the generation is commodity.

## 3. What would you do differently?

Three things. First, verify pricing before designing the catalogue
schema, not after: DeepSeek's peak/off-peak split and Haiku's
prompt-length tier both wanted first-class representation, and I
ended up modelling peak-only with notes. A schema designed around
real rate cards (tiers, time-of-day, cache writes) would be more
honest, at the cost of a harder UI. Second, I would set up the
GitHub repo and a deploy on Day 3 instead of treating them as
finishing steps — deployment is where environment-variable and
metadata bugs live, and discovering them on Day 6 would be
self-inflicted. Third, I would start customer conversations before
building, not after. Right now GTM.md and UNIT_ECONOMICS.md rest on
stated assumptions; even two real conversations on Day 3 would have
told me whether the $1,000/mo CTA threshold and the 60% routing
assumption feel credible to someone with an actual bill. The exam
window is the honest constraint behind all three, but constraints
explain choices, they do not make them optimal.

## 4. What did you learn about the product and its users?

That the product is trust, and the calculator is just its delivery
mechanism. Every design decision that felt right pointed the same
way: keep Meterline's 20% out of the headline so the free number is
not a sales artefact; show lever contributions that sum exactly;
name guessed fields in the intake; refuse to fake a stored lead;
tell under-$50 users they are already lean. A user who catches one
inflated saving will never share the link, and sharing is the whole
distribution model. I also learned the user is not "anyone using
LLMs" — it is the person who sees the monthly bill and feels
slightly embarrassed by it. That is why the hero accuses ("40%
fat") instead of explaining, why there is no signup before the
number, and why the email ask is framed differently depending on
what we found. What I have not learned yet, because the
conversations have not happened: whether engineering leads actually
believe a capability index, what evidence would make them act on a
downgrade, and whether committed capacity is a thing they would buy
from a tool that just told them to spend less. Those answers may
change the roadmap more than any feature I could add this week.

## 5. What are you most proud of, and what is next?

Most proud of the engine's accounting integrity and the honest
degradation ladder. The four levers sum exactly to the headline
saving, there is a test that fails if that ever stops being true,
unverified prices earn zero, and every subsystem — AI intake, lead
capture, pricing data — fails loudly and truthfully instead of
faking success. For a lead-gen tool built in an exam week, that
integrity is the differentiator I would defend in a review. Next,
in order: create the public GitHub repo and deploy (with
screenshots and a demo video into the README), wire real
Supabase/Resend/LLM keys if available so lead capture and AI parsing
are live rather than env-gated, run the three real customer
conversations and write them up without invention, and ship one
genuine improvement per day through 21 Dec — likely candidates are
DeepSeek off-peak scheduling as a lever, cache-write cost modelling,
and comparison pages from the catalogue. Then submit on 21 Dec,
before the 11:59 PM IST deadline, with the BUILD_LOG completed for
the days as they actually happened.
