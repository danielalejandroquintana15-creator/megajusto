/** Espera a que `getBal()` alcance `min` lamports. No se cuelga: hay tope de tiempo. */
export async function waitForMinBalance(
  getBal: () => Promise<number>,
  min: number,
  opts: {
    intervalMs?: number
    timeoutMs?: number
    cancelled?: () => boolean
    onTick?: (balance: number) => void
  } = {},
): Promise<{ ok: boolean; balance: number }> {
  const intervalMs = opts.intervalMs ?? 2000
  const timeoutMs = opts.timeoutMs ?? 45_000
  const start = Date.now()
  let balance = 0
  for (;;) {
    if (opts.cancelled?.()) return { ok: false, balance }
    try { balance = await getBal() } catch { /* el RPC puede fallar un tick */ }
    opts.onTick?.(balance)
    if (balance >= min) return { ok: true, balance }
    if (Date.now() - start >= timeoutMs) return { ok: false, balance }
    await new Promise((r) => setTimeout(r, intervalMs))
    if (opts.cancelled?.()) return { ok: false, balance }
  }
}
