import { Buffer } from 'buffer'
;(globalThis as unknown as { Buffer: typeof Buffer }).Buffer ??= Buffer
import { StrictMode, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react'
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui'
import './index.css'
import App from './App.tsx'
import { AppProvider } from './store.tsx'
import { LangProvider } from './i18n.tsx'
import { RPC_URL } from './lib/config.ts'

function Root() {
  // Phantom y otras wallets se detectan automáticamente vía Wallet Standard.
  const wallets = useMemo(() => [], [])
  return (
    <ConnectionProvider endpoint={RPC_URL}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          <LangProvider>
            <AppProvider>
              <App />
            </AppProvider>
          </LangProvider>
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
