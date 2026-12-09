import {
  createPublicClient,
  createWalletClient,
  http,
  parseUnits,
  parseGwei,
  parseEther,
  formatEther,
  formatUnits,
  keccak256,
  encodeAbiParameters,
  toHex,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import fs from 'fs';

const RPC_URL = 'https://rpc-test.qday.info';
const EXPLORER = 'https://explorer-test.qday.info';
const CHAIN_ID = 44005;
const TUSD8 = '0x456569838f1d43009A91ebA4263147Afd7233483';

const chain = {
  id: CHAIN_ID,
  name: 'Aevum Testnet',
  nativeCurrency: { name: 'tQDAY', symbol: 'tQDAY', decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
};

const walletData = JSON.parse(fs.readFileSync('./.wallet.json', 'utf8'));
const solverAccount = privateKeyToAccount(walletData.primary.privateKey);
const userAccount = privateKeyToAccount(walletData.secondary.privateKey);

const publicClient = createPublicClient({ chain, transport: http(RPC_URL) });
const solverClient = createWalletClient({ account: solverAccount, chain, transport: http(RPC_URL) });

const compiled = JSON.parse(fs.readFileSync('./artifacts/RefuelRouter.json', 'utf8'));

const tusd8Abi = [
  { name: 'balanceOf', type: 'function', stateMutability: 'view', inputs: [{ name: 'account', type: 'address' }], outputs: [{ type: 'uint256' }] },
  { name: 'transfer', type: 'function', stateMutability: 'nonpayable', inputs: [{ name: 'to', type: 'address' }, { name: 'value', type: 'uint256' }], outputs: [{ type: 'bool' }] },
];

const gasParams = {
  maxPriorityFeePerGas: parseGwei('1'),
  maxFeePerGas: parseGwei('2'),
};

function splitSig(sig) {
  const r = '0x' + sig.slice(2, 66);
  const s = '0x' + sig.slice(66, 130);
  let v = parseInt(sig.slice(130, 132), 16);
  if (v < 27) v += 27;
  return { v, r, s };
}

function computeNonce(chainId, routerAddr, user, tusd8In, minTqdayOut, salt) {
  return keccak256(encodeAbiParameters(
    [
      { type: 'uint256' },
      { type: 'address' },
      { type: 'address' },
      { type: 'uint256' },
      { type: 'uint256' },
      { type: 'bytes32' },
    ],
    [BigInt(chainId), routerAddr, user, tusd8In, minTqdayOut, salt]
  ));
}

async function signAuth(account, routerAddr, tusd8In, minTqdayOut, validAfter, validBefore, salt) {
  const nonce = computeNonce(CHAIN_ID, routerAddr, account.address, tusd8In, minTqdayOut, salt);
  const sig = await account.signTypedData({
    domain: {
      name: 'tUSD8',
      version: '2',
      chainId: CHAIN_ID,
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
      from: account.address,
      to: routerAddr,
      value: tusd8In,
      validAfter,
      validBefore,
      nonce,
    },
  });
  return { ...splitSig(sig), nonce };
}

async function waitTx(hash, label) {
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  console.log(`[${label}] tx=${hash} status=${receipt.status} gasUsed=${receipt.gasUsed}`);
  return receipt;
}

async function main() {
  const out = {
    chainId: CHAIN_ID,
    tusd8: TUSD8,
    solver: solverAccount.address,
    user: userAccount.address,
    reverts: {},
  };

  // 1. Deploy RefuelRouter
  console.log('Deploying RefuelRouter...');
  const deployHash = await solverClient.deployContract({
    abi: compiled.abi,
    bytecode: compiled.bytecode,
    args: [TUSD8],
    ...gasParams,
  });
  const deployReceipt = await waitTx(deployHash, 'Deploy RefuelRouter');
  const routerAddr = deployReceipt.contractAddress;
  out.routerAddress = routerAddr;
  out.deployTx = deployHash;
  console.log('RefuelRouter deployed at:', routerAddr);

  // 2. Verify RefuelRouter on Blockscout
  console.log('Verifying RefuelRouter on Blockscout...');
  await new Promise(r => setTimeout(r, 4000));
  const form = new FormData();
  const verMatch = compiled.compilerVersion.match(/^(\d+\.\d+\.\d+\+commit\.[0-9a-f]+)/i);
  const compilerVer = verMatch ? 'v' + verMatch[1] : 'v0.8.24+commit.e11b9ed9';
  form.append('compiler_version', compilerVer);
  form.append('contract_name', 'RefuelRouter');
  form.append('license_type', 'mit');
  form.append(
    'files[0]',
    new Blob([JSON.stringify(compiled.standardInput)], { type: 'application/json' }),
    'standard_input.json'
  );
  const verifyRes = await fetch(
    `${EXPLORER}/api/v2/smart-contracts/${routerAddr}/verification/via/standard-input`,
    { method: 'POST', body: form }
  );
  const verifyText = await verifyRes.text();
  out.verification = { status: verifyRes.status, response: verifyText };
  for (let i = 0; i < 6; i++) {
    await new Promise(r => setTimeout(r, 3000));
    const checkRes = await fetch(`${EXPLORER}/api/v2/smart-contracts/${routerAddr}`).then(r => r.json()).catch(() => ({}));
    if (checkRes.is_verified) {
      out.verification.is_verified = true;
      out.verification.explorerUrl = `${EXPLORER}/address/${routerAddr}?tab=contract`;
      break;
    }
  }
  console.log('Verification result:', out.verification);

  // 3. Ensure userAccount has >= 0.50 tUSD8 and 0 tQDAY
  const userTqdayBefore = await publicClient.getBalance({ address: userAccount.address });
  const userTusd8Before = await publicClient.readContract({
    address: TUSD8,
    abi: tusd8Abi,
    functionName: 'balanceOf',
    args: [userAccount.address],
  });
  console.log('User before:', { tQDAY: formatEther(userTqdayBefore), tUSD8: formatUnits(userTusd8Before, 6) });

  if (userTusd8Before < parseUnits('0.50', 6)) {
    const topupTx = await solverClient.writeContract({
      address: TUSD8,
      abi: tusd8Abi,
      functionName: 'transfer',
      args: [userAccount.address, parseUnits('0.30', 6)],
      ...gasParams,
    });
    await waitTx(topupTx, 'Top-up user tUSD8');
    out.topupUserTx = topupTx;
  }

  const block = await publicClient.getBlock();
  const now = block.timestamp;
  const tusd8In = parseUnits('0.40', 6);
  const minTqdayOut = parseEther('0.02');
  const validAfter = 0n;
  const validBefore = now + 3600n;

  // 4. FIRST PROOF: Happy path
  const saltHappy = keccak256(toHex('first-proof-' + Date.now()));
  const sigHappy = await signAuth(userAccount, routerAddr, tusd8In, minTqdayOut, validAfter, validBefore, saltHappy);

  const txHappy = await solverClient.writeContract({
    address: routerAddr,
    abi: compiled.abi,
    functionName: 'refuel',
    args: [userAccount.address, tusd8In, minTqdayOut, validAfter, validBefore, saltHappy, sigHappy.v, sigHappy.r, sigHappy.s],
    value: minTqdayOut,
    gas: 250000n,
    ...gasParams,
  });
  const recHappy = await waitTx(txHappy, 'FIRST PROOF');
  const userTqdayAfter = await publicClient.getBalance({ address: userAccount.address });
  const userTusd8After = await publicClient.readContract({
    address: TUSD8,
    abi: tusd8Abi,
    functionName: 'balanceOf',
    args: [userAccount.address],
  });
  out.firstProof = {
    tx: txHappy,
    status: recHappy.status,
    explorerUrl: `${EXPLORER}/tx/${txHappy}`,
    userTqdayBefore: formatEther(userTqdayBefore),
    userTqdayAfter: formatEther(userTqdayAfter),
    userTusd8After: formatUnits(userTusd8After, 6),
    tusd8In: '0.40',
    tqdayDelivered: '0.02',
  };

  // 5. E1: solver underpays (send with explicit gas so it lands on-chain and reverts)
  const saltE1 = keccak256(toHex('e1-' + Date.now()));
  const sigE1 = await signAuth(userAccount, routerAddr, tusd8In, minTqdayOut, validAfter, validBefore, saltE1);
  const txE1 = await solverClient.writeContract({
    address: routerAddr,
    abi: compiled.abi,
    functionName: 'refuel',
    args: [userAccount.address, tusd8In, minTqdayOut, validAfter, validBefore, saltE1, sigE1.v, sigE1.r, sigE1.s],
    value: parseEther('0.01'),
    gas: 250000n,
    ...gasParams,
  });
  const recE1 = await waitTx(txE1, 'E1 underpay');
  out.reverts.E1_underpay = { tx: txE1, status: recE1.status, explorerUrl: `${EXPLORER}/tx/${txE1}` };

  // 6. E2: replay
  const txE2 = await solverClient.writeContract({
    address: routerAddr,
    abi: compiled.abi,
    functionName: 'refuel',
    args: [userAccount.address, tusd8In, minTqdayOut, validAfter, validBefore, saltHappy, sigHappy.v, sigHappy.r, sigHappy.s],
    value: minTqdayOut,
    gas: 250000n,
    ...gasParams,
  });
  const recE2 = await waitTx(txE2, 'E2 replay');
  out.reverts.E2_replay = { tx: txE2, status: recE2.status, explorerUrl: `${EXPLORER}/tx/${txE2}` };

  // 7. E3: expired
  const saltE3 = keccak256(toHex('e3-' + Date.now()));
  const expiredBefore = now - 60n;
  const sigE3 = await signAuth(userAccount, routerAddr, tusd8In, minTqdayOut, 0n, expiredBefore, saltE3);
  const txE3 = await solverClient.writeContract({
    address: routerAddr,
    abi: compiled.abi,
    functionName: 'refuel',
    args: [userAccount.address, tusd8In, minTqdayOut, 0n, expiredBefore, saltE3, sigE3.v, sigE3.r, sigE3.s],
    value: minTqdayOut,
    gas: 250000n,
    ...gasParams,
  });
  const recE3 = await waitTx(txE3, 'E3 expired');
  out.reverts.E3_expired = { tx: txE3, status: recE3.status, explorerUrl: `${EXPLORER}/tx/${txE3}` };

  // 8. E4: tampered minTqdayOut
  const saltE4 = keccak256(toHex('e4-' + Date.now()));
  const sigE4 = await signAuth(userAccount, routerAddr, tusd8In, minTqdayOut, validAfter, validBefore, saltE4);
  const txE4 = await solverClient.writeContract({
    address: routerAddr,
    abi: compiled.abi,
    functionName: 'refuel',
    args: [userAccount.address, tusd8In, parseEther('0.01'), validAfter, validBefore, saltE4, sigE4.v, sigE4.r, sigE4.s],
    value: parseEther('0.01'),
    gas: 250000n,
    ...gasParams,
  });
  const recE4 = await waitTx(txE4, 'E4 tampered');
  out.reverts.E4_tampered = { tx: txE4, status: recE4.status, explorerUrl: `${EXPLORER}/tx/${txE4}` };

  // 9. E5: above MAX_IN
  const saltE5 = keccak256(toHex('e5-' + Date.now()));
  const tooMuch = parseUnits('1.000001', 6);
  const sigE5 = await signAuth(userAccount, routerAddr, tooMuch, minTqdayOut, validAfter, validBefore, saltE5);
  const txE5 = await solverClient.writeContract({
    address: routerAddr,
    abi: compiled.abi,
    functionName: 'refuel',
    args: [userAccount.address, tooMuch, minTqdayOut, validAfter, validBefore, saltE5, sigE5.v, sigE5.r, sigE5.s],
    value: minTqdayOut,
    gas: 250000n,
    ...gasParams,
  });
  const recE5 = await waitTx(txE5, 'E5 exceeds MAX_IN');
  out.reverts.E5_exceedsMaxIn = { tx: txE5, status: recE5.status, explorerUrl: `${EXPLORER}/tx/${txE5}` };

  // 10. E6: router holds 0 tUSD8 and 0 tQDAY
  const routerTqday = await publicClient.getBalance({ address: routerAddr });
  const routerTusd8 = await publicClient.readContract({
    address: TUSD8,
    abi: tusd8Abi,
    functionName: 'balanceOf',
    args: [routerAddr],
  });
  out.e6_routerZeroBalance = {
    tQDAY: formatEther(routerTqday),
    tUSD8: formatUnits(routerTusd8, 6),
  };

  fs.writeFileSync('block2-proof.json', JSON.stringify(out, null, 2));
  console.log('\n=== BLOCK 2 COMPLETE ===');
  console.log(JSON.stringify(out, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
