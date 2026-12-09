import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, BatteryFull, Box, ChevronRight, Ellipsis } from "lucide-react";
import { ROUTER_ADDRESS, addressUrl } from "@/lib/chain";
import { StatusChip, type CheckStatus } from "../ui/StatusChip";

const phoneChecks: readonly { readonly name: string; readonly note: string; readonly status: CheckStatus }[] = [
  { name: "E1 · Underpayment", note: "0.01 < 0.02 reverts UnderDelivered", status: "REVERT" },
  { name: "E2 · Replay nonce", note: "Used EIP-3009 nonce rejected", status: "REVERT" },
  { name: "E3 · Expired TTL", note: "validBefore < block.timestamp", status: "REVERT" },
  { name: "E4 · Tampered min", note: "Recomputed nonce breaks sig", status: "REVERT" },
  { name: "E6 · Zero custody", note: "Router holds 0 tUSD8 / 0 tQDAY", status: "PASS" },
];

const provesItems = [
  { code: "E1", name: "Floor enforced", proves: "msg.value < minTqdayOut reverts UnderDelivered()" },
  { code: "E2", name: "No replay", proves: "tUSD8 tracks authorizationState[from][nonce]" },
  { code: "E3", name: "Time bounded", proves: "validAfter / validBefore checked on-chain" },
  { code: "E4", name: "Tamper proof", proves: "minTqdayOut & user hashed into signed nonce" },
  { code: "E5", name: "Cap enforced", proves: "tusd8In > 1.000000 tUSD8 reverts ExceedsMaxIn()" },
] as const;

const flowNodes = [
  { x: 24, y: 52, label: "user" },
  { x: 140, y: 40, label: "router" },
  { x: 256, y: 28, label: "solver" },
] as const;

