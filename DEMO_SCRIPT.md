# Morbile 3-Minute Demo Script

Target runtime: **3:00** (180 seconds). Read the honesty tags (**REAL**, **SEEDED**, **FIXED QUOTE**, **SERVER POLICY**) out loud so judges know exactly what is on-chain versus demo policy.

---

## 0:00 - 0:15 | Landing Page (15 seconds)

- **Screen**: Open `https://morbile.vercel.app`.
- **Narration**:
  > "Ordinary EOAs and AI agent wallets on Aevum pay gas in `tQDAY`. If a wallet holds `tUSD8` and zero `tQDAY`, it is stuck, because QDay's paymasters only serve ERC-4337 smart accounts. Morbile fixes that in one transaction through an immutable `RefuelRouter` contract on Aevum Testnet."
- **Action**: Click **Launch App** (`https://morbile.vercel.app/app`).

---

## 0:15 - 1:15 | Live Judge Flow: Seed to Refuel (60 seconds)

- **Screen**: `/app` stepped console.
- **Narration & Actions**:
  1. *(Step 1)* Click **Create a demo wallet**.
     > "First, we generate a fresh throwaway wallet in the browser. It holds `0 tUSD8` and `0 tQDAY`."
  2. *(Step 2)* Click **Seed Demo Wallet (0.40 tUSD8)**.
     > "For the demo, `/api/seed` sends `0.40 tUSD8` to that wallet. This part is **SEEDED** and guarded by **SERVER POLICY** rate limits in Upstash Redis so judges need no pre-funded wallet. Notice the wallet still holds `0 tQDAY`."
  3. *(Step 3)* Click **Refuel (0.40 tUSD8 -> 0.02 tQDAY)**.
     > "Now the browser wallet signs one off-chain EIP-3009 `ReceiveWithAuthorization` message for `0.40 tUSD8` committing to `minTqdayOut = 0.02 tQDAY` inside the nonce. The quote (`0.40 : 0.02`) is a **FIXED QUOTE** matching `RingiPaymaster`, and the transaction itself is **REAL** on Aevum 44005."
  4. Show the confirmed transaction hash, explorer link, and updated balances (`0.00 tUSD8`, `0.02 tQDAY`).

---

## 1:15 - 2:00 | Four Cheat Buttons & Real Reverts (45 seconds)

- **Screen**: Step 4 ("Try to cheat" panel on `/app`).
- **Narration & Actions**:
  > "Nothing here is client-side mocked. Each cheat button runs a live `eth_call` RPC simulation against the deployed `RefuelRouter` on Aevum and pairs it with a link to our captured mined reverted transaction (`E1` to `E4`)."
  1. Click **Solver underpays** -> read decoded revert: `UnderDelivered()`.
  2. Click **Replay authorization** -> read decoded revert: `FiatTokenV2: authorization is used or canceled`.
  3. Click **Expired authorization** -> read decoded revert: `FiatTokenV2: authorization is expired`.
  4. Click **Tampered minimum** -> read decoded revert: `FiatTokenV2: invalid signature`.

---

## 2:00 - 2:30 | Blockscout Explorer Verification (30 seconds)

- **Screen**: Switch to 3 pre-opened Blockscout tabs:
  1. **Verified `RefuelRouter` contract** (`0x519bd42d109bc963383d6e25a9005d73a589c132?tab=contract`): point out `shanghai` EVM, `0.8.24`, and the ABI (`MAX_IN`, `TUSD8`, `refuel` only: no owner, no admin, no pause).
  2. **FIRST PROOF tx** (`0x2d46ffc5f42b790384899aa5364fda04f58e6397d585718acd173dd850a22717`): show `0.40 tUSD8` in/out and `0.02 tQDAY` delivered.
  3. **E1 Reverted tx** (`0x362b563a5c11afce112043604877992dbbcb81f5dc1e80ec8825218d6cd93674`): show `UnderDelivered()` on chain.

---

## 2:30 - 3:00 | Honest Limits & Closing (30 seconds)

- **Narration**:
  > "To be transparent about limits: `tQDAY` is a free testnet token, so gas refueling matters most on mainnet; our demo uses a **FIXED QUOTE** because Aevum has no price oracle; and while our hosted solver is centralized for convenience, `RefuelRouter` is permissionless so anyone can run a solver. Zero admin keys, zero retained router balance, and `0 -> 0.02 tQDAY` in one signature."
