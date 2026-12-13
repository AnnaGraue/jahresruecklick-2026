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
import { startMusic } from './music'
import { runtime } from './runtime'
import { useGift } from './store'
import { Studio } from './Studio'

setSoundGate(() => useGift.getState().settings.sound)
keepAudioAwake()
startMusic(() => {
  const s = useGift.getState()
  return { on: s.settings.sound && s.settings.music, indoor: s.scene === 'home', swim: runtime.swimming }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {location.search.includes('studio') ? <Studio /> : <App />}
  </StrictMode>,
)
