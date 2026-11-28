import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useApp } from '../store'
import { Receipts } from './ui'
import { L } from '../i18n'

export function Esim() {
  const { esim, dest, activateEsim, go } = useApp()
  const [os, setOs] = useState<'ios' | 'android'>('ios')
  if (!esim) return (
    <div className="card space-y-3 p-6 text-center">
      <p className="text-4xl">📭</p><p className="font-semibold">{L("Aún no tienes eSIMs", "You have no eSIMs yet")}</p>
      <button className="btn-primary w-full" onClick={() => go('destinos')}>{L("Elegir destino", "Choose destination")}</button>
    </div>
  )
  const steps = os === 'ios'
    ? [L('Ajustes → Celular → Agregar eSIM', 'Settings → Cellular → Add eSIM'), L('Usar código QR y escanea el código', 'Use QR code and scan the code'), L('Etiquétala "MegaJusto" y activa "Roaming de datos"', 'Label it "MegaJusto" and turn on "Data Roaming"')]
    : [L('Ajustes → Redes e Internet → SIMs', 'Settings → Network & internet → SIMs'), L('Agregar eSIM → Escanear código QR', 'Add eSIM → Scan QR code'), L('Activa la eSIM y "Roaming"', 'Turn on the eSIM and "Roaming"')]
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">{L("Mis eSIMs", "My eSIMs")}</h2>
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-600 to-violet-700 p-4 text-white">
          <div className="flex items-center justify-between"><p className="font-semibold">{dest.flag} {dest.name}</p><span className="chip bg-white/20 text-white">{esim.activated ? L('Activa', 'Active') : L('Lista para instalar', 'Ready to install')}</span></div>
          <p className="mt-1 font-mono text-xs opacity-80">ICCID {esim.iccid}</p>
        </div>
        <div className="flex flex-col items-center gap-3 p-5">
          <div className="rounded-2xl border border-slate-100 p-3"><QRCodeSVG value={esim.lpa} size={170} /></div>
          <p className="break-all text-center font-mono text-[11px] text-slate-500">{esim.lpa}</p>
          <p className="chip bg-amber-100 text-amber-800">{L("eSIM de PRUEBA · no se conecta a una red real", "TEST eSIM · does not connect to a real network")}</p>
        </div>
      </div>
      <div className="card p-4">
        <div className="mb-3 flex gap-2">
          {(['ios', 'android'] as const).map((o) => <button key={o} onClick={() => setOs(o)} className={`chip ${os === o ? 'bg-ink text-white' : 'bg-slate-100 text-slate-600'}`}>{o === 'ios' ? 'iPhone' : 'Android'}</button>)}
        </div>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-600">{steps.map((s) => <li key={s}>{s}</li>)}</ol>
      </div>
      <button className="btn-primary w-full py-4" onClick={() => (esim.activated ? go('viaje') : activateEsim())}>{esim.activated ? L('Ir a mi consumo', 'Go to my usage') : L('Ya llegué: activar y navegar', 'I have arrived: activate and browse')}</button>
      <div className="card p-4"><p className="mb-2 font-semibold">{L("Movimientos", "Activity")}</p><Receipts limit={5} /></div>
    </div>
  )
}
