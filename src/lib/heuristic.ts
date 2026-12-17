import { MODELS } from "./models";
import type { Extraction } from "./schema";
import type { QualityLevel, TaskType } from "./types";

/**
 * Deterministic fallback parser for the plain-English intake.
 * Used when no LLM API key is configured, the daily spend cap is hit,
 * or the LLM output fails schema validation. It is intentionally
 * simple and clearly labelled in the UI as a heuristic — every field
 * it cannot read from the text is marked inferred so the user reviews
 * it before trusting the numbers.
 */

const TASK_KEYWORDS: [TaskType, RegExp][] = [
  ["customer-support", /support|chatbot|help ?desk|customer/i],
  ["summarisation", /summar|digest|tldr|condense/i],
  ["extraction", /extract|classif|parse|invoice|ocr|tagging|label/i],
  ["coding", /code|coding|developer|programming|repo/i],
  ["content-writing", /blog|content|marketing|copywrit|seo|article/i],
  ["reasoning", /reason|analys|research|agent|planning|math/i],
];

function parseCount(text: string, patterns: RegExp[]): number | null {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const value = parseFloat(match[1].replace(/,/g, ""));
      const suffix = (match[2] ?? "").toLowerCase();
      const multiplier =
        suffix === "m" || suffix === "million"
          ? 1_000_000
          : suffix === "k" || suffix === "thousand"
            ? 1_000
            : 1;
      if (Number.isFinite(value) && value > 0) return value * multiplier;
    }
  }
  return null;
}

export function heuristicParse(text: string): Extraction {
  const lower = text.toLowerCase();
  const inferred: string[] = [];
  const warnings: string[] = [
    "Parsed by the built-in heuristic (no AI model was called). Review every field before trusting the result.",
  ];

  // Model: longest catalogue name/id appearing in the text wins.
  const mentioned = MODELS.filter(
    (m) =>
      lower.includes(m.name.toLowerCase()) ||
      lower.includes(m.id.toLowerCase()),
  ).sort((a, b) => b.name.length - a.name.length);
  let modelId: string;
  if (mentioned.length > 0) {
    modelId = mentioned[0].id;
    if (mentioned.length > 1) {
      warnings.push(
        `Several models were mentioned; only ${mentioned[0].name} was added as a line. Add the others manually.`,
      );
    }
  } else if (/gpt|openai/.test(lower)) {
    modelId = MODELS.find((m) => m.provider === "OpenAI" && m.tier === "mid")!.id;
    inferred.push("modelId");
  } else if (/claude|anthropic/.test(lower)) {
    modelId = MODELS.find(
      (m) => m.provider === "Anthropic" && m.tier === "mid",
    )!.id;
    inferred.push("modelId");
  } else if (/gemini|google/.test(lower)) {
    modelId = MODELS.find(
      (m) => m.provider === "Google Gemini" && m.tier === "mid",
    )!.id;
    inferred.push("modelId");
  } else {
    modelId = MODELS.find((m) => m.provider === "OpenAI" && m.tier === "mid")!.id;
    inferred.push("modelId");
    warnings.push("No model was recognised, so a mid-tier default was used.");
  }

  const requests =
    parseCount(text, [
      /([\d,.]+)\s*(m|million|k|thousand)?\s*(?:requests|calls|queries|messages|completions|api calls)\s*(?:\/|per\s*)?(?:month|mo\b)?/i,
      /([\d,.]+)\s*(m|million|k|thousand)\s*(?:requests|calls|queries)/i,
    ]) ??
    (() => {
      inferred.push("requestsPerMonth");
      return 100_000;
    })();

  const inputTokens =
    parseCount(text, [
      /([\d,.]+)\s*(k|thousand)?\s*(?:input|prompt)\s*tokens/i,
      /input[^0-9]{0,20}([\d,.]+)\s*(k|thousand)?\s*tokens/i,
    ]) ??
    (() => {
      inferred.push("avgInputTokens");
      return 1500;
    })();

  const outputTokens =
    parseCount(text, [
      /([\d,.]+)\s*(k|thousand)?\s*(?:output|completion|response)\s*tokens/i,
      /output[^0-9]{0,20}([\d,.]+)\s*(k|thousand)?\s*tokens/i,
    ]) ??
    (() => {
      inferred.push("avgOutputTokens");
      return 400;
    })();

  let taskType: TaskType = "customer-support";
  const taskHit = TASK_KEYWORDS.find(([, re]) => re.test(text));
  if (taskHit) taskType = taskHit[0];
  else inferred.push("taskType");

  let quality: QualityLevel = "balanced";
  if (/frontier|best possible|highest quality|quality is critical/i.test(text)) {
    quality = "frontier";
  } else if (/good enough|cheap|cheapest|cost matters most/i.test(text)) {
    quality = "good-enough";
  } else {
    inferred.push("quality");
  }

  const prefixMatch = text.match(
    /(\d{1,3})\s*%\s*(?:repeated|same|shared|system prompt|prefix|cache)/i,
  );
  const repeatedPrefixPct = prefixMatch
    ? Math.min(100, parseInt(prefixMatch[1], 10))
    : (() => {
        inferred.push("repeatedPrefixPct");
        return 40;
      })();

  const waitMatch = text.match(
    /(\d{1,3})\s*%\s*(?:can wait|waitable|batch|overnight|async|delay)/i,
  );
  const waitablePct = waitMatch
    ? Math.min(100, parseInt(waitMatch[1], 10))
    : (() => {
        inferred.push("waitablePct");
        return 0;
      })();

  return {
    lines: [
      {
        modelId,
        requestsPerMonth: Math.round(requests),
        avgInputTokens: Math.round(inputTokens),
        avgOutputTokens: Math.round(outputTokens),
        taskType,
        quality,
        repeatedPrefixPct,
        waitablePct,
        inferredFields: inferred,
      },
    ],
    warnings,
  };
}
