export interface Destination {
  code: string
  name: string
  flag: string
  region: string
  /** Precio mayorista simulado que paga la empresa (USD/GB) */
  wholesalePerGB: number
  /** Precio al viajero, pago por uso (USD/GB) */
  pricePerGB: number
  /** Paquete fijo típico del mercado para comparar */
  fixedPack: { gb: number; days: number; usd: number }
  /** Roaming de Entel Bolivia, USD/MB (tarifario vigente desde el 1 de noviembre de 2026, "Destinos frecuentes") */
  roamingPerMB: number
  /** 'entel' = tarifa publicada; 'estimate' = destino sin tarifa en ese tarifario (se usa la de un país de referencia) */
  roamingSource: 'entel' | 'estimate'
  network: string
}

// Precios eSIM MOCK solo para demostración (no son precios reales de ningún proveedor).
// Roaming: tarifario Entel Bolivia, nov. 2026, https://www.entel.bo/activos/assets/pdf/pdf_tarifas_roming/2026/Destinos_Frecuentes_112026.pdf
// (Chile = Entel Chile; Perú = tarifa CAN; Europa y Japón = estimación con la tarifa de España; Latinoamérica = tarifa típica 0,05).
export const DESTINATIONS: Destination[] = [
  { code: 'BR', name: 'Brasil', flag: '🇧🇷', region: 'Sudamérica', wholesalePerGB: 1.2, pricePerGB: 2.4, fixedPack: { gb: 10, days: 30, usd: 19 }, roamingPerMB: 0.05, roamingSource: 'entel', network: '4G/5G · Vivo / Claro' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷', region: 'Sudamérica', wholesalePerGB: 1.3, pricePerGB: 2.6, fixedPack: { gb: 10, days: 30, usd: 21 }, roamingPerMB: 0.05, roamingSource: 'entel', network: '4G/5G · Personal / Movistar' },
  { code: 'CL', name: 'Chile', flag: '🇨🇱', region: 'Sudamérica', wholesalePerGB: 1.1, pricePerGB: 2.2, fixedPack: { gb: 10, days: 30, usd: 18 }, roamingPerMB: 0.03, roamingSource: 'entel', network: '4G/5G · Entel / WOM' },
  { code: 'PE', name: 'Perú', flag: '🇵🇪', region: 'Sudamérica', wholesalePerGB: 1.4, pricePerGB: 2.8, fixedPack: { gb: 10, days: 30, usd: 22 }, roamingPerMB: 0.008, roamingSource: 'entel', network: '4G · Claro / Movistar' },
  { code: 'US', name: 'Estados Unidos', flag: '🇺🇸', region: 'Norteamérica', wholesalePerGB: 1.6, pricePerGB: 3.2, fixedPack: { gb: 10, days: 30, usd: 26 }, roamingPerMB: 0.05, roamingSource: 'entel', network: '5G · T-Mobile / AT&T' },
  { code: 'ES', name: 'España', flag: '🇪🇸', region: 'Europa', wholesalePerGB: 0.9, pricePerGB: 1.9, fixedPack: { gb: 10, days: 30, usd: 16 }, roamingPerMB: 0.3, roamingSource: 'entel', network: '5G · Movistar / Orange' },
  { code: 'EU', name: 'Europa (33 países)', flag: '🇪🇺', region: 'Regional', wholesalePerGB: 1.1, pricePerGB: 2.3, fixedPack: { gb: 10, days: 30, usd: 20 }, roamingPerMB: 0.3, roamingSource: 'estimate', network: '4G/5G · multi-operador' },
  { code: 'MX', name: 'México', flag: '🇲🇽', region: 'Norteamérica', wholesalePerGB: 1.5, pricePerGB: 3.0, fixedPack: { gb: 10, days: 30, usd: 24 }, roamingPerMB: 0.05, roamingSource: 'entel', network: '4G/5G · Telcel / AT&T' },
  { code: 'JP', name: 'Japón', flag: '🇯🇵', region: 'Asia', wholesalePerGB: 1.4, pricePerGB: 2.9, fixedPack: { gb: 10, days: 30, usd: 23 }, roamingPerMB: 0.3, roamingSource: 'estimate', network: '5G · Docomo / SoftBank' },
  { code: 'LATAM', name: 'Latinoamérica (18 países)', flag: '🌎', region: 'Regional', wholesalePerGB: 1.6, pricePerGB: 3.1, fixedPack: { gb: 10, days: 30, usd: 27 }, roamingPerMB: 0.05, roamingSource: 'estimate', network: '4G · multi-operador' },
]

export const blockPriceUsd = (d: Destination, blockMb: number) => (d.pricePerGB * blockMb) / 1024

export interface UsageProfile { id: string; label: string; icon: string; mbPerMin: number }
// Consumo aproximado por minuto real de uso (simulado)
export const USAGE_PROFILES: UsageProfile[] = [
  { id: 'pause', label: 'Sin uso', icon: '⏸️', mbPerMin: 0 },
  { id: 'chat', label: 'WhatsApp', icon: '💬', mbPerMin: 0.5 },
  { id: 'browse', label: 'Navegación', icon: '🌐', mbPerMin: 2 },
  { id: 'maps', label: 'Mapas', icon: '🗺️', mbPerMin: 1.5 },
  { id: 'social', label: 'Redes', icon: '📱', mbPerMin: 8 },
  { id: 'video', label: 'Video HD', icon: '🎬', mbPerMin: 25 },
]
