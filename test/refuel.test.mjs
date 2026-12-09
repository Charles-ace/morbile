import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import solc from 'solc';
import ganache from 'ganache';
import {
  createPublicClient,
  createWalletClient,
  custom,
  parseUnits,
  parseEther,
  keccak256,
  encodeAbiParameters,
  toHex,
} from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';

const CHAIN_ID = 44005;
const routerCompiled = JSON.parse(fs.readFileSync('./artifacts/RefuelRouter.json', 'utf8'));

function compileMockTUSD8() {
  const source = fs.readFileSync('./contracts/test/MockTUSD8.sol', 'utf8');
  const input = {
    language: 'Solidity',
    sources: { 'MockTUSD8.sol': { content: source } },
    settings: {
      evmVersion: 'shanghai',
      optimizer: { enabled: true, runs: 200 },
      outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
    },
  };
  const out = JSON.parse(solc.compile(JSON.stringify(input)));
  const c = out.contracts['MockTUSD8.sol']['MockTUSD8'];
  return { abi: c.abi, bytecode: '0x' + c.evm.bytecode.object };
}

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

async function signAuth(account, tokenAddr, routerAddr, tusd8In, minTqdayOut, validAfter, validBefore, salt) {
  const nonce = computeNonce(CHAIN_ID, routerAddr, account.address, tusd8In, minTqdayOut, salt);
  const sig = await account.signTypedData({
    domain: {
      name: 'tUSD8',
      version: '2',
      chainId: CHAIN_ID,
      verifyingContract: tokenAddr,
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

test('RefuelRouter E1-E7 local EVM test suite', async (t) => {
  const mockToken = compileMockTUSD8();
  const solverAccount = privateKeyToAccount(generatePrivateKey());
  const userAccount = privateKeyToAccount(generatePrivateKey());

  const provider = ganache.provider({
    chain: { chainId: CHAIN_ID, hardfork: 'shanghai' },
    wallet: {
      accounts: [
        { secretKey: solverAccount.address ? undefined : undefined, balance: '0x8AC7230489E80000' },
      ],
    },
    logging: { quiet: true },
  });

  // Use ganache's built-in unlocked accounts or setBalance on solverAccount
  await provider.request({
    method: 'evm_setAccountBalance',
    params: [solverAccount.address, '0x8AC7230489E80000'], // 10 ether
  });
  await provider.request({
    method: 'evm_setAccountBalance',
    params: [userAccount.address, '0x0'],
  });
  // Unlock solverAccount in ganache? Actually we can use a ganache-managed account OR sign raw tx with viem!
  // Let's use viem's solverClient with custom(provider) , viem signs locally and sends eth_sendRawTransaction!
  const chain = {
    id: CHAIN_ID,
    name: 'Aevum Local',
    nativeCurrency: { name: 'tQDAY', symbol: 'tQDAY', decimals: 18 },
    rpcUrls: { default: { http: ['http://127.0.0.1:8545'] } },
  };

  const publicClient = createPublicClient({ chain, transport: custom(provider) });
  const solverClient = createWalletClient({ account: solverAccount, chain, transport: custom(provider) });

  // Deploy MockTUSD8
  const tokenDeployHash = await solverClient.deployContract({
    abi: mockToken.abi,
    bytecode: mockToken.bytecode,
  });
  const tokenReceipt = await publicClient.waitForTransactionReceipt({ hash: tokenDeployHash });
  const tokenAddr = tokenReceipt.contractAddress;

  // Mint 2.00 tUSD8 to userAccount (who has 0 tQDAY)
  const mintHash = await solverClient.writeContract({
    address: tokenAddr,
    abi: mockToken.abi,
    functionName: 'mint',
    args: [userAccount.address, parseUnits('2', 6)],
  });
  await publicClient.waitForTransactionReceipt({ hash: mintHash });

  // Deploy RefuelRouter
  const routerDeployHash = await solverClient.deployContract({
    abi: routerCompiled.abi,
    bytecode: routerCompiled.bytecode,
    args: [tokenAddr],
  });
  const routerReceipt = await publicClient.waitForTransactionReceipt({ hash: routerDeployHash });
  const routerAddr = routerReceipt.contractAddress;

  const block = await publicClient.getBlock();
  const now = block.timestamp;

  const tusd8In = parseUnits('0.40', 6);
  const minTqdayOut = parseEther('0.02');
  const validAfter = 0n;
  const validBefore = now + 3600n;
  const salt1 = keccak256(toHex('salt-1'));

  let happySig;

  await t.test('Happy path: 0-gas user receives tQDAY and solver receives tUSD8', async () => {
    const userTqdayBefore = await publicClient.getBalance({ address: userAccount.address });
    assert.equal(userTqdayBefore, 0n);

    happySig = await signAuth(userAccount, tokenAddr, routerAddr, tusd8In, minTqdayOut, validAfter, validBefore, salt1);

    const tx = await solverClient.writeContract({
      address: routerAddr,
      abi: routerCompiled.abi,
      functionName: 'refuel',
      args: [userAccount.address, tusd8In, minTqdayOut, validAfter, validBefore, salt1, happySig.v, happySig.r, happySig.s],
      value: minTqdayOut,
    });
    const receipt = await publicClient.waitForTransactionReceipt({ hash: tx });
    assert.equal(receipt.status, 'success');

    const userTqdayAfter = await publicClient.getBalance({ address: userAccount.address });
    const solverTusd8After = await publicClient.readContract({
      address: tokenAddr,
      abi: mockToken.abi,
      functionName: 'balanceOf',
      args: [solverAccount.address],
    });
    assert.equal(userTqdayAfter, minTqdayOut);
    assert.equal(solverTusd8After, tusd8In);
  });

  await t.test('E1: solver underpays -> reverts UnderDelivered', async () => {
    const salt = keccak256(toHex('salt-e1'));
    const sig = await signAuth(userAccount, tokenAddr, routerAddr, tusd8In, minTqdayOut, validAfter, validBefore, salt);
    await assert.rejects(
      solverClient.writeContract({
        address: routerAddr,
        abi: routerCompiled.abi,
        functionName: 'refuel',
        args: [userAccount.address, tusd8In, minTqdayOut, validAfter, validBefore, salt, sig.v, sig.r, sig.s],
        value: minTqdayOut - 1n,
      })
    );
  });

  await t.test('E2: replayed authorization -> reverts', async () => {
    await assert.rejects(
      solverClient.writeContract({
        address: routerAddr,
        abi: routerCompiled.abi,
        functionName: 'refuel',
        args: [userAccount.address, tusd8In, minTqdayOut, validAfter, validBefore, salt1, happySig.v, happySig.r, happySig.s],
        value: minTqdayOut,
      })
    );
  });

  await t.test('E3: expired or not-yet-valid authorization -> reverts', async () => {
    const saltExp = keccak256(toHex('salt-e3-exp'));
    const expiredBefore = now - 10n;
    const sigExp = await signAuth(userAccount, tokenAddr, routerAddr, tusd8In, minTqdayOut, 0n, expiredBefore, saltExp);
    await assert.rejects(
      solverClient.writeContract({
        address: routerAddr,
        abi: routerCompiled.abi,
        functionName: 'refuel',
        args: [userAccount.address, tusd8In, minTqdayOut, 0n, expiredBefore, saltExp, sigExp.v, sigExp.r, sigExp.s],
        value: minTqdayOut,
      })
    );

    const saltFut = keccak256(toHex('salt-e3-fut'));
    const futureAfter = now + 3600n;
    const sigFut = await signAuth(userAccount, tokenAddr, routerAddr, tusd8In, minTqdayOut, futureAfter, now + 7200n, saltFut);
    await assert.rejects(
      solverClient.writeContract({
        address: routerAddr,
        abi: routerCompiled.abi,
        functionName: 'refuel',
        args: [userAccount.address, tusd8In, minTqdayOut, futureAfter, now + 7200n, saltFut, sigFut.v, sigFut.r, sigFut.s],
        value: minTqdayOut,
      })
    );
  });

  await t.test('E4: tampered amount, recipient, or minimum -> reverts', async () => {
    const salt = keccak256(toHex('salt-e4'));
    const sig = await signAuth(userAccount, tokenAddr, routerAddr, tusd8In, minTqdayOut, validAfter, validBefore, salt);

    await assert.rejects(
      solverClient.writeContract({
        address: routerAddr,
        abi: routerCompiled.abi,
        functionName: 'refuel',
        args: [userAccount.address, tusd8In, minTqdayOut - 1n, validAfter, validBefore, salt, sig.v, sig.r, sig.s],
        value: minTqdayOut - 1n,
      })
    );

    await assert.rejects(
      solverClient.writeContract({
        address: routerAddr,
        abi: routerCompiled.abi,
        functionName: 'refuel',
        args: [userAccount.address, tusd8In + 1n, minTqdayOut, validAfter, validBefore, salt, sig.v, sig.r, sig.s],
        value: minTqdayOut,
      })
    );

    await assert.rejects(
      solverClient.writeContract({
        address: routerAddr,
        abi: routerCompiled.abi,
        functionName: 'refuel',
        args: [solverAccount.address, tusd8In, minTqdayOut, validAfter, validBefore, salt, sig.v, sig.r, sig.s],
        value: minTqdayOut,
      })
    );
  });

  await t.test('E5: tusd8In above MAX_IN -> reverts ExceedsMaxIn', async () => {
    const tooMuch = parseUnits('1.000001', 6);
    const salt = keccak256(toHex('salt-e5'));
    const sig = await signAuth(userAccount, tokenAddr, routerAddr, tooMuch, minTqdayOut, validAfter, validBefore, salt);
    await assert.rejects(
      solverClient.writeContract({
        address: routerAddr,
        abi: routerCompiled.abi,
        functionName: 'refuel',
        args: [userAccount.address, tooMuch, minTqdayOut, validAfter, validBefore, salt, sig.v, sig.r, sig.s],
        value: minTqdayOut,
      })
    );
  });

  await t.test('E6: router holds zero tUSD8 and zero tQDAY', async () => {
    const routerTqday = await publicClient.getBalance({ address: routerAddr });
    const routerTusd8 = await publicClient.readContract({
      address: tokenAddr,
      abi: mockToken.abi,
      functionName: 'balanceOf',
      args: [routerAddr],
    });
    assert.equal(routerTqday, 0n);
    assert.equal(routerTusd8, 0n);
  });

  await t.test('E7: no admin functions exist in ABI', async () => {
    const fnNames = routerCompiled.abi.filter(x => x.type === 'function').map(x => x.name).sort();
    assert.deepEqual(fnNames, ['MAX_IN', 'TUSD8', 'refuel']);
  });

  await provider.disconnect();
});
