# MegaJusto · Datos de viaje, paga solo lo que usas

> Prototipo para el **Dev3pack Solana University Hackathon 2026** (sede Santa Cruz, Bolivia). Entrega: domingo 29 de noviembre de 2026.

**Nombres que se consideraron:** MegaJusto (elegido: "pagas lo justo"), GotaData, Yapa Data.

## Qué es

Cuando viajas, compras un paquete eSIM fijo (por ejemplo 10 GB). Si usas 5 GB, **pierdes los otros 5**. MegaJusto es una **capa de pago por uso**:

1. El viajero deposita saldo en una **bóveda on-chain en Solana** (un PDA del programa).
2. Fija un **tope total del viaje** y un **tope diario**.
3. Activa su eSIM (en este prototipo, **de prueba**: QR/ICCID falsos).
4. A medida que consume datos, la app cobra **micropagos automáticos por bloques de 50 MB** desde la bóveda. El **programa garantiza** que nunca se cobra más que el tope, ni más que el saldo, y que solo la llave autorizada puede cobrar.
5. Si llega al tope, los datos se pausan y se **pide permiso** para seguir (el viajero firma un nuevo tope).
6. Al volver, **retira el saldo no usado al instante** (se cierra la bóveda y se devuelve todo, incluida la renta).
7. Cada cobro es un **recibo verificable** con enlace al Solana Explorer.

**Modelo de negocio:** la empresa compra datos al por mayor (planes grandes y baratos de un proveedor con API de revendedor) y los revende por MB. El riesgo de "datos no usados" lo absorbe la empresa, repartido entre muchos usuarios. **Ángulo B2B:** puede funcionar como capa de pago por uso para revendedores de eSIM que ya existen en Bolivia (que hoy venden paquetes cerrados y cobran con QR en bolivianos).

## Cómo correrlo

Requisitos en la máquina: Node 20+ (probado con Node 24). Para la parte on-chain: Solana CLI (Agave 4.x) y Anchor 0.32.1 (ya instalados en esta máquina; ver `scripts/env.sh`).

### Opción A — Todo real en un validador local (recomendado para la demo)
```bash
cd /workspace/esim-solana
./scripts/start-localnet.sh          # validador local + programa cargado + app en http://localhost:5174
```
En la app: Destinos → Brasil → "Cargar saldo" → **Modo demo** → "Pedir 1 SOL de prueba" (en localnet el airdrop funciona) → "Crear bóveda" → "Activar" → elegir "Video HD" y acelerar el tiempo → ver cómo llega al tope → "Permitir US$ 2 más" → "Volví: retirar saldo".

### Opción B — Devnet
```bash
cd app && npm install && npm run dev        # http://localhost:5173 (por defecto apunta a devnet)
```
- **Importante:** el faucet RPC de devnet está **cerrado** (`requestAirdrop` responde HTTP 410). El botón "Pedir SOL" lo detecta y ofrece: copiar la dirección, abrir faucet.solana.com, o seguir en **simulación local**.
- Si el programa **no está desplegado** en devnet, la app pasa sola al **modo de respaldo (escrow)**: transferencias reales de SOL en devnet, con los topes validados en la app.
- Para desplegar el programa en devnet: conseguir ~3 SOL de devnet para la wallet de despliegue (`solana address` → `8vY9s5d1HqWxh5S2aLrn5hd4Gz9vaDsq2KAifwz2zroz`) en https://faucet.solana.com y correr `./scripts/deploy-devnet.sh`. El Program ID ya está fijado: `CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv`.

### Con Phantom
Elegir "Phantom" en la pantalla de bóveda. Phantom debe estar en **Devnet** (o Localnet con RPC personalizado `http://127.0.0.1:8899`). Se detecta vía Wallet Standard.

### Variables de entorno (opcionales, `app/.env`)
| Variable | Por defecto |
|---|---|
| `VITE_CLUSTER` | `devnet` (o `localnet`) |
| `VITE_RPC_URL` | `https://api.devnet.solana.com` / `http://127.0.0.1:8899` |
| `VITE_PROGRAM_ID` | `CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv` |
| `VITE_TREASURY` | `J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe` |

### Pruebas
```bash
node anchor/tests-onchain.mjs     # 8 pruebas del programa contra el validador local
cd e2e && npm i && node flow.mjs  # recorrido completo en navegador headless + capturas
```

## Arquitectura

