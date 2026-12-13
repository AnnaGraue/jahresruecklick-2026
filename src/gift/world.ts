import { mulberry32 } from '../world/rng'
import { G, HOME } from './config'
import { quarterOf, type QuarterDef } from './quarters'
import { chapters, memKey, memoriesOf, type Chapter, type Memory } from './story'

/**
 * Aufbau der Insel: Steg im Süden, Zuhause in der Mitte, Rundweg,
 * die Häuschen der Kapitel im Uhrzeigersinn in zeitlicher Reihenfolge.
 * Alles wird aus den Kapiteln berechnet.
 */
export const TAU = Math.PI * 2
export interface Vec {
  x: number
  z: number
}

/** Winkel 0 = Süden (Steg), im Uhrzeigersinn */
export const polar = (phi: number, r: number): Vec => ({ x: -Math.sin(phi) * r, z: Math.cos(phi) * r })
export function bearing(x: number, z: number) {
  const a = Math.atan2(-x, z)
  return a < 0 ? a + TAU : a
}
const smooth = (v: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.z - b.z)

/** true, solange die Figur im Haus ist (dort ist der Boden eben); room = Art der Einrichtung */
export const worldState = { interior: false, room: 'home' }

// ---------------------------------------------------------------- Häuschen

export interface Site {
  id: string
  index: number
  chapter: Chapter
  phi: number
  x: number
  z: number
  /** Drehung, damit die Tür zur Inselmitte zeigt */
  rot: number
  /** hier steht man davor */
  stand: Vec
  /** hier wartet Anna */
  wait: Vec
  radius: number
  height: number
  /** Viertel: Hausform, Farben, Wahrzeichen, Plätze */
  q: QuarterDef
  /** Tür des Hauses und der Platz davor */
  door: Vec
}

/** Punkt aus dem Viertel (Ursprung Haus, +z zur Inselmitte) in Inselkoordinaten */
export function fromSite(s: { x: number; z: number; rot: number }, lx: number, lz: number): Vec {
  const c = Math.cos(s.rot)
  const sn = Math.sin(s.rot)
  return { x: s.x + lx * c + lz * sn, z: s.z - lx * sn + lz * c }
}

const FIRST = (42 * Math.PI) / 180
const LAST = TAU - FIRST

export const sites: Site[] = chapters.map((chapter, index) => {
  const n = chapters.length
  const phi = n === 1 ? Math.PI : FIRST + ((LAST - FIRST) * index) / (n - 1)
  const p = polar(phi, G.siteR)
  const side = polar(phi + 0.075, G.siteR - 3.9)
  const q = quarterOf(chapter.haus)
  const rot = Math.atan2(-p.x, -p.z)
  return {
    id: chapter.id,
    index,
    chapter,
    phi,
    x: p.x,
    z: p.z,
    rot,
    stand: polar(phi, G.siteR - 4.6),
    wait: side,
    radius: 2.7,
    height: q.height,
    q,
    door: fromSite({ x: p.x, z: p.z, rot }, 0, 2.1),
  }
})
export const siteById = new Map(sites.map((s) => [s.id, s]))

/** Alles, was in den Vierteln steht (Stände, Wahrzeichen, Boote …), in Inselkoordinaten */
export interface Piece {
  site: Site
  kind: string
  x: number
  z: number
  rot: number
  r: number
  h: number
  clear: number
}
export const pieces: Piece[] = sites.flatMap((site) =>
  site.q.pieces.map((d) => ({ site, kind: d.kind, ...fromSite(site, d.x, d.z), rot: site.rot + (d.rot ?? 0), r: d.r ?? 0, h: d.h ?? 0, clear: d.clear ?? (d.r ?? 0) + 0.8 })),
)
/** gepflasterte Flächen (Ellipsen) für das Bodenbild */
export const pavings = sites.flatMap((site) => site.q.paving.map((d) => ({ site, ...fromSite(site, d.x, d.z), rx: d.rx, rz: d.rz, rot: site.rot })))

