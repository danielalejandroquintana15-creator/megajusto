import { useEffect, useState } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { LAMPORTS_PER_SOL } from '@solana/web3.js'
import { QRCodeSVG } from 'qrcode.react'
import { CLUSTER, LAMPORTS_PER_USD, PROGRAM_ID, SESSION_FEE_BUDGET_LAMPORTS, bob, explorerAddr, usd } from '../lib/config'
import { getBurner, solBalance, tryAirdrop } from '../lib/backends'
import { useApp, type SignerMode } from '../store'
import { DevnetProof, ModeBadge } from './ui'
import { SolanaPayBox } from './SolanaPay'
import { PollarLogin } from './PollarLogin'
import { useI18n } from '../i18n'

type Method = 'phantom' | 'demo' | 'solpay' | 'qr' | 'local'

export function Vault() {
  const { dest, go, openVault, busy, error, setError, setSignerMode, programDeployed } = useApp()
  const wallet = useWallet()
  const { t, place } = useI18n()
  const [method, setMethod] = useState<Method>('local')
  const [deposit, setDeposit] = useState(20)
  const [cap, setCap] = useState(10)
  const [daily, setDaily] = useState(4)
  const [burnerBal, setBurnerBal] = useState<number | null>(null)
  const [airdropMsg, setAirdropMsg] = useState<{ msg: string; vars?: Record<string, string | number> } | null>(null)
  const [qrPaid, setQrPaid] = useState(false)
  const [qrStamp] = useState(() => Date.now()) // fijo: el QR no cambia en cada render
  const burner = getBurner()

  useEffect(() => {
    let on = true
    const load = () => solBalance(burner.publicKey).then((b) => on && setBurnerBal(b)).catch(() => on && setBurnerBal(null))
    load(); const id = setInterval(load, 5000)
    return () => { on = false; clearInterval(id) }
  }, [burner.publicKey])

  const neededLamports = deposit * LAMPORTS_PER_USD + SESSION_FEE_BUDGET_LAMPORTS + 3_000_000
  const burnerFunded = (burnerBal ?? 0) >= neededLamports

  const effectiveMode: SignerMode = method === 'phantom' ? 'phantom' : method === 'demo' || method === 'solpay' ? 'demo' : method === 'qr' ? (burnerFunded ? 'demo' : 'local') : 'local'
  useEffect(() => { setSignerMode(effectiveMode) }, [effectiveMode, setSignerMode])

  const validation = deposit <= 0 ? t('val.deposit') : cap <= 0 ? t('val.cap')
    : method === 'phantom' && !wallet.connected ? t('val.phantom')
    : method === 'demo' && !burnerFunded ? t('val.demo', { sol: (neededLamports / LAMPORTS_PER_SOL).toFixed(3) })
    : method === 'qr' && !qrPaid ? t('val.qr')
    : method === 'solpay' && !burnerFunded ? t('val.solpay')
    : daily > cap ? t('val.daily') : null
  const canSubmit = deposit > 0 && cap > 0 && (method === 'phantom' ? wallet.connected : method === 'demo' || method === 'solpay' ? burnerFunded : method === 'qr' ? qrPaid : true)

  const submit = async () => { if (await openVault(deposit, cap, daily, effectiveMode)) go('esim') }

  return (
    <div className="space-y-4">
      <button onClick={() => go('plan')} className="text-sm text-slate-500">← {dest.flag} {place(dest.name)}</button>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t('vault.title')}</h1>
        <ModeBadge />
      </div>

      <div className="card space-y-4 p-4">
        <Field label={t('vault.deposit')} value={deposit} set={setDeposit} />
        <Field label={t('vault.cap')} hint={t('vault.capHint')} value={cap} set={setCap} />
        <Field label={t('vault.daily')} hint={t('vault.dailyHint')} value={daily} set={setDaily} />
        {cap > deposit && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{t('vault.capOverDeposit')}</p>}
        <p className="text-xs text-slate-500">{t('vault.estimate', { amount: usd(Math.min(cap, deposit)), gb: (Math.min(cap, deposit) / dest.pricePerGB).toFixed(1), country: place(dest.name) })}</p>
      </div>

      <div className="card space-y-3 p-4">
        <p className="font-semibold">{t('vault.how')}</p>
        <MethodButton id="local" ic="🚀" tk="vault.m.try" sk="vault.m.try.s" method={method} pick={(m) => { setMethod(m); setError(null) }} wide />
        <p className="pt-1 text-xs font-medium text-slate-500">{t('vault.realOptions')}</p>
        <div className="grid grid-cols-2 gap-2">
          {([
            ['solpay', '◎', 'vault.m.solpay', 'vault.m.solpay.s'],
            ['demo', '🧪', 'vault.m.devnet', 'vault.m.devnet.s'],
            ['phantom', '👻', 'vault.m.phantom', 'vault.m.phantom.s'],
            ['qr', '🇧🇴', 'vault.m.qr', 'vault.m.qr.s'],
          ] as const).map(([id, ic, tk, sk]) => (
            <MethodButton key={id} id={id} ic={ic} tk={tk} sk={sk} method={method} pick={(m) => { setMethod(m); setError(null) }} />
          ))}
        </div>

        {method === 'phantom' && (
          <div className="space-y-2">
            <WalletMultiButton />
            <p className="text-xs text-slate-500">{t('vault.phantomHelp', { cluster: CLUSTER === 'devnet' ? 'Devnet' : 'Localnet', sol: (neededLamports / LAMPORTS_PER_SOL).toFixed(3) })}</p>
          </div>
        )}

        {(method === 'demo' || method === 'qr') && (
          <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
            <p className="font-semibold text-slate-700">{t('vault.burnerTitle')}</p>
            <a href={explorerAddr(burner.publicKey.toBase58())} target="_blank" rel="noreferrer" className="block break-all font-mono text-sol underline">{burner.publicKey.toBase58()}</a>
            <p>{t('vault.balance')}: <b>{burnerBal === null ? '…' : (burnerBal / LAMPORTS_PER_SOL).toFixed(4)} SOL</b> · {t('vault.need', { sol: (neededLamports / LAMPORTS_PER_SOL).toFixed(3) })}</p>
            {!burnerFunded && (
              <div className="flex flex-wrap gap-2">
                <button className="btn-ghost px-3 py-2 text-xs" onClick={async () => { setAirdropMsg({ msg: 'vault.requesting' }); const r = await tryAirdrop(burner.publicKey, 1); setAirdropMsg({ msg: r.msg, vars: r.vars }); setBurnerBal(await solBalance(burner.publicKey)) }}>{t('vault.airdrop')}</button>
                <button className="btn-ghost px-3 py-2 text-xs" onClick={() => navigator.clipboard?.writeText(burner.publicKey.toBase58())}>{t('vault.copy')}</button>
                {CLUSTER === 'devnet' && <a className="btn-ghost px-3 py-2 text-xs" href="https://faucet.solana.com" target="_blank" rel="noreferrer">faucet.solana.com ↗</a>}
              </div>
            )}
            {airdropMsg && <p className="text-slate-600">{t(airdropMsg.msg, airdropMsg.vars)}</p>}
            {!burnerFunded && method === 'demo' && <button className="text-brand-700 underline" onClick={() => setMethod('local')}>{t('vault.noSol')}</button>}
          </div>
        )}

        {method === 'solpay' && (
          <div className="space-y-2">
            <SolanaPayBox key={neededLamports} recipient={burner.publicKey} lamports={neededLamports} messageKey="sp.msg.fund"
              onPaid={async () => setBurnerBal(await solBalance(burner.publicKey))} />
            <PollarLogin payTo={burner.publicKey.toBase58()} lamports={neededLamports} onPaid={async () => setBurnerBal(await solBalance(burner.publicKey))} />
            <p className="text-[11px] text-slate-500">{t('vault.solpayNote')}</p>
            <p className="text-[11px] text-slate-500">{t('vault.balance')}: <b>{burnerBal === null ? '…' : (burnerBal / LAMPORTS_PER_SOL).toFixed(4)} SOL</b> · <a href={explorerAddr(burner.publicKey.toBase58())} target="_blank" rel="noreferrer" className="font-mono text-sol underline">{burner.publicKey.toBase58().slice(0, 8)}…</a></p>
          </div>
        )}

        {method === 'qr' && (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 p-4 text-center">
            <p className="text-sm font-semibold">{t('vault.qrPay', { amount: bob(deposit) })}</p>
            <QRCodeSVG value={`DEMO-QR-SIMPLE|MegaJusto|BOB|${(deposit * 6.96).toFixed(2)}|${qrStamp}`} size={150} />
            <p className="text-[11px] text-slate-500">{t('vault.qrNote')}</p>
            {!qrPaid ? <button className="btn-ghost px-3 py-2 text-xs" onClick={() => setQrPaid(true)}>{t('vault.qrSim')}</button> : <p className="chip bg-emerald-100 text-emerald-800">{t('vault.qrPaid', { next: t(burnerFunded ? 'vault.qrPaidDemo' : 'vault.qrPaidLocal') })}</p>}
          </div>
        )}

        {method === 'local' && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{t('vault.localNote')}</p>}

        {programDeployed === false && method !== 'local' && (
          <p className="rounded-xl bg-violet-50 p-3 text-xs text-violet-800">{t('vault.notDeployed', { id: PROGRAM_ID.toBase58().slice(0, 8), cluster: CLUSTER })}</p>
        )}
      </div>

      {method === 'local' && <DevnetProof compact />}
      {!busy && validation && <p role="status" className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">{validation}</p>}
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{t(error)}</p>}
      <button className="btn-sol w-full py-4 text-base" disabled={!canSubmit || !!busy} onClick={submit}>{busy ? t(busy) : t('vault.submit', { amount: usd(deposit) })}</button>
      <p className="text-center text-xs text-slate-500">{t('vault.oneSig')}</p>
    </div>
  )
}