```
app/ (Vite + React 19 + Tailwind 4 + @solana/web3.js + wallet-adapter)
 ├─ lib/program.ts   cliente mínimo del programa (instrucciones + decodificación de la cuenta Vault, sin IDL)
 ├─ lib/backends.ts  3 backends intercambiables con la misma interfaz:
 │     program → programa Anchor real (bóveda PDA)
 │     escrow  → respaldo: transferencias reales de SOL a un escrow de la app; topes validados en la app
 │     local   → todo simulado en el navegador (sin blockchain)
 ├─ store.tsx        estado + motor de consumo y micropagos
 └─ components/      Inicio, Destinos, Plan, Bóveda, Mis eSIMs, Consumo, Regreso
anchor/programs/megajusto_vault (Rust, Anchor 0.32.1)
```

**Programa `megajusto_vault`** — cuenta `Vault` (PDA `["vault", user]`): `user, charge_authority, treasury, cap_total, daily_cap, spent_total, spent_today, day_index, blocks_charged`.

| Instrucción | Quién firma | Qué hace |
|---|---|---|
| `initialize(cap_total, daily_cap, charge_authority)` | viajero | crea la bóveda, topes, tesorería y llave de cobro |
| `deposit(amount)` | viajero | carga lamports a la bóveda |
| `set_caps(cap_total, daily_cap)` | viajero | "permitir seguir" (no puede bajar de lo ya gastado) |
| `set_charge_authority(pk)` | viajero | rota o revoca la llave de cobro |
| `charge(amount, blocks, mb_per_block)` | llave de cobro | micropago a la tesorería; **falla** si supera tope total, tope diario o saldo |
| `withdraw(amount)` | viajero | retiro parcial |
| `close_vault()` | viajero | cierra y devuelve todo (saldo + renta) |

**Llave de sesión:** al abrir la bóveda, el navegador genera una llave (`charge_authority`) y el viajero le envía ~0.002 SOL para comisiones. Esa llave firma los micropagos **sin pedir firma en Phantom cada 50 MB**; el programa limita lo que puede cobrar. En producción esa llave vive en el backend del revendedor, que lee el consumo real desde la API del proveedor de eSIM. Al retirar, el saldo sobrante de comisiones también vuelve al viajero.

**Una sola firma** para abrir: top-up de tesorería (si hace falta) + fondo de comisiones + `initialize` + `deposit` van en una sola transacción.

## Qué es real y qué es simulado

| Parte | Estado |
|---|---|
| Programa Anchor (bóveda, topes, cobros, retiro) | **Real**. Compilado con `cargo-build-sbf`, probado en `solana-test-validator` (8/8 pruebas + flujo completo en el navegador). |
| Despliegue en devnet | **Pendiente**: falta SOL de devnet (el faucet RPC está cerrado). Script listo: `scripts/deploy-devnet.sh`. |
| Micropagos y recibos | **Reales** en localnet (y en devnet una vez desplegado, o con el modo escrow). Enlaces al Solana Explorer. |
| Moneda | SOL de prueba con **escala demo: 1 USD = 0.001 SOL**. En producción sería USDC (SPL). Bs a 6.96 por USD, referencial. |
| eSIM (QR, ICCID, LPA) | **Simulada**. No se conecta a ninguna red. |
| Consumo de datos | **Simulado**: perfiles (WhatsApp, navegación, mapas, redes, video) y control para acelerar el tiempo. |
| Precios por país | **Mock**, no son tarifas de ningún proveedor. |
| "Cargar con QR en bolivianos" | **Simulado**: muestra un QR de prueba; en producción sería un on-ramp Bs → USDC. |
| Soporte por WhatsApp | Botón de demostración, sin número real. |
| Modo escrow (respaldo) | Transferencias reales; **el escrow y los topes los controla la app**, no un programa. |

## Pitch (30 segundos)

"Cada vez que un boliviano viaja, compra 10 GB y usa 5. El resto se pierde. **MegaJusto** te cobra solo los megas que usas, en bloques de 50 MB, desde una bóveda en Solana. Tú pones el tope total y el diario, y el programa garantiza que nadie cobra más que eso. Al volver, tu saldo vuelve en segundos. Cada cobro es un recibo verificable. Solana lo hace posible porque cada micropago cuesta fracciones de centavo. Y la blockchain es invisible: puedes cargar con QR en bolivianos. Para los revendedores que ya existen, somos la capa de pago por uso que les falta."

## Pendientes / próximos pasos
- Desplegar en devnet (falta SOL de devnet) y probar con Phantom real (no se pudo probar sin la extensión).
- USDC (SPL token) en lugar de SOL; on-ramp real Bs → USDC.
- Backend real con API de un proveedor eSIM mayorista para leer el consumo.
- Cobro proporcional al último bloque no usado (hoy el bloque en curso se paga completo).
- La llave de sesión del prototipo se guarda en `localStorage` (solo para demo).
