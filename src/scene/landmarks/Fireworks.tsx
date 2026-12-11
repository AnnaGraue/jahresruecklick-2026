import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { flat, toon } from '../../materials/toon'

const SPARKS = 18
const COLORS = ['#ff4f6d', '#ffd23f', '#b48cff', '#6fd3f0']

/** Frankreich: Feuerwerk für Silvester – sanft, alle paar Sekunden ein Bouquet */
export function Fireworks() {
  const burst = useRef<THREE.InstancedMesh>(null)
  const dirs = useMemo(
    () =>
      Array.from({ length: SPARKS }, (_, i) => {
        const y = 1 - (i / (SPARKS - 1)) * 2
        const r = Math.sqrt(1 - y * y)
        const a = i * 2.39996
        return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)
      }),
    [],
  )
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const geo = useMemo(() => new THREE.OctahedronGeometry(0.16, 0), [])
  const color = useMemo(() => new THREE.Color(), [])
  useFrame(({ clock }) => {
    const m = burst.current
    if (!m) return
    const period = 3.2
    const t = clock.elapsedTime % period
    const round = Math.floor(clock.elapsedTime / period)
    const rise = Math.min(t / 0.7, 1)
    const k = Math.max(0, (t - 0.7) / 1.6)
    dirs.forEach((d, i) => {
      if (t < 0.7) {
        dummy.position.set(0, 1.2 + rise * 4.5, 0)
        dummy.scale.setScalar(i === 0 ? 1 : 0)
      } else {
        const ease = 1 - Math.pow(1 - Math.min(k, 1), 3)
        dummy.position.set(d.x * ease * 1.8, 5.7 + d.y * ease * 1.8 - k * k * 0.8, d.z * ease * 1.8)
        dummy.scale.setScalar(k < 1 ? (1 - k) * 1.2 : 0)
      }
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      m.setColorAt(i, color.set(COLORS[(round + (i % 2)) % COLORS.length]))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  })
  return (
    <group>
      <mesh material={toon(PALETTE.holz)} position-y={0.3} castShadow>
        <boxGeometry args={[1.4, 0.6, 1.0]} />
      </mesh>
      {[-0.4, 0, 0.4].map((x, i) => (
        <mesh key={x} material={toon(COLORS[i])} position={[x, 0.95, 0]} rotation-z={x * -0.4}>
          <cylinderGeometry args={[0.1, 0.1, 0.8, 8]} />
        </mesh>
      ))}
      <instancedMesh ref={burst} args={[geo, flat('#ffffff'), SPARKS]} frustumCulled={false} />
    </group>
  )
}
