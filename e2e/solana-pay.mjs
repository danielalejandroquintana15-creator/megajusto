// Solana Pay end to end on a local validator (needs `scripts/start-localnet.sh` and `VITE_CLUSTER=localnet npm run dev -- --port 5174`).
// A script plays the payer's wallet: it reads the transfer request from the page, pays half (must be rejected),
// then pays in full (must confirm), opens the vault, tops it up with a second Solana Pay request and withdraws.
//
//   BASE=http://localhost:5174/ LANG2=en|es VP=mobile|desktop node solana-pay.mjs
import { mkdirSync } from 'fs'
import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'
import { chromium } from 'playwright-core'
const HERE = dirname(fileURLToPath(import.meta.url))
const { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } = createRequire(resolve(HERE, '../app/package.json'))('@solana/web3.js')
const { parseTransferURL } = await import(resolve(HERE, '../app/src/lib/solanaPay.ts'))
const BASE = process.env.BASE || 'http://localhost:5174/', LANG = process.env.LANG2 || 'en', VP = process.env.VP || 'mobile'
const OUT = resolve(process.env.OUT || resolve(HERE, '../screenshots-demo')); mkdirSync(OUT, { recursive: true })
const T = { en: { dests: 'See destinations and prices', brazil: 'Brazil', plan: 'Load balance and set my cap', sp: 'Solana Pay', paid: 'Payment received and verified', create: 'Create vault', esims: 'My eSIMs', activate: "I've landed", onTrip: 'On the trip', spTop: 'Top up US$ 5.00 with Solana Pay', withdraw: "I'm back: withdraw balance", back: 'Welcome back' },
            es: { dests: 'Ver destinos y precios', brazil: 'Brasil', plan: 'Cargar saldo y poner mi tope', sp: 'Solana Pay', paid: 'Pago recibido y verificado', create: 'Crear bóveda', esims: 'Mis eSIMs', activate: 'Ya llegué', onTrip: 'En viaje', spTop: 'Recargar US$ 5.00 con Solana Pay', withdraw: 'Volví: retirar saldo', back: 'Bienvenido de vuelta' } }[LANG]
const conn = new Connection('http://127.0.0.1:8899', 'confirmed')
const payer = Keypair.generate()
await conn.confirmTransaction(await conn.requestAirdrop(payer.publicKey, 5 * LAMPORTS_PER_SOL), 'confirmed')
const pay = async (url, factor = 1) => {
  const r = parseTransferURL(url)
  const ix = SystemProgram.transfer({ fromPubkey: payer.publicKey, toPubkey: r.recipient, lamports: Math.floor(r.lamports * factor) })
  ix.keys.push({ pubkey: r.reference, isSigner: false, isWritable: false }) // como hace una wallet Solana Pay
  const sig = await sendAndConfirmTransaction(conn, new Transaction().add(ix), [payer], { commitment: 'confirmed' })
  return { r, sig }
}
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await browser.newContext(VP === 'mobile' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1366, height: 860 } })
const page = await ctx.newPage()
const errs = []
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)) })
page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message))
await page.goto(BASE); await page.evaluate((l) => { localStorage.clear(); localStorage.setItem('mj_lang', l) }, LANG); await page.reload()
await page.click(`text=${T.dests}`); await page.click(`text=${T.brazil}`); await page.click(`text=${T.plan}`)
const inputs = page.locator('input[type=number]')
await inputs.nth(0).fill('20'); await inputs.nth(1).fill('3'); await inputs.nth(2).fill('0')
await page.click(`button[aria-pressed]:has-text("${T.sp}")`)
const box = page.getByTestId('solana-pay')
await box.waitFor(); await page.waitForTimeout(500)
await box.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${OUT}/solpay-${VP}-${LANG}-1-qr.png` })
const url1 = await box.getAttribute('data-url')
const href = await box.locator('a').first().getAttribute('href')
if (href !== url1) errs.push('deep link != QR url')
const createDisabled0 = await page.locator(`button:has-text("${T.create}")`).isDisabled()
if (!createDisabled0) errs.push('create enabled before payment')
// pago insuficiente: no debe confirmar
await pay(url1, 0.5); await page.waitForTimeout(6000)
if (await page.locator(`text=${T.paid}`).count()) errs.push('underpayment accepted!')
const underTxt = await box.innerText()
// pago correcto
const { r, sig } = await pay(url1)
const t0 = Date.now()
await page.waitForSelector(`text=${T.paid}`, { timeout: 20000 })
const confirmMs = Date.now() - t0
await page.waitForFunction((t) => ![...document.querySelectorAll('button')].find((b) => b.textContent.includes(t))?.disabled, T.create, { timeout: 15000 })
await page.screenshot({ path: `${OUT}/solpay-${VP}-${LANG}-2-paid.png` })
await page.click(`button:has-text("${T.create}")`)
await page.waitForSelector(`h1:has-text("${T.esims}")`, { timeout: 60000 })
await page.click(`text=${T.activate}`); await page.waitForSelector(`text=${T.onTrip}`); await page.waitForTimeout(3000)
const vaultHref = await page.locator('a[href*="address"]').first().getAttribute('href')
const vaultAddr = new PublicKey(vaultHref.match(/address\/([1-9A-HJ-NP-Za-km-z]+)/)[1])
const before = await conn.getBalance(vaultAddr)
await page.locator('input[type=range]').fill('1')
await page.click(`button:has-text("${T.spTop}")`)
const box2 = page.getByTestId('solana-pay'); await box2.waitFor(); await box2.scrollIntoViewIfNeeded(); await page.waitForTimeout(400)
await page.screenshot({ path: `${OUT}/solpay-${VP}-${LANG}-3-topup-qr.png` })
const url2 = await box2.getAttribute('data-url')
const p2 = await pay(url2)
await page.waitForSelector('[data-testid=solana-pay]', { state: 'detached', timeout: 40000 })
await page.waitForTimeout(1500)
const after = await conn.getBalance(vaultAddr)
await page.screenshot({ path: `${OUT}/solpay-${VP}-${LANG}-4-after-topup.png`, fullPage: true })
const ow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
await page.click(`button:has-text("${T.withdraw}")`); await page.waitForSelector(`text=${T.back}`, { timeout: 60000 })
const final = await conn.getBalance(vaultAddr)
const res = { LANG, VP, url1, recipient: r.recipient.toBase58(), lamports1: r.lamports, sig1: sig.slice(0, 12), confirmMs, underTxt: underTxt.split('\n').filter((l) => /verif|retry|reintent|low/i.test(l)), vault: vaultAddr.toBase58(), vaultBefore: before, vaultAfterTopup: after, delta: after - before, url2Recipient: p2.r.recipient.toBase58(), url2Lamports: p2.r.lamports, vaultAfterWithdraw: final, overflowX: ow, errs }
if (after - before < 5_000_000) errs.push('vault did not grow by 5,000,000 lamports')
console.log(JSON.stringify(res, null, 1))
await browser.close(); process.exit(errs.length ? 1 : 0)
