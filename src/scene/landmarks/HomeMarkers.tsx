import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PALETTE } from '../../config'
import { toon } from '../../materials/toon'
import { useGame } from '../../store/game'
import { stations } from '../../world/layout'

/**
 * Erlebnisse zuhause: Blumentöpfe (lokal) und Fähnchen mit Stern (Meilensteine).
 * Alle zusammen instanziert – nur wenige Draw Calls, egal wie viele Erlebnisse es sind.
 */
function geometries() {
  const pot = mergeGeometries([
    new THREE.CylinderGeometry(0.32, 0.24, 0.55, 12).translate(0, 0.28, 0),
    new THREE.CylinderGeometry(0.36, 0.36, 0.1, 12).translate(0, 0.56, 0),
  ])!
  const plant = mergeGeometries([
    new THREE.CylinderGeometry(0.035, 0.035, 0.6, 5).translate(0, 0.9, 0),
    new THREE.SphereGeometry(0.14, 8, 6).scale(1, 0.4, 0.6).rotateZ(-0.7).translate(0.12, 0.85, 0),
  ])!
  const petals = mergeGeometries(
    Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2
      return new THREE.SphereGeometry(0.11, 10, 8).translate(Math.sin(a) * 0.15, 1.28 + Math.cos(a) * 0.15, 0.02)
    }),
  )!
  const center = new THREE.SphereGeometry(0.09, 10, 8).translate(0, 1.28, 0.07)
  const base = new THREE.CylinderGeometry(0.3, 0.36, 0.2, 10).translate(0, 0.1, 0)
  const pole = new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6).translate(0, 0.85, 0)
  const pennant = new THREE.ConeGeometry(0.24, 0.62, 3).rotateZ(-Math.PI / 2).translate(0.32, 1.45, 0)
  return { pot, plant, petals, center, base, pole, pennant }
}

const dummy = new THREE.Object3D()

export function HomeMarkers() {
  const geos = useMemo(geometries, [])
  const flowers = useMemo(() => stations.filter((s) => s.type === 'home' && s.items[0].kind !== 'meilenstein'), [])
  const flags = useMemo(() => stations.filter((s) => s.type === 'home' && s.items[0].kind === 'meilenstein'), [])
  const flowerRefs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)]
  const flagRefs = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)]
  const bounce = useRef(new Map<string, number>())
  const lastOpen = useRef<string | null>(null)

  const write = (refs: typeof flowerRefs, list: typeof flowers, scaleOf: (id: string) => number) => {
    list.forEach((st, i) => {
      const k = scaleOf(st.id)
      dummy.position.set(st.x, 0, st.z)
      dummy.rotation.set(0, st.yaw, 0)
      dummy.scale.set(1 - k * 0.5, 1 + k, 1 - k * 0.5)
      dummy.updateMatrix()
      refs.forEach((r) => r.current?.setMatrixAt(i, dummy.matrix))
    })
    refs.forEach((r) => {
      if (!r.current) return
      r.current.instanceMatrix.needsUpdate = true
      r.current.computeBoundingSphere()
    })
  }

  useLayoutEffect(() => {
    write(flowerRefs, flowers, () => 0)
    write(flagRefs, flags, () => 0)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Squash-and-Stretch, wenn eine Sprechblase an diesem Objekt aufgeht
  useFrame((_, dt) => {
    const open = useGame.getState().dialog?.stationId ?? null
    if (open && open !== lastOpen.current) bounce.current.set(open, 1)
    lastOpen.current = open
    if (!bounce.current.size) return
    for (const [id, v] of bounce.current) {
      const nv = v - dt * 2.2
      if (nv <= 0) bounce.current.delete(id)
      else bounce.current.set(id, nv)
    }
    const scaleOf = (id: string) => {
      const v = bounce.current.get(id) ?? 0
      return Math.sin(v * Math.PI * 3) * v * 0.15
    }
    write(flowerRefs, flowers, scaleOf)
    write(flagRefs, flags, scaleOf)
  })

  return (
    <group>
      <instancedMesh ref={flowerRefs[0]} args={[geos.pot, toon('#d9774a'), flowers.length]} castShadow />
      <instancedMesh ref={flowerRefs[1]} args={[geos.plant, toon('#5aa83c', { wind: 0.08 }), flowers.length]} />
      <instancedMesh ref={flowerRefs[2]} args={[geos.petals, toon(PALETTE.koralle, { wind: 0.08 }), flowers.length]} castShadow />
      <instancedMesh ref={flowerRefs[3]} args={[geos.center, toon(PALETTE.gold, { wind: 0.08 }), flowers.length]} />
      <instancedMesh ref={flagRefs[0]} args={[geos.base, toon('#cfc6ba'), flags.length]} castShadow />
      <instancedMesh ref={flagRefs[1]} args={[geos.pole, toon('#a8713f'), flags.length]} />
      <instancedMesh ref={flagRefs[2]} args={[geos.pennant, toon(PALETTE.gold, { wind: 0.06 }), flags.length]} castShadow />
    </group>
  )
}
