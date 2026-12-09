/**
 * Fires 5 concurrent seed requests from 5 fresh addresses against /api/seed
 * to verify per-IP and concurrency-safe rate limits, then recovers seeded tUSD8
 * back to the solver via /api/refuel so test float is preserved.
 */
import { createPublicClient, http, keccak256, toHex, encodeAbiParameters } from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

const API = process.env.MORBILE_URL || 'http://localhost:3000';
const RPC = 'https://rpc-test.qday.info';
const TUSD8 = '0x456569838f1d43009A91ebA4263147Afd7233483';

function splitSig(sig) {
  const r = '0x' + sig.slice(2, 66);
  const s = '0x' + sig.slice(66, 130);
  let v = parseInt(sig.slice(130, 132), 16);
  if (v < 27) v += 27;
  return { v, r, s };
}

async function main() {
  const accounts = Array.from({ length: 5 }, () => privateKeyToAccount(generatePrivateKey()));
  console.log('Firing 5 parallel POST /api/seed requests against', API);

  const results = await Promise.all(
    accounts.map(async (acct, idx) => {
      const res = await fetch(`${API}/api/seed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: acct.address }),
      });
      const body = await res.json();
      return { idx, address: acct.address, status: res.status, body };
    })
  );

  console.log(JSON.stringify(results, null, 2));
  const okCount = results.filter(r => r.status === 200).length;
  const rejectedCount = results.filter(r => r.status !== 200).length;
  console.log(`Summary: ${okCount} succeeded, ${rejectedCount} rejected`);

  // Recover seeded 0.40 tUSD8 back to solver so float is not wasted
  const quote = await fetch(`${API}/api/quote`).then(r => r.json());
  for (const r of results.filter(x => x.status === 200)) {
    const acct = accounts[r.idx];
    const salt = keccak256(toHex(`recover-${r.idx}-${Date.now()}`));
    const nonce = keccak256(encodeAbiParameters(
      [{ type: 'uint256' }, { type: 'address' }, { type: 'address' }, { type: 'uint256' }, { type: 'uint256' }, { type: 'bytes32' }],
      [BigInt(quote.chainId), quote.routerAddress, acct.address, BigInt(quote.tusd8In), BigInt(quote.minTqdayOut), salt]
    ));
    const sig = await acct.signTypedData({
      domain: { name: 'tUSD8', version: '2', chainId: quote.chainId, verifyingContract: TUSD8 },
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
        from: acct.address,
        to: quote.routerAddress,
        value: BigInt(quote.tusd8In),
        validAfter: BigInt(quote.validAfter),
        validBefore: BigInt(quote.validBefore),
        nonce,
      },
    });
    const { v, r: sigR, s: sigS } = splitSig(sig);
    const ref = await fetch(`${API}/api/refuel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user: acct.address,
        tusd8In: quote.tusd8In,
        minTqdayOut: quote.minTqdayOut,
        validAfter: quote.validAfter,
        validBefore: quote.validBefore,
        salt,
        v,
        r: sigR,
        s: sigS,
      }),
    }).then(x => x.json());
    console.log('Recovered float from', acct.address, '->', ref.txHash || ref.error);
  }
}

main().catch(console.error);