/** Plätze, an denen Erinnerungen liegen */
export interface MemorySpot {
  /** Kennung bei den Herzen: er:<id> */
  key: string
  mem: Memory
  site: Site
  x: number
  z: number
  inside: boolean
}
export const memorySpots: MemorySpot[] = sites.flatMap((site) =>
  memoriesOf(site.chapter).map((mem, i, all) => {
    const at = site.q.spots[mem.platz]
    // ohne festen Platz: im Halbkreis vor dem Haus
    const a = ((i + 0.5) / all.length - 0.5) * 2.4
    const p = at ? fromSite(site, at[0], at[1]) : fromSite(site, Math.sin(a) * 7.5, 2 + Math.cos(a) * 5)
    return { key: memKey(mem.id), mem, site, x: p.x, z: p.z, inside: !!mem.innen }
  }),
)
export const spotByKey = new Map(memorySpots.map((m) => [m.key, m]))

/** Tür des Zuhauses (Südseite) */
export const DOOR: Vec = { x: 0, z: 2.6 }
export const DOOR_STAND: Vec = { x: 0, z: 4.2 }
/** Hier wartet Anna am Anfang */
export const DOCK_MEET: Vec = { x: 0, z: G.radius - 1.4 }
export const DOCK_START: Vec = { x: 0, z: G.radius + 5.4 }
export const PLAZA_SPOT: Vec = { x: 2.2, z: 8.6 }

// ---------------------------------------------------------------- Wege & Höhen

function segDist(x: number, z: number, a: Vec, b: Vec) {
  const dx = b.x - a.x
  const dz = b.z - a.z
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(x - (a.x + dx * t), z - (a.z + dz * t))
}

const spurs = sites.map((s) => ({ a: polar(s.phi, G.ring), b: polar(s.phi, G.siteR - 3.2) }))

/** Abstand zum nächsten Weg (negativ = auf dem Weg) */
export function pathDistance(x: number, z: number) {
  const r = Math.hypot(x, z)
  let d = Math.abs(r - G.ring) - G.pathHalf
  d = Math.min(d, r - G.plaza)
  if (z > 0) d = Math.min(d, Math.abs(x) - G.pathHalf)
  for (const s of spurs) d = Math.min(d, segDist(x, z, s.a, s.b) - 1.25)
  for (const s of sites) d = Math.min(d, Math.hypot(x - s.stand.x, z - s.stand.z) - 2.6)
  return d
}

/** Strandprofil außerhalb der Wiese (passt zur Form in Ground.tsx) */
export const BEACH: [number, number][] = [
  [G.radius - 0.05, 0],
  [G.radius + 1.2, -0.06],
  [G.radius + 3.5, -0.28],
  [G.radius + 5.5, -0.75],
  [G.radius + 9, -2.4],
]
function beachY(r: number) {
  for (let i = 1; i < BEACH.length; i++) {
    if (r <= BEACH[i][0]) {
      const [r0, y0] = BEACH[i - 1]
      const [r1, y1] = BEACH[i]
      return y0 + ((y1 - y0) * (r - r0)) / (r1 - r0)
    }
  }
  return BEACH[BEACH.length - 1][1]
}

/** Garten neben dem Haus: sechs Pflanzplätze */
export const GARDEN: Vec = { x: -11.2, z: 1.2 }
export const plots: { id: string; x: number; z: number }[] = []
for (let i = 0; i < 6; i++) plots.push({ id: 'a' + i, x: GARDEN.x + ((i % 2) - 0.5) * 1.7, z: GARDEN.z + (Math.floor(i / 2) - 1) * 1.55 })

/** Steht man auf dem Steg? */
export const onDock = (x: number, z: number) => Math.abs(x) < 1.45 && z > G.radius - 1.6 && z < G.radius + G.dockLen + 0.2
/** Ist dort Wasser (für die Angel)? */
export const isWater = (x: number, z: number) => Math.hypot(x, z) > G.water && !(Math.abs(x) < 1.7 && z > 0 && z < G.radius + G.dockLen + 0.4)

