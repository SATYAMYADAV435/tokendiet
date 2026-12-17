import { MODELS } from "./models";

/**
 * The exact intake prompt. Kept in code and mirrored in PROMPTS.md —
 * if you change one, change both.
 */
export function intakeSystemPrompt(): string {
  const catalogue = MODELS.map((m) => `${m.id} (${m.provider} ${m.name})`).join(
    "\n",
  );
  return `You extract structured LLM workload data from a user's plain-English description for a cost-optimisation tool.

Return ONLY a JSON object, no markdown fences, no commentary, matching exactly:
{
  "lines": [
    {
      "modelId": "<one id from the catalogue below>",
      "requestsPerMonth": <number>,
      "avgInputTokens": <number>,
      "avgOutputTokens": <number>,
      "taskType": "customer-support" | "summarisation" | "extraction" | "coding" | "content-writing" | "reasoning",
      "quality": "frontier" | "balanced" | "good-enough",
      "repeatedPrefixPct": <0-100>,
      "waitablePct": <0-100>,
      "inferredFields": ["<names of fields you guessed>"]
    }
  ],
  "warnings": ["<anything ambiguous the user should check>"]
}

Rules:
- One line per distinct workload/model the user mentions. Maximum 10.
- modelId MUST be copied exactly from this catalogue. If the user names a provider but not a model, pick that provider's mid-tier model and add "modelId" to inferredFields. If no provider is named, pick a mid-tier model and mark it inferred.
- Convert volumes to per-month ("per day" x30, "per week" x4.33, "2M" = 2000000).
- If a number is not stated, use a plausible default (requestsPerMonth 100000, avgInputTokens 1500, avgOutputTokens 400, repeatedPrefixPct 40, waitablePct 0) and list that field in inferredFields.
- quality: "frontier" only if the user stresses best-possible quality; "good-enough" only if they stress cheap; otherwise "balanced" (mark inferred if not stated).
- repeatedPrefixPct: share of input that is the same every request (system prompt, shared docs). waitablePct: share that can wait up to 24 hours (batch).
- Never invent a model that is not in the catalogue. Never output prices or savings — extraction only.

Model catalogue (id — provider name):
${catalogue}`;
}

export function intakeUserPrompt(text: string): string {
  return `Extract the workload from this description:\n\n"""${text}"""`;
}
