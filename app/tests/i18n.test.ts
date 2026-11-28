// node --test tests/  (Node 22.6+ runs .ts files with type stripping)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DICTS, PLACE_EN } from '../src/i18n/dict.ts'
import { DESTINATIONS } from '../src/lib/data.ts'

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',')

test('English and Spanish dictionaries have the same keys', () => {
  assert.deepEqual(Object.keys(DICTS.es).sort(), Object.keys(DICTS.en).sort())
})

test('every translation keeps the same {placeholders}', () => {
  for (const k of Object.keys(DICTS.en) as (keyof typeof DICTS.en)[]) {
    assert.equal(placeholders(DICTS.es[k]), placeholders(DICTS.en[k]), `placeholder mismatch in ${k}`)
  }
})

test('no empty strings', () => {
  for (const lang of ['en', 'es'] as const) for (const [k, v] of Object.entries(DICTS[lang])) assert.ok(v.trim(), `${lang}.${k} is empty`)
})

test('every destination and region has an English name', () => {
  for (const d of DESTINATIONS) {
    assert.ok(PLACE_EN[d.name], `missing English name for ${d.name}`)
    assert.ok(PLACE_EN[d.region], `missing English region for ${d.region}`)
  }
})

test('roaming rates are per MB and in a sane range (Entel Nov-2026)', () => {
  for (const d of DESTINATIONS) {
    assert.ok(d.roamingPerMB > 0 && d.roamingPerMB <= 0.5, `${d.code} roaming ${d.roamingPerMB} USD/MB`)
    assert.ok(['entel', 'estimate'].includes(d.roamingSource))
  }
  assert.equal(DESTINATIONS.find((d) => d.code === 'ES')?.roamingPerMB, 0.3)
})
