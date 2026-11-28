// Cliente mínimo (sin IDL) para el programa Anchor `megajusto_vault`.
// Discriminadores = sha256("global:<ix>")[0..8] y sha256("account:Vault")[0..8].
import { PublicKey, SystemProgram, TransactionInstruction } from '@solana/web3.js'
import { Buffer } from 'buffer'
import { PROGRAM_ID } from './config'
import { L } from '../i18n'

const D = {
  initialize: [175, 175, 109, 31, 13, 152, 155, 237],
  deposit: [242, 35, 198, 137, 82, 225, 242, 182],
  setCaps: [173, 204, 47, 125, 102, 192, 240, 161],
  setChargeAuthority: [180, 229, 34, 129, 130, 140, 230, 45],
  charge: [26, 55, 197, 209, 93, 77, 242, 15],
  withdraw: [183, 18, 70, 156, 148, 109, 161, 34],
  closeVault: [141, 103, 17, 126, 72, 75, 29, 29],
  vaultAccount: [211, 8, 232, 43, 2, 152, 117, 119],
}

const u64 = (n: bigint | number) => { const b = Buffer.alloc(8); new DataView(b.buffer, b.byteOffset, 8).setBigUint64(0, BigInt(n), true); return b }
const u32 = (n: number) => { const b = Buffer.alloc(4); b.writeUInt32LE(n, 0); return b }
const data = (disc: number[], ...parts: Buffer[]) => Buffer.concat([Buffer.from(disc), ...parts])

export const vaultPda = (user: PublicKey) =>
  PublicKey.findProgramAddressSync([Buffer.from('vault'), user.toBuffer()], PROGRAM_ID)[0]

const ix = (keys: { pubkey: PublicKey; isSigner: boolean; isWritable: boolean }[], d: Buffer) =>
  new TransactionInstruction({ programId: PROGRAM_ID, keys, data: d })

export function ixInitialize(user: PublicKey, treasury: PublicKey, capTotal: number, dailyCap: number, chargeAuthority: PublicKey) {
  return ix(
    [
      { pubkey: user, isSigner: true, isWritable: true },
      { pubkey: vaultPda(user), isSigner: false, isWritable: true },
      { pubkey: treasury, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data(D.initialize, u64(capTotal), u64(dailyCap), chargeAuthority.toBuffer()),
  )
}
export function ixDeposit(user: PublicKey, amount: number) {
  return ix(
    [
      { pubkey: user, isSigner: true, isWritable: true },
      { pubkey: vaultPda(user), isSigner: false, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data(D.deposit, u64(amount)),
  )
}
const userOnly = (user: PublicKey) => [
  { pubkey: user, isSigner: true, isWritable: true },
  { pubkey: vaultPda(user), isSigner: false, isWritable: true },
]
export const ixSetCaps = (user: PublicKey, capTotal: number, dailyCap: number) => ix(userOnly(user), data(D.setCaps, u64(capTotal), u64(dailyCap)))
export const ixSetChargeAuthority = (user: PublicKey, auth: PublicKey) => ix(userOnly(user), data(D.setChargeAuthority, auth.toBuffer()))
export const ixWithdraw = (user: PublicKey, amount: number) => ix(userOnly(user), data(D.withdraw, u64(amount)))
export const ixCloseVault = (user: PublicKey) => ix(userOnly(user), data(D.closeVault))
export function ixCharge(chargeAuthority: PublicKey, user: PublicKey, treasury: PublicKey, amount: number, blocks: number, mbPerBlock: number) {
  return ix(
    [
      { pubkey: chargeAuthority, isSigner: true, isWritable: false },
      { pubkey: vaultPda(user), isSigner: false, isWritable: true },
      { pubkey: treasury, isSigner: false, isWritable: true },
    ],
    data(D.charge, u64(amount), u32(blocks), u32(mbPerBlock)),
  )
}

export interface VaultAccount {
  user: PublicKey
  chargeAuthority: PublicKey
  treasury: PublicKey
  capTotal: number
  dailyCap: number
  spentTotal: number
  spentToday: number
  dayIndex: number
  blocksCharged: number
}

export function decodeVault(buf: Uint8Array): VaultAccount | null {
  const b = Buffer.from(buf)
  if (b.length < 8 + 96 + 48 || !D.vaultAccount.every((x, i) => b[i] === x)) return null
  let o = 8
  const pk = () => { const p = new PublicKey(b.subarray(o, o + 32)); o += 32; return p }
  const n = () => { const v = Number(new DataView(b.buffer, b.byteOffset + o, 8).getBigUint64(0, true)); o += 8; return v }
  const user = pk(), chargeAuthority = pk(), treasury = pk()
  const capTotal = n(), dailyCap = n(), spentTotal = n(), spentToday = n()
  const dayIndex = Number(new DataView(b.buffer, b.byteOffset + o, 8).getBigInt64(0, true)); o += 8
  const blocksCharged = n()
  return { user, chargeAuthority, treasury, capTotal, dailyCap, spentTotal, spentToday, dayIndex, blocksCharged }
}

/** Tipo de error de cobro, independiente del idioma (códigos Anchor 6000+ y errores de saldo). */
export type ChargeErrorKind = 'cap' | 'daily' | 'funds'
export function programErrorKind(e: unknown): ChargeErrorKind | null {
  const s = String((e as { message?: string })?.message ?? e)
  if (s.includes('0x1771')) return 'cap'
  if (s.includes('0x1772')) return 'daily'
  if (s.includes('0x1773') || /insufficient (funds|lamports)/i.test(s) || /0x1\b/.test(s)) return 'funds'
  return null
}

/** Traduce errores del programa (códigos Anchor 6000+) a mensajes en español. */
export function programErrorMessage(e: unknown): string {
  const s = String((e as { message?: string })?.message ?? e)
  const map: Record<string, string> = {
    '0x1770': L('Monto inválido', 'Invalid amount'),
    '0x1771': L('Se alcanzó el tope total del viaje', 'Total trip cap reached'),
    '0x1772': L('Se alcanzó el tope diario', 'Daily cap reached'),
    '0x1773': L('Saldo insuficiente en la bóveda', 'Insufficient balance in the vault'),
    '0x1774': L('El tope no puede ser menor a lo ya gastado', 'The cap cannot be lower than what was already spent'),
    '0x1775': L('Llave de cobro no autorizada', 'Charging key not authorized'),
  }
  for (const k of Object.keys(map)) if (s.includes(k)) return map[k]
  if (/User rejected/i.test(s)) return L('Firma cancelada en la wallet', 'Signature cancelled in the wallet')
  if (/insufficient (funds|lamports)/i.test(s) || /0x1\b/.test(s)) return L('Saldo insuficiente en la wallet (SOL de prueba)', 'Insufficient balance in the wallet (test SOL)')
  return s.length > 180 ? s.slice(0, 180) + '…' : s
}
