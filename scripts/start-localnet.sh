#!/usr/bin/env bash
# Levanta un validador local con el programa ya cargado + la app apuntando a localnet.
set -e
cd "$(dirname "$0")/.."
source scripts/env.sh
[ -f anchor/target/deploy/megajusto_vault.so ] || (cd anchor && anchor build --no-idl)
pkill -f solana-test-validator 2>/dev/null || true
nohup solana-test-validator --ledger .ledger-local --reset --quiet \
  --bpf-program CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv anchor/target/deploy/megajusto_vault.so > /tmp/validator.log 2>&1 &
sleep 8
solana -u localhost program show CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv | head -3
cd app && VITE_CLUSTER=localnet npx vite --port 5174 --bypass-lock