/** Hier bleibt der Boden eben (Stände, Terrasse, Wahrzeichen) */
const flats = pieces.filter((p) => p.clear > 0 && Math.hypot(p.x, p.z) < G.radius).map((p) => ({ x: p.x, z: p.z, r: p.clear }))

/** Ab dieser Wassertiefe schwimmt er */
export const SWIM_DEPTH = -0.95
export const isDeep = (x: number, z: number) => !worldState.interior && !onDock(x, z) && Math.hypot(x, z) > G.radius + 6.1

export function heightAt(x: number, z: number) {
  if (worldState.interior) return 0
  const r = Math.hypot(x, z)
  if (onDock(x, z)) return Math.max(r > G.radius ? beachY(r) : 0, 0.2 * smooth(z, G.radius - 1.6, G.radius - 0.7))
  if (r > G.radius - 0.05) return beachY(r)
  if (r > G.radius - 1.5 || r < 10) return 0
  let w = smooth(pathDistance(x, z), 0.8, 5.5) * (1 - smooth(r, 33.5, 38.5)) * smooth(r, 10, 14)
  if (w <= 0) return 0
  w *= smooth(Math.hypot(GARDEN.x - x, GARDEN.z - z), 3.4, 6.5)
  for (const s of sites) {
    const d = Math.hypot(s.x - x, s.z - z) - 5
    if (d < 4) w *= smooth(d, 0, 4)
    if (w <= 0) return 0
  }
  for (const f of flats) {
    const d = Math.hypot(f.x - x, f.z - z) - f.r
    if (d < 3) w *= smooth(d, 0, 3)
    if (w <= 0) return 0
  }
  const h1 = 0.5 + 0.5 * Math.sin(x * 0.19 + 1.7) * Math.sin(z * 0.17 - 0.4)
  const h2 = 0.5 + 0.5 * Math.sin((x - z) * 0.11 + 2.1)
  return (h1 * h1 * 2.3 + h2 * 0.8) * w
}

// ---------------------------------------------------------------- Natur

export interface Prop {
  x: number
  y: number
  z: number
  s: number
  rot: number
  color: number
}
/** Ein Baum zum Schütteln */
export interface Tree extends Prop {
  id: string
  /** Apfelbaum */
  fruit: boolean
  pine: boolean
  /** Zettel von Anna, der in diesem Baum steckt (Index) */
  note: number
}
/** Blumenbeet, das Wasser braucht */
export interface Bed {
  id: string
  x: number
  z: number
  flowers: Prop[]
}
export interface NatureSet {
  trees: Prop[]
  pines: Prop[]
  rocks: Prop[]
  bushes: Prop[]
  flowers: Prop[]
  tufts: Prop[]
}

export interface Collider extends Vec {
  r: number
  /** hohe Hindernisse (Häuser): die Kamera hebt sich darüber */
  h?: number
  /** nur aktiv, wenn dieses Kapitel freigeschaltet ist */
  site?: string
}

const CROWNS = [0x6fbf5a, 0x7fcf63, 0x5fb06a, 0x8ed46f, 0xf2a9c4, 0xf6c35a]
const FLOWERS = [0xff4f6d, 0xffd23f, 0xff9fbf, 0xffffff, 0xb79cff, 0xff8a3d]
const TUFTS = [0x79c257, 0x6dba52, 0x8ad062]

export const nature: NatureSet = { trees: [], pines: [], rocks: [], bushes: [], flowers: [], tufts: [] }
export const trees: Tree[] = []
export const beds: Bed[] = []
/** Stellen, an denen etwas zum Aufheben liegen kann (was und ob, entscheidet der Tag) */
export interface FindSpot {
  id: string
  x: number
  z: number
  rot: number
  beach: boolean
  /** im Sand vergraben: nur ein Glitzern verrät die Stelle */
  buried: boolean
}
export const findSpots: FindSpot[] = []
/** so viele Zettel von Anna stecken in Bäumen */
export const TREE_NOTES = 5
const natureColliders: Collider[] = []
/** kleine versteckte Herzen */
export const heartSpots: { id: string; x: number; z: number }[] = []

