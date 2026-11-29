/** Tipo de error de cobro, independiente del idioma (códigos Anchor 6000+ y errores de saldo). */
export type ChargeErrorKind = 'cap' | 'daily' | 'funds'
export function programErrorKind(e: unknown): ChargeErrorKind | null {
  const k = (e as { kind?: ChargeErrorKind | null } | null)?.kind
  if (k) return k
  const s = String((e as { message?: string })?.message ?? e)
  if (s.includes('0x1771') || s === 'err.capTotal') return 'cap'
  if (s.includes('0x1772') || s === 'err.capDaily') return 'daily'
  if (s.includes('0x1773') || s === 'err.vaultFunds' || /insufficient (funds|lamports)/i.test(s) || /0x1\b/.test(s)) return 'funds'
  return null
}

/** Error con su tipo adjunto: quien lo recibe decide por `kind`, no por el texto. */
export const kindError = (message: string, kind: ChargeErrorKind | null) => Object.assign(new Error(message), { kind })
