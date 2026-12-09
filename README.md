# Morbile

**Gasless tQDAY refuels for ordinary wallets (EOAs) and agent keys on Aevum Testnet.**

## The Problem

Ordinary MetaMask wallets and AI agent EOAs on Aevum pay gas in native `tQDAY`. If a wallet holds `tUSD8` (6 decimals) and `0 tQDAY`, it cannot approve a token transfer, swap on a DEX, or pay transaction fees. QDay's stablecoin paymasters (`Tusd8Paymaster`, `RingiPaymaster`) serve ERC-4337 smart accounts via `UserOperation`, leaving ordinary EOAs stranded.

Morbile fills that missing capability. The user signs one off-chain EIP-3009 `ReceiveWithAuthorization` message (zero gas needed). Any solver submits it to `RefuelRouter`, which atomically pulls the signed `tUSD8`, forwards it to the solver, and delivers native `tQDAY` to the signer in the same transaction. If the solver underpays or anything mismatches, the entire transaction reverts.

## How Morbile Compares to ERC-4337 Paymasters

| Capability | ERC-4337 Stablecoin Paymasters | Morbile (`RefuelRouter`) |
|---|---|---|
| Target wallet type | Smart contract accounts (`UserOperation`) | Ordinary EOAs and agent private keys |
| Account migration needed | Yes (must deploy or wrap in smart account) | None (works with any existing EOA) |
| Execution model | Bundler + EntryPoint + Paymaster | Permissionless single-call atomic swap |
| Trust assumption | Paymaster owner sets rate and holds deposits | Immutable contract; user signs exact `minTqdayOut` |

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
| **E1** | Solver underpays (`msg.value < minTqdayOut`) reverts | `RefuelRouter.UnderDelivered()` | Unit test + live revert tx `0x362b...3674` |
| **E2** | Replayed authorization reverts | `tUSD8` authorization nonce state | Unit test + live revert tx `0x7eb1...2c19` |
| **E3** | Expired or not-yet-valid authorization reverts | `tUSD8` `validAfter` / `validBefore` | Unit test + live revert tx `0x84a5...e565` |
| **E4** | Tampered amount, recipient, or `minTqdayOut` reverts | Recomputed `nonce` breaks signature | Unit test + live revert tx `0x4645...2f93` |
| **E5** | `tusd8In > MAX_IN` (`1_000_000`) reverts | `RefuelRouter.ExceedsMaxIn()` | Unit test + live revert tx `0xe5c4...54ef` |
| **E6** | Router holds `0 tUSD8` and `0 tQDAY` after every call | Atomic pass-through + no `receive()` | Unit test + live balance check |
| **E7** | No admin, owner, pause, or upgrade functions exist | Contract ABI (`TUSD8`, `MAX_IN`, `refuel`) | Unit test + verified Blockscout ABI |

## Deployed Addresses (Aevum Testnet, Chain ID 44005)

- **RefuelRouter (REAL, Verified)**: [`0x519bd42d109bc963383d6e25a9005d73a589c132`](https://explorer-test.qday.info/address/0x519bd42d109bc963383d6e25a9005d73a589c132?tab=contract)
- **tUSD8 Token (REAL, 6 decimals)**: [`0x456569838f1d43009A91ebA4263147Afd7233483`](https://explorer-test.qday.info/address/0x456569838f1d43009A91ebA4263147Afd7233483)
- **RPC**: `https://rpc-test.qday.info` (Chain ID `44005`, Shanghai EVM)
- **Explorer**: `https://explorer-test.qday.info`

## Fixed Quote Economics

- **Quote**: `0.40 tUSD8` (`400000` raw) for `0.02 tQDAY` (`20000000000000000` wei).
- **Effective rate**: `20 tUSD8` per `1 tQDAY`, confirmed on-chain via `RingiPaymaster.tokenPerNative` (`20000000`).
- **Gas overhead**: With Aevum's `~7 wei` base fee and `1 gwei` priority fee, `134,565` gas costs `~0.000135 tQDAY`, leaving ample spread for the solver while `0.02 tQDAY` funds over 100 ordinary EOA transactions for the user.

## Honest Limits

1. `tQDAY` is a free testnet gas token with no market price; refueling becomes economically necessary on mainnet where gas has real cost.
2. The exchange rate is a `FIXED QUOTE`, not a live oracle feed (Aevum Testnet has no price oracle).
3. The hosted solver API is a centralized convenience endpoint for the demo, while `RefuelRouter` itself is completely permissionless so anyone can run a competing solver.
4. Rate limits, per-IP caps, and solver float checks in `src/lib/policy.ts` are `SERVER POLICY`, not on-chain rules.

## Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env.local`):

```bash
SOLVER_PRIVATE_KEY=0x...
AEVUM_RPC_URL=https://rpc-test.qday.info
NEXT_PUBLIC_ROUTER_ADDRESS=0x519bd42d109bc963383d6e25a9005d73a589c132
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

See [EVIDENCE.md](./EVIDENCE.md) for the complete list of live transaction hashes and Blockscout links, and [REAL_VS_MOCKED.md](./REAL_VS_MOCKED.md) for component classification.

## Appendix: Aevum Field Findings

### 1. `tUSD8` EIP-712 Domain Separator (`0x1901`)
An earlier unconfirmed probe claimed `tUSD8` might reject standard `0x1901` EIP-712 digests. In Gate 1 (`g1cde-probe.mjs`), we verified on-chain that `tUSD8.DOMAIN_SEPARATOR()` equals `0x7838e6c46f8f9874236c9747d9896552a03d22c7c3e701b198879de2cb658022` (standard EIP-712 with `name: "tUSD8"`, `version: "2"`, `chainId: 44005`, `verifyingContract: 0x456569838f1d43009A91ebA4263147Afd7233483`). Calling `receiveWithAuthorization` **succeeded** with the `0x1901` prefix (`0xdff5...ff8f` and `0x72c1...cfd1`) and **reverted** without it (`0x34ac...6ced`).

### 2. `tUSD8` Decimals & Priority Fee Traps
- `tUSD8` uses **6 decimals**, not 18. Always use `parseUnits(value, 6)` rather than `parseEther`.
- Aevum's base fee is `~7 wei`, while blocks require pricing from the `1 gwei` priority fee (`maxPriorityFeePerGas: parseGwei("1")`).
- Python's default HTTP user agent receives `HTTP 403` from `https://rpc-test.qday.info`; all Morbile scripts use Node + `viem`.
