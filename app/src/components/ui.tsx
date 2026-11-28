import type { ReactNode } from 'react'
import { CLUSTER, explorerTx, lamportsToUsd, usd, bob } from '../lib/config'
import { isBase58Sig, type Receipt } from '../lib/backends'
import { useApp } from '../store'
import { L } from '../i18n'

export function Logo({ small = false }: { small?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className={small ? 'h-6 w-6' : 'h-8 w-8'} />
      <span className={`font-extrabold tracking-tight ${small ? 'text-lg' : 'text-xl'}`}>
        Mega<span className="text-brand-600">Justo</span>
      </span>
    </div>
  )
}

export function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      {children}
    </section>
  )
}

export function Progress({ value, max, color = 'bg-brand-500', label }: { value: number; max: number; color?: string; label?: ReactNode }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div>
      {label && <div className="mb-1 flex justify-between text-xs text-slate-500">{label}</div>}
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full transition-all duration-500 ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function Money({ lamports, className = '' }: { lamports: number; className?: string }) {
  const u = lamportsToUsd(lamports)
  return <span className={className}>{usd(u)} <span className="text-slate-400 font-normal">· {bob(u)}</span></span>
}

const icon: Record<Receipt['kind'], string> = { apertura: '🔐', deposito: '➕', cobro: '📶', tope: '🛡️', retiro: '↩️' }

export function Receipts({ limit }: { limit?: number }) {
  const { receipts } = useApp()
  const list = limit ? receipts.slice(0, limit) : receipts
  if (!list.length) return <p className="text-sm text-slate-400">{L("Aún no hay movimientos.", "No activity yet.")}</p>
  return (
    <ul className="divide-y divide-slate-100">
      {list.map((r) => (
        <li key={r.id} className="flex items-start gap-3 py-2.5">
          <span className="mt-0.5 text-lg">{icon[r.kind]}</span>
          <div className="min-w-0 flex-1">
            <div className="flex justify-between gap-2">
              <p className="truncate text-sm font-medium">{r.label}</p>
              {r.lamports > 0 && (
                <p className={`shrink-0 text-sm font-semibold ${r.kind === 'cobro' ? 'text-slate-800' : 'text-brand-700'}`}>
                  {r.kind === 'cobro' ? '−' : '+'}{r.feeRefund ? `${(r.lamports / 1e9).toFixed(4)} SOL` : usd(lamportsToUsd(r.lamports))}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{new Date(r.time).toLocaleTimeString(L('es-BO', 'en-US'))}</span>
              <span>·</span>
              {r.simulated || !isBase58Sig(r.sig) ? (
                <span className="chip bg-amber-50 px-2 py-0 text-amber-700">{L("simulado", "simulated")}</span>
              ) : (
                <a className="font-mono text-sol underline" href={explorerTx(r.sig!)} target="_blank" rel="noreferrer">
                  {r.sig!.slice(0, 6)}…{r.sig!.slice(-4)} ↗ {CLUSTER}
                </a>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function ModeBadge() {
  const { backend, programDeployed } = useApp()
  const k = backend?.kind
  const txt = k === 'program' ? L('Programa Anchor on-chain', 'On-chain Anchor program') : k === 'escrow' ? L('Escrow + transferencias reales', 'Escrow + real transfers') : k === 'local' ? L('Simulación local', 'Local simulation') : programDeployed ? L('Programa listo', 'Program ready') : programDeployed === false ? L('Programa no desplegado', 'Program not deployed') : '…'
  const col = k === 'local' ? 'bg-amber-100 text-amber-800' : k ? 'bg-violet-100 text-violet-800' : programDeployed ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
  return <span className={`chip ${col}`}>{txt}</span>
}
