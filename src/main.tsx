import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { StoreProvider } from './lib/store.tsx'
import App from './App.tsx'

// Inside the Android app (Capacitor), open straight into the app instead of the marketing site.
const isNativeApp = Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.())
if (isNativeApp && (!location.hash || location.hash === '#/' || location.hash === '#')) location.hash = '#/app'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
)

// Register the service worker only where it can work: a real origin over HTTPS/localhost, not a sandboxed preview frame.
if ('serviceWorker' in navigator && window.isSecureContext && import.meta.env.PROD && !isNativeApp && window.self === window.top) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* installation is optional; the app works without it */
    })
  })
}
