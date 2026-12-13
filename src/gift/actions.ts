import { chime, pop, sparkle } from '../audio/sound'
import { HOME } from './config'
import { canFish, cast, line, pull } from './fishing'
import { groveKey } from './Garden'
import { addItem, bump, checkStamps, equip, findsLeft, giveTool, pendingToolGift, pickUp, plotStage, startAct, toast, today } from './inventory'
import { runtime } from './runtime'
import { pour, rustle, thud } from './sounds'
import { chapterById, chapters, datumText, memKey, memoriesOf, personById, spiel, splitText, type Chapter, type GameKind, type Line, type Photo } from './story'
import { busy, currentChapter, foundIn, levelInfo, searchChapter, useGift, type Page } from './store'
import { THINGS } from './things'
import { DOOR, DOOR_STAND, HOME_EXIT, HOME_SPAWN, beds, dist, holeSpots, memorySpots, plantSpots, plots, roomOfMemory, roomSpot, siteById, sites, spotByKey, trees, worldState, type Bed, type MemorySpot, type PlantSpot, type Site, type Tree, type Vec } from './world'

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
  /** lässt sich nicht antippen, nur über den Knopf auslösen (z. B. Bäume) */
  noPick?: boolean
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
    // ein Platz pro Spalte: von dort blättert man durch die ganze Bilderwand (auch über Möbel hinweg)
    roomFrames(s.room, s.done, s.hearts).forEach((fr, i) => {
      if (i >= 3) return
      const f = frameSlot(i)
      list.push({ id: 'foto:' + fr.id, label: 'Fotos anschauen', x: f.x, z: f.z, h: f.y + 0.5, r: 1.35, stand: { x: f.x, z: f.z + 2.4 } })
    })
    for (const m of memorySpots) {
      if (!m.inside || roomOfMemory(m) !== s.room || !s.done.includes(m.site.id)) continue
      const at = roomSpot(m)
      list.push({ id: m.key, label: memoryLabel(m, s.hearts, 'Was ist das?'), x: at.x, z: at.z, h: 1.3, r: 0.75, stand: towards(at, runtime.player, 1.45) })
    }
    return list
  }
  const a = runtime.anna
  const p = runtime.player
  // im Wasser gibt es nichts zu tun außer schwimmen
  if (runtime.swimming) return []
  const list: Interactable[] = [
    { id: 'anna', label: 'Reden', x: a.x, z: a.z, h: 2.1, r: 0.55, stand: towards(a, p, 1.55) },
    { id: 'door', label: 'Reingehen', x: DOOR.x, z: DOOR.z, h: 2.4, r: 0.7, stand: DOOR_STAND },
  ]
  for (const site of sites) {
    if (s.done.includes(site.id)) list.push({ id: 'tuer:' + site.id, label: 'Reingehen', x: site.door.x, z: site.door.z, h: 2.4, r: 0.7, stand: site.stand })
    else list.push({ id: site.id, label: 'Was ist hier?', x: site.x, z: site.z, h: 1.6, r: 0.8, stand: site.stand })
  }
  for (const m of memorySpots) {
    if (m.inside || !s.done.includes(m.site.id)) continue
    list.push({ id: m.key, label: memoryLabel(m, s.hearts, 'Erinnerung'), x: m.x, z: m.z, h: 1.7, r: 0.5, stand: towards(m, p, 1.5) })
  }
  // die anderen Leute auf der Insel
  for (const [id, n] of Object.entries(runtime.npcs)) {
    if (n.shown) list.push({ id: 'npc:' + id, label: 'Reden', x: n.x, z: n.z, h: 2.1, r: 0.55, stand: towards(n, p, 1.55) })
  }
  // botanischer Garten: Pflanzen anschauen, Bäume pflanzen und gießen
  for (const pl of plantSpots) {
    if (s.done.includes(pl.site.id) && Math.abs(pl.x - p.x) < 9 && Math.abs(pl.z - p.z) < 9) list.push({ id: 'pflanze:' + pl.id, label: 'Was wächst hier?', x: pl.x, z: pl.z, h: 1.4, r: 0.8, stand: towards(pl, p, pl.id === 'seerose' ? 3.3 : 1.7) })
  }
  for (const h of holeSpots) {
    if (!s.done.includes(h.site.id)) continue
    const stage = plotStage(s.plots[groveKey(h.id)])
    if (stage < 2) list.push({ id: 'loch:' + h.id, label: stage === 0 ? 'Baum pflanzen' : 'Gießen', x: h.x, z: h.z, h: 0.8, r: 0.6, stand: towards(h, p, 1.25) })
  }
  // Fundstücke nur in der Nähe
  for (const f of findsLeft()) {
    if (Math.abs(f.x - p.x) < 5 && Math.abs(f.z - p.z) < 5) list.push({ id: 'fund:' + f.id, label: f.buried ? 'Im Sand graben' : 'Aufheben', x: f.x, z: f.z, h: 0.5, r: 0.35, stand: towards(f, p, 0.85) })
  }
  // Angeln geht vor allem anderen, solange die Schnur im Wasser ist
  if (line.phase !== 'aus') return [{ id: 'angeln', label: s.fishing === 'biss' ? 'Jetzt einholen!' : 'Einholen', x: p.x, z: p.z, h: 0, r: 9, stand: p, noPick: true }]
  if (s.tools.includes('giesskanne')) {
    for (const b of beds) if (!s.beds.includes(b.id)) list.push({ id: 'beet:' + b.id, label: 'Gießen', x: b.x, z: b.z, h: 0.7, r: 0.9, stand: towards(b, p, 1.5) })
  }
  const now = Date.now()
  for (const pl of plots) {
    const stage = plotStage(s.plots[pl.id], now)
    let label = ''
    if (stage === 0 && s.tools.includes('schaufel')) label = 'Pflanzen'
    else if (stage === 1 && s.tools.includes('giesskanne')) label = 'Gießen'
    else if (stage === 4) label = 'Pflücken'
    if (label) list.push({ id: 'acker:' + pl.id, label, x: pl.x, z: pl.z, h: 0.6, r: 0.45, stand: towards(pl, p, 1.05) })
  }
  // Bäume nur in der Nähe (per Knopf)
  for (const t of trees) {
    if (Math.abs(t.x - p.x) < 4 && Math.abs(t.z - p.z) < 4) list.push({ id: 'baum:' + t.id, label: 'Schütteln', x: t.x, z: t.z, h: 2, r: 0.5 * t.s, stand: towards(t, p, 0.5 * t.s + 0.75), noPick: true })
  }
  if (s.tool === 'angel' && canFish()) list.push({ id: 'angeln', label: 'Auswerfen', x: p.x, z: p.z, h: 0, r: -2.2, stand: p, noPick: true })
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
  if (id === 'angeln') return line.phase === 'aus' ? cast() : pull()
  if (runtime.act) return
  if (id === 'anna') return talkToAnna()
  if (id.startsWith('npc:')) return talkToPerson(id.slice(4))
  if (id.startsWith('pflanze:')) {
    const pl = plantSpots.find((x) => x.id === id.slice(8))
    return pl && lookAtPlant(pl)
  }
  if (id.startsWith('loch:')) {
    const h = holeSpots.find((x) => x.id === id.slice(5))
    return h && plantTree(h)
  }
  if (id.startsWith('beet:')) {
    const b = beds.find((x) => x.id === id.slice(5))
    return b && waterBed(b)
  }
  if (id.startsWith('acker:')) return workPlot(id.slice(6))
  if (id.startsWith('baum:')) {
    const t = trees.find((x) => x.id === id.slice(5))
    return t && shakeTree(t)
  }
  if (id === 'door') return enterRoom('home')
  if (id.startsWith('tuer:')) return enterRoom(id.slice(5))
  if (id === 'exit') return leaveRoom()
  if (id.startsWith('fund:')) return pickUp(id.slice(5))
  if (id.startsWith('foto:')) {
    const all = roomFrames(s.room, s.done, s.hearts)
    const at = all.findIndex((f) => f.id === id.slice(5))
    // nur die Bilder dieses Rahmens und der beiden darunter und darüber (dieselbe Spalte)
    if (at >= 0) showPhotos(all.filter((_, i) => i % 3 === at % 3).flatMap((f) => f.fotos))
    return
  }
  const spot = spotByKey.get(id)
  if (spot) return openMemory(spot)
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

