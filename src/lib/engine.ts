import { MODELS, getModel } from "./models";
import {
  QUALITY_THRESHOLD,
  TASK_LABELS,
  type ModelInfo,
  type QualityLevel,
  type WorkloadLine,
} from "./types";

/**
 * Deterministic cost engine. No LLM anywhere near the maths.
 *
 * Levers are applied in a fixed order, each on the cost left by the
 * previous one, so savings can never be double-counted:
 *   1. Downgrade  — swap to the cheapest model that still meets the
 *                   line's quality threshold for its task type.
 *   2. Routing    — an assumed share of requests are "easy" and can go
 *                   to the cheapest model one quality notch lower.
 *   3. Batch      — the waitable share gets the provider's batch
 *                   discount (only where a batch price is verified).
 *   4. Caching    — the repeated-prefix share of input tokens on the
 *                   NON-batch portion is priced at the cached rate
 *                   (only where a cache price is verified). Applying
 *                   caching after batch, and only to the non-batch
 *                   share, also respects providers (e.g. Groq) whose
 *                   batch and caching discounts do not stack.
 *   5. Meterline committed capacity — flat 20% off the optimised
 *                   total, reported separately and NOT included in the
 *                   headline optimised figure.
 *
 * Each lever's contribution is the exact delta it produced, so the four
 * charted contributions sum exactly to the headline saving.
 */

/** Assumed share of requests a router can send to the cheaper model. */
export const ROUTING_EASY_SHARE = 0.6;
/** Meterline committed-capacity discount (fictional product, labelled in UI). */
export const METERLINE_DISCOUNT = 0.2;

export function lineCost(model: ModelInfo, line: WorkloadLine): number {
  const inputCost =
    (line.requestsPerMonth * line.avgInputTokens * model.inputPer1M) / 1e6;
  const outputCost =
    (line.requestsPerMonth * line.avgOutputTokens * model.outputPer1M) / 1e6;
  return inputCost + outputCost;
}

function inputCost(model: ModelInfo, line: WorkloadLine): number {
  return (line.requestsPerMonth * line.avgInputTokens * model.inputPer1M) / 1e6;
}

const NOTCH_DOWN: Record<QualityLevel, QualityLevel | null> = {
  frontier: "balanced",
  balanced: "good-enough",
  "good-enough": null,
};

/** Models meeting the quality threshold for the line, cheapest first. */
export function rankedOptions(line: WorkloadLine): ModelInfo[] {
  const threshold = QUALITY_THRESHOLD[line.quality];
  return MODELS.filter((m) => m.capability[line.taskType] >= threshold).sort(
    (a, b) => lineCost(a, line) - lineCost(b, line),
  );
}

export interface LeverBreakdown {
  downgrade: number;
  routing: number;
  batch: number;
  caching: number;
}

export interface LineResult {
  line: WorkloadLine;
  currentModel: ModelInfo;
  currentCost: number;
  /** Cheapest model meeting the quality bar (may be the current model). */
  recommendedModel: ModelInfo;
  /** Cheaper model easy requests are routed to, if any. */
  routingModel: ModelInfo | null;
  optimisedCost: number;
  saving: number;
  levers: LeverBreakdown;
  /** Top 3 model options meeting the quality bar, cheapest first. */
  topOptions: { model: ModelInfo; monthlyCost: number }[];
  reason: string;
}

