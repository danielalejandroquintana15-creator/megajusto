import { useState } from 'react'
import { BLOCK_MB, usd, bob } from '../lib/config'
import { blockPriceUsd } from '../lib/data'
import { useApp } from '../store'
import { L } from '../i18n'

export function Plan() {
  const { dest: d, go } = useApp()
  const [gb, setGb] = useState(4)
  const payg = gb * d.pricePerGB
  const packs = Math.max(1, Math.ceil(gb / d.fixedPack.gb))
  const fixed = packs * d.fixedPack.usd
  const roaming = gb * 1024 * d.roamingPerMB
  const lost = packs * d.fixedPack.gb - gb
  return (
    <div className="space-y-4">
      <button onClick={() => go('destinos')} className="text-sm text-slate-500">{L("← Destinos", "← Destinations")}</button>
      <div className="card p-5">
        <div className="flex items-center gap-3">
          <span className="text-5xl">{d.flag}</span>
          <div><h2 className="text-2xl font-bold">{d.name}</h2><p className="text-sm text-slate-500">{d.network}</p></div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-brand-50 p-3"><p className="text-xs text-slate-500">{L("Precio por GB", "Price per GB")}</p><p className="text-lg font-bold text-brand-700">{usd(d.pricePerGB)}</p><p className="text-xs text-slate-400">{bob(d.pricePerGB)}</p></div>
          <div className="rounded-xl bg-violet-50 p-3"><p className="text-xs text-slate-500">{L(`Bloque de ${BLOCK_MB} MB`, `${BLOCK_MB} MB block`)}</p><p className="text-lg font-bold text-violet-700">{usd(blockPriceUsd(d, BLOCK_MB))}</p><p className="text-xs text-slate-400">{bob(blockPriceUsd(d, BLOCK_MB))}</p></div>
        </div>
      </div>

      <div className="card space-y-3 p-5">
        <p className="font-semibold">{L("¿Cuánto crees que vas a usar?", "How much do you think you will use?")}</p>
        <input type="range" min={0.5} max={15} step={0.5} value={gb} onChange={(e) => setGb(Number(e.target.value))} className="w-full accent-emerald-600" />
        <p className="text-center text-3xl font-extrabold">{gb} GB</p>
        <div className="space-y-2 text-sm">
          <Row label={L("MegaJusto (pago por uso)", "MegaJusto (pay per use)")} value={payg} highlight />
          <Row label={L(`Paquete fijo ${d.fixedPack.gb} GB × ${packs}`, `Fixed plan ${d.fixedPack.gb} GB × ${packs}`)} value={fixed} note={lost > 0 ? L(`pierdes ${lost.toFixed(1)} GB`, `you lose ${lost.toFixed(1)} GB`) : undefined} />
          <Row label={L("Roaming de tu operadora", "Your carrier roaming")} value={roaming} note={L("referencial", "reference")} />
        </div>
        <p className="rounded-xl bg-emerald-50 p-3 text-center text-sm font-semibold text-emerald-800">{L("Ahorras", "You save")} {usd(Math.max(0, fixed - payg))} {L("frente al paquete fijo", "versus the fixed plan")}</p>
      </div>
      <button className="btn-primary w-full" onClick={() => go('boveda')}>{L("Cargar saldo y poner mi tope →", "Load balance and set my cap →")}</button>
      <p className="text-center text-xs text-slate-400">{L("Precios mock para demostración. No son tarifas reales.", "Mock prices for demonstration. These are not real rates.")}</p>
    </div>
  )
}

function Row({ label, value, note, highlight }: { label: string; value: number; note?: string; highlight?: boolean }) {
  return (
    <div className={`flex items-center justify-between rounded-xl p-3 ${highlight ? 'bg-brand-600 text-white' : 'bg-slate-50'}`}>
      <div><p className="font-medium">{label}</p>{note && <p className={`text-xs ${highlight ? 'text-emerald-100' : 'text-rose-500'}`}>{note}</p>}</div>
      <p className="font-bold">{usd(value)}</p>
    </div>
  )
}
