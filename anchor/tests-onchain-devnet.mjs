// Pruebas on-chain del programa contra Solana devnet.
// Financia las wallets de prueba desde la wallet de despliegue (sin airdrop).
import { readFileSync } from 'fs'
import { createRequire } from 'module'
import { createHash } from 'crypto'
import { homedir } from 'os'
const require = createRequire(import.meta.url + '/../../app/')
const { Connection, Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction, LAMPORTS_PER_SOL } = require('@solana/web3.js')

const RPC = process.env.RPC || 'https://api.devnet.solana.com'
const PID = new PublicKey('CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv')
const c = new Connection(RPC, 'confirmed')
const deployer = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(homedir() + '/.config/solana/id.json', 'utf8'))))

const disc = (n) => createHash('sha256').update('global:' + n).digest().subarray(0, 8)
const u64 = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b }
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b }
const user = Keypair.generate(), session = Keypair.generate(), attacker = Keypair.generate(), treasury = Keypair.generate()
const vault = PublicKey.findProgramAddressSync([Buffer.from('vault'), user.publicKey.toBuffer()], PID)[0]
const ix = (keys, data) => new TransactionInstruction({ programId: PID, keys, data })

async function send(ixs, signers) {
  const { blockhash, lastValidBlockHeight } = await c.getLatestBlockhash('confirmed')
  const tx = new Transaction({ blockhash, lastValidBlockHeight, feePayer: signers[0].publicKey }).add(...ixs)
  tx.sign(...signers)
  const s = await c.sendRawTransaction(tx.serialize(), { skipPreflight: false })
  const r = await c.confirmTransaction({ signature: s, blockhash, lastValidBlockHeight }, 'confirmed')
  if (r.value.err) throw new Error(JSON.stringify(r.value.err))
  return s
}

async function fund(to, sol) {
  const sig = await send([SystemProgram.transfer({ fromPubkey: deployer.publicKey, toPubkey: to, lamports: Math.round(sol * LAMPORTS_PER_SOL) })], [deployer])
  console.log('funded', to.toBase58(), sol, 'SOL', sig)
}

const charge = (signer, amount) => ix(
  [{ pubkey: signer.publicKey, isSigner: true, isWritable: false }, { pubkey: vault, isSigner: false, isWritable: true }, { pubkey: treasury.publicKey, isSigner: false, isWritable: true }],
  Buffer.concat([disc('charge'), u64(amount), u32(1), u32(50)]),
)

let pass = 0, fail = 0
const ok = (cond, msg) => { cond ? pass++ : fail++; console.log(cond ? '✅' : '❌', msg) }
const expectErr = async (p, msg) => {
  try { await p; ok(false, msg + ' (no falló)') }
  catch (e) { ok(true, msg + ' → ' + String(e.message).slice(0, 100)) }
}

console.log('RPC', RPC)
console.log('deployer', deployer.publicKey.toBase58(), 'balance', await c.getBalance(deployer.publicKey))
await fund(user.publicKey, 0.05)
await fund(session.publicKey, 0.02)
await fund(attacker.publicKey, 0.01)
await fund(treasury.publicKey, 0.01)

const CAP = 300_000, DAILY = 200_000
await send([
  ix([
    { pubkey: user.publicKey, isSigner: true, isWritable: true },
    { pubkey: vault, isSigner: false, isWritable: true },
    { pubkey: treasury.publicKey, isSigner: false, isWritable: false },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
  ], Buffer.concat([disc('initialize'), u64(CAP), u64(DAILY), session.publicKey.toBuffer()])),
  ix([
    { pubkey: user.publicKey, isSigner: true, isWritable: true },
    { pubkey: vault, isSigner: false, isWritable: true },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
  ], Buffer.concat([disc('deposit'), u64(1_000_000)])),
], [user])
ok(true, 'initialize + deposit')

const t0 = await c.getBalance(treasury.publicKey)
await send([charge(session, 150_000)], [session])
ok((await c.getBalance(treasury.publicKey)) - t0 === 150_000, 'cobro autorizado llega a la tesorería')

await expectErr(send([charge(attacker, 10_000)], [attacker]), 'cobro con llave NO autorizada es rechazado')
await expectErr(send([charge(session, 100_000)], [session]), 'cobro que supera el tope DIARIO es rechazado')

await send([ix([
  { pubkey: user.publicKey, isSigner: true, isWritable: true },
  { pubkey: vault, isSigner: false, isWritable: true },
], Buffer.concat([disc('set_caps'), u64(CAP), u64(0)]))], [user])

await expectErr(send([charge(session, 200_000)], [session]), 'cobro que supera el tope TOTAL es rechazado')
await expectErr(send([ix([
  { pubkey: attacker.publicKey, isSigner: true, isWritable: true },
  { pubkey: vault, isSigner: false, isWritable: true },
], Buffer.concat([disc('withdraw'), u64(1000)]))], [attacker]), 'un tercero NO puede retirar de la bóveda')

const u0 = await c.getBalance(user.publicKey)
await send([ix([
  { pubkey: user.publicKey, isSigner: true, isWritable: true },
  { pubkey: vault, isSigner: false, isWritable: true },
], Buffer.concat([disc('withdraw'), u64(500_000)]))], [user])
const u1 = await c.getBalance(user.publicKey)
ok(u1 - u0 === 500_000 - 5000, `retiro parcial devuelve el monto (delta ${u1 - u0})`)

await send([ix([
  { pubkey: user.publicKey, isSigner: true, isWritable: true },
  { pubkey: vault, isSigner: false, isWritable: true },
], disc('close_vault'))], [user])
ok((await c.getAccountInfo(vault)) === null, 'close_vault cierra la bóveda y devuelve todo')

console.log('\n' + pass + ' OK, ' + fail + ' fallas')
console.log('deployer remaining', (await c.getBalance(deployer.publicKey)) / LAMPORTS_PER_SOL, 'SOL')
process.exit(fail ? 1 : 0)
