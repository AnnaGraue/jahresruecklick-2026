import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toon } from '../materials/toon'
import { nature, polar, sectorMid, type Nature, type Prop } from '../world/layout'
import { useHorizonCull } from './useHorizonCull'

function crownGeometry() {
  const parts = [
    [0, 2.05, 0, 1.0],
    [0.62, 1.72, 0.22, 0.68],
    [-0.5, 1.78, -0.28, 0.66],
    [0.05, 2.65, -0.1, 0.6],
  ].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z))
  return mergeGeometries(parts)!
}

function pineGeometries() {
  const tiers = [
    [1.15, 1.5, 1.35],
    [0.88, 1.3, 2.2],
    [0.58, 1.1, 2.95],
  ]
  const green = tiers.map(([r, h, y]) => new THREE.ConeGeometry(r, h, 9).translate(0, y, 0))
  const snow = tiers.map(([r, h, y]) => {
    const k = 0.45
    return new THREE.ConeGeometry(r * k + 0.04, h * k, 9).translate(0, y + h / 2 - (h * k) / 2 + 0.03, 0)
  })
  return { green: mergeGeometries(green)!, snow: mergeGeometries(snow)! }
}

const dummy = new THREE.Object3D()
const color = new THREE.Color()

function useInstances(ref: React.RefObject<THREE.InstancedMesh | null>, props: Prop[], opts: { scaleY?: number; useColor?: boolean; jitter?: boolean } = {}) {
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    props.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(0, p.rot, 0)
      dummy.scale.set(p.s, p.s * (opts.scaleY ?? 1), p.s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      if (opts.useColor) mesh.setColorAt(i, color.setHex(p.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [ref, props, opts.scaleY, opts.useColor])
}

type Geos = ReturnType<typeof makeGeos>

function makeGeos() {
  const pine = pineGeometries()
  return {
    trunk: new THREE.CylinderGeometry(0.15, 0.24, 1.4, 7).translate(0, 0.7, 0),
    pineTrunk: new THREE.CylinderGeometry(0.14, 0.2, 0.8, 7).translate(0, 0.4, 0),
    crown: crownGeometry(),
    pineGreen: pine.green,
    pineSnow: pine.snow,
    rock: new THREE.DodecahedronGeometry(0.7, 0).scale(1, 0.62, 1).translate(0, 0.2, 0),
    bush: mergeGeometries([
      new THREE.IcosahedronGeometry(0.62, 1).scale(1, 0.8, 1).translate(0, 0.38, 0),
      new THREE.IcosahedronGeometry(0.45, 1).scale(1, 0.8, 1).translate(0.5, 0.28, 0.15),
    ])!,
    flowerHead: new THREE.IcosahedronGeometry(0.12, 0).scale(1, 0.7, 1).translate(0, 0.3, 0),
    flowerStem: new THREE.CylinderGeometry(0.025, 0.025, 0.3, 4).translate(0, 0.15, 0),
    tuft: tuftGeometry(),
  }
}

/** Grasbüschel: drei schmale, leicht geneigte Halme (je ein Dreieck) */
function tuftGeometry() {
  const pos: number[] = []
  const blades = [
    [0, 0.42, 0.0, 0.08],
    [2.1, 0.32, 0.12, -0.05],
    [4.2, 0.36, -0.1, 0.02],
  ]
  for (const [rot, h, ox, lean] of blades) {
    const c = Math.cos(rot)
    const sn = Math.sin(rot)
    const w = 0.07
    const pts = [
      [-w, 0, 0],
      [w, 0, 0],
      [lean, h, 0.02],
    ].map(([x, y, z]) => [x * c - z * sn + ox, y, x * sn + z * c])
    pos.push(...pts.flat())
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  // Normalen nach oben biegen, damit die Halme wie der Boden beleuchtet werden
  const n = g.getAttribute('normal')
  for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 1, n.getZ(i) * 0.3)
  n.needsUpdate = true
  return g
}

function Instances({ geo, mat, props, useColor, shadow = false }: { geo: THREE.BufferGeometry; mat: THREE.Material; props: Prop[]; useColor?: boolean; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useInstances(ref, props, { useColor })
  if (!props.length) return null
  return <instancedMesh ref={ref} args={[geo, mat, props.length]} castShadow={shadow} receiveShadow={shadow} />
}

/** Ein Stück Insel (zwei Monate). So kann three.js ganze Stücke weglassen, die nicht im Bild sind. */
function Chunk({ geos, n, k }: { geos: Geos; n: Nature; k: number }) {
  const ref = useRef<THREE.Group>(null)
  const c = k < 0 ? { x: 0, z: 0 } : polar(sectorMid(k * CHUNK_MONTHS), 34)
  useHorizonCull(ref, c.x, c.z, k < 0 ? 19 : 19, 4.5)
  return (
    <group ref={ref}>
      <Instances geo={geos.trunk} mat={toon('#a8713f')} props={n.roundTrees} shadow />
      <Instances geo={geos.crown} mat={toon('#ffffff', { wind: 0.012 })} props={n.roundTrees} useColor shadow />
      <Instances geo={geos.pineTrunk} mat={toon('#a8713f')} props={n.pines} />
      <Instances geo={geos.pineGreen} mat={toon('#4e9b6c')} props={n.pines} shadow />
      <Instances geo={geos.pineSnow} mat={toon('#fbfdff')} props={n.pines} />
      <Instances geo={geos.rock} mat={toon('#ffffff')} props={n.rocks} useColor shadow />
      <Instances geo={geos.bush} mat={toon('#ffffff')} props={n.bushes} useColor />
      <Instances geo={geos.flowerHead} mat={toon('#ffffff', { wind: 0.9 })} props={n.flowers} useColor />
      <Instances geo={geos.flowerStem} mat={toon('#5aa83c', { wind: 0.9 })} props={n.flowers} />
      <Instances geo={geos.tuft} mat={toon('#ffffff', { wind: 0.9, side: THREE.DoubleSide })} props={n.tufts} useColor />
    </group>
  )
}

const CHUNK_MONTHS = 1

/** Alle Bäume, Büsche, Steine und Blumen – instanziert und in Stücke aufgeteilt. */
export function Nature() {
  const geos = useMemo(makeGeos, [])
  const chunks = useMemo(() => {
    const keyOf = (p: Prop) => (p.month < 0 ? -1 : Math.floor(p.month / CHUNK_MONTHS))
    const map = new Map<number, Nature>()
    const get = (k: number): Nature => {
      let c = map.get(k)
      if (!c) {
        c = { tufts: [], roundTrees: [], pines: [], rocks: [], flowers: [], bushes: [] }
        map.set(k, c)
      }
      return c
    }
    ;(Object.keys(nature) as (keyof Nature)[]).forEach((kind) => nature[kind].forEach((p) => get(keyOf(p))[kind].push(p)))
    return [...map.entries()]
  }, [])
  return (
    <group>
      {chunks.map(([k, n]) => (
        <Chunk key={k} k={k} geos={geos} n={n} />
      ))}
    </group>
  )
}
