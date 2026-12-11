import type { Item } from '../data/journal'
import { journal } from '../data/journal'
import { formatStampDate } from '../lib/format'

const INK: Record<string, string> = {
  reise: '#ff4f6d',
  lokal: '#4f9f3a',
  konferenz: '#3b8fe3',
  meilenstein: '#d98c10',
}

function hexPath(r: number) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6
    return `${i ? 'L' : 'M'}${(60 + Math.cos(a) * r).toFixed(1)},${(60 + Math.sin(a) * r).toFixed(1)}`
  }).join(' ') + 'Z'
}

/** Stempel als SVG: Kreis (Reisen, zuhause), Rechteck (Konferenzen), Sechseck (Meilensteine) */
export function Stamp({ item, size = 150 }: { item: Item; size?: number }) {
  const ink = INK[item.kind] ?? '#ff4f6d'
  const place = item.place ? journal.places[item.place]?.name ?? '' : 'Unterwegs'
  const label = (item.place === journal.home ? 'Zuhause' : place).toUpperCase()
  const id = `rough-${item.id}`
  const fontSize = label.length > 10 ? 11 : 14
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-label={`Stempel ${item.title}`}>
      <defs>
        <filter id={id}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={item.id} />
          <feDisplacementMap in="SourceGraphic" scale="2.2" />
        </filter>
      </defs>
      <g filter={`url(#${id})`} fill="none" stroke={ink} strokeWidth="3.2" opacity="0.92">
        {item.kind === 'konferenz' ? (
          <>
            <rect x="12" y="24" width="96" height="72" rx="10" />
            <rect x="18" y="30" width="84" height="60" rx="6" strokeWidth="1.6" strokeDasharray="4 3" />
          </>
        ) : item.kind === 'meilenstein' ? (
          <>
            <path d={hexPath(52)} />
            <path d={hexPath(45)} strokeWidth="1.6" strokeDasharray="4 3" />
          </>
        ) : (
          <>
            <circle cx="60" cy="60" r="52" />
            <circle cx="60" cy="60" r="45" strokeWidth="1.6" strokeDasharray="4 3" />
          </>
        )}
        <g fill={ink} stroke="none" fontFamily="Fredoka, sans-serif" textAnchor="middle">
          <text x="60" y="46" fontSize="10" fontWeight="600" letterSpacing="2">2026</text>
          <text x="60" y="66" fontSize={fontSize} fontWeight="700" letterSpacing="1">{label}</text>
          <text x="60" y="84" fontSize="10" fontWeight="600">{formatStampDate(item.start)}</text>
        </g>
      </g>
    </svg>
  )
}
