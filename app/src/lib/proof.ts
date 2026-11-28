// Transacciones reales del mismo flujo, ejecutadas por el programa desplegado en devnet
// (las mismas que lista el README). Se muestran como prueba cuando la sesión es una simulación local.
export const DEVNET_PROGRAM = 'CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv'
export const PROOF_TXS: { ix: string; key: string; sig: string }[] = [
  { ix: 'initialize + deposit', key: 'proof.open', sig: 'mqsNEJLNPbMFPAEAfe1PTAER4Uas62AceNCJsEuE7K7H3ieEzu27Giy9iynWwWwDeWh26UJQUUJ3or7qSQnyMzZ' },
  { ix: 'charge', key: 'proof.charge', sig: '3Ah7mzk4PD1DSQe96wNFtAP9bRADyMVA7qen36BU7p3gLVtiNw9M6Ftbhz7SfgQ2XG2X5KK6fcEMHq5o6Xx5Vczr' },
  { ix: 'charge', key: 'proof.charge', sig: '26juWh1GgpJAqEBzAMdAzNTkhwmWAHyGdwYs4tYAZocec2ArdDJxoSYSMuK2eKm1nVeQE6FrgNoYaC4smHN21z93' },
  { ix: 'charge', key: 'proof.charge', sig: 'jfPfdTFxd8zaDyQnQJViLVRtECfGwFfEAP6BGQ319G6ctcWtXLTqUuTiu3uyp9qkA2DnvwcSanFYmwqseJn5Eq7' },
  { ix: 'set_caps', key: 'proof.caps', sig: '4UkewSuSpqMWNaRRzKTQbousYiaR1XErAduYwVF7jhe2rFVF4LsUx9SpqULvA1LjCfVX5i4jNiAHarmX9aJ122uS' },
  { ix: 'charge', key: 'proof.chargeAfter', sig: '5tHaKZHsbF6kbMuw7MaMcdcW94Cyr34veJgx9UuvTh8xKYP8F7h9vypmogmmAhPgjDsUkzqX6s8m6jWHntbj4fJy' },
  { ix: 'close_vault', key: 'proof.close', sig: '38QS94Gb9BxUNZKbPRT65t74LEB5TgzaQ2sGxkMtfMTr2zRUACENAkAffo1fTrbJH5Y5WZjvyA2Eu6qaa9ArZ8uK' },
]
export const devnetTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`
export const devnetAddr = (a: string) => `https://explorer.solana.com/address/${a}?cluster=devnet`
