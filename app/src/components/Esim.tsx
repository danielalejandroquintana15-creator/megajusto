import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useApp } from '../store'
import { Receipts } from './ui'
import { useI18n } from '../i18n'

export function Esim() {
  const { esim, dest, activateEsim, go } = useApp()
  const { t, place } = useI18n()
  const [os, setOs] = useState<'ios' | 'android'>('ios')
  if (!esim) return (
    <div className="card space-y-3 p-6 text-center">
      <p className="text-4xl">📭</p><h1 className="font-semibold">{t('esim.none')}</h1>
      <button className="btn-primary w-full" onClick={() => go('destinos')}>{t('esim.pick')}</button>
    </div>
  )
  const steps = os === 'ios'
    ? [t('esim.ios1'), t('esim.ios2'), t('esim.ios3')]
    : [t('esim.and1'), t('esim.and2'), t('esim.and3')]
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t('esim.title')}</h1>
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-600 to-violet-700 p-4 text-white">
          <div className="flex items-center justify-between"><p className="font-semibold">{dest.flag} {place(dest.name)}</p><span className="chip bg-white/20 text-white">{t(esim.activated ? 'esim.active' : 'esim.ready')}</span></div>
          <p className="mt-1 font-mono text-xs opacity-80">ICCID {esim.iccid}</p>
        </div>
        <div className="flex flex-col items-center gap-3 p-5">
          <div className="rounded-2xl border border-slate-100 p-3"><QRCodeSVG value={esim.lpa} size={170} title={t('esim.qrAlt')} /></div>
          <p className="break-all text-center font-mono text-[11px] text-slate-500">{esim.lpa}</p>
          <p className="chip bg-amber-100 text-amber-800">{t('esim.test')}</p>
        </div>
      </div>
      <div className="card p-4">
        <div className="mb-3 flex gap-2">
          {(['ios', 'android'] as const).map((o) => <button key={o} onClick={() => setOs(o)} className={`chip ${os === o ? 'bg-ink text-white' : 'bg-slate-100 text-slate-600'}`}>{o === 'ios' ? 'iPhone' : 'Android'}</button>)}
        </div>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-600">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      </div>
      <button className="btn-primary w-full py-4" onClick={() => (esim.activated ? go('viaje') : activateEsim())}>{t(esim.activated ? 'esim.go' : 'esim.activate')}</button>
      <div className="card p-4"><p className="mb-2 font-semibold">{t('esim.moves')}</p><Receipts limit={5} /></div>
    </div>
  )
}
