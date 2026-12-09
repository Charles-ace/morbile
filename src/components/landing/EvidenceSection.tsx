import { ExternalLink } from "lucide-react";
import { TUSD8_ADDRESS, addressUrl, txUrl } from "@/lib/chain";
import { TagBadge } from "../ui/TagBadge";

export function EvidenceSection() {
  return (
    <section id="evidence" aria-labelledby="evidence-title" className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
      <div className="reveal-up mb-12 max-w-3xl">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
          Measured Evidence &amp; Honest Limits
        </p>
        <h2
          id="evidence-title"
          className="mt-2 font-manrope text-3xl font-semibold tracking-tighter text-white sm:text-5xl"
        >
          Every number measured from real receipts.
        </h2>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <article className="reveal-up edge edge-soft rounded-3xl bg-zinc-950/90 p-7">
          <div className="mb-4 flex items-center justify-between">
            <span className="font-mono text-xs uppercase text-zinc-500">Gas Arithmetic</span>
            <TagBadge kind="FIXED QUOTE" />
          </div>
          <p className="font-mono text-3xl font-semibold text-white">~441 transfers</p>
          <p className="mt-3 text-xs leading-relaxed text-zinc-400">
            Measured from tUSD8 transfer receipt 0x46da...46fc: 45,283 gas at 1,000,000,007 wei
            equals 45,283,000,316,981 wei per transfer. 0.02 tQDAY funds 441 warm transfers (or 320
            cold-slot transfers at 62,383 gas).
          </p>
          <a
            href={txUrl("0x46da7519bb13752f91d921c7ba51800aadbaede3061ae5a6f110b7238cb046fc")}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-cyan-300 hover:text-cyan-200"
          >
            Inspect receipt
            <ExternalLink className="size-3" />
          </a>
        </article>

        <article
          style={{ ["--reveal-delay" as string]: "80ms" }}
          className="reveal-up edge edge-soft rounded-3xl bg-zinc-950/90 p-7"
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="font-mono text-xs uppercase text-zinc-500">Contract Sweep</span>
            <TagBadge kind="REAL" />
          </div>
          <p className="font-mono text-3xl font-semibold text-white">575 verified</p>
          <p className="mt-3 text-xs leading-relaxed text-zinc-400">
            Scanned 575 verified smart contracts on Aevum Blockscout on 2026-12-09 across 14
            keywords and found none swapping tUSD8 for native tQDAY or delivering gas for a signed
            authorization.
          </p>
          <a
            href={addressUrl(TUSD8_ADDRESS)}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-cyan-300 hover:text-cyan-200"
          >
            tUSD8 (6 decimals, 0x1901)
            <ExternalLink className="size-3" />
          </a>
        </article>

        <article
          style={{ ["--reveal-delay" as string]: "160ms" }}
          className="reveal-up edge edge-soft rounded-3xl bg-zinc-950/90 p-7"
        >
          <div className="mb-4 flex items-center justify-between">
            <span className="font-mono text-xs uppercase text-zinc-500">Demo Tagging</span>
            <TagBadge kind="SEEDED" />
          </div>
          <p className="font-mono text-3xl font-semibold text-white">0.40 tUSD8</p>
          <p className="mt-3 text-xs leading-relaxed text-zinc-400">
            Demo seeding sends exactly 0.40 tUSD8 (SEEDED) so a completed refuel leaves the wallet
            with 0 tUSD8 and 0.02 tQDAY. Rate limits and float guards are SERVER POLICY, not
            on-chain enforcement.
          </p>
          <a
            href={txUrl("0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717")}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-cyan-300 hover:text-cyan-200"
          >
            First Proof tx
            <ExternalLink className="size-3" />
          </a>
        </article>
      </div>
    </section>
  );
}
