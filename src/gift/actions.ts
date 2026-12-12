import { chime, pop, sparkle } from '../audio/sound'
import { HOME } from './config'
import { runtime } from './runtime'
import { chapters, datumText, spiel, splitText, type Chapter, type Line, type Photo } from './story'
import { busy, currentChapter, levelInfo, useGift, type Page } from './store'
import { DOOR, DOOR_STAND, HOME_EXIT, HOME_SPAWN, dist, siteById, sites, worldState, type Site, type Vec } from './world'

/**
 * Alles, was im Spiel „passiert“: ansprechen, anschauen, Haus betreten,
 * Kapitel freischalten. Die Oberfläche ruft nur diese Funktionen auf.
 */

// ---------------------------------------------------------------- Dinge zum Antippen

export interface Interactable {
  id: string
  label: string
  x: number
  z: number
  /** Höhe und Breite fürs Antippen auf dem Bildschirm */
  h: number
  r: number
  /** hier stellt sich die Figur hin */
  stand: Vec
}

/** Plätze für Bilderrahmen an der Rückwand (drei Reihen, von oben nach unten) */
export const FRAME_SLOTS = 9
export function frameSlot(i: number) {
  const col = i % 3
  const row = Math.floor(i / 3) % 3
  return { x: HOME.x - 2 + col * 2, y: 4.35 - row * 1.15, z: HOME.z - HOME.halfD + 0.12 }
}

export function interactables(): Interactable[] {
  const s = useGift.getState()
  if (s.scene === 'home') {
    const list: Interactable[] = [{ id: 'exit', label: 'Rausgehen', x: HOME_EXIT.x, z: HOME_EXIT.z, h: 0.4, r: 0.9, stand: HOME_EXIT }]
    s.done.slice(0, FRAME_SLOTS).forEach((id, i) => {
      const f = frameSlot(i)
      list.push({ id: 'foto:' + id, label: 'Anschauen', x: f.x, z: f.z, h: f.y + 0.5, r: 0.6, stand: { x: f.x, z: f.z + 2.2 } })
    })
    return list
  }
  const a = runtime.anna
  const p = runtime.player
  const list: Interactable[] = [
    { id: 'anna', label: 'Reden', x: a.x, z: a.z, h: 2.1, r: 0.55, stand: towards(a, p, 1.55) },
    { id: 'door', label: 'Reingehen', x: DOOR.x, z: DOOR.z, h: 2.4, r: 0.7, stand: DOOR_STAND },
  ]
  for (const site of sites) {
    const open = s.done.includes(site.id)
    list.push({ id: site.id, label: open ? 'Anschauen' : 'Was ist hier?', x: site.x, z: site.z, h: open ? site.height : 1.6, r: open ? site.radius : 0.8, stand: site.stand })
  }
  return list
}

function towards(from: Vec, to: Vec, d: number): Vec {
  const dx = to.x - from.x
  const dz = to.z - from.z
  const l = Math.hypot(dx, dz) || 1
  return { x: from.x + (dx / l) * d, z: from.z + (dz / l) * d }
}

export function interact(id: string) {
  const s = useGift.getState()
  if (busy(s)) return
  runtime.target = null
  runtime.pending = null
  if (id === 'anna') return talkToAnna()
  if (id === 'door') return enterHome()
  if (id === 'exit') return leaveHome()
  if (id.startsWith('foto:')) {
    const ch = chapters.find((c) => c.id === id.slice(5))
    if (ch) showPhotos(ch.fotos)
    return
  }
  const site = siteById.get(id)
  if (site) lookAtSite(site)
}

// ---------------------------------------------------------------- Sprechen

function toPages(lines: Line[]): Page[] {
  return lines.flatMap((l) => splitText(l.text).map((text, i, all) => ({ wer: l.wer, text, gefuehl: i === all.length - 1 ? l.gefuehl : undefined })))
}

export function say(pages: Page[], focus: { x: number; z: number; h: number } | null, onEnd?: () => void) {
  if (!pages.length) return onEnd?.()
  runtime.focus = focus
  runtime.target = null
  useGift.setState({ dialog: { pages, index: 0, onEnd } })
}

const annaFocus = () => ({ x: runtime.anna.x, z: runtime.anna.z, h: 2 })

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function talkToAnna() {
  const s = useGift.getState()
  if (s.stage === 'intro') {
    return say(toPages(spiel.intro), annaFocus(), () => useGift.setState({ stage: 'brief' }))
  }
  const ch = currentChapter(s)
  if (s.stage === 'weg' && ch) {
    const site = siteById.get(ch.id)!
    if (runtime.anna.arrived && dist(runtime.anna, site.wait) < 2.5) return chapterTalk(ch, site)
    const line = spiel.unterwegs[Math.floor(Math.random() * spiel.unterwegs.length)]
    return say(toPages([{ wer: 'anna', text: line, gefuehl: 'note' }]), annaFocus())
  }
  // freies Gespräch: jeden Tag ein neuer Satz
  let { date, idx } = s.daily
  if (date !== today()) {
    idx = (idx + 1) % spiel.tagessaetze.length
    date = today()
    useGift.setState({ daily: { date, idx } })
  }
  say(toPages([{ wer: 'anna', text: spiel.tagessaetze[Math.max(0, idx)], gefuehl: 'herz' }]), annaFocus())
}

