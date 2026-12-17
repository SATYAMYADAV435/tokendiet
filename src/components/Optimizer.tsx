"use client";

import { useEffect, useMemo, useState } from "react";
import { buildReport } from "@/lib/engine";
import { MODELS, PRICING_CHECKED_DATE, getModel } from "@/lib/models";
import { encodeReport } from "@/lib/share";
import {
  PROVIDERS,
  QUALITY_LABELS,
  QUALITY_LEVELS,
  TASK_LABELS,
  TASK_TYPES,
  type Provider,
  type QualityLevel,
  type TaskType,
  type WorkloadLine,
} from "@/lib/types";
import LeadForm from "./LeadForm";
import Results from "./Results";

const STORAGE_KEY = "tokendiet-workload-v1";

function defaultModel(provider: Provider, tier: "flagship" | "mid" | "small") {
  return (
    MODELS.find((m) => m.provider === provider && m.tier === tier) ?? MODELS[0]
  );
}

let counter = 0;
function newLine(partial: Partial<WorkloadLine> = {}): WorkloadLine {
  counter += 1;
  return {
    id: `line-${counter}`,
    modelId: defaultModel("OpenAI", "flagship").id,
    requestsPerMonth: 500_000,
    avgInputTokens: 2000,
    avgOutputTokens: 400,
    taskType: "customer-support",
    quality: "balanced",
    repeatedPrefixPct: 60,
    waitablePct: 0,
    ...partial,
  };
}

const PRESETS: { label: string; lines: () => WorkloadLine[] }[] = [
  {
    label: "Support bot on a flagship model",
    lines: () => [
      newLine({
        modelId: defaultModel("OpenAI", "flagship").id,
        requestsPerMonth: 800_000,
        avgInputTokens: 2500,
        avgOutputTokens: 350,
        taskType: "customer-support",
        quality: "balanced",
        repeatedPrefixPct: 70,
        waitablePct: 0,
      }),
    ],
  },
  {
    label: "Nightly document summarisation",
    lines: () => [
      newLine({
        modelId: defaultModel("Anthropic", "flagship").id,
        requestsPerMonth: 60_000,
        avgInputTokens: 12000,
        avgOutputTokens: 800,
        taskType: "summarisation",
        quality: "balanced",
        repeatedPrefixPct: 20,
        waitablePct: 90,
      }),
    ],
  },
  {
    label: "Coding assistant, frontier quality",
    lines: () => [
      newLine({
        modelId: defaultModel("Anthropic", "flagship").id,
        requestsPerMonth: 200_000,
        avgInputTokens: 6000,
        avgOutputTokens: 1200,
        taskType: "coding",
        quality: "frontier",
        repeatedPrefixPct: 50,
        waitablePct: 0,
      }),
    ],
  },
];

interface IntakeResponse {
  source: "llm" | "heuristic";
  lines: (Omit<WorkloadLine, "id"> & { inferredFields: string[] })[];
  warnings: string[];
}

