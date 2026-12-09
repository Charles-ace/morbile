import { ArrowUpRight, BadgeCheck, MessageSquare, Star, Workflow } from "lucide-react";
import { ROUTER_ADDRESS, TUSD8_ADDRESS, addressUrl } from "@/lib/chain";
import { TxLink } from "../ui/TxLink";

const FIRST_PROOF_TX = "0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717";
const AGENT_TX = "0x993d667682453765e3b4a9aae6940c8e9045d8e0a99dfc731a145edd09f54dcd";
const UNDERPAY_TX = "0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674";

const slides = [
  {
    figure: "0.40",
    unit: "tUSD8",
    unitClass: "text-cyan-400",
    borderClass: "border-cyan-400",
    glow: "from-cyan-500/5",
    statement: "Signed off-chain by a 0-gas EOA via EIP-3009 ReceiveWithAuthorization.",
    detail:
      "Standard 0x1901 EIP-712 digest verified on Aevum Chain 44005 against live tUSD8 proxy (6 decimals).",
    txId: FIRST_PROOF_TX,
    tag: "FIRST PROOF",
  },
  {
    figure: "0.02",
    unit: "tQDAY",
    unitClass: "text-emerald-400",
    borderClass: "border-emerald-400",
    glow: "from-emerald-500/5",
    statement: "Delivered atomically to the signer in the same transaction.",
    detail:
      "Fixed 20:1 quote confirmed against RingiPaymaster.tokenPerNative (20000000). Covers ~441 tUSD8 transfers (45,283 gas @ 1.000000007 gwei).",
    txId: AGENT_TX,
    tag: "AGENT SCRIPT",
  },
  {
    figure: "1.00",
    unit: "MAX_IN",
    unitClass: "text-red-400",
    borderClass: "border-red-400",
    glow: "from-red-500/5",
    statement: "Hard contract cap per refuel call, plus zero leftover balance invariant.",
    detail:
      "No owner, no admin, no proxy, no pause switch. Underpayment reverts UnderDelivered() on-chain.",
    txId: UNDERPAY_TX,
    tag: "E1 REVERT",
  },
] as const;

