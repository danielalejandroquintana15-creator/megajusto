import { chromium } from 'playwright-core'
const BASE = process.env.BASE || 'http://localhost:5174'
const OUT = '/workspace/esim-solana/screenshots-demo'
const PFX = process.env.PFX || 'localnet'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const page = await ctx.newPage()
const errs = []
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message))
const shot = async (n, full = true) => {
  await page.waitForTimeout(400)
  if (full) { const h = await page.addStyleTag({ content: 'header,nav,.fab{position:static!important;transform:none!important;translate:none!important;left:auto!important;margin:0 auto}' }); await page.screenshot({ path: `${OUT}/${PFX}-${n}.png`, fullPage: true }); await h.evaluate((e) => e.remove()) }
  else await page.screenshot({ path: `${OUT}/${PFX}-${n}.png` })
  console.log('shot', n)
}
await page.goto(BASE); await page.evaluate(() => localStorage.clear()); await page.reload()
await page.waitForSelector('text=Internet en tu viaje')
await shot('01-inicio')
await page.click('text=Ver destinos y precios'); await shot('02-destinos')
await page.click('text=Brasil'); await shot('03-plan')
await page.click('text=Cargar saldo y poner mi tope')
await page.waitForSelector('text=Tu bóveda de viaje')
const inputs = page.locator('input[type=number]')
await inputs.nth(0).fill('20'); await inputs.nth(1).fill('3'); await inputs.nth(2).fill('0')
if (process.env.MODE === 'local') {
  await page.click('text=Sin blockchain')
} else {
  await page.click('text=Pedir 1 SOL de prueba')
  await page.waitForSelector('text=/Recibiste|faucet|Límite|No se pudo/', { timeout: 30000 })
  await page.waitForTimeout(5500)
}
await shot('04-boveda')
if (process.env.STOP_AFTER_VAULT) { console.log('errors', errs); await browser.close(); process.exit(0) }
await page.click('button:has-text("Crear bóveda")')
await page.waitForSelector('text=Mis eSIMs', { timeout: 60000 })
await shot('05-mis-esims')
await page.click('text=Ya llegué: activar y navegar')
await page.waitForSelector('text=En viaje')
await page.click('button:has-text("Redes")')
await page.waitForTimeout(6000)
await shot('06-consumo')
await page.click('button:has-text("Video HD")')
await page.locator('input[type=range]').fill('240')
await page.waitForSelector('text=Llegaste a tu tope del viaje', { timeout: 90000 })
await page.waitForTimeout(4000)
await shot('07-tope-alcanzado')
await page.click('text=Permitir US$ 2 más')
await page.waitForTimeout(8000)
await shot('08-tope-ampliado', false)
await page.click('button:has-text("Volví: retirar saldo")')
await page.waitForSelector('text=Bienvenido de vuelta', { timeout: 60000 })
await shot('09-retiro')
const links = await page.$$eval('a[href*="explorer.solana.com/tx"]', (as) => as.map((a) => a.href))
console.log('explorer tx links:', links.length, links.slice(0, 3))
console.log('errors', errs)
await browser.close()
