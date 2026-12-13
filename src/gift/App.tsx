import { Scene } from './Scene'
import { Bag, CardPop, Toasts } from './ui/Bag'
import { DialogBubble } from './ui/Dialog'
import { Director, Hud } from './ui/Hud'
import { GamePop } from './ui/Games'
import { BigMap } from './ui/MapView'
import { Fade, Letter, MissionSheet, PhotoPop, Reward, Settings, StartScreen } from './ui/Overlays'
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
      <GamePop />
      <PhotoPop />
      <Reward />
      <CardPop />
      <Toasts />
      <Bag />
      <BigMap />
      <MissionSheet />
      <Settings />
      <StartScreen />
      <Fade />
      <Director />
    </div>
  )
}
