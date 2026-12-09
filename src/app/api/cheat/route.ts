import { NextResponse } from "next/server";
import {
  decodeErrorResult,
  encodeFunctionData,
  isAddress,
  isHex,
  keccak256,
  parseEther,
  toHex,
  type Address,
  type Hex,
} from "viem";
import {
  AEVUM_RPC_URL,
  QUOTE_MIN_TQDAY_OUT,
  QUOTE_TUSD8_IN,
  ROUTER_ADDRESS,
  routerAbi,
  txUrl,
} from "@/lib/chain";

export const dynamic = "force-dynamic";

const CAPTURED_REVERTS = {
  underpay: {
    check: "E1",
    label: "Solver underpays",
    capturedTxHash: "0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674",
  },
  replay: {
    check: "E2",
    label: "Replay used authorization",
    capturedTxHash: "0x7eb11d899cfc3ebb71f9a79164ce2f85f7cbf029753a27373200bb00f0962c19",
  },
  expired: {
    check: "E3",
    label: "Expired authorization",
    capturedTxHash: "0x84a5755a6184bafa32220d4d844d0a48949dfa964b5318b33af9fddff5ece565",
  },
  tampered: {
    check: "E4",
    label: "Tampered minimum / amount",
    capturedTxHash: "0x46453b0affea655f8341e7f7e77089aeee6ff4d3fae2beaa531ff22948002f93",
  },
} as const;

type CheatMode = keyof typeof CAPTURED_REVERTS;

const decodeAbi = [
  ...routerAbi,
  { type: "error", name: "Error", inputs: [{ name: "message", type: "string" }] },
  { type: "error", name: "Panic", inputs: [{ name: "code", type: "uint256" }] },
] as const;

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const mode = body?.mode as CheatMode | undefined;
    const payload = body?.payload;

    if (!mode || !(mode in CAPTURED_REVERTS)) {
      return NextResponse.json({ error: "Invalid cheat mode" }, { status: 400 });
    }

    const meta = CAPTURED_REVERTS[mode];

    const hasPayload =
      payload &&
      isAddress(payload.user) &&
      isHex(payload.salt) &&
      isHex(payload.r) &&
      isHex(payload.s) &&
      typeof payload.v === "number";

    const user: Address = hasPayload
      ? payload.user
      : "0x44b8121A1EdFF34439f8415E8715801CeDE48685";
    const tusd8In = hasPayload ? BigInt(payload.tusd8In) : QUOTE_TUSD8_IN;
    const minOut = hasPayload ? BigInt(payload.minTqdayOut) : QUOTE_MIN_TQDAY_OUT;
    const validAfter = hasPayload ? BigInt(payload.validAfter) : 0n;
    const validBefore = hasPayload
      ? BigInt(payload.validBefore)
      : BigInt(Math.floor(Date.now() / 1000) + 900);
    const salt: Hex = hasPayload ? payload.salt : keccak256(toHex("cheat-probe"));
    const v: number = hasPayload ? payload.v : 27;
    const r: Hex = hasPayload ? payload.r : keccak256(toHex("cheat-r"));
    const s: Hex = hasPayload ? payload.s : keccak256(toHex("cheat-s"));

    let callValue = minOut;
    let callMinOut = minOut;
    let callValidBefore = validBefore;

    if (mode === "underpay") {
      callValue = parseEther("0.01");
    } else if (mode === "expired") {
      callValidBefore = 1n;
    } else if (mode === "tampered") {
      callMinOut = parseEther("0.01");
      callValue = parseEther("0.01");
    }

    const calldata = encodeFunctionData({
      abi: routerAbi,
      functionName: "refuel",
      args: [user, tusd8In, callMinOut, validAfter, callValidBefore, salt, v, r, s],
    });

    const rpcRes = (await fetch(AEVUM_RPC_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_call",
        params: [
          {
            from: "0x56504017868470e9F67F4ff47f1D8D6574431834",
            to: ROUTER_ADDRESS,
            data: calldata,
            value: "0x" + callValue.toString(16),
          },
          "latest",
        ],
      }),
    }).then((res) => res.json())) as {
      result?: string;
      error?: { message?: string; data?: string };
    };

    if (!rpcRes.error) {
      return NextResponse.json({
        tag: "REAL ON-CHAIN REVERT",
        mode,
        check: meta.check,
        label: meta.label,
        reverted: false,
        revertReason: "Did not revert (unexpected)",
        capturedTxHash: meta.capturedTxHash,
        capturedExplorerUrl: txUrl(meta.capturedTxHash),
      });
    }

    let revertReason = rpcRes.error.message || "Execution reverted";
    const hexData = rpcRes.error.data;
    if (typeof hexData === "string" && hexData.startsWith("0x") && hexData.length >= 10) {
      try {
        const decoded = decodeErrorResult({ abi: decodeAbi, data: hexData as Hex });
        revertReason = `${decoded.errorName}(${(decoded.args || []).map(String).join(", ")})`;
      } catch {
        revertReason = `${revertReason} (${hexData})`;
      }
    }

    return NextResponse.json({
      tag: "REAL ON-CHAIN REVERT",
      mode,
      check: meta.check,
      label: meta.label,
      reverted: true,
      revertReason,
      capturedTxHash: meta.capturedTxHash,
      capturedExplorerUrl: txUrl(meta.capturedTxHash),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Cheat check failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
