import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { PublicKey } from '@solana/web3.js'
import { getPollar, pollarEnabled, subscribePollar } from '../lib/pollar'
import { pollarErrorFields } from '../lib/pollarError'
import { waitForMinBalance } from '../lib/waitBalance'
import { solBalance } from '../lib/backends'
import { lamportsToSolString } from '../lib/solanaPay'
import { CLUSTER, explorerAddr, explorerTx } from '../lib/config'
import { useI18n } from '../i18n'

/**
 * "Continuar con Google" (Pollar). Devuelve null si no hay VITE_POLLAR_PUBLISHABLE_KEY.
 * La wallet Pollar paga con sendPayment (SOL, monto en lamports) a la wallet de viaje; el programa no se toca desde Pollar.
 */
export function PollarLogin({ payTo, lamports, onPaid }: { payTo: string; lamports: number; onPaid: () => void }) {
  const p = useSyncExternalStore(subscribePollar, getPollar, getPollar)
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [bal, setBal] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string; hint?: string; sig?: string } | null>(null)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  const refreshBal = async (addr: string) => {
    try { const n = await solBalance(new PublicKey(addr)); setBal(n); return n }
    catch { setBal(0); return 0 }
  }
  useEffect(() => {
    if (!p.solAddress) return
    let on = true
    solBalance(new PublicKey(p.solAddress)).then((n) => { if (on) setBal(n) }).catch(() => { if (on) setBal(0) })
    return () => { on = false }
  }, [p.solAddress])

  if (!pollarEnabled) return null
  const origin = typeof location !== 'undefined' ? location.origin : ''
  const errText = p.error?.startsWith('pollar.') ? t(p.error, { origin }) : (p.error ? `${t('pollar.failed')} ${p.error}` : null)
  const need = lamportsToSolString(lamports)
  const fundsText = (haveLamports: number) => ({
    ok: false as const,
    text: t('pollar.funds', { have: lamportsToSolString(haveLamports), need }),
    hint: t('pollar.fundsHint'),
  })

  return (
    <div data-testid="pollar" data-status={p.status} data-error={p.error ?? ''} data-chains={p.chains.join(',')} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-xs font-semibold text-slate-600">{t('pollar.or')}</p>
      {!p.authenticated ? (
        <button className="btn-ghost flex w-full items-center justify-center gap-2 py-2.5 text-sm" disabled={p.status !== 'ready'} onClick={() => p.login()}>
          <GoogleG /> {t(p.status === 'ready' ? 'pollar.google' : 'pollar.loading')}
        </button>
      ) : (
        <div className="space-y-2 text-xs">
          <p>
            {t('pollar.wallet')}:{' '}
            {p.solAddress ? (
              <>
                <a href={explorerAddr(p.solAddress)} target="_blank" rel="noreferrer" className="break-all font-mono text-sol underline">{p.solAddress}</a>
                {' · '}
                <button className="underline" onClick={() => { navigator.clipboard?.writeText(p.solAddress!); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{t(copied ? 'sp.copied' : 'vault.copy')}</button>
              </>
            ) : <span className="text-slate-500">{t('pollar.creating')}</span>}
          </p>
          {p.solAddress && (
            <p>{t('pollar.balance', { sol: bal === null ? '…' : lamportsToSolString(bal) })}
              {CLUSTER === 'devnet' && bal !== null && bal < lamports && <> · <a className="underline" href="https://faucet.solana.com" target="_blank" rel="noreferrer">faucet.solana.com ↗</a></>}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <button className="btn-sol flex-1 px-3 py-2 text-xs" disabled={!p.solAddress || busy} onClick={async () => {
              if (!p.solAddress) return
              setBusy(true); setMsg(null)
              try {
                const have = await refreshBal(p.solAddress)
                if (have < lamports) { setMsg(fundsText(have)); return }
                const trip = new PublicKey(payTo)
                const before = await solBalance(trip).catch(() => 0)
                const sig = await p.pay(payTo, lamports)
                if (!alive.current) return
                setMsg({ ok: true, text: t('pollar.sent'), sig })
                const arrived = await waitForMinBalance(
                  () => solBalance(trip),
                  before + lamports,
                  { intervalMs: 2000, timeoutMs: 45_000, cancelled: () => !alive.current },
                )
                if (!alive.current) return
                if (arrived.ok) {
                  setMsg({ ok: true, text: t('pollar.confirmed', { sol: lamportsToSolString(arrived.balance - before) }), sig })
                  onPaid()
                } else {
                  setMsg({ ok: true, text: t('pollar.pending'), sig })
                  // Sigue en segundo plano para no dejar el aviso colgado ni el botón bloqueado.
                  void waitForMinBalance(
                    () => solBalance(trip),
                    before + lamports,
                    { intervalMs: 3000, timeoutMs: 120_000, cancelled: () => !alive.current },
                  ).then((late) => {
                    if (late.ok && alive.current) {
                      setMsg({ ok: true, text: t('pollar.confirmed', { sol: lamportsToSolString(late.balance - before) }), sig })
                      onPaid()
                    }
                  })
                }
                await refreshBal(p.solAddress)
              } catch (e) {
                console.warn('[MegaJusto] Pollar payment failed', e)
                const info = pollarErrorFields(e)
                if (info.funds) {
                  const haveNow = p.solAddress ? await refreshBal(p.solAddress) : (bal ?? 0)
                  setMsg(fundsText(haveNow))
                } else {
                  setMsg({ ok: false, text: t('pollar.payFailed', { detail: info.details }) })
                }
              } finally { if (alive.current) setBusy(false) }
            }}>{t(busy ? 'pollar.paying' : 'pollar.pay', { sol: need })}</button>
            <button className="btn-ghost px-3 py-2 text-xs" onClick={() => p.logout()}>{t('pollar.logout')}</button>
          </div>
        </div>
      )}
      {(msg || errText) && (
        <p role="status" aria-live="polite" className={`text-[11px] ${msg?.ok ? 'text-emerald-800' : 'text-rose-700'}`}>
          {msg?.text ?? errText}
          {msg?.sig && <> · <a className="underline" href={explorerTx(msg.sig)} target="_blank" rel="noreferrer">tx ↗</a></>}
          {msg?.hint && <span className="mt-1 block text-slate-600">{msg.hint}</span>}
        </p>
      )}
      <p className="text-[11px] text-slate-500">{t('pollar.note')}</p>
    </div>
  )
}

function GoogleG() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>
  )
}
