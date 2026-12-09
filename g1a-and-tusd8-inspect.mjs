import { createPublicClient, http } from 'viem';

const RPC_URL = 'https://rpc-test.qday.info';
const EXPLORER = 'https://explorer-test.qday.info';
const PRIMARY = '0x56504017868470e9F67F4ff47f1D8D6574431834';
const TUSD8 = '0x456569838f1d43009A91ebA4263147Afd7233483';

const client = createPublicClient({ transport: http(RPC_URL) });

const abi = [
  { name: 'DOMAIN_SEPARATOR', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'bytes32' }] },
  { name: 'name', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'string' }] },
  { name: 'version', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'string' }] },
  { name: 'symbol', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'string' }] },
];

async function main() {
  const [txs, transfers, contractInfo] = await Promise.all([
    fetch(`${EXPLORER}/api/v2/addresses/${PRIMARY}/transactions`).then(r => r.json()).catch(e => ({ error: e.message })),
    fetch(`${EXPLORER}/api/v2/addresses/${PRIMARY}/token-transfers`).then(r => r.json()).catch(e => ({ error: e.message })),
    fetch(`${EXPLORER}/api/v2/smart-contracts/${TUSD8}`).then(r => r.json()).catch(e => ({ error: e.message })),
  ]);

  const domainSep = await client.readContract({ address: TUSD8, abi, functionName: 'DOMAIN_SEPARATOR' }).catch(e => e.message);
  const name = await client.readContract({ address: TUSD8, abi, functionName: 'name' }).catch(e => e.message);
  const version = await client.readContract({ address: TUSD8, abi, functionName: 'version' }).catch(e => e.message);

  console.log('=== G1a WALLET TXS ===');
  console.log(JSON.stringify((txs.items || []).slice(0, 10).map(t => ({
    hash: t.hash,
    from: t.from?.hash,
    to: t.to?.hash,
    value: t.value,
    timestamp: t.timestamp,
    status: t.status,
  })), null, 2));

  console.log('=== G1a TOKEN TRANSFERS ===');
  console.log(JSON.stringify((transfers.items || []).slice(0, 10).map(t => ({
    tx_hash: t.tx_hash,
    from: t.from?.hash,
    to: t.to?.hash,
    token: t.token?.symbol,
    total: t.total,
    timestamp: t.timestamp,
  })), null, 2));

  console.log('=== tUSD8 ON-CHAIN ===');
  console.log({ name, version, domainSep });
  console.log('tUSD8 explorer name:', contractInfo.name, 'is_verified:', contractInfo.is_verified, 'implementations:', contractInfo.implementations);
}

main().catch(console.error);
