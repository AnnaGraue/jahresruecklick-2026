import { CONTENT_MONTHS, ISLAND } from '../config'
import { buildStations, journal, type Station } from '../data/journal'
import { landmarkMeta, markerMeta } from './landmarkMeta'
import { mulberry32 } from './rng'

// Koordinaten: x nach rechts (Osten), z zur Kamera hin (Süden). Der Hafen liegt im Süden.
// Winkel φ: 0 = Süden, im Uhrzeigersinn (von oben gesehen): Süden → Westen → Norden → Osten.

export const DEG = Math.PI / 180
export const TAU = Math.PI * 2
export const HARBOR_HALF = ISLAND.harborHalfAngle * DEG
export const SECTOR = (TAU - 2 * HARBOR_HALF) / 12

export const sectorStart = (m: number) => HARBOR_HALF + m * SECTOR
export const sectorMid = (m: number) => sectorStart(m) + SECTOR / 2

export function polar(phi: number, r: number) {
  return { x: -Math.sin(phi) * r, z: Math.cos(phi) * r }
}

export function bearing(x: number, z: number) {
  const p = Math.atan2(-x, z)
  return p < 0 ? p + TAU : p
}

export function monthAtBearing(phi: number): number {
  if (phi < HARBOR_HALF) return 0
  if (phi > TAU - HARBOR_HALF) return 11
  return Math.min(11, Math.max(0, Math.floor((phi - HARBOR_HALF) / SECTOR)))
}

/** Monat an einer Stelle der Insel, null = Zuhause in der Mitte */
export function monthAt(x: number, z: number): number | null {
  if (Math.hypot(x, z) < ISLAND.homeRadius) return null
  return monthAtBearing(bearing(x, z))
}

export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export const seasonOf = (m: number): Season =>
  m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn'

// ---------------------------------------------------------------- Stationen

export interface PlacedStation extends Station {
  x: number
  z: number
  /** Höhe für Stern, Funkeln und Antippen */
  height: number
  /** Kollisions- und Abstandsradius */
  radius: number
  /** Blickrichtung (yaw) des Objekts, zeigt zum Weg */
  yaw: number
}

function placeStations(): PlacedStation[] {
  const all = buildStations(journal).filter((s) => CONTENT_MONTHS.includes(s.month))
  const placed: PlacedStation[] = []
  for (let m = 0; m < 12; m++) {
    const inMonth = all.filter((s) => s.month === m)
    const a0 = sectorStart(m)

    const landmarks = inMonth.filter((s) => s.type === 'landmark' && s.placeId && landmarkMeta[s.placeId])
    landmarks.forEach((s, i) => {
      const n = landmarks.length
      const phi = a0 + SECTOR * (0.08 + 0.9 * ((i + 0.5) / n))
      const outside = i % 2 === 0
      const r = outside ? 44 : 28.5
      const { x, z } = polar(phi, r)
      const meta = landmarkMeta[s.placeId!]
      // Wahrzeichen schauen zum Rundweg
      const yaw = Math.atan2(-x, -z) + (outside ? 0 : Math.PI)
      placed.push({ ...s, x, z, height: meta.height, radius: meta.radius, yaw })
    })

    const homes = inMonth.filter((s) => s.type === 'home' || s.type === 'marker')
    homes.forEach((s, i) => {
      const n = homes.length
      const phi = a0 + SECTOR * (0.15 + 0.8 * ((i + 0.5) / n))
      const r = s.type === 'home' ? (i % 2 ? 13.6 : 10.8) : 31
      const { x, z } = polar(phi, r)
      const yaw = Math.atan2(x, z) // schaut nach außen, also zum Spieler auf dem Weg
      placed.push({ ...s, x, z, height: markerMeta.height, radius: markerMeta.radius, yaw })
    })
  }
  return placed
}

export const stations: PlacedStation[] = placeStations()
export const stationById = new Map(stations.map((s) => [s.id, s]))

// ---------------------------------------------------------------- Schilder & Hafen

export const monthSigns = Array.from({ length: 12 }, (_, m) => {
  const phi = sectorStart(m) + 1.7 * DEG
  const { x, z } = polar(phi, ISLAND.ringRadius + 3.4)
  // Schild schaut in Laufrichtung zurück (zum Spieler, der im Uhrzeigersinn kommt)
  const tangent = { x: -Math.cos(phi), z: -Math.sin(phi) }
  const yaw = Math.atan2(-tangent.x, -tangent.z)
  return { month: m, x, z, yaw }
})

export const SPAWN = (() => {
  const p = polar(0, 13.2)
  return { x: p.x, z: p.z }
})()

/** Blickrichtung von der Haustür zum Eingang des Januars */
export const START_YAW = (() => {
  const to = polar(sectorStart(0) + 6 * DEG, ISLAND.ringRadius)
  return Math.atan2(to.x - SPAWN.x, to.z - SPAWN.z)
})()

// ---------------------------------------------------------------- Wege (für Bodenfarbe & Natur)

/** Abstand zum nächsten Weg (Rundweg, Speiche zum Hafen, Platz ums Haus); negativ = auf dem Weg */
export function pathDistance(x: number, z: number): number {
  const r = Math.hypot(x, z)
  const ring = Math.abs(r - ISLAND.ringRadius) - ISLAND.pathHalfWidth
  // Speiche: von der Haustür nach Süden bis zum Steg
  const spoke = z > 0 && z < ISLAND.radius + 2 ? Math.abs(x) - ISLAND.pathHalfWidth * 0.85 : 99
  const plaza = r - ISLAND.plazaRadius
  return Math.min(ring, spoke, plaza)
}

// ---------------------------------------------------------------- Natur

