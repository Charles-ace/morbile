import { NextResponse } from "next/server";
import {
  AEVUM_CHAIN_ID,
  QUOTE_MIN_TQDAY_OUT,
  QUOTE_TUSD8_IN,
  ROUTER_ADDRESS,
  TUSD8_ADDRESS,
} from "@/lib/chain";

export const dynamic = "force-dynamic";

export async function GET() {
  const validBefore = Math.floor(Date.now() / 1000) + 900; // 15 min quote window

  return NextResponse.json({
    chainId: AEVUM_CHAIN_ID,
    routerAddress: ROUTER_ADDRESS,
    tusd8Address: TUSD8_ADDRESS,
    tusd8In: QUOTE_TUSD8_IN.toString(),
    tusd8InFormatted: "0.40",
    minTqdayOut: QUOTE_MIN_TQDAY_OUT.toString(),
    minTqdayOutFormatted: "0.02",
    validAfter: "0",
    validBefore: String(validBefore),
    rateTag: "FIXED QUOTE",
    rateNote: "20 tUSD8 per 1 tQDAY (confirmed via RingiPaymaster on Aevum)",
  });
}
