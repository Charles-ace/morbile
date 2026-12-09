/**
 * Morbile Autonomous Agent Self-Refuel Demo (SCRIPT)
 * Plain Node + viem script (not an LLM) demonstrating how an agent wallet
 * holding 0 tQDAY and tUSD8 signs one EIP-3009 authorization and receives tQDAY.
 *
 * Usage:
 *   MORBILE_API_URL=http://localhost:3000 node scripts/agent-refuel.mjs
 */
import { createPublicClient, formatEther, formatUnits, http, keccak256, encodeAbiParameters, toHex } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

const API_URL = process.env.MORBILE_API_URL || 'http://localhost:3000';
const RPC_URL = process.env.AEVUM_RPC_URL || 'https://rpc-test.qday.info';
const TUSD8 = '0x456569838f1d43009A91ebA4263147Afd7233483';

const tusd8Abi = [
  { name: 'balanceOf', type: 'function', stateMutability: 'view', inputs: [{ name: 'account', type: 'address' }], outputs: [{ type: 'uint256' }] },
];

function splitSig(sig) {
  const r = '0x' + sig.slice(2, 66);
  const s = '0x' + sig.slice(66, 130);
  let v = parseInt(sig.slice(130, 132), 16);
  if (v < 27) v += 27;
  return { v, r, s };
}

async function main() {
  const publicClient = createPublicClient({ transport: http(RPC_URL) });

  // 1. Fresh 0-gas agent EOA
  const agent = privateKeyToAccount(generatePrivateKey());
  console.log('[SCRIPT] Agent EOA:', agent.address);

  // 2. Request 0.50 tUSD8 seed (SEEDED demo float)
  const seedRes = await fetch(`${API_URL}/api/seed`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address: agent.address }),
  });
  const seedData = await seedRes.json();
  if (!seedRes.ok) throw new Error('Seed failed: ' + JSON.stringify(seedData));
  console.log('[SEEDED] 0.50 tUSD8 tx:', seedData.explorerUrl);

  // 3. Fetch quote
  const quote = await fetch(`${API_URL}/api/quote`).then(r => r.json());
  const tusd8In = BigInt(quote.tusd8In);
  const minTqdayOut = BigInt(quote.minTqdayOut);
  const validAfter = BigInt(quote.validAfter);
  const validBefore = BigInt(quote.validBefore);
  const salt = keccak256(toHex(`agent-${Date.now()}`));

  const nonce = keccak256(encodeAbiParameters(
    [
      { type: 'uint256' },
      { type: 'address' },
      { type: 'address' },
      { type: 'uint256' },
      { type: 'uint256' },
      { type: 'bytes32' },
    ],
    [BigInt(quote.chainId), quote.routerAddress, agent.address, tusd8In, minTqdayOut, salt]
  ));

  // 4. Sign EIP-3009 off-chain (0 tQDAY required)
  const sig = await agent.signTypedData({
    domain: {
      name: 'tUSD8',
      version: '2',
      chainId: quote.chainId,
      verifyingContract: TUSD8,
    },
    types: {
      ReceiveWithAuthorization: [
        { name: 'from', type: 'address' },
        { name: 'to', type: 'address' },
        { name: 'value', type: 'uint256' },
        { name: 'validAfter', type: 'uint256' },
        { name: 'validBefore', type: 'uint256' },
        { name: 'nonce', type: 'bytes32' },
      ],
    },
    primaryType: 'ReceiveWithAuthorization',
    message: {
      from: agent.address,
      to: quote.routerAddress,
      value: tusd8In,
      validAfter,
      validBefore,
      nonce,
    },
  });
  const { v, r, s } = splitSig(sig);

  // 5. Submit to Morbile solver
  const refuelRes = await fetch(`${API_URL}/api/refuel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      user: agent.address,
      tusd8In: tusd8In.toString(),
      minTqdayOut: minTqdayOut.toString(),
      validAfter: validAfter.toString(),
      validBefore: validBefore.toString(),
      salt,
      v,
      r,
      s,
    }),
  });
  const refuelData = await refuelRes.json();
  if (!refuelRes.ok) throw new Error('Refuel failed: ' + JSON.stringify(refuelData));

  const [tqdayAfter, tusd8After] = await Promise.all([
    publicClient.getBalance({ address: agent.address }),
    publicClient.readContract({ address: TUSD8, abi: tusd8Abi, functionName: 'balanceOf', args: [agent.address] }),
  ]);

  console.log('[REAL] Refuel tx:', refuelData.explorerUrl);
  console.log('[REAL] Agent balances after:', {
    tQDAY: formatEther(tqdayAfter),
    tUSD8: formatUnits(tusd8After, 6),
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