;(() => {
  const rnd = mulberry32(20261102)
  const occupied: Collider[] = [
    { x: 0, z: 0, r: 8.5 },
    { x: GARDEN.x, z: GARDEN.z, r: 3.9 },
  ]
  for (const s of sites) {
    occupied.push({ x: s.x, z: s.z, r: 4.6 }, { x: s.stand.x, z: s.stand.z, r: 3 })
    // freie Sicht vom Rundweg auf den Eingang des Viertels
    for (const lz of [8.4, 11.2, 13.6]) occupied.push({ ...fromSite(s, 0, lz), r: 2.6 })
  }
  for (const pc of pieces) if (pc.clear > 0) occupied.push({ x: pc.x, z: pc.z, r: pc.clear })
  for (const m of memorySpots) if (!m.inside) occupied.push({ x: m.x, z: m.z, r: 1.6 })
  const free = (x: number, z: number, r: number, pathGap: number) => {
    if (pathDistance(x, z) < pathGap) return false
    return occupied.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + r)
  }
  const pick = (r0: number, r1: number) => {
    const p = polar(rnd() * TAU, Math.sqrt(r0 * r0 + rnd() * (r1 * r1 - r0 * r0)))
    return { x: p.x, z: p.z }
  }
  const put = (list: Prop[], p: Vec, s: number, color: number) => list.push({ x: p.x, y: heightAt(p.x, p.z) - 0.04, z: p.z, s, rot: rnd() * TAU, color })

  // Blumenbeete: nah am Weg, gut verteilt
  for (let tries = 0; tries < 900 && beds.length < 12; tries++) {
    const p = polar(((beds.length + 0.15 + rnd() * 0.7) / 12) * TAU, 9.5 + rnd() * 27)
    const pd = pathDistance(p.x, p.z)
    if (pd < 1.3 || pd > 4.2 || !free(p.x, p.z, 1.5, 1.3)) continue
    if (beds.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < 8)) continue
    const col = FLOWERS[beds.length % FLOWERS.length]
    const flowers: Prop[] = []
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + rnd() * 0.5
      const d = i === 0 ? 0 : 0.55 + rnd() * 0.35
      const fx = p.x + Math.cos(a) * d
      const fz = p.z + Math.sin(a) * d
      flowers.push({ x: fx, y: heightAt(fx, fz) - 0.02, z: fz, s: 1.25 + rnd() * 0.35, rot: rnd() * TAU, color: i % 3 === 2 ? 0xffffff : col })
    }
    occupied.push({ ...p, r: 1.5 })
    beds.push({ id: 'b' + beds.length, x: p.x, z: p.z, flowers })
  }

  let n = 0
  for (let tries = 0; tries < 900 && n < 60; tries++) {
    const p = pick(9.5, 38)
    const s = 0.85 + rnd() * 0.5
    if (!free(p.x, p.z, 1.4 * s, 1.5)) continue
    occupied.push({ ...p, r: 1.4 * s })
    natureColliders.push({ ...p, r: 0.5 * s })
    const pine = rnd() < 0.22
    const ci = Math.floor(rnd() * CROWNS.length)
    const list = pine ? nature.pines : nature.trees
    put(list, p, s, pine ? 0 : CROWNS[ci])
    const fruit = !pine && ci < 4 && rnd() < 0.34
    trees.push({ ...list[list.length - 1], id: (pine ? 'p' : 't') + (list.length - 1), fruit, pine, note: -1 })
    n++
  }
  for (let i = 0; i < 26; i++) {
    const p = pick(9, 39)
    const s = 0.5 + rnd() * 0.7
    if (!free(p.x, p.z, 0.9 * s, 0.9)) continue
    occupied.push({ ...p, r: 0.9 * s })
    natureColliders.push({ ...p, r: 0.55 * s })
    put(nature.rocks, p, s, 0xbcb4a8)
  }
  for (let i = 0; i < 46; i++) {
    const p = pick(8.5, 39)
    const s = 0.7 + rnd() * 0.6
    if (!free(p.x, p.z, 0.8 * s, 0.7)) continue
    occupied.push({ ...p, r: 0.7 * s })
    put(nature.bushes, p, s, CROWNS[Math.floor(rnd() * 4)])
  }
  for (let i = 0; i < 230; i++) {
    const p = pick(7.6, 39.3)
    if (!free(p.x, p.z, 0.15, 0.15)) continue
    put(nature.flowers, p, 0.8 + rnd() * 0.7, FLOWERS[Math.floor(rnd() * FLOWERS.length)])
  }
  for (let i = 0; i < 950; i++) {
    const p = pick(7.4, 39.5)
    if (!free(p.x, p.z, 0.05, 0.25)) continue
    put(nature.tufts, p, 0.7 + rnd() * 0.9, TUFTS[Math.floor(rnd() * TUFTS.length)])
  }
  // versteckte Herzen: abseits der Wege, gut verteilt
  let h = 0
  for (let tries = 0; tries < 600 && h < 12; tries++) {
    const p = polar(((h + 0.2 + rnd() * 0.6) / 12) * TAU, 11 + rnd() * 26)
    if (!free(p.x, p.z, 0.9, 2.2)) continue
    if (heartSpots.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 9)) continue
    heartSpots.push({ id: 'h' + h, x: p.x, z: p.z })
    h++
  }
  // Zettel in Bäumen: weit auseinander, nicht in Apfelbäumen
  let notes = 0
  for (let tries = 0; tries < 400 && notes < TREE_NOTES; tries++) {
    const t = trees[Math.floor(rnd() * trees.length)]
    if (t.fruit || t.note >= 0) continue
    if (trees.some((o) => o.note >= 0 && Math.hypot(o.x - t.x, o.z - t.z) < 14)) continue
    t.note = notes++
  }
  // Fundstellen am Strand …
  for (let i = 0; i < 30; i++) {
    const p = polar(0.3 + ((i + rnd() * 0.7) / 30) * (TAU - 0.6), G.radius + 0.9 + rnd() * 2)
    findSpots.push({ id: 's' + i, x: p.x, z: p.z, rot: rnd() * TAU, beach: true, buried: i % 4 === 3 })
  }
  // … und auf der Wiese
  let f = 0
  for (let tries = 0; tries < 500 && f < 16; tries++) {
    const p = polar(((f + rnd()) / 16) * TAU, 10 + rnd() * 28)
    if (!free(p.x, p.z, 0.7, 0.6)) continue
    findSpots.push({ id: 'w' + f, x: p.x, z: p.z, rot: rnd() * TAU, beach: false, buried: false })
    f++
  }
})()

