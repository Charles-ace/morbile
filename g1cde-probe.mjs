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
  concat,
  toHex,
  pad,
} from 'viem';
import { privateKeyToAccount, generatePrivateKey } from 'viem/accounts';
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

const compiled = JSON.parse(fs.readFileSync('./ProbeReceiver.json', 'utf8'));

const tusd8Abi = [
  { name: 'balanceOf', type: 'function', stateMutability: 'view', inputs: [{ name: 'account', type: 'address' }], outputs: [{ type: 'uint256' }] },
  { name: 'transfer', type: 'function', stateMutability: 'nonpayable', inputs: [{ name: 'to', type: 'address' }, { name: 'value', type: 'uint256' }], outputs: [{ type: 'bool' }] },
  { name: 'DOMAIN_SEPARATOR', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'bytes32' }] },
  { name: 'authorizationState', type: 'function', stateMutability: 'view', inputs: [{ name: 'authorizer', type: 'address' }, { name: 'nonce', type: 'bytes32' }], outputs: [{ type: 'bool' }] },
  {
    name: 'cancelAuthorization',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'authorizer', type: 'address' },
      { name: 'nonce', type: 'bytes32' },
      { name: 'v', type: 'uint8' },
      { name: 'r', type: 'bytes32' },
      { name: 's', type: 'bytes32' },
    ],
    outputs: [],
  },
  {
    name: 'cancelAuthorization',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'authorizer', type: 'address' },
      { name: 'nonce', type: 'bytes32' },
      { name: 'signature', type: 'bytes' },
    ],
    outputs: [],
  },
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

function randomNonce() {
  return keccak256(toHex('refuel-probe-' + Date.now() + '-' + Math.random()));
}

async function waitTx(hash, label) {
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  console.log(`[${label}] tx=${hash} status=${receipt.status} gasUsed=${receipt.gasUsed}`);
  return receipt;
}

