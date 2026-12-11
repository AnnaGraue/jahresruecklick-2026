import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { flat, toon } from '../../materials/toon'

/** Chemnitz & Moosheim: Lagerfeuer mit Steinkreis, Holzbänken und Funken */
export function Campfire() {
  const flames = useRef<THREE.Group>(null)
  const sparks = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    flames.current?.children.forEach((c, i) => {
      const k = 1 + Math.sin(t * (9 + i * 2.3) + i) * 0.12 + Math.sin(t * 5.1 + i * 3) * 0.08
      c.scale.set(1, k, 1)
      c.rotation.y = t * (0.6 + i * 0.3)
    })
    sparks.current?.children.forEach((c, i) => {
      const k = (t * 0.7 + i / 6) % 1
      c.position.set(Math.sin(i * 2.1 + t) * 0.25 * k, 0.6 + k * 1.6, Math.cos(i * 1.7) * 0.2 * k)
      c.scale.setScalar((1 - k) * 0.9)
    })
  })
  return (
    <group>
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2
        return (
          <mesh key={i} material={toon('#bcb4a8')} position={[Math.sin(a) * 0.75, 0.12, Math.cos(a) * 0.75]} scale={[1, 0.7, 1]} castShadow>
            <dodecahedronGeometry args={[0.22, 0]} />
          </mesh>
        )
      })}
      {[0, 1.2, 2.4].map((r) => (
        <mesh key={r} material={toon('#8a5a34')} position-y={0.15} rotation={[Math.PI / 2, 0, r]}>
          <cylinderGeometry args={[0.09, 0.09, 1.0, 6]} />
        </mesh>
      ))}
      <group ref={flames} userData={{ dynamic: true }} position-y={0.2}>
        <mesh material={flat('#ff7a2f')} position-y={0.4}>
          <coneGeometry args={[0.38, 0.95, 7]} />
        </mesh>
        <mesh material={flat(PALETTE.gold)} position-y={0.32}>
          <coneGeometry args={[0.24, 0.65, 7]} />
        </mesh>
        <mesh material={flat('#fff6c9')} position-y={0.24}>
          <coneGeometry args={[0.12, 0.38, 6]} />
        </mesh>
      </group>
      <group ref={sparks} userData={{ dynamic: true }}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} material={flat(PALETTE.gold)}>
            <octahedronGeometry args={[0.05, 0]} />
          </mesh>
        ))}
      </group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.55, 0, 0]} rotation-y={s > 0 ? 0 : Math.PI}>
          <mesh material={toon(PALETTE.holz)} position-y={0.32} rotation-x={Math.PI / 2} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 1.5, 8]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
