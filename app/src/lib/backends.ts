import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, type TransactionInstruction } from '@solana/web3.js'
import { Buffer } from 'buffer'
import { BLOCK_MB, PROGRAM_ID, RPC_URL, SESSION_FEE_BUDGET_LAMPORTS, TREASURY } from './config'
import { decodeVault, ixCharge, ixCloseVault, ixDeposit, ixInitialize, ixSetCaps, ixSetChargeAuthority, kindError, programErrorKind, programErrorMessage, vaultPda } from './program'

export const connection = new Connection(RPC_URL, 'confirmed')

export type BackendKind = 'program' | 'escrow' | 'local'
export type ReceiptKind = 'apertura' | 'deposito' | 'cobro' | 'tope' | 'retiro'

export interface Receipt {
  id: string
  sig: string | null
  kind: ReceiptKind
  /** Clave i18n (ver src/i18n/dict.ts) */
  label: string
  lamports: number
  blocks?: number
  mb?: number
  time: number
  simulated: boolean
  /** Devolución del fondo para comisiones de red (no es saldo del viaje) */
  feeRefund?: boolean
}

export interface VaultState {
  availableLamports: number
  capTotal: number
  dailyCap: number
  spentTotal: number
  spentToday: number
  blocksCharged: number
  vaultAddress: string | null
}

/** Quien firma como viajero: Phantom (wallet adapter) o una wallet "burner" del modo demo. */
export interface UserSigner {
  publicKey: PublicKey
  label: string
  send(tx: Transaction, extraSigners?: Keypair[]): Promise<string>
}

export async function confirm(sig: string) {
  const bh = await connection.getLatestBlockhash('confirmed')
  const r = await connection.confirmTransaction({ signature: sig, ...bh }, 'confirmed')
  if (r.value.err) throw new Error('err.txFailed')
}

export async function sendWithKeypairs(ixs: TransactionInstruction[], feePayer: Keypair, extra: Keypair[] = []) {
  const tx = new Transaction().add(...ixs)
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed')
  tx.recentBlockhash = blockhash
  tx.feePayer = feePayer.publicKey
  tx.sign(feePayer, ...extra)
  const sig = await connection.sendRawTransaction(tx.serialize())
  const r = await connection.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight }, 'confirmed')
  if (r.value.err) throw new Error('err.txFailed')
  return sig
}

export function burnerSigner(kp: Keypair): UserSigner {
  return {
    publicKey: kp.publicKey,
    label: 'Wallet demo (burner)',
    async send(tx, extra = []) {
      return sendWithKeypairs(tx.instructions, kp, extra)
    },
  }
}

// ---------- llaves guardadas en el navegador (solo prototipo) ----------
function loadKeypair(key: string): Keypair {
  const raw = localStorage.getItem(key)
  if (raw) {
    try { return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(raw))) } catch { /* regenerar */ }
  }
  const kp = Keypair.generate()
  localStorage.setItem(key, JSON.stringify(Array.from(kp.secretKey)))
  return kp
}
export const getBurner = () => loadKeypair('mj_burner')
/** Llave de sesión = "backend del revendedor" en este prototipo. Firma los micropagos automáticos. */
export const getSessionKey = () => loadKeypair('mj_session')

export async function isProgramDeployed(): Promise<boolean> {
  try {
    const info = await connection.getAccountInfo(PROGRAM_ID)
    return !!info?.executable
  } catch { return false }
}

export async function solBalance(pk: PublicKey) {
  return connection.getBalance(pk, 'confirmed')
}

/** Intenta pedir SOL de prueba. En devnet público el faucet RPC está cerrado (HTTP 410). */
export async function tryAirdrop(pk: PublicKey, sol = 1): Promise<{ ok: boolean; msg: string; vars?: Record<string, string | number> }> {
  try {
    const sig = await connection.requestAirdrop(pk, sol * LAMPORTS_PER_SOL)
    await confirm(sig)
    return { ok: true, msg: 'ok.airdrop', vars: { sol } }
  } catch (e) {
    const s = String((e as Error)?.message ?? e)
    if (s.includes('410') || /faucet is closed/i.test(s)) return { ok: false, msg: 'err.faucetClosed' }
    if (/429|rate/i.test(s)) return { ok: false, msg: 'err.rateLimit' }
    return { ok: false, msg: 'err.airdrop', vars: { msg: s.slice(0, 120) } }
  }
}

