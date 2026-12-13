import '@fontsource/fredoka/latin-500.css'
import '@fontsource/fredoka/latin-600.css'
import '@fontsource/fredoka/latin-700.css'
import '@fontsource/nunito/latin-600.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { keepAudioAwake, setSoundGate } from '../audio/sound'
import '../index.css'
import { App } from './App'
import './gift.css'
import { useGift } from './store'
import { Studio } from './Studio'

setSoundGate(() => useGift.getState().settings.sound)
keepAudioAwake()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {location.search.includes('studio') ? <Studio /> : <App />}
  </StrictMode>,
)
