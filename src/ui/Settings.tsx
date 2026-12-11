import { pop } from '../audio/sound'
import { useGame } from '../store/game'

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      className={`toggle ${value ? 'on' : ''}`}
      role="switch"
      aria-checked={value}
      onClick={() => {
        onChange(!value)
        pop(value ? 0.8 : 1.2)
      }}
    >
      <span>{label}</span>
      <span className="knob" />
    </button>
  )
}

export function Settings() {
  const open = useGame((s) => s.settingsOpen)
  const settings = useGame((s) => s.settings)
  const setSetting = useGame((s) => s.setSetting)
  const setOpen = useGame((s) => s.setSettingsOpen)
  if (!open) return null
  return (
    <div className="sheet-layer" onPointerUp={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="sheet">
        <div className="nameplate">Einstellungen</div>
        <Toggle label="Ton" value={settings.sound} onChange={(v) => setSetting('sound', v)} />
        <Toggle label="Bewegung reduzieren" value={settings.reducedMotion} onChange={(v) => setSetting('reducedMotion', v)} />
        <button className="sheet-close" onClick={() => setOpen(false)}>
          Fertig
        </button>
      </div>
    </div>
  )
}
