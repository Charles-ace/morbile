# Morbile

**Gasless tQDAY refuels for ordinary wallets (EOAs) and agent keys on Aevum Testnet.**

## The Problem

Ordinary MetaMask wallets and AI agent EOAs on Aevum pay gas in native `tQDAY`. If a wallet holds `tUSD8` (6 decimals) and `0 tQDAY`, it cannot approve a token transfer, swap on a DEX, or pay transaction fees. QDay's stablecoin paymasters serve ERC-4337 smart accounts via `UserOperation`, leaving ordinary EOAs stranded.

Morbile fills that missing capability. The user signs one off-chain EIP-3009 `ReceiveWithAuthorization` message (zero gas needed). Any solver submits it to `RefuelRouter`, which atomically pulls the signed `tUSD8`, forwards it to the solver, and delivers native `tQDAY` to the signer in the same transaction. If the solver underpays or anything mismatches, the entire transaction reverts.

## Neighbours & Positioning

We inspected deployed Aevum contracts on Blockscout and public starter-kit repositories on December 9, 2026:

| Project / Contract | What It Does | Why Morbile Is Different |
|---|---|---|
| `RingiPaymaster` (`0x9E6f71627d237652Aa9d8B0cF314969E27dfF25c`) | Confirmed from Blockscout ABI to expose `validatePaymasterUserOp(tuple userOp, bytes32 userOpHash, uint256 maxCost)` and `entryPoint`. | ERC-4337 paymaster: requires an ERC-4337 smart account `UserOperation` sender, not an ordinary EOA. |
| `Tusd8Paymaster` (`0x64a3B2Cc125Cd14B51Ec5e0B4ecAc2904de1e4f0`) & `TUSD8Paymaster` (`0x8a33919ec8020134D82b32a48EDE321D58982180`) | Confirmed from Blockscout ABIs to expose `validatePaymasterUserOp(...)` and `entryPoint`. | ERC-4337 paymasters for smart contract accounts. |
| `qday-io/aevum-starter-kit` relayer (`examples/src/pay-gasless.ts` / `Checkout.payWithAuthorization`) | Buyer signs an EIP-3009 `ReceiveWithAuthorization` to pay a merchant checkout contract while the relayer pays gas for that checkout call. | Settles a merchant `tUSD8` payment; does not deliver native `tQDAY` to the signer's EOA. |
| **Morbile (`RefuelRouter`)** | User signs EIP-3009 committing to `minTqdayOut` inside the nonce; solver delivers native `tQDAY` directly to the EOA in 1 tx. | Works for ordinary EOAs and agent keys with `0 tQDAY`, with no smart-account migration. |

### Why This Matters on Aevum (EIP-7702 vs Pre-Cancun EVM)

On newer Ethereum (post-Pectra), EIP-7702 lets ordinary EOAs delegate to smart-account code and use ERC-4337 paymasters directly. On Aevum Testnet, **OBSERVED** on block `0x50ff5b` (`5,308,251` on `https://rpc-test.qday.info`), post-Cancun/post-Prague header fields (`blobGasUsed`, `excessBlobGas`, `requestsHash`) are absent (`undefined`), consistent with a pre-Cancun (`shanghai`) EVM where ordinary EOAs cannot use EIP-7702 delegation.

## Architecture

```mermaid
flowchart LR
    U["0-Gas EOA / Agent"] -->|"1. Sign EIP-3009 (off-chain)"| S["Hosted Solver API (/api/refuel)"]
    S -->|"2. Call refuel() + msg.value tQDAY"| R["RefuelRouter (Immutable)"]
    R -->|"3. Recompute nonce & pull tUSD8"| T["tUSD8 Contract (EIP-3009)"]
    R -->|"4. Forward tUSD8"| S
    R -->|"5. Deliver msg.value tQDAY"| U
```

## Immutable Mechanism (`contracts/RefuelRouter.sol`)

Compiled with `solc 0.8.24`, `evmVersion = shanghai`. No owner, no admin, no upgradeability, no pause switch, and no `receive()` fallback.

`refuel(user, tusd8In, minTqdayOut, validAfter, validBefore, salt, v, r, s) payable`:
1. Requires `minTqdayOut > 0` and `msg.value >= minTqdayOut` (otherwise reverts `UnderDelivered()`).
2. Requires `tusd8In > 0` and `tusd8In <= MAX_IN` (`1_000_000`, equal to `1.000000 tUSD8`).
3. Recomputes `nonce = keccak256(abi.encode(block.chainid, address(this), user, tusd8In, minTqdayOut, salt))`. The signer commits to `minTqdayOut` inside the EIP-3009 nonce, so a solver cannot lower the payout.
4. Calls `tUSD8.receiveWithAuthorization(user, address(this), tusd8In, validAfter, validBefore, nonce, v, r, s)`.
5. Transfers `tusd8In` `tUSD8` to `msg.sender` (the solver).
6. Sends `msg.value` `tQDAY` to `user` via low-level call, reverting `NativeTransferFailed()` on failure.
7. Emits `Refueled(user, msg.sender, tusd8In, msg.value, nonce)`.
8. Protected by a `nonReentrant` lock.

