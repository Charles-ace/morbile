import { ExternalLink } from "lucide-react";
import { txUrl } from "@/lib/chain";
import { TagBadge } from "../ui/TagBadge";

const checks = [
  {
    id: "E1",
    rule: "Solver underpays (msg.value < minTqdayOut)",
    enforcedBy: "RefuelRouter.UnderDelivered()",
    tx: "0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674",
    status: "Reverted on-chain",
  },
  {
    id: "E2",
    rule: "Replayed EIP-3009 authorization",
    enforcedBy: "tUSD8 authorizationState[from][nonce]",
    tx: "0x7eb11d899cfc3ebb71f9a79164ce2f85f7cbf029753a27373200bb00f0962c19",
    status: "Reverted on-chain",
  },
  {
    id: "E3",
    rule: "Expired or not-yet-valid authorization",
    enforcedBy: "tUSD8 validAfter / validBefore check",
    tx: "0x84a5755a6184bafa32220d4d844d0a48949dfa964b5318b33af9fddff5ece565",
    status: "Reverted on-chain",
  },
  {
    id: "E4",
    rule: "Tampered amount, recipient, or minTqdayOut",
    enforcedBy: "Recomputed nonce breaks signature",
    tx: "0x46453b0affea655f8341e7f7e77089aeee6ff4d3fae2beaa531ff22948002f93",
    status: "Reverted on-chain",
  },
  {
    id: "E5",
    rule: "tusd8In above MAX_IN (1.000000 tUSD8)",
    enforcedBy: "RefuelRouter.ExceedsMaxIn()",
    tx: "0xe5c4641500f41bb00c84e31bb2ee044febe6eb27f43b10e26cf034f438fa54ef",
    status: "Reverted on-chain",
  },
  {
    id: "E6",
    rule: "Router holds 0 tUSD8 and 0 tQDAY after call",
    enforcedBy: "Atomic pass-through + no receive()",
    tx: "0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717",
    status: "Verified 0 / 0",
  },
  {
    id: "E7",
    rule: "No admin, owner, pause, or upgrade functions",
    enforcedBy: "ABI contains only TUSD8, MAX_IN, refuel",
    tx: "0x1f4f5e5227d2e0797bbe148de23f2a3e14bceefcba2babfca7d3a4a7ef19a480",
    status: "Verified ABI",
  },
] as const;

export function ChecksMatrix() {
  return (
    <section
      id="checks"
      aria-labelledby="checks-title"
      className="relative z-20 mx-auto my-24 w-full max-w-7xl scroll-mt-28 px-4"
    >
      <div className="reveal-up mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Enforced Invariants (E1 to E7)
          </p>
          <h2
            id="checks-title"
            className="font-manrope text-3xl font-medium tracking-tighter text-white md:text-5xl"
          >
            Every failure mode proved on-chain.
          </h2>
        </div>
        <TagBadge kind="REAL" label="REAL · Captured on Aevum 44005" />
      </div>

      <div className="reveal-up edge edge-soft overflow-hidden rounded-3xl bg-zinc-950/80">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                <th className="px-6 py-4">Check</th>
                <th className="px-6 py-4">Attack / Invariant</th>
                <th className="px-6 py-4">Enforced By</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Explorer Proof</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {checks.map((c) => (
                <tr key={c.id} className="transition-colors hover:bg-white/[0.02]">
                  <td className="tabular-mono px-6 py-4 font-mono text-xs font-semibold text-cyan-300">
                    {c.id}
                  </td>
                  <td className="px-6 py-4 font-medium text-white">{c.rule}</td>
                  <td className="px-6 py-4 font-mono text-xs text-zinc-400">{c.enforcedBy}</td>
                  <td className="px-6 py-4">
                    <span className="inline-flex rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] text-zinc-200">
                      {c.status}
                    </span>
                  </td>
                  <td className="tabular-mono px-6 py-4 text-right font-mono text-xs">
                    <a
                      href={txUrl(c.tx)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-cyan-300 transition-colors hover:text-cyan-200"
                    >
                      {c.tx.slice(0, 10)}...{c.tx.slice(-6)}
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
