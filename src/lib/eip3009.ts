import { encodeAbiParameters, keccak256, type Address, type Hex } from "viem";
import { AEVUM_CHAIN_ID, ROUTER_ADDRESS, TUSD8_ADDRESS } from "./chain";

export function computeRefuelNonce(params: {
  chainId?: number;
  routerAddress?: Address;
  user: Address;
  tusd8In: bigint;
  minTqdayOut: bigint;
  salt: Hex;
}): Hex {
  return keccak256(
    encodeAbiParameters(
      [
        { type: "uint256" },
        { type: "address" },
        { type: "address" },
        { type: "uint256" },
        { type: "uint256" },
        { type: "bytes32" },
      ],
      [
        BigInt(params.chainId ?? AEVUM_CHAIN_ID),
        params.routerAddress ?? ROUTER_ADDRESS,
        params.user,
        params.tusd8In,
        params.minTqdayOut,
        params.salt,
      ]
    )
  );
}

export function buildReceiveWithAuthorizationTypedData(params: {
  user: Address;
  tusd8In: bigint;
  minTqdayOut: bigint;
  validAfter: bigint;
  validBefore: bigint;
  salt: Hex;
  routerAddress?: Address;
}) {
  const routerAddress = params.routerAddress ?? ROUTER_ADDRESS;
  const nonce = computeRefuelNonce({
    routerAddress,
    user: params.user,
    tusd8In: params.tusd8In,
    minTqdayOut: params.minTqdayOut,
    salt: params.salt,
  });

  return {
    nonce,
    domain: {
      name: "tUSD8",
      version: "2",
      chainId: AEVUM_CHAIN_ID,
      verifyingContract: TUSD8_ADDRESS,
    } as const,
    types: {
      ReceiveWithAuthorization: [
        { name: "from", type: "address" },
        { name: "to", type: "address" },
        { name: "value", type: "uint256" },
        { name: "validAfter", type: "uint256" },
        { name: "validBefore", type: "uint256" },
        { name: "nonce", type: "bytes32" },
      ],
    } as const,
    primaryType: "ReceiveWithAuthorization" as const,
    message: {
      from: params.user,
      to: routerAddress,
      value: params.tusd8In,
      validAfter: params.validAfter,
      validBefore: params.validBefore,
      nonce,
    },
  };
}

export function splitSignature(sig: Hex): { v: number; r: Hex; s: Hex } {
  const r = ("0x" + sig.slice(2, 66)) as Hex;
  const s = ("0x" + sig.slice(66, 130)) as Hex;
  let v = parseInt(sig.slice(130, 132), 16);
  if (v < 27) v += 27;
  return { v, r, s };
}
