import { NextResponse } from "next/server";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { leadSchema, type Lead } from "@/lib/schema";

/**
 * Lead capture.
 *
 * Storage/email are env-gated and honest:
 * - SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY set  -> insert into the
 *   `leads` table via PostgREST (schema SQL in README/ARCHITECTURE).
 * - RESEND_API_KEY + LEAD_NOTIFY_EMAIL set        -> transactional
 *   notification email via Resend.
 * - Neither set (e.g. local dev / unconfigured deploy): nothing is
 *   stored, we say so in the response, and in development only we log
 *   a structured line so the flow can be tested end to end. We never
 *   pretend a lead was saved when it was not.
 */

const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;

async function storeInSupabase(lead: Lead): Promise<boolean> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return false;
  const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/leads`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      apikey: key,
      authorization: `Bearer ${key}`,
      prefer: "return=minimal",
    },
    body: JSON.stringify({
      email: lead.email,
      company: lead.company || null,
      role: lead.role || null,
      spend_band: lead.spendBand,
      intent: lead.intent,
      monthly_saving: lead.monthlySaving ?? null,
      current_monthly: lead.currentMonthly ?? null,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  return res.ok;
}

async function notifyViaResend(lead: Lead): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.LEAD_NOTIFY_EMAIL;
  if (!key || !to) return false;
  const from =
    process.env.LEAD_FROM_EMAIL ?? "TokenDiet <onboarding@resend.dev>";
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: lead.email,
      subject: `New TokenDiet lead (${lead.intent}): ${lead.email}`,
      text: [
        `Email: ${lead.email}`,
        `Company: ${lead.company || "-"}`,
        `Role: ${lead.role || "-"}`,
        `Spend band: ${lead.spendBand}`,
        `Intent: ${lead.intent}`,
        `Report current monthly: ${lead.currentMonthly ?? "-"}`,
        `Report monthly saving: ${lead.monthlySaving ?? "-"}`,
      ].join("\n"),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  return res.ok;
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  const limit = rateLimit(`leads:${ip}`, RATE_LIMIT, RATE_WINDOW_MS);
  if (!limit.allowed) {
    return NextResponse.json(
      { message: "Too many submissions from this connection. Please wait a bit." },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Please enter a valid work email." },
      { status: 400 },
    );
  }
  const lead = parsed.data;

  // Honeypot filled = bot. Pretend success, store nothing.
  if (lead.website) {
    return NextResponse.json({ stored: false, message: "Thanks — we will be in touch." });
  }

  const supabaseConfigured = Boolean(
    process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
  const resendConfigured = Boolean(
    process.env.RESEND_API_KEY && process.env.LEAD_NOTIFY_EMAIL,
  );

  let stored = false;
  let emailed = false;
  try {
    if (supabaseConfigured) stored = await storeInSupabase(lead);
    if (resendConfigured) emailed = await notifyViaResend(lead);
  } catch {
    // handled by the honest-status response below
  }

  if (stored || emailed) {
    return NextResponse.json({
      stored,
      emailed,
      message:
        lead.intent === "price-drop-alerts"
          ? "Done — we will email you when a model that fits your workload gets cheaper."
          : "Done — your full report is on its way to your inbox.",
    });
  }

  if (!supabaseConfigured && !resendConfigured) {
    if (process.env.NODE_ENV === "development") {
      // Local-dev only structured log so the flow is testable without
      // any account. Never runs in production.
      console.info(
        JSON.stringify({ event: "lead_dev_fallback", ...lead, website: undefined }),
      );
      return NextResponse.json({
        stored: false,
        emailed: false,
        message:
          "Dev mode: lead capture is not configured (no Supabase/Resend env vars), so this was logged locally only and not stored.",
      });
    }
    return NextResponse.json(
      {
        stored: false,
        emailed: false,
        message:
          "Lead capture is not configured on this deployment yet, so we could not save your email. Your report above is still yours — use the share link to keep it.",
      },
      { status: 503 },
    );
  }

  return NextResponse.json(
    {
      stored: false,
      emailed: false,
      message: "We could not save your details just now. Please try again in a minute.",
    },
    { status: 502 },
  );
}
