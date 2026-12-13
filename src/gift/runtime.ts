import { Vector3 } from 'three'
import type { Act } from './Figure'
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
  /** die anderen Leute auf der Insel: Kennung → wo sie gerade stehen (nur wer schon da ist) */
  npcs: {} as Record<string, { x: number; z: number; shown: boolean }>,
  tapAt: null as Vector3 | null,
  tapTime: 0,
  time: 0,
  /** kurze Handlung (gießen, schütteln …): so lange steht er still */
  act: null as { kind: Act; until: number } | null,
  /** dorthin dreht er sich bei einer Handlung */
  faceTo: null as { x: number; z: number } | null,
  /** Spitze des Werkzeugs (Welt) */
  tip: new Vector3(),
  /** Bäume, die gerade wackeln: id → Startzeit (s) */
  shake: {} as Record<string, number>,
  /** Effekte, die auf die nächste Gelegenheit warten (Blätter, Tropfen, Funkeln) */
  fx: [] as { kind: 'blatt' | 'wasser' | 'funkeln' | 'erde' | 'spritzer' | 'apfel'; x: number; y: number; z: number; n: number; color?: number }[],
  /** Platz auf der Insel, an den man nach dem Haus zurückkommt */
  returnTo: { x: 0, z: 4.4, yaw: 0 },
  /** schwimmt er gerade? */
  swimming: false,
}
