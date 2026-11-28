import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Keypair } from '@solana/web3.js'
import { encodeTransferURL, lamportsToSolString, parseTransferURL } from '../src/lib/solanaPay.ts'

test('lamports are written as plain decimal SOL', () => {
  assert.equal(lamportsToSolString(25_000_000), '0.025')
  assert.equal(lamportsToSolString(1_000_000_000), '1')
  assert.equal(lamportsToSolString(1), '0.000000001')
  assert.equal(lamportsToSolString(1_500_000_001), '1.500000001')
})

test('transfer request URL follows the Solana Pay spec and round-trips', () => {
  const recipient = Keypair.generate().publicKey, reference = Keypair.generate().publicKey
  const url = encodeTransferURL({ recipient, lamports: 25_000_000, reference, label: 'MegaJusto', message: 'Top up your travel vault' })
  assert.match(url, new RegExp(`^solana:${recipient.toBase58()}\\?amount=0\\.025&reference=${reference.toBase58()}&label=MegaJusto&message=Top%20up%20your%20travel%20vault$`))
  const p = parseTransferURL(url)
  assert.equal(p.recipient.toBase58(), recipient.toBase58())
  assert.equal(p.reference.toBase58(), reference.toBase58())
  assert.equal(p.lamports, 25_000_000)
  assert.equal(p.message, 'Top up your travel vault')
})

test('rejects malformed requests', () => {
  assert.throws(() => parseTransferURL('https://example.com'))
  assert.throws(() => parseTransferURL(`solana:${Keypair.generate().publicKey.toBase58()}?amount=1e3&reference=x`))
})
