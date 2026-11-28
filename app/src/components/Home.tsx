import { useState } from 'react'
import { DESTINATIONS } from '../lib/data'
import { useApp } from '../store'
import { Section } from './ui'

const rows: [string, string, string, string, string][] = [
  ['Pagas solo lo que usas', '✓ por bloques de 50 MB', '✗', '✗', '✗'],
  ['Pierdes los megas no usados', '✗ nunca', 'n/a', '✓ los pierdes', '✓ los pierdes'],
  ['Tope de gasto (total y diario)', '✓ garantizado on-chain', '✗', '✗', '✗'],
  ['Devolución del saldo al volver', '✓ al instante', '✗', '✗', '✗'],
  ['Precio por MB', 'Bajo', 'Muy alto', 'Medio', 'Bajo'],
  ['Recibo verificable de cada cobro', '✓ en Solana', '✗', '✗', '✗'],
  ['Sin cambiar de chip', '✓ eSIM', '✓', '✓', '✗'],
]

export function Home() {
  const { go, setDest } = useApp()
  const [q, setQ] = useState('')
  const matches = q ? DESTINATIONS.filter((d) => d.name.toLowerCase().includes(q.toLowerCase())).slice(0, 4) : []
  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 via-emerald-700 to-violet-800 p-6 text-white shadow-lg">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="absolute -bottom-16 -left-8 h-44 w-44 rounded-full bg-fuchsia-400/20" />
        <span className="chip relative bg-white/15 text-white">Hackathon Dev3pack · Solana</span>
        <h1 className="relative mt-3 text-3xl font-extrabold leading-tight">Internet en tu viaje.<br />Paga <span className="text-emerald-200">solo los megas</span> que usas.</h1>
        <p className="relative mt-2 text-sm text-emerald-50/90">Sin paquetes de 10 GB que se pierden. Carga saldo, pon tu tope y al volver te devolvemos lo que no usaste, al instante.</p>
        <div className="relative mt-5 rounded-2xl bg-white p-2 text-ink">
          <div className="flex items-center gap-2 px-2">
            <span>🔎</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="¿A dónde viajas?" className="w-full py-2 text-sm outline-none" />
          </div>
          {matches.map((d) => (
            <button key={d.code} onClick={() => { setDest(d); go('plan') }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-50">
              <span className="text-xl">{d.flag}</span><span className="flex-1">{d.name}</span><span className="text-slate-500">US$ {d.pricePerGB.toFixed(2)}/GB</span>
            </button>
          ))}
        </div>
        <div className="relative mt-3 flex flex-wrap gap-2">
          {DESTINATIONS.slice(0, 5).map((d) => (
            <button key={d.code} onClick={() => { setDest(d); go('plan') }} className="chip bg-white/15 text-white hover:bg-white/25">{d.flag} {d.name}</button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        {[['📶', 'Bloques de 50 MB'], ['🛡️', 'Tope de gasto'], ['↩️', 'Retiro instantáneo']].map(([i, t]) => (
          <div key={t} className="card p-3"><div className="text-2xl">{i}</div><p className="mt-1 text-xs font-semibold text-slate-600">{t}</p></div>
        ))}
      </div>

      <Section title="¿Cómo funciona?">
        <ol className="space-y-2">
          {[
            ['Elige tu destino', 'Más de 10 destinos y planes regionales, con precio por GB transparente.'],
            ['Carga saldo y pon tu tope', 'Con tu wallet Solana o con QR en bolivianos. Tú decides cuánto se puede gastar por viaje y por día.'],
            ['Instala tu eSIM', 'Escanea el QR, sin cambiar tu chip boliviano.'],
            ['Navega: pagas por bloques', 'Cada 50 MB se cobra un micropago automático desde tu bóveda. Nunca más que tu tope.'],
            ['Vuelve y retira', 'Lo que no usaste vuelve a tu wallet en segundos.'],
          ].map(([t, d], i) => (
            <li key={t} className="card flex gap-3 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{i + 1}</span>
              <div><p className="text-sm font-semibold">{t}</p><p className="text-xs text-slate-500">{d}</p></div>
            </li>
          ))}
        </ol>
        <button className="btn-primary w-full" onClick={() => go('destinos')}>Ver destinos y precios</button>
      </Section>

      <Section title="Compara antes de viajar" subtitle="Roaming, paquete eSIM fijo, chip físico en destino y MegaJusto">
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>{['', 'MegaJusto', 'Roaming operadora', 'eSIM paquete fijo', 'Chip físico'].map((h) => <th key={h} className={`p-3 font-semibold ${h === 'MegaJusto' ? 'text-brand-700' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r[0]} className="border-t border-slate-100">
                  {r.map((c, i) => <td key={i} className={`p-3 ${i === 0 ? 'font-medium' : ''} ${i === 1 ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600'}`}>{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="card space-y-2 border-violet-100 bg-violet-50/60 p-4">
        <p className="chip bg-violet-100 text-violet-800">Para agencias y revendedores de eSIM</p>
        <p className="text-sm font-semibold">¿Ya vendes eSIMs? Suma "pago por uso" sin cambiar tu proveedor.</p>
        <p className="text-xs text-slate-600">MegaJusto compra datos al por mayor y los revende por MB. La bóveda en Solana garantiza al viajero que nunca se cobra más que su tope y que el saldo sobrante vuelve al instante. La blockchain queda invisible: el viajero puede cargar con QR en bolivianos.</p>
      </div>

      <Section title="Preguntas frecuentes">
        {[
          ['¿Necesito saber de cripto?', 'No. Puedes cargar con QR en bolivianos; por detrás tu saldo se guarda en una bóveda en Solana. Si ya tienes Phantom, puedes usarla directo.'],
          ['¿Qué pasa si llego a mi tope?', 'Los datos se pausan y te pedimos permiso para seguir. Nadie puede cobrar más allá de lo que autorizaste: lo valida el programa en la blockchain.'],
          ['¿Cuándo recupero mi saldo?', 'Cuando quieras. Al volver tocas "Retirar saldo" y vuelve a tu wallet en segundos.'],
          ['¿Esta eSIM funciona de verdad?', 'Este es un prototipo: la eSIM y el consumo son de prueba. Los pagos sí son transacciones reales en la red de pruebas de Solana.'],
        ].map(([q2, a]) => (
          <details key={q2} className="card p-3 text-sm"><summary className="cursor-pointer font-semibold">{q2}</summary><p className="mt-2 text-slate-600">{a}</p></details>
        ))}
      </Section>
    </div>
  )
}
