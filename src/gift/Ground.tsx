import { useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { toon } from '../materials/toon'
import { G } from './config'
import { BEACH, GARDEN, beds, heightAt, pathDistance, polar, sites } from './world'

/** Kantenlänge der Bodenkarte in Metern (Wiese + Strand) */
const SPAN = (G.radius + 9.5) * 2
const SIZE = 1024

function rng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Der ganze Boden als ein gemaltes Bild: Wiese mit Flickenmuster, Klee und Halmen,
 * Sandwege mit weichem Rand und Kieseln, Pflaster vor dem Haus, Strand mit nassem Saum.
 */
function paintGround() {
  const c = document.createElement('canvas')
  c.width = c.height = SIZE
  const g = c.getContext('2d')!
  const k = SIZE / SPAN // Pixel pro Meter
  const X = (x: number) => (x / SPAN + 0.5) * SIZE
  const Y = (z: number) => (z / SPAN + 0.5) * SIZE
  const rnd = rng(77)
  const dot = (x: number, z: number, r: number, color: string, alpha = 1, sy = 1) => {
    g.globalAlpha = alpha
    g.fillStyle = color
    g.beginPath()
    g.ellipse(X(x), Y(z), r * k, r * k * sy, 0, 0, Math.PI * 2)
    g.fill()
  }
  const inDisc = (rMax: number) => {
    const r = Math.sqrt(rnd()) * rMax
    const a = rnd() * Math.PI * 2
    return [Math.cos(a) * r, Math.sin(a) * r, r] as const
  }

  // ---- Strand
  g.fillStyle = PALETTE.sand
  g.fillRect(0, 0, SIZE, SIZE)
  const wet = g.createRadialGradient(X(0), Y(0), (G.radius + 2.6) * k, X(0), Y(0), (G.radius + 6) * k)
  wet.addColorStop(0, 'rgba(226,196,140,0)')
  wet.addColorStop(0.75, 'rgba(226,196,140,0.75)')
  wet.addColorStop(1, 'rgba(214,186,134,0.9)')
  g.fillStyle = wet
  g.fillRect(0, 0, SIZE, SIZE)
  for (let i = 0; i < 2600; i++) {
    const [x, z, r] = inDisc(G.radius + 6)
    if (r < G.radius - 1) continue
    dot(x, z, 0.05 + rnd() * 0.09, rnd() < 0.5 ? '#fff4d2' : '#dcc28a', 0.5 + rnd() * 0.4)
  }
  // angespülte Linien
  g.lineCap = 'round'
  for (let i = 0; i < 46; i++) {
    const a0 = rnd() * Math.PI * 2
    const r = G.radius + 2.2 + rnd() * 1.6
    g.globalAlpha = 0.35
    g.strokeStyle = '#fff6da'
    g.lineWidth = 0.1 * k
    g.beginPath()
    g.arc(X(0), Y(0), r * k, a0, a0 + 0.05 + rnd() * 0.12)
    g.stroke()
  }

  // ---- Wiese mit welligem Rand
  const edge = (a: number) => G.radius + 0.25 + 0.3 * Math.sin(a * 9) + 0.22 * Math.sin(a * 17 + 1.3) + 0.14 * Math.sin(a * 31 + 0.6)
  const meadow = (grow: number) => {
    g.beginPath()
    for (let i = 0; i <= 720; i++) {
      const a = (i / 720) * Math.PI * 2
      const r = edge(a) + grow
      const px = X(Math.cos(a) * r)
      const py = Y(Math.sin(a) * r)
      if (i) g.lineTo(px, py)
      else g.moveTo(px, py)
    }
    g.closePath()
  }
  g.globalAlpha = 1
  meadow(0.22)
  g.fillStyle = '#d8d596' // heller Saum zwischen Gras und Sand
  g.fill()
  meadow(0)
  const grass = g.createRadialGradient(X(0), Y(0), 6 * k, X(0), Y(0), G.radius * k)
  grass.addColorStop(0, PALETTE.wiese)
  grass.addColorStop(0.3, '#8ed066')
  grass.addColorStop(0.9, '#8acd62')
  grass.addColorStop(1, '#93d168')
  g.fillStyle = grass
  g.fill()
  g.save()
  meadow(0)
  g.clip()
  // große weiche Flecken
  for (let i = 0; i < 150; i++) {
    const [x, z] = inDisc(G.radius)
    dot(x, z, 1.4 + rnd() * 3, rnd() < 0.5 ? '#a2dc78' : '#7cc257', 0.1, 0.7 + rnd() * 0.5)
  }
  // Flickenmuster aus Dreiecken – gibt der Wiese ihren gezeichneten Look
  const cell = 1.55
  const h = (cell * Math.sqrt(3)) / 2
  for (let j = -30; j <= 30; j++) {
    for (let i = -30; i <= 30; i++) {
      const x0 = i * cell + (j % 2 ? cell / 2 : 0)
      const z0 = j * h
      if (Math.hypot(x0, z0) > G.radius + 1) continue
      for (const up of [0, 1]) {
        const v = rnd()
        if (v > 0.56) continue
        g.globalAlpha = 0.035 + v * 0.085
        g.fillStyle = v < 0.28 ? '#b4e58a' : '#6fb44c'
        g.beginPath()
        if (up) {
          g.moveTo(X(x0), Y(z0))
          g.lineTo(X(x0 + cell), Y(z0))
          g.lineTo(X(x0 + cell / 2), Y(z0 + h))
        } else {
          g.moveTo(X(x0 + cell), Y(z0))
          g.lineTo(X(x0 + cell * 1.5), Y(z0 + h))
          g.lineTo(X(x0 + cell / 2), Y(z0 + h))
        }
        g.closePath()
        g.fill()
      }
    }
  }
  // Halme und Klee
  for (let i = 0; i < 5200; i++) {
    const [x, z] = inDisc(G.radius)
    if (pathDistance(x, z) < 0.5) continue
    const v = rnd()
    if (v < 0.62) {
      g.globalAlpha = 0.34
      g.strokeStyle = v < 0.3 ? '#69ad49' : '#b7e88e'
      g.lineWidth = 0.055 * k
      g.beginPath()
      g.moveTo(X(x - 0.1), Y(z - 0.12))
      g.lineTo(X(x), Y(z + 0.08))
      g.lineTo(X(x + 0.12), Y(z - 0.1))
      g.stroke()
    } else if (v < 0.93) {
      dot(x, z, 0.1 + rnd() * 0.08, '#74b951', 0.34)
    } else {
      dot(x, z, 0.075, rnd() < 0.5 ? '#fffbe8' : '#ffe98a', 0.85)
    }
  }
  g.restore()

  // ---- Wege: dunkler Saum, Sand, heller Kern
  const ways = (grow: number) => {
    g.lineCap = 'round'
    g.lineJoin = 'round'
    const w = (m: number) => Math.max(0.01, m + grow * 2) * k
    g.lineWidth = w(G.pathHalf * 2)
    g.beginPath()
    g.arc(X(0), Y(0), G.ring * k, 0, Math.PI * 2)
    g.stroke()
    g.beginPath()
    g.moveTo(X(0), Y(0))
    g.lineTo(X(0), Y(G.radius + 0.6))
    g.stroke()
    g.lineWidth = w(2.5)
    for (const s of sites) {
      const a = polar(s.phi, G.ring)
      const b = polar(s.phi, G.siteR - 3.2)
      g.beginPath()
      g.moveTo(X(a.x), Y(a.z))
      g.lineTo(X(b.x), Y(b.z))
      g.stroke()
    }
    g.beginPath()
    g.arc(X(0), Y(0), Math.max(0.1, G.plaza + grow) * k, 0, Math.PI * 2)
    for (const s of sites) {
      g.moveTo(X(s.stand.x) + (2.6 + grow) * k, Y(s.stand.z))
      g.arc(X(s.stand.x), Y(s.stand.z), Math.max(0.1, 2.6 + grow) * k, 0, Math.PI * 2)
    }
    g.fill()
  }
  g.globalAlpha = 0.5
  g.strokeStyle = g.fillStyle = '#79bb55'
  ways(0.34)
  g.globalAlpha = 1
  g.strokeStyle = g.fillStyle = '#e3cd97'
  ways(0.1)
  g.strokeStyle = g.fillStyle = PALETTE.weg
  ways(-0.08)
  g.globalAlpha = 0.55
  g.strokeStyle = g.fillStyle = '#f6e8bd'
  ways(-0.55)
  // ausgefranster Rand, Kiesel, Grasbüschel auf dem Weg
  for (let i = 0; i < 26000; i++) {
    const [x, z] = inDisc(G.radius - 0.3)
    const d = pathDistance(x, z)
    if (d > 0.3) continue
    const v = rnd()
    if (d > -0.16) dot(x, z, 0.14 + rnd() * 0.2, v < 0.55 ? '#e9d5a0' : '#86c861', 0.9)
    else if (v < 0.16) dot(x, z, 0.05 + rnd() * 0.07, v < 0.08 ? '#fbf1d0' : '#d3ba82', 0.9, 0.75)
    else if (v < 0.172 && d < -0.5) dot(x, z, 0.2 + rnd() * 0.18, '#dcc58c', 0.45, 0.7)
  }
  // Pflaster vor dem Haus: Steine in Ringen
  g.lineCap = 'round'
  for (let r = 1.3; r < G.plaza - 0.5; r += 1.02) {
    const n = Math.round((Math.PI * 2 * r) / 1.25)
    const off = rnd() * 6
    for (let i = 0; i < n; i++) {
      const a0 = off + (i / n) * Math.PI * 2
      g.globalAlpha = 0.5 + rnd() * 0.3
      g.strokeStyle = rnd() < 0.5 ? '#f8ecc6' : '#e6d3a1'
      g.lineWidth = 0.66 * k
      g.beginPath()
      g.arc(X(0), Y(0), r * k, a0, a0 + ((Math.PI * 2) / n) * 0.52)
      g.stroke()
    }
  }
  // Erde unter Garten und Beeten, damit sie nicht aufgesetzt wirken
  g.globalAlpha = 0.5
  g.fillStyle = '#c9b377'
  g.beginPath()
  g.ellipse(X(GARDEN.x), Y(GARDEN.z), 2.5 * k, 3.1 * k, 0, 0, Math.PI * 2)
  g.fill()
  for (const b of beds) dot(b.x, b.z, 1.7, '#74b951', 0.4)
  g.globalAlpha = 1

  const tex = new THREE.CanvasTexture(c)
  tex.flipY = false
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function buildGround() {
  const radii: number[] = [0, 5, 9.6]
  for (let r = 10.2; r < G.radius - 0.3; r += 0.6) radii.push(r)
  for (const [r] of BEACH) radii.push(r)
  const seg = 200
  const pos: number[] = []
  const uv: number[] = []
  for (const r of radii) {
    for (let i = 0; i < seg; i++) {
      const phi = (i / seg) * Math.PI * 2
      const x = -Math.sin(phi) * r
      const z = Math.cos(phi) * r
      // der Steg schwebt über dem Sand – darunter bleibt der Strand
      const y = r > G.radius - 0.1 ? BEACH[Math.max(0, radii.indexOf(r) - (radii.length - BEACH.length))][1] : heightAt(x, z)
      pos.push(x, y, z)
      uv.push(x / SPAN + 0.5, z / SPAN + 0.5)
    }
  }
  const idx: number[] = []
  for (let ri = 0; ri < radii.length - 1; ri++) {
    for (let i = 0; i < seg; i++) {
      const a = ri * seg + i
      const b = ri * seg + ((i + 1) % seg)
      const c = (ri + 1) * seg + i
      const d = (ri + 1) * seg + ((i + 1) % seg)
      idx.push(a, b, c, b, d, c)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Wiese mit Wegen und sanften Hügeln, rundherum Strand – ein Netz, ein gemaltes Bild */
export function Ground() {
  const ground = useMemo(buildGround, [])
  const map = useMemo(paintGround, [])
  return <mesh geometry={ground} material={toon('#ffffff', { map })} receiveShadow />
}
