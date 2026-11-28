import { fmtMB, lamportsToUsd, usd, bob } from '../lib/config'
import { useApp } from '../store'
import { Receipts } from './ui'

export function Return() {
  const { receipts, usedMB, dest, resetTrip } = useApp()
  const paid = lamportsToUsd(receipts.filter((r) => r.kind === 'cobro').reduce((s, r) => s + r.lamports, 0))
  const refunded = lamportsToUsd(receipts.filter((r) => r.kind === 'retiro' && !r.feeRefund).reduce((s, r) => s + r.lamports, 0))
  const gb = usedMB / 1024
  const packs = Math.max(1, Math.ceil(gb / dest.fixedPack.gb))
  const fixed = packs * dest.fixedPack.usd
  const roaming = usedMB * dest.roamingPerMB
  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-emerald-600 to-violet-700 p-6 text-center text-white">
        <p className="text-4xl">🛬</p>
        <h2 className="mt-2 text-2xl font-extrabold">¡Bienvenido de vuelta!</h2>
        <p className="text-sm opacity-90">Te devolvimos</p>
        <p className="text-4xl font-extrabold">{usd(refunded)}</p>
        <p className="text-sm opacity-80">{bob(refunded)} · saldo que no usaste</p>
      </div>
      <div className="card space-y-2 p-4 text-sm">
        <p className="font-semibold">Resumen del viaje a {dest.flag} {dest.name}</p>
        <Line k="Datos usados" v={fmtMB(usedMB)} />
        <Line k="Pagaste con MegaJusto" v={usd(paid)} strong />
        <Line k={`Con paquete fijo ${dest.fixedPack.gb} GB`} v={usd(fixed)} />
        <Line k="Con roaming (referencial)" v={usd(roaming)} />
        <p className="rounded-xl bg-emerald-50 p-3 text-center font-semibold text-emerald-800">Ahorraste {usd(Math.max(0, fixed - paid))} frente al paquete fijo</p>
      </div>
      <div className="card p-4"><p className="mb-2 font-semibold">Todos tus recibos</p><Receipts /></div>
      <button className="btn-primary w-full" onClick={resetTrip}>Planear otro viaje</button>
    </div>
  )
}
const Line = ({ k, v, strong }: { k: string; v: string; strong?: boolean }) => (
  <div className="flex justify-between border-b border-slate-100 py-1.5 last:border-0"><span className="text-slate-500">{k}</span><span className={strong ? 'font-bold text-brand-700' : 'font-medium'}>{v}</span></div>
)
