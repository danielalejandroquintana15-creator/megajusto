import { PublicKey } from '@solana/web3.js'

export type ClusterName = 'devnet' | 'localnet'

export const CLUSTER: ClusterName = (import.meta.env.VITE_CLUSTER as ClusterName) || 'devnet'
export const RPC_URL: string =
  import.meta.env.VITE_RPC_URL || (CLUSTER === 'localnet' ? 'http://127.0.0.1:8899' : 'https://api.devnet.solana.com')

/** Programa Anchor "megajusto_vault" (mismo ID en devnet y localnet). */
export const PROGRAM_ID = new PublicKey(import.meta.env.VITE_PROGRAM_ID || 'CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv')
/** Tesorería del revendedor que recibe los micropagos. */
export const TREASURY = new PublicKey(import.meta.env.VITE_TREASURY || 'J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe')

/** Escala demo: 1 USD = 0.001 SOL de prueba (para que unos pocos SOL de devnet alcancen). */
export const LAMPORTS_PER_USD = 1_000_000
/** Tipo de cambio de referencia para mostrar bolivianos (demo). */
export const BOB_PER_USD = 6.96
/** Tamaño de cada bloque de datos que se compra/cobra. */
export const BLOCK_MB = 50
/** SOL que se envían a la llave de sesión para pagar comisiones de red. */
export const SESSION_FEE_BUDGET_LAMPORTS = 2_000_000

export function explorerTx(sig: string): string {
  if (CLUSTER === 'localnet') return `https://explorer.solana.com/tx/${sig}?cluster=custom&customUrl=${encodeURIComponent(RPC_URL)}`
  return `https://explorer.solana.com/tx/${sig}?cluster=devnet`
}
export function explorerAddr(addr: string): string {
  if (CLUSTER === 'localnet') return `https://explorer.solana.com/address/${addr}?cluster=custom&customUrl=${encodeURIComponent(RPC_URL)}`
  return `https://explorer.solana.com/address/${addr}?cluster=devnet`
}

export const usd = (n: number) => `US$ ${n.toFixed(2)}`
export const bob = (nUsd: number) => `Bs ${(nUsd * BOB_PER_USD).toFixed(2)}`
export const usdToLamports = (n: number) => Math.round(n * LAMPORTS_PER_USD)
export const lamportsToUsd = (l: number) => l / LAMPORTS_PER_USD
export const fmtMB = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(mb < 10 ? 1 : 0)} MB`)
