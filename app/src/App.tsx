import { useState } from 'react'
import { CLUSTER } from './lib/config'
import { useApp, type Screen } from './store'
import { Logo } from './components/ui'
import { LangSwitch, useLang } from './i18n'
import { Home } from './components/Home'
import { Destinations } from './components/Destinations'
import { Plan } from './components/Plan'
import { Vault } from './components/Vault'
import { Esim } from './components/Esim'
import { Trip } from './components/Trip'
import { Return } from './components/Return'
import { L } from './i18n'

const nav = (): [Screen, string, string][] => [
  ['inicio', '🏠', L('Inicio', 'Home')],
  ['destinos', '🌍', L('Destinos', 'Destinations')],
  ['esim', '📲', L('Mis eSIMs', 'My eSIMs')],
  ['viaje', '📶', L('Consumo', 'Usage')],
]

export default function App() {
  const { screen, go } = useApp()
  useLang()
  const [toast, setToast] = useState(false)
  const view = { inicio: <Home />, destinos: <Destinations />, plan: <Plan />, boveda: <Vault />, esim: <Esim />, viaje: <Trip />, volver: <Return /> }[screen]
  return (
    <div className="mx-auto min-h-screen max-w-md bg-slate-50 pb-28 md:max-w-lg">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-100 bg-white/90 px-4 py-3 backdrop-blur">
        <button onClick={() => go('inicio')}><Logo small /></button>
        <div className="flex items-center gap-2"><LangSwitch /><span className="chip bg-violet-100 text-violet-800"><span className="h-1.5 w-1.5 rounded-full bg-violet-600" />Solana {CLUSTER}</span></div>
      </header>
      <main className="px-4 pt-4">{view}</main>

      <button onClick={() => { setToast(true); setTimeout(() => setToast(false), 2500) }} className="fab fixed bottom-24 right-4 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-2xl text-white shadow-lg md:right-[calc(50%-15rem)]" aria-label={L("Soporte", "Support")}>💬</button>
      {toast && <div className="fixed bottom-40 left-1/2 z-30 -translate-x-1/2 rounded-xl bg-ink px-4 py-2 text-sm text-white shadow-lg">{L("Soporte por WhatsApp (demo)", "WhatsApp support (demo)")}</div>}

      <nav className="fixed bottom-0 left-1/2 z-20 grid w-full max-w-md -translate-x-1/2 grid-cols-4 border-t border-slate-100 bg-white pb-[env(safe-area-inset-bottom)] md:max-w-lg">
        {nav().map(([s, i, l]) => {
          const active = screen === s || (s === 'destinos' && (screen === 'plan' || screen === 'boveda')) || (s === 'viaje' && screen === 'volver')
          return (
            <button key={s} onClick={() => go(s)} className={`flex flex-col items-center py-2.5 text-[11px] ${active ? 'font-semibold text-brand-700' : 'text-slate-500'}`}>
              <span className="text-xl">{i}</span>{l}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
