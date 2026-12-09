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
import { checkSeedPolicy, getClientIp, recordSeed } from "@/lib/policy";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const address = body?.address as string | undefined;

    if (!address || !isAddress(address)) {
      return NextResponse.json({ error: "Valid EVM address is required" }, { status: 400 });
    }

    const ip = getClientIp(req);
    const policy = checkSeedPolicy(address, ip, SEED_TUSD8_AMOUNT);
    if (!policy.ok) {
      return NextResponse.json({ error: policy.reason, tag: "SERVER POLICY" }, { status: 429 });
    }

    const publicClient = getPublicClient();
    const currentBal = await publicClient.readContract({
      address: TUSD8_ADDRESS,
      abi: tusd8Abi,
      functionName: "balanceOf",
      args: [address as Address],
    });

    if (currentBal >= SEED_TUSD8_AMOUNT) {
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
      return NextResponse.json(
        { error: "SERVER POLICY: Solver tUSD8 float is temporarily depleted.", tag: "SERVER POLICY" },
        { status: 503 }
      );
    }

    const hash = await walletClient.writeContract({
      address: TUSD8_ADDRESS,
      abi: tusd8Abi,
      functionName: "transfer",
      args: [address as Address, SEED_TUSD8_AMOUNT],
      ...gasParams,
    });

    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") {
      return NextResponse.json({ error: "Seed transaction reverted on chain", txHash: hash }, { status: 500 });
    }

    recordSeed(address, ip, SEED_TUSD8_AMOUNT);

    return NextResponse.json({
      tag: "SEEDED",
      txHash: hash,
      explorerUrl: txUrl(hash),
      amount: "0.50",
      address,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Seed failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
