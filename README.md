> 🇬🇧 **English version of the app.** This branch (`english`) translates the whole UI (screens, toasts, errors, receipts, page title/meta) to English. Logic, program and on-chain behavior are identical to `main`.

# MegaJusto

**Datos de viaje, paga solo lo que usas.**

Prototipo para el [Dev3pack Solana University Hackathon 2026](https://hack.dev3pack.xyz/) — sede Santa Cruz, Bolivia (entrega: 29 de noviembre de 2026).

**Autor:** Daniel Alejandro de la Quintana Amelunge, Karla Noelia Choque Temo, Fabio Andres Puma Menchaca, Gabriel Mamani Sandoval (UAGRM, Santa Cruz).

[Demo en vivo](https://danielalejandroquintana15-creator.github.io/megajusto/) · [Programa en Solana devnet](https://explorer.solana.com/address/CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv?cluster=devnet)

---

## El problema

Cuando viajas, la forma habitual de tener internet es comprar un paquete eSIM fijo (por ejemplo 10 GB). Si usas 5 GB, **pierdes los otros 5**. El roaming de la operadora sale todavía más caro. En Bolivia ya hay revendedores de eSIM que venden esos paquetes y cobran con QR en bolivianos, pero el modelo sigue siendo el mismo: pagas un bloque cerrado y no te devuelven lo que no usaste.

## La solución

MegaJusto es una **capa de pago por uso**:

1. Cargas saldo en una **bóveda on-chain en Solana** y fijas un **tope total** (y, si quieres, un **tope diario**).
2. Activas tu eSIM (en este prototipo, **de prueba**: QR e ICCID simulados).
3. A medida que navegas, la app cobra **micropagos automáticos por bloques de 50 MB**. El programa en Solana garantiza que **nunca se cobra más que tu tope ni más que tu saldo**, y que solo una llave autorizada puede cobrar.
4. Si llegas al tope, los datos se **pausan** y la app te pide permiso para seguir.
5. Al volver, **retiras el saldo no usado al instante**. Cada cobro queda como **recibo verificable** en el Solana Explorer.

**Modelo de negocio:** la empresa compra datos al por mayor y los revende por MB. El riesgo de los megas no usados se reparte entre muchos viajeros. También puede ser una capa que un revendedor existente sume a su producto, sin cambiar de proveedor. La blockchain puede quedar invisible: el viajero carga con QR en bolivianos (on-ramp simulado en este prototipo).

<p align="center">
  <img src="docs/screenshots/01-inicio.png" width="280" alt="Pantalla de inicio de MegaJusto">
  <img src="docs/screenshots/04-boveda.png" width="280" alt="Bóveda: saldo, tope y wallet demo en devnet">
</p>
<p align="center">
  <img src="docs/screenshots/06-consumo.png" width="280" alt="Consumo en vivo y recibos on-chain">
  <img src="docs/screenshots/07-tope-alcanzado.png" width="280" alt="Datos en pausa al llegar al tope">
  <img src="docs/screenshots/09-retiro.png" width="280" alt="Retiro del saldo no usado">
</p>

## Cómo funciona con Solana

El programa Anchor `megajusto_vault` guarda el saldo en una cuenta PDA `["vault", user]`. El viajero deposita, fija los topes y autoriza una **llave de sesión** (en el prototipo vive en el navegador; en producción estaría en el backend del revendedor). Esa llave firma los micropagos **sin pedir una firma en Phantom cada 50 MB**, pero el programa limita lo que puede cobrar.

| Instrucción | Quién firma | Qué hace |
|---|---|---|
| `initialize` | viajero | crea la bóveda, topes, tesorería y llave de cobro |
| `deposit` | viajero | carga saldo |
| `set_caps` | viajero | cambia los topes (“permitir seguir”) |
| `charge` | llave de cobro | micropago a la tesorería; **falla** si supera tope o saldo |
| `withdraw` / `close_vault` | viajero | retira lo no usado (al cerrar, también la renta) |

**Programa en devnet**

- Program ID: [`CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv`](https://explorer.solana.com/address/CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv?cluster=devnet)
- Transacción de deploy: [`4GkcuPvs…HbhY`](https://explorer.solana.com/tx/4GkcuPvsAuvPGPuSBovMW5iwCuWiTJSUpXjcpbusES4xtVv8MuF1bzZaSJjnyNRHs5qqmv7K1zdabUPJHyJHbhY?cluster=devnet)
- Tesorería (recibe los micropagos): `J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe`

La escala de la demo es **1 USD = 0.001 SOL de prueba**, para que unos pocos SOL de devnet alcancen. En producción el saldo sería USDC.

## Cómo probar la demo

**Sitio público:** [https://danielalejandroquintana15-creator.github.io/megajusto/](https://danielalejandroquintana15-creator.github.io/megajusto/)

1. Entra y elige un destino (por ejemplo Brasil).
2. En “Tu bóveda de viaje” deja **Modo demo** (no hace falta Phantom).
3. El faucet RPC de devnet está **cerrado** (`requestAirdrop` responde HTTP 410). Si tu wallet demo no tiene SOL de prueba:
   - copia la dirección, pide SOL en [faucet.solana.com](https://faucet.solana.com) y espera a que aparezca el saldo, **o**
   - elige **Sin blockchain** para recorrer todo el flujo en una simulación local (los recibos se marcan como “simulado”).
4. Crea la bóveda, instala la eSIM de prueba, simula el uso (hay un control para acelerar el tiempo), llega al tope, autoriza un poco más y retira el saldo al volver.

También puedes conectar **Phantom** (red Devnet) si ya tienes SOL de prueba.

## Cómo correrlo en tu máquina

Requisitos: Node 20+ (se probó con Node 24). Para la parte on-chain: Solana CLI (Agave 4.x) y Anchor 0.32.1.

```bash
git clone https://github.com/danielalejandroquintana15-creator/megajusto.git
cd megajusto/app
npm install
npm run dev          # http://localhost:5173  (apunta a Solana devnet)
```

**Demo completa contra un validador local** (programa real, airdrop ilimitado):

```bash
./scripts/start-localnet.sh    # validador + programa + app en http://localhost:5174
```

**Pruebas del programa en devnet** (necesitas una wallet local financiada en `~/.config/solana/id.json`; no subas esa llave):

```bash
node anchor/tests-onchain-devnet.mjs
```

Variables opcionales en `app/.env` (no hay secretos; copia desde abajo):

| Variable | Por defecto |
|---|---|
| `VITE_CLUSTER` | `devnet` (o `localnet`) |
| `VITE_RPC_URL` | RPC de ese cluster |
| `VITE_PROGRAM_ID` | `CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv` |
| `VITE_TREASURY` | `J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe` |
| `VITE_BASE` | `/` (en GitHub Pages se construye con `/megajusto/`) |

## App Android (APK)

Empaquetada con **Capacitor** (los archivos web van dentro del APK, base `./`, red devnet). Descarga el APK de la [última release](https://github.com/danielalejandroquintana15-creator/megajusto/releases/latest) (`MegaJusto-v0.1-debug.apk`), copia el archivo al teléfono y ábrelo; Android pedirá permitir **instalar apps de origen desconocido** para tu navegador o gestor de archivos.

- Dentro del APK funcionan el **modo demo (wallet burner)** y la **simulación local**; las llamadas RPC a devnet usan el permiso de Internet.
- No hay extensión de Phantom en un WebView. **Solana Mobile Wallet Adapter no está incluido** (pendiente).
- Es un APK **debug** (firmado con la llave debug de Android), solo para pruebas.

Para reconstruirlo (JDK 21 y Android SDK):

```bash
cd app && npm install
npm run build:android            # build web (base ./) + cap sync
cd android && ./gradlew assembleDebug
# app/android/app/build/outputs/apk/debug/app-debug.apk
```

## Qué es real y qué es simulado

| Parte | Estado |
|---|---|
| Programa Anchor (bóveda, topes, cobros, retiro) | **Real**, desplegado y verificado en **devnet** |
| Micropagos y recibos | **Reales** en devnet (y en localnet). Cada uno tiene enlace al Explorer |
| Moneda | SOL de prueba, escala demo 1 USD = 0.001 SOL. En producción sería USDC. Bs a 6.96 por USD, referencial |
| eSIM (QR, ICCID, LPA) | **Simulada**. No se conecta a una red real |
| Consumo de datos | **Simulado**: perfiles (WhatsApp, navegación, mapas, redes, video) y control de velocidad |
| Precios por país | **Mock**, no son tarifas de ningún proveedor |
| “Cargar con QR en bolivianos” | **Simulado**. En producción un on-ramp convertiría Bs → USDC |
| Soporte por WhatsApp | Botón de demostración, sin número real |
| Modo “Sin blockchain” | Todo ocurre en el navegador, útil si no tienes SOL de prueba |

## Arquitectura

```
app/          Vite + React 19 + Tailwind 4 + @solana/web3.js + wallet-adapter
  lib/program.ts    cliente del programa (instrucciones + decodificación, sin IDL)
  lib/backends.ts   tres backends con la misma interfaz:
                      program → programa Anchor real
                      escrow  → transferencias reales si el programa no está desplegado
                      local   → simulación en el navegador
anchor/programs/megajusto_vault   Rust, Anchor 0.32.1
```

Al abrir la bóveda, una sola transacción crea la cuenta, fija los topes, deposita y autoriza la llave de cobro.

## Camino por delante

- Añadir Solana Mobile Wallet Adapter a la app Android y firmar un APK release.
- Probar con Phantom en un celular o extensión real (el recorrido automático se hizo con una wallet demo).
- Pasar de SOL de prueba a USDC (token SPL) y un on-ramp real Bs → USDC.
- Backend con la API de un proveedor eSIM mayorista para leer el consumo verdadero.
- Cobro proporcional del último bloque (hoy el bloque en curso se paga completo).
- Sacar la llave de sesión del `localStorage` del navegador y dejarla en un backend.

