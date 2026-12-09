import { AlertTriangle, CheckCircle2 } from "lucide-react";

export function ProblemSection() {
  return (
    <section
      id="problem"
      aria-labelledby="problem-title"
      className="relative z-20 mx-auto mb-24 mt-8 w-full max-w-7xl scroll-mt-28 px-4"
    >
      <div className="reveal-up mb-14 flex flex-col items-center text-center">
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-cyan-500/25 bg-cyan-500/10 px-3 py-1">
          <span className="flex size-1.5 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.6)]" />
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-200">
            The Gap on Aevum
          </span>
        </div>
        <h2
          id="problem-title"
          className="mb-5 max-w-4xl font-manrope text-4xl font-medium tracking-tighter text-white md:text-6xl"
        >
          Stablecoin paymasters serve smart accounts. Ordinary EOAs get stranded.
        </h2>
        <p className="max-w-2xl font-sans text-base leading-relaxed text-zinc-400 md:text-lg">
          MetaMask wallets and most AI agent keys hold tUSD8 directly on an EOA. Without native
          tQDAY, they cannot even approve a DEX swap or fund gas.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div
          className="reveal-up edge edge-soft rounded-3xl bg-zinc-950/90 p-8"
          style={{ ["--reveal-delay" as string]: "80ms" }}
        >
          <div className="mb-6 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-rose-300">
              <AlertTriangle className="size-4" />
              Before Morbile
            </span>
            <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-rose-300">
              Blocked EOA
            </span>
          </div>
          <div className="space-y-3 rounded-2xl border border-white/5 bg-black/70 p-5 font-mono text-xs leading-relaxed text-zinc-300">
            <p className="text-zinc-500">$ wallet.balanceOf(tUSD8) = 2.000000 tUSD8</p>
            <p className="text-zinc-500">$ wallet.balance(tQDAY) = 0.000000 tQDAY</p>
            <p className="text-rose-400">
              &gt; tx.send(swap tUSD8 -&gt; tQDAY)
            </p>
            <p className="text-rose-300">
              Error: insufficient funds for intrinsic transaction cost (gas * price)
            </p>
            <p className="text-zinc-500">
              Note: ERC-4337 paymasters only sponsor UserOperations for smart contract accounts.
            </p>
          </div>
        </div>

        <div
          className="reveal-up edge edge-bright rounded-3xl bg-zinc-950/90 p-8"
          style={{ ["--reveal-delay" as string]: "160ms" }}
        >
          <div className="mb-6 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-emerald-300">
              <CheckCircle2 className="size-4" />
              With Morbile (RefuelRouter)
            </span>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
              Atomic Settlement
            </span>
          </div>
          <div className="space-y-3 rounded-2xl border border-white/5 bg-black/70 p-5 font-mono text-xs leading-relaxed text-zinc-300">
            <p className="text-zinc-500">1. User signs 1 off-chain EIP-3009 ReceiveWithAuthorization</p>
            <p className="text-cyan-300">
              2. Nonce binds (chainId, router, user, tusd8In, minTqdayOut, salt)
            </p>
            <p className="text-zinc-300">
              3. Solver calls RefuelRouter.refuel(...) with msg.value &gt;= minTqdayOut
            </p>
            <p className="text-emerald-300">
              Result: +0.02 tQDAY to user EOA, +0.40 tUSD8 to solver in 1 tx
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
