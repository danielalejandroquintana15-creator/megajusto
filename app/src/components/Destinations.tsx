import { useMemo, useState } from 'react'
import { BLOCK_MB, usd, bob } from '../lib/config'
import { DESTINATIONS, blockPriceUsd } from '../lib/data'
import { useApp } from '../store'
import { useI18n } from '../i18n'
import { Section } from './ui'

const ALL = '__all__'

export function Destinations() {
  const { go, setDest } = useApp()
  const { t, place } = useI18n()
  const [q, setQ] = useState('')
  const [region, setRegion] = useState(ALL)
  const regions = [ALL, ...Array.from(new Set(DESTINATIONS.map((d) => d.region)))]
  const list = useMemo(() => {
    const ql = q.toLowerCase()
    return DESTINATIONS.filter((d) => (region === ALL || d.region === region) && (d.name.toLowerCase().includes(ql) || place(d.name).toLowerCase().includes(ql)))
  }, [q, region, place])
  return (
    <Section h1 title={t('dest.title')} subtitle={t('dest.subtitle')}>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('dest.search')} aria-label={t('dest.search')} className="card w-full px-4 py-3 text-sm outline-none" />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {regions.map((r) => (
          <button key={r} onClick={() => setRegion(r)} className={`chip shrink-0 ${region === r ? 'bg-brand-700 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}>{r === ALL ? t('dest.all') : place(r)}</button>
        ))}
      </div>
      {list.length === 0 && (
        <div className="card space-y-2 p-6 text-center text-sm text-slate-600">
          <p className="text-3xl" aria-hidden>🧭</p>
          <p>{t('dest.empty', { q })}</p>
          <button className="btn-ghost px-3 py-2 text-xs" onClick={() => { setQ(''); setRegion(ALL) }}>{t('dest.clear')}</button>
        </div>
      )}
      <div className="space-y-2">
        {list.map((d) => (
          <button key={d.code} onClick={() => { setDest(d); go('plan') }} className="card flex w-full items-center gap-3 p-3 text-left hover:border-brand-500">
            <span className="text-3xl">{d.flag}</span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{place(d.name)}</p>
              <p className="truncate text-xs text-slate-500">{place(d.network)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-brand-700">{usd(d.pricePerGB)}<span className="text-xs font-normal text-slate-500">/GB</span></p>
              <p className="text-[11px] text-slate-500">{BLOCK_MB} MB = {bob(blockPriceUsd(d, BLOCK_MB))}</p>
            </div>
          </button>
        ))}
      </div>
    </Section>
  )
}
