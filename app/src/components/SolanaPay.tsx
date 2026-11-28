import { useEffect, useMemo, useRef, useState } from 'react'
import type { PublicKey } from '@solana/web3.js'
import { QRCodeSVG } from 'qrcode.react'
import { CLUSTER, explorerTx } from '../lib/config'
import { connection } from '../lib/backends'
import { encodeTransferURL, findReferences, lamportsToSolString, newReference, validateTransfer } from '../lib/solanaPay'
import { useI18n } from '../i18n'

type Status = 'waiting' | 'checking' | 'paid' | 'error'

/**
 * Pedido de pago Solana Pay (transfer request) con QR + enlace profundo `solana:`.
 * Consulta la red cada 2,5 s buscando la referencia y valida monto/destinatario antes de avisar.
 */
export function SolanaPayBox({ recipient, lamports, messageKey, onPaid, compact }: { recipient: PublicKey; lamports: number; messageKey: string; onPaid: (sig: string) => void; compact?: boolean }) {
  const { t } = useI18n()
  // Referencia única por pedido: el padre usa key={lamports} para generar una nueva si cambia el monto.
  const [reference] = useState(newReference)
  const url = useMemo(() => encodeTransferURL({ recipient, lamports, reference, label: 'MegaJusto', message: t(messageKey) }), [recipient, lamports, reference, messageKey, t])
  const [status, setStatus] = useState<{ s: Status; sig?: string; err?: string }>({ s: 'waiting' })
  const [copied, setCopied] = useState(false)
  const paidRef = useRef(onPaid); useEffect(() => { paidRef.current = onPaid })

  useEffect(() => {
    let on = true, done = false
    const tick = async () => {
      if (done) return
      try {
        const sigs = await findReferences(connection, reference)
        if (!on) return
        if (!sigs.length) { setStatus((p) => (p.s === 'error' ? { s: 'waiting' } : p)); return }
        setStatus((p) => (p.s === 'waiting' ? { s: 'checking' } : p))
        let lastErr: unknown = null
        for (const sig of sigs) {
          try {
            await validateTransfer(connection, sig, { recipient, lamports, reference })
            if (!on) return
            done = true
            setStatus({ s: 'paid', sig }); paidRef.current(sig); return
          } catch (e) { lastErr = e }
        }
        throw lastErr
      } catch (e) {
        if (on) setStatus({ s: 'error', err: e instanceof Error ? e.message : String(e) })
      }
    }
    const id = setInterval(tick, 2500); tick()
    return () => { on = false; clearInterval(id) }
  }, [reference, recipient, lamports])

  const sol = lamportsToSolString(lamports)
  return (
    <div data-testid="solana-pay" data-url={url} className={`flex flex-col items-center gap-2 rounded-xl border border-violet-200 bg-violet-50/50 text-center ${compact ? 'p-3' : 'p-4'}`}>
      <p className="text-sm font-semibold">
        <span aria-hidden>◎ </span>{t('sp.title', { sol })}
      </p>
      {status.s === 'paid' ? (
        <div className="space-y-1 py-2">
          <p className="text-3xl" aria-hidden>✅</p>
          <p className="font-semibold text-emerald-800">{t('sp.paid')}</p>
          {status.sig && <a className="font-mono text-[11px] text-sol underline" href={explorerTx(status.sig)} target="_blank" rel="noreferrer">{status.sig.slice(0, 10)}… ↗</a>}
        </div>
      ) : (
        <>
          <div className="rounded-xl bg-white p-2 shadow-sm"><QRCodeSVG value={url} size={compact ? 148 : 176} level="M" marginSize={1} title={t('sp.qrAlt')} /></div>
          <div className="flex w-full flex-wrap justify-center gap-2">
            <a href={url} className="btn-sol px-4 py-2 text-sm">{t('sp.open')}</a>
            <button className="btn-ghost px-3 py-2 text-xs" onClick={() => { navigator.clipboard?.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500) }}>{t(copied ? 'sp.copied' : 'sp.copy')}</button>
          </div>
          <p role="status" aria-live="polite" className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className={`h-2 w-2 rounded-full ${status.s === 'error' ? 'bg-rose-500' : 'animate-pulse bg-amber-400'}`} />
            {t(status.s === 'checking' ? 'sp.checking' : status.s === 'error' ? 'sp.error' : 'sp.waiting')}
          </p>
          {status.s === 'error' && <p className="text-[11px] text-rose-700">{status.err}</p>}
          <p className="text-[11px] text-slate-500">{t('sp.help', { cluster: CLUSTER === 'devnet' ? 'Devnet' : 'Localnet' })}</p>
        </>
      )}
    </div>
  )
}
