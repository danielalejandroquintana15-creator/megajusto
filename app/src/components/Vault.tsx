import { useEffect, useState } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui'
import { LAMPORTS_PER_SOL } from '@solana/web3.js'
import { QRCodeSVG } from 'qrcode.react'
import { CLUSTER, LAMPORTS_PER_USD, PROGRAM_ID, SESSION_FEE_BUDGET_LAMPORTS, bob, explorerAddr, usd } from '../lib/config'
import { getBurner, solBalance, tryAirdrop } from '../lib/backends'
import { useApp, type SignerMode } from '../store'
import { ModeBadge } from './ui'

type Method = 'phantom' | 'demo' | 'qr' | 'local'

export function Vault() {
  const { dest, go, openVault, busy, error, setError, setSignerMode, programDeployed } = useApp()
  const wallet = useWallet()
  const [method, setMethod] = useState<Method>('demo')
  const [deposit, setDeposit] = useState(20)
  const [cap, setCap] = useState(10)
  const [daily, setDaily] = useState(4)
  const [burnerBal, setBurnerBal] = useState<number | null>(null)
  const [airdropMsg, setAirdropMsg] = useState<string | null>(null)
  const [qrPaid, setQrPaid] = useState(false)
  const burner = getBurner()

  useEffect(() => {
    let on = true
    const load = () => solBalance(burner.publicKey).then((b) => on && setBurnerBal(b)).catch(() => on && setBurnerBal(null))
    load(); const id = setInterval(load, 5000)
    return () => { on = false; clearInterval(id) }
  }, [burner.publicKey])

  const neededLamports = deposit * LAMPORTS_PER_USD + SESSION_FEE_BUDGET_LAMPORTS + 3_000_000
  const burnerFunded = (burnerBal ?? 0) >= neededLamports

  const effectiveMode: SignerMode = method === 'phantom' ? 'phantom' : method === 'demo' ? 'demo' : method === 'qr' ? (burnerFunded ? 'demo' : 'local') : 'local'
  useEffect(() => { setSignerMode(effectiveMode) }, [effectiveMode, setSignerMode])

  const canSubmit = deposit > 0 && cap > 0 && (method === 'phantom' ? wallet.connected : method === 'demo' ? burnerFunded : method === 'qr' ? qrPaid : true)

  const submit = async () => { if (await openVault(deposit, cap, daily, effectiveMode)) go('esim') }

  return (
    <div className="space-y-4">
      <button onClick={() => go('plan')} className="text-sm text-slate-500">← {dest.flag} {dest.name}</button>
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Your trip vault</h2>
        <ModeBadge />
      </div>

      <div className="card space-y-4 p-4">
        <Field label="Balance to load" value={deposit} set={setDeposit} />
        <Field label="Total trip cap" hint="The most that can be charged over the whole trip" value={cap} set={setCap} />
        <Field label="Daily cap" hint="0 = no daily cap" value={daily} set={setDaily} />
        {cap > deposit && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Your cap is higher than your balance: actual spending will stop when the balance runs out.</p>}
        <p className="text-xs text-slate-500">With {usd(Math.min(cap, deposit))} you get ≈ <b>{(Math.min(cap, deposit) / dest.pricePerGB).toFixed(1)} GB</b> in {dest.name}. Whatever you do not use comes back to you.</p>
      </div>

      <div className="card space-y-3 p-4">
        <p className="font-semibold">How do you want to load funds?</p>
        <div className="grid grid-cols-2 gap-2">
          {([
            ['demo', '🧪', 'Demo mode', 'Test wallet, no Phantom needed'],
            ['phantom', '👻', 'Phantom', 'Your Solana wallet'],
            ['qr', '🇧🇴', 'QR in bolivianos', 'Simulated (on-ramp)'],
            ['local', '💻', 'No blockchain', 'Local simulation'],
          ] as const).map(([id, ic, t, s]) => (
            <button key={id} onClick={() => { setMethod(id); setError(null) }} className={`rounded-xl border p-3 text-left transition ${method === id ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/20' : 'border-slate-200 bg-white'}`}>
              <div className="text-xl">{ic}</div><p className="text-sm font-semibold">{t}</p><p className="text-[11px] text-slate-500">{s}</p>
            </button>
          ))}
        </div>

        {method === 'phantom' && (
          <div className="space-y-2">
            <WalletMultiButton />
            <p className="text-xs text-slate-500">Switch Phantom to <b>{CLUSTER === 'devnet' ? 'Devnet' : 'Localnet'}</b> (Settings → Developer Settings). You need ≈ {(neededLamports / LAMPORTS_PER_SOL).toFixed(3)} test SOL.</p>
          </div>
        )}

        {(method === 'demo' || method === 'qr') && (
          <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs">
            <p className="font-semibold text-slate-700">Demo wallet (stored in this browser)</p>
            <a href={explorerAddr(burner.publicKey.toBase58())} target="_blank" rel="noreferrer" className="block break-all font-mono text-sol underline">{burner.publicKey.toBase58()}</a>
            <p>Balance: <b>{burnerBal === null ? '…' : (burnerBal / LAMPORTS_PER_SOL).toFixed(4)} SOL</b> · you need ≈ {(neededLamports / LAMPORTS_PER_SOL).toFixed(3)} SOL</p>
            {!burnerFunded && (
              <div className="flex flex-wrap gap-2">
                <button className="btn-ghost px-3 py-2 text-xs" onClick={async () => { setAirdropMsg('Requesting test SOL…'); const r = await tryAirdrop(burner.publicKey, 1); setAirdropMsg(r.msg); setBurnerBal(await solBalance(burner.publicKey)) }}>Request 1 test SOL</button>
                <button className="btn-ghost px-3 py-2 text-xs" onClick={() => navigator.clipboard?.writeText(burner.publicKey.toBase58())}>Copy address</button>
                {CLUSTER === 'devnet' && <a className="btn-ghost px-3 py-2 text-xs" href="https://faucet.solana.com" target="_blank" rel="noreferrer">faucet.solana.com ↗</a>}
              </div>
            )}
            {airdropMsg && <p className="text-slate-600">{airdropMsg}</p>}
            {!burnerFunded && method === 'demo' && <button className="text-brand-700 underline" onClick={() => setMethod('local')}>No test SOL? Continue with the local simulation →</button>}
          </div>
        )}

        {method === 'qr' && (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 p-4 text-center">
            <p className="text-sm font-semibold">Pay {bob(deposit)} with your banking app</p>
            <QRCodeSVG value={`DEMO-QR-SIMPLE|MegaJusto|BOB|${(deposit * 6.96).toFixed(2)}|${Date.now()}`} size={150} />
            <p className="text-[11px] text-slate-500">Test QR: it charges nothing. In production an on-ramp converts Bs → USDC and deposits into your vault; you never see the blockchain.</p>
            {!qrPaid ? <button className="btn-ghost px-3 py-2 text-xs" onClick={() => setQrPaid(true)}>Simulate payment received</button> : <p className="chip bg-emerald-100 text-emerald-800">Payment received (simulated) · {burnerFunded ? 'it will be deposited on-chain with the demo wallet' : 'the local simulation will be used'}</p>}
          </div>
        )}

        {method === 'local' && <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Everything happens in your browser: there are no real transactions. Useful to try the flow without test SOL.</p>}

        {programDeployed === false && method !== 'local' && (
          <p className="rounded-xl bg-violet-50 p-3 text-xs text-violet-800">The program <span className="font-mono">{PROGRAM_ID.toBase58().slice(0, 8)}…</span> is not yet deployed on {CLUSTER}. The fallback mode will be used: real transfers to an app escrow, with caps validated in the app.</p>
        )}
      </div>

      {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      <button className="btn-sol w-full py-4 text-base" disabled={!canSubmit || !!busy} onClick={submit}>{busy ?? `Create vault and load ${usd(deposit)}`}</button>
      <p className="text-center text-xs text-slate-400">A single signature: creates the vault, sets the caps, deposits, and authorizes the automatic charging key.</p>
    </div>
  )
}

function Field({ label, hint, value, set }: { label: string; hint?: string; value: number; set: (n: number) => void }) {
  return (
    <label className="block">
      <div className="flex items-end justify-between">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-slate-400">{bob(value)}</span>
      </div>
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
      <div className="mt-1 flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-brand-500">
        <span className="text-sm text-slate-400">US$</span>
        <input type="number" min={0} step={1} value={value} onChange={(e) => set(Math.max(0, Number(e.target.value)))} className="w-full bg-transparent px-2 py-2.5 text-lg font-semibold outline-none" />
      </div>
    </label>
  )
}
