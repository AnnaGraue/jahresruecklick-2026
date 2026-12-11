import { useState } from 'react'
import { pop, unlockAudio } from '../audio/sound'
import { useGame } from '../store/game'

export function StartScreen() {
  const phase = useGame((s) => s.phase)
  const start = useGame((s) => s.start)
  const [leaving, setLeaving] = useState(false)
  if (phase !== 'title') return null
  return (
    <div className={`start ${leaving ? 'leaving' : ''}`}>
      <div className="start-card">
        <div className="start-kicker">Mein Jahr als Insel</div>
        <h1 className="start-title">
          {'Insel 2026'.split('').map((c, i) => (
            <span key={i} style={{ animationDelay: `${i * 70}ms` }}>
              {c === ' ' ? ' ' : c}
            </span>
          ))}
        </h1>
        <p className="start-sub">Komm, schau dir an, was du alles erlebt hast.</p>
      </div>
      <button
        className="start-btn"
        onClick={() => {
          unlockAudio()
          pop()
          setLeaving(true)
          window.setTimeout(start, 380)
        }}
      >
        Los geht’s
      </button>
    </div>
  )
}
