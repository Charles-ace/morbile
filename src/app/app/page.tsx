"use client";

import { useCallback, useState, type ReactNode } from "react";
import {
  AlertOctagon,
  ArrowRight,
  Check,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { keccak256, toHex, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { TagBadge } from "@/components/ui/TagBadge";
import { TxLink } from "@/components/ui/TxLink";
import { ROUTER_ADDRESS, addressUrl } from "@/lib/chain";
import { buildReceiveWithAuthorizationTypedData, splitSignature } from "@/lib/eip3009";

interface DemoWallet {
  address: Address;
  privateKey: Hex;
}

interface Balances {
  tQDAY: string;
  tUSD8: string;
}

interface TxResult {
  txHash: string;
  explorerUrl: string;
  detail: string;
}

interface SignedAuthPayload {
  user: Address;
  tusd8In: string;
  minTqdayOut: string;
  validAfter: string;
  validBefore: string;
  salt: Hex;
  v: number;
  r: Hex;
  s: Hex;
}

interface CheatResult {
  mode: string;
  check: string;
  label: string;
  reverted: boolean;
  revertReason: string;
  capturedTxHash: string;
  capturedExplorerUrl: string;
}

type StepState = "done" | "active" | "locked";

function StepCard({
  index,
  total,
  title,
  state,
  summary,
  children,
}: {
  readonly index: number;
  readonly total: number;
  readonly title: string;
  readonly state: StepState;
  readonly summary?: ReactNode;
  readonly children?: ReactNode;
}) {
  const label = `${String(index).padStart(2, "0")}/${String(total).padStart(2, "0")}`;
  return (
    <section
      aria-labelledby={`step-${String(index)}`}
      aria-current={state === "active" ? "step" : undefined}
      className={`edge rounded-[2rem] bg-gradient-to-br backdrop-blur-lg transition-opacity ${
        state === "active" ? "from-white/10 to-white/0 p-8 md:p-10" : "from-white/5 to-white/0 px-8 py-6"
      } ${state === "locked" ? "opacity-50" : ""}`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <span
            className={`flex size-8 shrink-0 items-center justify-center rounded-full border text-xs ${
              state === "done"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : state === "active"
                  ? "border-cyan-500/40 bg-cyan-500/10 text-cyan-300"
                  : "border-white/10 text-zinc-500"
            }`}
          >
            {state === "done" ? <Check aria-label="Done" className="size-4" /> : String(index)}
          </span>
          <h2
            id={`step-${String(index)}`}
            className="truncate font-manrope text-xl font-semibold tracking-tight text-white md:text-2xl"
          >
            {title}
          </h2>
        </div>
        <span className="shrink-0 font-mono text-xs tracking-widest text-zinc-500">{label}</span>
      </div>
      {state === "done" && summary !== undefined ? (
        <div className="mt-3 pl-12 text-sm text-zinc-400">{summary}</div>
      ) : null}
      {state === "active" ? <div className="mt-8">{children}</div> : null}
    </section>
  );
}

const cheatButtons = [
  { mode: "underpay", title: "1. Solver underpays (E1)", desc: "Solver sends 0.01 tQDAY when minTqdayOut is 0.02." },
  { mode: "replay", title: "2. Replay authorization (E2)", desc: "Solver submits a previously used EIP-3009 nonce." },
  { mode: "expired", title: "3. Expired authorization (E3)", desc: "validBefore timestamp is already in the past." },
  { mode: "tampered", title: "4. Tampered minimum (E4)", desc: "Solver lowers minTqdayOut without user re-signing." },
] as const;

export default function AppPage() {
  const [wallet, setWallet] = useState<DemoWallet | null>(null);
  const [balances, setBalances] = useState<Balances>({ tQDAY: "0", tUSD8: "0" });
  const [seedTx, setSeedTx] = useState<TxResult | null>(null);
  const [refuelTx, setRefuelTx] = useState<TxResult | null>(null);
  const [lastPayload, setLastPayload] = useState<SignedAuthPayload | null>(null);
  const [cheatResult, setCheatResult] = useState<CheatResult | null>(null);

  const [busy, setBusy] = useState<"seed" | "refuel" | "refresh" | "cheat" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeStep = !wallet ? 1 : !seedTx ? 2 : !refuelTx ? 3 : 4;
  const stateOf = (step: number): StepState =>
    step < activeStep ? "done" : step === activeStep ? "active" : "locked";

  const fetchBalances = useCallback(async (addr: Address) => {
    const res = await fetch(`/api/balances?address=${addr}`);
    if (res.ok) {
      const data = await res.json();
      setBalances({ tQDAY: data.tQDAY, tUSD8: data.tUSD8 });
    }
  }, []);

  const handleCreateWallet = () => {
    setError(null);
    setSeedTx(null);
    setRefuelTx(null);
    setLastPayload(null);
    const priv = generatePrivateKey();
    const acct = privateKeyToAccount(priv);
    setWallet({ address: acct.address, privateKey: priv });
    setBalances({ tQDAY: "0", tUSD8: "0" });
  };

  const handleRefresh = async () => {
    if (!wallet) return;
    setBusy("refresh");
    try {
      await fetchBalances(wallet.address);
    } finally {
      setBusy(null);
    }
  };

  const handleSeed = async () => {
    if (!wallet) return;
    setError(null);
    setBusy("seed");
    try {
      const res = await fetch("/api/seed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: wallet.address }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Seed request failed");
      setSeedTx({
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
        detail: "Seeded 0.50 tUSD8 (0 tQDAY still held).",
      });
      await fetchBalances(wallet.address);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Seed failed");
    } finally {
      setBusy(null);
    }
  };

  const handleRefuel = async () => {
    if (!wallet) return;
    setError(null);
    setBusy("refuel");
    try {
      const quoteRes = await fetch("/api/quote");
      const quote = await quoteRes.json();
      if (!quoteRes.ok) throw new Error(quote.error || "Failed to fetch quote");

      const account = privateKeyToAccount(wallet.privateKey);
      const tusd8In = BigInt(quote.tusd8In);
      const minTqdayOut = BigInt(quote.minTqdayOut);
      const validAfter = BigInt(quote.validAfter);
      const validBefore = BigInt(quote.validBefore);
      const salt = keccak256(toHex(`morbile-${Date.now()}-${Math.random()}`));

      const typedData = buildReceiveWithAuthorizationTypedData({
        user: account.address,
        tusd8In,
        minTqdayOut,
        validAfter,
        validBefore,
        salt,
        routerAddress: quote.routerAddress,
      });

      const sig = await account.signTypedData({
        domain: typedData.domain,
        types: typedData.types,
        primaryType: typedData.primaryType,
        message: typedData.message,
      });
      const { v, r, s } = splitSignature(sig);

      const payload: SignedAuthPayload = {
        user: account.address,
        tusd8In: tusd8In.toString(),
        minTqdayOut: minTqdayOut.toString(),
        validAfter: validAfter.toString(),
        validBefore: validBefore.toString(),
        salt,
        v,
        r,
        s,
      };
      setLastPayload(payload);

      const refuelRes = await fetch("/api/refuel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await refuelRes.json();
      if (!refuelRes.ok) throw new Error(data.error || "Refuel failed");

      setRefuelTx({
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
        detail: `Delivered ${data.tqdayDelivered} tQDAY for ${data.tusd8Paid} tUSD8.`,
      });
      await fetchBalances(wallet.address);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Refuel failed");
    } finally {
      setBusy(null);
    }
  };

  const handleCheat = async (mode: string) => {
    setError(null);
    setBusy("cheat");
    try {
      const res = await fetch("/api/cheat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, payload: lastPayload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cheat simulation failed");
      setCheatResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cheat check failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl px-6 pb-28 pt-36">
      {/* Header matching Selo's TestPage */}
      <div className="mb-12">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <TagBadge kind="REAL" label="REAL · Aevum 44005" />
          <TagBadge kind="SEEDED" label="SEEDED · Demo Float" />
          <TagBadge kind="FIXED QUOTE" label="FIXED QUOTE · 0.40 : 0.02" />
          <TagBadge kind="SERVER POLICY" label="SERVER POLICY · Rate Caps" />
        </div>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="font-manrope text-4xl font-medium tracking-tighter text-white md:text-6xl">
              Refuel a 0-gas wallet.
            </h1>
            <p className="mt-3 max-w-2xl font-sans text-base text-zinc-400">
              Complete the live Aevum flow in under 2 minutes with a throwaway browser wallet, then
              test all four cheat reverts against RefuelRouter.
            </p>
          </div>
          <a
            href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-zinc-900 px-4 py-2 font-mono text-xs text-cyan-300 transition-colors hover:border-cyan-400/40"
          >
            Router {ROUTER_ADDRESS.slice(0, 8)}...{ROUTER_ADDRESS.slice(-6)}
            <ExternalLink className="size-3.5" />
          </a>
        </div>
      </div>

      {/* Live Balance Bar (visible once wallet is created) */}
      {wallet && (
        <div className="edge edge-soft mb-8 grid gap-4 rounded-[2rem] bg-zinc-900/40 p-6 sm:grid-cols-12 sm:items-center">
          <div className="sm:col-span-6">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
              Demo Browser EOA
            </p>
            <p className="mt-1 break-all font-mono text-xs text-white">{wallet.address}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">tQDAY</p>
            <p className="mt-1 font-mono text-xl font-semibold text-cyan-300">{balances.tQDAY}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">tUSD8</p>
            <p className="mt-1 font-mono text-xl font-semibold text-white">{balances.tUSD8}</p>
          </div>
          <div className="flex justify-end sm:col-span-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-950 px-3.5 py-2 font-mono text-xs text-zinc-300 hover:border-white/25"
            >
              <RefreshCw className={`size-3 ${busy === "refresh" ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-8 flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertOctagon className="mt-0.5 size-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Selo-style 4-Step Execution Flow */}
        <div className="space-y-5 lg:col-span-7">
          <StepCard
            index={1}
            total={4}
            title="Create a demo wallet"
            state={stateOf(1)}
            summary={
              wallet ? (
                <span className="font-mono text-xs text-zinc-300">
                  {wallet.address} (started with 0 tQDAY)
                </span>
              ) : undefined
            }
          >
            <p className="mb-6 text-sm leading-relaxed text-zinc-400">
              Generates a fresh private key locally in your browser. It starts with zero native
              tQDAY and zero tUSD8.
            </p>
            <PrimaryButton onClick={handleCreateWallet}>
              Create a demo wallet
              <ArrowRight className="size-4" />
            </PrimaryButton>
          </StepCard>

          <StepCard
            index={2}
            total={4}
            title="Seed 0.50 tUSD8"
            state={stateOf(2)}
            summary={
              seedTx ? (
                <span className="flex flex-wrap items-center gap-3">
                  <span>{seedTx.detail}</span>
                  <TxLink txId={seedTx.txHash} />
                </span>
              ) : undefined
            }
          >
            <p className="mb-6 text-sm leading-relaxed text-zinc-400">
              The server sends 0.50 tUSD8 (<span className="font-mono text-cyan-300">SEEDED</span>)
              to your browser wallet. Notice your tQDAY gas balance remains{" "}
              <span className="font-mono text-white">0</span>.
            </p>
            <PrimaryButton pending={busy === "seed"} onClick={handleSeed}>
              {busy === "seed" ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Sending 0.50 tUSD8...
                </>
              ) : (
                <>
                  Seed Demo Wallet (0.50 tUSD8)
                  <ArrowRight className="size-4" />
                </>
              )}
            </PrimaryButton>
          </StepCard>

          <StepCard
            index={3}
            total={4}
            title="Sign EIP-3009 & Refuel"
            state={stateOf(3)}
            summary={
              refuelTx ? (
                <span className="flex flex-wrap items-center gap-3">
                  <span className="text-emerald-300">{refuelTx.detail}</span>
                  <TxLink txId={refuelTx.txHash} />
                </span>
              ) : undefined
            }
          >
            <p className="mb-6 text-sm leading-relaxed text-zinc-400">
              Your 0-gas wallet signs one EIP-712 ReceiveWithAuthorization for{" "}
              <span className="font-mono text-white">0.40 tUSD8</span> committing to{" "}
              <span className="font-mono text-cyan-300">minTqdayOut = 0.02 tQDAY</span>. The solver
              submits it to RefuelRouter on Aevum.
            </p>
            <PrimaryButton pending={busy === "refuel"} onClick={handleRefuel}>
              {busy === "refuel" ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Signing &amp; settling on Aevum...
                </>
              ) : (
                <>
                  Refuel (0.40 tUSD8 -&gt; 0.02 tQDAY)
                  <ArrowRight className="size-4" />
                </>
              )}
            </PrimaryButton>
          </StepCard>

          <StepCard
            index={4}
            total={4}
            title="Live settlement confirmed"
            state={stateOf(4)}
          >
            <div className="space-y-4">
              <p className="text-sm text-emerald-300">
                Your wallet now holds <span className="font-mono font-semibold">{balances.tQDAY} tQDAY</span>{" "}
                and <span className="font-mono font-semibold">{balances.tUSD8} tUSD8</span>. You can
                now test all four cheat reverts on the right or reset to try again.
              </p>
              {refuelTx && (
                <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                  <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                    Confirmed Aevum Transaction (REAL)
                  </p>
                  <TxLink txId={refuelTx.txHash} label={refuelTx.txHash} />
                </div>
              )}
              <button
                type="button"
                onClick={handleCreateWallet}
                className="text-xs uppercase tracking-wider text-zinc-400 underline underline-offset-4 hover:text-white"
              >
                Start over with a new wallet
              </button>
            </div>
          </StepCard>
        </div>

        {/* Right: Try to Cheat Panel */}
        <div className="lg:col-span-5">
          <div className="edge edge-soft sticky top-28 rounded-[2rem] bg-zinc-900/40 p-8 backdrop-blur-lg">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="size-5 text-red-400" />
                <h2 className="font-manrope text-xl font-semibold text-white">Try to cheat</h2>
              </div>
              <TagBadge kind="REAL ON-CHAIN REVERT" label="E1-E4" />
            </div>

            <p className="mb-6 text-xs leading-relaxed text-zinc-400">
              Every button simulates the attack against RefuelRouter on live Aevum RPC and links to
              the captured on-chain reverted transaction.
            </p>

            <div className="space-y-3">
              {cheatButtons.map((btn) => (
                <button
                  key={btn.mode}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => handleCheat(btn.mode)}
                  className="w-full rounded-2xl border border-white/10 bg-zinc-950/70 p-4 text-left transition-all hover:border-red-400/50 hover:bg-red-950/20 disabled:opacity-50"
                >
                  <p className="font-manrope text-sm font-semibold text-white">{btn.title}</p>
                  <p className="mt-1 text-xs text-zinc-400">{btn.desc}</p>
                </button>
              ))}
            </div>

            {cheatResult && (
              <div className="mt-6 rounded-2xl border border-red-500/30 bg-red-950/25 p-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-red-300">
                    {cheatResult.check} · {cheatResult.label}
                  </span>
                  <TagBadge kind="REAL ON-CHAIN REVERT" />
                </div>
                <p className="font-mono text-xs leading-relaxed text-red-100">
                  {cheatResult.revertReason}
                </p>
                <div className="mt-4">
                  <TxLink
                    txId={cheatResult.capturedTxHash}
                    label={`Captured revert: ${cheatResult.capturedTxHash.slice(0, 12)}...`}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
