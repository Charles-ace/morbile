import Link from "next/link";
import { ArrowDown, ArrowUpRight, BadgeCheck, ShieldCheck, ShieldX, Terminal } from "lucide-react";
import { ROUTER_ADDRESS, addressUrl } from "@/lib/chain";
import { TxLink } from "../ui/TxLink";

const steps = [
  [
    "Sign one EIP-3009 authorization",
    "The user wallet has 0 tQDAY. It signs ReceiveWithAuthorization off-chain with zero gas.",
  ],
  [
    "Commit your minimum in the nonce",
    "nonce = keccak256(chainId, router, user, tusd8In, minTqdayOut, salt). Solvers cannot alter it.",
  ],
  [
    "One atomic transaction on Aevum",
    "RefuelRouter pulls tUSD8, forwards it to the solver, and sends msg.value tQDAY to the signer.",
  ],
  [
    "Underpayment always reverts",
    "If msg.value < minTqdayOut, RefuelRouter reverts UnderDelivered() and nothing moves.",
  ],
] as const;

const command = [
  "MORBILE_API_URL=https://morbile.vercel.app \\",
  "  node scripts/agent-refuel.mjs",
  "# 0 tQDAY -> signs EIP-3009 -> receives 0.02 tQDAY",
] as const;

const runs = [
  {
    gate: "BLOCK" as const,
    release: "E1 · Solver underpay attempt",
    jobId: "msg.value = 0.01 tQDAY < minTqdayOut (0.02 tQDAY)",
    verdict: "REVERTED",
    finding: "Error: UnderDelivered()",
    detail:
      "The solver tried sending 0.01 tQDAY instead of the signed 0.02 tQDAY floor. RefuelRouter reverted on-chain; zero tUSD8 left the user wallet.",
    leg1Label: "1 · Signed floor · 0.02 tQDAY",
    leg1Tx: "0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674",
    leg2Label: "2 · Tampered min check (E4)",
    leg2Tx: "0x46453b0affea655f8341e7f7e77089aeee6ff4d3fae2beaa531ff22948002f93",
    outcome: "On-chain revert proved",
  },
  {
    gate: "ALLOW" as const,
    release: "FIRST PROOF · Atomic refuel",
    jobId: "0x44b8...8685 (0 tQDAY) -> 0.02 tQDAY",
    verdict: "DELIVERED",
    finding: "Refueled(0.40 tUSD8, 0.02 tQDAY)",
    detail:
      "One off-chain EIP-3009 signature executed through RefuelRouter. The solver collected 0.40 tUSD8 and the 0-gas EOA received 0.02 tQDAY in the same tx.",
    leg1Label: "1 · First proof refuel · 0.02 tQDAY",
    leg1Tx: "0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717",
    leg2Label: "2 · Judge console refuel · 0.02 tQDAY",
    leg2Tx: "0xa365537880f56aef4d05b8af273ef837b40521b18b91ad5e133d3e1529aefdf1",
    outcome: "Confirmed on Aevum 44005",
  },
] as const;

const tones = {
  BLOCK: {
    ring: "border-red-500/25",
    glow: "from-red-500/10",
    chip: "border-red-500/30 bg-red-500/10 text-red-300",
    text: "text-red-300",
    Icon: ShieldX,
  },
  ALLOW: {
    ring: "border-emerald-500/25",
    glow: "from-emerald-500/10",
    chip: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    text: "text-emerald-300",
    Icon: ShieldCheck,
  },
} as const;

