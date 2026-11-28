import { useState } from 'react'
import { BLOCK_MB, usd, bob } from '../lib/config'
import { blockPriceUsd } from '../lib/data'
import { useApp } from '../store'
import { useI18n } from '../i18n'

export function Plan() {
  const { dest: d, go } = useApp()
  const { t, place } = useI18n()
  const [gb, setGb] = useState(4)
  const payg = gb * d.pricePerGB
  const packs = Math.max(1, Math.ceil(gb / d.fixedPack.gb))
  const fixed = packs * d.fixedPack.usd
  const roaming = gb * 1024 * d.roamingPerMB
  const lost = packs * d.fixedPack.gb - gb
  return (
    <div className="space-y-4">
      <button onClick={() => go('destinos')} className="text-sm text-slate-500">{t('plan.back')}</button>
      <div className="card p-5">
        <div className="flex items-center gap-3">
          <span className="text-5xl">{d.flag}</span>
          <div><h1 className="text-2xl font-bold">{place(d.name)}</h1><p className="text-sm text-slate-500">{place(d.network)}</p></div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-brand-50 p-3"><p className="text-xs text-slate-600">{t('plan.perGB')}</p><p className="text-lg font-bold text-brand-700">{usd(d.pricePerGB)}</p><p className="text-xs text-slate-600">{bob(d.pricePerGB)}</p></div>
          <div className="rounded-xl bg-violet-50 p-3"><p className="text-xs text-slate-600">{t('plan.block', { mb: BLOCK_MB })}</p><p className="text-lg font-bold text-violet-700">{usd(blockPriceUsd(d, BLOCK_MB))}</p><p className="text-xs text-slate-600">{bob(blockPriceUsd(d, BLOCK_MB))}</p></div>
        </div>
      </div>

      <div className="card space-y-3 p-5">
        <p className="font-semibold">{t('plan.howMuch')}</p>
        <input type="range" aria-label={t('plan.howMuch')} aria-valuetext={`${gb} GB`} min={0.5} max={15} step={0.5} value={gb} onChange={(e) => setGb(Number(e.target.value))} className="w-full accent-emerald-600" />
        <p className="text-center text-3xl font-extrabold">{gb} GB</p>
        <div className="space-y-2 text-sm">
          <Row label={t('plan.payg')} value={payg} highlight />
          <Row label={t('plan.fixed', { gb: d.fixedPack.gb, n: packs })} value={fixed} note={lost > 0 ? t('plan.lose', { gb: lost.toFixed(1) }) : undefined} />
          <Row label={t('plan.roaming')} value={roaming} note={t(d.roamingSource === 'entel' ? 'plan.reference' : 'plan.estimate', { rate: `US$ ${d.roamingPerMB}` })} />
        </div>
        <p className="rounded-xl bg-emerald-50 p-3 text-center text-sm font-semibold text-emerald-800">{t('plan.save', { amount: usd(Math.max(0, fixed - payg)) })}</p>
      </div>
      <button className="btn-primary w-full" onClick={() => go('boveda')}>{t('plan.cta')}</button>
      <p className="text-center text-xs text-slate-600">{t('plan.mock')}</p>
    </div>
  )
}

function Row({ label, value, note, highlight }: { label: string; value: number; note?: string; highlight?: boolean }) {
  return (
    <div className={`flex items-center justify-between rounded-xl p-3 ${highlight ? 'bg-brand-700 text-white' : 'bg-slate-50'}`}>
      <div><p className="font-medium">{label}</p>{note && <p className={`text-xs ${highlight ? 'text-emerald-100' : 'text-rose-700'}`}>{note}</p>}</div>
      <p className="font-bold">{usd(value)}</p>
    </div>
  )
}