const rid = () => Math.random().toString(36).slice(2, 10)
const fakeSig = () => Array.from({ length: 64 }, () => '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'[Math.floor(Math.random() * 58)]).join('')

export interface OpenParams { depositLamports: number; capTotal: number; dailyCap: number }

export interface Backend {
  kind: BackendKind
  open(p: OpenParams): Promise<Receipt[]>
  charge(lamports: number, blocks: number): Promise<Receipt>
  setCaps(capTotal: number, dailyCap: number): Promise<Receipt>
  deposit(lamports: number): Promise<Receipt>
  withdrawAll(): Promise<Receipt[]>
  state(): Promise<VaultState>
}

/** Top-up de la tesorería si aún no existe (una cuenta nueva necesita el mínimo de renta). */
async function treasuryTopUpIx(payer: PublicKey): Promise<TransactionInstruction[]> {
  const bal = await connection.getBalance(TREASURY)
  const min = await connection.getMinimumBalanceForRentExemption(0)
  return bal >= min ? [] : [SystemProgram.transfer({ fromPubkey: payer, toPubkey: TREASURY, lamports: min - bal + 1000 })]
}

async function sessionFeeIx(payer: PublicKey, session: PublicKey): Promise<TransactionInstruction[]> {
  const bal = await connection.getBalance(session)
  return bal >= SESSION_FEE_BUDGET_LAMPORTS / 2 ? [] : [SystemProgram.transfer({ fromPubkey: payer, toPubkey: session, lamports: SESSION_FEE_BUDGET_LAMPORTS - bal })]
}

async function refundSession(session: Keypair, to: PublicKey): Promise<Receipt | null> {
  const bal = await connection.getBalance(session.publicKey)
  const fee = 5000
  if (bal <= fee) return null
  const sig = await sendWithKeypairs([SystemProgram.transfer({ fromPubkey: session.publicKey, toPubkey: to, lamports: bal - fee })], session)
  return { id: rid(), sig, kind: 'retiro', label: 'rc.withdraw.fee', lamports: bal - fee, time: Date.now(), simulated: false, feeRefund: true }
}

// =============== 1) Programa Anchor real ===============
export function programBackend(user: UserSigner): Backend {
  const session = getSessionKey()
  const vault = vaultPda(user.publicKey)
  const wrap = async <T,>(f: () => Promise<T>) => { try { return await f() } catch (e) { throw kindError(programErrorMessage(e), programErrorKind(e)) } }
  return {
    kind: 'program',
    open: (p) => wrap(async () => {
      const existing = await connection.getAccountInfo(vault)
      const ixs: TransactionInstruction[] = [...(await treasuryTopUpIx(user.publicKey)), ...(await sessionFeeIx(user.publicKey, session.publicKey))]
      if (existing) {
        const v = decodeVault(existing.data)
        ixs.push(ixSetChargeAuthority(user.publicKey, session.publicKey))
        ixs.push(ixSetCaps(user.publicKey, Math.max(p.capTotal + (v?.spentTotal ?? 0), v?.spentTotal ?? 0), p.dailyCap))
      } else {
        ixs.push(ixInitialize(user.publicKey, TREASURY, p.capTotal, p.dailyCap, session.publicKey))
      }
      if (p.depositLamports > 0) ixs.push(ixDeposit(user.publicKey, p.depositLamports))
      const sig = await user.send(new Transaction().add(...ixs))
      return [{ id: rid(), sig, kind: 'apertura', label: existing ? 'rc.open.reopened' : 'rc.open.created', lamports: p.depositLamports, time: Date.now(), simulated: false }]
    }),
    charge: (lamports, blocks) => wrap(async () => {
      const sig = await sendWithKeypairs([ixCharge(session.publicKey, user.publicKey, TREASURY, lamports, blocks, BLOCK_MB)], session)
      return { id: rid(), sig, kind: 'cobro', label: 'rc.charge', lamports, blocks, mb: blocks * BLOCK_MB, time: Date.now(), simulated: false }
    }),
    setCaps: (capTotal, dailyCap) => wrap(async () => {
      const sig = await user.send(new Transaction().add(ixSetCaps(user.publicKey, capTotal, dailyCap)))
      return { id: rid(), sig, kind: 'tope', label: 'rc.cap', lamports: 0, time: Date.now(), simulated: false }
    }),
    deposit: (lamports) => wrap(async () => {
      const sig = await user.send(new Transaction().add(ixDeposit(user.publicKey, lamports)))
      return { id: rid(), sig, kind: 'deposito', label: 'rc.deposit', lamports, time: Date.now(), simulated: false }
    }),
    withdrawAll: () => wrap(async () => {
      const st = await this_state()
      const sig = await user.send(new Transaction().add(ixCloseVault(user.publicKey)))
      const out: Receipt[] = [{ id: rid(), sig, kind: 'retiro', label: 'rc.withdraw.close', lamports: st.availableLamports, time: Date.now(), simulated: false }]
      try { const r = await refundSession(session, user.publicKey); if (r) out.push(r) } catch { /* no crítico */ }
      return out
    }),
    state: () => this_state(),
  }
  async function this_state(): Promise<VaultState> {
    const info = await connection.getAccountInfo(vault, 'confirmed')
    if (!info) return { availableLamports: 0, capTotal: 0, dailyCap: 0, spentTotal: 0, spentToday: 0, blocksCharged: 0, vaultAddress: vault.toBase58() }
    const v = decodeVault(info.data)!
    const rent = await connection.getMinimumBalanceForRentExemption(info.data.length)
    return { availableLamports: info.lamports - rent, capTotal: v.capTotal, dailyCap: v.dailyCap, spentTotal: v.spentTotal, spentToday: v.spentToday, blocksCharged: v.blocksCharged, vaultAddress: vault.toBase58() }
  }
}

