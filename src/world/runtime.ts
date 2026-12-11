import { Vector3 } from 'three'
import { SPAWN } from './layout'

/**
 * Schnell veränderliche Werte, die jedes Bild gelesen werden.
 * Bewusst nicht im Zustand-Store, damit React nicht 60× pro Sekunde neu rendert.
 */
export const runtime = {
  player: new Vector3(SPAWN.x, 0, SPAWN.z),
  playerYaw: 0,
  speed: 0,
  target: null as Vector3 | null,
  /** Station, zu der die Figur gerade läuft (öffnet sich bei Ankunft) */
  pendingStation: null as string | null,
  camYaw: Math.PI,
  /** Kamera-Schwenk nach dem Start */
  introUntil: 0,
  /** Antipp-Markierung */
  tapAt: null as Vector3 | null,
  tapTime: 0,
  time: 0,
}
