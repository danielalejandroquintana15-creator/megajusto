> This branch (`english`) is the English UI of MegaJusto. Logic, the on-chain program, and behavior are identical to `main`.

# MegaJusto

**Travel data, pay only for what you use.**

Prototype for the [Dev3pack Solana University Hackathon 2026](https://hack.dev3pack.xyz/) — Santa Cruz, Bolivia venue (deadline: November 29, 2026).

**Authors:** Daniel Alejandro de la Quintana Amelunge, Karla Noelia Choque Temo, Fabio Andres Puma Menchaca, Gabriel Mamani Sandoval (UAGRM, Santa Cruz).

[Live demo](https://danielalejandroquintana15-creator.github.io/megajusto/) · [Program on Solana devnet](https://explorer.solana.com/address/CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv?cluster=devnet)

---

## The problem

When you travel, the usual way to get internet is to buy a fixed eSIM plan (for example 10 GB). If you use 5 GB, **you lose the other 5**. Carrier roaming is even more expensive. In Bolivia there are already eSIM resellers that sell those plans and charge with a QR in bolivianos, but the model is the same: you pay for a closed block and you do not get back what you did not use.

## The solution

MegaJusto is a **pay-per-use layer**:

1. You load a balance into an **on-chain vault on Solana** and set a **total cap** (and, if you want, a **daily cap**).
2. You activate your eSIM (in this prototype, a **test** one: simulated QR and ICCID).
3. As you browse, the app charges **automatic micropayments in 50 MB blocks**. The Solana program guarantees that **you are never charged more than your cap or more than your balance**, and that only an authorized key can charge.
4. If you reach the cap, data is **paused** and the app asks your permission to continue.
5. When you are back, you **withdraw the unused balance instantly**. Every charge becomes a **verifiable receipt** in the Solana Explorer.

**Business model:** the company buys data wholesale and resells it per MB. The risk of unused megabytes is shared across many travelers. It can also be a layer that an existing reseller adds to their product, without changing providers. The blockchain can stay invisible: the traveler tops up with a QR in bolivianos (a simulated on-ramp in this prototype).

<p align="center">
  <img src="docs/screenshots/01-inicio.png" width="280" alt="MegaJusto home screen">
  <img src="docs/screenshots/04-boveda.png" width="280" alt="Vault: balance, cap, and demo wallet on devnet">
</p>
<p align="center">
  <img src="docs/screenshots/06-consumo.png" width="280" alt="Live usage and on-chain receipts">
  <img src="docs/screenshots/07-tope-alcanzado.png" width="280" alt="Data paused when the cap is reached">
  <img src="docs/screenshots/09-retiro.png" width="280" alt="Withdrawal of unused balance">
</p>

## How it works with Solana

The Anchor program `megajusto_vault` holds the balance in a PDA account `["vault", user]`. The traveler deposits, sets the caps, and authorizes a **session key** (in the prototype it lives in the browser; in production it would live on the reseller's backend). That key signs the micropayments **without asking for a Phantom signature every 50 MB**, but the program limits what it can charge.

| Instruction | Who signs | What it does |
|---|---|---|
| `initialize` | traveler | creates the vault, caps, treasury, and charging key |
| `deposit` | traveler | loads a balance |
| `set_caps` | traveler | changes the caps (“allow more”) |
| `charge` | charging key | micropayment to the treasury; **fails** if it would exceed the cap or the balance |
| `withdraw` / `close_vault` | traveler | withdraws what was not used (on close, the rent too) |

**Program on devnet**

- Program ID: [`CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv`](https://explorer.solana.com/address/CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv?cluster=devnet)
- Deploy transaction: [`4GkcuPvs…HbhY`](https://explorer.solana.com/tx/4GkcuPvsAuvPGPuSBovMW5iwCuWiTJSUpXjcpbusES4xtVv8MuF1bzZaSJjnyNRHs5qqmv7K1zdabUPJHyJHbhY?cluster=devnet)
- Treasury (receives the micropayments): `J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe`

The demo scale is **1 USD = 0.001 test SOL**, so a few devnet SOL are enough. In production the balance would be USDC.

## How to try the demo

**Public site:** [https://danielalejandroquintana15-creator.github.io/megajusto/](https://danielalejandroquintana15-creator.github.io/megajusto/) (the live site is deployed from `main` and is in Spanish; this branch has the English UI).

1. Open the app and choose a destination (for example Brazil).
2. On “Your trip vault” leave **Demo mode** (you do not need Phantom).
3. The devnet RPC faucet is **closed** (`requestAirdrop` returns HTTP 410). If your demo wallet has no test SOL:
   - copy the address, request SOL at [faucet.solana.com](https://faucet.solana.com) and wait for the balance to appear, **or**
   - choose **No blockchain** to walk through the whole flow in a local simulation (receipts are marked as “simulated”).
4. Create the vault, install the test eSIM, simulate usage (there is a control to speed up time), reach the cap, authorize a little more, and withdraw the balance when you are back.

You can also connect **Phantom** (Devnet) if you already have test SOL.

## How to run it on your machine

Requirements: Node 20+ (tested with Node 24). For the on-chain part: Solana CLI (Agave 4.x) and Anchor 0.32.1.

```bash
git clone https://github.com/danielalejandroquintana15-creator/megajusto.git
cd megajusto
git checkout english
cd app
npm install
npm run dev          # http://localhost:5173  (points to Solana devnet)
```

**Full demo against a local validator** (real program, unlimited airdrop):

```bash
./scripts/start-localnet.sh    # validator + program + app at http://localhost:5174
```

**On-chain program tests on devnet** (you need a funded local wallet at `~/.config/solana/id.json`; do not upload that key):

```bash
node anchor/tests-onchain-devnet.mjs
```

Optional variables in `app/.env` (there are no secrets; copy from below):

| Variable | Default |
|---|---|
| `VITE_CLUSTER` | `devnet` (or `localnet`) |
| `VITE_RPC_URL` | RPC for that cluster |
| `VITE_PROGRAM_ID` | `CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv` |
| `VITE_TREASURY` | `J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe` |
| `VITE_BASE` | `/` (on GitHub Pages it is built with `/megajusto/`) |

## Android app (APK)

Packaged with **Capacitor** (the web files go inside the APK, base `./`, devnet). Download the APK from the [latest release](https://github.com/danielalejandroquintana15-creator/megajusto/releases/latest) (`MegaJusto-v0.1-debug.apk`), copy the file to your phone and open it; Android will ask you to allow **installing apps from unknown sources** for your browser or file manager.

- Inside the APK, **demo mode (burner wallet)** and **local simulation** work; RPC calls to devnet use the Internet permission.
- There is no Phantom extension in a WebView. **Solana Mobile Wallet Adapter is not included** (pending).
- This is a **debug** APK (signed with the Android debug key), for testing only.

To rebuild it (JDK 21 and Android SDK):

```bash
cd app && npm install
npm run build:android            # web build (base ./) + cap sync
cd android && ./gradlew assembleDebug
# app/android/app/build/outputs/apk/debug/app-debug.apk
```

## What is real and what is simulated

| Part | Status |
|---|---|
| Anchor program (vault, caps, charges, withdrawal) | **Real**, deployed and verified on **devnet** |
| Micropayments and receipts | **Real** on devnet (and on localnet). Each one has a link to the Explorer |
| Currency | Test SOL, demo scale 1 USD = 0.001 SOL. In production it would be USDC. Bs at 6.96 per USD, for reference |
| eSIM (QR, ICCID, LPA) | **Simulated**. It does not connect to a real network |
| Data usage | **Simulated**: profiles (WhatsApp, browsing, maps, social, video) and a speed control |
| Prices per country | **Mock**, not the rates of any provider |
| “Top up with a QR in bolivianos” | **Simulated**. In production an on-ramp would convert Bs → USDC |
| WhatsApp support | Demo button, no real number |
| “No blockchain” mode | Everything happens in the browser, useful if you have no test SOL |

## Architecture

```
app/          Vite + React 19 + Tailwind 4 + @solana/web3.js + wallet-adapter
  lib/program.ts    program client (instructions + decoding, no IDL)
  lib/backends.ts   three backends with the same interface:
                      program → real Anchor program
                      escrow  → real transfers if the program is not deployed
                      local   → in-browser simulation
anchor/programs/megajusto_vault   Rust, Anchor 0.32.1
```

When you open the vault, a single transaction creates the account, sets the caps, deposits, and authorizes the charging key.

## Roadmap

- Add Solana Mobile Wallet Adapter to the Android app and sign a release APK.
- Test with Phantom on a real phone or extension (the automated walkthrough used a demo wallet).
- Move from test SOL to USDC (SPL token) and a real Bs → USDC on-ramp.
- A backend with a wholesale eSIM provider API to read real usage.
- Pro-rate the charge for the last block (today the current block is paid in full).
- Move the session key out of the browser `localStorage` and onto a backend.
