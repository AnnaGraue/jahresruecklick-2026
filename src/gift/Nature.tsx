import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { toon } from '../materials/toon'
import { nature, type Prop } from './world'

const dummy = new THREE.Object3D()
const color = new THREE.Color()

function makeGeos() {
  const crown = mergeGeometries(
    [
      [0, 2.05, 0, 1.0],
      [0.62, 1.72, 0.22, 0.68],
      [-0.5, 1.78, -0.28, 0.66],
      [0.05, 2.65, -0.1, 0.6],
    ].map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z)),
  )!
  const pine = mergeGeometries(
    [
      [1.15, 1.5, 1.35],
      [0.88, 1.3, 2.2],
      [0.58, 1.1, 2.95],
    ].map(([r, h, y]) => new THREE.ConeGeometry(r, h, 9).translate(0, y, 0)),
  )!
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
  return {
    trunk: new THREE.CylinderGeometry(0.15, 0.24, 1.4, 7).translate(0, 0.7, 0),
    pineTrunk: new THREE.CylinderGeometry(0.14, 0.2, 0.8, 7).translate(0, 0.4, 0),
    crown,
    pine,
    rock: new THREE.DodecahedronGeometry(0.7, 0).scale(1, 0.62, 1).translate(0, 0.2, 0),
    bush: mergeGeometries([
      new THREE.IcosahedronGeometry(0.62, 1).scale(1, 0.8, 1).translate(0, 0.38, 0),
      new THREE.IcosahedronGeometry(0.45, 1).scale(1, 0.8, 1).translate(0.5, 0.28, 0.15),
    ])!,
    flowerHead: new THREE.IcosahedronGeometry(0.12, 0).scale(1, 0.7, 1).translate(0, 0.3, 0),
    flowerStem: new THREE.CylinderGeometry(0.025, 0.025, 0.3, 4).translate(0, 0.15, 0),
    tuft,
  }
}

function Instances({ geo, mat, props, useColor, shadow = false }: { geo: THREE.BufferGeometry; mat: THREE.Material; props: Prop[]; useColor?: boolean; shadow?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    props.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.set(0, p.rot, 0)
      dummy.scale.setScalar(p.s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      if (useColor) mesh.setColorAt(i, color.setHex(p.color))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [props, useColor])
  if (!props.length) return null
  return <instancedMesh ref={ref} args={[geo, mat, props.length]} castShadow={shadow} receiveShadow={shadow} frustumCulled={false} />
}

/** Bäume, Büsche, Steine, Blumen und Gras – alles instanziert */
export function Nature() {
  const geos = useMemo(makeGeos, [])
  return (
    <group>
      <Instances geo={geos.trunk} mat={toon('#a8713f')} props={nature.trees} shadow />
      <Instances geo={geos.crown} mat={toon('#ffffff', { wind: 0.012 })} props={nature.trees} useColor shadow />
      <Instances geo={geos.pineTrunk} mat={toon('#a8713f')} props={nature.pines} />
      <Instances geo={geos.pine} mat={toon('#4e9b6c')} props={nature.pines} shadow />
      <Instances geo={geos.rock} mat={toon('#ffffff')} props={nature.rocks} useColor shadow />
      <Instances geo={geos.bush} mat={toon('#ffffff')} props={nature.bushes} useColor />
      <Instances geo={geos.flowerHead} mat={toon('#ffffff', { wind: 0.9 })} props={nature.flowers} useColor />
      <Instances geo={geos.flowerStem} mat={toon('#5aa83c', { wind: 0.9 })} props={nature.flowers} />
      <Instances geo={geos.tuft} mat={toon('#ffffff', { wind: 0.9, side: THREE.DoubleSide })} props={nature.tufts} useColor />
    </group>
  )
}
