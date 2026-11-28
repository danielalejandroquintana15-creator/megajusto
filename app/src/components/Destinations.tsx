import { useMemo, useState } from 'react'
import { BLOCK_MB, usd, bob } from '../lib/config'
import { DESTINATIONS, blockPriceUsd } from '../lib/data'
import { useApp } from '../store'
import { Section } from './ui'
import { L } from '../i18n'

export function Destinations() {
  const { go, setDest } = useApp()
  const [q, setQ] = useState('')
  const [region, setRegion] = useState('')
  const regions = ['', ...Array.from(new Set(DESTINATIONS.map((d) => d.region)))]
  const list = useMemo(() => DESTINATIONS.filter((d) => (region === '' || d.region === region) && d.name.toLowerCase().includes(q.toLowerCase())), [q, region])
  return (
    <Section title={L("Destinos", "Destinations")} subtitle={L("Precios de prueba (mock) · pago por uso en bloques de 50 MB", "Test (mock) prices · pay per use in 50 MB blocks")}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("Buscar país o región", "Search country or region")} className="card w-full px-4 py-3 text-sm outline-none" />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {regions.map((r) => (
          <button key={r} onClick={() => setRegion(r)} className={`chip shrink-0 ${region === r ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>{r || L('Todos', 'All')}</button>
        ))}
      </div>
      <div className="space-y-2">
        {list.map((d) => (
          <button key={d.code} onClick={() => { setDest(d); go('plan') }} className="card flex w-full items-center gap-3 p-3 text-left hover:border-brand-500">
            <span className="text-3xl">{d.flag}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{d.name}</p>
              <p className="truncate text-xs text-slate-500">{d.network}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-brand-700">{usd(d.pricePerGB)}<span className="text-xs font-normal text-slate-400">/GB</span></p>
              <p className="text-[11px] text-slate-400">{BLOCK_MB} MB = {bob(blockPriceUsd(d, BLOCK_MB))}</p>
            </div>
          </button>
        ))}
      </div>
    </Section>
  )
}
