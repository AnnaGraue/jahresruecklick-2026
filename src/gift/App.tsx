import { Scene } from './Scene'
import { DialogBubble } from './ui/Dialog'
import { Director, Hud } from './ui/Hud'
import { BigMap } from './ui/MapView'
import { Fade, Letter, PhotoPop, Reward, Settings, StartScreen } from './ui/Overlays'
import { Pad, TouchLayer } from './ui/Pad'

export function App() {
  return (
    <div className="app">
      <Scene />
      <TouchLayer />
      <Hud />
      <Pad />
      <DialogBubble />
      <Letter />
      <PhotoPop />
      <Reward />
      <BigMap />
      <Settings />
      <StartScreen />
      <Fade />
      <Director />
    </div>
  )
}
