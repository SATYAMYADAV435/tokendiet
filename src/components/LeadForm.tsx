"use client";

import { useState } from "react";

type Intent = "meterline-quote" | "price-drop-alerts" | "full-report";

const SPEND_OPTIONS: [string, string][] = [
  ["under-500", "Under $500/mo"],
  ["500-2000", "$500–$2,000/mo"],
  ["2000-10000", "$2,000–$10,000/mo"],
  ["10000-50000", "$10,000–$50,000/mo"],
  ["over-50000", "Over $50,000/mo"],
  ["prefer-not-to-say", "Prefer not to say"],
];

export default function LeadForm({
  intent,
  heading,
  subheading,
  cta,
  monthlySaving,
  currentMonthly,
}: {
  intent: Intent;
  heading: string;
  subheading: string;
  cta: string;
  monthlySaving: number;
  currentMonthly: number;
}) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("prefer-not-to-say");
  const [website, setWebsite] = useState(""); // honeypot
  const [state, setState] = useState<
    | { kind: "idle" }
    | { kind: "sending" }
    | { kind: "done"; message: string }
    | { kind: "error"; message: string }
  >({ kind: "idle" });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState({ kind: "sending" });
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          company,
          role,
          spendBand,
          intent,
          monthlySaving: Math.round(monthlySaving),
          currentMonthly: Math.round(currentMonthly),
          website,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        message?: string;
      };
      if (!res.ok) {
        setState({
          kind: "error",
          message: data.message ?? "Something went wrong. Please try again.",
        });
        return;
      }
      setState({
        kind: "done",
        message: data.message ?? "Thanks — we will be in touch.",
      });
    } catch {
      setState({
        kind: "error",
        message: "Network error. Please try again.",
      });
    }
  }

  if (state.kind === "done") {
    return (
      <div
        role="status"
        className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-emerald-900"
      >
        <p className="font-semibold">You are in.</p>
        <p className="mt-1 text-sm">{state.message}</p>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200";

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm"
      aria-label={heading}
    >
      <h3 className="text-lg font-semibold text-zinc-900">{heading}</h3>
      <p className="mt-1 text-sm text-zinc-600">{subheading}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="lead-email" className="mb-1 block text-xs font-medium text-zinc-700">
            Work email *
          </label>
          <input
            id="lead-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className={inputClass}
            autoComplete="email"
          />
        </div>
        <div>
          <label htmlFor="lead-company" className="mb-1 block text-xs font-medium text-zinc-700">
            Company (optional)
          </label>
          <input
            id="lead-company"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className={inputClass}
            autoComplete="organization"
          />
        </div>
        <div>
          <label htmlFor="lead-role" className="mb-1 block text-xs font-medium text-zinc-700">
            Role (optional)
          </label>
          <input
            id="lead-role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className={inputClass}
            autoComplete="organization-title"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="lead-spend" className="mb-1 block text-xs font-medium text-zinc-700">
            Current monthly LLM spend
          </label>
          <select
            id="lead-spend"
            value={spendBand}
            onChange={(e) => setSpendBand(e.target.value)}
            className={inputClass}
          >
            {SPEND_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {/* Honeypot: hidden from humans, bots fill it. */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="lead-website">Website</label>
          <input
            id="lead-website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </div>
      </div>
      {state.kind === "error" && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={state.kind === "sending"}
        className="mt-4 w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:opacity-60 sm:w-auto"
      >
        {state.kind === "sending" ? "Sending…" : cta}
      </button>
      <p className="mt-3 text-xs text-zinc-500">
        One email with your report. No spam, no selling your data. Your workload
        numbers are not stored unless you submit this form.
      </p>
    </form>
  );
}
