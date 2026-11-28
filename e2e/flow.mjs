// End-to-end walk of the app with Playwright (mobile viewport 390x844).
//
//   BASE=http://localhost:5174 MODE=program node e2e/flow.mjs   # localnet: real program, airdrop works
//   BASE=http://localhost:5173 MODE=local   node e2e/flow.mjs   # simulation only (no SOL)
//   BASE=http://localhost:5173 MODE=program BURNER_SECRET_FILE=./burner.json node e2e/flow.mjs   # devnet with a pre-funded demo wallet
//
// Env: OUT (screenshot folder, default ../screenshots-demo), PFX (file prefix), CHROME_PATH (default /usr/bin/google-chrome),
//      VIEWPORT=desktop for 1366x800. Exits with code 1 on console errors or a failed step.
import { readFileSync, mkdirSync } from 'fs'
import { dirname, resolve } from 'path'
import { fileURLToPath } from 'url'
import { chromium } from 'playwright-core'

const HERE = dirname(fileURLToPath(import.meta.url))
const BASE = process.env.BASE || 'http://localhost:5174'
const MODE = process.env.MODE || 'local'
const OUT = resolve(process.env.OUT || resolve(HERE, '../screenshots-demo'))
const PFX = process.env.PFX || `${MODE}`
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome'
const BURNER = process.env.BURNER_SECRET_FILE ? JSON.parse(readFileSync(process.env.BURNER_SECRET_FILE, 'utf8')) : null
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] })
const ctx = await browser.newContext(process.env.VIEWPORT === 'desktop'
  ? { viewport: { width: 1366, height: 800 } }
  : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const page = await ctx.newPage()
const errs = []
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()) })
page.on('pageerror', (e) => errs.push('PAGEERROR ' + e.message))
const shot = async (n) => { await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/${PFX}-${n}.png` }); console.log('shot', n) }

try {
  await page.goto(BASE)
  await page.evaluate((secret) => { localStorage.clear(); localStorage.setItem('mj_lang', 'en'); if (secret) localStorage.setItem('mj_burner', JSON.stringify(secret)) }, BURNER)
  await page.reload()
  await page.waitForSelector('text=Data for your trip'); await shot('01-home')
  await page.click('text=See destinations and prices'); await shot('02-destinations')
  await page.click('text=Brazil'); await shot('03-plan')
  await page.click('text=Load balance and set my cap')
  await page.waitForSelector('text=Your travel vault')
  const inputs = page.locator('input[type=number]')
  await inputs.nth(0).fill('20'); await inputs.nth(1).fill('3'); await inputs.nth(2).fill('0')
  if (MODE === 'program') {
    await page.click('text=Demo wallet (devnet)')
    if (!BURNER) await page.click('text=Request 1 test SOL')
    await page.waitForFunction(() => /Balance: (?!0\.0000)\d+\.\d+ SOL/.test(document.body.innerText), null, { timeout: 60000 })
  }
  await shot('04-vault')
  await page.click('button:has-text("Create vault")')
  await page.waitForSelector('h1:has-text("My eSIMs")', { timeout: 120000 }); await shot('05-esim')
  await page.click("text=I've landed: activate and browse")
  await page.waitForSelector('text=On the trip', { timeout: 120000 })
  await page.click('button:has-text("Social")'); await page.waitForTimeout(8000); await shot('06-usage')
  await page.click('button:has-text("HD video")'); await page.locator('input[type=range]').fill('240')
  await page.waitForSelector('text=You reached your trip cap', { timeout: 240000 }); await page.waitForTimeout(3000); await shot('07-cap-reached')
  await page.click('text=Allow US$ 2.00 more'); await page.waitForTimeout(MODE === 'program' ? 12000 : 5000); await shot('08-cap-raised')
  await page.click("button:has-text(\"I'm back: withdraw balance\")")
  await page.waitForSelector('text=Welcome back', { timeout: 120000 }); await shot('09-return')
  const links = await page.$$eval('a[href*="explorer.solana.com/tx"]', (as) => as.map((a) => a.href))
  console.log('explorer tx links:', links.length)
} catch (e) {
  errs.push('STEP FAILED: ' + (e?.message ?? e))
}
await browser.close()
console.log(errs.length ? `FAIL\n${errs.join('\n')}` : 'PASS (0 console errors)')
process.exit(errs.length ? 1 : 0)
