import { BLOCK_MB, LAMPORTS_PER_USD, explorerAddr, fmtMB, lamportsToUsd, usd } from '../lib/config'
import { USAGE_PROFILES } from '../lib/data'
import { useApp } from '../store'
import { BlockGrid, DevnetProof, ModeBadge, Money, Progress, Receipts } from './ui'
import { useI18n } from '../i18n'
import { VoiceCard } from './Voice'
import { SolanaPayBox } from './SolanaPay'
import { useState } from 'react'

export function Trip() {
  const a = useApp()
  const { t, place } = useI18n()
  const { vault, dest, usedMB, prepaidMB, paused, charging, busy, error } = a
  const [spOpen, setSpOpen] = useState(false)
  const [spNote, setSpNote] = useState(false)
  const canSolPay = a.backend && a.backend.kind !== 'local' && a.signerMode === 'demo' && a.signer
  if (!vault || !a.esim) return (
    <div className="card space-y-3 p-6 text-center">
      <p className="text-4xl">📶</p><h1 className="font-semibold">{t('trip.noVault')}</h1>
      <button className="btn-primary w-full" onClick={() => a.startSampleTrip()}>▶ {t('home.sample')}</button>
      <button className="btn-ghost w-full" onClick={() => a.go('destinos')}>{t('trip.createVault')}</button>
    </div>
  )
  const left = Math.max(0, prepaidMB - usedMB)
  const prof = USAGE_PROFILES.find((p) => p.id === a.profileId)!
  const stalled = left <= 0.01 && (paused || charging)
  const status = t(paused && left <= 0.01 ? 'trip.paused' : stalled ? 'trip.buying' : prof.mbPerMin === 0 ? 'trip.idle' : 'trip.browsing')
  const dot = paused && left <= 0.01 ? 'bg-rose-500' : charging ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500 animate-pulse'
  const spentUsd = lamportsToUsd(vault.spentTotal)
  const remainingCap = Math.max(0, vault.capTotal - vault.spentTotal)
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-xl font-bold">{dest.flag} {t('trip.title')}</h1><p className="text-xs text-slate-500">{place(dest.network)}</p></div>
        <ModeBadge />
      </div>

      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
      <div className="space-y-4">
      <div className="card p-5">
        <div className="flex items-center gap-2 text-sm font-medium"><span className={`h-2.5 w-2.5 rounded-full ${dot}`} />{status}</div>
        <p className="mt-3 text-center text-5xl font-extrabold tabular-nums">{fmtMB(usedMB)}</p>
        <p className="text-center text-xs text-slate-500">{t('trip.used', { amount: usd(spentUsd), blocks: t(vault.blocksCharged === 1 ? 'trip.blocks.one' : 'trip.blocks.other', { n: vault.blocksCharged, mb: BLOCK_MB }) })}</p>
        <div className="mt-4 space-y-3">
          <Progress value={left} max={Math.max(BLOCK_MB, left)} color="bg-violet-500" label={<><span>{t('trip.prepaidLeft')}</span><span>{fmtMB(left)}</span></>} />
          <Progress value={vault.spentTotal} max={vault.capTotal} color={remainingCap < a.blockLamports ? 'bg-rose-500' : 'bg-brand-500'} label={<><span>{t('trip.cap')}</span><span>{usd(spentUsd)} / {usd(lamportsToUsd(vault.capTotal))}</span></>} />
          {vault.dailyCap > 0 && <Progress value={vault.spentToday} max={vault.dailyCap} color="bg-sky-500" label={<><span>{t('trip.today')}</span><span>{usd(lamportsToUsd(vault.spentToday))} / {usd(lamportsToUsd(vault.dailyCap))}</span></>} />}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
          <span className="text-slate-500">{t('trip.vaultBalance')}</span>
          <Money lamports={vault.availableLamports} className="font-bold" />
        </div>
        {vault.vaultAddress && <a href={explorerAddr(vault.vaultAddress)} target="_blank" rel="noreferrer" className="mt-2 block text-center font-mono text-[11px] text-sol underline">{t('trip.viewVault')}</a>}
      </div>

      {paused && (
        <div className="card space-y-2 border-rose-200 bg-rose-50 p-4">
          <p className="font-semibold text-rose-800">{t(paused === 'cap' ? 'trip.hitCap' : paused === 'daily' ? 'trip.hitDaily' : paused === 'funds' ? 'trip.noFunds' : 'trip.chargeFailed')}</p>
          <p className="text-xs text-rose-700">{left > 0.01 ? t('trip.leftPaid', { mb: fmtMB(left) }) : t('trip.pausedNote')}{t('trip.nobody')}</p>
          <div className="flex gap-2">
            {(paused === 'cap' || paused === 'daily') && <button className="btn-primary flex-1 py-2 text-sm" disabled={!!busy} onClick={() => a.raiseCap(2)}>{t('trip.allow', { amount: usd(2) })}</button>}
            {paused === 'funds' && <button className="btn-primary flex-1 py-2 text-sm" disabled={!!busy} onClick={() => a.topUp(5)}>{t('trip.topup', { amount: usd(5) })}</button>}
            {paused === 'error' && <button className="btn-primary flex-1 py-2 text-sm" onClick={() => { a.setError(null); a.raiseCap(0) }}>{t('trip.retry')}</button>}
          </div>
        </div>
      )}
      {error && !paused && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{t(error)}</p>}

      <BlockGrid />

      </div>
      <div className="space-y-4">
      <VoiceCard />
      <div className="card space-y-3 p-4">
        <p className="text-sm font-semibold">{t('trip.simulate')} <span className="font-normal text-slate-500">{t('trip.testData')}</span></p>
        <div className="grid grid-cols-3 gap-2">
          {USAGE_PROFILES.map((p) => (
            <button key={p.id} onClick={() => a.setProfileId(p.id)} className={`rounded-xl border p-2 text-center text-xs ${a.profileId === p.id ? 'border-brand-500 bg-brand-50 font-semibold' : 'border-slate-200'}`}>
              <div className="text-lg">{p.icon}</div>{t('profile.' + p.id)}<div className="text-[10px] text-slate-500">{p.mbPerMin} MB/min</div>
            </button>
          ))}
        </div>
        <label className="block text-xs text-slate-500">
          <div className="flex justify-between"><span>{t('trip.speed')}</span><span className="font-semibold text-slate-700">×{a.speed} · {((prof.mbPerMin * a.speed) / 60).toFixed(1)} MB/s</span></div>
          <input type="range" min={1} max={240} value={a.speed} onChange={(e) => a.setSpeed(Number(e.target.value))} className="w-full accent-violet-600" />
        </label>
        <p className="text-[11px] text-slate-500">{t('trip.blockNote', { mb: BLOCK_MB, amount: usd(a.blockLamports / LAMPORTS_PER_USD) })}</p>
      </div>

      <div className="card p-4"><p className="mb-2 font-semibold">{t('trip.receipts')}</p><Receipts limit={12} /></div>

      {a.backend?.kind === 'local' && <DevnetProof compact />}

      {canSolPay && a.signer && (
        <div className="card space-y-3 p-4">
          <button className="btn-sol w-full py-2.5 text-sm" aria-expanded={spOpen} onClick={() => setSpOpen((o) => !o)}>◎ {t('trip.solpay', { amount: usd(5) })}</button>
          {spOpen && (
            <SolanaPayBox compact key={a.signer.publicKey.toBase58()} recipient={a.signer.publicKey} lamports={5 * LAMPORTS_PER_USD + 10_000} messageKey="sp.msg.topup"
              onPaid={async () => { setSpNote(true); await a.topUp(5); setSpNote(false); setSpOpen(false) }} />
          )}
          {spNote && <p role="status" className="text-xs text-emerald-800">{t('trip.solpayDone')}</p>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" disabled={!!busy} onClick={() => a.topUp(5)}>{t('trip.topupBtn', { amount: usd(5) })}</button>
        <button className="btn-primary" disabled={!!busy} onClick={() => a.withdraw()}>{busy ? t(busy) : t('trip.withdraw')}</button>
      </div>
      </div></div>
    </div>
  )
}
