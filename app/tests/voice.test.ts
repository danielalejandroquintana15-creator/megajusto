import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const phrases = JSON.parse(readFileSync(new URL('../src/lib/voice-phrases.json', import.meta.url), 'utf8'))
const manifest = JSON.parse(readFileSync(new URL('../public/voice/manifest.json', import.meta.url), 'utf8'))

test('voice phrases exist in EN and ES for the same events', () => {
  assert.deepEqual(Object.keys(phrases.en).sort(), Object.keys(phrases.es).sort())
  for (const ev of ['block', 'cap80', 'capReached', 'dailyReached', 'noFunds', 'topup', 'refund']) assert.ok(phrases.en[ev] && phrases.es[ev], ev)
})

test('voice manifest only lists files for known events', () => {
  for (const f of manifest.files) {
    const m = /^(en|es)\/(\w+)\.mp3$/.exec(f)
    assert.ok(m && phrases[m[1]][m[2]], f)
  }
})
