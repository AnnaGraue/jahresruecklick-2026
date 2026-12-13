import { useMemo } from 'react'
import * as THREE from 'three'
import { applyCurve } from '../materials/curve'
import { toon } from '../materials/toon'
import { fuse, place, tint, type Geo } from './geo'
import type { PieceDef } from './quarters'
import type { Site } from './world'

/**
 * Kulissen der Stadtviertel: Marktstände, Lichterbögen, Altstadthäuser, Boote, Wahrzeichen.
 * Alles eigene, einfache Formen. Pro Viertel entstehen daraus genau zwei Netze:
 * eines für alles Feste (mit Schatten) und eines für alles, was leuchtet.
 */

export type P3 = [number, number, number]
export interface Kit {
  solid: Geo[]
  glow: Geo[]
}

const BULBS = ['#ffd23f', '#ff4f6d', '#59b7ee', '#7fdc8a', '#ffffff', '#c69bff']
export const WOOD = '#b98552'
export const DARKWOOD = '#8a5f3c'
export const IRON = '#4a4f58'
export const WARM = '#ffe9a8'

export const B = (w: number, h: number, d: number, color: string, p: P3, r: P3 = [0, 0, 0]) => tint(place(new THREE.BoxGeometry(w, h, d), { p, r }), color)
export const C = (r0: number, r1: number, h: number, color: string, p: P3, seg = 10, r: P3 = [0, 0, 0]) => tint(place(new THREE.CylinderGeometry(r0, r1, h, seg), { p, r }), color)
export const K = (rad: number, h: number, color: string, p: P3, seg = 10, r: P3 = [0, 0, 0]) => tint(place(new THREE.ConeGeometry(rad, h, seg), { p, r }), color)
export const S = (rad: number, color: string, p: P3, s: P3 | number = 1, detail = 1) => tint(place(new THREE.IcosahedronGeometry(rad, detail), { p, s }), color)
export const bulb = (p: P3, i: number, size = 0.075) => S(size, BULBS[((i % BULBS.length) + BULBS.length) % BULBS.length], p, 1, 0)

/** Giebeldach als Prisma: First entlang x */
export function prism(w: number, h: number, d: number, color: string, p: P3) {
  const hw = w / 2
  const hd = d / 2
  const v = [
    // vorn
    -hw, 0, hd, hw, 0, hd, hw, h, 0, -hw, 0, hd, hw, h, 0, -hw, h, 0,
    // hinten
    hw, 0, -hd, -hw, 0, -hd, -hw, h, 0, hw, 0, -hd, -hw, h, 0, hw, h, 0,
    // Giebel
    hw, 0, hd, hw, 0, -hd, hw, h, 0, -hw, 0, -hd, -hw, 0, hd, -hw, h, 0,
  ]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return tint(place(g, { p }), color)
}

/** Lichterkette zwischen zwei Punkten, hängt in der Mitte durch */
export function lights(kit: Kit, a: P3, b: P3, n: number, sag = 0.45, seed = 0) {
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag
    kit.glow.push(bulb([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t], i + seed, 0.085))
  }
  // die Schnur als dünne Stücke
  const seg = 6
  for (let i = 0; i < seg; i++) {
    const t0 = i / seg
    const t1 = (i + 1) / seg
    const p0 = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0 - Math.sin(t0 * Math.PI) * sag + 0.09, a[2] + (b[2] - a[2]) * t0]
    const p1 = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1 - Math.sin(t1 * Math.PI) * sag + 0.09, a[2] + (b[2] - a[2]) * t1]
    const dx = p1[0] - p0[0]
    const dy = p1[1] - p0[1]
    const dz = p1[2] - p0[2]
    const len = Math.hypot(dx, dy, dz)
    const g = new THREE.BoxGeometry(0.025, 0.025, len)
    g.lookAt(new THREE.Vector3(dx, dy, dz))
    kit.solid.push(tint(place(g, { p: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2] }), '#5a4636'))
  }
}