function Field({ label, hint, value, set }: { label: string; hint?: string; value: number; set: (n: number) => void }) {
  return (
    <label className="block">
      <div className="flex items-end justify-between">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-slate-500">{bob(value)}</span>
      </div>
      {hint && <p className="text-[11px] text-slate-500">{hint}</p>}
      <div className="mt-1 flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-brand-500">
        <span className="text-sm text-slate-500">US$</span>
        <input type="number" min={0} step={1} value={value} onChange={(e) => set(Math.max(0, Number(e.target.value)))} className="w-full bg-transparent px-2 py-2.5 text-lg font-semibold outline-none" />
      </div>
    </label>
  )
}

function MethodButton({ id, ic, tk, sk, method, pick, wide }: { id: Method; ic: string; tk: string; sk: string; method: Method; pick: (m: Method) => void; wide?: boolean }) {
  const { t } = useI18n()
  const on = method === id
  return (
    <button onClick={() => pick(id)} aria-pressed={on} className={`rounded-xl border text-left transition ${wide ? 'flex w-full items-center gap-3 p-4' : 'p-2.5'} ${on ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/20' : 'border-slate-200 bg-white'}`}>
      <div className={wide ? 'text-2xl' : 'text-lg'}>{ic}</div>
      <div><p className={`${wide ? 'text-base' : 'text-xs'} font-semibold`}>{t(tk)}</p><p className="text-[11px] leading-tight text-slate-500">{t(sk)}</p></div>
    </button>
  )
}