// =============== Estado de topes en cliente (escrow y local) ===============
function clientCaps(storeKey: string) {
  const def = { capTotal: 0, dailyCap: 0, spentTotal: 0, spentToday: 0, blocksCharged: 0, day: 0, balance: 0 }
  const load = () => ({ ...def, ...(JSON.parse(localStorage.getItem(storeKey) || '{}')) }) as typeof def
  const save = (s: typeof def) => localStorage.setItem(storeKey, JSON.stringify(s))
  const today = () => Math.floor(Date.now() / 86_400_000)
  return {
    load, save,
    reset: () => save({ ...def }),
    check(lamports: number) {
      const s = load()
      if (s.day !== today()) { s.day = today(); s.spentToday = 0 }
      if (s.spentTotal + lamports > s.capTotal) throw kindError('err.capTotal', 'cap')
      if (s.dailyCap && s.spentToday + lamports > s.dailyCap) throw kindError('err.capDaily', 'daily')
      if (lamports > s.balance) throw kindError('err.vaultFunds', 'funds')
      return s
    },
  }
}

// =============== 2) Fallback: transferencias reales + escrow simulado ===============
// El saldo vive en la llave de sesión (escrow custodiado por la app); los topes se validan en el cliente.
export function escrowBackend(user: UserSigner): Backend {
  const session = getSessionKey()
  const caps = clientCaps('mj_escrow_' + user.publicKey.toBase58())
  return {
    kind: 'escrow',
    async open(p) {
      const s = caps.load()
      s.capTotal = s.spentTotal + p.capTotal; s.dailyCap = p.dailyCap
      const ixs = [...(await treasuryTopUpIx(user.publicKey)), SystemProgram.transfer({ fromPubkey: user.publicKey, toPubkey: session.publicKey, lamports: p.depositLamports + SESSION_FEE_BUDGET_LAMPORTS })]
      const sig = await user.send(new Transaction().add(...ixs)).catch((e) => { throw kindError(programErrorMessage(e), programErrorKind(e)) })
      s.balance += p.depositLamports; caps.save(s)
      return [{ id: rid(), sig, kind: 'apertura', label: 'rc.open.escrow', lamports: p.depositLamports, time: Date.now(), simulated: false }]
    },
    async charge(lamports, blocks) {
      const s = caps.check(lamports)
      const sig = await sendWithKeypairs([SystemProgram.transfer({ fromPubkey: session.publicKey, toPubkey: TREASURY, lamports })], session)
      s.spentTotal += lamports; s.spentToday += lamports; s.balance -= lamports; s.blocksCharged += blocks; caps.save(s)
      return { id: rid(), sig, kind: 'cobro', label: 'rc.charge', lamports, blocks, mb: blocks * BLOCK_MB, time: Date.now(), simulated: false }
    },
    async setCaps(capTotal, dailyCap) {
      const s = caps.load(); s.capTotal = capTotal; s.dailyCap = dailyCap; caps.save(s)
      return { id: rid(), sig: null, kind: 'tope', label: 'rc.cap.app', lamports: 0, time: Date.now(), simulated: true }
    },
    async deposit(lamports) {
      const sig = await user.send(new Transaction().add(SystemProgram.transfer({ fromPubkey: user.publicKey, toPubkey: session.publicKey, lamports })))
      const s = caps.load(); s.balance += lamports; caps.save(s)
      return { id: rid(), sig, kind: 'deposito', label: 'rc.deposit.escrow', lamports, time: Date.now(), simulated: false }
    },
    async withdrawAll() {
      const s = caps.load()
      const r = await refundSession(session, user.publicKey)
      const amount = s.balance
      caps.reset()
      return [{ ...(r ?? { id: rid(), sig: null, time: Date.now(), simulated: true, lamports: 0, kind: 'retiro' as const, label: '' }), lamports: amount, label: 'rc.withdraw.escrow', feeRefund: false }]
    },
    async state() {
      const s = caps.load()
      return { availableLamports: s.balance, capTotal: s.capTotal, dailyCap: s.dailyCap, spentTotal: s.spentTotal, spentToday: s.spentToday, blocksCharged: s.blocksCharged, vaultAddress: session.publicKey.toBase58() }
    },
  }
}

