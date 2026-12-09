import { AlertTriangle, CheckCircle2, Cpu, Layers } from "lucide-react";

const neighbours = [
  {
    name: "ERC-4337 Paymasters",
    sub: "RingiPaymaster · Tusd8Paymaster",
    badge: "Smart Accounts Only",
    badgeStyle: "border-zinc-700 bg-zinc-900 text-zinc-300",
    icon: Layers,
    points: [
      "Confirmed via Blockscout ABI: exposes validatePaymasterUserOp and entryPoint.",
      "Requires an ERC-4337 smart account UserOperation sender.",
      "Ordinary MetaMask EOAs and agent keys cannot call it directly.",
    ],
  },
  {
    name: "Starter Kit Relayer",
    sub: "qday-io/aevum-starter-kit",
    badge: "Merchant Checkout",
    badgeStyle: "border-zinc-700 bg-zinc-900 text-zinc-300",
    icon: AlertTriangle,
    points: [
      "examples/src/pay-gasless.ts relays Checkout.payWithAuthorization for an invoice.",
      "Pays gas only for that single merchant checkout call.",
      "Does not deliver native tQDAY to the user's EOA for general transactions.",
    ],
  },
  {
    name: "Morbile (RefuelRouter)",
    sub: "0x519b...c132 · Immutable",
    badge: "Ordinary EOAs",
    badgeStyle: "border-cyan-400/30 bg-cyan-500/10 text-cyan-300",
    icon: CheckCircle2,
    points: [
      "Works for any existing EOA or agent wallet with 0 tQDAY and no migration.",
      "Signer commits to minTqdayOut inside the EIP-3009 nonce hash.",
      "Delivers native tQDAY straight to the EOA in 1 atomic transaction.",
    ],
  },
] as const;

export function NeighboursSection() {
  return (
    <section id="neighbours" aria-labelledby="neighbours-title" className="mx-auto w-full max-w-7xl px-4 py-20 sm:px-6">
      <div className="reveal-up mb-12 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-400">
            Ecosystem Neighbours
          </p>
          <h2
            id="neighbours-title"
            className="mt-2 font-manrope text-3xl font-semibold tracking-tighter text-white sm:text-5xl"
          >
            Built for ordinary EOAs that paymasters cannot serve.
          </h2>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-zinc-950/90 p-4 text-xs text-zinc-300 lg:max-w-md">
          <Cpu className="mt-0.5 size-4 shrink-0 text-cyan-400" />
          <p className="leading-relaxed">
            On newer Ethereum, EIP-7702 lets EOAs delegate to paymasters. Observed on Aevum block{" "}
            <span className="font-mono text-white">0x50ff5b</span>: <span className="font-mono">blobGasUsed</span>,{" "}
            <span className="font-mono">excessBlobGas</span>, and <span className="font-mono">requestsHash</span> are absent, consistent with a pre-Cancun EVM.
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {neighbours.map((card, idx) => {
          const Icon = card.icon;
          return (
            <article
              key={card.name}
              style={{ ["--reveal-delay" as string]: `${idx * 80}ms` }}
              className={`reveal-up edge rounded-3xl bg-zinc-950/90 p-7 ${
                idx === 2 ? "edge-bright" : "edge-soft"
              }`}
            >
              <div className="mb-5 flex items-center justify-between gap-2">
                <Icon className={`size-5 ${idx === 2 ? "text-cyan-400" : "text-zinc-500"}`} />
                <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${card.badgeStyle}`}>
                  {card.badge}
                </span>
              </div>
              <h3 className="font-manrope text-xl font-semibold text-white">{card.name}</h3>
              <p className="mt-1 font-mono text-xs text-zinc-500">{card.sub}</p>
              <ul className="mt-5 space-y-2.5 text-sm leading-relaxed text-zinc-300">
                {card.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-cyan-400/70" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