export interface Prop {
  x: number
  z: number
  s: number
  rot: number
  color: number
  season: Season
  month: number
}

export interface Nature {
  roundTrees: Prop[]
  pines: Prop[]
  rocks: Prop[]
  flowers: Prop[]
  bushes: Prop[]
}

const CROWN_COLORS: Record<Season, number[]> = {
  winter: [0xe9f1f7],
  spring: [0xffb7cf, 0xffc9da, 0xfff0f5, 0xff9fbf],
  summer: [0x6cc24a, 0x5fb54a, 0x84d05a, 0x4fa84a],
  autumn: [0xf29b38, 0xe7663d, 0xf2c14e, 0xd9532f],
}
const FLOWER_COLORS = [0xffffff, 0xffd23f, 0xff4f6d, 0xb48cff, 0xff9fbf]

function generateNature(): Nature {
  const out: Nature = { roundTrees: [], pines: [], rocks: [], flowers: [], bushes: [] }
  const occupied: { x: number; z: number; r: number }[] = [
    { x: 0, z: 0, r: ISLAND.homeRadius - 2 },
    ...stations.map((s) => ({ x: s.x, z: s.z, r: s.radius + 3 })),
    ...monthSigns.map((s) => ({ x: s.x, z: s.z, r: 1.6 })),
  ]
  const free = (x: number, z: number, r: number) => {
    if (pathDistance(x, z) < r + 0.6) return false
    for (const o of occupied) if ((o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r) ** 2) return false
    return true
  }
  for (let m = 0; m < 12; m++) {
    const rnd = mulberry32(1000 + m * 7919)
    const season = seasonOf(m)
    const a0 = sectorStart(m)
    const pick = (rMin: number, rMax: number) => {
      const phi = a0 + SECTOR * (0.03 + 0.94 * rnd())
      const r = Math.sqrt(rMin * rMin + (rMax * rMax - rMin * rMin) * rnd())
      return polar(phi, r)
    }
    const pickColor = (list: number[]) => list[Math.floor(rnd() * list.length)]

    // Bäume: innen und außen am Weg, mit Lichtungen
    let placedTrees = 0
    for (let tries = 0; tries < 400 && placedTrees < 24; tries++) {
      const p = rnd() < 0.55 ? pick(18, 33) : pick(39.5, 49.5)
      const s = 0.85 + rnd() * 0.5
      if (!free(p.x, p.z, 1.3 * s)) continue
      occupied.push({ x: p.x, z: p.z, r: 1.3 * s })
      const prop: Prop = { ...p, s, rot: rnd() * TAU, color: 0, season, month: m }
      if (season === 'winter' && rnd() < 0.8) {
        out.pines.push(prop)
      } else {
        prop.color = pickColor(season === 'winter' ? CROWN_COLORS.summer : CROWN_COLORS[season])
        out.roundTrees.push(prop)
      }
      placedTrees++
    }
    for (let i = 0; i < 7; i++) {
      const p = pick(17, 50)
      const s = 0.5 + rnd() * 0.7
      if (!free(p.x, p.z, 0.9 * s)) continue
      occupied.push({ x: p.x, z: p.z, r: 0.9 * s })
      out.rocks.push({ ...p, s, rot: rnd() * TAU, color: season === 'winter' ? 0xd7dde6 : 0xbcb4a8, season, month: m })
    }
    for (let i = 0; i < 10; i++) {
      const p = pick(17, 50)
      const s = 0.6 + rnd() * 0.5
      if (!free(p.x, p.z, 0.9 * s)) continue
      occupied.push({ x: p.x, z: p.z, r: 0.9 * s })
      const color = season === 'winter' ? 0xf4f8fc : season === 'autumn' ? pickColor([0xc98b4a, 0xe7a13d]) : pickColor(CROWN_COLORS.summer)
      out.bushes.push({ ...p, s, rot: rnd() * TAU, color, season, month: m })
    }
    if (season !== 'winter') {
      for (let i = 0; i < 45; i++) {
        const p = pick(17, 50)
        if (pathDistance(p.x, p.z) < 0.4) continue
        out.flowers.push({ ...p, s: 0.7 + rnd() * 0.6, rot: rnd() * TAU, color: pickColor(FLOWER_COLORS), season, month: m })
      }
    }
  }
  // Blumen ums Haus (Zuhause ist immer ein bisschen Frühling)
  const rnd = mulberry32(42)
  for (let i = 0; i < 40; i++) {
    const phi = rnd() * TAU
    const r = 8.2 + rnd() * 6.5
    const p = polar(phi, r)
    if (pathDistance(p.x, p.z) < 0.4) continue
    if (stations.some((s) => (s.x - p.x) ** 2 + (s.z - p.z) ** 2 < 2.2)) continue
    out.flowers.push({ ...p, s: 0.7 + rnd() * 0.5, rot: rnd() * TAU, color: FLOWER_COLORS[Math.floor(rnd() * FLOWER_COLORS.length)], season: 'spring', month: -1 })
  }
  return out
}

export const nature: Nature = generateNature()

// ---------------------------------------------------------------- Kollision

export interface Collider {
  x: number
  z: number
  r: number
}

export const colliders: Collider[] = [
  { x: 0, z: 0, r: 3.9 },
  ...stations.map((s) => ({ x: s.x, z: s.z, r: s.radius })),
  ...monthSigns.map((s) => ({ x: s.x, z: s.z, r: 0.35 })),
  ...nature.roundTrees.map((t) => ({ x: t.x, z: t.z, r: 0.45 * t.s })),
  ...nature.pines.map((t) => ({ x: t.x, z: t.z, r: 0.45 * t.s })),
  ...nature.rocks.map((t) => ({ x: t.x, z: t.z, r: 0.6 * t.s })),
]
