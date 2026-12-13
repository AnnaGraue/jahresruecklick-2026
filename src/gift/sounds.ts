import { audioOut } from '../audio/sound'

/** Zusätzliche Klänge für die Insel – alle live erzeugt, keine fremden Aufnahmen. */

let noise: AudioBuffer | null = null
function noiseBuf(ctx: AudioContext) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  return noise
}

/** gefiltertes Rauschen mit Hüllkurve */
function hiss(freq: number, q: number, dur: number, vol: number, type: BiquadFilterType = 'bandpass', sweep = 1, delay = 0) {
  const a = audioOut()
  if (!a) return
  const { ctx, out } = a
  const t = ctx.currentTime + delay
  const src = ctx.createBufferSource()
  src.buffer = noiseBuf(ctx)
  src.loop = true
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.setValueAtTime(freq, t)
  f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + dur)
  f.Q.value = q
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.03, dur * 0.2))
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  src.connect(f).connect(g).connect(out)
  src.start(t, Math.random() * 0.5)
  src.stop(t + dur + 0.05)
}

function tone(freq: number, to: number, dur: number, vol: number, type: OscillatorType = 'sine', delay = 0) {
  const a = audioOut()
  if (!a) return
  const { ctx, out } = a
  const t = ctx.currentTime + delay
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(to, t + dur)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + dur + 0.05)
}

/** Schwimmer fällt ins Wasser / Fisch stupst ihn an */
export function plop(soft = false) {
  tone(soft ? 520 : 420, soft ? 300 : 170, soft ? 0.08 : 0.13, soft ? 0.07 : 0.14)
  if (!soft) hiss(1800, 1.2, 0.12, 0.05, 'bandpass', 0.5)
}

/** Fisch beißt an (klein) oder wird herausgezogen (groß) */
export function splash(big: boolean) {
  hiss(big ? 1400 : 2200, 0.8, big ? 0.45 : 0.22, big ? 0.2 : 0.13, 'bandpass', 0.35)
  tone(big ? 300 : 620, big ? 110 : 240, big ? 0.2 : 0.1, 0.12)
}

/** Rolle surrt */
export function reel() {
  for (let i = 0; i < 6; i++) tone(900 + i * 60, 700 + i * 60, 0.03, 0.035, 'square', i * 0.04)
}

/** Blätter rascheln */
export function rustle() {
  for (let i = 0; i < 4; i++) hiss(3200 + Math.random() * 1500, 0.7, 0.11, 0.07, 'highpass', 1, i * 0.11)
}

/** Wasser aus der Gießkanne */
export function pour() {
  hiss(2600, 0.6, 1.0, 0.06, 'bandpass', 0.8, 0.15)
  for (let i = 0; i < 5; i++) tone(900 + Math.random() * 600, 500, 0.05, 0.02, 'sine', 0.2 + i * 0.16)
}

/** Schaufel in die Erde / Apfel fällt */
export function thud(pitch = 1) {
  tone(150 * pitch, 60 * pitch, 0.12, 0.2)
  hiss(500, 1, 0.08, 0.06, 'lowpass', 0.5)
}
