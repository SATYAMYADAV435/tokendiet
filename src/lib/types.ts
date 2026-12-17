export const PROVIDERS = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Groq (open-weight)",
  "Together (open-weight)",
] as const;
export type Provider = (typeof PROVIDERS)[number];

export const TASK_TYPES = [
  "customer-support",
  "summarisation",
  "extraction",
  "coding",
  "content-writing",
  "reasoning",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const TASK_LABELS: Record<TaskType, string> = {
  "customer-support": "Customer-support chat",
  summarisation: "Document summarisation",
  extraction: "Data extraction / classification",
  coding: "Code generation",
  "content-writing": "Content writing",
  reasoning: "Reasoning / analysis",
};

export const QUALITY_LEVELS = ["frontier", "balanced", "good-enough"] as const;
export type QualityLevel = (typeof QUALITY_LEVELS)[number];

export const QUALITY_LABELS: Record<QualityLevel, string> = {
  frontier: "Frontier — quality is the product",
  balanced: "Balanced — strong, not necessarily best",
  "good-enough": "Good enough — cost first",
};

/**
 * Minimum capability index (0–100, our documented judgement — see
 * MODEL_TIERS.md) a model must reach for a task at each quality level.
 */
export const QUALITY_THRESHOLD: Record<QualityLevel, number> = {
  frontier: 88,
  balanced: 74,
  "good-enough": 55,
};

export interface ModelInfo {
  id: string;
  provider: Provider;
  name: string;
  /** flagship | mid | small — position within the provider's own lineup */
  tier: "flagship" | "mid" | "small";
  /** USD per 1M tokens */
  inputPer1M: number;
  outputPer1M: number;
  /** USD per 1M cached input tokens; null = no published cache price we verified */
  cachedInputPer1M: number | null;
  /** e.g. 0.5 = batch API is 50% off; null = no verified batch discount */
  batchDiscount: number | null;
  /** Capability index 0–100 per task type. Judgement, documented in MODEL_TIERS.md. */
  capability: Record<TaskType, number>;
  notes?: string;
}

export interface WorkloadLine {
  id: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityLevel;
  /** % of input tokens that are a repeated prefix (system prompt, docs, few-shot) */
  repeatedPrefixPct: number;
  /** % of requests that can wait up to 24h (batch-eligible) */
  waitablePct: number;
}
