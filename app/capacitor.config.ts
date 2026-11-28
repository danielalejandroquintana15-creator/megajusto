import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'xyz.megajusto.app',
  appName: 'MegaJusto',
  // Se genera con: npm run build:android  (base './', cluster devnet)
  webDir: 'www-android',
  android: { allowMixedContent: false },
  server: { androidScheme: 'https' },
}

export default config