export function Proof() {
  return (
    <section
      id="proof"
      aria-labelledby="proof-title"
      className="relative z-20 mx-auto mb-32 mt-0 w-full max-w-7xl scroll-mt-28 p-6"
    >
      <div className="reveal-up mb-20 flex flex-col items-center text-center">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/5 px-3 py-1">
          <BadgeCheck className="size-4 text-cyan-400" />
          <span className="font-sans text-xs font-semibold uppercase tracking-widest text-cyan-200">
            On-chain proof
          </span>
        </div>
        <h2
          id="proof-title"
          className="mb-6 font-manrope text-5xl font-medium tracking-tighter text-white md:text-7xl"
        >
          Proof,{" "}
          <span className="bg-gradient-to-r from-zinc-200 to-zinc-500 bg-clip-text text-transparent">
            not promises.
          </span>
        </h2>
        <p className="max-w-2xl font-sans text-xl leading-relaxed text-gray-400">
          Every claim links directly to verified contracts and live Aevum Blockscout transactions.
          Seeded flows and fixed quotes are labeled explicitly.
        </p>
      </div>

      {/* Main Proof Grid (RoundTripCard + ListingCard + Light PilotCard + ProofCarousel) */}
      <div className="reveal-up edge edge-soft mb-12 grid grid-cols-1 gap-6 p-4 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          {/* RoundTripCard */}
          <article className="edge edge-soft group relative rounded-[2.5rem] bg-zinc-900/40 p-10 backdrop-blur-xs transition-all duration-500 hover:bg-zinc-900/60">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-bl from-cyan-500/5 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            />
            <div className="relative z-10">
              <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-center">
                <p className="font-mono text-6xl font-semibold tracking-tighter text-white">
                  1
                  <span className="ml-1 mt-2 align-top text-xs font-normal tracking-tighter text-zinc-400">
                    tx
                  </span>
                </p>
                <h3 className="text-lg font-medium text-zinc-300">
                  Atomic two-asset settlement on Aevum Testnet (Chain 44005).
                </h3>
              </div>
              <ol className="mb-8 grid gap-3 sm:grid-cols-2">
                <li className="rounded-2xl border border-white/5 bg-zinc-950/50 p-4">
                  <p className="mb-1 font-sans text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                    1 · First live EOA refuel
                  </p>
                  <p className="mb-2 font-mono text-sm text-white">0.40 tUSD8 &rarr; 0.02 tQDAY</p>
                  <TxLink txId={FIRST_PROOF_TX} />
                </li>
                <li className="rounded-2xl border border-white/5 bg-zinc-950/50 p-4">
                  <p className="mb-1 font-sans text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                    2 · Autonomous script refuel
                  </p>
                  <p className="mb-2 font-mono text-sm text-white">0.40 tUSD8 &rarr; 0.02 tQDAY</p>
                  <TxLink txId={AGENT_TX} />
                </li>
              </ol>
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-zinc-800">
                    <Workflow aria-hidden="true" className="size-4 text-zinc-300" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-manrope text-sm font-semibold text-white">
                      RefuelRouter (Immutable)
                    </p>
                    <p className="truncate font-mono text-xs text-zinc-400">{ROUTER_ADDRESS}</p>
                  </div>
                </div>
                <a
                  href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 text-xs text-zinc-400 underline decoration-zinc-700 underline-offset-2 transition-colors hover:text-white"
                >
                  Source
                </a>
              </div>
            </div>
          </article>

          {/* Bottom 2 Cards: Dark ListingCard + High-Contrast Light PilotCard */}
          <div className="grid flex-1 grid-cols-1 gap-6 md:grid-cols-2">
            <article className="edge edge-soft group relative flex flex-col justify-between rounded-[2.5rem] bg-zinc-900/40 p-8 backdrop-blur-xs transition-all duration-500 hover:bg-zinc-900/60">
              <div className="relative z-10">
                <MessageSquare className="mb-4 size-7 text-zinc-600" />
                <h3 className="mb-6 font-sans text-sm leading-relaxed text-gray-300">
                  Contract sweep inspected{" "}
                  <span className="font-mono text-white">575 verified contracts</span> on Aevum
                  Blockscout (Dec 9, 2026) and found none swapping tUSD8 for native tQDAY.
                </h3>
              </div>
              <div className="relative z-10 mt-auto flex flex-wrap items-center gap-x-5 gap-y-2">
                <a
                  href={addressUrl(TUSD8_ADDRESS)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-zinc-400 transition-colors hover:text-white"
                >
                  tUSD8 Proxy
                  <ArrowUpRight className="size-3" />
                </a>
                <a
                  href={addressUrl("0x9E6f71627d237652Aa9d8B0cF314969E27dfF25c")}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-zinc-400 transition-colors hover:text-white"
                >
                  Paymaster 20:1 ref
                  <ArrowUpRight className="size-3" />
                </a>
              </div>
            </article>

            {/* Iconic Light Contrast Card from Selo */}
            <article className="group relative flex flex-col justify-between overflow-hidden rounded-[2.5rem] border border-white/10 bg-zinc-100 p-8 shadow-2xl">
              <div className="relative z-10">
                <Star className="mb-4 size-7 text-zinc-400" />
                <h3 className="mb-6 font-sans text-sm font-medium leading-relaxed text-zinc-800">
                  Honest limits: tQDAY is free on testnet, quotes are fixed (no oracle), and demo
                  seeding uses server policy caps.
                </h3>
              </div>
              <div className="relative z-10 mt-auto flex items-center justify-between border-t border-zinc-300 pt-4">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-10 items-center justify-center rounded-full border border-zinc-400 bg-gradient-to-br from-zinc-300 to-zinc-400 font-manrope text-xs font-bold text-zinc-900"
                  >
                    M
                  </span>
                  <div>
                    <p className="font-manrope text-sm font-semibold text-zinc-900">Morbile</p>
                    <p className="font-sans text-xs text-zinc-600">Aevum Testnet · 44005</p>
                  </div>
                </div>
                <a
                  href="/app"
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 transition-colors hover:text-zinc-950"
                >
                  Run live
                  <ArrowUpRight className="size-3" />
                </a>
              </div>
            </article>
          </div>
        </div>

        {/* Right: ProofCarousel (3-card cross-fading deck) */}
        <div className="carousel relative lg:col-span-5">
          {slides.map((slide) => (
            <article
              key={slide.tag}
              className="edge edge-soft group relative flex flex-col justify-between rounded-[2.5rem] bg-zinc-900/40 p-10 backdrop-blur-xs transition-all duration-500 hover:bg-zinc-900/60"
            >
              <div
                aria-hidden="true"
                className={`absolute inset-0 rounded-[2.5rem] bg-gradient-to-br ${slide.glow} via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100`}
              />
              <div className="relative z-10">
                <p className="mb-4 font-mono text-6xl font-semibold tracking-tighter text-white sm:text-7xl">
                  {slide.figure}
                  <span className={`ml-2 align-top text-xl ${slide.unitClass}`}>{slide.unit}</span>
                </p>
                <h3
                  className={`mb-10 border-l-2 pl-4 text-xl font-medium text-zinc-300 ${slide.borderClass}`}
                >
                  {slide.statement}
                </h3>
                <p className="mb-8 font-sans text-base leading-relaxed text-gray-300">
                  {slide.detail}
                </p>
              </div>
              <div className="relative z-10 flex items-center justify-between gap-4 border-t border-white/5 pt-8">
                <TxLink txId={slide.txId} />
                <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                  {slide.tag}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="reveal-up flex flex-col items-center justify-between gap-6 px-4 md:flex-row">
        <p className="font-sans text-xs font-medium text-zinc-400">
          Every tx hash above is live on Aevum Chain 44005. Hover the right panel to pause slides.
        </p>
        <a
          href="/app"
          className="group flex items-center gap-2 rounded-full border border-white/10 bg-zinc-900 py-2 pl-6 pr-2 transition-all duration-300 hover:border-white/20 hover:bg-zinc-800"
        >
          <span className="font-sans text-sm font-medium text-zinc-300 group-hover:text-white">
            Open the judge console
          </span>
          <span className="flex size-8 items-center justify-center rounded-full bg-white text-black transition-transform group-hover:rotate-45">
            <ArrowUpRight className="size-4" />
          </span>
        </a>
      </div>
    </section>
  );
}
