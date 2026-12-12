import { useEffect, useRef } from 'react'
import { chime, pop } from '../../audio/sound'
import { missionText } from '../actions'
import { spiel } from '../story'
import { busy, currentChapter, levelInfo, useGift } from '../store'
import { MiniMap } from './MapView'

export function HeartIcon({ size = 18, color = '#ff4f6d' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 21C7 16.5 2.5 13 2.5 8.4 2.5 5.4 4.8 3.5 7.3 3.5c1.9 0 3.6 1 4.7 2.8 1.1-1.8 2.8-2.8 4.7-2.8 2.5 0 4.8 1.9 4.8 4.9C21.5 13 17 16.5 12 21Z" fill={color} />
    </svg>
  )
}

/** Oben: aktuelles Ziel, Herzen und Level, Karte, Einstellungen */
export function Hud() {
  const phase = useGift((s) => s.phase)
  const text = useGift((s) => missionText(s))
  const done = useGift((s) => s.done.length)
  const hearts = useGift((s) => s.hearts.length)
  const bump = useGift((s) => s.heartBump)
  const dim = useGift((s) => !!s.dialog || !!s.photos || !!s.reward || !!s.letter)
  const pill = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (bump > 0) pill.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' })
  }, [bump])
  if (phase !== 'play') return null
  const lv = levelInfo(done, hearts)
  return (
    <div className={`hud-top g-hud ${dim ? 'dim' : ''}`}>
      <div className="g-left">
        <div className="pill mission" key={text}>
          <HeartIcon size={17} />
          <span>{text}</span>
        </div>
        <div className="pill level" ref={pill} id="heart-pill">
          <HeartIcon size={16} />
          <b>{done + hearts}</b>
          <span className="level-name">{spiel.levels[lv.level]}</span>
          <span className="level-bar">
            <i style={{ width: `${Math.round(lv.progress * 100)}%` }} />
          </span>
        </div>
      </div>
      <div className="g-right">
        <MiniMap />
        <button
          className="round-btn small-btn"
          aria-label="Einstellungen"
          onClick={() => {
            pop()
            useGift.setState({ settingsOpen: true })
          }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden fill="none" stroke="#6b5434" strokeWidth="2.2" strokeLinecap="round">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9" />
          </svg>
        </button>
      </div>
    </div>
  )
}

/** Sorgt dafür, dass die Geschichte weitergeht: bringt die Post, sobald Ruhe ist. */
export function Director() {
  const stage = useGift((s) => s.stage)
  const idle = useGift((s) => !busy(s))
  useEffect(() => {
    if (stage !== 'brief' || !idle) return
    const id = window.setTimeout(() => {
      const s = useGift.getState()
      const ch = currentChapter(s)
      if (s.stage !== 'brief' || busy(s) || !ch) return
      chime([659.3, 880, 1318.5], 0.12, 0.1, 'triangle')
      useGift.setState({ letter: ch })
    }, 1700)
    return () => window.clearTimeout(id)
  }, [stage, idle])
  return null
}
