import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

/** Idiomas soportados por la app. */
export type Lang = 'es' | 'en'
const KEY = 'mj_lang'

function initialLang(): Lang {
  try {
    const v = typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null
    return v === 'en' ? 'en' : 'es'
  } catch { return 'es' }
}

let current: Lang = initialLang()

/** Idioma actual (para código fuera de React: recibos, errores, datos). */
export const getLang = (): Lang => current

/** Elige el texto según el idioma actual: L('Hola', 'Hello'). */
export function L<T>(es: T, en: T): T {
  return current === 'en' ? en : es
}

const TITLE = { es: 'MegaJusto · Datos de viaje, paga solo lo que usas', en: 'MegaJusto · Travel data, pay only for what you use' }
const DESC = {
  es: 'MegaJusto: eSIM de viaje con pago por uso sobre Solana. Cargas saldo, pones un tope y al volver retiras lo que no usaste. Prototipo para el Dev3pack Solana Hackathon 2026.',
  en: 'MegaJusto: pay-per-use travel eSIM on Solana. You load a balance, set a cap, and withdraw whatever you did not use when you are back. Prototype for the Dev3pack Solana Hackathon 2026.',
}
function applyDocument(l: Lang) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = l === 'en' ? 'en' : 'es-BO'
  document.title = TITLE[l]
  document.querySelector('meta[name="description"]')?.setAttribute('content', DESC[l])
}

const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: current, setLang: () => {} })

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(current)
  const setLang = useCallback((l: Lang) => {
    current = l
    try { localStorage.setItem(KEY, l) } catch { /* sin almacenamiento */ }
    setLangState(l)
  }, [])
  useEffect(() => { applyDocument(lang) }, [lang])
  return <LangCtx.Provider value={{ lang, setLang }}>{children}</LangCtx.Provider>
}

export const useLang = () => useContext(LangCtx)

/** Selector ES / EN (en la cabecera). */
export function LangSwitch() {
  const { lang, setLang } = useLang()
  return (
    <div role="group" aria-label={L('Idioma', 'Language')} className="flex overflow-hidden rounded-full border border-slate-200 bg-white text-[11px] font-semibold">
      {(['es', 'en'] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} data-lang={l}
          className={`px-2.5 py-1 ${lang === l ? 'bg-brand-600 text-white' : 'text-slate-500'}`}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
