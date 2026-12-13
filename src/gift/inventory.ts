import { chime, pop, sparkle } from '../audio/sound'
import type { Act } from './Figure'
import { runtime } from './runtime'
import { spiel } from './story'
import { busy, levelInfo, useGift, type Card } from './store'
import { FISH, STAMPS, THINGS, TOOLS, TOOL_ORDER, fishById, thingName } from './things'
import type { ToolId } from './tools3d'
import { TREE_NOTES, beds, shellSpots } from './world'

/**
 * Tasche, Werkzeuge, Stempel: alles, was er sammelt und bekommt.
 * Die Oberfläche und die Welt rufen nur diese Funktionen auf.
 */

let toastId = 0

/** kurze Meldung oben, verschwindet von selbst */
export function toast(text: string, icon?: string) {
  const id = ++toastId
  useGift.setState((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, icon }] }))
  window.setTimeout(() => useGift.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2600)
}

export function showCard(card: Card) {
  useGift.setState({ card })
}

export function closeCard() {
  const c = useGift.getState().card
  pop(1.1)
  useGift.setState({ card: null })
  c?.onEnd?.()
}

/** kurze Handlung der Figur; währenddessen läuft er nicht */
export function startAct(kind: Act, ms: number, face?: { x: number; z: number }) {
  runtime.act = { kind, until: performance.now() + ms }
  runtime.faceTo = face ?? null
  runtime.target = null
  runtime.pending = null
}

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

// ---------------------------------------------------------------- Tasche

export function addItem(id: string, n = 1, quiet = false) {
  const s = useGift.getState()
  useGift.setState({ bag: { ...s.bag, [id]: Math.max(0, (s.bag[id] ?? 0) + n) } })
  if (!quiet && n > 0) toast(`+${n} ${thingName(id, n)}`, id)
}

export function bump(counter: string, n = 1) {
  const s = useGift.getState()
  useGift.setState({ counts: { ...s.counts, [counter]: (s.counts[counter] ?? 0) + n } })
  checkStamps()
}

/** Neue Stempel? Jeder bringt ein Herz. */
export function checkStamps() {
  const s = useGift.getState()
  const check = {
    counts: s.counts,
    beds: s.beds.length,
    bedsMax: beds.length,
    kinds: FISH.filter((f) => (s.fish[f.id] ?? 0) > 0).length,
    notes: s.notes.filter((n) => n.startsWith('z')).length,
    notesMax: TREE_NOTES,
    herzfisch: (s.fish.herzfisch ?? 0) > 0,
  }
  const fresh = STAMPS.filter((st) => !s.hearts.includes('st:' + st.id) && st.ok(check))
  if (!fresh.length) return
  const before = levelInfo(s.done.length, s.hearts.length).level
  const hearts = [...s.hearts, ...fresh.map((st) => 'st:' + st.id)]
  const after = levelInfo(s.done.length, hearts.length).level
  useGift.setState({ hearts, heartBump: s.heartBump + 1 })
  fresh.forEach((st, i) =>
    window.setTimeout(
      () => {
        chime([880, 1174.7, 1568], 0.07, 0.1)
        toast(`Stempel: ${st.name}`, 'stempel')
      },
      700 + i * 900,
    ),
  )
  if (after > before) {
    const show = () => {
      if (busy()) return window.setTimeout(show, 600)
      useGift.setState({ reward: { levelUp: spiel.levels[after], text: fresh[0].name } })
    }
    window.setTimeout(show, 1800)
  }
}

// ---------------------------------------------------------------- Werkzeuge

export function equip(tool: ToolId | null) {
  const s = useGift.getState()
  if (tool && !s.tools.includes(tool)) return
  if (s.tool !== tool) {
    pop(tool ? 1.3 : 0.8)
    useGift.setState({ tool })
  }
}

/** nächstes Werkzeug in die Hand nehmen (oder wegstecken) */
export function cycleTool() {
  const s = useGift.getState()
  const owned = TOOL_ORDER.filter((t) => s.tools.includes(t))
  const i = s.tool ? owned.indexOf(s.tool) : -1
  equip(i + 1 < owned.length ? owned[i + 1] : null)
}

