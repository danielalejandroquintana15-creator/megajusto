import { BLOCK_MB, LAMPORTS_PER_USD, explorerAddr, fmtMB, lamportsToUsd, usd } from '../lib/config'
import { USAGE_PROFILES } from '../lib/data'
import { useApp } from '../store'
import { ModeBadge, Money, Progress, Receipts } from './ui'
import { L } from '../i18n'

export function Trip() {
  const a = useApp()
  const { vault, dest, usedMB, prepaidMB, paused, charging, busy, error } = a
  if (!vault || !a.esim) return <p className="text-sm text-slate-500">{L("Primero crea tu bóveda.", "Create your vault first.")}</p>
  const left = Math.max(0, prepaidMB - usedMB)
  const prof = USAGE_PROFILES.find((p) => p.id === a.profileId)!
  const stalled = left <= 0.01 && (paused || charging)
  const status = paused && left <= 0.01 ? L('Datos en pausa', 'Data paused') : stalled ? L('Comprando bloque…', 'Buying block…') : prof.mbPerMin === 0 ? L('Conectado · sin uso', 'Connected · idle') : L('Navegando', 'Browsing')
  const dot = paused && left <= 0.01 ? 'bg-rose-500' : charging ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500 animate-pulse'
  const spentUsd = lamportsToUsd(vault.spentTotal)
  const remainingCap = Math.max(0, vault.capTotal - vault.spentTotal)
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h2 className="text-xl font-bold">{dest.flag} {L("En viaje", "On the trip")}</h2><p className="text-xs text-slate-500">{dest.network}</p></div>
        <ModeBadge />
      </div>

      <div className="card p-5">
        <div className="flex items-center gap-2 text-sm font-medium"><span className={`h-2.5 w-2.5 rounded-full ${dot}`} />{status}</div>
        <p className="mt-3 text-center text-5xl font-extrabold tabular-nums">{fmtMB(usedMB)}</p>
        <p className="text-center text-xs text-slate-500">{L("usados · pagaste", "used · you paid")} <b>{usd(spentUsd)}</b> ({vault.blocksCharged} {L("bloques de", "blocks of")} {BLOCK_MB} MB)</p>
        <div className="mt-4 space-y-3">
          <Progress value={left} max={Math.max(BLOCK_MB, left)} color="bg-violet-500" label={<><span>{L("Bloque prepagado restante", "Prepaid block remaining")}</span><span>{fmtMB(left)}</span></>} />
          <Progress value={vault.spentTotal} max={vault.capTotal} color={remainingCap < a.blockLamports ? 'bg-rose-500' : 'bg-brand-500'} label={<><span>{L("Tope del viaje", "Trip cap")}</span><span>{usd(spentUsd)} / {usd(lamportsToUsd(vault.capTotal))}</span></>} />
          {vault.dailyCap > 0 && <Progress value={vault.spentToday} max={vault.dailyCap} color="bg-sky-500" label={<><span>{L("Tope de hoy", "Today's cap")}</span><span>{usd(lamportsToUsd(vault.spentToday))} / {usd(lamportsToUsd(vault.dailyCap))}</span></>} />}
        </div>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 p-3 text-sm">
          <span className="text-slate-500">{L("Saldo en tu bóveda", "Balance in your vault")}</span>
          <Money lamports={vault.availableLamports} className="font-bold" />
        </div>
        {vault.vaultAddress && <a href={explorerAddr(vault.vaultAddress)} target="_blank" rel="noreferrer" className="mt-2 block text-center font-mono text-[11px] text-sol underline">{L("Ver bóveda en el explorador ↗", "View vault in the explorer ↗")}</a>}
      </div>

      {paused && (
        <div className="card space-y-2 border-rose-200 bg-rose-50 p-4">
          <p className="font-semibold text-rose-800">{paused === 'cap' ? L('🛡️ Llegaste a tu tope del viaje', '🛡️ You reached your trip cap') : paused === 'daily' ? L('🛡️ Llegaste a tu tope de hoy', '🛡️ You reached today\'s cap') : paused === 'funds' ? L('💸 Se acabó el saldo de tu bóveda', '💸 Your vault balance ran out') : L('⚠️ No se pudo cobrar el bloque', '⚠️ The block could not be charged')}</p>
          <p className="text-xs text-rose-700">{left > 0.01 ? L(`Te quedan ${fmtMB(left)} ya pagados. `, `You have ${fmtMB(left)} left, already paid. `) : L('Tus datos están en pausa. ', 'Your data is paused. ')}{L("Nadie puede cobrar más sin tu permiso.", "Nobody can charge more without your permission.")}</p>
          <div className="flex gap-2">
            {(paused === 'cap' || paused === 'daily') && <button className="btn-primary flex-1 py-2 text-sm" disabled={!!busy} onClick={() => a.raiseCap(2)}>{L("Permitir US$ 2 más", "Allow US$ 2 more")}</button>}
            {paused === 'funds' && <button className="btn-primary flex-1 py-2 text-sm" disabled={!!busy} onClick={() => a.topUp(5)}>{L("Recargar US$ 5", "Top up US$ 5")}</button>}
            {paused === 'error' && <button className="btn-primary flex-1 py-2 text-sm" onClick={() => { a.setError(null); a.raiseCap(0) }}>{L("Reintentar", "Retry")}</button>}
          </div>
        </div>
      )}
      {error && !paused && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      <div className="card space-y-3 p-4">
        <p className="text-sm font-semibold">{L("Simular uso", "Simulate usage")} <span className="font-normal text-slate-400">{L("(datos de prueba)", "(test data)")}</span></p>
        <div className="grid grid-cols-3 gap-2">
          {USAGE_PROFILES.map((p) => (
            <button key={p.id} onClick={() => a.setProfileId(p.id)} className={`rounded-xl border p-2 text-center text-xs ${a.profileId === p.id ? 'border-brand-500 bg-brand-50 font-semibold' : 'border-slate-200'}`}>
              <div className="text-lg">{p.icon}</div>{p.label}<div className="text-[10px] text-slate-400">{p.mbPerMin} MB/min</div>
            </button>
          ))}
        </div>
        <label className="block text-xs text-slate-500">
          <div className="flex justify-between"><span>{L("Acelerar el tiempo", "Speed up time")}</span><span className="font-semibold text-slate-700">×{a.speed} · {((prof.mbPerMin * a.speed) / 60).toFixed(1)} MB/s</span></div>
          <input type="range" min={1} max={240} value={a.speed} onChange={(e) => a.setSpeed(Number(e.target.value))} className="w-full accent-violet-600" />
        </label>
        <p className="text-[11px] text-slate-400">{L("Cada bloque de", "Each")} {BLOCK_MB} {L("MB cuesta", "MB block costs")} {usd(a.blockLamports / LAMPORTS_PER_USD)}{L(". Cuando queda menos del 40% del bloque, la app compra el siguiente automáticamente (micropago firmado por la llave de sesión).", ". When less than 40% of the block is left, the app buys the next one automatically (micropayment signed by the session key).")}</p>
      </div>

      <div className="card p-4"><p className="mb-2 font-semibold">{L("Recibos verificables", "Verifiable receipts")}</p><Receipts limit={12} /></div>

      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" disabled={!!busy} onClick={() => a.topUp(5)}>{L("+ Recargar US$ 5", "+ Top up US$ 5")}</button>
        <button className="btn-primary" disabled={!!busy} onClick={() => a.withdraw()}>{busy ?? L('Volví: retirar saldo', 'I\'m back: withdraw balance')}</button>
      </div>
    </div>
  )
}
