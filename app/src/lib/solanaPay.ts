/**
 * Solana Pay — transfer request (https://docs.solanapay.com/spec#specification-transfer-request)
 *   solana:<recipient>?amount=<decimal SOL>&reference=<pubkey>&label=..&message=..
 * Implementación mínima sin dependencias extra (equivalente a encodeURL / findReference /
 * validateTransfer de @solana/pay) para no sumar peso al bundle.
 */
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, type ParsedTransactionWithMeta } from '@solana/web3.js'

export interface TransferRequest {
  recipient: PublicKey
  /** monto en lamports (SOL nativo) */
  lamports: number
  reference: PublicKey
  label?: string
  message?: string
  memo?: string
}

/** lamports → SOL decimal sin notación exponencial ni ceros sobrantes (máx. 9 decimales). */
export function lamportsToSolString(lamports: number) {
  const whole = Math.floor(lamports / LAMPORTS_PER_SOL)
  const frac = String(lamports % LAMPORTS_PER_SOL).padStart(9, '0').replace(/0+$/, '')
  return frac ? `${whole}.${frac}` : String(whole)
}

export function encodeTransferURL(r: TransferRequest) {
  const q = new URLSearchParams()
  q.set('amount', lamportsToSolString(r.lamports))
  q.append('reference', r.reference.toBase58())
  if (r.label) q.set('label', r.label)
  if (r.message) q.set('message', r.message)
  if (r.memo) q.set('memo', r.memo)
  // URLSearchParams codifica espacios como '+'; el spec pide percent-encoding (encodeURIComponent)
  return `solana:${r.recipient.toBase58()}?${q.toString().replace(/\+/g, '%20')}`
}

export function parseTransferURL(url: string): TransferRequest {
  const m = /^solana:([1-9A-HJ-NP-Za-km-z]{32,44})(\?.*)?$/.exec(url)
  if (!m) throw new Error('not a solana: transfer request')
  const q = new URLSearchParams((m[2] ?? '').slice(1))
  const amount = q.get('amount') ?? '0'
  if (!/^\d+(\.\d{1,9})?$/.test(amount)) throw new Error('bad amount')
  const [w, f = ''] = amount.split('.')
  const ref = q.get('reference')
  if (!ref) throw new Error('missing reference')
  return {
    recipient: new PublicKey(m[1]),
    lamports: Number(w) * LAMPORTS_PER_SOL + Number(f.padEnd(9, '0')),
    reference: new PublicKey(ref),
    label: q.get('label') ?? undefined,
    message: q.get('message') ?? undefined,
    memo: q.get('memo') ?? undefined,
  }
}

export const newReference = () => Keypair.generate().publicKey

/** Firmas confirmadas (sin error) que incluyen la referencia, de la más nueva a la más vieja. */
export async function findReferences(conn: Connection, reference: PublicKey) {
  const sigs = await conn.getSignaturesForAddress(reference, { limit: 20 }, 'confirmed')
  return sigs.filter((s) => !s.err).map((s) => s.signature)
}

/** Verifica que la transacción pagó al menos `lamports` al destinatario e incluye la referencia. */
export async function validateTransfer(conn: Connection, sig: string, req: Pick<TransferRequest, 'recipient' | 'lamports' | 'reference'>) {
  const tx: ParsedTransactionWithMeta | null = await conn.getParsedTransaction(sig, { commitment: 'confirmed', maxSupportedTransactionVersion: 0 })
  if (!tx?.meta) throw new Error('transaction not found')
  if (tx.meta.err) throw new Error('transaction failed')
  const keys = tx.transaction.message.accountKeys.map((k) => k.pubkey.toBase58())
  const i = keys.indexOf(req.recipient.toBase58())
  if (i < 0) throw new Error('recipient not found')
  if (!keys.includes(req.reference.toBase58())) throw new Error('reference not found')
  const received = tx.meta.postBalances[i] - tx.meta.preBalances[i]
  if (received < req.lamports) throw new Error(`amount too low: ${received} < ${req.lamports}`)
  return { sig, received }
}
