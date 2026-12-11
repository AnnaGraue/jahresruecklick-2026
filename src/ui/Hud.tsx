import { useEffect, useRef } from 'react'
import { MONTHS, STAMP_TOTAL } from '../data/journal'
import { stampedMonths, useGame } from '../store/game'
import { seasonOf } from '../world/layout'
import { GearIcon, SeasonIcon, StampIcon } from './icons'
import { pop } from '../audio/sound'

/** Oben: Monat + Zeitleiste und gesammelte Stempel. Unten links: Einstellungen. */
export function Hud() {
  const phase = useGame((s) => s.phase)
  const month = useGame((s) => s.currentMonth)
  const stamps = useGame((s) => s.stamps)
  const bump = useGame((s) => s.counterBump)
  const dialog = useGame((s) => s.dialog)
  const setSettingsOpen = useGame((s) => s.setSettingsOpen)
  const counter = useRef<HTMLDivElement>(null)
  const monthRef = useRef<HTMLDivElement>(null)
  const done = stampedMonths(stamps)

  useEffect(() => {
    if (!bump || !counter.current) return
    counter.current.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.28) rotate(-4deg)' }, { transform: 'scale(0.94)' }, { transform: 'scale(1)' }],
      { duration: 480, easing: 'ease-out' },
    )
  }, [bump])
  useEffect(() => {
    monthRef.current?.animate(
      [{ transform: 'translateY(-6px) scale(0.92)', opacity: 0.4 }, { transform: 'translateY(0) scale(1.06)', opacity: 1 }, { transform: 'scale(1)' }],
      { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' },
    )
  }, [month])

  if (phase !== 'play') return null
  const label = month === null ? 'Zuhause' : MONTHS[month]
  return (
    <>
      <div className={`hud-top ${dialog ? 'dim' : ''}`}>
        <div className="hud-month">
          <div className="pill month-pill" ref={monthRef}>
            <SeasonIcon season={month === null ? 'home' : seasonOf(month)} />
            <span>{label}</span>
          </div>
          <div className="timeline" aria-label="Zeitleiste">
            {MONTHS.map((m, i) => (
              <span key={m} className={`seg ${i === month ? 'now' : ''} ${done.has(i) ? 'done' : ''}`} />
            ))}
          </div>
        </div>
        <div className="pill stamp-pill" id="stamp-counter" ref={counter} aria-label="Gesammelte Stempel">
          <StampIcon />
          <span>
            {stamps.length}
            <small> / {STAMP_TOTAL}</small>
          </span>
        </div>
      </div>
      {!dialog && (
        <button
          className="round-btn settings-btn"
          aria-label="Einstellungen"
          onClick={() => {
            pop()
            setSettingsOpen(true)
          }}
        >
          <GearIcon />
        </button>
      )}
    </>
  )
}
