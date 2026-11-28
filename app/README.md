# MegaJusto web app

React 19 + TypeScript + Vite + Tailwind CSS 4 front end for MegaJusto (pay-as-you-go travel data on Solana).
See the [main README](../README.md) for the product, the Anchor program and the devnet transactions.

## Run

```bash
npm install
npm run dev                          # http://localhost:5173, Solana devnet
VITE_CLUSTER=localnet npm run dev    # against a local validator (see ../scripts/start-localnet.sh)
npm run build                        # type-check + production build (dist/)
npm run build:android                # web build for the Capacitor APK + cap sync
```

## Test

```bash
npm test               # unit tests: EN/ES dictionaries, destination names, roaming data
npm run lint           # oxlint
npm run test:onchain   # program tests; needs solana-test-validator with the program loaded
npm run test:e2e       # Playwright walk (../e2e/flow.mjs); set BASE and MODE, see that file
```

## Structure

| Path | What it does |
|---|---|
| `src/store.tsx` | App state, screen routing (hash + history), micropayment engine |
| `src/lib/backends.ts` | Three backends: `program` (Anchor vault on-chain), `escrow` (fallback with real transfers), `local` (simulation, no blockchain) |
| `src/lib/program.ts` | Minimal client for the `megajusto_vault` program (instruction encoding, account decoding, error mapping) |
| `src/lib/data.ts` | Destinations: mock eSIM prices; roaming rates from the Entel Bolivia Nov-2026 tariff |
| `src/lib/proof.ts` | Real devnet transactions shown as proof while the app runs in simulation |
| `src/i18n/` | English (default) / Spanish dictionary, React context and the header toggle |
| `src/components/` | One file per screen (Home, Destinations, Plan, Vault, Esim, Trip, Return) plus shared UI |

## Environment

Optional `VITE_*` variables (no secrets): `VITE_CLUSTER` (`devnet` | `localnet`), `VITE_RPC_URL`, `VITE_PROGRAM_ID`,
`VITE_TREASURY`, `VITE_BASE` (`/megajusto/` for GitHub Pages).

## Prototype limits

The demo wallet and the session key that signs `charge` live in `localStorage`, and data usage is simulated in the
browser. In production the reseller backend would hold the charge key and read real usage from the eSIM provider.