export default function Optimizer() {
  const [lines, setLines] = useState<WorkloadLine[]>(() => PRESETS[0].lines());
  const [hydrated, setHydrated] = useState(false);
  const [intakeText, setIntakeText] = useState("");
  const [intakeState, setIntakeState] = useState<
    | { kind: "idle" }
    | { kind: "loading" }
    | { kind: "done"; source: string; warnings: string[]; inferred: string[] }
    | { kind: "error"; message: string }
  >({ kind: "idle" });
  const [shareState, setShareState] = useState<string>("");

  // Restore persisted form state.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WorkloadLine[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          // One-time hydration from localStorage after mount (SSR-safe).
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setLines(
            parsed.filter((l) => MODELS.some((m) => m.id === l.modelId)),
          );
        }
      }
    } catch {
      // Corrupt storage should never break the tool.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Storage full/blocked: tool still works for this session.
    }
  }, [lines, hydrated]);

  const report = useMemo(() => buildReport(lines), [lines]);

  function updateLine(id: string, patch: Partial<WorkloadLine>) {
    setLines((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    );
  }

  async function runIntake() {
    setIntakeState({ kind: "loading" });
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: intakeText }),
      });
      const data = (await res.json().catch(() => ({}))) as
        | IntakeResponse
        | { message?: string };
      if (!res.ok || !("lines" in data)) {
        setIntakeState({
          kind: "error",
          message:
            ("message" in data && data.message) ||
            "Could not parse that. Use the form below instead — it always works.",
        });
        return;
      }
      setLines(
        data.lines.map((l) =>
          newLine({
            modelId: l.modelId,
            requestsPerMonth: l.requestsPerMonth,
            avgInputTokens: l.avgInputTokens,
            avgOutputTokens: l.avgOutputTokens,
            taskType: l.taskType,
            quality: l.quality,
            repeatedPrefixPct: l.repeatedPrefixPct,
            waitablePct: l.waitablePct,
          }),
        ),
      );
      setIntakeState({
        kind: "done",
        source: data.source,
        warnings: data.warnings,
        inferred: data.lines.flatMap((l) => l.inferredFields),
      });
    } catch {
      setIntakeState({
        kind: "error",
        message:
          "Network error. Use the form below instead — it always works.",
      });
    }
  }

  async function share() {
    const url = `${window.location.origin}/r/${encodeReport(lines)}`;
    try {
      await navigator.clipboard.writeText(url);
      setShareState("Share link copied — it contains models and volumes only, never your email.");
    } catch {
      setShareState(url);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-200";
  const labelClass = "mb-1 block text-xs font-medium text-zinc-700";

  return (
    <div className="space-y-10">
      {/* Plain-English intake */}
      <section
        aria-label="Describe your workload in plain English"
        className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm"
      >
        <h2 className="text-lg font-semibold text-zinc-900">
          Describe your workload in plain English
        </h2>
        <p className="mt-1 text-sm text-zinc-600">
          e.g. “We run a support chatbot on a flagship model, about 800k
          requests a month, roughly 2,500 input tokens and 350 output tokens
          each, most of the prompt is the same system prompt.”
        </p>
        <label htmlFor="intake-text" className="sr-only">
          Describe your LLM workload
        </label>
        <textarea
          id="intake-text"
          value={intakeText}
          onChange={(e) => setIntakeText(e.target.value)}
          maxLength={4000}
          rows={4}
          className={`${inputClass} mt-3`}
          placeholder="We use … for …, about … requests a month…"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={runIntake}
            disabled={intakeState.kind === "loading" || intakeText.trim().length < 10}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-400 disabled:opacity-50"
          >
            {intakeState.kind === "loading" ? "Parsing…" : "Fill the form for me"}
          </button>
          <span className="text-xs text-zinc-500">
            {intakeText.length}/4000 characters. The manual form below always
            works, with or without AI.
          </span>
        </div>
        {intakeState.kind === "error" && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {intakeState.message}
          </p>
        )}
        {intakeState.kind === "done" && (
          <div role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            <p>
              Filled by{" "}
              {intakeState.source === "llm"
                ? "an AI model, then validated against our schema"
                : "the built-in heuristic parser (no AI model was called)"}
              . Review the form below before trusting the numbers.
            </p>
            {intakeState.inferred.length > 0 && (
              <p className="mt-1">
                Guessed for you (check these):{" "}
                {[...new Set(intakeState.inferred)].join(", ")}.
              </p>
            )}
            {intakeState.warnings.map((w) => (
              <p key={w} className="mt-1">
                {w}
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Workload form */}
      <section aria-label="Your workload" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-zinc-900">Your workload</h2>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setLines(preset.lines())}
                className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition hover:border-emerald-600 hover:text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-300"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {lines.map((line, index) => {
          const model = getModel(line.modelId);
          return (
            <fieldset
              key={line.id}
              className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm"
            >
              <legend className="px-1 text-sm font-semibold text-zinc-900">
                Workload line {index + 1}
              </legend>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor={`${line.id}-provider`} className={labelClass}>
                    Provider
                  </label>
                  <select
                    id={`${line.id}-provider`}
                    value={model.provider}
                    onChange={(e) => {
                      const provider = e.target.value as Provider;
                      updateLine(line.id, {
                        modelId: defaultModel(provider, "mid").id,
                      });
                    }}
                    className={inputClass}
                  >
                    {PROVIDERS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`${line.id}-model`} className={labelClass}>
                    Model
                  </label>
                  <select
                    id={`${line.id}-model`}
                    value={line.modelId}
                    onChange={(e) =>
                      updateLine(line.id, { modelId: e.target.value })
                    }
                    className={inputClass}
                  >
                    {MODELS.filter((m) => m.provider === model.provider).map(
                      (m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} (${m.inputPer1M}/${m.outputPer1M} per 1M)
                        </option>
                      ),
                    )}
                  </select>
                </div>
                <div>
                  <label htmlFor={`${line.id}-requests`} className={labelClass}>
                    Requests / month
                  </label>
                  <input
                    id={`${line.id}-requests`}
                    type="number"
                    min={0}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      updateLine(line.id, {
                        requestsPerMonth: Number(e.target.value),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor={`${line.id}-task`} className={labelClass}>
                    Task type
                  </label>
                  <select
                    id={`${line.id}-task`}
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(line.id, {
                        taskType: e.target.value as TaskType,
                      })
                    }
                    className={inputClass}
                  >
                    {TASK_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {TASK_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`${line.id}-input`} className={labelClass}>
                    Avg input tokens / request
                  </label>
                  <input
                    id={`${line.id}-input`}
                    type="number"
                    min={0}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      updateLine(line.id, {
                        avgInputTokens: Number(e.target.value),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor={`${line.id}-output`} className={labelClass}>
                    Avg output tokens / request
                  </label>
                  <input
                    id={`${line.id}-output`}
                    type="number"
                    min={0}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      updateLine(line.id, {
                        avgOutputTokens: Number(e.target.value),
                      })
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor={`${line.id}-quality`} className={labelClass}>
                    Quality requirement
                  </label>
                  <select
                    id={`${line.id}-quality`}
                    value={line.quality}
                    onChange={(e) =>
                      updateLine(line.id, {
                        quality: e.target.value as QualityLevel,
                      })
                    }
                    className={inputClass}
                  >
                    {QUALITY_LEVELS.map((q) => (
                      <option key={q} value={q}>
                        {QUALITY_LABELS[q]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor={`${line.id}-prefix`} className={labelClass}>
                      Repeated prefix: {line.repeatedPrefixPct}%
                    </label>
                    <input
                      id={`${line.id}-prefix`}
                      type="range"
                      min={0}
                      max={100}
                      value={line.repeatedPrefixPct}
                      onChange={(e) =>
                        updateLine(line.id, {
                          repeatedPrefixPct: Number(e.target.value),
                        })
                      }
                      className="w-full accent-emerald-700"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${line.id}-waitable`} className={labelClass}>
                      Can wait 24h: {line.waitablePct}%
                    </label>
                    <input
                      id={`${line.id}-waitable`}
                      type="range"
                      min={0}
                      max={100}
                      value={line.waitablePct}
                      onChange={(e) =>
                        updateLine(line.id, {
                          waitablePct: Number(e.target.value),
                        })
                      }
                      className="w-full accent-emerald-700"
                    />
                  </div>
                </div>
              </div>
              {lines.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setLines((prev) => prev.filter((l) => l.id !== line.id))
                  }
                  className="mt-4 text-sm font-medium text-red-700 underline-offset-2 hover:underline focus:outline-none focus:ring-2 focus:ring-red-300"
                >
                  Remove this line
                </button>
              )}
            </fieldset>
          );
        })}

        <button
          type="button"
          onClick={() => setLines((prev) => [...prev, newLine()])}
          className="rounded-lg border border-dashed border-zinc-400 bg-white px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:border-emerald-600 hover:text-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-300"
        >
          + Add another workload line
        </button>
        <p className="text-xs text-zinc-500">
          Your inputs are saved in this browser only (localStorage), so a
          reload does not lose them. Prices checked {PRICING_CHECKED_DATE}{" "}
          against official provider pages — see PRICING_SOURCES.md in the repo.
        </p>
      </section>

      <Results report={report} />

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={share}
          className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-400"
        >
          Copy shareable report link
        </button>
        {shareState && (
          <span role="status" className="break-all text-sm text-zinc-600">
            {shareState}
          </span>
        )}
      </div>

      {report.monthlySaving > 1000 ? (
        <LeadForm
          intent="meterline-quote"
          heading="Saving over $1,000/mo? Meterline can bank it for you"
          subheading="Meterline committed capacity takes another flat 20% off the optimised figure. Leave your email and we will send the full report plus a committed-capacity quote."
          cta="Get my report + Meterline quote"
          monthlySaving={report.monthlySaving}
          currentMonthly={report.currentMonthly}
        />
      ) : report.alreadyEfficient ? (
        <div className="space-y-4">
          <div
            role="status"
            className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 text-zinc-800"
          >
            <p className="font-semibold">Honestly? You are already lean.</p>
            <p className="mt-1 text-sm">
              We found under $50/mo of savings, which usually means your model
              choice already fits the job. We will not invent savings to sell
              you something. If prices drop or a cheaper model clears your
              quality bar, we can tell you.
            </p>
          </div>
          <LeadForm
            intent="price-drop-alerts"
            heading="Get price-drop alerts instead"
            subheading="One email when a model that fits your workload gets cheaper. Nothing else."
            cta="Alert me on price drops"
            monthlySaving={report.monthlySaving}
            currentMonthly={report.currentMonthly}
          />
        </div>
      ) : (
        <LeadForm
          intent="full-report"
          heading="Email me this report"
          subheading="Get the full breakdown, the exact model swaps, and a checklist for validating quality before you switch."
          cta="Send my full report"
          monthlySaving={report.monthlySaving}
          currentMonthly={report.currentMonthly}
        />
      )}
    </div>
  );
}