// ---------------------------------------------------------------- einzelne Kulissen

const BUILD: Record<string, (k: Kit) => void> = {
  schild: (k) => {
    k.solid.push(C(0.07, 0.09, 1.5, DARKWOOD, [0, 0.75, 0], 7))
  },

  /** Lichterbogen wie auf dem Weihnachtsmarkt: zwei Säulen, zwei Bögen, alles voller Lämpchen */
  lichterbogen: (k) => {
    const R = 2.05
    const H = 2.6
    for (const sx of [-1, 1]) {
      k.solid.push(B(0.22, H, 0.22, '#fffaf0', [sx * R, H / 2, 0]))
      k.solid.push(B(0.42, 0.16, 0.42, '#f1e6cf', [sx * R, 0.08, 0]))
      for (let i = 0; i < 9; i++) k.glow.push(bulb([sx * R, 0.35 + i * 0.27, 0.14], i + (sx > 0 ? 3 : 0)), bulb([sx * R, 0.35 + i * 0.27, -0.14], i + 1))
    }
    for (const [rad, th] of [
      [R, 0.11],
      [R - 0.55, 0.07],
    ] as const) {
      k.solid.push(tint(place(new THREE.TorusGeometry(rad, th, 6, 22, Math.PI), { p: [0, H, 0] }), '#fffaf0'))
      const n = Math.round(rad * 9)
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI
        for (const z of [0.15, -0.15]) k.glow.push(bulb([Math.cos(a) * rad, H + Math.sin(a) * rad, z], i * 2 + (rad === R ? 0 : 3)))
      }
    }
    // Speichen und Stern in der Mitte
    for (let i = 1; i < 6; i++) {
      const a = (i / 6) * Math.PI
      k.solid.push(B(0.05, 0.55, 0.05, '#fffaf0', [Math.cos(a) * (R - 0.27), H + Math.sin(a) * (R - 0.27), 0], [0, 0, a - Math.PI / 2]))
    }
    k.glow.push(S(0.3, '#ffd23f', [0, H + R + 0.38, 0], [1, 1, 0.5], 0))
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      k.glow.push(K(0.09, 0.5, '#ffe27a', [Math.cos(a) * 0.42, H + R + 0.38 + Math.sin(a) * 0.42, 0], 4, [0, 0, a - Math.PI / 2]))
    }
  },

  marktstand: (k) => stall(k, '#d9534a', ['#c98b4a', '#ffd23f', '#e8564a']),
  marktstand2: (k) => stall(k, '#3f8f6d', ['#fff8e4', '#ff9fbf', '#c98b4a']),

  /** Stehtisch mit zwei Tassen und einem Windlicht */
  stehtisch: (k) => {
    k.solid.push(C(0.34, 0.4, 0.08, IRON, [0, 0.04, 0], 12), C(0.05, 0.05, 1.1, IRON, [0, 0.6, 0], 6), C(0.52, 0.52, 0.07, WOOD, [0, 1.16, 0], 14))
    k.solid.push(C(0.09, 0.075, 0.17, '#d9534a', [-0.2, 1.28, 0.08], 8), C(0.09, 0.075, 0.17, '#fff8e4', [0.22, 1.28, -0.06], 8))
    k.solid.push(B(0.14, 0.22, 0.14, IRON, [0.02, 1.3, 0.26]))
    k.glow.push(B(0.1, 0.14, 0.1, WARM, [0.02, 1.31, 0.26]))
  },

  tannenbaum: (k) => {
    k.solid.push(C(0.16, 0.2, 0.6, DARKWOOD, [0, 0.3, 0], 8), C(0.5, 0.42, 0.3, '#d9534a', [0, 0.15, 0], 10))
    const tiers: [number, number, number][] = [
      [1.25, 1.5, 1.0],
      [1.0, 1.4, 1.85],
      [0.74, 1.3, 2.65],
      [0.46, 1.1, 3.4],
    ]
    tiers.forEach(([r, h, y], ti) => {
      k.solid.push(K(r, h, ti % 2 ? '#3f8f5f' : '#34805a', [0, y, 0], 12))
      const n = Math.round(r * 7)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ti
        k.glow.push(bulb([Math.cos(a) * r * 0.72, y - h * 0.28, Math.sin(a) * r * 0.72], i + ti, 0.1))
      }
    })
    k.glow.push(S(0.2, '#ffd23f', [0, 4.15, 0], [1, 1, 0.45], 0))
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.PI / 2
      k.glow.push(K(0.1, 0.34, '#ffd23f', [Math.cos(a) * 0.26, 4.15 + Math.sin(a) * 0.26, 0], 4, [0, 0, a - Math.PI / 2]))
    }
  },

  /** Lichterketten über dem Markt: drei Masten, dazwischen bunte Lämpchen */
  lichterkette: (k) => {
    const poles: P3[] = [
      [-4.2, 3.3, -1.4],
      [4.6, 3.3, -3.2],
      [3.4, 3.3, 3.2],
      [-3.2, 3.3, 3.6],
    ]
    for (const [x, y, z] of poles) k.solid.push(C(0.07, 0.09, y, DARKWOOD, [x, y / 2, z], 7), S(0.11, '#ffd23f', [x, y + 0.06, z], 1, 0))
    lights(k, poles[0], poles[1], 12, 0.55)
    lights(k, poles[1], poles[2], 9, 0.45, 2)
    lights(k, poles[2], poles[3], 10, 0.5, 4)
    lights(k, poles[3], poles[0], 8, 0.4, 1)
    lights(k, poles[0], poles[2], 13, 0.7, 3)
  },

  /** Drei schmale Altstadthäuser mit Läden, Erkern und warmen Fenstern */
  stadtzeile: (k) => {
    const houses: { x: number; w: number; h: number; wall: string; roof: string; shut: string; rh: number }[] = [
      { x: -2.9, w: 2.75, h: 5.2, wall: '#f3dfb4', roof: '#9a5a44', shut: '#5f8f6a', rh: 1.5 },
      { x: 0, w: 2.9, h: 6.3, wall: '#f7ece0', roof: '#7d4a3c', shut: '#7a5a8c', rh: 1.7 },
      { x: 2.9, w: 2.75, h: 5.5, wall: '#e9c9a0', roof: '#8a5240', shut: '#4f7f9a', rh: 1.4 },
    ]
    for (const h of houses) {
      const d = 2.7
      k.solid.push(B(h.w, h.h, d, h.wall, [h.x, h.h / 2, 0]))
      k.solid.push(B(h.w + 0.06, 0.5, d + 0.06, '#cdbb98', [h.x, 0.25, 0]))
      k.solid.push(prism(h.w + 0.3, h.rh, d + 0.5, h.roof, [h.x, h.h, 0]))
      k.solid.push(B(0.32, 0.8, 0.32, '#c9b99a', [h.x + h.w * 0.25, h.h + h.rh * 0.75, -0.4]))
      // Erdgeschoss: Tür und Schaufenster
      k.solid.push(B(0.72, 1.55, 0.08, '#8a5f3c', [h.x - h.w * 0.24, 1.0, d / 2 + 0.03]))
      k.solid.push(B(1.0, 1.1, 0.08, '#fffaf0', [h.x + h.w * 0.18, 1.3, d / 2 + 0.03]))
      k.glow.push(B(0.86, 0.94, 0.08, WARM, [h.x + h.w * 0.18, 1.3, d / 2 + 0.06]))
      // obere Stockwerke
      const floors = Math.floor((h.h - 2.4) / 1.45)
      for (let f = 0; f < floors; f++) {
        const y = 3.05 + f * 1.45
        for (const sx of [-1, 1]) {
          const x = h.x + sx * h.w * 0.23
          k.solid.push(B(0.62, 0.86, 0.06, '#fffaf0', [x, y, d / 2 + 0.02]))
          k.glow.push(B(0.48, 0.72, 0.06, (f + (sx > 0 ? 1 : 0)) % 3 === 0 ? '#bcd3e6' : WARM, [x, y, d / 2 + 0.045]))
          k.solid.push(B(0.05, 0.72, 0.03, '#fffaf0', [x, y, d / 2 + 0.085]))
          for (const sd of [-1, 1]) k.solid.push(B(0.2, 0.86, 0.05, h.shut, [x + sd * 0.42, y, d / 2 + 0.04]))
        }
      }
      // Wandlaterne
      k.solid.push(B(0.05, 0.05, 0.5, IRON, [h.x - h.w / 2 + 0.2, 2.35, d / 2 + 0.25]))
      k.solid.push(K(0.14, 0.12, IRON, [h.x - h.w / 2 + 0.2, 2.28, d / 2 + 0.5], 4))
      k.glow.push(B(0.16, 0.22, 0.16, WARM, [h.x - h.w / 2 + 0.2, 2.12, d / 2 + 0.5]))
    }
  },

  laterne: (k) => {
    k.solid.push(C(0.16, 0.2, 0.25, IRON, [0, 0.12, 0], 8), C(0.055, 0.07, 2.7, IRON, [0, 1.5, 0], 7), B(0.36, 0.05, 0.36, IRON, [0, 2.86, 0]), K(0.28, 0.24, IRON, [0, 3.34, 0], 4, [0, Math.PI / 4, 0]))
    k.glow.push(B(0.26, 0.4, 0.26, WARM, [0, 3.06, 0]))
  },

  /** Holzterrasse mit Geländer, Bank und Lichterkette: der Blick über die Stadt */
  terrasse: (k) => {
    const W = 5.6
    const D = 3.8
    for (let i = 0; i < 8; i++) k.solid.push(B(W / 8 - 0.04, 0.14, D, i % 2 ? '#c2925c' : '#b98552', [-W / 2 + (i + 0.5) * (W / 8), 0.07, 0]))
    // Geländer an drei Seiten (zum Meer und seitlich)
    const posts: [number, number][] = []
    for (let i = 0; i <= 6; i++) posts.push([-W / 2 + (i * W) / 6, -D / 2])
    for (let i = 1; i <= 3; i++) posts.push([-W / 2, -D / 2 + (i * D) / 4], [W / 2, -D / 2 + (i * D) / 4])
    for (const [x, z] of posts) k.solid.push(B(0.13, 1.05, 0.13, DARKWOOD, [x, 0.6, z]))
    k.solid.push(B(W + 0.1, 0.1, 0.16, DARKWOOD, [0, 1.12, -D / 2]), B(W, 0.07, 0.07, DARKWOOD, [0, 0.62, -D / 2]))
    for (const sx of [-1, 1]) k.solid.push(B(0.16, 0.1, D * 0.78, DARKWOOD, [(sx * W) / 2, 1.12, -D * 0.11]), B(0.07, 0.07, D * 0.78, DARKWOOD, [(sx * W) / 2, 0.62, -D * 0.11]))
    // Bank
    k.solid.push(B(1.7, 0.09, 0.5, WOOD, [1.2, 0.6, 0.9]), B(1.7, 0.45, 0.07, WOOD, [1.2, 0.95, 1.14], [0.18, 0, 0]))
    for (const x of [0.5, 1.9]) k.solid.push(B(0.1, 0.46, 0.45, DARKWOOD, [x, 0.37, 0.9]))
    // Masten mit Lichterkette
    const a: P3 = [-W / 2, 3.1, D / 2 - 0.1]
    const b: P3 = [W / 2, 3.1, D / 2 - 0.1]
    const c: P3 = [W / 2, 3.1, -D / 2]
    const d: P3 = [-W / 2, 3.1, -D / 2]
    for (const [x, y, z] of [a, b, c, d]) k.solid.push(C(0.06, 0.07, y - 0.14, '#e9d38a', [x, y / 2 + 0.07, z], 6))
    lights(k, a, b, 9, 0.5)
    lights(k, d, c, 9, 0.5, 2)
    lights(k, a, c, 11, 0.6, 4)
  },

  /** Seepromenade: Geländer, Bank mit Blick aufs Wasser, zwei Laternen, zwei Schwäne */
  promenade: (k) => {
    const L = 8.4
    for (let i = 0; i <= 7; i++) k.solid.push(B(0.12, 0.95, 0.12, IRON, [-L / 2 + (i * L) / 7, 0.47, -1.0]))
    k.solid.push(B(L + 0.1, 0.09, 0.14, IRON, [0, 0.96, -1.0]), B(L, 0.05, 0.05, IRON, [0, 0.55, -1.0]))
    // Bank (schaut zum Wasser)
    k.solid.push(B(1.8, 0.09, 0.5, WOOD, [-2.2, 0.48, 0.4]), B(1.8, 0.46, 0.07, WOOD, [-2.2, 0.84, 0.66], [0.18, 0, 0]))
    for (const x of [-2.95, -1.45]) k.solid.push(B(0.1, 0.46, 0.45, IRON, [x, 0.24, 0.4]))
    for (const x of [-4.4, 4.4]) {
      k.solid.push(C(0.06, 0.08, 2.6, IRON, [x, 1.3, -0.9], 7), S(0.07, IRON, [x, 2.92, -0.9], 1, 0))
      k.glow.push(S(0.2, WARM, [x, 2.68, -0.9], 1, 1))
    }
    // Schwäne im flachen Wasser
    for (const [x, z, r] of [
      [2.6, -7.2, 0.4],
      [3.9, -8.4, -0.8],
    ]) {
      const c = Math.cos(r)
      const s = Math.sin(r)
      k.solid.push(S(0.42, '#ffffff', [x, -0.36, z], [1.25, 0.6, 0.85], 1))
      k.solid.push(C(0.075, 0.1, 0.62, '#ffffff', [x + c * 0.42, 0.0, z - s * 0.42], 6, [0, 0, -0.25 * c]))
      k.solid.push(S(0.12, '#ffffff', [x + c * 0.5, 0.36, z - s * 0.5], 1, 0), K(0.05, 0.16, '#ff8a3d', [x + c * 0.64, 0.33, z - s * 0.64], 5, [0, 0, -Math.PI / 2 * c]))
    }
  },

  segelboot: (k) => boat(k, '#fff8e4', '#3b6f9c'),
  segelboot2: (k) => boat(k, '#f3e8d2', '#d9534a'),

  /** Wasserfontäne weit draußen */
  fontaene: (k) => {
    k.solid.push(C(0.9, 1.1, 0.16, '#d9d2c2', [0, 0.02, 0], 12))
    k.solid.push(K(0.34, 6.4, '#eefaff', [0, 3.3, 0], 8))
    k.solid.push(K(0.6, 2.6, '#ffffff', [0, 1.4, 0], 8))
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      const r = 0.35 + (i % 3) * 0.28
      k.solid.push(S(0.22 - (i % 3) * 0.04, '#ffffff', [Math.cos(a) * r, 6.2 - (i % 3) * 0.9, Math.sin(a) * r], 1, 0))
    }
  },

  /** Hoher Turm mit Kugel und rot-weißer Spitze */
  fernsehturm: (k) => {
    k.solid.push(C(1.0, 1.25, 0.5, '#d8d2c6', [0, 0.25, 0], 12))
    k.solid.push(C(0.3, 0.62, 8.6, '#e6e2d8', [0, 4.6, 0], 12))
    k.solid.push(S(1.05, '#cfd6dd', [0, 9.3, 0], 1, 2))
    k.solid.push(C(1.08, 1.08, 0.24, '#8b96a3', [0, 9.25, 0], 18))
    k.glow.push(C(1.09, 1.09, 0.08, '#fff3c4', [0, 9.5, 0], 18))
    k.solid.push(C(0.22, 0.3, 1.2, '#e6e2d8', [0, 10.7, 0], 8))
    for (let i = 0; i < 5; i++) k.solid.push(C(0.07, 0.07, 0.5, i % 2 ? '#ffffff' : '#d9534a', [0, 11.55 + i * 0.5, 0], 6))
    k.glow.push(S(0.1, '#ff4f6d', [0, 14.1, 0], 1, 0))
  },

  /** Runder Wasserturm aus Sandstein mit grüner Kuppel */
  wasserturm: (k) => {
    k.solid.push(C(2.1, 2.3, 0.5, '#cdb28c', [0, 0.25, 0], 16))
    k.solid.push(C(1.55, 1.75, 4.4, '#e3c79b', [0, 2.7, 0], 16))
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      k.solid.push(B(0.3, 4.2, 0.2, '#d4b584', [Math.cos(a) * 1.62, 2.7, Math.sin(a) * 1.62], [0, -a + Math.PI / 2, 0]))
      k.glow.push(B(0.34, 0.9, 0.06, '#bcd3e6', [Math.cos(a + 0.39) * 1.66, 3.4, Math.sin(a + 0.39) * 1.66], [0, -(a + 0.39) + Math.PI / 2, 0]))
    }
    k.solid.push(C(2.0, 1.6, 0.5, '#d4b584', [0, 5.1, 0], 16), C(1.85, 1.95, 1.5, '#e9d1a8', [0, 6.1, 0], 16), C(2.05, 2.05, 0.2, '#cdb28c', [0, 6.9, 0], 16))
    k.solid.push(tint(place(new THREE.SphereGeometry(1.95, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), { p: [0, 6.98, 0], s: [1, 0.72, 1] }), '#6fa58f'))
    k.solid.push(C(0.3, 0.36, 0.6, '#e9d1a8', [0, 8.6, 0], 8), K(0.4, 0.6, '#6fa58f', [0, 9.2, 0], 8), S(0.13, '#ffd23f', [0, 9.6, 0], 1, 0))
  },

  /** Musikpavillon: runde Bühne, sechs Säulen, Spitzdach */
  pavillon: (k) => {
    k.solid.push(C(2.4, 2.55, 0.3, '#e8dcc2', [0, 0.15, 0], 18), C(2.15, 2.15, 0.16, '#d6c6a8', [0, 0.38, 0], 18))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const x = Math.cos(a) * 1.9
      const z = Math.sin(a) * 1.9
      k.solid.push(C(0.1, 0.12, 2.6, '#fffaf0', [x, 1.76, z], 8), S(0.14, '#fffaf0', [x, 3.08, z], 1, 0))
      k.glow.push(bulb([Math.cos(a + 0.52) * 2.0, 3.0, Math.sin(a + 0.52) * 2.0], i, 0.1))
    }
    k.solid.push(C(2.3, 2.3, 0.2, '#fffaf0', [0, 3.16, 0], 18), K(2.55, 1.5, '#6c5bd6', [0, 4.0, 0], 12), S(0.2, '#ffd23f', [0, 4.85, 0], 1, 0))
    // Notenständer
    k.solid.push(C(0.03, 0.03, 1.1, IRON, [0.3, 1.0, 0.2], 5), B(0.5, 0.36, 0.03, '#fff8e4', [0.3, 1.6, 0.2], [-0.3, 0.4, 0]))
  },

  /** Maibaum: weiß-blauer Stamm, Kranz mit Bändern, Schilder an Querbalken */
  maibaum: (k) => {
    k.solid.push(C(0.34, 0.4, 0.3, '#cdbb98', [0, 0.15, 0], 10))
    for (let i = 0; i < 20; i++) k.solid.push(C(0.1, 0.1, 0.44, i % 2 ? '#4d8fd1' : '#ffffff', [0, 0.5 + i * 0.44, 0], 8, [0, i * 0.5, 0]))
    for (const [y, w] of [
      [4.3, 2.6],
      [5.6, 2.0],
      [6.9, 1.4],
    ]) {
      k.solid.push(B(w, 0.08, 0.08, DARKWOOD, [0, y, 0]))
      for (const sx of [-1, 1]) k.solid.push(B(0.42, 0.5, 0.05, sx > 0 ? '#4d8fd1' : '#ffffff', [(sx * w) / 2.3, y + 0.34, 0]), B(0.2, 0.2, 0.06, sx > 0 ? '#ffffff' : '#4d8fd1', [(sx * w) / 2.3, y + 0.34, 0.01], [0, 0, Math.PI / 4]))
    }
    k.solid.push(tint(place(new THREE.TorusGeometry(0.75, 0.12, 6, 16), { p: [0, 8.2, 0], r: [Math.PI / 2, 0, 0] }), '#3f8f5f'))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      k.solid.push(B(0.07, 0.9, 0.02, i % 2 ? '#4d8fd1' : '#ffffff', [Math.cos(a) * 0.75, 7.75, Math.sin(a) * 0.75]))
    }
    k.solid.push(K(0.16, 0.5, '#3f8f5f', [0, 9.5, 0], 8))
  },

  /** Biertisch mit zwei Bänken, Krügen und einer Brezel */
  biertisch: (k) => {
    k.solid.push(B(2.2, 0.07, 0.75, '#e0a85e', [0, 0.78, 0]))
    for (const z of [-0.75, 0.75]) k.solid.push(B(2.2, 0.06, 0.3, '#e0a85e', [0, 0.46, z]))
    for (const x of [-0.85, 0.85]) {
      k.solid.push(B(0.06, 0.76, 0.6, '#5f8f6a', [x, 0.39, 0]))
      for (const z of [-0.75, 0.75]) k.solid.push(B(0.06, 0.44, 0.26, '#5f8f6a', [x, 0.22, z]))
    }
    for (const [x, z] of [
      [-0.5, 0.12],
      [0.45, -0.1],
    ]) {
      k.solid.push(C(0.12, 0.11, 0.3, '#f6e2a0', [x, 0.97, z], 9), C(0.125, 0.125, 0.07, '#ffffff', [x, 1.14, z], 9), tint(place(new THREE.TorusGeometry(0.09, 0.022, 5, 8), { p: [x + 0.14, 0.97, z], r: [0, 0, 0] }), '#f6e2a0'))
    }
    k.solid.push(tint(place(new THREE.TorusGeometry(0.12, 0.04, 5, 10), { p: [0, 0.84, 0.18], r: [Math.PI / 2, 0, 0] }), '#b9783f'))
  },
}

