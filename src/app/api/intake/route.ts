import { NextResponse } from "next/server";
import { heuristicParse } from "@/lib/heuristic";
import { intakeSystemPrompt, intakeUserPrompt } from "@/lib/prompt";
import {
  budgetRemaining,
  clientIp,
  rateLimit,
  recordSpend,
} from "@/lib/ratelimit";
import { intakeRequestSchema, parseExtraction } from "@/lib/schema";

/**
 * Plain-English intake.
 *
 * - If GEMINI_API_KEY or OPENAI_API_KEY is configured AND the daily
 *   spend cap (LLM_DAILY_BUDGET_USD, default $1) has room, call the
 *   LLM, then validate its output against the zod schema. Invalid
 *   output is rejected, never repaired silently.
 * - In every other case (no key, cap hit, provider error, invalid
 *   JSON) fall back to the deterministic heuristic parser and say so.
 * The tool therefore works fully with AI switched off.
 */

const RATE_LIMIT = 10; // requests
const RATE_WINDOW_MS = 60 * 60 * 1000; // per hour per IP
/** Rough worst-case cost estimate per intake call, for the spend cap. */
const ESTIMATED_COST_USD = 0.002;

async function callGemini(text: string): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.LLM_MODEL ?? "gemini-3.5-flash-lite";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": key,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: intakeSystemPrompt() }] },
        contents: [{ role: "user", parts: [{ text: intakeUserPrompt(text) }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0,
          maxOutputTokens: 1024,
        },
      }),
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
}

async function callOpenAI(text: string): Promise<string | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const model = process.env.LLM_MODEL ?? "gpt-6-luna";
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0,
      max_tokens: 1024,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: intakeSystemPrompt() },
        { role: "user", content: intakeUserPrompt(text) },
      ],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content ?? null;
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limit = rateLimit(`intake:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        message: `Too many parse requests. Try again in ${limit.retryAfterSeconds}s, or use the manual form — it always works.`,
      },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = intakeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Please describe your workload in 10–4000 characters." },
      { status: 400 },
    );
  }
  const { text } = parsed.data;

  const hasKey = Boolean(process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY);
  if (hasKey && budgetRemaining()) {
    try {
      const raw =
        (await callGemini(text).catch(() => null)) ??
        (await callOpenAI(text).catch(() => null));
      recordSpend(ESTIMATED_COST_USD);
      const extraction = raw ? parseExtraction(raw) : null;
      if (extraction) {
        return NextResponse.json({ source: "llm", ...extraction });
      }
      // LLM failed or produced invalid output: honest fallback.
      const fallback = heuristicParse(text);
      return NextResponse.json({
        source: "heuristic",
        lines: fallback.lines,
        warnings: [
          "The AI parser returned something we could not validate, so the built-in heuristic was used instead.",
          ...fallback.warnings,
        ],
      });
    } catch {
      // fall through to heuristic
    }
  }

  const fallback = heuristicParse(text);
  return NextResponse.json({
    source: "heuristic",
    lines: fallback.lines,
    warnings: hasKey
      ? [
          "Daily AI budget reached, so the built-in heuristic parser was used. The manual form is unaffected.",
          ...fallback.warnings,
        ]
      : fallback.warnings,
  });
}
