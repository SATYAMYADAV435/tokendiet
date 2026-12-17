import { z } from "zod";
import { MODELS } from "./models";
import { QUALITY_LEVELS, TASK_TYPES, type WorkloadLine } from "./types";

/**
 * Shareable report URLs. The whole report input (models, volumes,
 * task types — never email/company) is encoded into the URL itself,
 * so shared links need no database and cannot leak lead data.
 */

const modelIds = new Set(MODELS.map((m) => m.id));

const sharedLineSchema = z.tuple([
  z.string().refine((id) => modelIds.has(id)),
  z.number().finite().min(0).max(1_000_000_000),
  z.number().finite().min(0).max(2_000_000),
  z.number().finite().min(0).max(2_000_000),
  z.enum(TASK_TYPES),
  z.enum(QUALITY_LEVELS),
  z.number().finite().min(0).max(100),
  z.number().finite().min(0).max(100),
]);

const sharedReportSchema = z.object({
  v: z.literal(1),
  lines: z.array(sharedLineSchema).min(1).max(10),
});

export function encodeReport(lines: WorkloadLine[]): string {
  const payload = {
    v: 1 as const,
    lines: lines.map((l) => [
      l.modelId,
      l.requestsPerMonth,
      l.avgInputTokens,
      l.avgOutputTokens,
      l.taskType,
      l.quality,
      l.repeatedPrefixPct,
      l.waitablePct,
    ]),
  };
  const json = JSON.stringify(payload);
  const base64 =
    typeof window === "undefined"
      ? Buffer.from(json, "utf8").toString("base64")
      : btoa(unescape(encodeURIComponent(json)));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeReport(code: string): WorkloadLine[] | null {
  try {
    const base64 = code.replace(/-/g, "+").replace(/_/g, "/");
    const json =
      typeof window === "undefined"
        ? Buffer.from(base64, "base64").toString("utf8")
        : decodeURIComponent(escape(atob(base64)));
    const parsed = sharedReportSchema.safeParse(JSON.parse(json));
    if (!parsed.success) return null;
    return parsed.data.lines.map((tuple, i) => ({
      id: `shared-${i}`,
      modelId: tuple[0],
      requestsPerMonth: tuple[1],
      avgInputTokens: tuple[2],
      avgOutputTokens: tuple[3],
      taskType: tuple[4],
      quality: tuple[5],
      repeatedPrefixPct: tuple[6],
      waitablePct: tuple[7],
    }));
  } catch {
    return null;
  }
}