export function ReleaseGate() {
  return (
    <section
      id="release-gate"
      aria-labelledby="release-gate-title"
      className="relative z-20 mx-auto mb-24 mt-8 w-full max-w-7xl scroll-mt-28 px-4"
    >
      <div className="reveal-up mb-16 flex flex-col items-center text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/5 px-3 py-1">
          <span className="flex size-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.6)]" />
          <span className="font-sans text-xs font-semibold uppercase tracking-widest text-cyan-200">
            The EOA Gas Gap
          </span>
        </div>
        <h2
          id="release-gate-title"
          className="mb-6 max-w-4xl font-manrope text-5xl font-medium tracking-tighter text-white md:text-6xl"
        >
          Holding tUSD8 is not the same as{" "}
          <span className="bg-gradient-to-r from-cyan-300 to-cyan-500 bg-clip-text text-transparent">
            having gas to spend it.
          </span>
        </h2>
        <p className="max-w-3xl font-sans text-xl leading-relaxed text-gray-400">
          ERC-4337 paymasters only sponsor smart contract accounts. Ordinary EOAs and agent wallets
          pay gas in tQDAY. Morbile turns one off-chain tUSD8 signature into native tQDAY, and
          reverts if a solver ever underpays.
        </p>
      </div>

      <div className="reveal-up edge edge-soft grid grid-cols-1 gap-6 rounded-[2.5rem] p-4 lg:grid-cols-12">
        <div className="flex flex-col gap-6 rounded-[2rem] bg-zinc-900/40 p-8 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/80">
            <div className="flex items-center gap-2 border-b border-white/5 px-4 py-2.5">
              <Terminal aria-hidden="true" className="size-3.5 text-zinc-500" />
              <span className="font-mono text-[11px] text-zinc-500">agent self-refuel (SCRIPT)</span>
            </div>
            <pre className="overflow-x-auto px-4 py-4 font-mono text-[11px] leading-relaxed text-zinc-300 sm:text-[12.5px]">
              {command.map((line, index) => (
                <span key={line} className="block">
                  {index === 0 ? <span className="text-cyan-400">$ </span> : null}
                  {line}
                </span>
              ))}
            </pre>
          </div>

          <ol className="space-y-5">
            {steps.map(([title, body], index) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-zinc-950 font-mono text-xs text-cyan-300">
                  {String(index + 1)}
                </span>
                <div>
                  <p className="font-manrope text-base font-semibold text-white">{title}</p>
                  <p className="font-sans text-sm leading-relaxed text-zinc-400">{body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-auto flex flex-wrap gap-3">
            <Link
              href="/app"
              className="rounded-full bg-white px-5 py-2.5 font-sans text-sm font-semibold text-black transition-transform hover:scale-[1.03]"
            >
              Try the 2-min demo
            </Link>
            <a
              href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
              target="_blank"
              rel="noreferrer"
              className="rounded-full border border-white/10 bg-zinc-900 px-5 py-2.5 font-sans text-sm font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
            >
              Read verified contract
            </a>
          </div>
        </div>

        <div className="flex flex-col gap-4 lg:col-span-7">
          {runs.map((run, idx) => {
            const tone = tones[run.gate];
            const { Icon } = tone;
            return (
              <div key={run.release}>
                {idx === 1 && (
                  <div className="mb-4 flex items-center justify-center gap-3 py-1 font-sans text-xs font-medium uppercase tracking-widest text-zinc-500">
                    <ArrowDown aria-hidden="true" className="size-3.5" />
                    Solver delivers full minTqdayOut
                    <ArrowDown aria-hidden="true" className="size-3.5" />
                  </div>
                )}
                <article
                  className={`relative overflow-hidden rounded-[2rem] border bg-zinc-900/50 p-7 backdrop-blur-xs ${tone.ring}`}
                >
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br via-transparent to-transparent ${tone.glow}`}
                  />
                  <div className="relative z-10">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-2xl border border-white/10 bg-zinc-950/60">
                          <Icon aria-hidden="true" className={`size-5 ${tone.text}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-mono text-sm text-white">{run.release}</p>
                          <p className="truncate font-mono text-[11px] text-zinc-500">{run.jobId}</p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 font-mono text-xs font-semibold tracking-wider ${tone.chip}`}
                      >
                        {run.verdict}
                      </span>
                    </div>
                    <p className={`mb-1 font-mono text-sm ${tone.text}`}>{run.finding}</p>
                    <p className="mb-6 font-sans text-sm leading-relaxed text-zinc-400">
                      {run.detail}
                    </p>
                    <div className="mb-5 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-2xl border border-white/5 bg-zinc-950/50 p-3">
                        <p className="mb-1 font-sans text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                          {run.leg1Label}
                        </p>
                        <TxLink txId={run.leg1Tx} />
                      </div>
                      <div className="rounded-2xl border border-white/5 bg-zinc-950/50 p-3">
                        <p className="mb-1 font-sans text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                          {run.leg2Label}
                        </p>
                        <TxLink txId={run.leg2Tx} />
                      </div>
                    </div>
                    <a
                      href={addressUrl(ROUTER_ADDRESS) + "?tab=txs"}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center gap-2 font-sans text-sm text-zinc-300 transition-colors hover:text-white"
                    >
                      Aevum Explorer: <span className={tone.text}>{run.outcome}</span>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />
                    </a>
                  </div>
                </article>
              </div>
            );
          })}
          <p className="flex items-center justify-center gap-2 pt-2 text-center font-sans text-xs text-zinc-500">
            <BadgeCheck aria-hidden="true" className="size-3.5 text-zinc-400" />
            Real transactions on Aevum Testnet (Chain 44005). Every link opens Blockscout.
          </p>
        </div>
      </div>
    </section>
  );
}