/** Marktbude: Theke, Rückwand, gestreiftes Dach, Lichter an der Dachkante, Ware auf der Theke */
function stall(k: Kit, stripe: string, goods: string[]) {
  const W = 2.9
  const D = 1.9
  k.solid.push(B(W, 0.95, 0.5, WOOD, [0, 0.48, D / 2 - 0.25]), B(W + 0.2, 0.08, 0.7, '#d9a96b', [0, 0.98, D / 2 - 0.22]))
  k.solid.push(B(W, 2.2, 0.1, '#c2925c', [0, 1.1, -D / 2]))
  for (const sx of [-1, 1]) {
    k.solid.push(B(0.1, 2.2, D, '#b98552', [(sx * W) / 2, 1.1, 0]))
    k.solid.push(B(0.13, 2.35, 0.13, DARKWOOD, [(sx * W) / 2, 1.18, D / 2]))
  }
  // gestreiftes Satteldach (First entlang x)
  const n = 8
  for (let i = 0; i < n; i++) {
    const col = i % 2 ? '#fffaf0' : stripe
    const x = -W / 2 - 0.2 + (i + 0.5) * ((W + 0.4) / n)
    for (const sz of [-1, 1]) k.solid.push(B((W + 0.4) / n, 0.07, 1.45, col, [x, 2.62, sz * 0.62], [sz * 0.48, 0, 0]))
  }
  k.solid.push(B(W + 0.44, 0.1, 0.1, DARKWOOD, [0, 2.96, 0]))
  for (let i = 0; i <= 10; i++) k.glow.push(bulb([-W / 2 - 0.15 + (i * (W + 0.3)) / 10, 2.22 - Math.sin((i / 10) * Math.PI) * 0.08, 1.26], i))
  // Schild und Ware
  k.solid.push(B(1.5, 0.36, 0.06, '#fff8e4', [0, 2.05, D / 2 + 0.02]))
  goods.forEach((c, i) => {
    const x = -0.95 + i * 0.95
    k.solid.push(C(0.17, 0.14, 0.24, c, [x, 1.14, D / 2 - 0.2], 9), S(0.14, i % 2 ? '#fff8e4' : '#b9783f', [x + 0.36, 1.12, D / 2 - 0.3], [1, 0.7, 1], 0))
  })
  k.glow.push(B(0.2, 0.26, 0.2, WARM, [W / 2 - 0.3, 1.9, D / 2 - 0.3]))
}

