import type { ReactNode } from 'react'

/** Eigene kleine Zeichnungen für alles, was man finden und benutzen kann. */
const FISH_COLORS: Record<string, [string, string]> = {
  rotfeder: ['#c9d6e4', '#e8564a'],
  barsch: ['#9bbf7a', '#e8873a'],
  forelle: ['#b9c8a0', '#e58fa0'],
  karpfen: ['#c9a25e', '#a87f3c'],
  hecht: ['#7fa07a', '#5d7d5a'],
  goldfisch: ['#ffb13d', '#ff7a2f'],
  herzfisch: ['#ff7c93', '#ff4f6d'],
}

function fish(kind: string, dim: boolean) {
  const [body, fin] = dim ? ['#d8cdb6', '#c9bda4'] : (FISH_COLORS[kind] ?? FISH_COLORS.barsch)
  return (
    <>
      <path d="M40 24c-3-3-6-8-6-8l-2 5c-4-5-10-8-16-8C9 13 4 19 3 24c1 5 6 11 13 11 6 0 12-3 16-8l2 5s3-5 6-8Z" fill={body} transform="translate(2 0)" />
      <path d="M17 13c3-4 9-4 11-2l-3 5ZM18 35c2 3 6 3 8 1l-3-4Z" fill={fin} transform="translate(2 0)" />
      <path d="M42 24c-3-3-6-8-6-8l-3 8 3 8s3-5 6-8Z" fill={fin} />
      {!dim && <circle cx="11.5" cy="22" r="2.1" fill="#3a2a22" />}
      {!dim && <circle cx="12.2" cy="21.3" r="0.7" fill="#fff" />}
      {kind === 'herzfisch' && !dim && <path d="M22 28c-3-2.6-5-4.4-5-6.6 0-1.6 1.2-2.6 2.5-2.6 1 0 1.9.5 2.5 1.5.6-1 1.5-1.5 2.5-1.5 1.3 0 2.5 1 2.5 2.6 0 2.2-2 4-5 6.6Z" fill="#fff" />}
      {kind === 'barsch' && !dim && <path d="M17 15v18M22 14v20M27 16v16" stroke="#5d7d5a" strokeWidth="1.6" opacity=".55" />}
      {kind === 'forelle' && !dim && [16, 21, 26, 19, 24].map((x, i) => <circle key={i} cx={x} cy={i < 3 ? 20 : 27} r="1" fill="#7a5a4a" opacity=".6" />)}
    </>
  )
}

