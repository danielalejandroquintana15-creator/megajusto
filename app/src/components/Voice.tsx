import { useEffect, useState, useSyncExternalStore } from 'react'
import { announce, isVoiceOn, setVoiceOn, subscribeVoice, voiceEngine } from '../lib/voice'
import { useI18n } from '../i18n'

const useVoiceOn = () => useSyncExternalStore(subscribeVoice, isVoiceOn, () => false)

/** Botón compacto para el encabezado (siempre visible, también a 320 px). */
export function VoiceToggle() {
  const on = useVoiceOn()
  const { t } = useI18n()
  return (
    <button
      onClick={() => { setVoiceOn(!on); if (!on) announce('enabled') }}
      aria-pressed={on}
      aria-label={t(on ? 'voice.mute' : 'voice.unmute')}
      title={t(on ? 'voice.mute' : 'voice.unmute')}
      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border text-base ${on ? 'border-brand-600 bg-brand-50' : 'border-slate-200 bg-white'}`}
    >
      <span aria-hidden>{on ? '🔊' : '🔇'}</span>
    </button>
  )
}

/** Tarjeta en la pantalla del viaje: explica qué avisa y con qué motor. */
export function VoiceCard() {
  const on = useVoiceOn()
  const { t } = useI18n()
  const [engine, setEngine] = useState<'elevenlabs' | 'browser' | 'none' | null>(null)
  useEffect(() => { voiceEngine().then(setEngine) }, [])
  return (
    <div className="card flex items-center gap-3 p-4">
      <span aria-hidden className="text-2xl">{on ? '🔊' : '🔇'}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{t('voice.title')}</p>
        <p className="text-[11px] text-slate-500">
          {t('voice.desc')} {engine && <span className="font-medium text-slate-600">{t(engine === 'elevenlabs' ? 'voice.engine.el' : engine === 'browser' ? 'voice.engine.browser' : 'voice.engine.none')}</span>}
        </p>
      </div>
      <button
        role="switch"
        aria-checked={on}
        aria-label={t('voice.title')}
        disabled={engine === 'none'}
        onClick={() => { setVoiceOn(!on); if (!on) announce('enabled') }}
        className={`relative h-7 w-12 shrink-0 rounded-full transition ${on ? 'bg-brand-700' : 'bg-slate-300'}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </button>
    </div>
  )
}
