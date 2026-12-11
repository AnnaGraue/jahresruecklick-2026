import { pop } from '../audio/sound'
import { stationName } from '../data/journal'
import { useGame } from '../store/game'
import { stationById } from '../world/layout'
import { runtime } from '../world/runtime'

/** Großer Daumen-Knopf, wenn man nah an einer Station steht */
export function ActionButton() {
  const near = useGame((s) => s.nearStationId)
  const dialog = useGame((s) => s.dialog)
  const slam = useGame((s) => s.slam)
  const open = useGame((s) => s.openStation)
  const phase = useGame((s) => s.phase)
  if (phase !== 'play' || !near || dialog || slam) return null
  const st = stationById.get(near)
  if (!st) return null
  return (
    <button
      key={near}
      className="action-btn"
      onClick={() => {
        pop(0.9)
        runtime.target = null
        open(near)
      }}
    >
      <span className="action-small">{stationName(st)}</span>
      Anschauen
    </button>
  )
}
