import { ExternalLink } from "lucide-react";
import { txUrl } from "@/lib/chain";

const invariants = [
  {
    id: "E1",
    rule: "Solver underpays (msg.value < minTqdayOut)",
    decoded: "UnderDelivered()",
    tx: "0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674",
  },
  {
    id: "E2",
    rule: "Replayed EIP-3009 authorization",
    decoded: "Error(FiatTokenV2: authorization is used or canceled)",
    tx: "0x7eb11d899cfc3ebb71f9a79164ce2f85f7cbf029753a27373200bb00f0962c19",
  },
  {
    id: "E3",
    rule: "Expired or not-yet-valid authorization",
    decoded: "Error(FiatTokenV2: authorization is expired)",
    tx: "0x84a5755a6184bafa32220d4d844d0a48949dfa964b5318b33af9fddff5ece565",
  },
  {
    id: "E4",
    rule: "Tampered amount, recipient, or minTqdayOut",
    decoded: "Error(FiatTokenV2: invalid signature)",
    tx: "0x46453b0affea655f8341e7f7e77089aeee6ff4d3fae2beaa531ff22948002f93",
  },
  {
    id: "E5",
    rule: "tusd8In above MAX_IN (1.000000 tUSD8)",
    decoded: "ExceedsMaxIn()",
    tx: "0xe5c4641500f41bb00c84e31bb2ee044febe6eb27f43b10e26cf034f438fa54ef",
  },
  {
    id: "E6",
    rule: "Router holds 0 tUSD8 and 0 tQDAY after every call",
    decoded: "Verified 0 / 0 on-chain",
    tx: "0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717",
  },
  {
    id: "E7",
    rule: "No owner, admin, pause, or upgrade functions",
    decoded: "ABI = [MAX_IN, TUSD8, refuel]",
    tx: "0x1f4f5e5227d2e0797bbe148de23f2a3e14bceefcba2babfca7d3a4a7ef19a480",
  },
] as const;

export function InvariantsSection() {
  return (
    <section id="invariants" aria-labelledby="invariants-title" className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
      <div className="reveal-up mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Enforced Invariants (E1 to E7)
          </p>
          <h2
            id="invariants-title"
            className="mt-2 font-manrope text-3xl font-semibold tracking-tighter text-white sm:text-5xl"
          >
            Decoded revert proof on Aevum.
          </h2>
        </div>
        <span className="w-fit rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase text-emerald-300">
          REAL · Replayed at pre-block via eth_call
        </span>
      </div>

      <div className="reveal-up edge edge-soft overflow-hidden rounded-3xl bg-zinc-950/90">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-white/10 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                <th className="px-5 py-4">ID</th>
                <th className="px-5 py-4">Check</th>
                <th className="px-5 py-4">Decoded On-Chain Result</th>
                <th className="px-5 py-4 text-right">Blockscout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {invariants.map((row) => (
                <tr key={row.id} className="hover:bg-white/[0.02]">
                  <td className="tabular-mono px-5 py-4 font-mono font-semibold text-cyan-300">
                    {row.id}
                  </td>
                  <td className="px-5 py-4 font-medium text-white">{row.rule}</td>
                  <td className="px-5 py-4 font-mono text-xs text-zinc-300">{row.decoded}</td>
                  <td className="tabular-mono px-5 py-4 text-right font-mono text-xs">
                    <a
                      href={txUrl(row.tx)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-cyan-200"
                    >
                      {row.tx.slice(0, 10)}...{row.tx.slice(-6)}
                      <ExternalLink className="size-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
