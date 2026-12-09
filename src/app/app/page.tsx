"use client";

import { useCallback, useEffect, useState } from "react";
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

interface SolverStatus {
  solverAddress: string;
  solverTusd8: string;
  solverTqday: string;
  seedAmount: string;
  seedingPaused: boolean;
  refuelPaused: boolean;
  sharedStoreConfigured: boolean;
  recordedRunUrl: string;
  proofLinks: Record<string, string>;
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
  const [status, setStatus] = useState<SolverStatus | null>(null);
  const [seedTx, setSeedTx] = useState<TxResult | null>(null);
  const [refuelTx, setRefuelTx] = useState<TxResult | null>(null);
  const [lastPayload, setLastPayload] = useState<SignedAuthPayload | null>(null);
  const [cheatResult, setCheatResult] = useState<CheatResult | null>(null);

  const [busy, setBusy] = useState<"seed" | "refuel" | "refresh" | "cheat" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    const res = await fetch("/api/status");
    if (res.ok) {
      setStatus((await res.json()) as SolverStatus);
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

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
      await Promise.all([fetchBalances(wallet.address), fetchStatus()]);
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
        detail: "Seeded 0.40 tUSD8 (0 tQDAY still held).",
      });
      await Promise.all([fetchBalances(wallet.address), fetchStatus()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Seed failed");
      await fetchStatus();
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
      await Promise.all([fetchBalances(wallet.address), fetchStatus()]);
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

  const canRefuel = Boolean(wallet) && Number(balances.tUSD8) >= 0.4 && busy === null;

  return (
    <div className="mx-auto min-h-screen w-full max-w-7xl px-4 pb-24 pt-10 sm:px-6 sm:pt-14">
      {/* Console Header */}
      <div className="mb-8 border-b border-white/10 pb-8">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <TagBadge kind="REAL" label="REAL · Aevum 44005" />
          <TagBadge kind="SEEDED" label="SEEDED · 0.40 tUSD8 Float" />
          <TagBadge kind="FIXED QUOTE" label="FIXED QUOTE · 0.40 : 0.02" />
          <TagBadge kind="SERVER POLICY" label="SERVER POLICY · Rate Caps" />
        </div>

        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="font-manrope text-3xl font-semibold tracking-tighter text-white sm:text-5xl">
              Refuel Console
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-zinc-400 sm:text-base">
              Create a 0-gas browser wallet, seed 0.40 tUSD8, sign one EIP-3009 message to receive
              0.02 tQDAY, and test all four cheat reverts live on Aevum.
            </p>
          </div>
          <a
            href={addressUrl(ROUTER_ADDRESS) + "?tab=contract"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-zinc-950 px-4 py-2.5 font-mono text-xs text-cyan-300 transition-colors hover:border-cyan-400/40"
          >
            Router {ROUTER_ADDRESS.slice(0, 8)}...{ROUTER_ADDRESS.slice(-6)}
            <ExternalLink className="size-3.5" />
          </a>
        </div>

        {/* Live Float Status Strip (/api/status) */}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-white/10 bg-zinc-950/90 px-4 py-3 font-mono text-xs text-zinc-300">
          {status ? (
            <>
              <span className="inline-flex items-center gap-2">
                <span
                  className={`size-2 rounded-full ${
                    status.seedingPaused ? "bg-amber-400" : "bg-emerald-400"
                  }`}
                />
                <span>
                  Solver float: <strong className="text-white">{status.solverTusd8} tUSD8</strong>{" "}
                  · <strong className="text-cyan-300">{status.solverTqday.slice(0, 8)} tQDAY</strong>
                </span>
              </span>
              <span className="hidden text-zinc-700 sm:inline">|</span>
              <span>
                Seed: <strong className="text-white">{status.seedAmount} tUSD8</strong>{" "}
                ({status.seedingPaused ? "paused" : "active"})
              </span>
              <span className="hidden text-zinc-700 sm:inline">|</span>
              <span className="text-zinc-400">
                Store: {status.sharedStoreConfigured ? "Shared KV" : "Local fallback"}
              </span>
            </>
          ) : (
            <span className="text-zinc-500">Reading live solver float from Aevum...</span>
          )}
        </div>
      </div>

      {/* Paused Seeding Banner */}
      {status?.seedingPaused && (
        <div className="mb-8 rounded-2xl border border-amber-500/30 bg-amber-950/20 p-5 text-sm text-amber-100">
          <p className="font-manrope text-base font-semibold text-amber-200">
            Demo seeding paused (solver tUSD8 float is {status.solverTusd8}, below 0.40 tUSD8)
          </p>
          <p className="mt-1 text-xs leading-relaxed text-amber-200/80">
            RefuelRouter keeps working normally for anyone who already holds tUSD8. Inspect the
            recorded live run and captured E1-E4 reverts on Blockscout:
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5 font-mono text-xs">
            <a
              href={status.recordedRunUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-1.5 text-amber-200 hover:bg-amber-500/20"
            >
              Recorded Refuel Run
              <ExternalLink className="size-3" />
            </a>
            {Object.entries(status.proofLinks).map(([key, url]) => (
              <a
                key={key}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-zinc-900 px-3 py-1.5 text-cyan-300 hover:border-cyan-400/40"
              >
                {key}
                <ExternalLink className="size-3" />
              </a>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="mb-8 flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertOctagon className="mt-0.5 size-4 shrink-0 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Two-Column Cockpit */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Cockpit: Wallet + Seed + Refuel */}
        <div className="space-y-6 lg:col-span-7">
          {/* Panel 1: Browser EOA */}
          <section className="edge edge-bright rounded-3xl bg-zinc-950/90 p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-300">
                  <Wallet className="size-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    01 · Browser EOA
                  </p>
                  <h2 className="font-manrope text-lg font-semibold text-white">
                    {wallet ? "Throwaway 0-gas wallet ready" : "Generate a 0-gas demo wallet"}
                  </h2>
                </div>
              </div>
              {wallet && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={busy !== null}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-black px-3 py-1.5 font-mono text-xs text-zinc-300 hover:border-white/25"
                  >
                    <RefreshCw className={`size-3 ${busy === "refresh" ? "animate-spin" : ""}`} />
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateWallet}
                    disabled={busy !== null}
                    className="rounded-xl border border-white/10 bg-black px-3 py-1.5 font-mono text-xs text-zinc-400 hover:text-white"
                  >
                    New wallet
                  </button>
                </div>
              )}
            </div>

            {!wallet ? (
              <button
                type="button"
                onClick={handleCreateWallet}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3.5 font-manrope text-sm font-semibold text-black transition-colors hover:bg-cyan-300"
              >
                <KeyRound className="size-4" />
                Create a demo wallet
              </button>
            ) : (
              <div className="space-y-4">
                <div className="rounded-2xl border border-white/10 bg-black/75 p-4">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    Address
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-white">{wallet.address}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-white/10 bg-black/75 p-4">
                    <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                      Native Gas (tQDAY)
                    </p>
                    <p className="tabular-mono mt-1 font-mono text-2xl font-semibold text-cyan-300">
                      {balances.tQDAY}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/75 p-4">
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
          </section>

          {/* Panel 2 & 3: Action Grid (Seed + Refuel both visible) */}
          <div className="grid gap-6 sm:grid-cols-2">
            {/* Seed 0.40 tUSD8 */}
            <section className="edge edge-soft flex flex-col justify-between rounded-3xl bg-zinc-950/90 p-6">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    02 · Fund Demo
                  </span>
                  <TagBadge kind="SEEDED" />
                </div>
                <h2 className="font-manrope text-lg font-semibold text-white">Seed 0.40 tUSD8</h2>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Sends exact quote amount (0.40 tUSD8) while tQDAY gas stays at 0.
                </p>
              </div>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  disabled={!wallet || busy !== null || Boolean(seedTx) || Boolean(status?.seedingPaused)}
                  onClick={handleSeed}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-4 py-3 font-manrope text-xs font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/25 disabled:opacity-40"
                >
                  {busy === "seed" ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Seeding 0.40 tUSD8...
                    </>
                  ) : seedTx ? (
                    <>
                      <CheckCircle2 className="size-4 text-emerald-400" />
                      Seeded 0.40 tUSD8
                    </>
                  ) : (
                    <>
                      <Droplets className="size-4" />
                      Seed Demo Wallet (0.40 tUSD8)
                    </>
                  )}
                </button>

                {seedTx && (
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 text-xs">
                    <p className="mb-1 text-emerald-200">{seedTx.detail}</p>
                    <TxLink txId={seedTx.txHash} />
                  </div>
                )}
              </div>
            </section>

            {/* Sign & Refuel */}
            <section className="edge edge-soft flex flex-col justify-between rounded-3xl bg-zinc-950/90 p-6">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    03 · Atomic Swap
                  </span>
                  <TagBadge kind="REAL" />
                </div>
                <h2 className="font-manrope text-lg font-semibold text-white">Sign &amp; Refuel</h2>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                  Signs 1 off-chain EIP-3009 message for 0.40 tUSD8 and receives 0.02 tQDAY.
                </p>
              </div>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  disabled={!canRefuel}
                  onClick={handleRefuel}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 font-manrope text-xs font-semibold text-black transition-colors hover:bg-zinc-200 disabled:opacity-40"
                >
                  {busy === "refuel" ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Settling on Aevum...
                    </>
                  ) : (
                    <>
                      <Fuel className="size-4" />
                      Refuel (0.40 tUSD8 -&gt; 0.02 tQDAY)
                    </>
                  )}
                </button>

                {refuelTx && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
                    <p className="mb-1 font-medium text-emerald-200">{refuelTx.detail}</p>
                    <TxLink txId={refuelTx.txHash} />
                  </div>
                )}
              </div>
            </section>
          </div>

          {refuelTx && (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 text-sm">
              <p className="font-medium text-emerald-200">
                Your wallet now holds{" "}
                <span className="font-mono font-semibold">{balances.tQDAY} tQDAY</span> and{" "}
                <span className="font-mono font-semibold">{balances.tUSD8} tUSD8</span>.
              </p>
              <div className="mt-2 break-all">
                <TxLink txId={refuelTx.txHash} label={refuelTx.txHash} />
              </div>
            </div>
          )}
        </div>

        {/* Right Cockpit: Adversarial Revert Lab */}
        <div className="lg:col-span-5">
          <section className="edge edge-soft rounded-3xl bg-zinc-950/90 p-6 lg:sticky lg:top-24">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="size-5 text-red-400" />
                <h2 className="font-manrope text-xl font-semibold text-white">Try to cheat</h2>
              </div>
              <TagBadge kind="REAL ON-CHAIN REVERT" label="E1-E4" />
            </div>

            <p className="mb-5 text-xs leading-relaxed text-zinc-400">
              Each button calls RefuelRouter via eth_call on Aevum RPC, decodes the EVM revert
              reason, and links to the captured on-chain reverted transaction.
            </p>

            <div className="space-y-2.5">
              {cheatButtons.map((btn) => (
                <button
                  key={btn.mode}
                  type="button"
                  disabled={busy !== null}
                  onClick={() => handleCheat(btn.mode)}
                  className="w-full rounded-2xl border border-white/10 bg-black/75 p-4 text-left transition-all hover:border-red-400/50 hover:bg-red-950/20 disabled:opacity-50"
                >
                  <p className="font-manrope text-sm font-semibold text-white">{btn.title}</p>
                  <p className="mt-1 text-xs text-zinc-400">{btn.desc}</p>
                </button>
              ))}
            </div>

            {cheatResult && (
              <div className="mt-5 rounded-2xl border border-red-500/30 bg-red-950/25 p-5">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-red-300">
                    {cheatResult.check} · {cheatResult.label}
                  </span>
                  <TagBadge kind="REAL ON-CHAIN REVERT" />
                </div>
                <p className="break-words font-mono text-xs leading-relaxed text-red-100">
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
          </section>
        </div>
      </div>
    </div>
  );
}
