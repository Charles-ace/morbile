import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { primaryButtonClass } from "../ui/PrimaryButton";

export function ClosingCta() {
  return (
    <section
      id="test"
      aria-labelledby="test-title"
      className="relative z-20 mx-auto mb-32 mt-32 w-full max-w-7xl scroll-mt-28 px-6"
    >
      <div className="reveal-up grid items-start gap-16 lg:grid-cols-12">
        <div className="pt-4 lg:col-span-5">
          <h2
            id="test-title"
            className="mb-6 font-manrope text-5xl font-medium leading-[1.1] tracking-tighter text-white md:text-6xl"
          >
            Test a{" "}
            <span className="bg-gradient-to-r from-cyan-300 to-cyan-500 bg-clip-text text-transparent">
              0-gas wallet.
            </span>
          </h2>
          <p className="max-w-md font-sans text-lg leading-relaxed text-zinc-400">
            Generate a throwaway browser wallet with zero tQDAY, seed 0.40 tUSD8, sign one message,
            watch real gas arrive on Aevum, and trigger all four cheat reverts.
          </p>
        </div>

        <div className="lg:col-span-7">
          <div className="edge rounded-[2rem] bg-gradient-to-br from-white/10 to-white/0 p-8 backdrop-blur-lg md:p-12">
            <div className="mb-8 space-y-4">
              <p className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                Under 2 minutes · No MetaMask needed
              </p>
              <h3 className="font-manrope text-2xl font-semibold tracking-tight text-white md:text-3xl">
                Run the full judge flow and E1-E4 revert suite live.
              </h3>
              <div className="grid gap-3 pt-2 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Step 01
                  </p>
                  <p className="mt-1 font-sans text-sm font-medium text-white">
                    Create 0-gas EOA
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Step 02
                  </p>
                  <p className="mt-1 font-sans text-sm font-medium text-white">
                    Seed 0.40 tUSD8
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Step 03
                  </p>
                  <p className="mt-1 font-sans text-sm font-medium text-white">
                    Sign &amp; get 0.02 tQDAY
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-6 border-t border-white/10 pt-8">
              <Link
                href="/app"
                className={primaryButtonClass}
              >
                Open Refuel Console
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