/** Segelboot an der Boje: Rumpf, Mast, Baum mit grauer Persenning (liegt im Wasser) */
function boat(k: Kit, hull: string, stripe: string) {
  const y = -0.45
  const shape = new THREE.Shape()
  shape.moveTo(-1.9, 0)
  shape.quadraticCurveTo(-1.2, 0.72, 0.4, 0.66)
  shape.quadraticCurveTo(1.7, 0.5, 2.3, 0)
  shape.quadraticCurveTo(1.7, -0.5, 0.4, -0.66)
  shape.quadraticCurveTo(-1.2, -0.72, -1.9, 0)
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.62, bevelEnabled: false, curveSegments: 6 })
  k.solid.push(tint(place(g, { p: [0, y - 0.14, 0], r: [-Math.PI / 2, 0, 0] }), hull))
  const g2 = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: false, curveSegments: 6 })
  k.solid.push(tint(place(g2, { p: [0, y + 0.42, 0], r: [-Math.PI / 2, 0, 0], s: [1.03, 1.05, 1] }), stripe))
  k.solid.push(C(0.05, 0.06, 4.6, '#d9c9a3', [0.35, y + 2.9, 0], 6))
  k.solid.push(C(0.04, 0.04, 2.3, '#d9c9a3', [-0.75, y + 1.12, 0], 6, [0, 0, Math.PI / 2]))
  // Persenning über dem Baum
  k.solid.push(prism(2.4, 0.5, 0.95, '#9aa3ad', [-0.7, y + 0.62, 0]))
  // Boje
  k.solid.push(S(0.22, '#ff8a3d', [3.1, y + 0.06, 0.4], 1, 1))
}

