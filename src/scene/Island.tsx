import { useMemo } from 'react'
import * as THREE from 'three'
import { ISLAND, PALETTE } from '../config'
import { toon } from '../materials/toon'
import { HARBOR_HALF, SECTOR, bearing, heightAt, pathDistance, seasonOf, type Season } from '../world/layout'

const GROUND: Record<Season, string> = {
  winter: '#f6f9ff',
  spring: '#a6dd7a',
  summer: '#86cc5e',
  autumn: '#d2c46a',
}
const HOME = new THREE.Color(PALETTE.wiese)
const PATH = new THREE.Color(PALETTE.weg)
const seasonColors = Object.fromEntries(Object.entries(GROUND).map(([k, v]) => [k, new THREE.Color(v)])) as Record<Season, THREE.Color>

const tmp = new THREE.Color()
const tmp2 = new THREE.Color()

/** Jahreszeiten-Farbe an einem Winkel, mit weichem Übergang an den Monatsgrenzen */
function seasonColorAt(phi: number, out: THREE.Color) {
  const rel = (phi - HARBOR_HALF) / SECTOR
  const m = Math.min(11, Math.max(0, Math.floor(rel)))
  out.copy(seasonColors[seasonOf(phi < HARBOR_HALF || phi > Math.PI * 2 - HARBOR_HALF ? 0 : m)])
  const f = rel - m
  const blend = 0.12
  if (f < blend && m > 0) {
    tmp2.copy(seasonColors[seasonOf(m - 1)])
    out.lerp(tmp2, (blend - f) / blend / 2)
  } else if (f > 1 - blend && m < 11) {
    tmp2.copy(seasonColors[seasonOf(m + 1)])
    out.lerp(tmp2, (f - (1 - blend)) / blend / 2)
  }
  return out
}

function noise(x: number, z: number) {
  return Math.sin(x * 0.31 + Math.sin(z * 0.17)) * 0.5 + Math.sin(z * 0.27 + x * 0.11) * 0.5
}

function buildGround() {
  const radii: number[] = []
  for (let r = 0; r < 30; r += 1) radii.push(r)
  for (let r = 30; r < 42; r += 0.5) radii.push(r)
  for (let r = 42; r <= ISLAND.radius; r += 1) radii.push(r)
  const seg = 360
  const pos: number[] = []
  const col: number[] = []
  for (const r of radii) {
    for (let i = 0; i < seg; i++) {
      const phi = (i / seg) * Math.PI * 2
      const x = -Math.sin(phi) * r
      const z = Math.cos(phi) * r
      const y = heightAt(x, z)
      pos.push(x, y, z)
      // Jahreszeit außen, Wiese zuhause
      seasonColorAt(bearing(x, z), tmp)
      const homeMix = THREE.MathUtils.smoothstep(r, ISLAND.homeRadius - 2.5, ISLAND.homeRadius + 2.5)
      tmp.lerpColors(HOME, tmp, homeMix)
      // leichte Farbwolken für Lebendigkeit
      tmp.multiplyScalar(1 + noise(x, z) * 0.04 + noise(x * 3.1, z * 2.7) * 0.025 + y * 0.018)
      // Wege mit unregelmäßigem Rand
      const d = pathDistance(x, z) + noise(x * 2.3, z * 2.3) * 0.25
      if (d < 0.35) tmp.lerp(PATH, THREE.MathUtils.clamp((0.35 - d) / 0.5, 0, 1))
      col.push(tmp.r, tmp.g, tmp.b)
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
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function buildBeach() {
  const pts = [
    [ISLAND.radius - 0.05, 0.0],
    [ISLAND.radius + 1.2, -0.06],
    [ISLAND.radius + 3.5, -0.28],
    [ISLAND.radius + 5.5, -0.75],
    [ISLAND.radius + 9, -2.4],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  const g = new THREE.LatheGeometry(pts, 180)
  return g
}

export function Island() {
  const ground = useMemo(buildGround, [])
  const beach = useMemo(buildBeach, [])
  return (
    <group>
      <mesh geometry={ground} material={toon('#ffffff', { vertexColors: true })} receiveShadow />
      <mesh geometry={beach} material={toon(PALETTE.sand, { side: THREE.DoubleSide })} receiveShadow />
    </group>
  )
}