/** Zaunpfosten um den Garten (auch als Hindernis) */
export const fencePosts: Vec[] = []
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * TAU
  // Öffnung zum Haus hin (Osten)
  if (Math.abs(a) < 0.5 || Math.abs(a - TAU) < 0.5) continue
  fencePosts.push({ x: GARDEN.x + Math.cos(a) * 3.1, z: GARDEN.z + Math.sin(a) * 2.9 })
}

export const islandColliders: Collider[] = [
  { x: 0, z: 0, r: 3.5, h: 5.8 },
  ...sites.map((s) => ({ x: s.x, z: s.z, r: s.radius, h: s.height, site: s.id })),
  ...natureColliders,
  ...pieces.flatMap((pc): Collider[] => {
    const at = (lx: number, lz: number, r: number, h = pc.h): Collider => {
      const c = Math.cos(pc.rot)
      const sn = Math.sin(pc.rot)
      return { x: pc.x + lx * c + lz * sn, z: pc.z - lx * sn + lz * c, r, h: h || undefined, site: pc.site.id }
    }
    if (pc.kind === 'stadtzeile') return [at(-2.9, 0, 1.55, 6.5), at(0, 0, 1.55, 7.5), at(2.9, 0, 1.55, 6.5)]
    if (pc.kind === 'lichterbogen') return [at(-2.05, 0, 0.3, 0), at(2.05, 0, 0.3, 0)]
    if (pc.kind === 'promenade') return [at(-2.2, 0.4, 0.75, 0)]
    if (pc.kind === 'pavillon') return [0, 1, 2, 3, 4, 5].map((i) => at(Math.cos((i / 6) * TAU) * 1.9, Math.sin((i / 6) * TAU) * 1.9, 0.22, i === 0 ? 4.2 : 0))
    return pc.r > 0 ? [at(0, 0, pc.r)] : []
  }),
  ...fencePosts.map((f) => ({ x: f.x, z: f.z, r: 0.42 })),
  // Briefkasten neben dem Platz
  { x: 3.3, z: 6.4, r: 0.35 },
  // Bank
  { x: -3.6, z: 6.6, r: 0.8 },
]

