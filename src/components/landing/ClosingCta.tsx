import Link from "next/link";
import { ArrowRight, Terminal } from "lucide-react";

export function ClosingCta() {
  return (
    <section aria-labelledby="cta-title" className="mx-auto w-full max-w-7xl px-4 pb-24 pt-8 sm:px-6">
      <div className="reveal-up edge edge-bright flex flex-col justify-between gap-8 rounded-3xl bg-zinc-950/90 p-8 sm:p-12 lg:flex-row lg:items-center">
        <div className="max-w-xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Judge Console &amp; Agent Script
          </p>
          <h2
            id="cta-title"
            className="mt-2 font-manrope text-3xl font-semibold tracking-tighter text-white sm:text-4xl"
          >
            Test a 0-gas wallet on Aevum in under 2 minutes.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            Generate a browser wallet, seed 0.40 tUSD8, sign one message, verify 0.02 tQDAY
            delivered on-chain, and trigger all four cheat reverts.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:items-end">
          <Link
            href="/app"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-6 py-3.5 font-manrope text-sm font-semibold text-black transition-colors hover:bg-cyan-300"
          >
            Open Refuel Console
            <ArrowRight className="size-4" />
          </Link>
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-black px-3.5 py-2 font-mono text-[11px] text-zinc-300">
            <Terminal className="size-3.5 text-cyan-400" />
            <span>MORBILE_API_URL=https://morbile.vercel.app node scripts/agent-refuel.mjs</span>
          </div>
        </div>
      </div>
    </section>
  );
}
