import { formatRange } from '../lib/format'
import { splitForBubble } from '../lib/format'
import { isStampable, stationName, type Item, type Kind, type Station } from './journal'

export interface Page {
  itemId: number
  kind: Kind
  /** Titel-Seite (größere Schrift) oder Textseite */
  title: boolean
  text: string
  /** leise Seite: keine Blips, kein Stempel, ruhigeres Namensschild */
  quiet: boolean
  /** nach dieser Seite klatscht der Stempel */
  stamp: boolean
  nameplate: string
  date: string
}

function pagesForItem(st: Station, it: Item, collected: Set<number>): Page[] {
  const quiet = it.kind === 'schwer'
  const base = {
    itemId: it.id,
    kind: it.kind,
    quiet,
    stamp: false,
    nameplate: stationName(st),
    date: (it.soon ? 'Bald · ' : '') + formatRange(it.start, it.end),
  }
  const pages: Page[] = [{ ...base, title: true, text: it.title }]
  for (const chunk of splitForBubble(it.text)) pages.push({ ...base, title: false, text: chunk })
  if (isStampable(it) && !collected.has(it.id)) pages[pages.length - 1].stamp = true
  return pages
}

export function pagesFor(st: Station, collected: Set<number>): Page[] {
  return st.items.flatMap((it) => pagesForItem(st, it, collected))
}
