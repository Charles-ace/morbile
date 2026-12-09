"use client";

import { useCallback, useState } from "react";
import {
  AlertOctagon,
  CheckCircle2,
  Droplets,
  ExternalLink,
  Fuel,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import { keccak256, toHex, type Address, type Hex } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { TagBadge } from "@/components/ui/TagBadge";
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

  const fetchBalances = useCallback(async (addr: Address) => {
    const res = await fetch(`/api/balances?address=${addr}`);
    if (res.ok) {
      const data = await res.json();
      setBalances({ tQDAY: data.tQDAY, tUSD8: data.tUSD8 });
    }
  }, []);

  const handleCreateWallet = async () => {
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
      if (!res.ok) {
        throw new Error(data.error || "Seed request failed");
      }
      setSeedTx({
        txHash: data.txHash,
        explorerUrl: data.explorerUrl,
        detail: "Seeded 0.50 tUSD8 to demo wallet (0 tQDAY still held).",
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
      if (!quoteRes.ok) {
        throw new Error(quote.error || "Failed to fetch quote");
      }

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
      if (!refuelRes.ok) {
        throw new Error(data.error || "Refuel failed");
      }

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
      if (!res.ok) {
        throw new Error(data.error || "Cheat simulation failed");
      }
      setCheatResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cheat check failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-7xl px-4 pb-24 pt-32">
      {/* Execution Honesty Banner */}
      <div className="enter edge edge-soft mb-10 flex flex-col justify-between gap-4 rounded-3xl bg-zinc-950/90 p-6 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <TagBadge kind="REAL" label="REAL · Aevum Chain 44005" />
            <TagBadge kind="SEEDED" label="SEEDED · Demo Wallet Float" />
            <TagBadge kind="FIXED QUOTE" label="FIXED QUOTE · 0.40 tUSD8 = 0.02 tQDAY" />
            <TagBadge kind="SERVER POLICY" label="SERVER POLICY · Rate & Float Guards" />
          </div>
          <h1 className="font-manrope text-3xl font-medium tracking-tight text-white md:text-4xl">
            Morbile Refuel Console
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Verify zero-gas EOA refueling end-to-end on Aevum Testnet with a throwaway browser wallet.
          </p>
        </div>
        <a
          href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 font-mono text-xs text-cyan-300 transition-colors hover:border-cyan-400/40"
        >
          Router {ROUTER_ADDRESS.slice(0, 8)}...{ROUTER_ADDRESS.slice(-6)}
          <ExternalLink className="size-3.5" />
        </a>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertOctagon className="mt-0.5 size-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Column: 3-Step Judge Path */}
        <div className="space-y-6 lg:col-span-7">
          {/* Step 1: Create Demo Wallet */}
          <div className="edge edge-bright rounded-3xl bg-zinc-950/90 p-6 md:p-8">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
                  <Wallet className="size-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    Step 1
                  </p>
                  <h2 className="font-manrope text-lg font-semibold text-white">
                    Create a throwaway browser wallet
                  </h2>
                </div>
              </div>
              {wallet && (
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={busy !== null}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 font-mono text-[11px] text-zinc-300 hover:border-white/25"
                >
                  <RefreshCw className={`size-3 ${busy === "refresh" ? "animate-spin" : ""}`} />
                  Refresh
                </button>
              )}
            </div>

            {!wallet ? (
              <button
                type="button"
                onClick={handleCreateWallet}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-cyan-400 px-6 py-4 font-manrope text-sm font-semibold text-black transition-colors hover:bg-cyan-300"
              >
                <KeyRound className="size-4" />
                Create a demo wallet
              </button>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-white/10 bg-black/70 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    Browser EOA Address
                  </p>
                  <p className="tabular-mono mt-1 break-all font-mono text-xs text-white">
                    {wallet.address}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-white/10 bg-black/70 p-4">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                      Native Gas (tQDAY)
                    </p>
                    <p className="tabular-mono mt-1 font-mono text-2xl font-semibold text-cyan-300">
                      {balances.tQDAY}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/70 p-4">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                      Stablecoin (tUSD8)
                    </p>
                    <p className="tabular-mono mt-1 font-mono text-2xl font-semibold text-white">
                      {balances.tUSD8}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Seed 0.50 tUSD8 */}
          <div className="edge edge-soft rounded-3xl bg-zinc-950/90 p-6 md:p-8">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-300">
                  <Droplets className="size-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    Step 2
                  </p>
                  <h2 className="font-manrope text-lg font-semibold text-white">
                    Seed 0.50 tUSD8 (0 tQDAY still held)
                  </h2>
                </div>
              </div>
              <TagBadge kind="SEEDED" />
            </div>

            <button
              type="button"
              disabled={!wallet || busy !== null || Boolean(seedTx)}
              onClick={handleSeed}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-cyan-400/40 bg-cyan-500/15 px-6 py-3.5 font-manrope text-sm font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 disabled:opacity-40"
            >
              {busy === "seed" ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Sending 0.50 tUSD8 on Aevum...
                </>
              ) : seedTx ? (
                <>
                  <CheckCircle2 className="size-4 text-emerald-400" />
                  Seeded 0.50 tUSD8
                </>
              ) : (
                "Seed Demo Wallet (0.50 tUSD8)"
              )}
            </button>

            {seedTx && (
              <div className="mt-4 flex flex-col justify-between gap-2 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 text-xs sm:flex-row sm:items-center">
                <span className="text-emerald-200">{seedTx.detail}</span>
                <a
                  href={seedTx.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 font-mono text-cyan-300 hover:text-cyan-200"
                >
                  {seedTx.txHash.slice(0, 10)}...{seedTx.txHash.slice(-6)}
                  <ExternalLink className="size-3" />
                </a>
              </div>
            )}
          </div>

          {/* Step 3: Sign & Refuel */}
          <div className="edge edge-soft rounded-3xl bg-zinc-950/90 p-6 md:p-8">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                  <Fuel className="size-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    Step 3
                  </p>
                  <h2 className="font-manrope text-lg font-semibold text-white">
                    Sign 1 EIP-3009 message &amp; Refuel
                  </h2>
                </div>
              </div>
              <TagBadge kind="REAL" />
            </div>

            <p className="mb-5 text-xs leading-relaxed text-zinc-400">
              Your 0-gas browser wallet signs one EIP-712 ReceiveWithAuthorization for{" "}
              <span className="font-mono text-white">0.40 tUSD8</span> committing to{" "}
              <span className="font-mono text-cyan-300">minTqdayOut = 0.02 tQDAY</span>. The solver
              submits it to RefuelRouter on Aevum.
            </p>

            <button
              type="button"
              disabled={!wallet || Number(balances.tUSD8) < 0.4 || busy !== null}
              onClick={handleRefuel}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 font-manrope text-sm font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-40"
            >
              {busy === "refuel" ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Signing &amp; submitting on Aevum...
                </>
              ) : (
                <>
                  <Fuel className="size-4" />
                  Refuel (0.40 tUSD8 &rarr; 0.02 tQDAY)
                </>
              )}
            </button>

            {refuelTx && (
              <div className="mt-4 space-y-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-200">{refuelTx.detail}</span>
                  <TagBadge kind="REAL" label="CONFIRMED ON AEVUM" />
                </div>
                <a
                  href={refuelTx.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tabular-mono inline-flex items-center gap-1.5 font-mono text-cyan-300 hover:text-cyan-200"
                >
                  Tx {refuelTx.txHash}
                  <ExternalLink className="size-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Try to Cheat Panel */}
        <div className="lg:col-span-5">
          <div className="edge edge-soft sticky top-28 rounded-3xl bg-zinc-950/90 p-6 md:p-8">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="size-5 text-rose-400" />
                <h2 className="font-manrope text-xl font-semibold text-white">Try to cheat</h2>
              </div>
              <TagBadge kind="REAL ON-CHAIN REVERT" label="E1-E4" />
            </div>

            <p className="mb-6 text-xs leading-relaxed text-zinc-400">
              Test all four protocol guarantees directly against the live RefuelRouter on Aevum RPC
              and inspect the captured reverted transactions on Blockscout.
            </p>

            <div className="space-y-3">
              {cheatButtons.map((btn) => (
                <button
                  key={btn.mode}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => handleCheat(btn.mode)}
                  className="w-full rounded-2xl border border-white/10 bg-black/70 p-4 text-left transition-all hover:border-rose-400/50 hover:bg-rose-950/20 disabled:opacity-50"
                >
                  <p className="font-manrope text-sm font-semibold text-white">{btn.title}</p>
                  <p className="mt-1 text-xs text-zinc-400">{btn.desc}</p>
                </button>
              ))}
            </div>

            {cheatResult && (
              <div className="mt-6 rounded-2xl border border-rose-500/30 bg-rose-950/25 p-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-rose-300">
                    {cheatResult.check} · {cheatResult.label}
                  </span>
                  <TagBadge kind="REAL ON-CHAIN REVERT" />
                </div>
                <p className="font-mono text-xs leading-relaxed text-rose-100">
                  {cheatResult.revertReason}
                </p>
                <a
                  href={cheatResult.capturedExplorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tabular-mono mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-cyan-300 hover:text-cyan-200"
                >
                  Captured revert tx: {cheatResult.capturedTxHash.slice(0, 12)}...
                  <ExternalLink className="size-3.5" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