## Enforcement Checks (E1 to E7)

| Check | Guarantee | Where Enforced | Verification |
|---|---|---|---|
| **E1** | Solver underpays (`msg.value < minTqdayOut`) reverts | `RefuelRouter.UnderDelivered()` | Unit test + live revert tx `0x362b...3674` (`UnderDelivered()`) |
| **E2** | Replayed authorization reverts | `tUSD8` authorization nonce state | Unit test + live revert tx `0x7eb1...2c19` (`FiatTokenV2: authorization is used or canceled`) |
| **E3** | Expired or not-yet-valid authorization reverts | `tUSD8` `validAfter` / `validBefore` | Unit test + live revert tx `0x84a5...e565` (`FiatTokenV2: authorization is expired`) |
| **E4** | Tampered amount, recipient, or `minTqdayOut` reverts | Recomputed `nonce` breaks signature | Unit test + live revert tx `0x4645...2f93` (`FiatTokenV2: invalid signature`) |
| **E5** | `tusd8In > MAX_IN` (`1_000_000`) reverts | `RefuelRouter.ExceedsMaxIn()` | Unit test + live revert tx `0xe5c4...54ef` (`ExceedsMaxIn()`) |
| **E6** | Router holds `0 tUSD8` and `0 tQDAY` after every call | Atomic pass-through + no `receive()` | Unit test + live balance check |
| **E7** | No admin, owner, pause, or upgrade functions exist | Contract ABI (`TUSD8`, `MAX_IN`, `refuel`) | Unit test + verified Blockscout ABI |

## Deployed Addresses (Aevum Testnet, Chain ID 44005)

