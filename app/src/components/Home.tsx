import { useState } from 'react'
import { DESTINATIONS } from '../lib/data'
import { useApp } from '../store'
import { useI18n, type Key } from '../i18n'
import { DevnetProof, Section } from './ui'

const rows: string[][] = [
  ['home.row.payuse', 'home.v.blocks', '✗', '✗', '✗'],
  ['home.row.lose', 'home.v.never', 'n/a', 'home.v.lost', 'home.v.lost'],
  ['home.row.cap', 'home.v.onchain', '✗', '✗', '✗'],
  ['home.row.refund', 'home.v.instant', '✗', '✗', '✗'],
  ['home.row.price', 'home.v.low', 'home.v.veryhigh', 'home.v.mid', 'home.v.low'],
  ['home.row.receipt', 'home.v.solana', '✗', '✗', '✗'],
  ['home.row.nochip', 'home.v.esim', '✓', '✓', '✗'],
]

const COLS = ['home.col.mj', 'home.col.roaming', 'home.col.fixed', 'home.col.chip'] as const

const STEPS: [Key, Key][] = [
  ['home.step1.t', 'home.step1.d'], ['home.step2.t', 'home.step2.d'], ['home.step3.t', 'home.step3.d'],
  ['home.step4.t', 'home.step4.d'], ['home.step5.t', 'home.step5.d'],
]
const FAQ: [Key, Key][] = [['home.faq1.q', 'home.faq1.a'], ['home.faq2.q', 'home.faq2.a'], ['home.faq3.q', 'home.faq3.a'], ['home.faq4.q', 'home.faq4.a']]

export function Home() {
  const { go, setDest, startSampleTrip, busy } = useApp()
  const { t, place } = useI18n()
  const [q, setQ] = useState('')
  const ql = q.toLowerCase()
  const matches = q ? DESTINATIONS.filter((d) => d.name.toLowerCase().includes(ql) || place(d.name).toLowerCase().includes(ql)).slice(0, 4) : []
  return (
    <div className="space-y-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8 lg:space-y-0">
      <div className="relative overflow-hidden rounded-3xl lg:row-span-2 lg:p-10 bg-gradient-to-br from-emerald-600 via-emerald-700 to-violet-800 p-6 text-white shadow-lg">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 -left-8 h-44 w-44 rounded-full bg-fuchsia-400/20" />
        <span className="chip relative bg-white/15 text-white">{t('home.badge')}</span>
        <h1 className="relative mt-3 text-3xl font-extrabold leading-tight">{t('home.title1')}<br />{t('home.title2a')}<span className="text-emerald-200">{t('home.title2b')}</span>{t('home.title2c')}</h1>
        <p className="relative mt-2 text-sm text-emerald-50/90">{t('home.lead')}</p>
        <button onClick={startSampleTrip} disabled={!!busy} className="relative mt-5 flex w-full flex-col items-center rounded-2xl bg-white px-4 py-3 text-ink shadow-md transition hover:bg-emerald-50 active:scale-[.99] disabled:opacity-60">
          <span className="text-base font-extrabold text-brand-700">▶ {t('home.sample')}</span>
          <span className="text-[11px] text-slate-500">{t('home.sample.s')}</span>
        </button>
        <a href="#devnet-proof" onClick={(e) => { e.preventDefault(); document.getElementById('devnet-proof')?.scrollIntoView({ behavior: 'smooth' }) }} className="relative mt-2 block text-center text-xs font-medium text-white underline">{t('home.proof')} ↓</a>
        <div className="relative mt-4 rounded-2xl bg-white p-2 text-ink">
          <div className="flex items-center gap-2 px-2">
            <span aria-hidden>🔎</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('home.search')} aria-label={t('home.search')} className="w-full py-2 text-sm outline-none" />
          </div>
          {matches.map((d) => (
            <button key={d.code} onClick={() => { setDest(d); go('plan') }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-50">
              <span className="text-xl">{d.flag}</span><span className="flex-1">{place(d.name)}</span><span className="text-slate-500">US$ {d.pricePerGB.toFixed(2)}/GB</span>
            </button>
          ))}
        </div>
        <div className="relative mt-3 flex flex-wrap gap-2">
          {DESTINATIONS.slice(0, 5).map((d) => (
            <button key={d.code} onClick={() => { setDest(d); go('plan') }} className="chip bg-white/15 text-white hover:bg-white/25">{d.flag} {place(d.name)}</button>
          ))}
        </div>
      </div>

      <div className="space-y-8">
      <div className="grid grid-cols-3 gap-2 text-center">
        {([['📶', 'home.feat.blocks'], ['🛡️', 'home.feat.cap'], ['↩️', 'home.feat.refund']] as [string, Key][]).map(([i, k]) => (
          <div key={k} className="card p-3"><div className="text-2xl">{i}</div><p className="mt-1 text-xs font-semibold text-slate-600">{t(k)}</p></div>
        ))}
      </div>

      <Section title={t('home.how')}>
        <ol className="space-y-2">
          {STEPS.map(([tk, dk], i) => (
            <li key={tk} className="card flex gap-3 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{i + 1}</span>
              <div><p className="text-sm font-semibold">{t(tk)}</p><p className="text-xs text-slate-500">{t(dk)}</p></div>
            </li>
          ))}
        </ol>
        <button className="btn-primary w-full" onClick={() => go('destinos')}>{t('home.cta.destinations')}</button>
      </Section>
      </div>

      <div className="lg:col-span-2"><Section title={t('home.compare.t')} subtitle={t('home.compare.s')}>
        {/* Móvil: tarjetas apiladas (sin scroll lateral). Escritorio: tabla completa. */}
        <div className="space-y-2 lg:hidden">
          {rows.map((r) => (
            <div key={r[0]} className="card p-3">
              <p className="text-sm font-semibold">{t(r[0])}</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                {COLS.map((c, i) => (
                  <div key={c} className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 ${i === 0 ? 'col-span-2 bg-brand-50 font-semibold text-brand-800' : 'bg-slate-50 text-slate-600'}`}>
                    <span>{t(c)}</span><span className="text-right">{t(r[i + 1])}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="card hidden lg:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr><th className="p-3 font-semibold"><span className="sr-only">{t('home.row.feature')}</span></th>{COLS.map((h) => <th key={h} scope="col" className={`p-3 font-semibold ${h === 'home.col.mj' ? 'text-brand-700' : ''}`}>{t(h)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[0]} className="border-t border-slate-100">
                  {r.map((c, i) => i === 0
                    ? <th key={i} scope="row" className="p-3 font-medium">{t(c)}</th>
                    : <td key={i} className={`p-3 ${i === 1 ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600'}`}>{t(c)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section></div>

      <div className="card space-y-2 border-violet-100 bg-violet-50/60 p-4">
        <p className="chip bg-violet-100 text-violet-800">{t('home.resellers.chip')}</p>
        <p className="text-sm font-semibold">{t('home.resellers.t')}</p>
        <p className="text-xs text-slate-600">{t('home.resellers.d')}</p>
      </div>

      <DevnetProof />

      <div className="lg:col-span-2"><Section title={t('home.faq')}>
        {FAQ.map(([qk, ak]) => (
          <details key={qk} className="card p-3 text-sm"><summary className="cursor-pointer font-semibold">{t(qk)}</summary><p className="mt-2 text-slate-600">{t(ak)}</p></details>
        ))}
      </Section></div>
    </div>
  )
}
