import type { Metadata } from "next";
import Link from "next/link";
import Results from "@/components/Results";
import { buildReport, formatUSD } from "@/lib/engine";
import { decodeReport } from "@/lib/share";

type Props = { params: Promise<{ code: string }> };

// Report is encoded in the URL, so this route renders per-request.
export const instant = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const lines = decodeReport(code);
  if (!lines) {
    return { title: "TokenDiet report" };
  }
  const report = buildReport(lines);
  const title = `Saving ${formatUSD(report.monthlySaving)}/mo on LLM costs — TokenDiet report`;
  const description = `Current ${formatUSD(report.currentMonthly)}/mo → optimised ${formatUSD(report.optimisedMonthly)}/mo (${report.savingPct.toFixed(0)}% cheaper). Run your own workload free.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedReportPage({ params }: Props) {
  const { code } = await params;
  const lines = decodeReport(code);

  if (!lines) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-zinc-950">
          This report link is not valid
        </h1>
        <p className="mt-3 text-zinc-600">
          The link may have been truncated when it was copied. Run your own
          workload instead — it takes a minute.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-white hover:bg-emerald-800"
        >
          Run my own numbers
        </Link>
      </main>
    );
  }

  const report = buildReport(lines);
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-20 sm:px-6">
      <header className="flex items-center justify-between py-6">
        <Link href="/" className="text-lg font-bold tracking-tight text-zinc-900">
          Token<span className="text-emerald-700">Diet</span>
        </Link>
        <p className="text-xs text-zinc-500">Shared savings report</p>
      </header>
      <h1 className="mb-2 text-3xl font-bold tracking-tight text-zinc-950">
        This workload could save {formatUSD(report.monthlySaving)}/mo
      </h1>
      <p className="mb-8 text-zinc-600">
        {formatUSD(report.annualSaving)} a year, by downgrading, routing,
        batching and caching — computed from official provider list prices.
        This link contains models and volumes only, never anyone&apos;s email.
      </p>
      <Results report={report} />
      <div className="mt-10 rounded-2xl bg-zinc-950 p-6 text-center text-white">
        <p className="text-lg font-semibold">What is hiding in your LLM bill?</p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-500"
        >
          Run my own numbers — free
        </Link>
      </div>
    </main>
  );
}
