import { MONTHS, MONTHS_SHORT } from '../data/journal'

const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return { y, m: m - 1, d }
}

/** „9. Januar“, „1.–5. Januar“ oder „28. Jan. – 1. Feb.“ */
export function formatRange(start: string, end: string): string {
  const a = parse(start)
  const b = parse(end)
  if (start === end) return `${a.d}. ${MONTHS[a.m]}`
  if (a.m === b.m) return `${a.d}.–${b.d}. ${MONTHS[a.m]}`
  return `${a.d}. ${MONTHS_SHORT[a.m]} – ${b.d}. ${MONTHS_SHORT[b.m]}`
}

/** „01.01.26“ für Stempel */
export function formatStampDate(iso: string): string {
  const { y, m, d } = parse(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d)}.${p(m + 1)}.${String(y).slice(2)}`
}

/**
 * Teilt Text in Häppchen, die in eine Sprechblase mit höchstens zwei Zeilen passen.
 * Erst an Satzgrenzen, notfalls an Wortgrenzen.
 */
export function splitForBubble(text: string, maxChars = 66): string[] {
  const sentences = text.trim().split(/(?<=[.!?…])\s+/).filter(Boolean)
  const pages: string[] = []
  let cur = ''
  const push = () => {
    if (cur) pages.push(cur)
    cur = ''
  }
  for (const s of sentences) {
    if (s.length > maxChars) {
      push()
      let line = ''
      for (const w of s.split(/\s+/)) {
        if ((line + ' ' + w).trim().length > maxChars) {
          pages.push(line)
          line = w
        } else line = (line + ' ' + w).trim()
      }
      cur = line
      continue
    }
    if ((cur + ' ' + s).trim().length > maxChars) push()
    cur = (cur + ' ' + s).trim()
  }
  push()
  return pages
}
