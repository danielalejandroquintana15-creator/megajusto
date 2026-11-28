// Pruebas on-chain del programa contra un validador local (solana-test-validator).
// Uso: node anchor/tests-onchain.mjs  (requiere validador en 127.0.0.1:8899 con el programa cargado)
import { createRequire } from 'module'
const require = createRequire(import.meta.url + '/../../app/')
const { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, LAMPORTS_PER_SOL } = require('@solana/web3.js')
const { createHash } = await import('crypto')
const RPC = process.env.RPC || 'http://127.0.0.1:8899'
const PID = new PublicKey('CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv')
const c = new Connection(RPC, 'confirmed')
const disc = (n) => createHash('sha256').update('global:' + n).digest().subarray(0, 8)
const u64 = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b }
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b }
const user = Keypair.generate(), session = Keypair.generate(), attacker = Keypair.generate(), treasury = Keypair.generate()
const vault = PublicKey.findProgramAddressSync([Buffer.from('vault'), user.publicKey.toBuffer()], PID)[0]
const ix = (keys, data) => new TransactionInstruction({ programId: PID, keys, data })
const send = async (ixs, signers) => { const tx = new Transaction().add(...ixs); return c.sendTransaction(tx, signers).then(async (s) => { await c.confirmTransaction(s, 'confirmed'); const st = await c.getSignatureStatus(s); if (st.value?.err) throw new Error(JSON.stringify(st.value.err)); return s }) }
const charge = (signer, amount) => ix([{ pubkey: signer.publicKey, isSigner: true, isWritable: false }, { pubkey: vault, isSigner: false, isWritable: true }, { pubkey: treasury.publicKey, isSigner: false, isWritable: true }], Buffer.concat([disc('charge'), u64(amount), u32(1), u32(50)]))
let pass = 0, fail = 0
const ok = (cond, msg) => { cond ? pass++ : fail++; console.log(cond ? '✅' : '❌', msg) }
const expectErr = async (p, code, msg) => { try { await p; ok(false, msg + ' (no falló)') } catch (e) { ok(String(e.message ?? e).includes(code) || String(e.logs ?? '').includes(code), msg + ' → ' + String(e.message).slice(0, 90)) } }

for (const k of [user, session, attacker]) await c.confirmTransaction(await c.requestAirdrop(k.publicKey, 2 * LAMPORTS_PER_SOL), 'confirmed')
await send([SystemProgram.transfer({ fromPubkey: user.publicKey, toPubkey: treasury.publicKey, lamports: 1_000_000 })], [user])
const CAP = 300_000, DAILY = 200_000
await send([
  ix([{ pubkey: user.publicKey, isSigner: true, isWritable: true }, { pubkey: vault, isSigner: false, isWritable: true }, { pubkey: treasury.publicKey, isSigner: false, isWritable: false }, { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }], Buffer.concat([disc('initialize'), u64(CAP), u64(DAILY), session.publicKey.toBuffer()])),
  ix([{ pubkey: user.publicKey, isSigner: true, isWritable: true }, { pubkey: vault, isSigner: false, isWritable: true }, { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }], Buffer.concat([disc('deposit'), u64(1_000_000)])),
], [user])
ok(true, 'initialize + deposit')
const t0 = await c.getBalance(treasury.publicKey)
await send([charge(session, 150_000)], [session]); ok((await c.getBalance(treasury.publicKey)) - t0 === 150_000, 'cobro autorizado llega a la tesorería')
await expectErr(send([charge(attacker, 10_000)], [attacker]), '0x1775', 'cobro con llave NO autorizada es rechazado')
await expectErr(send([charge(session, 100_000)], [session]), '0x1772', 'cobro que supera el tope DIARIO es rechazado')
await send([ix([{ pubkey: user.publicKey, isSigner: true, isWritable: true }, { pubkey: vault, isSigner: false, isWritable: true }], Buffer.concat([disc('set_caps'), u64(CAP), u64(0)]))], [user])
await expectErr(send([charge(session, 200_000)], [session]), '0x1771', 'cobro que supera el tope TOTAL es rechazado')
await expectErr(send([ix([{ pubkey: attacker.publicKey, isSigner: true, isWritable: true }, { pubkey: vault, isSigner: false, isWritable: true }], Buffer.concat([disc('withdraw'), u64(1000)]))], [attacker]), 'Error', 'un tercero NO puede retirar de la bóveda')
const u0 = await c.getBalance(user.publicKey)
await send([ix([{ pubkey: user.publicKey, isSigner: true, isWritable: true }, { pubkey: vault, isSigner: false, isWritable: true }], Buffer.concat([disc('withdraw'), u64(500_000)]))], [user])
ok((await c.getBalance(user.publicKey)) - u0 === 500_000 - 5000, 'retiro parcial devuelve el monto (menos comisión)')
await send([ix([{ pubkey: user.publicKey, isSigner: true, isWritable: true }, { pubkey: vault, isSigner: false, isWritable: true }], disc('close_vault'))], [user])
ok((await c.getAccountInfo(vault)) === null, 'close_vault cierra la bóveda y devuelve todo')
console.log(`\n${pass} OK, ${fail} fallas`)
process.exit(fail ? 1 : 0)