const DRAW: Record<string, ReactNode> = {
  giesskanne: (
    <>
      <path d="M13 20h18v17a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3Z" fill="#5fb8c9" />
      <path d="M31 27 43 16l2 2-11 15Z" fill="#5fb8c9" />
      <path d="M41 12l7 7" stroke="#3f95a8" strokeWidth="4" strokeLinecap="round" />
      <path d="M13 24C6 24 5 36 13 36" fill="none" stroke="#3f95a8" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M15 20c0-8 14-8 14 0" fill="none" stroke="#3f95a8" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="13" y="19" width="18" height="3.5" rx="1.7" fill="#3f95a8" />
    </>
  ),
  angel: (
    <>
      <path d="M9 42 38 6" stroke="#a8713f" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M9 42l6-7.5" stroke="#d9b98a" strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="18.5" cy="33.5" r="4" fill="#e8564a" />
      <path d="M38 6v22" stroke="#8a8f96" strokeWidth="1.3" />
      <circle cx="38" cy="32" r="4.2" fill="#fff" stroke="#e8564a" strokeWidth="1" />
      <path d="M33.8 32a4.2 4.2 0 0 1 8.4 0Z" fill="#e8564a" />
    </>
  ),
  schaufel: (
    <>
      <path d="M33 7 19 27" stroke="#c98b4a" strokeWidth="4" strokeLinecap="round" />
      <path d="M29 5l8 5" stroke="#a8713f" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M11 26c4-2 10 2 12 6l-9 11c-6-3-8-10-3-17Z" fill="#c9d0d8" />
      <path d="M13 29c3-1 6 1 8 4" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
    </>
  ),
  apfel: (
    <>
      <path d="M24 15c-4-4-15-2-15 10 0 9 6 16 11 16 2 0 3-1 4-1s2 1 4 1c5 0 11-7 11-16 0-12-11-14-15-10Z" fill="#e8473f" />
      <path d="M24 15c0-4 1-7 4-9" fill="none" stroke="#7d5a3c" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M27 9c3-4 9-3 10 0-3 3-8 3-10 0Z" fill="#62b344" />
      <path d="M14 23c0-4 2-6 5-7" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".6" />
    </>
  ),
  muschel: (
    <>
      <path d="M24 40C10 38 4 28 7 18 10 9 18 6 24 6s14 3 17 12c3 10-3 20-17 22Z" fill="#ffd9c7" />
      <path d="M24 40 12 12M24 40 19 8M24 40V6M24 40 29 8M24 40 36 12M24 40 8 22M24 40 40 22" stroke="#f0a98c" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M17 39h14l-2 4H19Z" fill="#f0a98c" />
    </>
  ),
  blume: (
    <>
      <path d="M24 44V24" stroke="#5aa83c" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M24 36c-6 0-9-3-10-7 5-1 9 2 10 7ZM24 33c6 0 9-3 10-7-5-1-9 2-10 7Z" fill="#62b344" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="24" cy="8.5" rx="5.2" ry="7" fill="#ff9fbf" transform={`rotate(${a} 24 17)`} />
      ))}
      <circle cx="24" cy="17" r="4.6" fill="#ffd23f" />
    </>
  ),
  samen: (
    <>
      <path d="M12 8h24l2 32H10Z" fill="#fff3d6" stroke="#d9c28f" strokeWidth="1.5" />
      <path d="M12 8h24l.5 7h-25Z" fill="#8fd16a" />
      <path d="M24 34V24" stroke="#5aa83c" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 27c-5 0-7-2-7-5 4-1 7 1 7 5ZM24 25c5 0 7-2 7-5-4-1-7 1-7 5Z" fill="#62b344" />
    </>
  ),
  stiefel: (
    <>
      <path d="M15 6h13v21c5 1 13 4 13 10v3H15Z" fill="#8a6a4a" />
      <path d="M15 40h26v3H15Z" fill="#5a4630" />
      <path d="M15 12h13" stroke="#5a4630" strokeWidth="2.4" />
      <path d="M22 26l5 2M21 31l5 2" stroke="#d9c7a5" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  flasche: (
    <>
      <path d="M19 5h10v8c5 3 7 6 7 11v15a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V24c0-5 2-8 7-11Z" fill="#9fd9c0" opacity=".85" />
      <rect x="19" y="3" width="10" height="5" rx="1.5" fill="#b98a5a" />
      <rect x="17" y="22" width="14" height="15" rx="2" fill="#fff8e4" />
      <path d="M24 33.5c-2.3-1.9-3.8-3.2-3.8-4.8 0-1.1.9-1.9 1.9-1.9.8 0 1.4.4 1.9 1.1.5-.7 1.1-1.1 1.9-1.1 1 0 1.9.8 1.9 1.9 0 1.6-1.5 2.9-3.8 4.8Z" fill="#ff4f6d" />
    </>
  ),
  zettel: (
    <>
      <path d="M10 7h22l7 7v27H10Z" fill="#fff8e4" stroke="#d9c7a5" strokeWidth="1.5" />
      <path d="M32 7v7h7" fill="#f0e2c0" />
      <path d="M15 19h17M15 25h18M15 31h11" stroke="#c9b48a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M32 38.5c-2.3-1.9-3.8-3.2-3.8-4.8 0-1.1.9-1.9 1.9-1.9.8 0 1.4.4 1.9 1.1.5-.7 1.1-1.1 1.9-1.1 1 0 1.9.8 1.9 1.9 0 1.6-1.5 2.9-3.8 4.8Z" fill="#ff4f6d" />
    </>
  ),
  baum: (
    <>
      <rect x="21" y="27" width="6" height="16" rx="2" fill="#a8713f" />
      <circle cx="24" cy="18" r="13" fill="#7fcf63" />
      <circle cx="15" cy="24" r="7" fill="#6fbf5a" />
      <circle cx="33" cy="24" r="7" fill="#6fbf5a" />
    </>
  ),
  stempel: (
    <>
      <circle cx="24" cy="24" r="18" fill="none" stroke="#ff4f6d" strokeWidth="3" strokeDasharray="5 3" />
      <path d="M24 34c-6-5-10-8.5-10-13 0-3 2.3-5 5-5 2 0 3.8 1 5 3 1.2-2 3-3 5-3 2.7 0 5 2 5 5 0 4.5-4 8-10 13Z" fill="#ff4f6d" />
    </>
  ),
  geschenk: (
    <>
      <rect x="8" y="20" width="32" height="22" rx="3" fill="#ff8fa6" />
      <rect x="6" y="14" width="36" height="8" rx="2.5" fill="#ff4f6d" />
      <rect x="21" y="14" width="6" height="28" fill="#ffd23f" />
      <path d="M24 14c-4-9-13-7-11-2 1 3 7 3 11 2ZM24 14c4-9 13-7 11-2-1 3-7 3-11 2Z" fill="#ffd23f" />
    </>
  ),
  tasche: (
    <>
      <path d="M9 19h30l-2 20a4 4 0 0 1-4 3.5H15A4 4 0 0 1 11 39Z" fill="#c98b4a" />
      <path d="M9 19h30v6c-8 5-22 5-30 0Z" fill="#a8713f" />
      <path d="M16 19c0-12 16-12 16 0" fill="none" stroke="#a8713f" strokeWidth="3.4" strokeLinecap="round" />
      <rect x="21" y="23" width="6" height="7" rx="2" fill="#ffd23f" />
    </>
  ),
  hand: (
    <>
      <path d="M14 26V13a3 3 0 0 1 6 0v8-13a3 3 0 0 1 6 0v12-10a3 3 0 0 1 6 0v12-6a3 3 0 0 1 6 0v12c0 9-5 14-13 14-7 0-11-4-14-10l-5-9c-1-3 2-5 4-3Z" fill="#f6cfae" stroke="#d9a47c" strokeWidth="1.5" />
    </>
  ),
}

export function Icon({ id, size = 40, dim = false }: { id: string; size?: number; dim?: boolean }) {
  const isFish = id.startsWith('fisch:')
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden style={dim && !isFish ? { filter: 'grayscale(1)', opacity: 0.35 } : undefined}>
      {isFish ? fish(id.slice(6), dim) : (DRAW[id] ?? DRAW.geschenk)}
    </svg>
  )
}
