import {
  createPublicClient,
  createWalletClient,
  http,
  parseEther,
  parseGwei,
  parseUnits,
  type Address,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";

export const AEVUM_CHAIN_ID = 44005;
export const AEVUM_RPC_URL = process.env.AEVUM_RPC_URL || "https://rpc-test.qday.info";
export const AEVUM_EXPLORER_URL = "https://explorer-test.qday.info";
export const TUSD8_ADDRESS: Address = "0x456569838f1d43009A91ebA4263147Afd7233483";
export const ROUTER_ADDRESS: Address =
  (process.env.NEXT_PUBLIC_ROUTER_ADDRESS as Address | undefined) ||
  "0x519bd42d109bc963383d6e25a9005d73a589c132";

export const QUOTE_TUSD8_IN = parseUnits("0.40", 6); // 400_000
export const QUOTE_MIN_TQDAY_OUT = parseEther("0.02"); // 20_000_000_000_000_000 wei
export const SEED_TUSD8_AMOUNT = parseUnits("0.40", 6); // 400_000 (exact quote amount)
export const SOLVER_FALLBACK_ADDRESS: Address = "0x56504017868470e9F67F4ff47f1D8D6574431834";

export const aevumChain = {
  id: AEVUM_CHAIN_ID,
  name: "Aevum Testnet",
  nativeCurrency: { name: "tQDAY", symbol: "tQDAY", decimals: 18 },
  rpcUrls: { default: { http: [AEVUM_RPC_URL] } },
  blockExplorers: { default: { name: "Blockscout", url: AEVUM_EXPLORER_URL } },
} as const;

export const gasParams = {
  maxPriorityFeePerGas: parseGwei("1"),
  maxFeePerGas: parseGwei("2"),
};

export const routerAbi = [
  {
    type: "function",
    name: "TUSD8",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "address" }],
  },
  {
    type: "function",
    name: "MAX_IN",
    stateMutability: "view",
    inputs: [],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "refuel",
    stateMutability: "payable",
    inputs: [
      { name: "user", type: "address" },
      { name: "tusd8In", type: "uint256" },
      { name: "minTqdayOut", type: "uint256" },
      { name: "validAfter", type: "uint256" },
      { name: "validBefore", type: "uint256" },
      { name: "salt", type: "bytes32" },
      { name: "v", type: "uint8" },
      { name: "r", type: "bytes32" },
      { name: "s", type: "bytes32" },
    ],
    outputs: [],
  },
  { type: "error", name: "UnderDelivered", inputs: [] },
  { type: "error", name: "ExceedsMaxIn", inputs: [] },
  { type: "error", name: "ZeroAmount", inputs: [] },
  { type: "error", name: "ZeroAddress", inputs: [] },
  { type: "error", name: "TransferFailed", inputs: [] },
  { type: "error", name: "NativeTransferFailed", inputs: [] },
  { type: "error", name: "Reentrancy", inputs: [] },
] as const;

export const tusd8Abi = [
  {
    type: "function",
    name: "balanceOf",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ type: "uint256" }],
  },
  {
    type: "function",
    name: "transfer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "value", type: "uint256" },
    ],
    outputs: [{ type: "bool" }],
  },
] as const;

export function getPublicClient() {
  return createPublicClient({
    chain: aevumChain,
    transport: http(AEVUM_RPC_URL),
  });
}

export function getSolverClient() {
  const key = process.env.SOLVER_PRIVATE_KEY;
  if (!key || !key.startsWith("0x")) {
    throw new Error("SOLVER_PRIVATE_KEY is not configured on the server");
  }
  const account = privateKeyToAccount(key as `0x${string}`);
  const walletClient = createWalletClient({
    account,
    chain: aevumChain,
    transport: http(AEVUM_RPC_URL),
  });
  return { account, walletClient };
}

export function txUrl(hash: string) {
  return `${AEVUM_EXPLORER_URL}/tx/${hash}`;
}

export function addressUrl(address: string) {
  return `${AEVUM_EXPLORER_URL}/address/${address}`;
}