/** Möbel im Haus (Koordinaten relativ zur Raum-Mitte) */
export const homeColliders: Collider[] = [
  { x: HOME.x - 1.9, z: HOME.z - 2.4, r: 0.95 },
  { x: HOME.x - 0.7, z: HOME.z - 2.4, r: 0.95 },
  { x: HOME.x + 2.85, z: HOME.z - 0.6, r: 0.85 },
  { x: HOME.x - 2.7, z: HOME.z + 1.4, r: 0.6 },
  { x: HOME.x + 2.85, z: HOME.z - 2.85, r: 0.4 },
]
/** Möbel in den anderen Häusern (je Einrichtung; relativ zur Raum-Mitte) */
const ROOM_BLOCKS: Record<string, [number, number, number][]> = {
  cafe: [
    [-1.9, -2.5, 1.0],
    [-0.4, -2.5, 1.0],
    [1.3, -0.6, 0.85],
    [-2.6, 1.0, 0.7],
    [2.8, -2.8, 0.45],
  ],
  loft: [
    [-2.2, -2.4, 1.0],
    [-1.0, -2.4, 0.9],
    [2.6, -2.5, 0.8],
    [2.7, 0.9, 0.6],
  ],
  kueche: [
    [-2.2, -2.7, 0.9],
    [-0.8, -2.7, 0.9],
    [0.6, -2.7, 0.9],
    [0.6, 0.3, 1.25],
    [2.8, -2.6, 0.5],
  ],
  musik: [
    [-1.9, -2.4, 1.1],
    [-0.9, -2.5, 1.0],
    [2.6, -1.2, 0.8],
    [-2.7, 1.2, 0.55],
  ],
  stube: [
    [2.5, -2.5, 1.0],
    [-2.0, -2.2, 1.0],
    [-2.5, -0.9, 0.9],
    [-1.3, -1.0, 0.9],
  ],
  zimmer: [
    [-1.6, -2.5, 1.0],
    [2.6, -2.4, 0.7],
  ],
}
export const roomColliders = (room: string): Collider[] => (room === 'home' ? homeColliders : (ROOM_BLOCKS[room] ?? []).map(([x, z, r]) => ({ x: HOME.x + x, z: HOME.z + z, r })))
/** Platz einer Erinnerung im Haus (Raumkoordinaten) */
export const roomSpot = (m: MemorySpot): Vec => {
  const at = m.site.q.spots[m.mem.platz] ?? [0, -0.5]
  return { x: HOME.x + at[0], z: HOME.z + at[1] }
}
export const HOME_SPAWN: Vec = { x: HOME.x, z: HOME.z + 1.7 }
export const HOME_EXIT: Vec = { x: HOME.x, z: HOME.z + 2.95 }

