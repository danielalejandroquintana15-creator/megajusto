import { BLOCK_MB, LAMPORTS_PER_USD, explorerAddr, fmtMB, lamportsToUsd, usd } from '../lib/config'
import { USAGE_PROFILES } from '../lib/data'
import { useApp } from '../store'
import { ModeBadge, Money, Progress, Receipts } from './ui'

export function Trip() {
  const a = useApp()
  const { vault, dest, usedMB, prepaidMB, paused, charging, busy, error } = a
  if (!vault || !a.esim) return <p className="text-sm text-slate-500">Create your vault first.</p>
  const left = Math.max(0, prepaidMB - usedMB)
  const prof = USAGE_PROFILES.find((p) => p.id === a.profileId)!
  const stalled = left <= 0.01 && (paused || charging)
  const status = paused && left <= 0.01 ? 'Data paused' : stalled ? 'Buying block…' : prof.mbPerMin === 0 ? 'Connected · idle' : 'Browsing'
  const dot = paused && left <= 0.01 ? 'bg-rose-500' : charging ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500 animate-pulse'
  const spentUsd = lamportsToUsd(vault.spentTotal)
  const remainingCap = Math.max(0, vault.capTotal - vault.spentTotal)
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h2 className="text-xl font-bold">{dest.flag} On the trip</h2><p className="text-xs text-slate-500">{dest.network}</p></div>
        <ModeBadge />
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-2 text-sm font-medium"><span className={`h-2.5 w-2.5 rounded-full ${dot}`} />{status}</div>
        <p className="mt-3 text-center text-5xl font-extrabold tabular-nums">{fmtMB(usedMB)}</p>
        <p className="text-center text-xs text-slate-500">used · you paid <b>{usd(spentUsd)}</b> ({vault.blocksCharged} blocks of {BLOCK_MB} MB)</p>
        <div className="mt-4 space-y-3">
          <Progress value={left} max={Math.max(BLOCK_MB, left)} color="bg-violet-500" label={<><span>Prepaid block remaining</span><span>{fmtMB(left)}</span></>} />
          <Progress value={vault.spentTotal} max={vault.capTotal} color={remainingCap < a.blockLamports ? 'bg-rose-500' : 'bg-brand-500'} label={<><span>Trip cap</span><span>{usd(spentUsd)} / {usd(lamportsToUsd(vault.capTotal))}</span></>} />
          {vault.dailyCap > 0 && <Progress value={vault.spentToday} max={vault.dailyCap} color="bg-sky-500" label={<><span>Today's cap</span><span>{usd(lamportsToUsd(vault.spentToday))} / {usd(lamportsToUsd(vault.dailyCap))}</span></>} />}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
          <span className="text-slate-500">Balance in your vault</span>
          <Money lamports={vault.availableLamports} className="font-bold" />
        </div>
        {vault.vaultAddress && <a href={explorerAddr(vault.vaultAddress)} target="_blank" rel="noreferrer" className="mt-2 block text-center font-mono text-[11px] text-sol underline">View vault in the explorer ↗</a>}
      </div>

      {paused && (
        <div className="card space-y-2 border-rose-200 bg-rose-50 p-4">
          <p className="font-semibold text-rose-800">{paused === 'cap' ? '🛡️ You reached your trip cap' : paused === 'daily' ? '🛡️ You reached today\'s cap' : paused === 'funds' ? '💸 Your vault balance ran out' : '⚠️ The block could not be charged'}</p>
          <p className="text-xs text-rose-700">{left > 0.01 ? `You have ${fmtMB(left)} left, already paid. ` : 'Your data is paused. '}Nobody can charge more without your permission.</p>
          <div className="flex gap-2">
            {(paused === 'cap' || paused === 'daily') && <button className="btn-primary flex-1 py-2 text-sm" disabled={!!busy} onClick={() => a.raiseCap(2)}>Allow US$ 2 more</button>}
            {paused === 'funds' && <button className="btn-primary flex-1 py-2 text-sm" disabled={!!busy} onClick={() => a.topUp(5)}>Top up US$ 5</button>}
            {paused === 'error' && <button className="btn-primary flex-1 py-2 text-sm" onClick={() => { a.setError(null); a.raiseCap(0) }}>Retry</button>}
          </div>
        </div>
      )}
      {error && !paused && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      <div className="card space-y-3 p-4">
        <p className="text-sm font-semibold">Simulate usage <span className="font-normal text-slate-400">(test data)</span></p>
        <div className="grid grid-cols-3 gap-2">
          {USAGE_PROFILES.map((p) => (
            <button key={p.id} onClick={() => a.setProfileId(p.id)} className={`rounded-xl border p-2 text-center text-xs ${a.profileId === p.id ? 'border-brand-500 bg-brand-50 font-semibold' : 'border-slate-200'}`}>
              <div className="text-lg">{p.icon}</div>{p.label}<div className="text-[10px] text-slate-400">{p.mbPerMin} MB/min</div>
            </button>
          ))}
        </div>
        <label className="block text-xs text-slate-500">
          <div className="flex justify-between"><span>Speed up time</span><span className="font-semibold text-slate-700">×{a.speed} · {((prof.mbPerMin * a.speed) / 60).toFixed(1)} MB/s</span></div>
          <input type="range" min={1} max={240} value={a.speed} onChange={(e) => a.setSpeed(Number(e.target.value))} className="w-full accent-violet-600" />
        </label>
        <p className="text-[11px] text-slate-400">Each {BLOCK_MB} MB block costs {usd(a.blockLamports / LAMPORTS_PER_USD)}. When less than 40% of the block is left, the app buys the next one automatically (micropayment signed by the session key).</p>
      </div>

      <div className="card p-4"><p className="mb-2 font-semibold">Verifiable receipts</p><Receipts limit={12} /></div>

      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" disabled={!!busy} onClick={() => a.topUp(5)}>+ Top up US$ 5</button>
        <button className="btn-primary" disabled={!!busy} onClick={() => a.withdraw()}>{busy ?? 'I\'m back: withdraw balance'}</button>
      </div>
    </div>
  )
}
