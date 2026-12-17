import { formatUSD, type Report } from "@/lib/engine";
import { TASK_LABELS } from "@/lib/types";

const LEVER_LABELS: [keyof Report["levers"], string, string][] = [
  ["downgrade", "Model downgrade", "bg-emerald-600"],
  ["routing", "Routing easy requests", "bg-teal-500"],
  ["batch", "Batch API (waitable share)", "bg-cyan-600"],
  ["caching", "Prompt caching", "bg-sky-500"],
];

export default function Results({ report }: { report: Report }) {
  const maxLever = Math.max(
    1,
    ...LEVER_LABELS.map(([key]) => report.levers[key]),
  );

  return (
    <section aria-label="Your savings report" className="space-y-6">
      <div className="overflow-hidden rounded-3xl bg-zinc-950 text-white shadow-lg">
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              You pay now
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums">
              {formatUSD(report.currentMonthly)}
              <span className="text-base font-normal text-zinc-400">/mo</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Optimised
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-emerald-400">
              {formatUSD(report.optimisedMonthly)}
              <span className="text-base font-normal text-zinc-400">/mo</span>
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              You save
            </p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-emerald-400">
              {formatUSD(report.monthlySaving)}
              <span className="text-base font-normal text-zinc-400">/mo</span>
            </p>
            <p className="mt-1 text-sm text-zinc-300">
              {formatUSD(report.annualSaving)}/year ·{" "}
              {report.savingPct.toFixed(0)}% cheaper
            </p>
          </div>
        </div>
        <div className="border-t border-white/10 px-6 py-4 text-sm text-zinc-300 sm:px-8">
          With Meterline committed capacity (flat 20% off the optimised
          figure):{" "}
          <span className="font-semibold text-white">
            {formatUSD(report.meterlineMonthly)}/mo
          </span>{" "}
          — another {formatUSD(report.meterlineExtraSaving)}/mo. Not included
          in the headline above.
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h3 className="font-semibold text-zinc-900">Where the saving comes from</h3>
        <p className="mt-1 text-xs text-zinc-500">
          Levers are applied in order — downgrade, routing, batch, caching —
          each on what is left, so nothing is double-counted. The bars sum to
          your headline saving.
        </p>
        <ul className="mt-4 space-y-3">
          {LEVER_LABELS.map(([key, label, color]) => (
            <li key={key} className="grid grid-cols-[10rem_1fr_5rem] items-center gap-3 text-sm">
              <span className="text-zinc-700">{label}</span>
              <span
                className="h-3 overflow-hidden rounded-full bg-zinc-100"
                role="img"
                aria-label={`${label}: ${formatUSD(report.levers[key])} per month`}
              >
                <span
                  className={`block h-full rounded-full ${color}`}
                  style={{
                    width: `${Math.max(0, (report.levers[key] / maxLever) * 100)}%`,
                  }}
                />
              </span>
              <span className="text-right font-medium tabular-nums text-zinc-900">
                {formatUSD(report.levers[key])}/mo
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        {report.lines.map((result, index) => (
          <article
            key={result.line.id}
            className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-semibold text-zinc-900">
                Line {index + 1}: {TASK_LABELS[result.line.taskType]} on{" "}
                {result.currentModel.name}
              </h3>
              <p className="text-sm tabular-nums text-zinc-600">
                {formatUSD(result.currentCost)}/mo →{" "}
                <span className="font-semibold text-emerald-700">
                  {formatUSD(result.optimisedCost)}/mo
                </span>{" "}
                (save {formatUSD(result.saving)})
              </p>
            </div>
            <p className="mt-2 text-sm text-zinc-700">{result.reason}</p>
            {result.topOptions.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <caption className="pb-2 text-left text-xs font-medium uppercase tracking-wide text-zinc-500">
                    Cheapest models that clear your quality bar
                  </caption>
                  <thead>
                    <tr className="border-b border-zinc-200 text-xs text-zinc-500">
                      <th scope="col" className="py-1 pr-3 font-medium">Model</th>
                      <th scope="col" className="py-1 pr-3 font-medium">Provider</th>
                      <th scope="col" className="py-1 pr-3 font-medium">Input / output per 1M</th>
                      <th scope="col" className="py-1 pr-3 font-medium">Capability*</th>
                      <th scope="col" className="py-1 font-medium">This line</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.topOptions.map(({ model, monthlyCost }) => (
                      <tr key={model.id} className="border-b border-zinc-100">
                        <td className="py-2 pr-3 font-medium text-zinc-900">
                          {model.name}
                          {model.id === result.recommendedModel.id && (
                            <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                              recommended
                            </span>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-zinc-600">{model.provider}</td>
                        <td className="py-2 pr-3 tabular-nums text-zinc-600">
                          ${model.inputPer1M} / ${model.outputPer1M}
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-zinc-600">
                          {model.capability[result.line.taskType]}/100
                        </td>
                        <td className="py-2 tabular-nums text-zinc-900">
                          {formatUSD(monthlyCost)}/mo
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-2 text-xs text-zinc-500">
                  *Capability is our documented judgement index for this task
                  type (see MODEL_TIERS.md in the repo), not a provider claim.
                  Trade-off: cheaper models trade headroom on hard edge cases —
                  validate on your own evals before switching production
                  traffic.
                </p>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
