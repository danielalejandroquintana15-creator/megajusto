import { useState } from 'react'
import { DESTINATIONS } from '../lib/data'
import { useApp } from '../store'
import { Section } from './ui'
import { L } from '../i18n'

const rows = (): [string, string, string, string, string][] => [
  [L('Pagas solo lo que usas', 'You pay only for what you use'), L('✓ por bloques de 50 MB', '✓ in 50 MB blocks'), '✗', '✗', '✗'],
  [L('Pierdes los megas no usados', 'You lose unused megabytes'), L('✗ nunca', '✗ never'), 'n/a', L('✓ los pierdes', '✓ you lose them'), L('✓ los pierdes', '✓ you lose them')],
  [L('Tope de gasto (total y diario)', 'Spending cap (total and daily)'), L('✓ garantizado on-chain', '✓ enforced on-chain'), '✗', '✗', '✗'],
  [L('Devolución del saldo al volver', 'Balance refunded when you return'), L('✓ al instante', '✓ instantly'), '✗', '✗', '✗'],
  [L('Precio por MB', 'Price per MB'), L('Bajo', 'Low'), L('Muy alto', 'Very high'), L('Medio', 'Medium'), L('Bajo', 'Low')],
  [L('Recibo verificable de cada cobro', 'Verifiable receipt for every charge'), L('✓ en Solana', '✓ on Solana'), '✗', '✗', '✗'],
  [L('Sin cambiar de chip', 'No SIM swap'), '✓ eSIM', '✓', '✓', '✗'],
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
        <span className="chip relative bg-white/15 text-white">{L("Hackathon Dev3pack · Solana", "Dev3pack Hackathon · Solana")}</span>
        <h1 className="relative mt-3 text-3xl font-extrabold leading-tight">{L("Internet en tu viaje.", "Internet on your trip.")}<br />{L("Paga", "Pay for")} <span className="text-emerald-200">{L("solo los megas", "only the megabytes")}</span> {L("que usas.", "you use.")}</h1>
        <p className="relative mt-2 text-sm text-emerald-50/90">{L("Sin paquetes de 10 GB que se pierden. Carga saldo, pon tu tope y al volver te devolvemos lo que no usaste, al instante.", "No 10 GB packs that go to waste. Load a balance, set your cap, and when you are back we instantly return whatever you did not use.")}</p>
        <div className="relative mt-5 rounded-2xl bg-white p-2 text-ink">
          <div className="flex items-center gap-2 px-2">
            <span>🔎</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L("¿A dónde viajas?", "Where are you traveling?")} className="w-full py-2 text-sm outline-none" />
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
        {[['📶', L('Bloques de 50 MB', '50 MB blocks')], ['🛡️', L('Tope de gasto', 'Spending cap')], ['↩️', L('Retiro instantáneo', 'Instant withdrawal')]].map(([i, t]) => (
          <div key={t} className="card p-3"><div className="text-2xl">{i}</div><p className="mt-1 text-xs font-semibold text-slate-600">{t}</p></div>
        ))}
      </div>

      <Section title={L("¿Cómo funciona?", "How does it work?")}>
        <ol className="space-y-2">
          {[
            [L('Elige tu destino', 'Choose your destination'), L('Más de 10 destinos y planes regionales, con precio por GB transparente.', 'More than 10 destinations and regional plans, with transparent per-GB pricing.')],
            [L('Carga saldo y pon tu tope', 'Load a balance and set your cap'), L('Con tu wallet Solana o con QR en bolivianos. Tú decides cuánto se puede gastar por viaje y por día.', 'With your Solana wallet or a QR in bolivianos. You decide how much can be spent per trip and per day.')],
            [L('Instala tu eSIM', 'Install your eSIM'), L('Escanea el QR, sin cambiar tu chip boliviano.', 'Scan the QR, no need to swap your Bolivian SIM.')],
            [L('Navega: pagas por bloques', 'Browse: you pay by block'), L('Cada 50 MB se cobra un micropago automático desde tu bóveda. Nunca más que tu tope.', 'Every 50 MB an automatic micropayment is charged from your vault. Never more than your cap.')],
            [L('Vuelve y retira', 'Come back and withdraw'), L('Lo que no usaste vuelve a tu wallet en segundos.', 'Whatever you did not use returns to your wallet in seconds.')],
          ].map(([t, d], i) => (
            <li key={t} className="card flex gap-3 p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{i + 1}</span>
              <div><p className="text-sm font-semibold">{t}</p><p className="text-xs text-slate-500">{d}</p></div>
            </li>
          ))}
        </ol>
        <button className="btn-primary w-full" onClick={() => go('destinos')}>{L("Ver destinos y precios", "See destinations and prices")}</button>
      </Section>

      <Section title={L("Compara antes de viajar", "Compare before you travel")} subtitle={L("Roaming, paquete eSIM fijo, chip físico en destino y MegaJusto", "Roaming, fixed eSIM plan, physical SIM at your destination, and MegaJusto")}>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500">
              <tr>{['', 'MegaJusto', L('Roaming operadora', 'Carrier roaming'), L('eSIM paquete fijo', 'Fixed-plan eSIM'), L('Chip físico', 'Physical SIM')].map((h) => <th key={h} className={`p-3 font-semibold ${h === 'MegaJusto' ? 'text-brand-700' : ''}`}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows().map((r) => (
                <tr key={r[0]} className="border-t border-slate-100">
                  {r.map((c, i) => <td key={i} className={`p-3 ${i === 0 ? 'font-medium' : ''} ${i === 1 ? 'bg-brand-50 font-semibold text-brand-700' : 'text-slate-600'}`}>{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <div className="card space-y-2 border-violet-100 bg-violet-50/60 p-4">
        <p className="chip bg-violet-100 text-violet-800">{L("Para agencias y revendedores de eSIM", "For agencies and eSIM resellers")}</p>
        <p className="text-sm font-semibold">{L("¿Ya vendes eSIMs? Suma \"pago por uso\" sin cambiar tu proveedor.", "Already selling eSIMs? Add \"pay per use\" without changing your provider.")}</p>
        <p className="text-xs text-slate-600">{L("MegaJusto compra datos al por mayor y los revende por MB. La bóveda en Solana garantiza al viajero que nunca se cobra más que su tope y que el saldo sobrante vuelve al instante. La blockchain queda invisible: el viajero puede cargar con QR en bolivianos.", "MegaJusto buys data wholesale and resells it per MB. The Solana vault guarantees the traveler is never charged more than their cap and that leftover balance comes back instantly. The blockchain stays invisible: the traveler can top up with a QR in bolivianos.")}</p>
      </div>

      <Section title={L("Preguntas frecuentes", "Frequently asked questions")}>
        {[
          [L('¿Necesito saber de cripto?', 'Do I need to know crypto?'), L('No. Puedes cargar con QR en bolivianos; por detrás tu saldo se guarda en una bóveda en Solana. Si ya tienes Phantom, puedes usarla directo.', 'No. You can top up with a QR in bolivianos; behind the scenes your balance is held in a vault on Solana. If you already have Phantom, you can use it directly.')],
          [L('¿Qué pasa si llego a mi tope?', 'What happens if I reach my cap?'), L('Los datos se pausan y te pedimos permiso para seguir. Nadie puede cobrar más allá de lo que autorizaste: lo valida el programa en la blockchain.', 'Data pauses and we ask your permission to continue. Nobody can charge beyond what you authorized: the on-chain program enforces it.')],
          [L('¿Cuándo recupero mi saldo?', 'When do I get my balance back?'), L('Cuando quieras. Al volver tocas "Retirar saldo" y vuelve a tu wallet en segundos.', 'Whenever you want. When you are back, tap "Withdraw balance" and it returns to your wallet in seconds.')],
          [L('¿Esta eSIM funciona de verdad?', 'Does this eSIM really work?'), L('Este es un prototipo: la eSIM y el consumo son de prueba. Los pagos sí son transacciones reales en la red de pruebas de Solana.', 'This is a prototype: the eSIM and the usage are test ones. The payments are real transactions on the Solana test network.')],
        ].map(([q2, a]) => (
          <details key={q2} className="card p-3 text-sm"><summary className="cursor-pointer font-semibold">{q2}</summary><p className="mt-2 text-slate-600">{a}</p></details>
        ))}
      </Section>
    </div>
  )
}
