import { test } from 'node:test'
import assert from 'node:assert/strict'
import { waitForMinBalance } from '../src/lib/waitBalance.ts'

test('resolves when the balance reaches the target', async () => {
  let n = 0
  const r = await waitForMinBalance(async () => { n += 1_000_000; return n }, 2_500_000, { intervalMs: 1, timeoutMs: 200 })
  assert.equal(r.ok, true)
  assert.ok(r.balance >= 2_500_000)
})

test('does not hang: times out and returns the last balance', async () => {
  const r = await waitForMinBalance(async () => 0, 25_000_000, { intervalMs: 5, timeoutMs: 20 })
  assert.equal(r.ok, false)
  assert.equal(r.balance, 0)
})

test('stops when cancelled', async () => {
  let cancelled = false
  setTimeout(() => { cancelled = true }, 10)
  const r = await waitForMinBalance(async () => 0, 25_000_000, { intervalMs: 5, timeoutMs: 5_000, cancelled: () => cancelled })
  assert.equal(r.ok, false)
})
