import Optimizer from "@/components/Optimizer";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-20 sm:px-6">
      <header className="flex items-center justify-between py-6">
        <p className="text-lg font-bold tracking-tight text-zinc-900">
          Token<span className="text-emerald-700">Diet</span>
        </p>
        <p className="text-xs text-zinc-500">
          A free tool by <span className="font-semibold text-zinc-700">Meterline</span>
        </p>
      </header>

      <section className="py-8 text-center sm:py-12">
        <h1 className="mx-auto max-w-2xl text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl">
          Your LLM bill is probably 40% fat.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-zinc-600 sm:text-lg">
          Paste your workload. We check every major provider&apos;s real
          prices and show exactly what to downgrade, cache, batch and route —
          with the maths, not vibes.
        </p>
        <p className="mt-3 text-xs text-zinc-500">
          Free · No signup to see your number · Prices from official provider
          pages
        </p>
      </section>

      <Optimizer />

      <section className="mt-16 grid gap-6 sm:grid-cols-3">
        <div>
          <h2 className="font-semibold text-zinc-900">Deterministic maths</h2>
          <p className="mt-1 text-sm text-zinc-600">
            No LLM touches the numbers. A tested cost engine applies
            downgrade → routing → batch → caching in order, so savings are
            never double-counted.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-zinc-900">Honest when you are lean</h2>
          <p className="mt-1 text-sm text-zinc-600">
            If we find under $50/mo, we say so and offer price-drop alerts
            instead of inventing savings to sell you something.
          </p>
        </div>
        <div>
          <h2 className="font-semibold text-zinc-900">Quality bar first</h2>
          <p className="mt-1 text-sm text-zinc-600">
            We only recommend models that clear the quality bar you set for
            your task type — and tell you to validate on your own evals
            before switching.
          </p>
        </div>
      </section>

      <footer className="mt-16 border-t border-zinc-200 pt-6 text-xs leading-relaxed text-zinc-500">
        <p>
          TokenDiet is a free lead-generation tool built for Meterline
          (fictional, for this assignment). Estimates use published per-token
          list prices and the assumptions stated on this page; your actual
          bill depends on negotiated rates, cache hit rates, retries and
          traffic shape. Capability scores are documented judgement, not
          provider claims. Validate any model swap on your own eval set
          before moving production traffic.
        </p>
      </footer>
    </main>
  );
}
