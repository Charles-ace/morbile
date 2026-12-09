import { createPublicClient, decodeErrorResult, http, parseAbiItem } from 'viem';
import fs from 'fs';

const RPC_URL = 'https://rpc-test.qday.info';
const client = createPublicClient({ transport: http(RPC_URL) });

const compiled = JSON.parse(fs.readFileSync('./artifacts/RefuelRouter.json', 'utf8'));
const proof = JSON.parse(fs.readFileSync('./block2-proof.json', 'utf8'));

const tusd8ErrorAbi = [
  ...compiled.abi,
  { type: 'error', name: 'Error', inputs: [{ name: 'message', type: 'string' }] },
  { type: 'error', name: 'Panic', inputs: [{ name: 'code', type: 'uint256' }] },
  { type: 'error', name: 'ECDSAInvalidSignature', inputs: [] },
  { type: 'error', name: 'ECDSAInvalidSignatureLength', inputs: [{ name: 'length', type: 'uint256' }] },
  { type: 'error', name: 'ECDSAInvalidSignatureS', inputs: [{ name: 's', type: 'bytes32' }] },
];

async function decodeRevertForTx(label, hash) {
  const tx = await client.getTransaction({ hash });
  const receipt = await client.getTransactionReceipt({ hash });
  const preBlock = receipt.blockNumber - 1n;
  try {
    await client.call({
      account: tx.from,
      to: tx.to,
      data: tx.input,
      value: tx.value,
      gas: tx.gas,
      blockNumber: preBlock,
    });
    return { label, hash, block: receipt.blockNumber.toString(), preBlock: preBlock.toString(), decoded: 'DID NOT REVERT AT PREBLOCK' };
  } catch (err) {
    // Walk error chain for raw revert hex data (0x...)
    let rawData = null;
    let cur = err;
    while (cur) {
      if (typeof cur.data === 'string' && cur.data.startsWith('0x')) {
        rawData = cur.data;
        break;
      }
      if (cur.data && typeof cur.data.data === 'string' && cur.data.data.startsWith('0x')) {
        rawData = cur.data.data;
        break;
      }
      cur = cur.cause;
    }

    // Fallback: raw JSON-RPC eth_call to inspect error.data directly
    const rpcRes = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'eth_call',
        params: [
          {
            from: tx.from,
            to: tx.to,
            data: tx.input,
            value: '0x' + tx.value.toString(16),
            gas: '0x' + tx.gas.toString(16),
          },
          '0x' + preBlock.toString(16),
        ],
      }),
    }).then(r => r.json());

    const hexData = rpcRes?.error?.data || rawData;
    let decoded = rpcRes?.error?.message || err.shortMessage || err.message;
    if (typeof hexData === 'string' && hexData.startsWith('0x') && hexData.length >= 10) {
      try {
        const d = decodeErrorResult({ abi: tusd8ErrorAbi, data: hexData });
        decoded = `${d.errorName}(${(d.args || []).map(String).join(', ')})`;
      } catch {
        // Try standard Error(string) 0x08c379a0 manually
        if (hexData.startsWith('0x08c379a0')) {
          try {
            const d2 = decodeErrorResult({
              abi: [{ type: 'error', name: 'Error', inputs: [{ name: 'message', type: 'string' }] }],
              data: hexData,
            });
            decoded = `Error("${d2.args[0]}")`;
          } catch {}
        }
      }
    }
    return {
      label,
      hash,
      block: receipt.blockNumber.toString(),
      preBlock: preBlock.toString(),
      rawData: hexData || null,
      decoded,
    };
  }
}

async function main() {
  const results = [];
  for (const [label, info] of Object.entries(proof.reverts)) {
    results.push(await decodeRevertForTx(label, info.tx));
  }
  console.log(JSON.stringify(results, null, 2));
}

main().catch(console.error);
