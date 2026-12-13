import { audioOut } from '../audio/sound'

/**
 * Die Inselmusik: eine eigene kleine Melodie in C-Dur, komplett im Gerät erzeugt
 * (Web Audio, keine Aufnahmen, keine fremden Stücke). 16 Takte, die sich sanft abwandeln:
 * weiche Fläche, gezupfte Begleitung, Bass, eine Spieluhr-Melodie und ein leiser Shaker.
 */

export interface MusicMood {
  /** Musik an? */
  on: boolean
  /** im Haus: ruhiger, ohne Shaker */
  indoor: boolean
  /** beim Schwimmen: gedämpft, wie unter Wasser */
  swim: boolean
}

const BPM = 84
const EIGHTH = 60 / BPM / 2
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

interface Chord {
  bass: number
  tones: [number, number, number]
}
const C: Chord = { bass: 36, tones: [60, 64, 67] }
const Am: Chord = { bass: 33, tones: [57, 60, 64] }
const F: Chord = { bass: 41, tones: [53, 57, 60] }
const Gd: Chord = { bass: 43, tones: [55, 59, 62] }
const Em: Chord = { bass: 40, tones: [52, 55, 59] }

/** ein Takt: Akkord und acht Achtel Melodie (0 = Pause) */
const BARS: [Chord, number[]][] = [
  [C, [76, 0, 79, 0, 76, 74, 72, 0]],
  [Am, [69, 0, 72, 0, 76, 0, 74, 0]],
  [F, [72, 0, 69, 0, 72, 74, 77, 0]],
  [Gd, [74, 0, 0, 0, 71, 0, 74, 0]],
  [C, [76, 0, 79, 0, 84, 0, 79, 0]],
  [Em, [71, 0, 76, 0, 79, 0, 76, 0]],
  [F, [81, 0, 79, 77, 76, 0, 72, 0]],
  [Gd, [74, 0, 0, 0, 0, 0, 0, 0]],
  [F, [69, 72, 77, 0, 76, 0, 72, 0]],
  [Gd, [71, 74, 79, 0, 77, 0, 74, 0]],
  [Em, [79, 0, 76, 0, 71, 0, 76, 0]],
  [Am, [72, 0, 0, 0, 69, 0, 0, 0]],
  [F, [69, 72, 77, 0, 81, 0, 77, 0]],
  [Gd, [79, 0, 74, 0, 71, 0, 74, 0]],
  [C, [72, 0, 76, 0, 79, 0, 76, 0]],
  [C, [72, 0, 0, 0, 0, 0, 0, 0]],
]
const ARP = [0, 1, 2, 1, 0, 2, 1, 2]

let bus: GainNode | null = null
let tone: BiquadFilterNode | null = null
let noise: AudioBuffer | null = null
let nextTime = 0
let slot = 0
let timer = 0
let playing = false

function setup(ctx: AudioContext, out: GainNode) {
  bus = ctx.createGain()
  bus.gain.value = 0
  tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 9000
  bus.connect(tone).connect(out)
  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
}

/** ein Ton mit weichem Einsatz und Ausklang */
function note(ctx: AudioContext, type: OscillatorType, freq: number, at: number, attack: number, decay: number, vol: number) {
  if (!bus) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  o.type = type
  o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol, at + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
  o.connect(g).connect(bus)
  o.start(at)
  o.stop(at + attack + decay + 0.05)
}

function schedule(ctx: AudioContext, at: number, mood: MusicMood) {
  const bar = Math.floor(slot / 8) % BARS.length
  const step = slot % 8
  const round = Math.floor(slot / (8 * BARS.length))
  const [chord, melody] = BARS[bar]
  // weiche Fläche: einmal pro Takt
  if (step === 0) for (const t of chord.tones) note(ctx, 'sine', hz(t), at, 0.5, EIGHTH * 8.5, 0.028)
  // Bass auf eins und drei
  if (step === 0 || step === 4) note(ctx, 'sine', hz(chord.bass + (step === 4 && bar % 2 ? 7 : 0)), at, 0.02, 0.7, 0.13)
  // gezupfte Begleitung
  if (!mood.indoor || step % 2 === 0) note(ctx, 'triangle', hz(chord.tones[ARP[step]] + 12), at, 0.008, 0.32, 0.03)
  // Melodie: jede dritte Runde ruht sie sich aus und spielt nur die Hauptnoten, eine Oktave tiefer
  const quiet = round % 3 === 2
  const m = melody[step]
  if (m && (!quiet || step % 4 === 0)) {
    const f = hz(m - (quiet ? 12 : 0))
    const v = 0.07 + Math.random() * 0.015
    note(ctx, 'sine', f, at, 0.006, 1.1, v)
    note(ctx, 'sine', f * 2, at, 0.004, 0.45, v * 0.28)
    note(ctx, 'sine', f * 3, at, 0.003, 0.18, v * 0.1)
  }
  // leiser Shaker
  if (!mood.indoor && noise && bus && (step === 2 || step === 6)) {
    const n = ctx.createBufferSource()
    n.buffer = noise
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 6500
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.02, at)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07)
    n.connect(hp).connect(g).connect(bus)
    n.start(at)
    n.stop(at + 0.1)
  }
  slot++
}

/** Startet den Taktgeber. Gespielt wird erst, wenn der Ton freigeschaltet und die Musik an ist. */
export function startMusic(mood: () => MusicMood) {
  if (timer || typeof window === 'undefined') return
  timer = window.setInterval(() => {
    const a = audioOut()
    const m = mood()
    if (!a) return
    const { ctx, out } = a
    if (!bus) setup(ctx, out)
    if (!bus || !tone) return
    const now = ctx.currentTime
    if (m.on !== playing) {
      playing = m.on
      bus.gain.setTargetAtTime(m.on ? 0.6 : 0, now, m.on ? 0.6 : 0.15)
      if (m.on) nextTime = 0
    }
    tone.frequency.setTargetAtTime(m.swim ? 650 : m.indoor ? 2600 : 9000, now, 0.25)
    if (!m.on || ctx.state !== 'running') return
    // nach einer Pause (App gewechselt, Bildschirm gesperrt) sauber neu ansetzen
    if (nextTime < now) nextTime = now + 0.08
    while (nextTime < now + 0.35) {
      schedule(ctx, nextTime, m)
      nextTime += EIGHTH
    }
  }, 90)
}

/** für Tests: läuft die Musik gerade, und wo ist sie? */
export const musicState = () => ({ playing, slot })