function talkToAnna() {
  const s = useGift.getState()
  if (s.stage === 'intro') {
    return say(toPages(spiel.intro), annaFocus(), () => useGift.setState({ stage: 'brief' }))
  }
  const ch = currentChapter(s)
  if (s.stage === 'weg' && ch) {
    const site = siteById.get(ch.id)!
    if (runtime.anna.arrived && dist(runtime.anna, site.wait) < 2.5) return chapterTalk(ch, site)
    if (offerToolGift()) return
    const line = spiel.unterwegs[Math.floor(Math.random() * spiel.unterwegs.length)]
    return say(toPages([{ wer: 'anna', text: line, gefuehl: 'note' }]), annaFocus())
  }
  // steht noch ein Geschenk aus?
  if (offerToolGift()) return
  const search = searchChapter(s)
  if (s.stage === 'suche' && search) {
    const left = memorySpots.filter((m) => m.site.id === search.id && !s.hearts.includes(m.key))
    const onlyInside = left.length > 0 && left.every((m) => m.inside)
    const onlyHome = left.length > 0 && left.every((m) => m.home)
    const text = onlyHome ? spiel.suche.zuhause : onlyInside ? spiel.suche.drinnen : spiel.suche.draussen[Math.floor(Math.random() * spiel.suche.draussen.length)]
    return say(toPages([{ wer: 'anna', text, gefuehl: 'note' }]), annaFocus())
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
  const n = memoriesOf(ch).length
  const pages = toPages(ch.geschichte.map((l) => ({ ...l, text: l.text.replace('{n}', NUMBERS[n] ?? String(n)) })))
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
}

const NUMBERS = ['keine', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn']

// ---------------------------------------------------------------- Erinnerungen finden

const GAME_LABEL: Record<GameKind, string> = { gitarre: 'Gitarre spielen', bagel: 'Bagel machen', kakao: 'Kakao trinken', mahlen: 'Pfeffer mahlen', tanzen: 'Tanzen' }
function memoryLabel(m: MemorySpot, hearts: string[], fresh: string) {
  if (!hearts.includes(m.key)) return fresh
  return m.mem.spiel ? GAME_LABEL[m.mem.spiel] : 'Anschauen'
}

/** Ein kleines Spiel starten; danach sagt Anna etwas dazu */
function playGame(kind: GameKind, focus: { x: number; z: number; h: number } | null, onEnd?: () => void) {
  useGift.setState({
    game: {
      kind,
      onDone: (result) => {
        useGift.setState({ game: null })
        let text = spiel[kind].fertig as string | string[]
        if (kind === 'bagel') {
          const b = spiel.bagel
          const likeThen = !!result && ['Frischkäse', 'Lachs', 'Granatapfel'].every((x) => result.includes(x))
          text = likeThen ? b.wieDamals : b.fertig[Math.floor(Math.random() * b.fertig.length)]
          addItem('bagel')
          bump('bagel')
        } else bump(kind)
        chime([659.3, 880, 1174.7], 0.1, 0.1)
        say(toPages([{ wer: 'anna', text: text as string, gefuehl: kind === 'tanzen' || kind === 'mahlen' ? 'lachen' : 'herz' }]), focus, onEnd)
      },
    },
  })
}

/** Eine Erinnerung im Viertel oder im Haus: erst Annas Sätze, dann (falls dabei) ein kleines Spiel, dann die Fotos */
function openMemory(m: MemorySpot) {
  const s = useGift.getState()
  const first = !s.hearts.includes(m.key)
  const at = m.inside ? roomSpot(m) : m
  const focus = { x: at.x, z: at.z, h: 1.5 }
  const kind = m.mem.spiel
  // schon gefunden: das Spiel geht jederzeit wieder (Bagels machen, Gitarre spielen …)
  if (!first && kind) return playGame(kind, focus)
  const pages = toPages(m.mem.text)
  if (pages[0]) pages[0].tag = `${m.site.chapter.ort} · ${m.mem.titel}`
  if (first) {
    sparkle()
    runtime.fx.push({ kind: 'funkeln', x: at.x, y: 1.2, z: at.z, n: 12 })
  }
  const photos = () => showPhotos(m.mem.fotos, () => first && foundMemory(m))
  say(pages, focus, () => (kind ? playGame(kind, focus, photos) : photos()))
}

// ---------------------------------------------------------------- Leute, Pflanzen, Bäume

function talkToPerson(id: string) {
  const p = personById.get(id)
  const at = runtime.npcs[id]
  if (!p || !at) return
  const s = useGift.getState()
  const n = s.counts['rede:' + id] ?? 0
  const text = p.saetze[n % p.saetze.length]
  useGift.setState({ counts: { ...s.counts, ['rede:' + id]: n + 1 } })
  say(toPages([{ wer: id, text, gefuehl: n % 3 === 0 ? 'lachen' : undefined }]), { x: at.x, z: at.z, h: 2 }, () => {
    if (n === 0) bump('leute')
  })
}

function lookAtPlant(pl: PlantSpot) {
  const info = spiel.pflanzen.find((x) => x.id === pl.id)
  if (!info) return
  const s = useGift.getState()
  const key = 'p:' + pl.id
  const fresh = !s.notes.includes(key)
  const pages = toPages([{ wer: 'anna', text: info.text, gefuehl: 'note' }])
  if (pages[0]) pages[0].tag = `${pl.site.chapter.ort} · ${info.name}`
  if (fresh) runtime.fx.push({ kind: 'funkeln', x: pl.x, y: 1.3, z: pl.z, n: 8 })
  say(pages, { x: pl.x, z: pl.z, h: 1.4 }, () => {
    if (!fresh) return
    const notes = [...useGift.getState().notes, key]
    useGift.setState({ notes })
    const seen = notes.filter((x) => x.startsWith('p:')).length
    bump('pflanzenschau')
    if (seen >= spiel.pflanzen.length) say(toPages([{ wer: 'anna', text: spiel.garten.alle, gefuehl: 'herz' }]), null)
    else toast(`${info.name} entdeckt (${seen}/${spiel.pflanzen.length})`, 'blume')
  })
}

function plantTree(h: PlantSpot) {
  const s = useGift.getState()
  const key = groveKey(h.id)
  const stage = plotStage(s.plots[key])
  if (stage === 0) {
    startAct('graben', 1300, h)
    thud()
    window.setTimeout(() => thud(1.2), 450)
    runtime.fx.push({ kind: 'erde', x: h.x, y: 0.1, z: h.z, n: 8 })
    window.setTimeout(() => {
      const st = useGift.getState()
      useGift.setState({ plots: { ...st.plots, [key]: { art: 0, t: Date.now(), w: 0 } } })
      pop(1.5)
      bump('baumpflanzen')
      say(toPages([{ wer: 'anna', text: spiel.garten.gepflanzt, gefuehl: 'herz' }]), { x: h.x, z: h.z, h: 1.2 }, () => toast('Jetzt braucht der Setzling Wasser.', 'giesskanne'))
    }, 1000)
    return
  }
  if (stage === 1) {
    if (s.tools.includes('giesskanne')) equip('giesskanne')
    startAct('giessen', 1500, h)
    pour()
    runtime.fx.push({ kind: 'wasser', x: h.x, y: 0, z: h.z, n: 12 })
    window.setTimeout(() => {
      const st = useGift.getState()
      const cur = st.plots[key]
      if (!cur) return
      useGift.setState({ plots: { ...st.plots, [key]: { ...cur, w: Date.now() } } })
      sparkle()
      runtime.fx.push({ kind: 'funkeln', x: h.x, y: 0.8, z: h.z, n: 10 })
      toast('Gegossen. Schau zu, wie er wächst!', 'giesskanne')
    }, 1150)
  }
}

function foundMemory(m: MemorySpot) {
  const s = useGift.getState()
  if (s.hearts.includes(m.key)) return
  const ch = m.site.chapter
  const before = levelInfo(s.done.length, s.hearts.length).level
  const hearts = [...s.hearts, m.key]
  const after = levelInfo(s.done.length, hearts.length).level
  const total = memoriesOf(ch).length
  const found = foundIn(ch, hearts)
  chime([784, 987.8, 1174.7, 1568], 0.1, 0.11)
  startAct('freude', 1400)
  if (found >= total) {
    // Abschluss der Station: das Bild des Ortes (falls noch nicht gesehen), ein Satz, dann die Belohnung
    const more = chapters.some((c) => !s.done.includes(c.id))
    const seen = new Set(memoriesOf(ch).flatMap((x) => x.fotos.map((f) => f.datei)))
    useGift.setState({ hearts, heartBump: s.heartBump + 1 })
    const finish = () =>
      useGift.setState({
        stage: useGift.getState().stage === 'suche' ? (more ? 'brief' : 'frei') : useGift.getState().stage,
        reward: { levelUp: after > before ? spiel.levels[after] : null, text: `${ch.ort} ist geschafft!`, sub: `Alle ${NUMBERS[total] ?? total} Erinnerungen gefunden.` },
      })
    showPhotos(
      ch.fotos.filter((f) => !seen.has(f.datei)),
      () => say([{ wer: 'erzaehler', text: spiel.suche.geschafft.replace('{ort}', ch.ort) }], null, finish),
    )
    return
  }
  useGift.setState({ hearts, heartBump: s.heartBump + 1 })
  toast(`Erinnerung ${found} von ${total} in ${ch.ort}`, 'herz')
  if (after > before) useGift.setState({ reward: { levelUp: spiel.levels[after], text: m.mem.titel } })
}

/** Bilder an der Wand: zuhause je Ort eins, in den anderen Häusern die gefundenen Erinnerungen */
export function roomFrames(room: string, done: string[], hearts: string[]): { id: string; fotos: Photo[] }[] {
  if (room === 'home')
    return done
      .map((id) => chapterById.get(id))
      .filter((c): c is Chapter => !!c)
      .slice(0, FRAME_SLOTS)
      .map((c) => {
        // je Ort ein Rahmen: das Bild des Ortes und alles, was in der Wohnung dazu gefunden wurde
        const mine = memoriesOf(c).filter((m) => m.fotos.length && hearts.includes(memKey(m.id)))
        const here = [...c.fotos, ...mine.filter((m) => m.zuhause).flatMap((m) => m.fotos)]
        return { id: c.id, fotos: here.length ? here : mine.flatMap((m) => m.fotos).slice(0, 1) }
      })
  const ch = chapterById.get(room)
  if (!ch) return []
  const found = memoriesOf(ch).filter((m) => !m.zuhause && m.fotos.length && hearts.includes(memKey(m.id)))
  // sind alle gefunden, hängen auch die übrigen Bilder des Ortes an der Wand
  const extra = found.length && foundIn(ch, hearts) >= memoriesOf(ch).length ? (ch.wand ?? []).map((p, i) => ({ id: 'wand' + i, fotos: [p] })) : []
  return [...found.map((m) => ({ id: m.id, fotos: m.fotos })), ...extra].slice(0, FRAME_SLOTS)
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
  const search = memoriesOf(ch).length > 0
  useGift.setState({ done, stage: search ? 'suche' : more ? 'brief' : 'frei', unlock: { id: ch.id, at: performance.now() } })
  runtime.cine = { x: site.x, z: site.z, h: site.height, until: runtime.time + (quick ? 1.2 : 3.4) }
  sparkle()
  chime([523.3, 659.3, 784, 1046.5], 0.11, 0.12)
  window.setTimeout(
    () => {
      useGift.setState({ unlock: null })
      if (search) return say([{ wer: 'erzaehler', text: `${ch.ort} ist aufgewacht! Finde die ${memoriesOf(ch).length} Erinnerungen. Sie funkeln golden.` }], null)
      showPhotos(ch.fotos, () => {
        chime([784, 987.8, 1174.7, 1568], 0.1, 0.11)
        useGift.setState({ reward: { levelUp: after > before ? spiel.levels[after] : null, text: ch.titel } })
      })
    },
    quick ? 1200 : 3400,
  )
}

export function showPhotos(all: Photo[], onEnd?: () => void) {
  // jedes Bild nur einmal
  const list = all.filter((p, i) => all.findIndex((o) => o.datei === p.datei) === i)
  if (!list.length) return onEnd?.()
  useGift.setState({ photos: { list, index: 0, onEnd } })
}

export function closeReward() {
  pop(1.2)
  const s = useGift.getState()
  useGift.setState({ reward: null, heartBump: s.heartBump + 1 })
  // nach einem Kapitel hat Anna manchmal noch etwas dabei
  if (dist(runtime.anna, runtime.player) < 9) window.setTimeout(() => !busy() && offerToolGift(), 350)
}

/** Anna schenkt das nächste Werkzeug, wenn eins an der Reihe ist */
function offerToolGift() {
  const gift = pendingToolGift()
  if (!gift) return false
  say(toPages([{ wer: 'anna', text: gift.text, gefuehl: 'herz' }]), annaFocus(), () => giveTool(gift.werkzeug))
  return true
}

// ---------------------------------------------------------------- Gießen, Pflanzen, Schütteln

function waterBed(b: Bed) {
  equip('giesskanne')
  startAct('giessen', 1500, b)
  pour()
  runtime.fx.push({ kind: 'wasser', x: b.x, y: 0, z: b.z, n: 14 })
  window.setTimeout(() => {
    const s = useGift.getState()
    if (s.beds.includes(b.id)) return
    useGift.setState({ beds: [...s.beds, b.id] })
    sparkle()
    runtime.fx.push({ kind: 'funkeln', x: b.x, y: 0.5, z: b.z, n: 10 })
    toast(`Das Beet blüht wieder (${s.beds.length + 1}/${beds.length})`, 'blume')
    checkStamps()
  }, 1150)
}

function workPlot(id: string) {
  const s = useGift.getState()
  const pl = plots.find((x) => x.id === id)
  if (!pl) return
  const stage = plotStage(s.plots[id])
  if (stage === 0) {
    if (!(s.bag.samen > 0)) return say([{ wer: 'erzaehler', text: 'Du hast keine Samen mehr. Schüttel ein paar Bäume!' }], null)
    equip('schaufel')
    startAct('graben', 1300, pl)
    thud()
    window.setTimeout(() => thud(1.2), 450)
    runtime.fx.push({ kind: 'erde', x: pl.x, y: 0.1, z: pl.z, n: 8 })
    window.setTimeout(() => {
      const st = useGift.getState()
      addItem('samen', -1, true)
      useGift.setState({ plots: { ...st.plots, [id]: { art: Math.floor(Math.random() * 5), t: Date.now(), w: 0 } } })
      pop(1.5)
      toast('Gepflanzt! Jetzt braucht es Wasser.', 'samen')
      bump('pflanzen')
    }, 1000)
    return
  }
  if (stage === 1) {
    equip('giesskanne')
    startAct('giessen', 1500, pl)
    pour()
    runtime.fx.push({ kind: 'wasser', x: pl.x, y: 0, z: pl.z, n: 12 })
    window.setTimeout(() => {
      const st = useGift.getState()
      const cur = st.plots[id]
      if (!cur) return
      useGift.setState({ plots: { ...st.plots, [id]: { ...cur, w: Date.now() } } })
      sparkle()
      toast('Gegossen. Schau später wieder vorbei!', 'giesskanne')
    }, 1150)
    return
  }
  if (stage === 4) {
    startAct('pfluecken', 700, pl)
    window.setTimeout(() => {
      const st = useGift.getState()
      const rest = { ...st.plots }
      delete rest[id]
      useGift.setState({ plots: rest })
      runtime.fx.push({ kind: 'funkeln', x: pl.x, y: 0.5, z: pl.z, n: 6 })
      pop(1.6)
      addItem('blume')
      bump('pfluecken')
    }, 450)
  }
}

/** Äpfel wachsen nach (ms) */
const APPLE_MS = 8 * 60_000
export const hasApples = (t: Tree, shaken: Record<string, number>, now = Date.now()) => t.fruit && now - (shaken[t.id] ?? 0) > APPLE_MS

function dayOf(ms: number) {
  const d = new Date(ms)
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

function shakeTree(t: Tree) {
  const s = useGift.getState()
  startAct('schuetteln', 950, t)
  runtime.shake[t.id] = runtime.time
  rustle()
  runtime.fx.push({ kind: 'blatt', x: t.x, y: t.y + (t.pine ? 2.2 : 2.3) * t.s, z: t.z, n: 9, color: t.pine ? 0x4e9b6c : t.color })
  const last = s.shaken[t.id] ?? 0
  const mark = () => useGift.setState((st) => ({ shaken: { ...st.shaken, [t.id]: Date.now() } }))
  window.setTimeout(() => {
    bump('schuetteln')
    if (hasApples(t, s.shaken)) {
      mark()
      runtime.fx.push({ kind: 'apfel', x: t.x, y: t.y + 2.1 * t.s, z: t.z, n: 3 })
      window.setTimeout(() => thud(1.6), 380)
      window.setTimeout(() => {
        addItem('apfel', 3)
        bump('apfel', 3)
      }, 1100)
      return
    }
    if (t.note >= 0 && !s.notes.includes('z' + t.note)) {
      useGift.setState((st) => ({ notes: [...st.notes, 'z' + t.note] }))
      sparkle()
      startAct('freude', 1500)
      useGift.setState({
        card: { icon: 'zettel', kicker: 'Aus dem Baum gefallen', title: `Ein Zettel von ${spiel.anna.name}`, text: spiel.zettel[t.note] ?? '…', onEnd: checkStamps },
      })
      return
    }
    // sonst: einmal am Tag fällt vielleicht etwas herunter
    if (t.fruit || dayOf(last) === today()) return
    mark()
    const r = Math.random()
    if (r < 0.3) {
      pop(1.4)
      addItem('samen')
    }
  }, 480)
}

// ---------------------------------------------------------------- Schenken

/** Kann er Anna gerade etwas geben? */
export const annaNear = () => useGift.getState().scene === 'island' && dist(runtime.anna, runtime.player) < 4.2

export function giveToAnna(item: string) {
  const s = useGift.getState()
  if (!(s.bag[item] > 0) || !THINGS[item]?.gift || !annaNear()) return
  useGift.setState({ bagOpen: false })
  addItem(item, -1, true)
  startAct('geben', 1200, runtime.anna)
  const key = item.startsWith('fisch:') ? 'fisch' : item
  const text = spiel.danke[key] ?? spiel.danke.sonst
  window.setTimeout(() => {
    chime([659.3, 880, 1318.5], 0.1, 0.1)
    say(toPages([{ wer: 'anna', text, gefuehl: item === 'stiefel' ? 'lachen' : 'herz' }]), annaFocus(), () => bump('schenken'))
  }, 500)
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

/** Ein Haus betreten: 'home' oder die Kennung eines Ortes */
function enterRoom(room: string) {
  const site = siteById.get(room)
  swapScene(() => {
    worldState.interior = true
    worldState.room = site ? site.q.room : 'home'
    runtime.returnTo = site ? { x: site.stand.x, z: site.stand.z, yaw: site.rot } : { x: 0, z: 4.4, yaw: 0 }
    runtime.player.set(HOME_SPAWN.x, 0, HOME_SPAWN.z)
    runtime.playerYaw = Math.PI
    useGift.setState({ scene: 'home', room })
  })
}

function leaveRoom() {
  swapScene(() => {
    worldState.interior = false
    const r = runtime.returnTo
    runtime.player.set(r.x, 0, r.z)
    runtime.playerYaw = r.yaw
    runtime.camYaw = r.yaw + Math.PI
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
  const search = searchChapter(s)
  if (s.stage === 'suche' && search) {
    // die nächste Erinnerung, die noch fehlt; liegt nur noch eine im Haus, dann zur Tür
    let best: Vec | null = null
    let bestD = Infinity
    for (const m of memorySpots) {
      if (m.site.id !== search.id || s.hearts.includes(m.key)) continue
      const at = m.home ? DOOR_STAND : m.inside ? m.site.stand : m
      const d = dist(at, runtime.player) + (m.home ? 2000 : m.inside ? 1000 : 0)
      if (d < bestD) {
        bestD = d
        best = at
      }
    }
    return best
  }
  return null
}

export function missionText(s = useGift.getState()): string {
  const search = searchChapter(s)
  if (s.scene === 'home') {
    if (s.stage === 'suche' && search && leftHere(search, s).length) return leftHere(search, s).length > 1 ? 'Hier drin warten Erinnerungen' : 'Hier drin wartet eine Erinnerung'
    if (s.stage === 'weg') return `Geh hinaus: ${spiel.anna.name} wartet draußen`
    if (s.stage === 'brief') return 'Gleich kommt Post …'
    return s.room === 'home' ? 'Unser Zuhause' : (chapterById.get(s.room)?.ort ?? '')
  }
  if (s.stage === 'suche' && search) return `${search.ort}: ${foundIn(search, s.hearts)} von ${memoriesOf(search).length} Erinnerungen`
  if (s.stage === 'intro') return `${spiel.anna.name} wartet am Steg auf dich`
  if (s.stage === 'brief') return 'Gleich kommt Post …'
  if (s.stage === 'weg') return `Folge den Herzen zu ${spiel.anna.name}`
  return 'Lauf herum, wie du magst'
}

/** Erinnerungen der laufenden Suche, die in dem Raum liegen, in dem er gerade steht */
function leftHere(search: Chapter, s = useGift.getState()) {
  return memoriesOf(search).filter((m) => !s.hearts.includes(memKey(m.id)) && (m.zuhause ? s.room === 'home' : !!m.innen && s.room === search.id))
}

/** kurzer Hinweis unter dem Ziel: was genau ist als Nächstes zu tun? */
export function missionHint(s = useGift.getState()): string {
  const search = searchChapter(s)
  if (s.stage === 'suche' && search) {
    const left = memoriesOf(search).filter((m) => !s.hearts.includes(memKey(m.id)))
    if (s.scene === 'home') return leftHere(search, s).length ? 'Schau dich um, was funkelt' : 'Draußen geht es weiter'
    if (left.length && left.every((m) => m.zuhause)) return left.length === 1 ? 'Die letzte wartet bei uns zu Hause' : 'Der Rest wartet bei uns zu Hause'
    if (left.length && left.every((m) => m.innen || m.zuhause)) return left.every((m) => m.innen) && left.length === 1 ? 'Die letzte ist im Haus: geh durch die Tür' : 'Im Haus wartet noch etwas: geh durch die Tür'
    if (left.length === 1) return `Es fehlt noch: ${left[0].titel}`
    return 'Folge den Herzen zum nächsten Funkeln'
  }
  if (s.stage === 'weg') return s.scene === 'home' ? '' : 'Sie läuft voraus und wartet am Haus'
  if (s.stage === 'intro') return 'Tippe dorthin, wo du hinlaufen willst'
  return ''
}

export interface MissionStep {
  text: string
  done: boolean
  /** das ist gerade dran */
  now: boolean
  items?: { text: string; done: boolean; tag?: string }[]
}
/** Die laufende Mission als klare Abfolge von Schritten */
export function missionSteps(s = useGift.getState()): { title: string; steps: MissionStep[]; finished: { ort: string; info: string }[] } {
  const finished = chapters
    .filter((c) => s.done.includes(c.id) && foundIn(c, s.hearts) >= memoriesOf(c).length)
    .map((c) => ({ ort: c.ort, info: memoriesOf(c).length ? `${memoriesOf(c).length} von ${memoriesOf(c).length} Erinnerungen` : 'besucht' }))
  if (s.stage === 'intro') return { title: 'Ankommen', steps: [{ text: `Sprich mit ${spiel.anna.name} am Steg`, done: false, now: true }], finished }
  const ch = (s.stage === 'suche' ? searchChapter(s) : null) ?? currentChapter(s)
  if (!ch) return { title: 'Alles geschafft', steps: [{ text: 'Lauf herum, wie du magst: Herzen, Fundstücke und Stempel warten', done: false, now: true }], finished }
  const mems = memoriesOf(ch)
  const arrived = s.done.includes(ch.id)
  const steps: MissionStep[] = [
    { text: `Brief von ${spiel.anna.name} lesen`, done: s.stage !== 'brief', now: s.stage === 'brief' },
    { text: `Mit ${spiel.anna.name} nach ${ch.ort} laufen und ihr zuhören`, done: arrived, now: s.stage === 'weg' },
  ]
  if (mems.length)
    steps.push({
      text: `Erinnerungen finden (${foundIn(ch, s.hearts)} von ${mems.length})`,
      done: foundIn(ch, s.hearts) >= mems.length,
      now: s.stage === 'suche',
      items: mems.map((m) => ({ text: m.titel, done: s.hearts.includes(memKey(m.id)), tag: m.zuhause ? 'zu Hause' : m.innen ? 'im Haus' : undefined })),
    })
  if (mems.length) steps.push({ text: `${ch.ort} abschließen: dann kommt der nächste Brief`, done: false, now: false })
  return { title: ch.ort, steps, finished }
}
