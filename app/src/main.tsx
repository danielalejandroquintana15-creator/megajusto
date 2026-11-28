import { Buffer } from 'buffer'
;(globalThis as unknown as { Buffer: typeof Buffer }).Buffer ??= Buffer
import { StrictMode, Suspense, lazy, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react'
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui'
import './index.css'
import App from './App.tsx'
import { AppProvider } from './store.tsx'
import { LangProvider } from './i18n'
import { RPC_URL } from './lib/config.ts'
import { pollarEnabled } from './lib/pollar.ts'

// Login con Google (Pollar): el SDK solo se descarga si hay VITE_POLLAR_PUBLISHABLE_KEY.
const PollarBridge = pollarEnabled ? lazy(() => import('./components/PollarBridge.tsx')) : null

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
            {PollarBridge && <Suspense fallback={null}><PollarBridge /></Suspense>}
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
