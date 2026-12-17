/**
 * Minimal in-memory rate limiter + daily LLM spend cap.
 *
 * Honest limits: state lives in one server process, so it resets on
 * deploy/cold start and does not coordinate across instances. That is
 * acceptable for an MVP lead-gen tool; ARCHITECTURE.md describes the
 * Redis/KV upgrade path for real scale. The caps still stop a single
 * abuser from burning the LLM budget from one IP.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (bucket.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000),
    };
  }
  bucket.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

/** Daily LLM spend tracking (estimated, in USD). */
let spendDay = "";
let spendUsd = 0;

export function dailyBudgetUsd(): number {
  const raw = Number(process.env.LLM_DAILY_BUDGET_USD ?? "1");
  return Number.isFinite(raw) && raw >= 0 ? raw : 1;
}

export function budgetRemaining(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== spendDay) {
    spendDay = today;
    spendUsd = 0;
  }
  return spendUsd < dailyBudgetUsd();
}

export function recordSpend(usd: number): void {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== spendDay) {
    spendDay = today;
    spendUsd = 0;
  }
  spendUsd += usd;
}
