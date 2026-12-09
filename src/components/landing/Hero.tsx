"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, ExternalLink, Fuel, ShieldCheck } from "lucide-react";
import { ROUTER_ADDRESS, addressUrl, txUrl } from "@/lib/chain";

const FIRST_PROOF_TX = "0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717";

interface StatusSnippet {
  solverTusd8: string;
  solverTqday: string;
  seedingPaused: boolean;
}

export function Hero() {
  const [status, setStatus] = useState<StatusSnippet | null>(null);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setStatus(d);
      })
      .catch(() => {});
  }, []);

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden border-b border-white/10 pb-20 pt-14 sm:pt-20 lg:pb-28 lg:pt-24"
    >
      {/* Atmospheric Cyan Backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 left-1/2 h-[480px] w-[960px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.28),rgba(14,116,144,0.14)_48%,transparent_76%)] blur-2xl" />
      </div>

      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
        {/* Left: Editorial Copy & Actions */}
        <div className="lg:col-span-7">
          <div className="enter mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3.5 py-1.5">
            <span className="size-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
            <span className="font-mono text-[11px] font-medium tracking-wide text-cyan-200">
              Aevum Testnet · Chain 44005 · Verified Router
            </span>
          </div>

          <h1
            id="hero-title"
            aria-label="Refuel 0-gas wallets with proof."
            className="enter font-manrope text-4xl font-semibold leading-[1.1] tracking-tighter text-white [animation-delay:80ms] sm:text-6xl lg:text-7xl"
          >
            Refuel <span className="text-cyan-400">0-gas</span> wallets with proof.
          </h1>

          <p className="enter mt-6 max-w-2xl font-sans text-base leading-relaxed text-zinc-400 [animation-delay:140ms] sm:text-xl">
            Hold tUSD8 on an ordinary EOA with zero tQDAY? Sign one off-chain EIP-3009 authorization
            committing to your minimum payout. Any solver submits it to RefuelRouter and delivers
            native gas in one atomic transaction.
          </p>

          <div className="enter mt-8 flex flex-wrap items-center gap-4 [animation-delay:200ms]">
            <Link
              href="/app"
              className="inline-flex items-center gap-2.5 rounded-xl bg-cyan-400 px-6 py-3.5 font-manrope text-sm font-semibold text-black transition-colors hover:bg-cyan-300"
            >
              Launch 2-Minute Demo
              <ArrowRight className="size-4" />
            </Link>
            <a
              href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-zinc-950/80 px-5 py-3.5 font-mono text-xs text-zinc-200 transition-colors hover:border-cyan-400/50 hover:text-white"
            >
              Inspect RefuelRouter
              <ExternalLink className="size-3.5 text-cyan-300" />
            </a>
          </div>

          {/* Measured Telemetry Row */}
          <dl className="enter mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-8 [animation-delay:260ms]">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                Fixed Quote
              </dt>
              <dd className="tabular-mono mt-1 font-mono text-sm font-semibold text-white sm:text-base">
                0.40 : 0.02
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                Transfers Funded
              </dt>
              <dd className="tabular-mono mt-1 font-mono text-sm font-semibold text-cyan-300 sm:text-base">
                ~441 txs
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                Admin Control
              </dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-emerald-400 sm:text-base">
                0 keys
              </dd>
            </div>
          </dl>
        </div>

        {/* Right: Atomic Settlement Blueprint Card */}
        <div className="enter lg:col-span-5 [animation-delay:180ms]">
          <div className="edge edge-bright rounded-3xl bg-zinc-950/90 p-6 shadow-2xl backdrop-blur-xl sm:p-7">
            <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-lg border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                  <Fuel className="size-4" />
                </div>
                <div>
                  <p className="font-manrope text-sm font-semibold text-white">
                    Atomic Refuel Anatomy
                  </p>
                  <p className="font-mono text-[11px] text-zinc-500">1 tx · 0 custody</p>
                </div>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-300">
                REAL
              </span>
            </div>

            <ol className="space-y-3 font-mono text-xs">
              <li className="rounded-2xl border border-white/10 bg-black/70 p-3.5">
                <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                  01 · Signer EOA (0 tQDAY)
                </span>
                <p className="mt-1 text-zinc-200">
                  Signs EIP-3009 ReceiveWithAuthorization(0.40 tUSD8)
                </p>
              </li>
              <li className="rounded-2xl border border-cyan-500/25 bg-cyan-950/20 p-3.5">
                <span className="text-[10px] uppercase tracking-wider text-cyan-400">
                  02 · Nonce Commitment
                </span>
                <p className="mt-1 break-all text-cyan-100">
                  keccak256(44005, router, user, 0.40, 0.02, salt)
                </p>
              </li>
              <li className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 p-3.5">
                <span className="flex items-center justify-between text-[10px] uppercase tracking-wider text-emerald-400">
                  <span>03 · Atomic Settlement</span>
                  <ShieldCheck className="size-3.5" />
                </span>
                <p className="mt-1 text-emerald-100">
                  +0.02 tQDAY to EOA · +0.40 tUSD8 to solver
                </p>
              </li>
            </ol>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 font-mono text-[11px]">
              <span className="text-zinc-400">
                Float:{" "}
                <strong className="text-white">
                  {status ? `${status.solverTusd8} tUSD8` : "Loading..."}
                </strong>
              </span>
              <a
                href={txUrl(FIRST_PROOF_TX)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200"
              >
                <CheckCircle2 className="size-3.5 text-emerald-400" />
                First Proof {FIRST_PROOF_TX.slice(0, 8)}...
                <ExternalLink className="size-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