function chapterTalk(ch: Chapter, site: Site) {
  const pages = toPages(ch.geschichte)
  if (pages[0]) pages[0].tag = `${datumText(ch.datum)} · ${ch.ort}`
  if (ch.frage) {
    pages.push({
      wer: 'anna',
      text: ch.frage.text,
      gefuehl: 'frage',
      choices: ch.frage.antworten.map((a) => ({ text: a.text, reply: toPages([{ wer: 'anna', text: a.reaktion, gefuehl: a.gefuehl }]) })),
    })
  }
  say(pages, annaFocus(), () => unlockChapter(ch, site))
}

function lookAtSite(site: Site) {
  const s = useGift.getState()
  const focus = { x: site.x, z: site.z, h: site.height }
  if (!s.done.includes(site.id)) {
    const ch = currentChapter(s)
    if (s.stage === 'weg' && ch?.id === site.id && runtime.anna.arrived) return chapterTalk(ch, site)
    return say([{ wer: 'erzaehler', text: spiel.ortGesperrt }], { ...focus, h: 1.6 })
  }
  const ch = site.chapter
  const pages: Page[] = [{ wer: 'erzaehler', text: ch.titel, tag: `${datumText(ch.datum)} · ${ch.ort}` }, ...toPages(ch.geschichte)]
  say(pages, focus, () => showPhotos(ch.fotos))
}

// ---------------------------------------------------------------- Kapitel freischalten

function unlockChapter(ch: Chapter, site: Site) {
  const s = useGift.getState()
  if (s.done.includes(ch.id)) return
  const before = levelInfo(s.done.length, s.hearts.length).level
  const done = [...s.done, ch.id]
  const after = levelInfo(done.length, s.hearts.length).level
  const more = chapters.some((c) => !done.includes(c.id))
  const quick = s.settings.reducedMotion
  useGift.setState({ done, stage: more ? 'brief' : 'frei', unlock: { id: ch.id, at: performance.now() } })
  runtime.cine = { x: site.x, z: site.z, h: site.height, until: runtime.time + (quick ? 1.2 : 3.4) }
  sparkle()
  chime([523.3, 659.3, 784, 1046.5], 0.11, 0.12)
  window.setTimeout(
    () => {
      useGift.setState({ unlock: null })
      showPhotos(ch.fotos, () => {
        chime([784, 987.8, 1174.7, 1568], 0.1, 0.11)
        useGift.setState({ reward: { levelUp: after > before ? spiel.levels[after] : null, text: ch.titel } })
      })
    },
    quick ? 1200 : 3400,
  )
}

export function showPhotos(list: Photo[], onEnd?: () => void) {
  if (!list.length) return onEnd?.()
  useGift.setState({ photos: { list, index: 0, onEnd } })
}

export function closeReward() {
  pop(1.2)
  const s = useGift.getState()
  useGift.setState({ reward: null, heartBump: s.heartBump + 1 })
}

export function closeLetter() {
  pop(1.1)
  useGift.setState({ letter: null, stage: 'weg' })
}

/** kleines Herz am Wegesrand eingesammelt */
export function collectHeart(id: string) {
  const s = useGift.getState()
  if (s.hearts.includes(id)) return
  const before = levelInfo(s.done.length, s.hearts.length).level
  const hearts = [...s.hearts, id]
  const after = levelInfo(s.done.length, hearts.length).level
  chime([880, 1174.7, 1568], 0.07, 0.1)
  useGift.setState({ hearts, heartBump: s.heartBump + 1 })
  if (after > before && !busy(s)) useGift.setState({ reward: { levelUp: spiel.levels[after], text: 'Herz gefunden' } })
}

// ---------------------------------------------------------------- Haus

function swapScene(apply: () => void) {
  const quick = useGift.getState().settings.reducedMotion
  pop(0.7)
  useGift.setState({ fade: true })
  window.setTimeout(
    () => {
      apply()
      runtime.target = null
      runtime.pending = null
      runtime.speed = 0
      window.setTimeout(() => useGift.setState({ fade: false }), 160)
    },
    quick ? 60 : 330,
  )
}

function enterHome() {
  swapScene(() => {
    worldState.interior = true
    runtime.player.set(HOME_SPAWN.x, 0, HOME_SPAWN.z)
    runtime.playerYaw = Math.PI
    useGift.setState({ scene: 'home' })
  })
}

function leaveHome() {
  swapScene(() => {
    worldState.interior = false
    runtime.player.set(runtime.returnTo.x, 0, runtime.returnTo.z)
    runtime.playerYaw = 0
    runtime.camYaw = Math.PI
    useGift.setState({ scene: 'island' })
  })
}

// ---------------------------------------------------------------- Führung

/** Wohin soll er gerade laufen? */
export function missionTarget(): Vec | null {
  const s = useGift.getState()
  if (s.scene !== 'island') return null
  if (s.stage === 'intro') return { x: runtime.anna.x, z: runtime.anna.z }
  const ch = currentChapter(s)
  if (s.stage === 'weg' && ch) return siteById.get(ch.id)!.stand
  return null
}

export function missionText(s = useGift.getState()): string {
  if (s.scene === 'home') return 'Unser Zuhause'
  if (s.stage === 'intro') return `${spiel.anna.name} wartet am Steg auf dich`
  if (s.stage === 'brief') return 'Gleich kommt Post …'
  if (s.stage === 'weg') return `Folge den Herzen zu ${spiel.anna.name}`
  return 'Lauf herum, wie du magst'
}
