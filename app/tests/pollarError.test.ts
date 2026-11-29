import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pollarErrorFields, pollarPayError } from '../src/lib/pollarError.ts'

test('reads details when message is missing (the live-site failure shape)', () => {
  const f = pollarErrorFields({ status: 'error', details: 'Not enough balance to cover the amount and the network fee.', code: 'TX_INSUFFICIENT_BALANCE' })
  assert.equal(f.funds, true)
  assert.equal(f.code, 'TX_INSUFFICIENT_BALANCE')
  assert.match(f.details, /Not enough balance/)
  const e = pollarPayError({ status: 'error', details: 'Not enough balance to cover the amount and the network fee.' })
  assert.equal(e.funds, true)
  assert.match(e.message, /Not enough balance/)
})

test('falls back to the generic string only when Pollar returns no fields', () => {
  const f = pollarErrorFields({ status: 'error' })
  assert.equal(f.funds, false)
  assert.equal(f.details, 'Pollar payment failed')
})

test('does not treat the generic fallback as the only message when details exist', () => {
  const f = pollarErrorFields({ status: 'error', message: 'Pollar payment failed', details: 'txInsufficientBalance' })
  assert.equal(f.funds, true)
  assert.match(f.details, /txInsufficientBalance/)
})

test('classifies insufficient-lamports wording as funds', () => {
  assert.equal(pollarErrorFields(new Error('Attempt to debit an account but found insufficient lamports')).funds, true)
  assert.equal(pollarErrorFields({ code: 'TX_SOURCE_NOT_FOUND', details: 'This wallet isn\'t active on the network yet.' }).funds, false)
})
