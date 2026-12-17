import { z } from "zod";
import { MODELS } from "./models";
import { QUALITY_LEVELS, TASK_TYPES } from "./types";

const modelIds = new Set(MODELS.map((m) => m.id));

/**
 * Schema for one workload line as extracted by the LLM intake (or the
 * heuristic fallback). The LLM's raw output is NEVER trusted: it must
 * pass this schema, reference a model we actually price, and stay
 * inside sane bounds, or the whole extraction is rejected and the user
 * gets the manual form instead.
 */
export const extractedLineSchema = z.object({
  modelId: z
    .string()
    .refine((id) => modelIds.has(id), "unknown model id"),
  requestsPerMonth: z.number().finite().min(1).max(1_000_000_000),
  avgInputTokens: z.number().finite().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().min(0).max(2_000_000),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_LEVELS),
  repeatedPrefixPct: z.number().finite().min(0).max(100),
  waitablePct: z.number().finite().min(0).max(100),
  /** Field names the extractor guessed rather than read from the text. */
  inferredFields: z.array(z.string()).max(10).default([]),
});

export const extractionSchema = z.object({
  lines: z.array(extractedLineSchema).min(1).max(10),
  warnings: z.array(z.string()).max(10).default([]),
});

export type ExtractedLine = z.infer<typeof extractedLineSchema>;
export type Extraction = z.infer<typeof extractionSchema>;

/**
 * Parse + validate raw LLM output. Accepts a JSON string (possibly
 * wrapped in a markdown code fence) or an already-parsed object.
 * Returns null on any failure — callers fall back, never crash.
 */
export function parseExtraction(raw: unknown): Extraction | null {
  let value: unknown = raw;
  if (typeof raw === "string") {
    const cleaned = raw
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    try {
      value = JSON.parse(cleaned);
    } catch {
      return null;
    }
  }
  const result = extractionSchema.safeParse(value);
  return result.success ? result.data : null;
}

export const intakeRequestSchema = z.object({
  text: z.string().min(10).max(4000),
});

export const SPEND_BANDS = [
  "under-500",
  "500-2000",
  "2000-10000",
  "10000-50000",
  "over-50000",
  "prefer-not-to-say",
] as const;

export const leadSchema = z.object({
  email: z.email().max(254),
  company: z.string().max(120).optional().default(""),
  role: z.string().max(120).optional().default(""),
  spendBand: z.enum(SPEND_BANDS).optional().default("prefer-not-to-say"),
  intent: z
    .enum(["meterline-quote", "price-drop-alerts", "full-report"])
    .default("full-report"),
  /** Headline figures from the report the lead just saw (optional). */
  monthlySaving: z.number().finite().min(0).max(10_000_000).optional(),
  currentMonthly: z.number().finite().min(0).max(100_000_000).optional(),
  /** Honeypot — real users never fill this. */
  website: z.string().max(200).optional().default(""),
});

export type Lead = z.infer<typeof leadSchema>;