export function optimiseLine(line: WorkloadLine): LineResult {
  const currentModel = getModel(line.modelId);
  const currentCost = lineCost(currentModel, line);

  // 1. Downgrade
  const options = rankedOptions(line);
  const recommended =
    options.length > 0 && lineCost(options[0], line) < currentCost
      ? options[0]
      : currentModel;
  const afterDowngrade = lineCost(recommended, line);
  const downgradeSaving = currentCost - afterDowngrade;

  // 2. Routing: easy share to cheapest model one notch lower, if cheaper.
  const lowerQuality = NOTCH_DOWN[line.quality];
  let routingModel: ModelInfo | null = null;
  let afterRouting = afterDowngrade;
  if (lowerQuality) {
    const easyThreshold = QUALITY_THRESHOLD[lowerQuality];
    const easyCandidates = MODELS.filter(
      (m) =>
        m.id !== recommended.id &&
        m.capability[line.taskType] >= easyThreshold &&
        lineCost(m, line) < afterDowngrade,
    ).sort((a, b) => lineCost(a, line) - lineCost(b, line));
    if (easyCandidates.length > 0) {
      routingModel = easyCandidates[0];
      afterRouting =
        (1 - ROUTING_EASY_SHARE) * afterDowngrade +
        ROUTING_EASY_SHARE * lineCost(routingModel, line);
    }
  }
  const routingSaving = afterDowngrade - afterRouting;

  // Blended model mix after routing, for batch/caching pricing.
  const mix: { model: ModelInfo; share: number }[] = routingModel
    ? [
        { model: recommended, share: 1 - ROUTING_EASY_SHARE },
        { model: routingModel, share: ROUTING_EASY_SHARE },
      ]
    : [{ model: recommended, share: 1 }];

  // 3. Batch: waitable share, per-model verified discount only.
  const waitable = clampPct(line.waitablePct) / 100;
  let batchSaving = 0;
  for (const { model, share } of mix) {
    if (model.batchDiscount) {
      batchSaving += share * lineCost(model, line) * waitable * model.batchDiscount;
    }
  }
  const afterBatch = afterRouting - batchSaving;

  // 4. Caching: repeated-prefix input tokens, non-batch share only,
  //    per-model verified cached price only.
  const prefix = clampPct(line.repeatedPrefixPct) / 100;
  let cachingSaving = 0;
  for (const { model, share } of mix) {
    if (model.cachedInputPer1M !== null && model.inputPer1M > 0) {
      const cachedFractionSaving =
        1 - model.cachedInputPer1M / model.inputPer1M;
      cachingSaving +=
        share *
        inputCost(model, line) *
        prefix *
        (1 - waitable) *
        cachedFractionSaving;
    }
  }
  const optimisedCost = afterBatch - cachingSaving;

  const topOptions = options.slice(0, 3).map((model) => ({
    model,
    monthlyCost: lineCost(model, line),
  }));

  return {
    line,
    currentModel,
    currentCost,
    recommendedModel: recommended,
    routingModel,
    optimisedCost,
    saving: currentCost - optimisedCost,
    levers: {
      downgrade: downgradeSaving,
      routing: routingSaving,
      batch: batchSaving,
      caching: cachingSaving,
    },
    topOptions,
    reason: buildReason(line, currentModel, recommended, routingModel, {
      downgrade: downgradeSaving,
      routing: routingSaving,
      batch: batchSaving,
      caching: cachingSaving,
    }),
  };
}

function buildReason(
  line: WorkloadLine,
  current: ModelInfo,
  recommended: ModelInfo,
  routingModel: ModelInfo | null,
  levers: LeverBreakdown,
): string {
  const task = TASK_LABELS[line.taskType].toLowerCase();
  if (recommended.id !== current.id && levers.downgrade > 0) {
    return `${recommended.name} clears your ${line.quality} quality bar for ${task} at a fraction of ${current.name}'s price — the model swap does most of the work.`;
  }
  const biggest = (Object.entries(levers) as [keyof LeverBreakdown, number][])
    .sort((a, b) => b[1] - a[1])[0];
  if (!biggest || biggest[1] <= 0) {
    return `${current.name} is already the cheapest model that clears your ${line.quality} bar for ${task}, and no cache/batch/routing lever applies — this line is already lean.`;
  }
  switch (biggest[0]) {
    case "routing":
      return `Keep ${current.name} for hard requests, but route the easy ~${Math.round(ROUTING_EASY_SHARE * 100)}% to ${routingModel?.name ?? "a cheaper model"}.`;
    case "batch":
      return `${current.name} is the right model; the win is sending the waitable share through the batch API instead of paying real-time prices.`;
    case "caching":
      return `${current.name} is the right model; the win is prompt caching on your repeated prefix instead of re-paying full input price every request.`;
    default:
      return `${current.name} is already well matched to this workload.`;
  }
}

export interface Report {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySaving: number;
  annualSaving: number;
  savingPct: number;
  levers: LeverBreakdown;
  /** Optimised cost with Meterline's flat 20% committed-capacity discount. */
  meterlineMonthly: number;
  meterlineExtraSaving: number;
  alreadyEfficient: boolean;
}

export function buildReport(lines: WorkloadLine[]): Report {
  const results = lines.map(optimiseLine);
  const currentMonthly = sum(results.map((r) => r.currentCost));
  const optimisedMonthly = sum(results.map((r) => r.optimisedCost));
  const monthlySaving = currentMonthly - optimisedMonthly;
  const levers: LeverBreakdown = {
    downgrade: sum(results.map((r) => r.levers.downgrade)),
    routing: sum(results.map((r) => r.levers.routing)),
    batch: sum(results.map((r) => r.levers.batch)),
    caching: sum(results.map((r) => r.levers.caching)),
  };
  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    monthlySaving,
    annualSaving: monthlySaving * 12,
    savingPct: currentMonthly > 0 ? (monthlySaving / currentMonthly) * 100 : 0,
    levers,
    meterlineMonthly: optimisedMonthly * (1 - METERLINE_DISCOUNT),
    meterlineExtraSaving: optimisedMonthly * METERLINE_DISCOUNT,
    alreadyEfficient: monthlySaving < 50,
  };
}

function clampPct(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

function sum(xs: number[]): number {
  return xs.reduce((a, b) => a + b, 0);
}

export function formatUSD(n: number): string {
  if (Math.abs(n) >= 1000) {
    return `$${Math.round(n).toLocaleString("en-US")}`;
  }
  if (Math.abs(n) >= 10) return `$${n.toFixed(0)}`;
  return `$${n.toFixed(2)}`;
}