export function Checks() {
  return (
    <section
      id="checks"
      aria-labelledby="checks-title"
      className="relative z-20 mx-auto mb-32 mt-0 w-full max-w-7xl scroll-mt-28 overflow-hidden py-20"
    >
      {/* Background Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 z-0 w-full -translate-x-1/2 -translate-y-1/2 select-none"
      >
        <p className="whitespace-nowrap text-center font-manrope text-[12vw] font-bold leading-none tracking-tighter text-white/[0.03]">
          ATOMIC REFUEL
        </p>
      </div>

      <div className="relative z-10 grid items-center gap-8 px-6 lg:grid-cols-12">
        {/* Left Column: 02/04 + Display Heading */}
        <div className="reveal-up order-2 flex flex-col justify-center lg:order-1 lg:col-span-4">
          <div className="mb-6 flex items-center gap-2 opacity-60">
            <span className="size-2 rounded-full bg-cyan-400" />
            <span className="font-mono text-xs tracking-widest text-gray-300">02/04</span>
          </div>
          <h2
            id="checks-title"
            className="mb-8 font-manrope text-4xl font-normal uppercase leading-[1.1] tracking-tight text-white md:text-7xl"
          >
            Seven checks. <span className="text-gray-500">One atomic</span>{" "}
            <span className="bg-gradient-to-r from-cyan-400 to-cyan-200 bg-clip-text text-transparent">
              router.
            </span>
          </h2>
          <div aria-hidden="true" className="mt-4 hidden h-px w-24 bg-white/10 lg:block" />
        </div>

        {/* Center Column: iPhone Frame + ReportPhone + PaymentFlow */}
        <div className="reveal-up relative order-1 flex justify-center py-12 lg:order-2 lg:col-span-4 lg:py-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-96 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/20 blur-[100px]"
          />
          <figure aria-label="Example refuel verification report">
            <div className="phone-shadow relative z-10 h-[660px] w-[330px] overflow-hidden rounded-[3.5rem] border border-zinc-800 bg-zinc-950 ring-1 ring-white/10">
              {/* Dynamic Island */}
              <div
                aria-hidden="true"
                className="group/island absolute left-1/2 top-3 z-50 flex h-[32px] w-[110px] -translate-x-1/2 items-center justify-between rounded-full bg-black px-3 transition-all duration-500 hover:w-[140px]"
              >
                <span className="flex h-full items-center gap-2 opacity-0 transition-opacity delay-100 duration-300 group-hover/island:opacity-100">
                  <span className="size-1 animate-pulse rounded-full bg-red-500/80" />
                </span>
                <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 gap-1.5">
                  <span className="size-4 rounded-full border border-white/5 bg-zinc-900/80 backdrop-blur-md" />
                </span>
                <span className="ml-auto flex h-full items-center gap-2 opacity-0 transition-opacity delay-100 duration-300 group-hover/island:opacity-100">
                  <span className="size-1 rounded-full bg-green-500/80" />
                </span>
              </div>

              {/* Status Bar */}
              <div
                aria-hidden="true"
                className="absolute left-0 top-4 z-40 flex w-full items-center justify-between px-8 text-[10px] font-semibold tracking-wide text-white/90"
              >
                <span>9:41</span>
                <BatteryFull className="size-4" />
              </div>

              {/* Screen Body */}
              <div className="relative z-10 flex h-full w-full flex-col bg-gradient-to-b from-zinc-900 to-black px-6 pt-16">
                <div className="relative z-10 mb-6 flex items-center justify-between">
                  <span className="edge edge-dim flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-white/10 to-white/0 text-white/70">
                    <ArrowLeft className="size-4" />
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="size-2 animate-pulse rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.6)]" />
                    <span className="text-sm font-semibold tracking-wide text-white">
                      Atomic refuel
                    </span>
                  </div>
                  <span className="edge edge-dim flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-white/10 to-white/0 text-white/70">
                    <Ellipsis className="size-4" />
                  </span>
                </div>

                <div className="mb-4 text-center">
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                    Gas delivered
                  </p>
                  <p className="font-mono text-4xl font-medium tracking-tighter text-white">
                    0.02 tQDAY
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-1.5">
                    <span className="rounded-sm border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                      0.40 tUSD8
                    </span>
                    <span className="text-xs font-medium text-zinc-400">settled in 1 tx</span>
                  </div>
                </div>

                {/* PaymentFlow SVG Curve */}
                <div className="relative mb-4 w-full">
                  <svg viewBox="0 0 280 84" className="h-[84px] w-full overflow-visible" aria-hidden="true">
                    <defs>
                      <pattern id="morbile-flow-grid" width="40" height="84" patternUnits="userSpaceOnUse">
                        <line
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="84"
                          stroke="#3f3f46"
                          strokeWidth="1"
                          strokeDasharray="2 2"
                          opacity="0.3"
                        />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#morbile-flow-grid)" />
                    <line x1="0" y1="84" x2="280" y2="84" stroke="#3f3f46" strokeWidth="1" opacity="0.5" />
                    <path
                      d="M24,52 C60,10 104,10 140,40"
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M140,40 C176,70 220,70 256,28"
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeDasharray="4 4"
                      opacity="0.7"
                    />
                    {flowNodes.map((node, index) => (
                      <circle
                        key={node.label}
                        cx={node.x}
                        cy={node.y}
                        r="4"
                        fill="#18181b"
                        stroke="#22d3ee"
                        strokeWidth="2"
                        className={index === 1 ? "animate-pulse" : undefined}
                      />
                    ))}
                  </svg>
                  <div className="flex justify-between px-1 pt-2">
                    <span className="rounded-sm px-2 py-0.5 text-[9px] font-semibold text-zinc-400">
                      1 · signs tUSD8
                    </span>
                    <span className="rounded-sm border border-cyan-500/20 bg-cyan-500/10 px-2 py-0.5 text-[9px] font-semibold text-cyan-400">
                      atomic check
                    </span>
                    <span className="rounded-sm px-2 py-0.5 text-[9px] font-semibold text-zinc-400">
                      2 · receives tQDAY
                    </span>
                  </div>
                </div>

                {/* Checks Sheet inside Phone */}
                <div className="-mx-6 flex-1 rounded-t-[2rem] border-t border-white/5 bg-zinc-900/60 px-6 pb-4 pt-5 backdrop-blur-md">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                      Invariants
                    </p>
                    <span aria-hidden="true" className="flex gap-1">
                      <span className="size-1 rounded-full bg-zinc-600" />
                      <span className="size-1 rounded-full bg-zinc-700" />
                    </span>
                  </div>
                  <ul className="space-y-1.5">
                    {phoneChecks.map((check) => (
                      <li
                        key={check.name}
                        className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2 transition-colors hover:bg-white/[0.04] ${
                          check.status === "PASS"
                            ? "edge edge-dim bg-gradient-to-br from-white/10 to-white/0"
                            : "border border-white/5 bg-white/[0.02]"
                        }`}
                      >
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate text-xs font-semibold text-white">
                            {check.name}
                          </span>
                          <span className="truncate text-[10px] font-medium text-zinc-400">
                            {check.note}
                          </span>
                        </div>
                        <span className="flex items-center gap-1">
                          <StatusChip status={check.status} />
                          <ChevronRight className="size-3.5 text-zinc-600 transition-colors group-hover:text-white" />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </figure>
        </div>

        {/* Right Column: ChecksPanel (GateCard + VerdictCard + ProvesCard) */}
        <div className="reveal-up relative z-10 order-3 flex flex-col justify-center gap-5 lg:col-span-4 lg:items-end">
          {/* GateCard */}
          <div className="edge edge-faint w-full max-w-sm rounded-3xl bg-gradient-to-br from-white/10 to-white/0 p-5 text-left shadow-2xl backdrop-blur-xl transition-transform duration-500 hover:scale-[1.01]">
            <div className="mb-6 flex items-center gap-4">
              <div className="size-12 rounded-full bg-gradient-to-br from-cyan-400 to-cyan-600 p-0.5 shadow-lg shadow-cyan-500/20">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-black">
                  <Box className="size-5 text-cyan-400" />
                </div>
              </div>
              <div>
                <h3 className="font-manrope text-lg font-semibold tracking-tight text-white">
                  RefuelRouter
                </h3>
                <p className="font-sans text-xs font-medium text-zinc-400">
                  Shanghai EVM · 1,250 bytes
                </p>
              </div>
              <span className="ml-auto size-2 animate-pulse rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]" />
            </div>
            <dl className="mb-5 flex justify-between gap-2">
              {[
                { label: "Checks", value: "7 (E1-E7)" },
                { label: "Quote", value: "0.40 tUSD8" },
                { label: "Cap", value: "1.00 tUSD8" },
              ].map((item) => (
                <div
                  key={item.label}
                  className="edge edge-dim flex flex-1 flex-col rounded-2xl bg-gradient-to-br from-white/10 to-white/0 p-3 transition-colors hover:bg-white/10"
                >
                  <dt className="mb-1 font-sans text-[10px] uppercase tracking-wider text-zinc-400">
                    {item.label}
                  </dt>
                  <dd className="font-mono text-xs font-semibold text-white">{item.value}</dd>
                </div>
              ))}
            </dl>
            <Link
              href="/app"
              className="edge edge-dim group flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-br from-white/10 to-white/0 py-2.5 text-xs font-medium text-white transition-colors duration-300 hover:bg-white/10"
            >
              Run in judge console
              <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* VerdictCard */}
          <div className="edge edge-faint w-full max-w-sm rounded-3xl bg-gradient-to-br from-white/10 to-white/0 p-5 text-left shadow-xl backdrop-blur-xl">
            <p className="mb-4 font-sans text-sm leading-relaxed text-zinc-400">
              Every state transition is atomic and verifiable. Any solver underpayment or parameter
              drift reverts on-chain with zero token movement.
            </p>
            <div className="mb-4 flex flex-wrap gap-2">
              <StatusChip status="REAL" />
              <StatusChip status="SEEDED" />
              <StatusChip status="REVERT" />
              <StatusChip status="PASS" />
            </div>
            <div className="flex gap-2">
              <a
                href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
                target="_blank"
                rel="noreferrer"
                className="group flex flex-1 items-center justify-between rounded-xl border border-white/5 bg-zinc-950/50 px-3 py-2 transition-colors hover:border-white/20"
              >
                <span className="font-sans text-xs font-medium text-zinc-300">Verified ABI</span>
                <ArrowUpRight className="size-3 text-zinc-500 transition-colors group-hover:text-white" />
              </a>
              <Link
                href="/app"
                className="group flex flex-1 items-center justify-between rounded-xl border border-white/5 bg-zinc-950/50 px-3 py-2 transition-colors hover:border-white/20"
              >
                <span className="font-sans text-xs font-medium text-zinc-300">Try to cheat</span>
                <ArrowUpRight className="size-3 text-zinc-500 transition-colors group-hover:text-white" />
              </Link>
            </div>
          </div>

          {/* ProvesCard */}
          <div className="edge edge-faint w-full max-w-sm rounded-3xl bg-gradient-to-br from-white/10 to-white/0 p-4 text-left shadow-xl backdrop-blur-xl">
            <div className="mb-3 flex items-center gap-2">
              <h3 className="font-sans text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                What each check proves
              </h3>
              <span className="size-1.5 animate-ping rounded-full bg-cyan-400" />
            </div>
            <ul className="space-y-2">
              {provesItems.map((item) => (
                <li
                  key={item.code}
                  className="flex items-start gap-3 rounded-xl border border-white/5 bg-zinc-950/50 p-2.5 transition-colors hover:border-white/10 hover:bg-white/[0.02]"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-cyan-500/20 bg-cyan-500/10 font-mono text-[10px] font-semibold text-cyan-300">
                    {item.code}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-mono text-xs font-medium text-zinc-200">{item.name}</span>
                    <span className="text-[11px] leading-snug text-zinc-400">{item.proves}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
