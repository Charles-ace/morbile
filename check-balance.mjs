import { createPublicClient, http, formatEther, formatUnits } from 'viem';
import fs from 'fs';
import path from 'path';

const RPC_URL = 'https://rpc-test.qday.info';
const CHAIN_ID = 44005;
const TUSD8 = '0x456569838f1d43009A91ebA4263147Afd7233483';

const walletPath = './.wallet.json';
const wallet = JSON.parse(fs.readFileSync(walletPath, 'utf8'));
const addresses = [
  { role: 'primary', address: wallet.primary.address },
  { role: 'secondary', address: wallet.secondary.address },
];

const client = createPublicClient({
  transport: http(RPC_URL),
});

const erc20Abi = [
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    name: 'decimals',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }],
  },
  {
    name: 'symbol',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'string' }],
  },
];

async function main() {
  const chainId = await client.getChainId();
  const blockNumber = await client.getBlockNumber();
  const decimals = await client.readContract({
    address: TUSD8,
    abi: erc20Abi,
    functionName: 'decimals',
  });
  const symbol = await client.readContract({
    address: TUSD8,
    abi: erc20Abi,
    functionName: 'symbol',
  });

  const balances = [];
  for (const { role, address } of addresses) {
    const tqdayBal = await client.getBalance({ address });
    const tusd8Bal = await client.readContract({
      address: TUSD8,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [address],
    });
    balances.push({
      role,
      address,
      tQDAY_wei: tqdayBal.toString(),
      tQDAY: formatEther(tqdayBal),
      tUSD8_raw: tusd8Bal.toString(),
      tUSD8: formatUnits(tusd8Bal, decimals),
    });
  }

  console.log(JSON.stringify({
    chainId,
    blockNumber: blockNumber.toString(),
    token: symbol,
    decimals,
    balances,
  }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
