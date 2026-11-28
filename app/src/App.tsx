import { CLUSTER } from './lib/config'
import { useApp, type Screen } from './store'
import { LangToggle, useI18n, type Key } from './i18n'
import { Logo } from './components/ui'
import { Home } from './components/Home'
import { Destinations } from './components/Destinations'
import { Plan } from './components/Plan'
import { Vault } from './components/Vault'
import { Esim } from './components/Esim'
import { Trip } from './components/Trip'
import { Return } from './components/Return'

const NAV: [Screen, string, Key][] = [
  ['inicio', '🏠', 'nav.home'],
  ['destinos', '🌍', 'nav.destinations'],
  ['esim', '📲', 'nav.esims'],
  ['viaje', '📶', 'nav.usage'],
]

export default function App() {
  const { screen, go, backend } = useApp()
  const { t } = useI18n()
  const view = { inicio: <Home />, destinos: <Destinations />, plan: <Plan />, boveda: <Vault />, esim: <Esim />, viaje: <Trip />, volver: <Return /> }[screen]
  return (
    <div className="mx-auto min-h-screen max-w-md bg-slate-50 pb-28 md:max-w-lg">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-100 bg-white/90 px-4 py-3 backdrop-blur">
        <button onClick={() => go('inicio')} aria-label="MegaJusto"><Logo small /></button>
        <div className="flex items-center gap-2">
          {backend?.kind === 'local'
            ? <span className="chip bg-amber-100 text-amber-800"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" />{t('mode.sim.short')}</span>
            : <span className="chip bg-violet-100 text-violet-800"><span className="h-1.5 w-1.5 rounded-full bg-violet-600" />Solana {CLUSTER}</span>}
          <LangToggle />
        </div>
      </header>
      <main className="px-4 pt-4">{view}</main>

      <nav className="fixed bottom-0 left-1/2 z-20 grid w-full max-w-md -translate-x-1/2 grid-cols-4 border-t border-slate-100 bg-white pb-[env(safe-area-inset-bottom)] md:max-w-lg">
        {NAV.map(([s, i, l]) => {
          const active = screen === s || (s === 'destinos' && (screen === 'plan' || screen === 'boveda')) || (s === 'viaje' && screen === 'volver')
          return (
            <button key={s} onClick={() => go(s)} className={`flex flex-col items-center py-2.5 text-[11px] ${active ? 'font-semibold text-brand-700' : 'text-slate-500'}`}>
              <span className="text-xl">{i}</span>{t(l)}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
