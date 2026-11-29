# MegaJusto

**Travel data. Pay only for what you use.** A pay-as-you-go payment layer for travel eSIMs, enforced by a Solana program.

Dev3pack Global Solana Hackathon 2026, Bolivia station (Universidad NUR, Santa Cruz).

[**Live demo**](https://danielalejandroquintana15-creator.github.io/megajusto/) · [Program on devnet](https://explorer.solana.com/address/CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv?cluster=devnet) · [Android APK](https://github.com/danielalejandroquintana15-creator/megajusto/releases/latest) · [Source](https://github.com/danielalejandroquintana15-creator/megajusto)

**▶ Demo video (3 min): [youtu.be/cpVezTA9Szk](https://youtu.be/cpVezTA9Szk)**

---

## TL;DR

Travelers buy fixed eSIM packs (for example 10 GB) and lose whatever they don't use, or they pay operator roaming instead (Entel Bolivia publishes about **US$0.05 per MB**, roughly US$50 per GB, for frequent destinations; [Nov 2026 tariff](https://www.entel.bo/activos/assets/pdf/pdf_tarifas_roming/2026/Destinos_Frecuentes_112026.pdf)). **MegaJusto replaces the closed pack with a metered tab.** The traveler deposits into an **on-chain vault on Solana**, sets a **total cap and a daily cap**, and the app pays for data in **50 MB micropayments**. Each one is an on-chain receipt. The **program itself rejects** any charge above the caps or the balance, or signed by the wrong key. When the trip ends, the traveler **withdraws the unused balance instantly**. It runs today on devnet as a responsive web app and an Android APK, in English and Spanish, with **Solana Pay** top-ups, **ElevenLabs** voice alerts and **Google login via Pollar**.

**Try it in 30 seconds:** open the [live demo](https://danielalejandroquintana15-creator.github.io/megajusto/) and press **Try the sample trip**. No wallet and no SOL needed. For real devnet transactions, see [Demo walkthrough](#demo-walkthrough).

---

## Table of contents

1. [Problem](#problem)
2. [Solution](#solution)
3. [How it works](#how-it-works)
4. [What makes us different](#what-makes-us-different)
5. [Why Solana](#why-solana)
6. [Track and sponsor fit](#track-and-sponsor-fit)
7. [Why MegaJusto should win](#why-megajusto-should-win)
8. [Demo walkthrough](#demo-walkthrough)
9. [What is real and what is simulated](#what-is-real-and-what-is-simulated)
10. [Tech stack and architecture](#tech-stack-and-architecture)
11. [Security model and known limitations](#security-model-and-known-limitations)
12. [Run locally](#run-locally)
13. [Tests](#tests)
14. [Roadmap](#roadmap)
15. [Team](#team)
16. [Prior-work declaration](#prior-work-declaration-built-during-the-hackathon)
17. [License](#license)

---

## Problem

- **Fixed eSIM packs waste money.** You pay for a closed block (5, 10, 20 GB). If you use 5 GB of a 10 GB pack, the other 5 GB are gone. Nothing is refunded.
- **Roaming is expensive and opaque.** Entel Bolivia's published roaming tariff for frequent destinations is about US$0.05/MB, so a single gigabyte costs around US$50.
- **No spending control.** Travelers can't set "never spend more than X per day" and have that limit actually enforced. They find out on the bill.
- **Local context.** Bolivia already has eSIM resellers that take QR payments in bolivianos (Bs), but they sell the same closed packs.

## Solution

MegaJusto is a **pay-as-you-go payment layer** that an eSIM reseller can put in front of the data it already sells:

1. **Deposit** a balance into a personal vault (a Solana PDA) and set a **total cap** and an optional **daily cap**. This is one transaction.
2. **Activate** the eSIM. In this prototype it is a test eSIM with a simulated QR and ICCID.
3. **Browse.** Every 50 MB block is paid with an automatic **micropayment** signed by a limited **session key**, so there is no wallet pop-up per block. Each charge is a **verifiable receipt** on Solana Explorer.
4. **Stay in control.** At 80% of the cap you get a warning (also spoken, via ElevenLabs). At the cap, data **pauses** until you raise it yourself. The program will not let anyone charge past it.
5. **Come home** and **withdraw what you didn't use**, instantly. Closing the vault also returns the account rent.

**Business model:** the reseller buys data wholesale and resells it per MB. The risk of unused megabytes is pooled across many travelers instead of being pushed onto each one. Existing resellers can adopt MegaJusto as a layer without changing their data provider. The blockchain can stay invisible to the traveler, who tops up with a QR (Solana Pay today, a Bs on-ramp in production).

## How it works

```mermaid
sequenceDiagram
    autonumber
    actor T as Traveler
    participant A as MegaJusto app
    participant P as Pollar / Solana Pay wallet
    participant V as Vault program (devnet)
    participant R as Treasury (reseller)
    T->>A: Pick destination, deposit, caps
    opt Fund without a seed phrase
        T->>P: Continue with Google (Pollar) or scan Solana Pay QR
        P->>A: SOL transfer to trip wallet (reference verified on-chain)
    end
    A->>V: initialize + deposit + session key (1 transaction)
    loop Every 50 MB of data
        A->>V: charge(amount) signed by session key
        V->>V: check key, total cap, daily cap, balance
        V->>R: micropayment (receipt on Explorer)
        A-->>T: Voice alert at 80 percent or at the cap (ElevenLabs)
    end
    T->>V: set_caps to allow more (optional)
    T->>V: withdraw or close_vault
    V->>T: Unused balance and rent returned
```

The Anchor program [`megajusto_vault`](anchor/programs/megajusto_vault/src/lib.rs) keeps each traveler's balance in a PDA `["vault", user]`:

| Instruction | Signer | What it does |
|---|---|---|
| `initialize` | traveler | Creates the vault and stores the caps, the treasury and the authorized charge key |
| `deposit` | traveler | Adds balance |
| `set_caps` | traveler | Raises or lowers the caps ("allow me to continue"). It can never go below what was already spent |
| `set_charge_authority` | traveler | Rotates the session key (replace it to revoke the old one) |
| `charge` | session key | Pays one or more data blocks to the treasury. **Fails** on the wrong key, the wrong treasury, the total cap, the daily cap or the balance |
| `withdraw` / `close_vault` | traveler | Returns unused funds. Closing also returns the rent |

Every charge emits a `Charged` event (amount, blocks, MB per block, spent and cap), so receipts can be indexed.

## What makes us different

| | Fixed eSIM pack | Operator roaming | **MegaJusto** |
|---|---|---|---|
| Pay for unused data | Yes, it is lost | No, but about US$0.05/MB | **No. Unused balance is withdrawn** |
| Spending limit | Pack size only | Bill shock | **Total and daily caps enforced on-chain** |
| Proof of what you paid | Invoice | Invoice | **One on-chain receipt per charge** |
| Wallet prompts | n/a | n/a | **None per block.** A limited session key signs |
| Onboarding | Card or QR | SIM | **Google login (Pollar), Solana Pay QR, or no wallet at all (simulation)** |

1. **The limit lives in the program, not in the app.** A compromised or buggy client still cannot exceed the cap. The [on-chain tests](anchor/tests-onchain.mjs) prove that over-cap charges and unauthorized keys are rejected.
2. **Micropayments without pop-ups.** This is Solana's low fees and fast finality put to work: the user signs once, and the session key can only spend inside the user's limits.
3. **Refund by default.** `withdraw` and `close_vault` give the money back immediately. No support ticket.
4. **Built for Bolivia first:** EN/ES from day one, prices shown in USD and Bs, Entel roaming as the honest comparison, and a reseller-layer business model instead of becoming a carrier.
5. **Accessible to non-crypto users:** Google login with no seed phrase (Pollar), QR payments (Solana Pay), spoken alerts (ElevenLabs), and a no-wallet simulation mode.

## Why Solana

- **Micropayments must cost less than what they pay for.** A 50 MB block is worth cents. Solana's sub-cent fees and fast confirmation make paying per block practical. On most chains the fee would eat the payment.
- **Programmable escrow.** A PDA vault with program-enforced caps replaces trust in the reseller with code.
- **Session-key pattern.** A delegated `charge_authority` limited by on-chain rules gives a card-like UX with self-custody.
- **Ecosystem rails.** Solana Pay for QR top-ups, the wallet adapter (Phantom, and Mobile Wallet Adapter in Android Chrome), and Pollar for embedded wallets.

## Track and sponsor fit

The hackathon site lists these prize categories: **Best App Overall on Solana**, **Local tracks** (in selected countries) and **Best Mobile App Built on Solana Mobile**.

| Track / sponsor | How MegaJusto fits | Evidence |
|---|---|---|
| **Best App Overall on Solana** | A real consumer problem, a working Anchor program on devnet, and a complete end-to-end UX (open vault, metered charges, cap, refund) | [Program](https://explorer.solana.com/address/CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv?cluster=devnet), [verified transactions](#verified-devnet-transactions), [source](anchor/programs/megajusto_vault/src/lib.rs) |
| **Local track (Bolivia)** | Designed for Bolivian travelers and resellers: Spanish UI, Bs pricing (6.96 Bs/USD for display), the Entel roaming comparison, and a Bs QR top-up path | [`data.ts`](app/src/lib/data.ts), [`config.ts`](app/src/lib/config.ts), [i18n dictionaries](app/src/i18n/dict.ts) |
| **Best Mobile App (Solana Mobile)** | Mobile-first responsive UI (Playwright-tested at 390×844 and 1366×800), an Android APK built with Capacitor, and Mobile Wallet Adapter offered in Android Chrome. *A native MWA integration inside the APK is on the roadmap.* | [APK release](https://github.com/danielalejandroquintana15-creator/megajusto/releases/latest), [`e2e/flow.mjs`](e2e/flow.mjs), [`capacitor.config.ts`](app/capacitor.config.ts) |
| **ElevenLabs** (hackathon partner) | Spoken alerts in EN/ES for block charged, 80% of the cap, cap or daily cap reached, out of funds, top-up received, vault closed and refund. 16 pre-generated MP3s (Sarah EN, Matilda ES, `eleven_multilingual_v2`); the API key never reaches the browser | [`app/public/voice/`](app/public/voice/), [`gen-voice.mjs`](app/scripts/gen-voice.mjs), [`voice.ts`](app/src/lib/voice.ts) |
| **Solana Pay** | A spec-compliant `solana:` transfer request with a unique `reference`, shown as a QR and an "Open in wallet" deep link. The app verifies the recipient and amount on-chain before saying "Payment received". Used to fund the trip and to top up during the trip | [`solanaPay.ts`](app/src/lib/solanaPay.ts), [`SolanaPay.tsx`](app/src/components/SolanaPay.tsx), [`e2e/solana-pay.mjs`](e2e/solana-pay.mjs) |
| **Pollar** (Google login) | "Continue with Google" creates a Solana wallet with no seed phrase (Pollar test mode, devnet) that pays the trip wallet in one tap, with Pollar covering fees | [`PollarLogin.tsx`](app/src/components/PollarLogin.tsx), [`pollar.ts`](app/src/lib/pollar.ts) |

## Why MegaJusto should win

Every claim below links to something you can check.

- **It works end to end on devnet, not just in slides.** The program is deployed, and the full lifecycle is on Explorer: deploy, open vault, charges, raised cap, charge after the raise, close with refund. See the [verified transactions](#verified-devnet-transactions).
- **The core guarantee is on-chain and tested adversarially.** [`tests-onchain.mjs`](anchor/tests-onchain.mjs) checks that an authorized charge reaches the treasury and that an unauthorized key, an over-daily-cap charge, an over-total-cap charge and a third-party withdrawal are **all rejected**. It also checks that a partial withdrawal and `close_vault` return the funds.
- **Three sponsor or partner integrations that do real work in the flow**, not logos: Solana Pay funds the vault, Pollar onboards users with Google, and ElevenLabs tells you when you are about to hit your cap.
- **Judges can try it with zero setup:** a one-click sample trip in the browser, a demo wallet for real devnet transactions, Phantom, or Google via Pollar.
- **Engineering quality:** TypeScript, [unit tests](app/tests/) (18 passing: EN/ES dictionary parity, Solana Pay URLs, voice phrases, error mapping, balance waiting), Playwright end-to-end walks for the main flow and for Solana Pay on a local validator, CI deploys to GitHub Pages on every push to `main` ([workflow](.github/workflows/pages.yml)), and the app has **no secrets in the repo**.
- **Honest scope.** We say exactly what is simulated ([table below](#what-is-real-and-what-is-simulated)) and what the trust assumptions are ([security model](#security-model-and-known-limitations)).
- **A credible business path:** a layer for existing Bolivian eSIM resellers, with a clear path to USDC and a Bs on-ramp.

## Demo walkthrough

**Public site:** [https://danielalejandroquintana15-creator.github.io/megajusto/](https://danielalejandroquintana15-creator.github.io/megajusto/). It opens in **English**; switch to Spanish with the **EN/ES** toggle in the header. Turn voice alerts on with 🔇/🔊.

Choose one way to pay:

1. **Sample trip / Try without wallet.** Everything runs in the browser, with no wallet and no SOL. Receipts are marked "simulated", and the app links the real devnet transactions as proof.
2. **Demo wallet (devnet).** Real transactions, no Phantom. The public devnet RPC airdrop is closed (`requestAirdrop` returns HTTP 410), so copy the demo address, get SOL at [faucet.solana.com](https://faucet.solana.com), then create the vault.
3. **Solana Pay.** Scan the QR with a devnet wallet, or tap **Open in wallet** on Android. The app waits until it sees the payment on-chain.
4. **Continue with Google (Pollar).** Inside the Solana Pay option: sign in, then pay the trip wallet from the Pollar wallet in one tap.
5. **Phantom on devnet**, if you already have devnet SOL. In Android Chrome the wallet list also offers Mobile Wallet Adapter.

Typical path: choose a destination (for example Brazil) → set deposit and caps → create the vault → install the test eSIM → simulate usage (there is a time-acceleration control) and watch the 50 MB blocks get paid → reach the cap and hear the alert → allow a little more → return and withdraw the unused balance.

<p align="center">
  <img src="docs/screenshots/01-inicio.png" width="260" alt="MegaJusto home screen">
  <img src="docs/screenshots/04-boveda.png" width="260" alt="Vault: balance, caps and payment options">
  <img src="docs/screenshots/06-consumo.png" width="260" alt="Live usage and on-chain receipts">
</p>
<p align="center">
  <img src="docs/screenshots/07-tope-alcanzado.png" width="260" alt="Data paused when the cap is reached">
  <img src="docs/screenshots/09-retiro.png" width="260" alt="Withdrawal of unused balance">
</p>

### Verified devnet transactions

- Program ID: [`CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv`](https://explorer.solana.com/address/CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv?cluster=devnet)
- Treasury (receives micropayments): `J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe`
- Demo scale: **1 USD = 0.001 test SOL**, so a few devnet SOL are enough. In production the balance would be USDC.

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

## What is real and what is simulated

| Part | Status |
|---|---|
| Anchor program (vault, caps, charges, withdrawal) | **Real**, deployed and verified on devnet |
| Micropayments and receipts | **Real** on devnet and localnet, each with an Explorer link |
| Solana Pay (QR + deep link) | **Real** transfer request and on-chain verification (devnet/localnet SOL) |
| Voice alerts | **Real** ElevenLabs MP3s ship with the app. The browser voice is only a fallback |
| Google login (Pollar) | **Real** SDK integration (Pollar test mode, devnet). Active when `VITE_POLLAR_PUBLISHABLE_KEY` is set, as on the live site |
| Currency | Test SOL at the demo scale above. Bs at 6.96 per USD, for display only |
| Roaming comparison | Entel Bolivia's published tariff (Nov 2026). Destinations not in that tariff are labeled "estimate" |
| eSIM (QR, ICCID, LPA) | **Simulated**. It does not connect to a real network |
| Data usage | **Simulated** with profiles (WhatsApp, browsing, maps, social, video) and a speed control |
| eSIM prices per country | **Mock**, not any provider's tariff |
| Bs QR top-up | **Simulated**. In production an on-ramp would convert Bs to USDC |
| WhatsApp support | Demo button, no real phone number |

## Tech stack and architecture

- **Program:** Rust, Anchor 0.32.1, deployed on Solana devnet
- **App:** Vite, React 19, TypeScript, Tailwind CSS 4, `@solana/web3.js`, wallet-adapter
- **Integrations:** Solana Pay (`qrcode.react`), Pollar SDK (`@pollar/react`, lazy-loaded), ElevenLabs TTS (build time) with Web Speech as the fallback
- **Mobile:** Capacitor Android wrapper (debug APK)
- **CI/CD:** GitHub Actions to GitHub Pages

```
anchor/programs/megajusto_vault/   Anchor program (lib.rs)
anchor/tests-onchain*.mjs          on-chain tests (localnet / devnet)
app/src/lib/program.ts             program client (instructions and decoding, no IDL)
app/src/lib/backends.ts            three backends with one interface:
                                     program → real Anchor program
                                     escrow  → real transfers if the program is not deployed
                                     local   → in-browser simulation
app/src/lib/solanaPay.ts           Solana Pay URL, reference and verification
app/src/lib/pollar.ts              Pollar SDK loader (only when a key is configured)
app/src/lib/voice.ts               ElevenLabs MP3 playback + Web Speech fallback
app/src/i18n/                      EN (default) / ES dictionaries
app/src/components/                screens: Home, Destinations, Plan, Vault, Esim, Trip, Return
e2e/                               Playwright walks (main flow, Solana Pay)
scripts/                           localnet and devnet helpers
```

Opening the vault is a single transaction: it creates the account, sets the caps, deposits and authorizes the charge key.

**Why Solana Pay and Pollar pay the trip wallet, not the vault PDA:** a plain transfer into the PDA would bypass the program's `deposit` instruction, so the program would not account for it, and the vault may not exist yet. The payment lands in the traveler's trip wallet, and *Create vault* (or the automatic top-up during the trip) moves it in with `deposit`. Pollar's managed wallets can send SOL but cannot sign our program's instructions.

## Security model and known limitations

What the program **guarantees** (see [`lib.rs`](anchor/programs/megajusto_vault/src/lib.rs)):

- Only the stored `charge_authority` can call `charge`, and it can only pay the treasury stored at `initialize` (`has_one = charge_authority`, `has_one = treasury`).
- A charge never exceeds the total cap, the daily cap (which resets per UTC day) or the balance above rent. All arithmetic is checked.
- Only the traveler can deposit, change caps, rotate the key, withdraw or close. Caps can't be set below what was already spent.

What we **trust** today, stated openly. Fixing these is on the roadmap:

1. **A charge is not bound to the data used.** `charge(amount, blocks, mb_per_block)` records the block count, but the program doesn't derive the amount from it or from an on-chain price. A session key can charge any amount **within the caps**. The caps limit the worst case to what the traveler approved. *Roadmap:* store a price per MB in the vault at `initialize` and compute `amount = blocks × mb_per_block × price`.
2. **The treasury is chosen by the client at `initialize`.** After that it is pinned and checked on every charge, but the program doesn't check it against a reseller registry. *Roadmap:* a config PDA with allowed treasuries.
3. **Session-key trust model.** In this prototype the session key and the usage meter live in the browser (`localStorage`). The program still enforces the key, the caps and the balance, but metering is not an independent service. *Roadmap:* the reseller's backend holds the key and reads real usage from the wholesale eSIM provider's API.
4. **The block in progress is charged in full** (no pro-rating), and the currency is test SOL, not USDC.
5. **The APK is a debug build** and has no native Mobile Wallet Adapter yet. It uses the demo wallet or the simulation.

The repo contains no secrets. The ElevenLabs key is used only at build time to generate MP3s, and the Pollar publishable key comes from a repository variable in CI.

## Run locally

Requirements: Node 20+ (tested with Node 24). For the on-chain parts: Solana CLI (Agave 4.x) and Anchor 0.32.1.

```bash
git clone https://github.com/danielalejandroquintana15-creator/megajusto.git
cd megajusto/app
npm install
npm run dev          # http://localhost:5173  (points at Solana devnet)
```

Full demo against a local validator (real program, unlimited airdrop):

```bash
./scripts/start-localnet.sh    # validator + program + app at http://localhost:5174
```

Optional variables in `app/.env` (copy [`app/.env.example`](app/.env.example)):

| Variable | Default |
|---|---|
| `VITE_CLUSTER` | `devnet` (or `localnet`) |
| `VITE_RPC_URL` | RPC for that cluster |
| `VITE_PROGRAM_ID` | `CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv` |
| `VITE_TREASURY` | `J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe` |
| `VITE_BASE` | `/` (GitHub Pages is built with `/megajusto/`) |
| `VITE_POLLAR_PUBLISHABLE_KEY` | empty. The Google button stays hidden and the SDK is not downloaded |

For Pollar, create a publishable key at [dashboard.pollar.xyz](https://dashboard.pollar.xyz) with Solana enabled, and add your origin (for example `http://localhost:5173`) under both Allowed origins and Allowed redirect URIs in Developers > Websites. To regenerate the voice files: `ELEVENLABS_API_KEY=... npm run voice` (build time only).

**Android APK** (JDK 21 and Android SDK):

```bash
cd app && npm install
npm run build:android            # web build (base ./) + cap sync
cd android && ./gradlew assembleDebug
# app/android/app/build/outputs/apk/debug/app-debug.apk
```

## Tests

```bash
cd app
npm test                 # 18 unit tests: EN/ES parity, Solana Pay URLs, voice phrases, error mapping, balance waiting
npm run lint             # oxlint
npm run test:onchain     # program tests against solana-test-validator (cap, daily cap, wrong key, third-party withdraw, refund)
cd ../e2e && npm install
BASE=http://localhost:5174 MODE=program npm test          # Playwright full walk, mobile 390×844 (VIEWPORT=desktop for 1366×800)
BASE=http://localhost:5174/ npm run test:solana-pay       # a script pays the QR: partial payment rejected, full payment accepted, top-up, withdraw
node ../anchor/tests-onchain-devnet.mjs                   # same program tests on devnet (needs a funded ~/.config/solana/id.json; never commit it)
```

## Roadmap

1. **Bind price to usage on-chain:** a per-MB price stored in the vault, with `amount` computed from `blocks` (limitation 1).
2. **Reseller backend:** it holds the session key and reads real usage from a wholesale eSIM API (limitation 3).
3. **USDC (SPL token)** instead of SOL, plus a real **Bs → USDC on-ramp** with QR.
4. **Treasury registry** PDA (limitation 2).
5. **Solana Mobile:** native Mobile Wallet Adapter in the APK, a signed release build, and a dApp Store listing.
6. **Pro-rated last block** and an indexer for `Charged` receipts.
7. A pilot with a Bolivian eSIM reseller.

## Team

UAGRM, Santa Cruz, Bolivia:

- Daniel Alejandro de la Quintana Amelunge
- Karla Noelia Choque Temo
- Fabio Andres Puma Menchaca
- Gabriel Mamani Sandoval

## Prior-work declaration (built during the hackathon)

**All code in this repository was created during the Dev3pack Global Solana Hackathon (27–29 November 2026, Bolivia station / Universidad NUR, Santa Cruz).** The project was started on 28 November 2026 (first commit [`a6e8b2a`](https://github.com/danielalejandroquintana15-creator/megajusto/commit/a6e8b2a), 13:21 America/La_Paz). No pre-existing application or program code was reused.

The only third-party material is ordinary open-source libraries and starter templates:

- [Anchor](https://www.anchor-lang.com/) 0.32.1 (Solana program framework)
- [Vite](https://vite.dev/) + [React](https://react.dev/) 19 + TypeScript (official Vite React template)
- [@solana/web3.js](https://github.com/solana-labs/solana-web3.js) and [@solana/wallet-adapter](https://github.com/solana-labs/wallet-adapter)
- [Capacitor](https://capacitorjs.com/) (Android wrapper)
- [Tailwind CSS](https://tailwindcss.com/) 4
- [Pollar](https://pollar.xyz/) SDK (`@pollar/react`, optional Google login) and the [ElevenLabs](https://elevenlabs.io/) text-to-speech API (voice alerts)

## License

MIT. See [LICENSE](LICENSE). Copyright (c) 2026 MegaJusto team.
