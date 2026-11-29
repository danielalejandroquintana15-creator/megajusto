import { useState, useSyncExternalStore } from 'react'
import { getPollar, pollarEnabled, subscribePollar } from '../lib/pollar'
import { lamportsToSolString } from '../lib/solanaPay'
import { explorerAddr, explorerTx } from '../lib/config'
import { useI18n } from '../i18n'

/**
 * "Continuar con Google" (Pollar). Devuelve null si no hay VITE_POLLAR_PUBLISHABLE_KEY.
 * La wallet Pollar paga con sendPayment (SOL) a la wallet de viaje; el programa no se toca desde Pollar.
 */
export function PollarLogin({ payTo, lamports, onPaid }: { payTo: string; lamports: number; onPaid: () => void }) {
  const p = useSyncExternalStore(subscribePollar, getPollar, getPollar)
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string; sig?: string } | null>(null)
  if (!pollarEnabled) return null
  const origin = typeof location !== 'undefined' ? location.origin : ''
  const errText = p.error?.startsWith('pollar.') ? t(p.error, { origin }) : (p.error ? `${t('pollar.failed')} ${p.error}` : null)
  return (
    <div data-testid="pollar" data-status={p.status} data-error={p.error ?? ''} data-chains={p.chains.join(',')} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
      <p className="text-xs font-semibold text-slate-600">{t('pollar.or')}</p>
      {!p.authenticated ? (
        <button className="btn-ghost flex w-full items-center justify-center gap-2 py-2.5 text-sm" disabled={p.status !== 'ready'} onClick={() => p.login()}>
          <GoogleG /> {t(p.status === 'ready' ? 'pollar.google' : 'pollar.loading')}
        </button>
      ) : (
        <div className="space-y-2 text-xs">
          <p>{t('pollar.wallet')}: {p.solAddress
            ? <a href={explorerAddr(p.solAddress)} target="_blank" rel="noreferrer" className="font-mono text-sol underline">{p.solAddress.slice(0, 6)}…{p.solAddress.slice(-4)}</a>
            : <span className="text-slate-500">{t('pollar.creating')}</span>}</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-sol flex-1 px-3 py-2 text-xs" disabled={!p.solAddress || busy} onClick={async () => {
              setBusy(true); setMsg(null)
              try { const sig = await p.pay(payTo, lamports); setMsg({ ok: true, text: t('pollar.sent'), sig }); onPaid() }
              catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) }) }
              finally { setBusy(false) }
            }}>{t(busy ? 'pollar.paying' : 'pollar.pay', { sol: lamportsToSolString(lamports) })}</button>
            <button className="btn-ghost px-3 py-2 text-xs" onClick={() => p.logout()}>{t('pollar.logout')}</button>
          </div>
        </div>
      )}
      {(msg || errText) && <p role="status" className={`text-[11px] ${msg?.ok ? 'text-emerald-800' : 'text-rose-700'}`}>{msg?.text ?? errText}{msg?.sig && <> · <a className="underline" href={explorerTx(msg.sig)} target="_blank" rel="noreferrer">tx ↗</a></>}</p>}
      {!p.authenticated && p.error !== 'pollar.origin' && <p className="text-[11px] text-amber-800">{t('pollar.redirect', { origin })}</p>}
      <p className="text-[11px] text-slate-500">{t('pollar.note')}</p>
    </div>
  )
}

function GoogleG() {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>
  )
}
