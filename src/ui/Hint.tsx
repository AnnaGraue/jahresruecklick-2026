import { useGame } from '../store/game'

export function Hint() {
  const phase = useGame((s) => s.phase)
  const seen = useGame((s) => s.hintSeen)
  const dialog = useGame((s) => s.dialog)
  if (phase !== 'play' || seen || dialog) return null
  return <div className="hint">Tippe auf die Insel, um loszulaufen.</div>
}
