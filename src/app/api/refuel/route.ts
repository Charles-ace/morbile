import { NextResponse } from "next/server";
import { formatEther, formatUnits, isAddress, isHex, parseEther, type Address, type Hex } from "viem";
import {
  gasParams,
  getPublicClient,
  getSolverClient,
  QUOTE_MIN_TQDAY_OUT,
  QUOTE_TUSD8_IN,
  ROUTER_ADDRESS,
  routerAbi,
  txUrl,
} from "@/lib/chain";
import { checkAndRecordRefuel } from "@/lib/policy";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      user,
      tusd8In,
      minTqdayOut,
      validAfter,
      validBefore,
      salt,
      v,
      r,
      s,
    } = body || {};

    if (!user || !isAddress(user)) {
      return NextResponse.json({ error: "Invalid user address" }, { status: 400 });
    }
    if (!isHex(salt) || !isHex(r) || !isHex(s) || typeof v !== "number") {
      return NextResponse.json({ error: "Invalid EIP-3009 signature fields" }, { status: 400 });
    }

    const tusd8InBig = BigInt(tusd8In);
    const minOutBig = BigInt(minTqdayOut);
    const validAfterBig = BigInt(validAfter);
    const validBeforeBig = BigInt(validBefore);

    if (tusd8InBig !== QUOTE_TUSD8_IN || minOutBig !== QUOTE_MIN_TQDAY_OUT) {
      return NextResponse.json(
        {
          error: "SERVER POLICY: Quote mismatch. Expected 0.40 tUSD8 for 0.02 tQDAY.",
          tag: "FIXED QUOTE",
        },
        { status: 400 }
      );
    }

    let policy: { ok: true } | { ok: false; reason: string };
    try {
      policy = await checkAndRecordRefuel(user);
    } catch {
      return NextResponse.json(
        {
          error: "SERVER POLICY: Temporary store error, please retry.",
          tag: "SERVER POLICY",
        },
        { status: 503 }
      );
    }
    if (!policy.ok) {
      return NextResponse.json({ error: policy.reason, tag: "SERVER POLICY" }, { status: 429 });
    }

    const publicClient = getPublicClient();
    const { account, walletClient } = getSolverClient();

    // Solver float guard (SERVER POLICY)
    const solverNative = await publicClient.getBalance({ address: account.address });
    if (solverNative < minOutBig + parseEther("0.01")) {
      return NextResponse.json(
        {
          error: "SERVER POLICY: Solver tQDAY float guard triggered (low float).",
          tag: "SERVER POLICY",
        },
        { status: 503 }
      );
    }

    // Simulate on live Aevum RPC before sending
    await publicClient.simulateContract({
      address: ROUTER_ADDRESS,
      abi: routerAbi,
      functionName: "refuel",
      args: [
        user as Address,
        tusd8InBig,
        minOutBig,
        validAfterBig,
        validBeforeBig,
        salt as Hex,
        v,
        r as Hex,
        s as Hex,
      ],
      value: minOutBig,
      account: account.address,
    });

    const hash = await walletClient.writeContract({
      address: ROUTER_ADDRESS,
      abi: routerAbi,
      functionName: "refuel",
      args: [
        user as Address,
        tusd8InBig,
        minOutBig,
        validAfterBig,
        validBeforeBig,
        salt as Hex,
        v,
        r as Hex,
        s as Hex,
      ],
      value: minOutBig,
      gas: 250000n,
      ...gasParams,
    });

    const receipt = await publicClient.waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") {
      return NextResponse.json(
        { error: "Refuel transaction reverted on chain", txHash: hash, explorerUrl: txUrl(hash) },
        { status: 400 }
      );
    }

    return NextResponse.json({
      tag: "REAL",
      txHash: hash,
      explorerUrl: txUrl(hash),
      status: receipt.status,
      gasUsed: receipt.gasUsed.toString(),
      tusd8Paid: formatUnits(tusd8InBig, 6),
      tqdayDelivered: formatEther(minOutBig),
      solver: account.address,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Refuel failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
