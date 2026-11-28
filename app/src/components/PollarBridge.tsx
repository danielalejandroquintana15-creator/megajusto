/** Chunk diferido: solo se descarga si VITE_POLLAR_PUBLISHABLE_KEY está definida. */
import { useEffect } from 'react'
import { PollarProvider, usePollar } from '@pollar/react'
import '@pollar/react/styles.css'
import { POLLAR_KEY, setPollar } from '../lib/pollar'

function Sync() {
  const p = usePollar()
  const sol = p.wallets.find((w) => w.chain === 'SOLANA') ?? (p.wallet?.chain === 'SOLANA' ? p.wallet : null)
  useEffect(() => {
    setPollar({
      status: 'ready',
      authenticated: p.isAuthenticated,
      solAddress: sol?.address ?? null,
      login: () => { setPollar({ error: null }); p.login({ provider: 'google' }) },
      logout: () => p.logout(),
      pay: async (destination, lamports) => {
        const r = await p.sendPayment({ chain: 'SOLANA', destination, amount: String(Math.round(lamports)) })
        if (r.status === 'success' || r.status === 'pending') return r.hash
        throw new Error(r.status === 'error' ? (r.message ?? r.code ?? 'Pollar payment failed') : 'Pollar payment needs approval')
      },
    })
  }, [p, sol?.address])
  // Errores del login (llave inválida, origen no permitido en el dashboard, red): mostrarlos en la app
  useEffect(() => p.getClient().onAuthStateChange((a) => {
    if (a.step === 'error') setPollar({ error: a.message || a.errorCode })
    else if (a.step === 'opening_oauth' || a.step === 'authenticated') setPollar({ error: null })
  }), [p])
  return null
}

export default function PollarBridge() {
  useEffect(() => () => setPollar({ status: 'loading' }), [])
  return (
    <PollarProvider client={{ apiKey: POLLAR_KEY }}>
      <Sync />
    </PollarProvider>
  )
}
