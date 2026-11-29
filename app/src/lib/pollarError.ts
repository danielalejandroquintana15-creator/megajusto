/**
 * Errores de un pago Pollar. El SDK suele devolver `{ status: 'error', details, code }`
 * (a veces sin `message`); hay que leer `details` para no tragar la causa real.
 */
export type PollarPayOutcome = {
  status?: string
  message?: string
  details?: string
  code?: string
  resultCode?: string
  hash?: string
}

const FUNDS_RE = /TX_INSUFFICIENT_BALANCE|INSUFFICIENT_BALANCE|not enough (balance|sol|funds)|insufficient (funds|balance|lamports|sol)|underfunded|paymentUnderfunded|txInsufficientBalance|op_underfunded|0x1\b/i

function field(v: unknown): string {
  return typeof v === 'string' && v.trim() ? v.trim() : ''
}

/** Campos útiles de un resultado o una excepción de `sendPayment`. */
export function pollarErrorFields(e: unknown): { details: string; code: string; funds: boolean } {
  const o = e && typeof e === 'object' ? (e as PollarPayOutcome & { cause?: unknown }) : {}
  const nested = o.cause && typeof o.cause === 'object' ? (o.cause as PollarPayOutcome) : {}
  const code = field(o.code) || field(o.resultCode) || field(nested.code) || field(nested.resultCode)
  const parts = [field(o.message), field(o.details), field(nested.message), field(nested.details), code]
    .filter(Boolean)
    .filter((s, i, a) => a.indexOf(s) === i)
  // Evitar que el fallback genérico tape el detalle real.
  const details = parts.filter((s) => s !== 'Pollar payment failed' && s !== 'Pollar payment needs approval').join(' — ')
    || (e instanceof Error ? e.message : '')
    || 'Pollar payment failed'
  const blob = `${code} ${details} ${e instanceof Error ? e.message : typeof e === 'string' ? e : ''}`
  return { details, code, funds: FUNDS_RE.test(blob) }
}

export class PollarPayError extends Error {
  readonly code: string
  readonly funds: boolean
  readonly raw: unknown
  constructor(e: unknown) {
    const f = pollarErrorFields(e)
    super(f.details)
    this.name = 'PollarPayError'
    this.code = f.code
    this.funds = f.funds
    this.raw = e
  }
}

export function pollarPayError(e: unknown): PollarPayError {
  return e instanceof PollarPayError ? e : new PollarPayError(e)
}
