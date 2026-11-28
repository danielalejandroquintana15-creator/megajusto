import { readFileSync } from 'fs'
import { chromium } from 'playwright-core'

const BASE = process.env.BASE || 'http://localhost:5173'
const OUT = '/workspace/esim-solana/screenshots-demo'
const PFX = 'devnet-real'
const BURNER_SECRET = JSON.parse(readFileSync('/tmp/mj-devnet/burner-secret.json', 'utf8'))

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const page = await ctx.newPage()
const errs = []
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message))

const shot = async (n, full = true) => {
  await page.waitForTimeout(500)
  if (full) {
    const h = await page.addStyleTag({ content: 'header,nav,.fab{position:static!important;transform:none!important;translate:none!important;left:auto!important;margin:0 auto}' })
    await page.screenshot({ path: `${OUT}/${PFX}-${n}.png`, fullPage: true })
    await h.evaluate((e) => e.remove())
  } else {
    await page.screenshot({ path: `${OUT}/${PFX}-${n}.png` })
  }
  console.log('shot', n)
}

await page.goto(BASE)
await page.evaluate((secret) => {
  localStorage.clear()
  localStorage.setItem('mj_burner', JSON.stringify(secret))
}, BURNER_SECRET)
await page.reload()
await page.waitForSelector('text=Internet en tu viaje')
await shot('01-inicio')

await page.click('text=Ver destinos y precios')
await shot('02-destinos')

await page.click('text=Brasil')
await shot('03-plan')

await page.click('text=Cargar saldo y poner mi tope')
await page.waitForSelector('text=Tu bóveda de viaje')
const inputs = page.locator('input[type=number]')
await inputs.nth(0).fill('20')
await inputs.nth(1).fill('3')
await inputs.nth(2).fill('0')
// Modo demo is the default. Wait until the funded burner balance appears.
await page.waitForFunction(() => {
  const t = document.body.innerText
  return /Saldo:.*0\.[0-9]+ SOL/.test(t) && !/Saldo: 0\.0000 SOL/.test(t)
}, null, { timeout: 30000 })
await shot('04-boveda')

await page.click('button:has-text("Crear bóveda")')
await page.waitForSelector('text=Mis eSIMs', { timeout: 120000 })
await shot('05-mis-esims')

await page.click('text=Ya llegué: activar y navegar')
await page.waitForSelector('text=En viaje', { timeout: 120000 })
await page.click('button:has-text("Redes")')
await page.waitForTimeout(8000)
await shot('06-consumo')

await page.click('button:has-text("Video HD")')
await page.locator('input[type=range]').fill('240')
await page.waitForSelector('text=Llegaste a tu tope del viaje', { timeout: 240000 })
await page.waitForTimeout(4000)
await shot('07-tope-alcanzado')

await page.click('text=Permitir US$ 2 más')
await page.waitForTimeout(15000)
await shot('08-tope-ampliado')

await page.click('button:has-text("Volví: retirar saldo")')
await page.waitForSelector('text=Bienvenido de vuelta', { timeout: 120000 })
await shot('09-retiro')

const links = await page.$$eval('a[href*="explorer.solana.com/tx"]', (as) => as.map((a) => a.href))
console.log('explorer tx links:', links.length)
for (const l of links.slice(0, 5)) console.log(' ', l)
console.log('cluster badges:', await page.locator('text=devnet').count())
console.log('errors', JSON.stringify(errs, null, 0))
await browser.close()
