/** Chunk diferido: solo se descarga si VITE_POLLAR_PUBLISHABLE_KEY está definida. */
import { useEffect } from 'react'
import { PollarProvider, usePollar } from '@pollar/react'
import '@pollar/react/styles.css'
import { POLLAR_KEY, setPollar, getPollar } from '../lib/pollar'
import { pollarPayError } from '../lib/pollarError'

function chainsOf(cfg: unknown): string[] {
  if (!cfg || typeof cfg !== 'object') return []
  const o = cfg as Record<string, unknown>
  const app = (o.application && typeof o.application === 'object' ? o.application : o) as Record<string, unknown>
  const raw = app.chains ?? app.enabledChains ?? app.enabled_chains ?? o.chains ?? o.enabledChains
  if (Array.isArray(raw)) {
    return raw.map((c) => {
      if (typeof c === 'string') return c.toUpperCase()
      if (c && typeof c === 'object' && 'chain' in c) return String((c as { chain: string }).chain).toUpperCase()
      if (c && typeof c === 'object' && 'id' in c) return String((c as { id: string }).id).toUpperCase()
      return String(c).toUpperCase()
    }).filter(Boolean)
  }
  return []
}

function Sync() {
  const p = usePollar()
  const sol = p.wallets.find((w) => w.chain === 'SOLANA') ?? (p.wallet?.chain === 'SOLANA' ? p.wallet : null)
  useEffect(() => {
    setPollar({
      status: 'ready',
      authenticated: p.isAuthenticated,
      solAddress: sol?.address ?? null,
      login: () => { if (getPollar().error === 'pollar.origin' || getPollar().error === 'pollar.config') return; setPollar({ error: null }); p.login({ provider: 'google' }) },
      logout: () => p.logout(),
      pay: async (destination, lamports) => {
        // Solana amount is integer lamports (SDK: omit mint for native SOL).
        try {
          const r = await p.sendPayment({ chain: 'SOLANA', destination, amount: String(Math.round(lamports)) })
          if (r.status === 'success' || r.status === 'pending') return r.hash
          console.warn('[MegaJusto] Pollar payment failed', r)
          if (r.status === 'cosign_pending') throw pollarPayError({ details: 'Pollar payment needs approval', code: r.status })
          throw pollarPayError(r)
        } catch (e) {
          if ((e as { name?: string }).name === 'PollarPayError') throw e
          console.warn('[MegaJusto] Pollar payment failed', e)
          throw pollarPayError(e)
        }
      },
    })
  }, [p, sol?.address])

  useEffect(() => {
    let on = true
    p.getClient().getAppConfig().then(async (cfg) => {
      if (!on) return
      if (cfg) {
        const chains = chainsOf(cfg)
        setPollar({ error: null, chains })
        return
      }
      // El 403 ORIGIN_NOT_ALLOWED no trae Access-Control-Allow-Origin, así que el
      // navegador no deja leer el cuerpo. Lo comprobamos fuera del navegador: sin
      // el origen en Developers > Websites, esto es siempre un bloqueo de origen.
      setPollar({ error: 'pollar.origin' })
    })
    return () => { on = false }
  }, [p])

  useEffect(() => p.getClient().onAuthStateChange((a) => {
    if (a.step === 'error') {
      // No pisar el aviso de origen, que es más útil que "Failed to create session".
      if (getPollar().error === 'pollar.origin' || getPollar().error === 'pollar.config') return
      const originBlocked = /origin/i.test(a.message || '') || String(a.errorCode) === 'ORIGIN_NOT_ALLOWED'
      setPollar({ error: originBlocked ? 'pollar.origin' : (a.message || a.errorCode) })
    } else if (a.step === 'opening_oauth' || a.step === 'authenticated') {
      if (getPollar().error !== 'pollar.origin') setPollar({ error: null })
    }
  }), [p])
  return null
}

export default function PollarBridge() {
  useEffect(() => () => setPollar({ status: 'loading', chains: [], error: null }), [])
  return (
    <PollarProvider client={{ apiKey: POLLAR_KEY }}>
      <Sync />
    </PollarProvider>
  )
}
