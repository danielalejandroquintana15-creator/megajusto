import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { PLACE_EN } from './dict'
import { I18nCtx, LANG_STORE_KEY, initialLang, translate, useI18n, type Lang, type LangCtx } from './core'

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const setLang = useCallback((l: Lang) => { setLangState(l); try { localStorage.setItem(LANG_STORE_KEY, l) } catch { /* sin storage */ } }, [])
  useEffect(() => {
    document.documentElement.lang = lang === 'es' ? 'es-BO' : 'en'
    document.title = translate(lang, 'meta.title')
    document.querySelector('meta[name="description"]')?.setAttribute('content', translate(lang, 'meta.desc'))
  }, [lang])
  const value = useMemo<LangCtx>(() => ({
    lang, setLang,
    t: (key, vars) => translate(lang, key, vars),
    place: (s) => (lang === 'en' ? s.split(' · ').map((p) => PLACE_EN[p] ?? p.replace('multi-operador', 'multi-operator')).join(' · ') : s),
    locale: lang === 'es' ? 'es-BO' : 'en-US',
  }), [lang, setLang])
  return <I18nCtx.Provider value={value}>{children}</I18nCtx.Provider>
}

export function LangToggle() {
  const { lang, setLang, t } = useI18n()
  return (
    <div role="group" aria-label={t('lang.label')} className="flex overflow-hidden rounded-full border border-slate-200 bg-white text-xs font-semibold">
      {(['en', 'es'] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} className={`px-2.5 py-1 ${lang === l ? 'bg-ink text-white' : 'text-slate-600 hover:bg-slate-50'}`}>{l.toUpperCase()}</button>
      ))}
    </div>
  )
}
