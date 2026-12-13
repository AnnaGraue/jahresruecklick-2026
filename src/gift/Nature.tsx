import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { toon } from '../materials/toon'
import { bushGeo, crownGeo, flowerBaseGeo, petalsGeo, pineGeo, rockGeo, trunkGeo } from './flora'
import { place } from './geo'
import { runtime } from './runtime'
import { nature, type Prop } from './world'

const dummy = new THREE.Object3D()
const color = new THREE.Color()

function tuftGeo() {
  // Grasbüschel: drei schmale Halme, Normalen nach oben, damit sie wie der Boden leuchten
  const pos: number[] = []
  for (const [rot, h, ox, lean] of [
    [0, 0.42, 0.0, 0.08],
    [2.1, 0.32, 0.12, -0.05],
    [4.2, 0.36, -0.1, 0.02],
  ]) {
    const c = Math.cos(rot)
    const sn = Math.sin(rot)
    const w = 0.07
    for (const [x, y, z] of [
      [-w, 0, 0],
      [w, 0, 0],
      [lean, h, 0.02],
    ])
      pos.push(x * c - z * sn + ox, y, x * sn + z * c)
  }
  const tuft = new THREE.BufferGeometry()
  tuft.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  tuft.computeVertexNormals()
  const n = tuft.getAttribute('normal')
  for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.3, 1, n.getZ(i) * 0.3)
  return tuft
}

function setInstance(mesh: THREE.InstancedMesh, i: number, p: Prop, tiltX = 0, tiltZ = 0, squash = 1) {
  dummy.position.set(p.x, p.y, p.z)
  dummy.rotation.set(tiltX, p.rot, tiltZ)
  dummy.scale.set(p.s, p.s * squash, p.s)
  dummy.updateMatrix()
  mesh.setMatrixAt(i, dummy.matrix)
}

/** unsichtbar, wirft aber Schatten */
const shadowOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })

export function Instances({
  geo,
  mat,
  props,
  useColor,
  shadow = false,
  shadowGeo,
  meshRef,
}: {
  /** grobe Ersatzform, die statt des feinen Netzes den Schatten wirft */
  shadowGeo?: THREE.BufferGeometry
  geo: THREE.BufferGeometry
  mat: THREE.Material
  props: Prop[]
  useColor?: boolean
  shadow?: boolean
  meshRef?: React.RefObject<THREE.InstancedMesh | null>
}) {
  const own = useRef<THREE.InstancedMesh>(null)
  const ref = meshRef ?? own
  const proxy = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    props.forEach((p, i) => {
      setInstance(mesh, i, p)
      if (proxy.current) setInstance(proxy.current, i, p)
      if (useColor) mesh.setColorAt(i, color.setHex(p.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (proxy.current) proxy.current.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [props, useColor, ref])
  if (!props.length) return null
  return (
    <>
      <instancedMesh ref={ref} args={[geo, mat, props.length]} castShadow={shadow && !shadowGeo} receiveShadow={shadow} frustumCulled={false} />
      {shadowGeo && <instancedMesh ref={proxy} args={[shadowGeo, shadowOnly, props.length]} castShadow frustumCulled={false} />}
    </>
  )
}

/** Bäume, Büsche, Steine, Blumen und Gras – alles instanziert. Geschüttelte Bäume wackeln. */
export function Nature() {
  const geos = useMemo(() => ({ trunk: trunkGeo(1.5), pineTrunk: trunkGeo(0.9), crown: crownGeo(), pine: pineGeo(), rock: rockGeo(), bush: bushGeo(), crownShadow: place(new THREE.IcosahedronGeometry(1.5, 0), { p: [0, 2.12, 0], s: [1, 0.9, 1] }), bushShadow: place(new THREE.IcosahedronGeometry(0.8, 0), { p: [0.05, 0.3, 0], s: [1.15, 0.7, 0.9] }), petals: petalsGeo('stern'), flowerBase: flowerBaseGeo(), tuft: tuftGeo() }), [])
  const solid = toon('#ffffff', { vertexColors: true })
  const trunk = useRef<THREE.InstancedMesh>(null)
  const crown = useRef<THREE.InstancedMesh>(null)
  const pineTrunk = useRef<THREE.InstancedMesh>(null)
  const pine = useRef<THREE.InstancedMesh>(null)

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    for (const id of Object.keys(runtime.shake)) {
      const age = t - runtime.shake[id]
      const isPine = id[0] === 'p'
      const i = Number(id.slice(1))
      const p = (isPine ? nature.pines : nature.trees)[i]
      const a = isPine ? pineTrunk.current : trunk.current
      const b = isPine ? pine.current : crown.current
      if (!p || !a || !b) continue
      const done = age > 1.1
      const k = done ? 0 : Math.sin(age * 30) * 0.075 * (1 - age / 1.1)
      setInstance(a, i, p, k * 0.5, k * 0.4)
      setInstance(b, i, p, k, k * 0.8, 1 + Math.abs(k) * 0.5)
      a.instanceMatrix.needsUpdate = true
      b.instanceMatrix.needsUpdate = true
      if (done) delete runtime.shake[id]
    }
  })

  return (
    <group>
      <Instances meshRef={trunk} geo={geos.trunk} mat={solid} props={nature.trees} shadow />
      <Instances meshRef={crown} geo={geos.crown} mat={toon('#ffffff', { vertexColors: true, wind: 0.012 })} props={nature.trees} useColor shadow shadowGeo={geos.crownShadow} />
      <Instances meshRef={pineTrunk} geo={geos.pineTrunk} mat={solid} props={nature.pines} />
      <Instances meshRef={pine} geo={geos.pine} mat={solid} props={nature.pines} shadow />
      <Instances geo={geos.rock} mat={solid} props={nature.rocks} useColor shadow />
      <Instances geo={geos.bush} mat={solid} props={nature.bushes} useColor shadow shadowGeo={geos.bushShadow} />
      <Instances geo={geos.petals} mat={toon('#ffffff', { vertexColors: true, wind: 0.9 })} props={nature.flowers} useColor />
      <Instances geo={geos.flowerBase} mat={toon('#ffffff', { vertexColors: true, wind: 0.9 })} props={nature.flowers} />
      <Instances geo={geos.tuft} mat={toon('#ffffff', { wind: 0.9, side: THREE.DoubleSide })} props={nature.tufts} useColor />
    </group>
  )
}
