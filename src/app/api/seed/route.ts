import { NextResponse } from "next/server";
import { formatUnits, isAddress, type Address } from "viem";
import {
  gasParams,
  getPublicClient,
  getSolverClient,
  SEED_TUSD8_AMOUNT,
  TUSD8_ADDRESS,
  tusd8Abi,
  txUrl,
} from "@/lib/chain";
import { getClientIp, releaseSeedSlot, reserveSeedSlot, type SeedReservation } from "@/lib/policy";

export const dynamic = "force-dynamic";

const FIRST_PROOF_URL = txUrl("0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717");

// Serialize nonce usage within a single Node process so concurrent seeds don't collide on RPC nonce
let seedQueue: Promise<unknown> = Promise.resolve();

export async function POST(req: Request) {
  let reservation: SeedReservation | null = null;
  try {
    const body = await req.json().catch(() => ({}));
    const address = body?.address as string | undefined;

    if (!address || !isAddress(address)) {
      return NextResponse.json({ error: "Valid EVM address is required" }, { status: 400 });
    }

    const ip = getClientIp(req);
    const reserved = await reserveSeedSlot(address, ip, SEED_TUSD8_AMOUNT);
    if (!reserved.ok) {
      return NextResponse.json({ error: reserved.reason, tag: "SERVER POLICY" }, { status: 429 });
    }
    reservation = reserved.reservation;

    const publicClient = getPublicClient();
    const currentBal = await publicClient.readContract({
      address: TUSD8_ADDRESS,
      abi: tusd8Abi,
      functionName: "balanceOf",
      args: [address as Address],
    });

    if (currentBal >= SEED_TUSD8_AMOUNT) {
      await releaseSeedSlot(reservation);
      reservation = null;
      return NextResponse.json(
        {
          error: `SERVER POLICY: Wallet already holds ${formatUnits(currentBal, 6)} tUSD8.`,
          tag: "SERVER POLICY",
        },
        { status: 400 }
      );
    }

    const { account, walletClient } = getSolverClient();
    const solverTusd8 = await publicClient.readContract({
      address: TUSD8_ADDRESS,
      abi: tusd8Abi,
      functionName: "balanceOf",
      args: [account.address],
    });

    if (solverTusd8 < SEED_TUSD8_AMOUNT) {
      await releaseSeedSlot(reservation);
      reservation = null;
      return NextResponse.json(
        {
          error: `SERVER POLICY: Demo seeding paused. Solver tUSD8 float is ${formatUnits(solverTusd8, 6)} (below 0.40 tUSD8). Users who already hold tUSD8 can still refuel directly.`,
          tag: "SERVER POLICY",
          paused: true,
          solverTusd8: formatUnits(solverTusd8, 6),
          recordedRunUrl: FIRST_PROOF_URL,
        },
        { status: 503 }
      );
    }

    // Queue write sequentially in-process so concurrent allowed seeds get clean sequential nonces
    const runWrite = seedQueue.then(async () => {
      const hash = await walletClient.writeContract({
        address: TUSD8_ADDRESS,
        abi: tusd8Abi,
        functionName: "transfer",
        args: [address as Address, SEED_TUSD8_AMOUNT],
        ...gasParams,
      });
      const receipt = await publicClient.waitForTransactionReceipt({ hash });
      return { hash, receipt };
    });
    seedQueue = runWrite.catch(() => undefined);

    const { hash, receipt } = await runWrite;
    if (receipt.status !== "success") {
      await releaseSeedSlot(reservation);
      reservation = null;
      return NextResponse.json({ error: "Seed transaction reverted on chain", txHash: hash }, { status: 500 });
    }

    return NextResponse.json({
      tag: "SEEDED",
      txHash: hash,
      explorerUrl: txUrl(hash),
      amount: formatUnits(SEED_TUSD8_AMOUNT, 6),
      address,
    });
  } catch (err) {
    if (reservation) {
      await releaseSeedSlot(reservation).catch(() => undefined);
    }
    const raw = err instanceof Error ? err.message : "Seed failed";
    const concise = raw.startsWith("Redis")
      ? "SERVER POLICY: Temporary store error, please retry."
      : raw.split("\n")[0].slice(0, 160);
    return NextResponse.json({ error: concise }, { status: 500 });
  }
}
