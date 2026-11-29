import { test } from 'node:test'
import assert from 'node:assert/strict'
import { programErrorKind, kindError } from '../src/lib/errorKind.ts'

test('charge errors are classified by type, not by language', () => {
  assert.equal(programErrorKind(new Error('custom program error: 0x1771')), 'cap')
  assert.equal(programErrorKind(new Error('custom program error: 0x1772')), 'daily')
  assert.equal(programErrorKind(new Error('custom program error: 0x1773')), 'funds')
  assert.equal(programErrorKind(new Error('Attempt to debit: insufficient lamports')), 'funds')
  assert.equal(programErrorKind(new Error('err.capTotal')), 'cap')
  assert.equal(programErrorKind(kindError('anything in any language', 'daily')), 'daily')
  assert.equal(programErrorKind(new Error('Failed to fetch')), null)
})
