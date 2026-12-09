import { ExternalLink } from "lucide-react";
import { ROUTER_ADDRESS, TUSD8_ADDRESS, addressUrl, txUrl } from "@/lib/chain";
import { TagBadge } from "../ui/TagBadge";

const FIRST_PROOF_TX = "0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717";

export function ProofSection() {
  return (
    <section
      id="proof"
      aria-labelledby="proof-title"
      className="relative z-20 mx-auto my-24 w-full max-w-7xl scroll-mt-28 px-4"
    >
      <div className="reveal-up mb-12 max-w-3xl">
        <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
          Verified Evidence & Honest Limits
        </p>
        <h2
          id="proof-title"
          className="font-manrope text-3xl font-medium tracking-tighter text-white md:text-5xl"
        >
          Every label matches what is actually on-chain.
        </h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div
          className="reveal-up edge edge-soft rounded-3xl bg-zinc-950/90 p-7"
          style={{ ["--reveal-delay" as string]: "0ms" }}
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-widest text-zinc-500">
              Verified Contract
            </span>
            <TagBadge kind="REAL" />
          </div>
          <p className="font-manrope text-xl font-semibold text-white">RefuelRouter</p>
          <p className="tabular-mono mt-2 break-all font-mono text-xs text-zinc-400">
            {ROUTER_ADDRESS}
          </p>
          <a
            href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-cyan-300 hover:text-cyan-200"
          >
            Inspect source on Blockscout
            <ExternalLink className="size-3.5" />
          </a>
        </div>

        <div
          className="reveal-up edge edge-soft rounded-3xl bg-zinc-950/90 p-7"
          style={{ ["--reveal-delay" as string]: "90ms" }}
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-widest text-zinc-500">
              First Live Refuel
            </span>
            <TagBadge kind="REAL" />
          </div>
          <p className="font-manrope text-xl font-semibold text-white">
            0 &rarr; 0.02 tQDAY in 1 tx
          </p>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            Wallet 0x44b8...8685 held 0 tQDAY, signed one EIP-3009 message for 0.40 tUSD8, and
            received 0.02 tQDAY.
          </p>
          <a
            href={txUrl(FIRST_PROOF_TX)}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-cyan-300 hover:text-cyan-200"
          >
            View tx {FIRST_PROOF_TX.slice(0, 12)}...
            <ExternalLink className="size-3.5" />
          </a>
        </div>

        <div
          className="reveal-up edge edge-soft rounded-3xl bg-zinc-950/90 p-7"
          style={{ ["--reveal-delay" as string]: "180ms" }}
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-widest text-zinc-500">
              Quote & Rate Limits
            </span>
            <TagBadge kind="FIXED QUOTE" />
          </div>
          <p className="font-manrope text-xl font-semibold text-white">20 tUSD8 : 1 tQDAY</p>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            Aevum has no live oracle and tQDAY is a free testnet gas token. Rate matches
            RingiPaymaster on-chain. Seed caps & float guard are SERVER POLICY, not contract rules.
          </p>
          <a
            href={addressUrl(TUSD8_ADDRESS)}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-cyan-300 hover:text-cyan-200"
          >
            tUSD8 (6 decimals) on Blockscout
            <ExternalLink className="size-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
