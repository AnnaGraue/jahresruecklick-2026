import type { Season } from '../world/layout'

export function SeasonIcon({ season, size = 18 }: { season: Season | 'home'; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true }
  switch (season) {
    case 'winter':
      return (
        <svg {...common} fill="none" stroke="#7fb6e8" strokeWidth="2.4" strokeLinecap="round">
          <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" />
        </svg>
      )
    case 'spring':
      return (
        <svg {...common}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="12" cy="6.5" rx="3.6" ry="5" fill="#ff9fbf" transform={`rotate(${a} 12 12)`} />
          ))}
          <circle cx="12" cy="12" r="2.6" fill="#ffd23f" />
        </svg>
      )
    case 'summer':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="5" fill="#ffd23f" />
          <g stroke="#ffb020" strokeWidth="2.2" strokeLinecap="round">
            <path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
          </g>
        </svg>
      )
    case 'autumn':
      return (
        <svg {...common}>
          <path d="M12 2c4 3 7 6 7 10a7 7 0 0 1-14 0c0-4 3-7 7-10Z" fill="#f29b38" />
          <path d="M12 7v15" stroke="#b5651d" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <path d="M3 11.5 12 4l9 7.5" fill="none" stroke="#e8564a" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="6" y="11" width="12" height="9" rx="2" fill="#fbeed3" stroke="#c98b4a" strokeWidth="1.6" />
          <rect x="10.5" y="14.5" width="3" height="5.5" rx="1" fill="#c98b4a" />
        </svg>
      )
  }
}

export function StampIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <rect x="9" y="2.5" width="6" height="8" rx="3" fill="#c98b4a" />
      <rect x="5" y="10" width="14" height="5" rx="2" fill="#ff4f6d" />
      <rect x="3.5" y="16.5" width="17" height="4" rx="1.5" fill="#6b5434" opacity="0.85" />
    </svg>
  )
}

export function GearIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden fill="none" stroke="#6b5434" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9" />
    </svg>
  )
}
