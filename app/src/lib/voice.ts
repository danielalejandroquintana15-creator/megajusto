/**
 * Avisos de voz. Prioridad:
 *  1. MP3 pre-generados con ElevenLabs (public/voice/{lang}/{event}.mp3, listados en manifest.json).
 *     Se generan con `node scripts/gen-voice.mjs` y ELEVENLABS_API_KEY: la llave nunca llega al navegador.
 *  2. Si no hay MP3, Web Speech API (speechSynthesis) con el mismo texto y el idioma actual.
 * Apagado por defecto; la preferencia se guarda en localStorage.
 */
import PHRASES from './voice-phrases.json'

export type VoiceEvent = keyof typeof PHRASES.en
export type VoiceLang = 'en' | 'es'
export const VOICE_STORE_KEY = 'mj_voice'
/** Eventos de baja prioridad: se omiten si ya está sonando algo o se dijeron hace poco. */
const LOW: VoiceEvent[] = ['block']
const BLOCK_GAP_MS = 12_000

export const phrase = (lang: VoiceLang, ev: VoiceEvent) => PHRASES[lang][ev]

let enabled = (() => { try { return localStorage.getItem(VOICE_STORE_KEY) === 'on' } catch { return false } })()
const subs = new Set<() => void>()
export const isVoiceOn = () => enabled
export function setVoiceOn(on: boolean) {
  enabled = on
  try { localStorage.setItem(VOICE_STORE_KEY, on ? 'on' : 'off') } catch { /* sin storage */ }
  if (!on) stop()
  subs.forEach((f) => f())
}
export function subscribeVoice(f: () => void) { subs.add(f); return () => { subs.delete(f) } }

let manifest: Set<string> | null = null
let manifestLoad: Promise<Set<string>> | null = null
function loadManifest() {
  manifestLoad ??= fetch(`${import.meta.env.BASE_URL}voice/manifest.json`, { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : { files: [] }))
    .then((m: { files?: string[] }) => (manifest = new Set(m.files ?? [])))
    .catch(() => (manifest = new Set()))
  return manifestLoad
}
/** 'elevenlabs' si hay al menos un MP3 generado, si no 'browser'. */
export async function voiceEngine(): Promise<'elevenlabs' | 'browser' | 'none'> {
  const m = await loadManifest()
  if (m.size) return 'elevenlabs'
  return typeof speechSynthesis !== 'undefined' ? 'browser' : 'none'
}

let audio: HTMLAudioElement | null = null
let speakingUntil = 0
let lastBlock = 0
export const voiceLog: { ev: VoiceEvent; lang: VoiceLang; via: string; at: number }[] = []

function stop() {
  audio?.pause(); audio = null
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
  speakingUntil = 0
}
const currentLang = (): VoiceLang => (typeof document !== 'undefined' && document.documentElement.lang.startsWith('es') ? 'es' : 'en')

export async function announce(ev: VoiceEvent, lang: VoiceLang = currentLang()) {
  if (!enabled) return
  const now = Date.now()
  if (LOW.includes(ev)) {
    if (now < speakingUntil || now - lastBlock < BLOCK_GAP_MS) return
    lastBlock = now
  } else stop()
  const m = manifest ?? (await loadManifest())
  const text = phrase(lang, ev)
  speakingUntil = now + 1500 + text.length * 70
  const file = `${lang}/${ev}.mp3`
  if (m.has(file)) {
    audio = new Audio(`${import.meta.env.BASE_URL}voice/${file}`)
    audio.onended = () => { speakingUntil = 0 }
    voiceLog.push({ ev, lang, via: 'elevenlabs', at: now })
    try { await audio.play(); return } catch { /* autoplay bloqueado o archivo roto: usar el navegador */ }
  }
  if (typeof speechSynthesis === 'undefined') return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang === 'es' ? 'es-ES' : 'en-US'
  const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang))
  if (v) u.voice = v
  u.onend = () => { speakingUntil = 0 }
  voiceLog.push({ ev, lang, via: 'browser', at: now })
  speechSynthesis.speak(u)
}
if (typeof window !== 'undefined') (window as unknown as { __mjVoiceLog: typeof voiceLog }).__mjVoiceLog = voiceLog
