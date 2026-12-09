# REAL vs MOCKED

Every component of **Morbile** is tagged below according to what is enforced on-chain versus what is seeded, fixed, or server policy.

| Component | Tag | Note |
|---|---|---|
| `RefuelRouter` contract | **REAL** | Deployed on Aevum Testnet (Chain ID 44005) at `0x519bd42d109bc963383d6e25a9005d73a589c132`, source verified on Blockscout. |
| `tUSD8` authorization (EIP-3009) | **REAL** | Live `tUSD8` proxy (`0x456569838f1d43009A91ebA4263147Afd7233483`), 6 decimals, standard `0x1901` EIP-712 digest verified on-chain. |
| Solver service and its transactions | **REAL** | Live transactions broadcast on Aevum Testnet via `viem` (`POST /api/refuel`). |
| Solver `tQDAY` float | **REAL, testnet tokens** | Funded from the QDay faucet for testnet gas and delivery. |
| Exchange rate (`0.40 tUSD8 : 0.02 tQDAY`) | **FIXED QUOTE** | Static 20:1 quote matching `RingiPaymaster.tokenPerNative` (`20000000`). No price oracle exists on Aevum, and `tQDAY` has no market price. |
| Demo wallet seeding (`0.50 tUSD8`) | **SEEDED** | `/api/seed` sends `0.50 tUSD8` to a fresh throwaway browser wallet so judges need no funded wallet. |
| Agent demo (`scripts/agent-refuel.mjs`) | **SCRIPT** | A plain Node + `viem` script that creates a 0-gas EOA, seeds, signs, and refuels itself. Not an LLM. |
| Rate limits and float guard (`src/lib/policy.ts`) | **SERVER POLICY** | Off-chain IP/address caps and solver float checks in the API layer, not on-chain contract enforcement. |
