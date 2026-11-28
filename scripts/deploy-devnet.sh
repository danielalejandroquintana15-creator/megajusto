#!/usr/bin/env bash
# Despliega el programa en Solana devnet.
# Requisito: ~3 SOL de devnet en la wallet de despliegue (faucet.solana.com, el faucet RPC está cerrado).
set -e
cd "$(dirname "$0")/.."
source scripts/env.sh
solana config set --url devnet >/dev/null
DEPLOYER=$(solana address)
echo "Wallet de despliegue: $DEPLOYER  saldo: $(solana balance)"
mkdir -p anchor/target/deploy
cp anchor-keys/megajusto_vault-keypair.json anchor/target/deploy/
[ -f anchor/target/deploy/megajusto_vault.so ] || (cd anchor && anchor build --no-idl)
solana program deploy anchor/target/deploy/megajusto_vault.so \
  --program-id anchor-keys/megajusto_vault-keypair.json --use-rpc
# La tesorería necesita el mínimo de renta para recibir micropagos (la app también lo cubre si falta).
solana transfer --allow-unfunded-recipient J7mSwyU233XbrofcPXcd46Fj5U4UuAz2va42htAZXyoe 0.01 || true
solana program show CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv
