#!/usr/bin/env node
/**
 * Genera los avisos de voz con ElevenLabs (TTS) como MP3 estáticos en public/voice/{en,es}/.
 * La llave se usa solo aquí, en build: nunca se envía al navegador ni se guarda en el repo.
 *
 *   ELEVENLABS_API_KEY=xxxx node scripts/gen-voice.mjs          # o: npm run voice
 *
 * Opcionales: ELEVENLABS_VOICE_ID (por defecto Sarah, EXAVITQu4vr4xnSDxMaL), ELEVENLABS_VOICE_ID_ES (por defecto Matilda),
 * ELEVENLABS_MODEL (por defecto eleven_multilingual_v2), ELEVENLABS_API_BASE (para pruebas).
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '..', 'public', 'voice')
const phrases = JSON.parse(await readFile(join(here, '..', 'src', 'lib', 'voice-phrases.json'), 'utf8'))

const key = process.env.ELEVENLABS_API_KEY
if (!key) {
  console.error('Falta ELEVENLABS_API_KEY. Crea una en https://elevenlabs.io/app/settings/api-keys (plan gratuito sirve).')
  console.error('La app sigue funcionando sin MP3: usa la voz del navegador (Web Speech API).')
  process.exit(1)
}
const base = process.env.ELEVENLABS_API_BASE ?? 'https://api.elevenlabs.io'
const model = process.env.ELEVENLABS_MODEL ?? 'eleven_multilingual_v2'
// Voces premade (el plan gratuito no puede usar voces de la biblioteca por API).
// EN: Sarah — madura, calmada y clara. ES: Matilda — profesional y con español verificado.
const VOICES = { en: 'EXAVITQu4vr4xnSDxMaL', es: 'XrExE9yKIg1WjnnlVkGX' }
const VOICE_NAMES = { en: 'Sarah', es: 'Matilda' }
const voiceFor = (lang) => (lang === 'es' && process.env.ELEVENLABS_VOICE_ID_ES) || process.env.ELEVENLABS_VOICE_ID || VOICES[lang] || VOICES.en

const files = []
for (const [lang, events] of Object.entries(phrases)) {
  await mkdir(join(out, lang), { recursive: true })
  for (const [ev, text] of Object.entries(events)) {
    const res = await fetch(`${base}/v1/text-to-speech/${voiceFor(lang)}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: model, language_code: lang, voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
    })
    if (!res.ok) {
      console.error(`✗ ${lang}/${ev}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`)
      process.exit(1)
    }
    const buf = Buffer.from(await res.arrayBuffer())
    await writeFile(join(out, lang, `${ev}.mp3`), buf)
    files.push(`${lang}/${ev}.mp3`)
    console.log(`✓ ${lang}/${ev}.mp3 (${(buf.length / 1024).toFixed(1)} KB) — "${text}"`)
  }
}
await writeFile(join(out, 'manifest.json'), JSON.stringify({ generated: true, engine: 'elevenlabs', model, voices: { en: { id: voiceFor('en'), name: VOICE_NAMES.en }, es: { id: voiceFor('es'), name: VOICE_NAMES.es } }, files }, null, 2) + '\n')
console.log(`Listo: ${files.length} audios en public/voice/. Haz commit de los MP3 (no contienen la llave).`)
