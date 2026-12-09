"use client";

import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { MorbileLogo } from "./MorbileLogo";
import { ROUTER_ADDRESS, TUSD8_ADDRESS, addressUrl } from "@/lib/chain";

function backToTop(): void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
}

export function SiteFooter() {
  return (
    <footer className="relative z-20 w-full border-t border-white/10 bg-zinc-950/80 py-14 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-sm">
          <div className="mb-3 flex items-center gap-2.5">
            <MorbileLogo className="size-7" />
            <span className="font-manrope text-2xl font-semibold tracking-tight text-white">
              Morbile<span className="text-cyan-400">.</span>
            </span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-400">
            Immutable, non-custodial tUSD8 to native tQDAY gas refueling for ordinary EOAs and
            agent keys on Aevum Testnet (Chain ID 44005).
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 text-xs sm:grid-cols-3">
          <div className="space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Navigate</p>
            <div className="flex flex-col gap-2 text-zinc-400">
              <Link href="/#neighbours" className="hover:text-white">Neighbours</Link>
              <Link href="/#mechanism" className="hover:text-white">Mechanism</Link>
              <Link href="/#invariants" className="hover:text-white">Invariants</Link>
              <Link href="/app" className="text-cyan-300 hover:text-cyan-200">Judge Console</Link>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Contracts</p>
            <div className="flex flex-col gap-2 text-zinc-400">
              <a
                href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white"
              >
                RefuelRouter (Verified)
              </a>
              <a
                href={addressUrl(TUSD8_ADDRESS)}
                target="_blank"
                rel="noreferrer"
                className="hover:text-white"
              >
                tUSD8 (6 decimals)
              </a>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">Specs</p>
            <div className="flex flex-col gap-2 text-zinc-400">
              <span>Testnet only (44005)</span>
              <span>Fixed quote: 0.40 : 0.02</span>
              <span>MAX_IN: 1.00 tUSD8</span>
              <button
                type="button"
                onClick={backToTop}
                className="mt-1 inline-flex w-fit items-center gap-1.5 text-zinc-300 hover:text-white"
              >
                Top <ArrowUp className="size-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