/** Steht ein Geschenk von Anna aus? (nach dem 1., 2., 3. Kapitel – oder spätestens nach dem letzten) */
export function pendingToolGift() {
  const s = useGift.getState()
  const gift = spiel.geschenke[s.tools.length]
  if (!gift) return null
  return s.done.length >= s.tools.length + 1 || s.stage === 'frei' ? gift : null
}

export function giveTool(tool: ToolId, onEnd?: () => void) {
  const s = useGift.getState()
  if (s.tools.includes(tool)) return onEnd?.()
  useGift.setState({ tools: [...s.tools, tool], tool })
  if (tool === 'schaufel') addItem('samen', 3, true)
  sparkle()
  chime([659.3, 784, 1046.5, 1318.5], 0.09, 0.12, 'triangle')
  startAct('freude', 1700)
  const t = TOOLS[tool]
  showCard({
    icon: tool,
    kicker: `Geschenk von ${spiel.anna.name}`,
    title: `${t.artikel === 'eine' ? 'Eine' : 'Ein'} ${t.name}!`,
    text: t.text + (tool === 'schaufel' ? ' Dazu drei Samentütchen.' : ''),
    onEnd,
  })
}

// ---------------------------------------------------------------- Fänge und Funde

/** Fisch (oder etwas anderes) hängt an der Angel */
export function landCatch(kind: string) {
  const s = useGift.getState()
  startAct('freude', 1700)
  chime([784, 987.8, 1174.7, 1568], 0.08, 0.12, 'triangle')
  if (kind === 'flasche') {
    const i = s.notes.filter((n) => n.startsWith('f')).length
    useGift.setState({ notes: [...s.notes, 'f' + i] })
    showCard({ icon: 'flasche', kicker: 'Flaschenpost', title: `Von ${spiel.anna.name}`, text: spiel.flaschenpost[i] ?? '…', onEnd: () => bump('flasche') })
    return
  }
  if (kind === 'stiefel') {
    addItem('stiefel', 1, true)
    showCard({ icon: 'stiefel', kicker: 'Na ja …', title: 'Ein alter Stiefel', text: THINGS.stiefel.text, onEnd: () => bump('stiefel') })
    return
  }
  const f = fishById.get(kind)
  if (!f) return
  const first = !s.fish[kind]
  const cm = Math.round(f.size[0] + Math.random() * (f.size[1] - f.size[0]))
  useGift.setState({ fish: { ...s.fish, [kind]: (s.fish[kind] ?? 0) + 1 } })
  addItem('fisch:' + kind, 1, true)
  showCard({
    icon: 'fisch:' + kind,
    kicker: first ? 'Neu in deiner Sammlung' : 'Gefangen!',
    title: `${f.artikel === 'eine' ? 'Eine' : 'Ein'} ${f.name}!`,
    text: `${f.text} (${cm} cm)`,
    onEnd: () => bump('fisch'),
  })
}

/** Muscheln liegen jeden Tag neu am Strand */
export function shellsLeft() {
  const s = useGift.getState()
  const taken = s.shells.date === today() ? s.shells.taken : []
  return shellSpots.filter((m) => !taken.includes(m.id))
}

export function collectShell(id: string) {
  const s = useGift.getState()
  const taken = s.shells.date === today() ? s.shells.taken : []
  if (taken.includes(id)) return
  useGift.setState({ shells: { date: today(), taken: [...taken, id] } })
  pop(1.5)
  addItem('muschel')
  bump('muschel')
}

// ---------------------------------------------------------------- Garten

const GROW_1 = 30_000
const GROW_2 = 75_000

/** 0 = leer · 1 = Keimling (durstig) · 2 = wächst · 3 = Knospe · 4 = blüht */
export function plotStage(p: { t: number; w: number } | undefined, now = Date.now()) {
  if (!p) return 0
  if (!p.w) return 1
  const age = now - p.w
  return age < GROW_1 ? 2 : age < GROW_2 ? 3 : 4
}
