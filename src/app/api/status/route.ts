import { NextResponse } from "next/server";
import { formatEther, formatUnits, parseEther, type Address } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import {
  AEVUM_CHAIN_ID,
  QUOTE_MIN_TQDAY_OUT,
  ROUTER_ADDRESS,
  SEED_TUSD8_AMOUNT,
  SOLVER_FALLBACK_ADDRESS,
  TUSD8_ADDRESS,
  addressUrl,
  getPublicClient,
  tusd8Abi,
  txUrl,
} from "@/lib/chain";
import { isSharedStoreConfigured } from "@/lib/policy";

export const dynamic = "force-dynamic";

const FIRST_PROOF_TX = "0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717";

function getSolverAddress(): Address {
  const key = process.env.SOLVER_PRIVATE_KEY;
  if (key && key.startsWith("0x")) {
    return privateKeyToAccount(key as `0x${string}`).address;
  }
  return SOLVER_FALLBACK_ADDRESS;
}

export async function GET() {
  try {
    const publicClient = getPublicClient();
    const solverAddress = getSolverAddress();

    const [solverTusd8Raw, solverTqdayWei] = await Promise.all([
      publicClient.readContract({
        address: TUSD8_ADDRESS,
        abi: tusd8Abi,
        functionName: "balanceOf",
        args: [solverAddress],
      }),
      publicClient.getBalance({ address: solverAddress }),
    ]);

    const seedingPaused = solverTusd8Raw < SEED_TUSD8_AMOUNT;
    const refuelPaused = solverTqdayWei < QUOTE_MIN_TQDAY_OUT + parseEther("0.01");

    return NextResponse.json({
      chainId: AEVUM_CHAIN_ID,
      routerAddress: ROUTER_ADDRESS,
      solverAddress,
      solverExplorerUrl: addressUrl(solverAddress),
      solverTusd8Raw: solverTusd8Raw.toString(),
      solverTusd8: formatUnits(solverTusd8Raw, 6),
      solverTqdayWei: solverTqdayWei.toString(),
      solverTqday: formatEther(solverTqdayWei),
      seedAmount: formatUnits(SEED_TUSD8_AMOUNT, 6),
      seedingPaused,
      refuelPaused,
      sharedStoreConfigured: isSharedStoreConfigured(),
      recordedRunUrl: txUrl(FIRST_PROOF_TX),
      proofLinks: {
        firstProof: txUrl(FIRST_PROOF_TX),
        E1: txUrl("0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674"),
        E2: txUrl("0x7eb11d899cfc3ebb71f9a79164ce2f85f7cbf029753a27373200bb00f0962c19"),
        E3: txUrl("0x84a5755a6184bafa32220d4d844d0a48949dfa964b5318b33af9fddff5ece565"),
        E4: txUrl("0x46453b0affea655f8341e7f7e77089aeee6ff4d3fae2beaa531ff22948002f93"),
        E5: txUrl("0xe5c4641500f41bb00c84e31bb2ee044febe6eb27f43b10e26cf034f438fa54ef"),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to read solver status";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
