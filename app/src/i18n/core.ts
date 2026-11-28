import { createContext, useContext } from 'react'
import { DICTS, type Key, type Lang } from './dict'

export type { Key, Lang }
export type Vars = Record<string, string | number>
export type TFn = (key: Key | string, vars?: Vars) => string

export const LANG_STORE_KEY = 'mj_lang'
export const initialLang = (): Lang => {
  try { const v = localStorage.getItem(LANG_STORE_KEY); if (v === 'en' || v === 'es') return v } catch { /* sin storage */ }
  return 'en' // inglés por defecto en la primera visita
}

export function translate(lang: Lang, key: string, vars?: Vars): string {
  const dict = DICTS[lang] as Record<string, string>
  const raw = dict[key] ?? (DICTS.en as Record<string, string>)[key] ?? key
  return vars ? raw.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : raw
}

export interface LangCtx { lang: Lang; setLang: (l: Lang) => void; t: TFn; place: (s: string) => string; locale: string }
export const I18nCtx = createContext<LangCtx | null>(null)
export const useI18n = () => { const c = useContext(I18nCtx); if (!c) throw new Error('no i18n ctx'); return c }