async function main() {
  const report = {
    solver: solverAccount.address,
    user: userAccount.address,
    g1c: {},
    g1d: {},
    g1e: {},
  };

  // 1. Deploy ProbeReceiver
  console.log('Deploying ProbeReceiver...');
  const deployHash = await solverClient.deployContract({
    abi: compiled.abi,
    bytecode: compiled.bytecode,
    ...gasParams,
  });
  const deployReceipt = await waitTx(deployHash, 'Deploy ProbeReceiver');
  const probeAddr = deployReceipt.contractAddress;
  report.probeAddress = probeAddr;
  report.deployTx = deployHash;
  console.log('ProbeReceiver deployed at:', probeAddr);

  // 2. Ensure userAccount (0 tQDAY) has 0.25 tUSD8
  const userTusd8Before = await publicClient.readContract({
    address: TUSD8,
    abi: tusd8Abi,
    functionName: 'balanceOf',
    args: [userAccount.address],
  });
  if (userTusd8Before < parseUnits('0.25', 6)) {
    const seedHash = await solverClient.writeContract({
      address: TUSD8,
      abi: tusd8Abi,
      functionName: 'transfer',
      args: [userAccount.address, parseUnits('0.25', 6)],
      ...gasParams,
    });
    await waitTx(seedHash, 'Seed user tUSD8');
    report.seedUserTx = seedHash;
  }

  const domain = {
    name: 'tUSD8',
    version: '2',
    chainId: CHAIN_ID,
    verifyingContract: TUSD8,
  };
  const domainSep = await publicClient.readContract({
    address: TUSD8,
    abi: tusd8Abi,
    functionName: 'DOMAIN_SEPARATOR',
  });

  const validAfter = 0n;
  const validBefore = BigInt(Math.floor(Date.now() / 1000) + 3600);
  const amount = parseUnits('0.01', 6); // 10000

  // --- G1c Test 1: Standard EIP-712 (with 0x1901) + receiveWithAuthorization (v, r, s) ---
  const nonce1 = randomNonce();
  const sig1 = await userAccount.signTypedData({
    domain,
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
      from: userAccount.address,
      to: probeAddr,
      value: amount,
      validAfter,
      validBefore,
      nonce: nonce1,
    },
  });
  const { v: v1, r: r1, s: s1 } = splitSig(sig1);

  try {
    const tx1 = await solverClient.writeContract({
      address: probeAddr,
      abi: compiled.abi,
      functionName: 'testReceiveVRS',
      args: [TUSD8, userAccount.address, amount, validAfter, validBefore, nonce1, v1, r1, s1],
      gas: 250000n,
      ...gasParams,
    });
    const rec1 = await waitTx(tx1, 'G1c receive VRS (0x1901)');
    report.g1c.receiveVRS_0x1901 = { status: rec1.status, tx: tx1 };
  } catch (e) {
    console.error('G1c receive VRS (0x1901) error:', e.shortMessage || e.message);
    report.g1c.receiveVRS_0x1901 = { error: e.shortMessage || e.message };
  }

  // --- G1c Test 2: Replay of nonce1 ---
  try {
    const txReplay = await solverClient.writeContract({
      address: probeAddr,
      abi: compiled.abi,
      functionName: 'testReceiveVRS',
      args: [TUSD8, userAccount.address, amount, validAfter, validBefore, nonce1, v1, r1, s1],
      gas: 250000n,
      ...gasParams,
    });
    const recReplay = await waitTx(txReplay, 'G1c replay');
    report.g1c.replay = { status: recReplay.status, tx: txReplay };
  } catch (e) {
    console.error('G1c replay error:', e.shortMessage || e.message);
    report.g1c.replay = { error: e.shortMessage || e.message };
  }

  // --- G1c Test 3: Digest WITHOUT 0x1901 prefix ---
  const nonceNoPrefix = randomNonce();
  const RECEIVE_TYPEHASH = keccak256(toHex('ReceiveWithAuthorization(address from,address to,uint256 value,uint256 validAfter,uint256 validBefore,bytes32 nonce)'));
  const structHashNoPrefix = keccak256(encodeAbiParameters(
    [
      { type: 'bytes32' },
      { type: 'address' },
      { type: 'address' },
      { type: 'uint256' },
      { type: 'uint256' },
      { type: 'uint256' },
      { type: 'bytes32' },
    ],
    [RECEIVE_TYPEHASH, userAccount.address, probeAddr, amount, validAfter, validBefore, nonceNoPrefix]
  ));
  const digestNoPrefix = keccak256(concat([domainSep, structHashNoPrefix]));
  const sigNoPrefix = await userAccount.sign({ hash: digestNoPrefix });
  const { v: vNP, r: rNP, s: sNP } = splitSig(sigNoPrefix);
  try {
    const txNP = await solverClient.writeContract({
      address: probeAddr,
      abi: compiled.abi,
      functionName: 'testReceiveVRS',
      args: [TUSD8, userAccount.address, amount, validAfter, validBefore, nonceNoPrefix, vNP, rNP, sNP],
      gas: 250000n,
      ...gasParams,
    });
    const recNP = await waitTx(txNP, 'G1c receive VRS (NO 0x1901)');
    report.g1c.receiveVRS_noPrefix = { status: recNP.status, tx: txNP };
  } catch (e) {
    console.error('G1c receive VRS (NO 0x1901) error:', e.shortMessage || e.message);
    report.g1c.receiveVRS_noPrefix = { error: e.shortMessage || e.message };
  }

  // --- G1c Test 4: receiveWithAuthorization (bytes signature) ---
  const nonceBytes = randomNonce();
  const sigBytes = await userAccount.signTypedData({
    domain,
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
      from: userAccount.address,
      to: probeAddr,
      value: amount,
      validAfter,
      validBefore,
      nonce: nonceBytes,
    },
  });
  try {
    const txBytes = await solverClient.writeContract({
      address: probeAddr,
      abi: compiled.abi,
      functionName: 'testReceiveBytes',
      args: [TUSD8, userAccount.address, amount, validAfter, validBefore, nonceBytes, sigBytes],
      gas: 250000n,
      ...gasParams,
    });
    const recBytes = await waitTx(txBytes, 'G1c receive bytes');
    report.g1c.receiveBytes = { status: recBytes.status, tx: txBytes };
  } catch (e) {
    console.error('G1c receive bytes error:', e.shortMessage || e.message);
    report.g1c.receiveBytes = { error: e.shortMessage || e.message };
  }

  // --- G1c Test 5: transferWithAuthorization (v, r, s) comparison ---
  const nonceTransfer = randomNonce();
  const sigTransfer = await userAccount.signTypedData({
    domain,
    types: {
      TransferWithAuthorization: [
        { name: 'from', type: 'address' },
        { name: 'to', type: 'address' },
        { name: 'value', type: 'uint256' },
        { name: 'validAfter', type: 'uint256' },
        { name: 'validBefore', type: 'uint256' },
        { name: 'nonce', type: 'bytes32' },
      ],
    },
    primaryType: 'TransferWithAuthorization',
    message: {
      from: userAccount.address,
      to: probeAddr,
      value: amount,
      validAfter,
      validBefore,
      nonce: nonceTransfer,
    },
  });
  const { v: vT, r: rT, s: sT } = splitSig(sigTransfer);
  try {
    const txT = await solverClient.writeContract({
      address: probeAddr,
      abi: compiled.abi,
      functionName: 'testTransferVRS',
      args: [TUSD8, userAccount.address, amount, validAfter, validBefore, nonceTransfer, vT, rT, sT],
      gas: 250000n,
      ...gasParams,
    });
    const recT = await waitTx(txT, 'G1c transfer VRS');
    report.g1c.transferVRS = { status: recT.status, tx: txT };
  } catch (e) {
    console.error('G1c transfer VRS error:', e.shortMessage || e.message);
    report.g1c.transferVRS = { error: e.shortMessage || e.message };
  }

  // --- G1c Test 6: cancelAuthorization ---
  const nonceCancel = randomNonce();
  const sigCancel = await userAccount.signTypedData({
    domain,
    types: {
      CancelAuthorization: [
        { name: 'authorizer', type: 'address' },
        { name: 'nonce', type: 'bytes32' },
      ],
    },
    primaryType: 'CancelAuthorization',
    message: {
      authorizer: userAccount.address,
      nonce: nonceCancel,
    },
  });
  const { v: vC, r: rC, s: sC } = splitSig(sigCancel);
  try {
    const txCancel = await solverClient.writeContract({
      address: TUSD8,
      abi: tusd8Abi,
      functionName: 'cancelAuthorization',
      args: [userAccount.address, nonceCancel, vC, rC, sC],
      gas: 250000n,
      ...gasParams,
    });
    const recCancel = await waitTx(txCancel, 'G1c cancelAuthorization');
    report.g1c.cancelAuthorization = { status: recCancel.status, tx: txCancel };

    // Now try executing receiveWithAuthorization with the cancelled nonce
    const sigAfterCancel = await userAccount.signTypedData({
      domain,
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
        from: userAccount.address,
        to: probeAddr,
        value: amount,
        validAfter,
        validBefore,
        nonce: nonceCancel,
      },
    });
    const { v: vAC, r: rAC, s: sAC } = splitSig(sigAfterCancel);
    const txExecCancelled = await solverClient.writeContract({
      address: probeAddr,
      abi: compiled.abi,
      functionName: 'testReceiveVRS',
      args: [TUSD8, userAccount.address, amount, validAfter, validBefore, nonceCancel, vAC, rAC, sAC],
      gas: 250000n,
      ...gasParams,
    });
    const recExecCancelled = await waitTx(txExecCancelled, 'G1c exec after cancel');
    report.g1c.execAfterCancel = { status: recExecCancelled.status, tx: txExecCancelled };
  } catch (e) {
    console.error('G1c cancelAuthorization error:', e.shortMessage || e.message);
    report.g1c.cancelAuthorization = { error: e.shortMessage || e.message };
  }

  // --- G1d: Native delivery to zero-balance address ---
  const freshPriv = generatePrivateKey();
  const freshAccount = privateKeyToAccount(freshPriv);
  const freshBalBefore = await publicClient.getBalance({ address: freshAccount.address });
  const txG1d = await solverClient.writeContract({
    address: probeAddr,
    abi: compiled.abi,
    functionName: 'forwardNative',
    args: [freshAccount.address],
    value: parseEther('0.001'),
    gas: 100000n,
    ...gasParams,
  });
  const recG1d = await waitTx(txG1d, 'G1d forwardNative');
  const freshBalAfter = await publicClient.getBalance({ address: freshAccount.address });
  report.g1d = {
    recipient: freshAccount.address,
    balanceBefore: formatEther(freshBalBefore),
    balanceAfter: formatEther(freshBalAfter),
    tx: txG1d,
    status: recG1d.status,
  };

  // --- G1e: Blockscout standard-input verification ---
  console.log('Submitting Blockscout verification for', probeAddr);
  // Wait briefly for Blockscout to index the contract
  await new Promise(r => setTimeout(r, 4000));
  const form = new FormData();
  const verMatch = compiled.compilerVersion.match(/^(\d+\.\d+\.\d+\+commit\.[0-9a-f]+)/i);
  const compilerVer = verMatch ? 'v' + verMatch[1] : 'v0.8.24+commit.e11b9ed9';
  form.append('compiler_version', compilerVer);
  form.append('contract_name', 'ProbeReceiver');
  form.append('license_type', 'mit');
  form.append(
    'files[0]',
    new Blob([JSON.stringify(compiled.standardInput)], { type: 'application/json' }),
    'standard_input.json'
  );

  const verifyRes = await fetch(
    `${EXPLORER}/api/v2/smart-contracts/${probeAddr}/verification/via/standard-input`,
    { method: 'POST', body: form }
  );
  const verifyText = await verifyRes.text();
  console.log('Blockscout verify response:', verifyRes.status, verifyText);
  report.g1e.submitStatus = verifyRes.status;
  report.g1e.submitResponse = verifyText;

  // Poll verification status
  for (let i = 0; i < 6; i++) {
    await new Promise(r => setTimeout(r, 3000));
    const checkRes = await fetch(`${EXPLORER}/api/v2/smart-contracts/${probeAddr}`).then(r => r.json()).catch(() => ({}));
    if (checkRes.is_verified) {
      report.g1e.is_verified = true;
      report.g1e.explorerUrl = `${EXPLORER}/address/${probeAddr}?tab=contract`;
      break;
    }
  }

  fs.writeFileSync('g1cde-results.json', JSON.stringify(report, null, 2));
  console.log('\n=== G1c/G1d/G1e COMPLETE ===');
  console.log(JSON.stringify(report, null, 2));
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
