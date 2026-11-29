# MegaJusto

**Travel data. Pay only for what you use.**

Prototype for the [Dev3pack Global Solana Hackathon 2026](https://hack.dev3pack.xyz/) — Bolivia station, Universidad NUR, Santa Cruz (submission deadline: 29 November 2026).

**Team:** Daniel Alejandro de la Quintana Amelunge, Karla Noelia Choque Temo, Fabio Andres Puma Menchaca, Gabriel Mamani Sandoval (UAGRM, Santa Cruz).

[Live demo](https://danielalejandroquintana15-creator.github.io/megajusto/) · [Program on Solana devnet](https://explorer.solana.com/address/CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv?cluster=devnet) · [Android APK](https://github.com/danielalejandroquintana15-creator/megajusto/releases/latest)

---

## Built during the hackathon / Prior work

**All code in this repository was created during the Dev3pack Global Solana Hackathon (27–29 November 2026, Bolivia station / Universidad NUR, Santa Cruz).** The project was started on 28 November 2026 (first commit [`a6e8b2a`](https://github.com/danielalejandroquintana15-creator/megajusto/commit/a6e8b2a), 13:21 America/La_Paz). No pre-existing application or program code was reused.

The only third-party material is ordinary open-source libraries and starter templates:

- [Anchor](https://www.anchor-lang.com/) 0.32.1 (Solana program framework)
- [Vite](https://vite.dev/) + [React](https://react.dev/) 19 + TypeScript (official Vite React template)
- [@solana/web3.js](https://github.com/solana-labs/solana-web3.js) and [@solana/wallet-adapter](https://github.com/solana-labs/wallet-adapter)
- [Capacitor](https://capacitorjs.com/) (Android wrapper)
- [Tailwind CSS](https://tailwindcss.com/) 4
- [Pollar](https://pollar.xyz/) SDK (`@pollar/react`, optional Google login) and the [ElevenLabs](https://elevenlabs.io/) text-to-speech API (voice alerts)

---

## The problem

The usual way to get internet when you travel is a fixed eSIM pack (for example 10 GB). If you use 5 GB, **you lose the other 5**. Operator roaming is even more expensive. Bolivia already has eSIM resellers who sell those packs and take payment by QR in bolivianos, but the model is the same: you pay for a closed block and unused data is not refunded.

## The solution

MegaJusto is a **pay-as-you-go payment layer**:

1. You load a balance into an **on-chain vault on Solana** and set a **total cap** (and, optionally, a **daily cap**).
2. You activate your eSIM (in this prototype, a **test** eSIM: simulated QR and ICCID).
3. As you browse, the app takes **automatic micropayments in 50 MB blocks**. The Solana program guarantees that **you are never charged more than your cap or your remaining balance**, and that only an authorized key can charge.
4. If you hit the cap, data is **paused** and the app asks for permission to continue.
5. When you return, you **withdraw unused balance instantly**. Every charge is a **verifiable receipt** on the Solana Explorer.

**Business model:** the company buys data wholesale and resells it per MB. The risk of unused megabytes is shared across many travelers. It can also be a layer that an existing reseller adds to their product, without changing providers. The blockchain can stay invisible: the traveler tops up with a QR in bolivianos (the on-ramp is simulated in this prototype).

## How MegaJusto is different

The program itself enforces a **total cap and a daily cap** on every charge, so a session key cannot spend past the traveler’s limit. Each 50 MB block leaves a **separate on-chain receipt**. Unused balance is **withdrawn instantly** when the trip ends. For Bolivia, the prototype includes a **Bs QR top-up** (simulated on-ramp) and is designed as a **payment layer for existing eSIM resellers**, not as a new carrier.

## Trust model

In this prototype, **data usage is metered in the client** (simulated consumption profiles and a speed control), and the **session key that signs `charge` instructions lives in the browser** (`localStorage`). The program still enforces caps, available balance, and the authorized charge key, but the meter itself is not an independent operator service.

In production, the reseller’s **backend** would hold the session key, read real usage from a wholesale eSIM provider, and sign charges. Travelers would not store a charge authority in the browser.

<p align="center">
  <img src="docs/screenshots/01-inicio.png" width="280" alt="MegaJusto home screen">
  <img src="docs/screenshots/04-boveda.png" width="280" alt="Vault: balance, cap, and demo wallet on devnet">
</p>
<p align="center">
  <img src="docs/screenshots/06-consumo.png" width="280" alt="Live usage and on-chain receipts">
  <img src="docs/screenshots/07-tope-alcanzado.png" width="280" alt="Data paused when the cap is reached">
  <img src="docs/screenshots/09-retiro.png" width="280" alt="Withdrawal of unused balance">
</p>

## How it works on Solana

The Anchor program `megajusto_vault` stores the balance in a PDA account `["vault", user]`. The traveler deposits, sets caps, and authorizes a **session key** (in the prototype it lives in the browser; in production it would live in the reseller’s backend). That key signs micropayments **without asking Phantom to sign every 50 MB**, but the program limits what it can charge.

| Instruction | Who signs | What it does |
|---|---|---|
| `initialize` | traveler | creates the vault, caps, treasury, and charge authority |
| `deposit` | traveler | loads balance |
| `set_caps` | traveler | changes the caps (“allow me to continue”) |
| `charge` | charge authority | micropayment to the treasury; **fails** if it would exceed the cap or the balance |
| `withdraw` / `close_vault` | traveler | withdraws unused funds (closing also returns the rent) |

**Program on devnet**

- Program ID: [`CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv`](https://explorer.solana.com/address/CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv?cluster=devnet)
- Deploy transaction: [`4GkcuPvs…HbhY`](https://explorer.solana.com/tx/4GkcuPvsAuvPGPuSBovMW5iwCuWiTJSUpXjcpbusES4xtVv8MuF1bzZaSJjnyNRHs5qqmv7K1zdabUPJHyJHbhY?cluster=devnet)
- Treasury (receives micropayments): `J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe`

The demo scale is **1 USD = 0.001 SOL of test funds**, so a few devnet SOL are enough. In production the balance would be USDC.

## How judges can try it

**Public site:** [https://danielalejandroquintana15-creator.github.io/megajusto/](https://danielalejandroquintana15-creator.github.io/megajusto/)

The app opens in **English** (switch to Spanish with the **EN/ES** toggle in the header). You can complete the flow in any of these ways:

1. **Try the sample trip** (one click on the home screen) or **Try without wallet** on the vault screen: a simulation in the browser, no wallet and no SOL needed. Receipts are marked "simulated", and the app lists the real devnet transactions below as on-chain proof.
2. **Demo wallet (devnet)**: real transactions, no Phantom required. The in-app airdrop may fail because the public devnet RPC faucet is **closed** (`requestAirdrop` returns HTTP 410). Copy the demo address, request SOL at [faucet.solana.com](https://faucet.solana.com), wait for the balance to appear, then create the vault.
3. **Phantom on Devnet**, if you already have devnet SOL. On Android Chrome the wallet list also offers **Mobile Wallet Adapter**.

Typical path: pick a destination (for example Brazil) → set a deposit and caps → create the vault → install the test eSIM → simulate usage (there is a time-acceleration control) and watch the 50 MB blocks fill up → hit the cap → authorize a little more → withdraw unused balance on return.

**Verified program transactions on devnet** (all successful; times in America/La_Paz, 28 November 2026):

| What | Time | Explorer |
|---|---|---|
| Program deploy | 14:20 | [`4GkcuPvs…HbhY`](https://explorer.solana.com/tx/4GkcuPvsAuvPGPuSBovMW5iwCuWiTJSUpXjcpbusES4xtVv8MuF1bzZaSJjnyNRHs5qqmv7K1zdabUPJHyJHbhY?cluster=devnet) |
| `initialize` + `deposit` (open vault) | 15:20 | [`mqsNEJLN…MzZ`](https://explorer.solana.com/tx/mqsNEJLNPbMFPAEAfe1PTAER4Uas62AceNCJsEuE7K7H3ieEzu27Giy9iynWwWwDeWh26UJQUUJ3or7qSQnyMzZ?cluster=devnet) |
| `charge` (50 MB micropayment) | 15:21 | [`3Ah7mzk4…czr`](https://explorer.solana.com/tx/3Ah7mzk4PD1DSQe96wNFtAP9bRADyMVA7qen36BU7p3gLVtiNw9M6Ftbhz7SfgQ2XG2X5KK6fcEMHq5o6Xx5Vczr?cluster=devnet) |
| `charge` | 15:21 | [`26juWh1G…z93`](https://explorer.solana.com/tx/26juWh1GgpJAqEBzAMdAzNTkhwmWAHyGdwYs4tYAZocec2ArdDJxoSYSMuK2eKm1nVeQE6FrgNoYaC4smHN21z93?cluster=devnet) |
| `charge` | 15:21 | [`jfPfdTFx…Eq7`](https://explorer.solana.com/tx/jfPfdTFxd8zaDyQnQJViLVRtECfGwFfEAP6BGQ319G6ctcWtXLTqUuTiu3uyp9qkA2DnvwcSanFYmwqseJn5Eq7?cluster=devnet) |
| `set_caps` (allow more spend) | 15:25 | [`4UkewSuS…22uS`](https://explorer.solana.com/tx/4UkewSuSpqMWNaRRzKTQbousYiaR1XErAduYwVF7jhe2rFVF4LsUx9SpqULvA1LjCfVX5i4jNiAHarmX9aJ122uS?cluster=devnet) |
| `charge` after the cap was raised | 15:25 | [`5tHaKZHs…4fJy`](https://explorer.solana.com/tx/5tHaKZHsbF6kbMuw7MaMcdcW94Cyr34veJgx9UuvTh8xKYP8F7h9vypmogmmAhPgjDsUkzqX6s8m6jWHntbj4fJy?cluster=devnet) |
| `close_vault` (unused balance returned) | 15:25 | [`38QS94Gb…Z8uK`](https://explorer.solana.com/tx/38QS94Gb9BxUNZKbPRT65t74LEB5TgzaQ2sGxkMtfMTr2zRUACENAkAffo1fTrbJH5Y5WZjvyA2Eu6qaa9ArZ8uK?cluster=devnet) |

Program account: [`CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv`](https://explorer.solana.com/address/CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv?cluster=devnet)

## How to run it on your machine

Requirements: Node 20+ (tested with Node 24). For the on-chain parts: Solana CLI (Agave 4.x) and Anchor 0.32.1.

```bash
git clone https://github.com/danielalejandroquintana15-creator/megajusto.git
cd megajusto/app
npm install
npm run dev          # http://localhost:5173  (points at Solana devnet)
```

**Full demo against a local validator** (real program, unlimited airdrop):

```bash
./scripts/start-localnet.sh    # validator + program + app at http://localhost:5174
```

**Tests**:

```bash
cd app && npm test             # unit tests (i18n dictionaries, destination data)
npm run test:onchain           # program tests against the local validator
cd ../e2e && npm install && BASE=http://localhost:5174 MODE=program npm test   # Playwright end-to-end walk
```

**On-chain program tests on devnet** (you need a funded local wallet at `~/.config/solana/id.json`; do not commit that key):

```bash
node anchor/tests-onchain-devnet.mjs
```

Optional variables in `app/.env` (there are no secrets; copy from `app/.env.example`):

| Variable | Default |
|---|---|
| `VITE_CLUSTER` | `devnet` (or `localnet`) |
| `VITE_RPC_URL` | RPC for that cluster |
| `VITE_PROGRAM_ID` | `CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv` |
| `VITE_TREASURY` | `J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe` |
| `VITE_BASE` | `/` (GitHub Pages is built with `/megajusto/`) |

## Android app (APK)

Packaged with **Capacitor** (the web build is bundled inside the APK, base `./`, devnet). Download the APK from the [latest release](https://github.com/danielalejandroquintana15-creator/megajusto/releases/latest) (`MegaJusto-v0.1-debug.apk`), copy it to the phone, and open it. Android will ask you to allow **installing apps from unknown sources** for your browser or file manager.

- **Demo mode (burner wallet)** and **local simulation** both work inside the APK; RPC calls to devnet use the Internet permission.
- There is no Phantom extension in a WebView. **Solana Mobile Wallet Adapter is not included yet**.
- This is a **debug** APK (signed with the Android debug key), for testing only.

To rebuild it (JDK 21 and Android SDK):

```bash
cd app && npm install
npm run build:android            # web build (base ./) + cap sync
cd android && ./gradlew assembleDebug
# app/android/app/build/outputs/apk/debug/app-debug.apk
```

## Sponsor integrations

| Feature | What it does | Status |
|---|---|---|
| **Solana Pay** top-up | A spec-compliant `solana:` transfer request with a unique `reference` key, shown as a QR (scan it from a phone wallet) and as an **Open in wallet** deep link (Chrome on Android opens Phantom/Solflare). The app polls the reference, validates recipient and amount on-chain and only then shows *Payment received*. Used to fund the trip wallet before opening the vault, and to top up the vault during the trip. | **Real**, works with no key. Tested end to end on a local validator (`e2e/solana-pay.mjs`). |
| **ElevenLabs** voice alerts | Spoken alerts in EN/ES: block charged, 80% of the cap, cap or daily cap reached, vault out of funds, top-up received, vault closed and refund. Off by default; 🔇/🔊 button in the header and a switch on the trip screen. | **Included:** 16 pre-generated MP3s in `app/public/voice/` (Sarah in English, Matilda in Spanish, model `eleven_multilingual_v2`). They ship with the app; the ElevenLabs key is not in the browser. If a file is missing, the same phrases are spoken by the browser (Web Speech API). Regenerate with `ELEVENLABS_API_KEY=... npm run voice`. |
| **Pollar** Google login | *Continue with Google* creates a Solana wallet with no seed phrase (Solana devnet in Pollar test mode) that can pay the trip wallet in one tap. | Needs `VITE_POLLAR_PUBLISHABLE_KEY` from [dashboard.pollar.xyz](https://dashboard.pollar.xyz) with Solana enabled, plus those addresses under both Allowed origins and Allowed redirect URIs in Developers > Websites (`http://localhost:5173` and `https://danielalejandroquintana15-creator.github.io`). The GitHub Pages build reads the key from the repository variable of the same name. Without the variable the button is hidden and the SDK is not downloaded. |

**Why Solana Pay pays the trip wallet and not the vault PDA directly:** the vault is a program account. A plain transfer into the PDA would not go through the program's `deposit` instruction, so the program would not account for it and the vault might not exist yet. The payment lands in the traveler's wallet on the device, and *Create vault* (or the automatic top-up on the trip screen) moves it into the vault with `deposit`. Pollar works the same way: its managed wallets can send SOL (`sendPayment`) but cannot sign our program's instructions.

## What is real and what is simulated

| Part | Status |
|---|---|
| Anchor program (vault, caps, charges, withdrawal) | **Real**, deployed and verified on **devnet** |
| Micropayments and receipts | **Real** on devnet (and on localnet). Each one has an Explorer link |
| Currency | Test SOL, demo scale 1 USD = 0.001 SOL. In production this would be USDC. Bs at 6.96 per USD, for display only |
| eSIM (QR, ICCID, LPA) | **Simulated**. It does not connect to a real network |
| Data usage | **Simulated**: profiles (WhatsApp, browsing, maps, social, video) and a speed control |
| Per-country prices | **Mock**, not the tariffs of any provider |
| “Top up with a QR in bolivianos” | **Simulated**. In production an on-ramp would convert Bs → USDC |
| Solana Pay (QR + deep link) | **Real** transfer request and on-chain verification (devnet/localnet SOL) |
| Voice alerts | **Real**. ElevenLabs MP3s (Sarah EN, Matilda ES) are included. The browser voice is only a fallback |
| Google login (Pollar) | **Real** SDK integration, active only when `VITE_POLLAR_PUBLISHABLE_KEY` is set |
| WhatsApp support | Demo button, no real phone number |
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

Opening the vault is a single transaction: it creates the account, sets the caps, deposits, and authorizes the charge key.

## Roadmap

- Add Solana Mobile Wallet Adapter to the Android app and sign a release APK.
- Test with Phantom on a real phone or extension (the automated walkthrough used a demo wallet).
- Move from test SOL to USDC (SPL token) and a real Bs → USDC on-ramp.
- Backend with a wholesale eSIM provider API, to read actual usage.
- Pro-rate the last block (today the in-progress block is charged in full).
- Move the session key out of the browser’s `localStorage` and into a backend.

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 MegaJusto team.
