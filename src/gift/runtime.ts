import { Vector3 } from 'three'
import { DOCK_START } from './world'

/**
 * Werte, die sich jedes Bild ändern. Bewusst außerhalb von React,
 * damit nicht 60× pro Sekunde neu gerendert wird.
 */
export const runtime = {
  player: new Vector3(DOCK_START.x, 0, DOCK_START.z),
  playerYaw: Math.PI,
  speed: 0,
  /** Ziel nach Antippen */
  target: null as Vector3 | null,
  /** was beim Ankommen ausgelöst wird */
  pending: null as string | null,
  /** Daumen-Steuerung: x = rechts, y = nach vorn (je -1…1) */
  joy: { x: 0, y: 0, active: false },
  camYaw: Math.PI,
  /** Pfeiltasten: -1 = links herum, 1 = rechts herum */
  camTurn: 0,
  zoom: 1,
  recenter: false,
  /** bis wann die Automatik pausiert (nach Drehen von Hand) */
  manualUntil: 0,
  /** Kamerafahrt um einen Ort (beim Freischalten) */
  cine: null as { x: number; z: number; h: number; until: number } | null,
  /** Blickpunkt bei offener Sprechblase */
  focus: null as { x: number; z: number; h: number } | null,
  anna: { x: 0, z: 0, yaw: 0, moving: false, arrived: false },
  tapAt: null as Vector3 | null,
  tapTime: 0,
  time: 0,
  /** Platz auf der Insel, an den man nach dem Haus zurückkommt */
  returnTo: { x: 0, z: 4.4 },
}
