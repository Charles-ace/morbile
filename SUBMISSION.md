# Morbile - DoraHacks Submission Copy

- **Event**: Aevum Builder Challenge #1 (QDay, DoraHacks)
- **Track**: Open Innovation
- **Project Name**: Morbile
- **Live App**: https://morbile.vercel.app
- **GitHub Repository**: https://github.com/Charles-ace/morbile
- **Verified Contract (`RefuelRouter`, Aevum 44005)**: https://explorer-test.qday.info/address/0x519bd42d109bc963383d6e25a9005d73a589c132?tab=contract

## Project Description (~150 words)

Ordinary wallets (EOAs) and AI agent keys on Aevum pay gas in native `tQDAY`. If a wallet holds `tUSD8` and `0 tQDAY`, it is stranded: it cannot approve a token transfer, swap, or send a transaction, while QDay's existing stablecoin paymasters (`RingiPaymaster`, `Tusd8Paymaster`) only serve ERC-4337 smart accounts.

Morbile solves this in one atomic transaction without smart-account migration. A `0 tQDAY` wallet signs one off-chain EIP-3009 `ReceiveWithAuthorization` message for `tUSD8`, committing to `minTqdayOut` inside the authorization `nonce`. Any permissionless solver calls `RefuelRouter.refuel()` with `msg.value >= minTqdayOut`. In a single transaction, `RefuelRouter` pulls the signed `tUSD8`, forwards it to the solver, and sends native `tQDAY` to the signer. If the solver underpays, replays, expires, or tampers with any parameter, the transaction reverts atomically. `RefuelRouter` is immutable, verified on Blockscout (`shanghai`), holds zero balance, and has zero admin functions.

## Proof Transaction Hashes (Aevum Testnet 44005)

- **RefuelRouter Deploy**: `0x1f4f5e5227d2e0797bbe148de23f2a3e14bceefcba2babfca7d3a4a7ef19a480`
- **FIRST PROOF (0 tQDAY -> 0.02 tQDAY for 0.40 tUSD8)**: `0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717`
- **E1 Revert (Solver underpays, `UnderDelivered()`)**: `0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674`
- **E2 Revert (Replayed authorization)**: `0x7eb11d899cfc3ebb71f9a79164ce2f85f7cbf029753a27373200bb00f0962c19`
- **E3 Revert (Expired authorization)**: `0x84a5755a6184bafa32220d4d844d0a48949dfa964b5318b33af9fddff5ece565`
- **E4 Revert (Tampered `minTqdayOut`)**: `0x46453b0affea655f8341e7f7e77089aeee6ff4d3fae2beaa531ff22948002f93`
- **E5 Revert (`tusd8In > MAX_IN`, `ExceedsMaxIn()`)**: `0xe5c4641500f41bb00c84e31bb2ee044febe6eb27f43b10e26cf034f438fa54ef`
- **Live Browser Refuel (`/app`)**: `0xa365537880f56aef4d05b8af273ef837b40521b18b91ad5e133d3e1529aefdf1`
- **Agent Self-Refuel (`scripts/agent-refuel.mjs`)**: `0x993d667682453765e3b4a9aae6940c8e9045d8e0a99dfc731a145edd09f54dcd`