- **RefuelRouter (REAL, Verified)**: [`0x519bd42d109bc963383d6e25a9005d73a589c132`](https://explorer-test.qday.info/address/0x519bd42d109bc963383d6e25a9005d73a589c132?tab=contract)
- **tUSD8 Token (REAL, 6 decimals)**: [`0x456569838f1d43009A91ebA4263147Afd7233483`](https://explorer-test.qday.info/address/0x456569838f1d43009A91ebA4263147Afd7233483)
- **RPC**: `https://rpc-test.qday.info` (Chain ID `44005`)
- **Explorer**: `https://explorer-test.qday.info`

## Fixed Quote & Measured Gas Arithmetic

- **Quote**: `0.40 tUSD8` (`400000` raw) for `0.02 tQDAY` (`20000000000000000` wei).
- **Effective rate**: `20 tUSD8` per `1 tQDAY`, confirmed on-chain via `RingiPaymaster.tokenPerNative` (`20000000`).
- **Measured `tUSD8` transfer cost**: From live receipt `0x46da7519bb13752f91d921c7ba51800aadbaede3061ae5a6f110b7238cb046fc`, a `tUSD8.transfer` used `45,283` gas at `effectiveGasPrice = 1,000,000,007 wei` (`1 gwei` priority fee + `7 wei` base fee), costing `45,283 * 1,000,000,007 = 45,283,000,316,981 wei` (`0.000045283000316981 tQDAY`).
- **Transactions funded by `0.02 tQDAY`**: `20,000,000,000,000,000 / 45,283,000,316,981 = 441` warm-slot `tUSD8` transfers (or `320` cold-slot transfers at `62,383` gas measured in receipt `0xe9aacd0e2dbcece3d57f4b22e2aa146598fd41c3aca990721b39ba7f3a526e5b`).

## Collision & Prior-Art Sweep

- **On-chain Blockscout sweep (2026-12-09)**: `node g1b-sweep.mjs` scanned `575` verified smart contracts on `https://explorer-test.qday.info` (`g1b-sweep-results.json`, search terms: `refuel`, `gas`, `topup`, `swap`, `relay`, `sponsor`, `receiveWithAuthorization`, `paymaster`, `poison`, `validAfter`, `cancelAuthorization`, `transferWithAuthorization`, `entrypoint`, `permit`) and found none among `575` verified contracts on `2026-12-09` that swap `tUSD8` for native `tQDAY` or deliver native gas for a signed authorization.
- **GitHub & DoraHacks check (2026-12-09)**: `node scripts/collision-search.mjs` (`collision-check-2026-12-09.json`) found `0` repos for `"refuel aevum"`, `1` adjacent checkout repo for `"tUSD8 tQDAY"` (`rozetkaaaa/aevum-payflow`, invoice/escrow checkout), and `1` shop checkout repo for `"gas aevum"` (`KumailQazi/dukaan-pay-aevum`).
- **Deep GitHub Solidity & prior-art check (2026-12-10)**: `node scripts/deep-collision-check.mjs` (`deep-collision-2026-12-10.json`) scanned `130` unique GitHub repositories (`66` Solidity repositories) from `"refuel aevum"` and `"tUSD8 tQDAY"` code searches for contracts containing both `receiveWithAuthorization`/`transferWithAuthorization` and native `msg.value` transfers (`shortlist: 0`), and inspected `gasrescue/gasrescue-contracts` (Ethereum/Base/Arbitrum Uniswap V3 gasless swap relay, not Aevum) and `chase-manning/hype-fuel` (HyperEVM chain `999` `USDC` to `HYPE` refuel via HyperCore precompiles and UUPS proxy, not Aevum). On `2026-12-10`, we checked `575` verified Blockscout contracts on Aevum and `130` unique GitHub repositories (`66` with Solidity contracts), plus `gasrescue/gasrescue-contracts` and `chase-manning/hype-fuel`, finding no Aevum `tUSD8`-to-`tQDAY` refuel contract; the DoraHacks Aevum Builder Challenge #1 Builds tab could not be listed automatically because it returned `HTTP 405` behind an anti-bot verification gate.

## Honest Limits

1. `tQDAY` is a free testnet gas token with no market price; refueling becomes economically necessary on mainnet where gas has real cost.
2. The exchange rate is a `FIXED QUOTE`, not a live oracle feed (Aevum Testnet has no price oracle).
3. The hosted solver API is a centralized convenience endpoint for the demo, while `RefuelRouter` itself is completely permissionless so anyone can run a competing solver.
4. Rate limits, per-IP caps, daily caps, and solver float checks in `src/lib/policy.ts` are `SERVER POLICY`, not on-chain rules.

## Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env.local`):

```bash
SOLVER_PRIVATE_KEY=0x...
AEVUM_RPC_URL=https://rpc-test.qday.info
NEXT_PUBLIC_ROUTER_ADDRESS=0x519bd42d109bc963383d6e25a9005d73a589c132
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

## Reproduction Steps

```bash
# 1. Install dependencies
npm install

# 2. Compile RefuelRouter (solc 0.8.24, shanghai)
npm run compile

# 3. Run local Shanghai EVM unit test suite (E1 to E7)
npm test

# 4. Build and start the web app + solver API
npm run build
npm run start

# 5. Run the plain agent self-refuel script (in another terminal)
MORBILE_API_URL=http://localhost:3000 node scripts/agent-refuel.mjs
```

## Transaction Ledger & Test Matrix

See [EVIDENCE.md](./EVIDENCE.md) for the complete list of live transaction hashes, decoded revert reasons, and Blockscout links, and [REAL_VS_MOCKED.md](./REAL_VS_MOCKED.md) for component classification.

## Prior Work

The landing page structure and `/app` stepped console UI were adapted from [`Enoch208/selo`](https://github.com/Enoch208/selo) (created `2026-09-27`, prior to the Aevum Builder Challenge window) with written permission from the author. See [NOTICE](./NOTICE). All smart contracts (`RefuelRouter.sol`), solver API routes, tests, and Aevum integration code were written inside the challenge build window.

## Appendix: Observed Aevum Field Notes

### 1. `tUSD8` EIP-712 Domain Separator (`0x1901`)
**OBSERVED**: `tUSD8.DOMAIN_SEPARATOR()` equals `0x7838e6c46f8f9874236c9747d9896552a03d22c7c3e701b198879de2cb658022`, matching standard EIP-712 (`name: "tUSD8"`, `version: "2"`, `chainId: 44005`, `verifyingContract: 0x456569838f1d43009A91ebA4263147Afd7233483`). Calling `receiveWithAuthorization` **succeeded** with the standard `0x1901` prefix (`0xdff5...ff8f` and `0x72c1...cfd1`) and **reverted** without it (`0x34ac...6ced`).

### 2. Observed RPC & Token Constraints
- `tUSD8.decimals()` returns `6`; use `parseUnits(value, 6)`.
- Block `baseFeePerGas` is `7 wei`, while transactions require a `1 gwei` priority fee (`maxPriorityFeePerGas: parseGwei("1")`).
- Python's default `urllib.request` client receives `HTTP Error 403: Forbidden` from `https://rpc-test.qday.info`; all Morbile scripts use Node + `viem`.
