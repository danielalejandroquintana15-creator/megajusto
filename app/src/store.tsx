import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useWallet } from '@solana/wallet-adapter-react'
import type { Keypair, Transaction } from '@solana/web3.js'
import { BLOCK_MB, LAMPORTS_PER_USD } from './lib/config'
import { DESTINATIONS, USAGE_PROFILES, blockPriceUsd, type Destination } from './lib/data'
import {
  burnerSigner, clearLocalSimulation, confirm, connection, escrowBackend, getBurner, isProgramDeployed, localBackend, programBackend,
  type Backend, type Receipt, type UserSigner, type VaultState,
} from './lib/backends'
import { programErrorKind, programErrorMessage } from './lib/program'
import { announce } from './lib/voice'

export type Screen = 'inicio' | 'destinos' | 'plan' | 'boveda' | 'esim' | 'viaje' | 'volver'
const SCREENS: Screen[] = ['inicio', 'destinos', 'plan', 'boveda', 'esim', 'viaje', 'volver']
const screenFromHash = (): Screen => {
  const h = (typeof location !== 'undefined' ? location.hash.replace(/^#\/?/, '') : '') as Screen
  return SCREENS.includes(h) ? h : 'inicio'
}
/** push = nueva entrada en el historial (el botón Atrás vuelve a la pantalla anterior). */
const setHash = (s: Screen, mode: 'push' | 'replace' = 'push') => {
  if (typeof location === 'undefined') return
  const next = '#' + s
  if (location.hash === next) return
  if (mode === 'push') history.pushState(null, '', next)
  else history.replaceState(null, '', next)
}

export type SignerMode = 'phantom' | 'demo' | 'local'
export type PauseReason = null | 'cap' | 'daily' | 'funds' | 'error'

export interface ESim { iccid: string; lpa: string; activated: boolean; country: string }

interface Ctx {
  screen: Screen; go: (s: Screen) => void
  dest: Destination; setDest: (d: Destination) => void
  signerMode: SignerMode | null; setSignerMode: (m: SignerMode | null) => void
  signer: UserSigner | null
  programDeployed: boolean | null
  backend: Backend | null
  vault: VaultState | null
  receipts: Receipt[]
  busy: string | null
  error: string | null; setError: (e: string | null) => void
  esim: ESim | null
  usedMB: number; prepaidMB: number
  profileId: string; setProfileId: (p: string) => void
  speed: number; setSpeed: (n: number) => void
  paused: PauseReason; charging: boolean
  blockLamports: number
  openVault: (depositUsd: number, capUsd: number, dailyUsd: number, mode: SignerMode) => Promise<boolean>
  activateEsim: () => Promise<void>
  raiseCap: (extraUsd: number) => Promise<void>
  topUp: (usdAmount: number) => Promise<void>
  withdraw: () => Promise<void>
  resetTrip: () => void
  startSampleTrip: () => Promise<void>
  refresh: () => Promise<void>
}

const AppCtx = createContext<Ctx | null>(null)
export const useApp = () => { const c = useContext(AppCtx); if (!c) throw new Error('no ctx'); return c }

const rnd = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('')

export function AppProvider({ children }: { children: ReactNode }) {
  const wallet = useWallet()
  const [screen, setScreen] = useState<Screen>(screenFromHash)
  const [dest, setDest] = useState<Destination>(DESTINATIONS[0])
  const [signerMode, setSignerMode] = useState<SignerMode | null>(null)
  const [programDeployed, setProgramDeployed] = useState<boolean | null>(null)
  const [backend, setBackend] = useState<Backend | null>(null)
  const [vault, setVault] = useState<VaultState | null>(null)
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [esim, setEsim] = useState<ESim | null>(null)
  const [usedMB, setUsedMB] = useState(0)
  const [prepaidMB, setPrepaidMB] = useState(0)
  const [profileId, setProfileId] = useState('browse')
  const [speed, setSpeed] = useState(30)
  const [paused, setPaused] = useState<PauseReason>(null)
  const [charging, setCharging] = useState(false)

  useEffect(() => { isProgramDeployed().then(setProgramDeployed) }, [])
  // Una recarga pierde el viaje en memoria: limpiar también el saldo simulado para no dejarlo huérfano.
  useEffect(() => { clearLocalSimulation() }, [])
  useEffect(() => {
    setHash(screenFromHash(), 'replace')
    const onNav = () => { setScreen(screenFromHash()); window.scrollTo({ top: 0 }) }
    window.addEventListener('popstate', onNav)
    window.addEventListener('hashchange', onNav)
    return () => { window.removeEventListener('popstate', onNav); window.removeEventListener('hashchange', onNav) }
  }, [])
  const go = useCallback((s: Screen) => { setHash(s); setScreen(s); window.scrollTo({ top: 0 }) }, [])
  // "Bienvenido de vuelta" solo tiene sentido después de un retiro
  const hasReturned = receipts.some((r) => r.kind === 'retiro')
  const shownScreen: Screen = screen === 'volver' && !hasReturned ? 'inicio' : screen
  useEffect(() => { if (shownScreen !== screen) setHash(shownScreen, 'replace') }, [shownScreen, screen])

  const signer: UserSigner | null = useMemo(() => {
    if (signerMode === 'phantom' && wallet.publicKey && wallet.sendTransaction) {
      const pk = wallet.publicKey
      return {
        publicKey: pk,
        label: wallet.wallet?.adapter.name ?? 'Wallet',
        async send(tx: Transaction, extra: Keypair[] = []) {
          const sig = await wallet.sendTransaction(tx, connection, { signers: extra })
          await confirm(sig)
          return sig
        },
      }
    }
    if (signerMode === 'demo') return burnerSigner(getBurner())
    return null
  }, [signerMode, wallet])

  const blockLamports = Math.round(blockPriceUsd(dest, BLOCK_MB) * LAMPORTS_PER_USD)

  const refresh = useCallback(async () => {
    if (!backend) return
    try { setVault(await backend.state()) } catch { /* red */ }
  }, [backend])

  const addReceipts = (r: Receipt[]) => setReceipts((old) => [...r.reverse(), ...old])

  const openVault: Ctx['openVault'] = async (depositUsd, capUsd, dailyUsd, mode) => {
    setError(null)
    let b: Backend
    if (mode === 'local') b = localBackend()
    else {
      const s = signer
      if (!s) { setError('err.connect'); return false }
      const deployed = await isProgramDeployed(); setProgramDeployed(deployed)
      b = deployed ? programBackend(s) : escrowBackend(s)
    }
    setBusy('busy.opening')
    try {
      const r = await b.open({ depositLamports: Math.round(depositUsd * LAMPORTS_PER_USD), capTotal: Math.round(capUsd * LAMPORTS_PER_USD), dailyCap: Math.round(dailyUsd * LAMPORTS_PER_USD) })
      addReceipts(r)
      setBackend(b)
      setVault(await b.state())
      setEsim({ iccid: '8959' + rnd(15), lpa: `LPA:1$smdp.megajusto.test$MJ-${rnd(4)}-${rnd(4)}-PRUEBA`, activated: false, country: dest.name })
      return true
    } catch (e) {
      setError(programErrorMessage(e)); return false
    } finally { setBusy(null) }
  }

  // ------- motor de micropagos -------
  const st = useRef({ usedMB, prepaidMB, charging, paused, vault, backend, blockLamports })
  useLayoutEffect(() => { st.current = { usedMB, prepaidMB, charging, paused, vault, backend, blockLamports } })

  /** Pausa + aviso de voz (solo al entrar en pausa). */
  const pauseWith = useCallback((p: Exclude<PauseReason, null | 'error'>) => {
    if (st.current.paused !== p) announce(p === 'cap' ? 'capReached' : p === 'daily' ? 'dailyReached' : 'noFunds')
    st.current = { ...st.current, paused: p }
    setPaused(p)
  }, [])

  const chargeBlocks = useCallback(async (wanted: number) => {
    const { backend: b, vault: v, blockLamports: bl } = st.current
    if (!b || !v || st.current.charging) return
    let blocks = wanted
    const roomTotal = v.capTotal - v.spentTotal
    const roomDaily = v.dailyCap ? v.dailyCap - v.spentToday : Infinity
    const roomFunds = v.availableLamports
    const fit = Math.floor(Math.min(roomTotal, roomDaily, roomFunds) / bl)
    if (fit < 1) {
      pauseWith(roomTotal < bl ? 'cap' : roomDaily < bl ? 'daily' : 'funds'); return
    }
    blocks = Math.min(blocks, fit)
    setCharging(true)
    try {
      const r = await b.charge(blocks * bl, blocks)
      addReceipts([r])
      setPrepaidMB((p) => p + blocks * BLOCK_MB)
      const after = await b.state()
      setVault(after)
      const crossed80 = v.capTotal > 0 && v.spentTotal < v.capTotal * 0.8 && after.spentTotal >= v.capTotal * 0.8
      announce(crossed80 ? 'cap80' : 'block')
    } catch (e) {
      // Se decide por el tipo del error (no por el texto), así funciona en cualquier idioma.
      const m = programErrorMessage(e)
      const kind = programErrorKind(e)
      if (kind === 'cap') pauseWith('cap')
      else if (kind === 'daily') pauseWith('daily')
      else if (kind === 'funds') pauseWith('funds')
      else { setPaused('error'); setError(m) }
    } finally { setCharging(false) }
  }, [pauseWith])

  const activateEsim = async () => {
    if (!esim) return
    setEsim({ ...esim, activated: true })
    setUsedMB(0); setPrepaidMB(0); setPaused(null)
    go('viaje')
    await chargeBlocks(1)
  }

  // Tick de consumo simulado: cada 500 ms
  useEffect(() => {
    if (!esim?.activated || screen === 'volver') return
    const id = setInterval(() => {
      const prof = USAGE_PROFILES.find((p) => p.id === profileId)!
      const s = st.current
      const perTick = (prof.mbPerMin / 60) * 0.5 * speed
      const left = s.prepaidMB - s.usedMB
      if (left <= 0 && s.paused) return
      if (perTick > 0) setUsedMB(Math.min(s.prepaidMB, s.usedMB + perTick))
      // Compra anticipada: cuando queda < 40% del bloque, compra lo necesario para ~4 s de uso
      if (!s.paused && !s.charging && left - perTick < BLOCK_MB * 0.4) {
        const need = Math.max(1, Math.ceil((perTick * 8 - Math.max(0, left)) / BLOCK_MB))
        if (perTick > 0) chargeBlocks(Math.min(need, 20))
      }
    }, 500)
    return () => clearInterval(id)
  }, [esim?.activated, screen, profileId, speed, chargeBlocks])

  const raiseCap = async (extraUsd: number) => {
    if (!backend || !vault) return
    setBusy('busy.auth'); setError(null)
    try {
      const extra = Math.round(extraUsd * LAMPORTS_PER_USD)
      const r = await backend.setCaps(vault.capTotal + extra, vault.dailyCap ? vault.dailyCap + extra : 0)
      addReceipts([r]); setVault(await backend.state()); setPaused(null)
    } catch (e) { setError(programErrorMessage(e)) } finally { setBusy(null) }
  }
  const topUp = async (usdAmount: number) => {
    if (!backend) return
    setBusy('busy.topup'); setError(null)
    try { const r = await backend.deposit(Math.round(usdAmount * LAMPORTS_PER_USD)); addReceipts([r]); setVault(await backend.state()); setPaused(null); announce('topup') }
    catch (e) { setError(programErrorMessage(e)) } finally { setBusy(null) }
  }
  const withdraw = async () => {
    if (!backend) return
    setBusy('busy.withdraw'); setError(null)
    try {
      setPaused(null)
      const r = await backend.withdrawAll(); addReceipts(r)
      setVault(await backend.state())
      setEsim((e) => (e ? { ...e, activated: false } : e))
      announce('refund')
      go('volver')
    } catch (e) { setError(programErrorMessage(e)) } finally { setBusy(null) }
  }
  /** Viaje de ejemplo en 1 clic: Brasil, simulación local, US$ 20 de saldo y tope de US$ 5. */
  const startSampleTrip = async () => {
    const br = DESTINATIONS.find((d) => d.code === 'BR') ?? DESTINATIONS[0]
    setDest(br); setSignerMode('local')
    const b = localBackend()
    setError(null); setBusy('busy.opening')
    try {
      const r = await b.open({ depositLamports: 20 * LAMPORTS_PER_USD, capTotal: 5 * LAMPORTS_PER_USD, dailyCap: 0 })
      setReceipts(r.reverse()); setBackend(b); setVault(await b.state())
      setEsim({ iccid: '8959' + rnd(15), lpa: `LPA:1$smdp.megajusto.test$MJ-${rnd(4)}-${rnd(4)}-PRUEBA`, activated: true, country: br.name })
      setUsedMB(0); setPrepaidMB(0); setPaused(null); setProfileId('social'); setSpeed(30)
      go('viaje')
    } catch (e) { setError(programErrorMessage(e)) } finally { setBusy(null) }
  }
  const resetTrip = () => { setBackend(null); setVault(null); setReceipts([]); setEsim(null); setUsedMB(0); setPrepaidMB(0); setPaused(null); go('inicio') }

  const value: Ctx = {
    screen: shownScreen, go, dest, setDest, signerMode, setSignerMode, signer, programDeployed, backend, vault, receipts, busy, error, setError, esim,
    usedMB, prepaidMB, profileId, setProfileId, speed, setSpeed, paused, charging, blockLamports,
    openVault, activateEsim, raiseCap, topUp, withdraw, resetTrip, refresh, startSampleTrip,
  }
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}
