import { BeamLink } from "../ui/BeamLink";

export function ClosingCta() {
  return (
    <section aria-labelledby="cta-title" className="relative z-20 mx-auto my-28 w-full max-w-5xl px-4">
      <div className="reveal-up edge edge-bright relative overflow-hidden rounded-[2.5rem] bg-zinc-950/90 px-8 py-16 text-center md:px-16 md:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-56 w-2/3 -translate-x-1/2 rounded-full bg-cyan-500/15 blur-3xl"
        />
        <p className="mb-4 font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
          Judge Path · No Wallet Required
        </p>
        <h2
          id="cta-title"
          className="mx-auto mb-6 max-w-3xl font-manrope text-4xl font-medium tracking-tighter text-white md:text-6xl"
        >
          Refuel a zero-gas wallet in under 2 minutes.
        </h2>
        <p className="mx-auto mb-10 max-w-xl text-base leading-relaxed text-zinc-400">
          Generate a throwaway browser wallet, seed it with 0.50 tUSD8, sign once, watch real tQDAY
          arrive on Aevum, and test all four cheat reverts.
        </p>
        <div className="flex justify-center">
          <BeamLink href="/app">Open Refuel Console</BeamLink>
        </div>
      </div>
    </section>
  );
}
