import { Scene } from './scene/Scene'
import { ActionButton } from './ui/ActionButton'
import { DialogBubble } from './ui/DialogBubble'
import { Hint } from './ui/Hint'
import { Hud } from './ui/Hud'
import { Settings } from './ui/Settings'
import { StampSlam } from './ui/StampSlam'
import { StartScreen } from './ui/StartScreen'

export function App() {
  return (
    <div className="app">
      <Scene />
      <Hud />
      <Hint />
      <ActionButton />
      <DialogBubble />
      <StampSlam />
      <Settings />
      <StartScreen />
    </div>
  )
}