function build(defs: PieceDef[]) {
  const kit: Kit = { solid: [], glow: [] }
  for (const d of defs) {
    const fn = BUILD[d.kind]
    if (!fn) continue
    const part: Kit = { solid: [], glow: [] }
    fn(part)
    for (const g of part.solid) kit.solid.push(place(g, { p: [d.x, 0, d.z], r: [0, d.rot ?? 0, 0] }))
    for (const g of part.glow) kit.glow.push(place(g, { p: [d.x, 0, d.z], r: [0, d.rot ?? 0, 0] }))
  }
  return { solid: kit.solid.length ? fuse(kit.solid) : null, glow: kit.glow.length ? fuse(kit.glow) : null }
}

let glowMat: THREE.Material | null = null
export const glowMaterial = () => (glowMat ??= applyCurve(new THREE.MeshBasicMaterial({ vertexColors: true })))

/** Alle Kulissen eines Viertels (im Koordinatensystem des Hauses) */
export function Quarter({ site }: { site: Site }) {
  const geo = useMemo(() => build(site.q.pieces), [site])
  return (
    <>
      {geo.solid && <mesh geometry={geo.solid} material={toon('#ffffff', { vertexColors: true, season: 'snow' })} castShadow receiveShadow />}
      {geo.glow && <mesh geometry={geo.glow} material={glowMaterial()} />}
    </>
  )
}