/** Schiebt eine Position aus Hindernissen heraus und hält sie auf der Insel bzw. im Raum. */
export function resolvePosition(p: { x: number; z: number }, radius: number, unlocked: (id: string) => boolean, swim = false) {
  if (worldState.interior) {
    for (const c of roomColliders(worldState.room)) push(p, c, radius)
    p.x = Math.min(HOME.x + HOME.halfW - 0.6, Math.max(HOME.x - HOME.halfW + 0.6, p.x))
    p.z = Math.min(HOME.z + HOME.halfD - 0.25, Math.max(HOME.z - HOME.halfD + 0.9, p.z))
    return
  }
  for (const c of islandColliders) {
    if (c.site && !unlocked(c.site)) {
      push(p, { x: c.x, z: c.z, r: 0.7 }, radius)
      continue
    }
    push(p, c, radius)
  }
  const r = Math.hypot(p.x, p.z)
  if (swim) {
    // er darf ins Wasser: erst weit draußen ist Schluss
    if (r > G.swim) {
      p.x *= G.swim / r
      p.z *= G.swim / r
    }
    return
  }
  if (r > G.walk) {
    const dock = p.z > 0 && Math.abs(p.x) < 1.15 && p.z < G.radius + G.dockLen - 1.2
    if (dock) p.x = Math.min(1.15, Math.max(-1.15, p.x))
    else if (p.z > 0 && Math.abs(p.x) < 1.6 && p.z < G.radius + G.dockLen) {
      // am Stegrand: nicht ins Wasser rutschen
      p.x = Math.min(1.15, Math.max(-1.15, p.x))
      p.z = Math.min(G.radius + G.dockLen - 1.2, p.z)
    } else {
      p.x *= G.walk / r
      p.z *= G.walk / r
    }
  }
}

function push(p: { x: number; z: number }, c: Collider, radius: number) {
  const dx = p.x - c.x
  const dz = p.z - c.z
  const min = c.r + radius
  const d2 = dx * dx + dz * dz
  if (d2 < min * min && d2 > 1e-6) {
    const d = Math.sqrt(d2)
    p.x = c.x + (dx / d) * min
    p.z = c.z + (dz / d) * min
  }
}

// ---------------------------------------------------------------- Wegfindung

/**
 * Einfache Route über den Rundweg: erst zum Ring, dann den kürzeren Bogen entlang,
 * dann zum Ziel. Reicht für Herzspur, Karte und Annas Laufwege.
 */
export function route(from: Vec, to: Vec): Vec[] {
  if (dist(from, to) < 9) return [to]
  const out: Vec[] = []
  const rf = Math.hypot(from.x, from.z)
  const rt = Math.hypot(to.x, to.z)
  let a = bearing(from.x, from.z)
  let b = bearing(to.x, to.z)
  // innen (Platz, Haustür) und auf dem Steg führt der Weg über die Südachse
  const southAxis = (p: Vec, r: number) => r < G.plaza + 3 || (p.z > G.radius - 2 && Math.abs(p.x) < 3)
  const viaSouthFrom = southAxis(from, rf)
  const viaSouthTo = southAxis(to, rt)
  if (viaSouthFrom && viaSouthTo) return [to]
  if (viaSouthFrom) a = 0
  if (viaSouthTo) b = 0
  if (Math.abs(rf - G.ring) > 1.5 || viaSouthFrom) out.push(polar(a, G.ring))
  let d = b - a
  while (d > Math.PI) d -= TAU
  while (d < -Math.PI) d += TAU
  const steps = Math.max(1, Math.ceil(Math.abs(d) / 0.14))
  for (let i = 1; i <= steps; i++) out.push(polar(a + (d * i) / steps, G.ring))
  out.push(to)
  return out
}

/** Punkte im festen Abstand entlang einer Route (für die Herzspur) */
export function samplePath(from: Vec, pts: Vec[], spacing: number, first: number, max: number): Vec[] {
  const out: Vec[] = []
  let prev = from
  let next = first
  let walked = 0
  for (const p of pts) {
    const seg = dist(prev, p)
    while (walked + seg >= next && out.length < max) {
      const t = (next - walked) / seg
      out.push({ x: prev.x + (p.x - prev.x) * t, z: prev.z + (p.z - prev.z) * t })
      next += spacing
    }
    walked += seg
    prev = p
    if (out.length >= max) break
  }
  return out
}
