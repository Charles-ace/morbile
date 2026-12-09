# EVIDENCE

All on-chain transactions below were executed live on **Aevum Testnet (Chain ID 44005)** and verified via RPC and Blockscout (`https://explorer-test.qday.info`).

## Deployed Contracts

| Contract | Tag | Address | Blockscout |
|---|---|---|---|
| `RefuelRouter` | **REAL** | `0x519bd42d109bc963383d6e25a9005d73a589c132` | [Verified Source](https://explorer-test.qday.info/address/0x519bd42d109bc963383d6e25a9005d73a589c132?tab=contract) |
| `ProbeReceiver` (Gate 1) | **REAL** | `0xcd35981d87029cc1820ab945418be59e9005d438` | [Verified Source](https://explorer-test.qday.info/address/0xcd35981d87029cc1820ab945418be59e9005d438?tab=contract) |
| `tUSD8` (Proxy) | **REAL** | `0x456569838f1d43009A91ebA4263147Afd7233483` | [Explorer](https://explorer-test.qday.info/address/0x456569838f1d43009A91ebA4263147Afd7233483) |

## Block 2: FIRST PROOF & Enforced Reverts (E1 to E5)

| Label | Result | Transaction Hash | Explorer Link |
|---|---|---|---|
| `RefuelRouter` deploy | `success` | `0x1f4f5e5227d2e0797bbe148de23f2a3e14bceefcba2babfca7d3a4a7ef19a480` | [View tx](https://explorer-test.qday.info/tx/0x1f4f5e5227d2e0797bbe148de23f2a3e14bceefcba2babfca7d3a4a7ef19a480) |
| **FIRST PROOF** (0 tQDAY -> 0.02 tQDAY for 0.40 tUSD8) | `success` | `0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717` | [View tx](https://explorer-test.qday.info/tx/0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717) |
| **E1**: Solver underpays (`0.01 < 0.02`) | `reverted` | `0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674` | [View tx](https://explorer-test.qday.info/tx/0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674) |
| **E2**: Replayed authorization | `reverted` | `0x7eb11d899cfc3ebb71f9a79164ce2f85f7cbf029753a27373200bb00f0962c19` | [View tx](https://explorer-test.qday.info/tx/0x7eb11d899cfc3ebb71f9a79164ce2f85f7cbf029753a27373200bb00f0962c19) |
| **E3**: Expired authorization | `reverted` | `0x84a5755a6184bafa32220d4d844d0a48949dfa964b5318b33af9fddff5ece565` | [View tx](https://explorer-test.qday.info/tx/0x84a5755a6184bafa32220d4d844d0a48949dfa964b5318b33af9fddff5ece565) |
| **E4**: Tampered `minTqdayOut` | `reverted` | `0x46453b0affea655f8341e7f7e77089aeee6ff4d3fae2beaa531ff22948002f93` | [View tx](https://explorer-test.qday.info/tx/0x46453b0affea655f8341e7f7e77089aeee6ff4d3fae2beaa531ff22948002f93) |
| **E5**: `tusd8In` above `MAX_IN` | `reverted` | `0xe5c4641500f41bb00c84e31bb2ee044febe6eb27f43b10e26cf034f438fa54ef` | [View tx](https://explorer-test.qday.info/tx/0xe5c4641500f41bb00c84e31bb2ee044febe6eb27f43b10e26cf034f438fa54ef) |

## Decoded Revert Reasons (Replayed via `eth_call` at `blockNumber - 1`)

Verified via `node scripts/decode-reverts.mjs` against `https://rpc-test.qday.info`:

| Check | Transaction Hash | Pre-Block | Raw Revert Data | Decoded Revert Reason |
|---|---|---|---|---|
| **E1** | `0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674` | `5261725` | `0x9d9a9064` | `UnderDelivered()` |
| **E2** | `0x7eb11d899cfc3ebb71f9a79164ce2f85f7cbf029753a27373200bb00f0962c19` | `5261730` | `0x08c379a0...` | `Error(FiatTokenV2: authorization is used or canceled)` |
| **E3** | `0x84a5755a6184bafa32220d4d844d0a48949dfa964b5318b33af9fddff5ece565` | `5261732` | `0x08c379a0...` | `Error(FiatTokenV2: authorization is expired)` |
| **E4** | `0x46453b0affea655f8341e7f7e77089aeee6ff4d3fae2beaa531ff22948002f93` | `5261734` | `0x08c379a0...` | `Error(FiatTokenV2: invalid signature)` |
| **E5** | `0xe5c4641500f41bb00c84e31bb2ee044febe6eb27f43b10e26cf034f438fa54ef` | `5261736` | `0x8235c76a` | `ExceedsMaxIn()` |

## Browser Judge Path (`/app` Live End-to-End Run)

| Step | Tag | Transaction Hash | Explorer Link |
|---|---|---|---|
| Seed `0.50 tUSD8` (prior build) to `0xE48D9094e11868D07e696150CD983a7a3956B531` | `SEEDED` | `0xb72a9f4ab9fd5eb21c0af5d372ae3cd25b700c3dbc3f33b5a6d8e1e7be5afd78` | [View tx](https://explorer-test.qday.info/tx/0xb72a9f4ab9fd5eb21c0af5d372ae3cd25b700c3dbc3f33b5a6d8e1e7be5afd78) |
| Browser refuel (`0.40 tUSD8 -> 0.02 tQDAY`, `0 -> 0.02 tQDAY`) | `REAL` | `0xa365537880f56aef4d05b8af273ef837b40521b18b91ad5e133d3e1529aefdf1` | [View tx](https://explorer-test.qday.info/tx/0xa365537880f56aef4d05b8af273ef837b40521b18b91ad5e133d3e1529aefdf1) |

## Agent Self-Refuel Demo (`scripts/agent-refuel.mjs`)

| Step | Tag | Transaction Hash | Explorer Link |
|---|---|---|---|
| Seed `0.50 tUSD8` (prior build) to `0xa14731b2DD7DA0688B475b9BD1e5Ea787F7209c1` | `SEEDED` | `0x5d53a8cc0beb67d54aa7c55e77d24a8ce0579b3e5bfd6bb317a31c6c029c8a02` | [View tx](https://explorer-test.qday.info/tx/0x5d53a8cc0beb67d54aa7c55e77d24a8ce0579b3e5bfd6bb317a31c6c029c8a02) |
| Agent self-refuel (`0.40 tUSD8 -> 0.02 tQDAY`) | `REAL` | `0x993d667682453765e3b4a9aae6940c8e9045d8e0a99dfc731a145edd09f54dcd` | [View tx](https://explorer-test.qday.info/tx/0x993d667682453765e3b4a9aae6940c8e9045d8e0a99dfc731a145edd09f54dcd) |

## Gate 1 Probes (G1c & G1d)

| Probe | Result | Transaction Hash | Explorer Link |
|---|---|---|---|
| `ProbeReceiver` deploy | `success` | `0xa39413eef7383402da3889da83e31cbf3a234b3b36a10829fac1db98e3466d24` | [View tx](https://explorer-test.qday.info/tx/0xa39413eef7383402da3889da83e31cbf3a234b3b36a10829fac1db98e3466d24) |
| G1c `receiveWithAuthorization` (`v,r,s`, `0x1901`) | `success` | `0xdff5d9872042fcf188d8ded3f627b432bb1035a08fed57bfa4faa2650522ff8f` | [View tx](https://explorer-test.qday.info/tx/0xdff5d9872042fcf188d8ded3f627b432bb1035a08fed57bfa4faa2650522ff8f) |
| G1c replay | `reverted` | `0xf74631d88985dafac9e40945cd114fa91093a1b9c8384282fa88954a99d4fab0` | [View tx](https://explorer-test.qday.info/tx/0xf74631d88985dafac9e40945cd114fa91093a1b9c8384282fa88954a99d4fab0) |
| G1c without `0x1901` prefix | `reverted` | `0x34ac18e53e3670f6afef78bffb3129ba8ba500ab9d139095fc854dfe58e96ced` | [View tx](https://explorer-test.qday.info/tx/0x34ac18e53e3670f6afef78bffb3129ba8ba500ab9d139095fc854dfe58e96ced) |
| G1c `receiveWithAuthorization` (`bytes` signature) | `success` | `0x72c1bc3d3ff5b6a0133aee7725dbccc2622aea085bcf5dba3d6410bfe27bcfd1` | [View tx](https://explorer-test.qday.info/tx/0x72c1bc3d3ff5b6a0133aee7725dbccc2622aea085bcf5dba3d6410bfe27bcfd1) |
| G1c `transferWithAuthorization` (`v,r,s`) | `success` | `0xa28496d0efa39da1f1c4e3b78ddb205a85d098d71e9edafc98786ff93b480ed2` | [View tx](https://explorer-test.qday.info/tx/0xa28496d0efa39da1f1c4e3b78ddb205a85d098d71e9edafc98786ff93b480ed2) |
| G1c `cancelAuthorization` | `success` | `0x0878d2cca1a8bc6109db13423c81b5d352b63a02a4947889d652137a6bd2fae7` | [View tx](https://explorer-test.qday.info/tx/0x0878d2cca1a8bc6109db13423c81b5d352b63a02a4947889d652137a6bd2fae7) |
| G1c execute after `cancelAuthorization` | `reverted` | `0xade2374fa4ba6ae24e681ecae93a78eca924ddb0a1350cc4da742d186bce281f` | [View tx](https://explorer-test.qday.info/tx/0xade2374fa4ba6ae24e681ecae93a78eca924ddb0a1350cc4da742d186bce281f) |
| G1d native delivery (`0.001 tQDAY` to 0-balance address) | `success` | `0x777e95ace6e7ba217f1836f22f131a84920a5cd7972606cc6bafd0fa2172da01` | [View tx](https://explorer-test.qday.info/tx/0x777e95ace6e7ba217f1836f22f131a84920a5cd7972606cc6bafd0fa2172da01) |
