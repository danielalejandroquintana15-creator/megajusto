export interface Destination {
  code: string
  name: string
  flag: string
  region: string
  /** Simulated wholesale price the company pays (USD/GB) */
  wholesalePerGB: number
  /** Price to the traveler, pay per use (USD/GB) */
  pricePerGB: number
  /** Typical fixed plan on the market, for comparison */
  fixedPack: { gb: number; days: number; usd: number }
  /** Bolivian carrier roaming (reference, USD/MB) */
  roamingPerMB: number
  network: string
}

// MOCK prices for demonstration only (not real prices of any provider).
export const DESTINATIONS: Destination[] = [
  { code: 'BR', name: 'Brazil', flag: '🇧🇷', region: 'South America', wholesalePerGB: 1.2, pricePerGB: 2.4, fixedPack: { gb: 10, days: 30, usd: 19 }, roamingPerMB: 0.9, network: '4G/5G · Vivo / Claro' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷', region: 'South America', wholesalePerGB: 1.3, pricePerGB: 2.6, fixedPack: { gb: 10, days: 30, usd: 21 }, roamingPerMB: 0.9, network: '4G/5G · Personal / Movistar' },
  { code: 'CL', name: 'Chile', flag: '🇨🇱', region: 'South America', wholesalePerGB: 1.1, pricePerGB: 2.2, fixedPack: { gb: 10, days: 30, usd: 18 }, roamingPerMB: 0.9, network: '4G/5G · Entel / WOM' },
  { code: 'PE', name: 'Peru', flag: '🇵🇪', region: 'South America', wholesalePerGB: 1.4, pricePerGB: 2.8, fixedPack: { gb: 10, days: 30, usd: 22 }, roamingPerMB: 0.9, network: '4G · Claro / Movistar' },
  { code: 'US', name: 'United States', flag: '🇺🇸', region: 'North America', wholesalePerGB: 1.6, pricePerGB: 3.2, fixedPack: { gb: 10, days: 30, usd: 26 }, roamingPerMB: 1.2, network: '5G · T-Mobile / AT&T' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸', region: 'Europe', wholesalePerGB: 0.9, pricePerGB: 1.9, fixedPack: { gb: 10, days: 30, usd: 16 }, roamingPerMB: 1.5, network: '5G · Movistar / Orange' },
  { code: 'EU', name: 'Europe (33 countries)', flag: '🇪🇺', region: 'Regional', wholesalePerGB: 1.1, pricePerGB: 2.3, fixedPack: { gb: 10, days: 30, usd: 20 }, roamingPerMB: 1.5, network: '4G/5G · multi-operador' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽', region: 'North America', wholesalePerGB: 1.5, pricePerGB: 3.0, fixedPack: { gb: 10, days: 30, usd: 24 }, roamingPerMB: 1.2, network: '4G/5G · Telcel / AT&T' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', region: 'Asia', wholesalePerGB: 1.4, pricePerGB: 2.9, fixedPack: { gb: 10, days: 30, usd: 23 }, roamingPerMB: 2.0, network: '5G · Docomo / SoftBank' },
  { code: 'LATAM', name: 'Latin America (18 countries)', flag: '🌎', region: 'Regional', wholesalePerGB: 1.6, pricePerGB: 3.1, fixedPack: { gb: 10, days: 30, usd: 27 }, roamingPerMB: 1.0, network: '4G · multi-operador' },
]

export const blockPriceUsd = (d: Destination, blockMb: number) => (d.pricePerGB * blockMb) / 1024

export interface UsageProfile { id: string; label: string; icon: string; mbPerMin: number }
// Approximate usage per real minute of use (simulated)
export const USAGE_PROFILES: UsageProfile[] = [
  { id: 'pause', label: 'Idle', icon: '⏸️', mbPerMin: 0 },
  { id: 'chat', label: 'WhatsApp', icon: '💬', mbPerMin: 0.5 },
  { id: 'browse', label: 'Browsing', icon: '🌐', mbPerMin: 2 },
  { id: 'maps', label: 'Maps', icon: '🗺️', mbPerMin: 1.5 },
  { id: 'social', label: 'Social', icon: '📱', mbPerMin: 8 },
  { id: 'video', label: 'HD video', icon: '🎬', mbPerMin: 25 },
]
