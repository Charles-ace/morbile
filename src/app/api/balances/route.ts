import { NextResponse } from "next/server";
import { formatEther, formatUnits, isAddress, type Address } from "viem";
import { getPublicClient, TUSD8_ADDRESS, tusd8Abi } from "@/lib/chain";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const address = searchParams.get("address");
  if (!address || !isAddress(address)) {
    return NextResponse.json({ error: "Valid address query param required" }, { status: 400 });
  }

  const publicClient = getPublicClient();
  const [tqdayWei, tusd8Raw] = await Promise.all([
    publicClient.getBalance({ address: address as Address }),
    publicClient.readContract({
      address: TUSD8_ADDRESS,
      abi: tusd8Abi,
      functionName: "balanceOf",
      args: [address as Address],
    }),
  ]);

  return NextResponse.json({
    address,
    tQDAY_wei: tqdayWei.toString(),
    tQDAY: formatEther(tqdayWei),
    tUSD8_raw: tusd8Raw.toString(),
    tUSD8: formatUnits(tusd8Raw, 6),
  });
}
