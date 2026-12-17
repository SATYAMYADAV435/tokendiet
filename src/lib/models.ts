import type { ModelInfo, TaskType } from "./types";

/**
 * Model catalogue with list prices (USD per 1M tokens) checked against
 * official provider pricing pages on 2026-12-17. See
 * PRICING_SOURCES.md for the source URL behind every row and for the
 * figures we could NOT verify (those are null here, never guessed —
 * a null cache/batch price simply earns no saving in the engine).
 *
 * Capability indices are our documented judgement per task type, not
 * provider claims. See MODEL_TIERS.md for placement rationale.
 */

export const PRICING_CHECKED_DATE = "2026-12-17";

type Cap = Record<TaskType, number>;
const cap = (
  support: number,
  summarisation: number,
  extraction: number,
  coding: number,
  writing: number,
  reasoning: number,
): Cap => ({
  "customer-support": support,
  summarisation,
  extraction,
  coding,
  "content-writing": writing,
  reasoning,
});

export const MODELS: ModelInfo[] = [
  // ---- OpenAI -------------------------------------------------------
  {
    id: "gpt-6.3-astra",
    provider: "OpenAI",
    name: "GPT-6.3 Astra",
    tier: "flagship",
    inputPer1M: 8,
    outputPer1M: 40,
    cachedInputPer1M: 0.4,
    batchDiscount: 0.5,
    capability: cap(96, 96, 95, 97, 95, 97),
  },
  {
    id: "gpt-6.2-sol",
    provider: "OpenAI",
    name: "GPT-6.2 Sol",
    tier: "mid",
    inputPer1M: 2,
    outputPer1M: 10,
    cachedInputPer1M: 0.1,
    batchDiscount: 0.5,
    capability: cap(92, 91, 90, 92, 91, 90),
  },
  {
    id: "gpt-6.1-terra",
    provider: "OpenAI",
    name: "GPT-6.1 Terra",
    tier: "mid",
    inputPer1M: 1,
    outputPer1M: 5,
    cachedInputPer1M: 0.05,
    batchDiscount: 0.5,
    capability: cap(87, 86, 85, 84, 88, 82),
  },
  {
    id: "gpt-6-luna",
    provider: "OpenAI",
    name: "GPT-6 Luna",
    tier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cachedInputPer1M: 0.01,
    batchDiscount: 0.5,
    capability: cap(79, 78, 82, 70, 76, 68),
  },
  // ---- Anthropic ----------------------------------------------------
  {
    id: "claude-fable-5-2",
    provider: "Anthropic",
    name: "Claude Fable 5.2",
    tier: "flagship",
    inputPer1M: 8,
    outputPer1M: 40,
    cachedInputPer1M: 0.2,
    batchDiscount: 0.5,
    capability: cap(95, 96, 94, 96, 96, 97),
  },
  {
    id: "claude-opus-5-5",
    provider: "Anthropic",
    name: "Claude Opus 5.5",
    tier: "flagship",
    inputPer1M: 4,
    outputPer1M: 20,
    cachedInputPer1M: 0.2,
    batchDiscount: 0.5,
    capability: cap(94, 94, 92, 95, 94, 94),
  },
  {
    id: "claude-sonnet-5-5",
    provider: "Anthropic",
    name: "Claude Sonnet 5.5",
    tier: "mid",
    inputPer1M: 2,
    outputPer1M: 10,
    cachedInputPer1M: 0.1,
    batchDiscount: 0.5,
    capability: cap(91, 90, 89, 91, 92, 88),
  },
  {
    id: "claude-haiku-5-5",
    provider: "Anthropic",
    name: "Claude Haiku 5.5",
    tier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cachedInputPer1M: 0.01,
    batchDiscount: 0.5,
    capability: cap(80, 79, 84, 72, 78, 70),
    notes: "Rate shown is for prompts up to 100K tokens; longer prompts re-price higher.",
  },
  // ---- Google Gemini --------------------------------------------------
  {
    id: "gemini-4-carbon",
    provider: "Google Gemini",
    name: "Gemini 4 Carbon",
    tier: "flagship",
    inputPer1M: 4,
    outputPer1M: 20,
    cachedInputPer1M: 0.2,
    batchDiscount: 0.5,
    capability: cap(94, 95, 93, 95, 93, 96),
  },
  {
    id: "gemini-4-neon",
    provider: "Google Gemini",
    name: "Gemini 4 Neon",
    tier: "flagship",
    inputPer1M: 3,
    outputPer1M: 15,
    cachedInputPer1M: 0.15,
    batchDiscount: 0.5,
    capability: cap(92, 92, 91, 93, 91, 92),
  },
  {
    id: "gemini-4-hydrogen",
    provider: "Google Gemini",
    name: "Gemini 4 Hydrogen",
    tier: "mid",
    inputPer1M: 1.5,
    outputPer1M: 7.5,
    cachedInputPer1M: 0.075,
    batchDiscount: 0.5,
    capability: cap(88, 88, 87, 86, 87, 85),
  },
  {
    id: "gemini-3.8-flash",
    provider: "Google Gemini",
    name: "Gemini 3.8 Flash",
    tier: "mid",
    inputPer1M: 0.75,
    outputPer1M: 3.75,
    cachedInputPer1M: 0.075,
    batchDiscount: 0.5,
    capability: cap(86, 87, 86, 82, 85, 80),
    notes: "Price doubles on 2027-01-01 per Google's pricing page.",
  },
  {
    id: "gemini-3.5-flash-lite",
    provider: "Google Gemini",
    name: "Gemini 3.5 Flash-Lite",
    tier: "small",
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    cachedInputPer1M: 0.03,
    batchDiscount: 0.5,
    capability: cap(78, 80, 82, 68, 75, 66),
  },
  // ---- Mistral --------------------------------------------------------
  {
    id: "mistral-large-4",
    provider: "Mistral",
    name: "Mistral Large 4",
    tier: "flagship",
    inputPer1M: 0.7,
    outputPer1M: 2.1,
    cachedInputPer1M: 0.07,
    batchDiscount: 0.5,
    capability: cap(86, 85, 84, 85, 84, 83),
  },
  {
    id: "mistral-small-4",
    provider: "Mistral",
    name: "Mistral Small 4",
    tier: "mid",
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cachedInputPer1M: null, // not listed on official pricing page
    batchDiscount: 0.5,
    capability: cap(80, 79, 81, 74, 78, 70),
  },
  {
    id: "ministral-3-3b",
    provider: "Mistral",
    name: "Ministral 3 (3B)",
    tier: "small",
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    cachedInputPer1M: null, // not listed on official pricing page
    batchDiscount: 0.5,
    capability: cap(70, 68, 74, 58, 66, 55),
  },
  // ---- DeepSeek (peak rates; off-peak is half — see PRICING_SOURCES) --
  {
    id: "deepseek-v4-pro",
    provider: "DeepSeek",
    name: "DeepSeek V4 Pro",
    tier: "flagship",
    inputPer1M: 1.32,
    outputPer1M: 3.96,
    cachedInputPer1M: 0.044,
    batchDiscount: null, // no batch API listed; off-peak halving instead
    capability: cap(87, 86, 85, 88, 83, 89),
    notes: "Peak-hour rate. Off-peak (outside 01:00–04:00 & 06:00–10:00 UTC weekdays) is half.",
  },
  {
    id: "deepseek-flash",
    provider: "DeepSeek",
    name: "DeepSeek V4.1 Flash",
    tier: "small",
    inputPer1M: 0.3,
    outputPer1M: 1.2,
    cachedInputPer1M: 0.006,
    batchDiscount: null,
    capability: cap(81, 80, 82, 76, 77, 74),
    notes: "Peak-hour rate. Off-peak is half.",
  },
  // ---- Groq (open-weight) ---------------------------------------------
  {
    id: "openai/gpt-oss-120b",
    provider: "Groq (open-weight)",
    name: "GPT-OSS 120B (Groq)",
    tier: "flagship",
    inputPer1M: 0.33,
    outputPer1M: 0.71,
    cachedInputPer1M: 0.17,
    batchDiscount: 0.5,
    capability: cap(84, 83, 82, 84, 80, 83),
    notes: "Groq batch and caching discounts do not stack; engine models that.",
  },
  {
    id: "openai/gpt-oss-20b",
    provider: "Groq (open-weight)",
    name: "GPT-OSS 20B (Groq)",
    tier: "small",
    inputPer1M: 0.17,
    outputPer1M: 0.36,
    cachedInputPer1M: 0.09,
    batchDiscount: 0.5,
    capability: cap(76, 74, 78, 70, 72, 68),
  },
  // ---- Together (open-weight) ------------------------------------------
  {
    id: "zai-org/GLM-5.3",
    provider: "Together (open-weight)",
    name: "GLM-5.3 (Together)",
    tier: "flagship",
    inputPer1M: 1.26,
    outputPer1M: 3.96,
    cachedInputPer1M: 0.234,
    batchDiscount: null, // eligibility for this model unverified
    capability: cap(87, 86, 85, 89, 84, 88),
  },
  {
    id: "together-deepseek-v4.1-flash",
    provider: "Together (open-weight)",
    name: "DeepSeek V4.1 Flash (Together)",
    tier: "mid",
    inputPer1M: 0.24,
    outputPer1M: 0.96,
    cachedInputPer1M: 0.0048,
    batchDiscount: null,
    capability: cap(81, 80, 82, 76, 77, 74),
  },
  {
    id: "Qwen/Qwen3.5-9B",
    provider: "Together (open-weight)",
    name: "Qwen3.5 9B (Together)",
    tier: "small",
    inputPer1M: 0.17,
    outputPer1M: 0.25,
    cachedInputPer1M: null, // not listed
    batchDiscount: null,
    capability: cap(74, 72, 77, 68, 70, 64),
  },
];

const byId = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelInfo {
  const model = byId.get(id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}