// =============== 3) Simulación local (sin blockchain) ===============
/** Borra el estado de una simulación previa (el estado de la UI no sobrevive a una recarga). */
export const clearLocalSimulation = () => { try { localStorage.removeItem('mj_local') } catch { /* sin storage */ } }

export function localBackend(): Backend {
  const caps = clientCaps('mj_local')
  const delay = () => new Promise((r) => setTimeout(r, 350))
  return {
    kind: 'local',
    async open(p) {
      await delay()
      // Cada simulación empieza de cero: no arrastra saldo de una sesión anterior.
      caps.reset()
      const s = caps.load(); s.capTotal = p.capTotal; s.dailyCap = p.dailyCap; s.balance = p.depositLamports; caps.save(s)
      return [{ id: rid(), sig: fakeSig(), kind: 'apertura', label: 'rc.open.local', lamports: p.depositLamports, time: Date.now(), simulated: true }]
    },
    async charge(lamports, blocks) {
      await delay()
      const s = caps.check(lamports)
      s.spentTotal += lamports; s.spentToday += lamports; s.balance -= lamports; s.blocksCharged += blocks; caps.save(s)
      return { id: rid(), sig: fakeSig(), kind: 'cobro', label: 'rc.charge', lamports, blocks, mb: blocks * BLOCK_MB, time: Date.now(), simulated: true }
    },
    async setCaps(capTotal, dailyCap) {
      await delay(); const s = caps.load(); s.capTotal = capTotal; s.dailyCap = dailyCap; caps.save(s)
      return { id: rid(), sig: fakeSig(), kind: 'tope', label: 'rc.cap.local', lamports: 0, time: Date.now(), simulated: true }
    },
    async deposit(lamports) {
      await delay(); const s = caps.load(); s.balance += lamports; caps.save(s)
      return { id: rid(), sig: fakeSig(), kind: 'deposito', label: 'rc.deposit', lamports, time: Date.now(), simulated: true }
    },
    async withdrawAll() {
      await delay(); const a = caps.load().balance; caps.reset()
      return [{ id: rid(), sig: fakeSig(), kind: 'retiro', label: 'rc.withdraw.local', lamports: a, time: Date.now(), simulated: true }]
    },
    async state() {
      const s = caps.load()
      return { availableLamports: s.balance, capTotal: s.capTotal, dailyCap: s.dailyCap, spentTotal: s.spentTotal, spentToday: s.spentToday, blocksCharged: s.blocksCharged, vaultAddress: null }
    },
  }
}

export const isBase58Sig = (s: string | null) => !!s && /^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(s)
export { Buffer }
