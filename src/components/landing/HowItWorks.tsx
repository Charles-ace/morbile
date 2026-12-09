"use client";

import { useEffect, useState } from "react";
import { Activity, Coins, Layers, LoaderCircle, Lock, Network, Server, ShieldCheck, Wallet } from "lucide-react";

type HealthState =
  | { state: "checking" }
  | { state: "up"; ms: number }
  | { state: "down" };

function LatencyBars({ ms }: { readonly ms: number }) {
  const lit = ms < 350 ? 3 : ms < 900 ? 2 : 1;
  return (
    <span aria-hidden="true" className="flex gap-0.5">
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className={`h-3 w-1 rounded-full ${bar < lit ? "bg-emerald-500" : "bg-emerald-500/20"}`}
        />
      ))}
    </span>
  );
}

export function HowItWorks() {
  const [health, setHealth] = useState<HealthState>({ state: "checking" });

  useEffect(() => {
    const start = performance.now();
    fetch("/api/quote")
      .then((res) => {
        if (!res.ok) throw new Error("down");
        setHealth({ state: "up", ms: Math.max(1, Math.round(performance.now() - start)) });
      })
      .catch(() => setHealth({ state: "down" }));
  }, []);

  const statusText =
    health.state === "up"
      ? "Operational"
      : health.state === "down"
        ? "Unreachable"
        : "Checking...";
  const statusTone =
    health.state === "up"
      ? "text-emerald-500"
      : health.state === "down"
        ? "text-red-400"
        : "text-zinc-400";

  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="relative z-20 mx-auto my-24 w-full max-w-7xl scroll-mt-28 px-2 pb-32 pt-10"
    >
      {/* Main Split Showcase Card (exact Selo layout: prose left, CodePanel + floating HealthCard right) */}
      <div className="reveal-up edge group relative z-10 mb-6 overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-white/10 to-white/0 backdrop-blur-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 h-1/2 w-full bg-gradient-to-tr from-cyan-500/10 via-transparent to-transparent opacity-40"
        />
        <div className="grid lg:grid-cols-2">
          <div className="relative z-10 flex flex-col justify-center p-8 md:p-16">
            <div className="mb-2 flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-white/5">
              <Layers className="size-6 text-white" />
            </div>
            <h2
              id="how-title"
              className="mb-6 mt-6 font-manrope text-3xl font-semibold leading-[1.1] tracking-tight text-white md:text-4xl"
            >
              One signed authorization. Atomic native delivery.
            </h2>
            <div className="space-y-6 font-sans text-lg leading-relaxed text-gray-400">
              <p>
                Request a fixed quote from the solver, then sign one EIP-3009
                ReceiveWithAuthorization message off-chain. No native tQDAY is needed to sign.
              </p>
              <p>
                RefuelRouter recomputes the nonce from chainId, router address, user, tusd8In,
                minTqdayOut, and salt. Because minTqdayOut is baked into what you signed, a solver
                cannot shave your payout.
              </p>
              <p>
                In one transaction the router pulls your signed tUSD8, forwards it to msg.sender,
                and sends msg.value tQDAY to your wallet, leaving zero balance in the contract.
              </p>
            </div>
          </div>

          <div className="relative min-h-[500px] overflow-hidden border-l border-white/5 bg-zinc-950/30 font-mono">
            {/* CodePanel background */}
            <div className="absolute inset-0 p-8 text-xs leading-relaxed text-gray-500 opacity-40 md:text-sm">
              <div aria-hidden="true" className="mb-6 flex gap-1.5 opacity-50">
                <span className="size-3 rounded-full bg-zinc-700" />
                <span className="size-3 rounded-full bg-zinc-700" />
                <span className="size-3 rounded-full bg-zinc-700" />
              </div>
              <div className="space-y-1 overflow-hidden whitespace-pre font-mono">
                <p className="text-gray-500"># 1. fetch fixed quote (no gas)</p>
                <p>
                  <span className="text-blue-400">const</span> quote ={" "}
                  <span className="text-purple-400">await</span>{" "}
                  <span className="text-blue-400">fetch</span>(
                  <span className="text-emerald-400">&quot;/api/quote&quot;</span>);
                </p>
                <p className="h-4" />
                <p className="text-gray-500"># 2. bind minTqdayOut into EIP-3009 nonce</p>
                <p>
                  <span className="text-purple-400">const</span> nonce ={" "}
                  <span className="text-blue-400">keccak256</span>(
                  <span className="text-blue-400">encodeAbiParameters</span>([
                </p>
                <p className="pl-4">chainId, router, user, tusd8In, minTqdayOut, salt</p>
                <p>]));</p>
                <p className="h-4" />
                <p>
                  <span className="text-purple-400">const</span> sig ={" "}
                  <span className="text-purple-400">await</span> account.
                  <span className="text-blue-400">signTypedData</span>({"{"}
                </p>
                <p className="pl-4">
                  domain: {"{"} name: <span className="text-emerald-400">&quot;tUSD8&quot;</span>,
                  version: <span className="text-emerald-400">&quot;2&quot;</span> {"}"},
                </p>
                <p className="pl-4">
                  primaryType:{" "}
                  <span className="text-emerald-400">&quot;ReceiveWithAuthorization&quot;</span>,
                </p>
                <p className="pl-4">
                  message: {"{"} from: user, to: router, value: tusd8In, nonce {"}"}
                </p>
                <p>{"}"});</p>
                <p className="h-4" />
                <p>
                  <span className="text-purple-400">await</span>{" "}
                  <span className="text-blue-400">fetch</span>(
                  <span className="text-emerald-400">&quot;/api/refuel&quot;</span>, {"{"} method:{" "}
                  <span className="text-emerald-400">&quot;POST&quot;</span>, body: sig {"}"});
                </p>
              </div>
            </div>

            {/* Floating HealthCard */}
            <div className="in-view-gate absolute left-1/2 top-1/2 z-10 w-[90%] max-w-md -translate-x-1/2 -translate-y-1/2 p-6">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-900/90 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl transition-all duration-700 ease-out group-hover:scale-[1.02]">
                <div className="flex items-center justify-between border-b border-white/5 bg-white/[0.02] p-5">
                  <div>
                    <h3 className="font-sans text-sm font-normal tracking-wide text-white">
                      Morbile Solver status
                    </h3>
                    <div className="mt-1 flex items-center gap-2" aria-live="polite">
                      <span className="relative flex size-2 shrink-0">
                        {health.state === "up" ? (
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                        ) : null}
                        <span
                          className={`relative inline-flex size-2 rounded-full ${
                            health.state === "up"
                              ? "bg-emerald-500"
                              : health.state === "down"
                                ? "bg-red-500"
                                : "bg-zinc-500"
                          }`}
                        />
                      </span>
                      <p key={statusText} className={`type-writer text-xs font-normal tracking-wide ${statusTone}`}>
                        {statusText}
                      </p>
                    </div>
                  </div>
                  <div className="flex size-8 items-center justify-center rounded-full bg-white/5 text-white/20">
                    <Activity aria-hidden="true" className="size-4" />
                  </div>
                </div>
                <ul className="divide-y divide-white/5 font-sans text-sm">
                  <li className="enter-row flex items-center justify-between gap-3 p-3.5 [animation-delay:0.2s] hover:bg-white/5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400">
                        <Server aria-hidden="true" className="size-3.5" />
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="font-normal text-gray-200">GET /api/quote</span>
                        <span className="mt-0.5 truncate text-xs text-gray-400">
                          Measured from your browser
                        </span>
                      </div>
                    </div>
                    {health.state === "up" ? (
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-xs text-gray-400">{health.ms}ms</span>
                        <LatencyBars ms={health.ms} />
                      </span>
                    ) : health.state === "checking" ? (
                      <LoaderCircle className="size-3.5 animate-spin text-zinc-400" />
                    ) : (
                      <span className="text-xs text-red-400">No answer</span>
                    )}
                  </li>

                  <li className="enter-row flex items-center justify-between gap-3 p-3.5 [animation-delay:0.5s] hover:bg-white/5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400">
                        <Network aria-hidden="true" className="size-3.5" />
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="font-normal text-gray-200">Aevum Testnet</span>
                        <span className="mt-0.5 truncate text-xs text-gray-400">
                          tUSD8 · EIP-3009 (0x1901)
                        </span>
                      </div>
                    </div>
                    <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-zinc-300">
                      Chain 44005
                    </span>
                  </li>

                  <li className="enter-row flex items-center justify-between gap-3 p-3.5 [animation-delay:0.8s] hover:bg-white/5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400">
                        <Coins aria-hidden="true" className="size-3.5" />
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <span className="font-normal text-gray-200">POST /api/refuel</span>
                        <span className="mt-0.5 truncate text-xs text-gray-400">
                          0.40 tUSD8 for 0.02 tQDAY
                        </span>
                      </div>
                    </div>
                    <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-normal text-emerald-400">
                      Fixed Quote
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Two Bento Cards Below (PermissionCard + SpendCard ported verbatim from Selo) */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Left: Nonce-Bound Minimum (PermissionCard layout) */}
        <article className="reveal-up edge group flex flex-col overflow-hidden rounded-[2rem] bg-gradient-to-br from-white/5 to-white/0 backdrop-blur-lg transition-colors duration-500">
          <div
            aria-hidden="true"
            className="fade-bottom-90 relative flex h-64 items-center justify-center overflow-hidden bg-gradient-to-b from-white/[0.03] to-transparent"
          >
            <div className="absolute inset-0 overflow-hidden bg-radial from-white/[0.07] via-transparent to-transparent opacity-50">
              <div className="dot-grid absolute inset-0 opacity-30 [mask-image:radial-gradient(circle_at_center,black_40%,transparent_100%)]" />
              <div className="absolute left-10 top-10 w-32 -rotate-6 rounded-xl border border-white/10 bg-zinc-900/60 p-3 shadow-xl backdrop-blur-xs transition-transform duration-500 hover:scale-105">
                <div className="mb-3 flex items-center gap-2">
                  <span className="size-2 rounded-full bg-white/20" />
                  <span className="h-1 w-12 rounded-full bg-white/20" />
                </div>
                <div className="space-y-2">
                  {["w-16", "w-10", "w-14"].map((width) => (
                    <div key={width} className="flex items-center gap-2">
                      <span className="size-2.5 rounded-[3px] border border-white/20" />
                      <span className={`h-1 ${width} rounded-full bg-white/10`} />
                    </div>
                  ))}
                </div>
              </div>
              <div className="absolute right-12 top-8 flex h-10 w-24 rotate-12 items-center justify-center rounded-lg border border-cyan-500/20 bg-cyan-500/10 shadow-lg backdrop-blur-xs transition-transform duration-500 hover:scale-105">
                <span className="font-mono text-[10px] font-medium tracking-wider text-cyan-200/80">
                  900s TTL
                </span>
              </div>
              <div className="absolute bottom-8 right-10 w-24 rotate-3 rounded-xl border border-white/10 bg-zinc-900/60 p-2.5 shadow-xl backdrop-blur-xs transition-transform duration-500 hover:scale-105">
                <div className="mb-2 flex justify-between">
                  <span className="h-1 w-8 rounded-full bg-white/20" />
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <span className="aspect-square rounded-[4px] border border-white/5 bg-white/10" />
                  <span className="aspect-square rounded-[4px] border border-white/5 bg-white/5" />
                  <span className="aspect-square rounded-[4px] border border-white/5 bg-white/10" />
                </div>
              </div>
              <div className="absolute bottom-6 left-12 size-14 -rotate-3 rounded-lg border border-dashed border-white/10 opacity-30" />
            </div>

            <div className="relative z-10 transition-transform duration-500 ease-out group-hover:scale-105">
              <div className="relative h-24 w-28">
                <div className="absolute bottom-0 h-20 w-full rounded-xl border border-white/10 bg-zinc-800 shadow-2xl" />
                <div className="absolute bottom-4 left-3 right-3 h-20 origin-bottom-left -rotate-3 rounded-lg border border-white/5 bg-zinc-700 shadow-md">
                  <span className="absolute left-3 top-3 h-1.5 w-1/2 rounded-full bg-zinc-600" />
                  <span className="absolute left-3 top-6 h-1.5 w-3/4 rounded-full bg-zinc-600" />
                </div>
                <div className="absolute bottom-0 h-14 w-full overflow-hidden rounded-b-xl border-x border-b border-white/10 bg-gradient-to-b from-zinc-800/50 to-zinc-800 backdrop-blur-[2px]">
                  <span className="absolute -top-8 left-1/2 size-6 -translate-x-1/2 rotate-45 border-b border-r border-white/10 bg-zinc-800" />
                </div>
                <div className="absolute -bottom-3 -right-3 flex size-10 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 shadow-lg shadow-black/50">
                  <span className="font-manrope text-base font-bold tracking-tighter text-cyan-400">
                    M
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-auto px-10 pb-10 pt-8">
            <div className="mb-5 flex items-center gap-3">
              <ShieldCheck className="size-6 text-white" />
              <h3 className="font-manrope text-xl font-semibold tracking-tight text-white">
                Nonce-bound payout
              </h3>
            </div>
            <p className="mb-8 font-sans text-base leading-relaxed text-gray-400">
              Every EIP-3009 authorization uses a deterministic nonce hashing chainId, router,
              user, tusd8In, minTqdayOut, and salt. Any parameter tampering invalidates the signature
              on-chain.
            </p>
            <a
              href="#checks"
              className="inline-flex items-center gap-2 border-b border-transparent pb-1 font-mono text-sm font-medium text-cyan-400 transition-colors hover:border-cyan-400/50 hover:text-white"
            >
              keccak256(abi.encode(...minTqdayOut, salt))
            </a>
          </div>
        </article>

        {/* Right: Bounded MAX_IN & Zero Balance (SpendCard layout) */}
        <article
          className="reveal-up edge group flex flex-col overflow-hidden rounded-[2rem] bg-gradient-to-br from-white/5 to-white/0 backdrop-blur-lg transition-colors duration-500"
          style={{ ["--reveal-delay" as string]: "120ms" }}
        >
          <div
            aria-hidden="true"
            className="fade-bottom-85 relative flex h-64 items-center justify-center overflow-hidden bg-gradient-to-b from-white/[0.03] to-transparent"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.03),transparent_70%)]" />
            <div className="relative flex h-full w-full items-center justify-center">
              <div className="absolute flex size-[260px] items-center justify-center rounded-full border border-dashed border-white/5 opacity-60">
                <div className="absolute -top-3 z-10 flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-900 px-2.5 py-0.5 shadow-lg">
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                  </span>
                  <span className="font-mono text-[9px] tracking-tight text-zinc-400">
                    MAX_IN 1.00 tUSD8
                  </span>
                </div>
              </div>
              <div className="absolute size-40 rounded-full border border-dashed border-white/10" />
              <div className="relative z-20 flex size-16 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-zinc-800 to-zinc-900 shadow-[0_0_40px_-10px_rgba(0,0,0,0.5)] transition-all duration-500 hover:scale-105">
                <Wallet className="size-8 text-white/90" strokeWidth={1.5} />
              </div>
              <div className="absolute right-[28%] top-[25%] z-10 transition-all duration-300 hover:scale-110">
                <div className="flex size-10 items-center justify-center rounded-full border border-white/10 bg-zinc-900/90 shadow-lg shadow-purple-500/10 ring-1 ring-white/5 backdrop-blur-sm">
                  <Coins className="size-4 text-purple-400" strokeWidth={1.5} />
                </div>
              </div>
              <div className="absolute bottom-[28%] left-[30%] z-10 transition-all duration-300 hover:scale-110">
                <div className="flex size-9 items-center justify-center rounded-full border border-white/10 bg-zinc-900/90 shadow-lg shadow-emerald-500/10 ring-1 ring-white/5 backdrop-blur-sm">
                  <Lock className="size-3.5 text-emerald-400" strokeWidth={1.5} />
                </div>
              </div>
              <span className="absolute left-[45%] top-[20%] size-2 rounded-full border border-white/10 bg-zinc-700" />
              <span className="absolute bottom-[20%] right-[42%] size-1.5 rounded-full border border-white/10 bg-zinc-700" />
            </div>
          </div>

          <div className="mt-auto px-10 pb-10 pt-8">
            <div className="mb-5 flex items-center gap-3">
              <Coins className="size-6 text-white" />
              <h3 className="font-manrope text-xl font-semibold tracking-tight text-white">
                Bounded &amp; non-custodial
              </h3>
            </div>
            <p className="mb-8 font-sans text-base leading-relaxed text-gray-400">
              Every refuel is capped at{" "}
              <span className="font-medium text-white">1.000000 tUSD8</span> (6 decimals) and leaves{" "}
              <span className="font-medium text-white">0 tUSD8 and 0 tQDAY</span> in RefuelRouter.
            </p>
            <p className="font-sans text-sm leading-relaxed text-gray-400">
              No owner, no admin, no pause switch, and no upgrade proxy exist in the contract ABI.{" "}
              <a
                href="#proof"
                className="text-emerald-400/80 underline decoration-emerald-500/30 underline-offset-2 transition-colors hover:text-emerald-300"
              >
                Inspect verified ABI
              </a>
              .
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
