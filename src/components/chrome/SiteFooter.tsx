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
    <footer className="relative z-20 w-full border-t border-white/10 bg-zinc-950/60 pb-10 pt-20 backdrop-blur-sm">
      <div className="mx-auto w-full max-w-7xl px-6">
        <div className="mb-16 grid gap-12 lg:grid-cols-12">
          <div className="flex flex-col lg:col-span-5">
            <div className="mb-4 flex items-center gap-3">
              <MorbileLogo className="size-10" />
              <p className="font-manrope text-5xl font-medium tracking-tighter text-white">
                Morbile<span className="text-cyan-400">.</span>
              </p>
            </div>
            <p className="max-w-sm font-sans text-sm leading-relaxed text-zinc-400">
              Permissionless gasless tUSD8 to tQDAY refueling for ordinary EOAs and AI agent wallets on Aevum Testnet (Chain 44005).
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <h3 className="mb-4 font-mono text-xs font-semibold uppercase tracking-widest text-zinc-500">
                Product
              </h3>
              <ul className="space-y-3 text-sm text-zinc-400">
                <li>
                  <Link href="/#how-it-works" className="transition-colors hover:text-white">
                    How it works
                  </Link>
                </li>
                <li>
                  <Link href="/#checks" className="transition-colors hover:text-white">
                    Enforcement checks
                  </Link>
                </li>
                <li>
                  <Link href="/app" className="transition-colors hover:text-white">
                    Refuel app
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="mb-4 font-mono text-xs font-semibold uppercase tracking-widest text-zinc-500">
                On-Chain
              </h3>
              <ul className="space-y-3 text-sm text-zinc-400">
                <li>
                  <a
                    href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    RefuelRouter (Verified)
                  </a>
                </li>
                <li>
                  <a
                    href={addressUrl(TUSD8_ADDRESS)}
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-white"
                  >
                    tUSD8 Token
                  </a>
                </li>
                <li>
                  <Link href="/#proof" className="transition-colors hover:text-white">
                    First Proof ledger
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="mb-4 font-mono text-xs font-semibold uppercase tracking-widest text-zinc-500">
                Limits
              </h3>
              <ul className="space-y-3 text-sm text-zinc-400">
                <li>Testnet only (44005)</li>
                <li>Fixed quote: 0.40 : 0.02</li>
                <li>Max input: 1.00 tUSD8</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p className="tabular-mono">
            Aevum Testnet · Chain ID 44005 · Router {ROUTER_ADDRESS}
          </p>
          <button
            type="button"
            onClick={backToTop}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-zinc-300 transition-colors hover:border-cyan-400/40 hover:text-white"
          >
            Back to top
            <ArrowUp className="size-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
