import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { toon } from '../materials/toon'
import { heightAt, monthAt, seasonOf } from '../world/layout'
import { runtime } from '../world/runtime'

const N = 6
const COLORS = ['#ffd23f', '#ffffff', '#ff9fbf', '#b48cff', '#6fd3f0', '#f6a23a']

/** Ein paar Schmetterlinge, die um die Figur herumflattern – nur im Frühling, Sommer und zuhause */
export function Butterflies() {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(() => new THREE.CircleGeometry(0.16, 10).scale(1, 1.25, 1).translate(0.15, 0, 0).rotateX(-Math.PI / 2), [])
  const state = useMemo(
    () =>
      Array.from({ length: N }, (_, i) => ({
        home: new THREE.Vector3(),
        pos: new THREE.Vector3(),
        seed: i * 1.731,
        set: false,
        show: 0,
      })),
    [],
  )
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const color = useMemo(() => new THREE.Color(), [])

  useFrame(({ clock }, dt) => {
    const m = ref.current
    if (!m) return
    const t = clock.elapsedTime
    const p = runtime.player
    const month = monthAt(p.x, p.z)
    const active = month === null || seasonOf(month) === 'spring' || seasonOf(month) === 'summer'
    state.forEach((b, i) => {
      // Schmetterlinge bleiben in einem Bereich und tauchen neu auf, wenn man weitergeht
      if (!b.set || b.home.distanceTo(p) > 18) {
        const a = Math.random() * Math.PI * 2
        const r = 5 + Math.random() * 7
        b.home.set(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r)
        b.pos.copy(b.home)
        b.set = true
        b.show = 0
      }
      b.show = THREE.MathUtils.damp(b.show, active ? 1 : 0, 2, dt)
      const k = t * 0.7 + b.seed
      b.pos.set(
        b.home.x + Math.sin(k) * 2.2 + Math.sin(k * 2.3) * 0.6,
        heightAt(b.home.x, b.home.z) + 0.9 + Math.sin(k * 1.7) * 0.4,
        b.home.z + Math.cos(k * 0.8) * 2.0,
      )
      const heading = Math.atan2(Math.cos(k) * 2.2, -Math.sin(k * 0.8) * 1.6)
      const flap = Math.sin(t * 18 + b.seed * 5) * 1.1
      for (let w = 0; w < 2; w++) {
        dummy.position.copy(b.pos)
        dummy.rotation.set(0, heading + (w ? Math.PI : 0), w ? -flap : flap, 'YXZ')
        dummy.scale.setScalar(b.show)
        dummy.updateMatrix()
        m.setMatrixAt(i * 2 + w, dummy.matrix)
        m.setColorAt(i * 2 + w, color.set(COLORS[i % COLORS.length]))
      }
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
    m.visible = state.some((b) => b.show > 0.02)
  })
  return <instancedMesh ref={ref} args={[geo, toon('#ffffff', { side: THREE.DoubleSide }), N * 2]} frustumCulled={false} />
}
