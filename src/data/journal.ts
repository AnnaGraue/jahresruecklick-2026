import raw from '../../data/journal-2026.json'

export type Kind = 'reise' | 'konferenz' | 'lokal' | 'meilenstein' | 'schwer'

export interface Place {
  name: string
  sub?: string
  lon: number
  lat: number
  country: string
  landmark: string
  approx?: boolean
}

export interface Item {
  id: number
  start: string
  end: string
  title: string
  text: string
  kind: Kind
  place: string | null
  soon: boolean
  year: number
}

export interface Journal {
  about: string
  kinds: Record<Kind, string>
  today: string
  home: string
  places: Record<string, Place>
  items: Item[]
  people: {
    liebe: { name: string; seit: string }
    naeher: string[]
    abschied: string[]
    hinweis: string
  }
  stats: Record<string, number | string[]>
  timeHours: { cat: string; h: number; n: number }[]
}

export const journal = raw as Journal

export const MONTHS = [
  'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
  'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember',
]
export const MONTHS_SHORT = [
  'Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni',
  'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.',
]

export const monthOf = (item: Item) => Number(item.start.slice(5, 7)) - 1

/** Bekommt dieses Erlebnis einen Stempel? Schwere Zeiten und Zukünftiges nie. */
export const isStampable = (item: Item) => item.kind !== 'schwer' && !item.soon

export const STAMP_TOTAL = journal.items.filter(isStampable).length

export type StationType = 'landmark' | 'revisit' | 'home' | 'marker'

export interface Station {
  id: string
  type: StationType
  placeId: string | null
  month: number
  /** chronologisch sortiert */
  items: Item[]
}

const byDate = (a: Item, b: Item) => a.start.localeCompare(b.start) || a.id - b.id

/**
 * Leitet alle Stationen aus den Daten ab:
 * - Orte mit Wahrzeichen stehen im Monat des ersten Besuchs (mit allen Erlebnissen dort in diesem Monat).
 *   Spätere Besuche werden in M2 zu Wegweisern.
 * - Erlebnisse zuhause werden kleine Objekte rund ums Haus.
 * - Erlebnisse ohne Ort werden kleine Markierungen im Monat.
 */
export function buildStations(j: Journal = journal): Station[] {
  const stations: Station[] = []
  const items = [...j.items].sort(byDate)
  const firstMonth = new Map<string, number>()
  for (const it of items) {
    if (it.place && it.place !== j.home && !firstMonth.has(it.place)) firstMonth.set(it.place, monthOf(it))
  }
  const landmarkStations = new Map<string, Station>()
  const revisitStations = new Map<string, Station>()
  for (const it of items) {
    const m = monthOf(it)
    if (it.place === j.home) {
      stations.push({ id: `item-${it.id}`, type: 'home', placeId: j.home, month: m, items: [it] })
    } else if (it.place === null) {
      stations.push({ id: `item-${it.id}`, type: 'marker', placeId: null, month: m, items: [it] })
    } else if (firstMonth.get(it.place) === m) {
      let st = landmarkStations.get(it.place)
      if (!st) {
        st = { id: `place-${it.place}`, type: 'landmark', placeId: it.place, month: m, items: [] }
        landmarkStations.set(it.place, st)
        stations.push(st)
      }
      st.items.push(it)
    } else {
      // späterer Besuch: Wegweiser im jeweiligen Monat, der zum Wahrzeichen zeigt
      const key = `${it.place}-${m}`
      let st = revisitStations.get(key)
      if (!st) {
        st = { id: `visit-${key}`, type: 'revisit', placeId: it.place, month: m, items: [] }
        revisitStations.set(key, st)
        stations.push(st)
      }
      st.items.push(it)
    }
  }
  return stations
}

/** Ist das Erlebnis gerade jetzt (laut "today" in den Daten)? */
export const isToday = (it: Item, j: Journal = journal) => it.start <= j.today && j.today <= it.end

export function stationName(st: Station, j: Journal = journal): string {
  if (st.type === 'home') return 'Zuhause'
  if (st.placeId && j.places[st.placeId]) return j.places[st.placeId].name
  return 'Unterwegs'
}
