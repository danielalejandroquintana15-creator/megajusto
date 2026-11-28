/**
 * Login con Google vía Pollar (https://pollar.xyz) → wallet Solana sin frase semilla.
 * Opcional: solo se activa con VITE_POLLAR_PUBLISHABLE_KEY (llave publicable del dashboard,
 * pub_testnet_… = Solana devnet). Sin la variable, el botón no aparece y el SDK ni se descarga.
 *
 * El SDK vive en un chunk aparte (components/PollarBridge.tsx) y publica su estado aquí.
 */
export const POLLAR_KEY: string = import.meta.env.VITE_POLLAR_PUBLISHABLE_KEY ?? ''
export const pollarEnabled = POLLAR_KEY.trim().length > 0

export interface PollarState {
  status: 'off' | 'loading' | 'ready' | 'error'
  authenticated: boolean
  /** Dirección Solana de la wallet Pollar (null mientras se crea o sin sesión) */
  solAddress: string | null
  error: string | null
  /** Cadenas habilitadas en el dashboard, p. ej. SOLANA */
  chains: string[]
  login: () => void
  logout: () => void
  /** Envía SOL (lamports) desde la wallet Pollar; devuelve la firma */
  pay: (destination: string, lamports: number) => Promise<string>
}

const noop = () => {}
let state: PollarState = {
  status: pollarEnabled ? 'loading' : 'off', authenticated: false, solAddress: null, error: null, chains: [],
  login: noop, logout: noop, pay: async () => { throw new Error('Pollar not ready') },
}
const subs = new Set<() => void>()
export const getPollar = () => state
export function setPollar(p: Partial<PollarState>) { state = { ...state, ...p }; subs.forEach((f) => f()) }
export function subscribePollar(f: () => void) { subs.add(f); return () => { subs.delete(f) } }
