import '@fontsource/fredoka/latin-500.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-700.css'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { keepAudioAwake, setSoundGate } from './audio/sound'
import { useGame } from './store/game'
import './index.css'

setSoundGate(() => useGame.getState().settings.sound)
keepAudioAwake()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline-Fähigkeit als App auf dem Home-Bildschirm; in eingebetteten Ansichten überspringen
const embedded = (() => {
  try {
    return window.self !== window.top
  } catch {
    return true
  }
})()
if (!embedded && import.meta.env.PROD && 'serviceWorker' in navigator) {
  import('virtual:pwa-register')
    .then(({ registerSW }) => registerSW({ immediate: true }))
    .catch(() => undefined)
}
