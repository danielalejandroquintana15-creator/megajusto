import { CLUSTER } from './lib/config'
import { useApp, type Screen } from './store'
import { LangToggle, useI18n, type Key } from './i18n'
import { Logo } from './components/ui'
import { VoiceToggle } from './components/Voice'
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
  const isActive = (s: Screen) => screen === s || (s === 'destinos' && (screen === 'plan' || screen === 'boveda')) || (s === 'viaje' && screen === 'volver')
  const view = { inicio: <Home />, destinos: <Destinations />, plan: <Plan />, boveda: <Vault />, esim: <Esim />, viaje: <Trip />, volver: <Return /> }[screen]
  return (
    <div className="mx-auto min-h-screen max-w-md bg-slate-50 pb-28 md:max-w-lg lg:max-w-6xl lg:pb-12">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-slate-100 bg-white/90 px-4 py-3 backdrop-blur">
        <button onClick={() => go('inicio')} aria-label="MegaJusto" className="shrink-0"><Logo small /></button>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map(([s, i, l]) => (
            <button key={s} onClick={() => go(s)} aria-current={isActive(s) ? 'page' : undefined} className={`rounded-full px-3 py-1.5 text-sm ${isActive(s) ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600 hover:bg-slate-100'}`}><span aria-hidden>{i}</span> {t(l)}</button>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <span className="hidden min-[360px]:block">
            {backend?.kind === 'local'
              ? <span className="chip whitespace-nowrap bg-amber-100 text-amber-800"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" />{t('mode.sim.short')}</span>
              : <span className="chip whitespace-nowrap bg-violet-100 text-violet-800"><span className="h-1.5 w-1.5 rounded-full bg-violet-600" />Solana {CLUSTER}</span>}
          </span>
          <VoiceToggle />
          <LangToggle />
        </div>
      </header>
      <main className={`px-4 pt-4 lg:px-8 lg:pt-8 ${screen === 'inicio' ? '' : screen === 'viaje' ? 'lg:mx-auto lg:max-w-5xl' : 'lg:mx-auto lg:max-w-xl'}`}>{view}</main>

      <nav aria-label="Main" className="fixed bottom-0 left-1/2 z-20 grid w-full max-w-md -translate-x-1/2 grid-cols-4 border-t border-slate-100 bg-white pb-[env(safe-area-inset-bottom)] md:max-w-lg lg:hidden">
        {NAV.map(([s, i, l]) => {
          const active = isActive(s)
          return (
            <button key={s} onClick={() => go(s)} aria-current={active ? 'page' : undefined} className={`flex flex-col items-center py-2.5 text-[11px] ${active ? 'font-semibold text-brand-700' : 'text-slate-500'}`}>
              <span className="text-xl">{i}</span>{t(l)}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
