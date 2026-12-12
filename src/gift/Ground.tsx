import { useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { toon } from '../materials/toon'
import { G } from './config'
import { heightAt, pathDistance } from './world'

const GRASS = new THREE.Color('#8ed066')
const GRASS_HOME = new THREE.Color(PALETTE.wiese)
const PATH = new THREE.Color(PALETTE.weg)
const tmp = new THREE.Color()

function noise(x: number, z: number) {
  return Math.sin(x * 0.31 + Math.sin(z * 0.17)) * 0.5 + Math.sin(z * 0.27 + x * 0.11) * 0.5
}

function buildGround() {
  const radii: number[] = []
  for (let r = 0; r < 20; r += 1) radii.push(r)
  for (let r = 20; r <= G.radius; r += 0.5) radii.push(r)
  const seg = 300
  const pos: number[] = []
  const col: number[] = []
  for (const r of radii) {
    for (let i = 0; i < seg; i++) {
      const phi = (i / seg) * Math.PI * 2
      const x = -Math.sin(phi) * r
      const z = Math.cos(phi) * r
      const y = heightAt(x, z)
      pos.push(x, y, z)
      tmp.lerpColors(GRASS_HOME, GRASS, THREE.MathUtils.smoothstep(r, 8, 14))
      tmp.multiplyScalar(1 + noise(x, z) * 0.045 + noise(x * 3.1, z * 2.7) * 0.025 + y * 0.02)
      const d = pathDistance(x, z) + noise(x * 2.3, z * 2.3) * 0.22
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
    [G.radius - 0.05, 0.0],
    [G.radius + 1.2, -0.06],
    [G.radius + 3.5, -0.28],
    [G.radius + 5.5, -0.75],
    [G.radius + 9, -2.4],
  ].map(([r, y]) => new THREE.Vector2(r, y))
  return new THREE.LatheGeometry(pts, 140)
}

/** Wiese mit Wegen und sanften Hügeln, rundherum Strand */
export function Ground() {
  const ground = useMemo(buildGround, [])
  const beach = useMemo(buildBeach, [])
  return (
    <group>
      <mesh geometry={ground} material={toon('#ffffff', { vertexColors: true })} receiveShadow />
      <mesh geometry={beach} material={toon(PALETTE.sand, { side: THREE.DoubleSide })} receiveShadow />
    </group>
  )
}
