import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import type { Kind } from '../../data/journal'
import { toon } from '../../materials/toon'

/** Erlebnisse zuhause: Blumentopf mit leuchtender Blüte; Meilensteine: Fähnchen mit Stern */
export function LocalMarker({ kind }: { kind: Kind }) {
  const top = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (top.current) top.current.rotation.z = Math.sin(clock.elapsedTime * 1.8 + kind.length) * 0.08
  })
  if (kind === 'meilenstein') {
    return (
      <group>
        <mesh material={toon('#cfc6ba')} position-y={0.1} castShadow>
          <cylinderGeometry args={[0.3, 0.36, 0.2, 10]} />
        </mesh>
        <mesh material={toon('#a8713f')} position-y={0.85}>
          <cylinderGeometry args={[0.05, 0.05, 1.5, 6]} />
        </mesh>
        <group ref={top} position-y={1.45}>
          <mesh material={toon(PALETTE.gold)} position={[0.32, 0, 0]} rotation-z={-Math.PI / 2} castShadow>
            <coneGeometry args={[0.24, 0.62, 3]} />
          </mesh>
        </group>
      </group>
    )
  }
  return (
    <group>
      <mesh material={toon('#d9774a')} position-y={0.28} castShadow>
        <cylinderGeometry args={[0.32, 0.24, 0.55, 12]} />
      </mesh>
      <mesh material={toon('#c4643c')} position-y={0.56}>
        <cylinderGeometry args={[0.36, 0.36, 0.1, 12]} />
      </mesh>
      <group ref={top} position-y={0.6}>
        <mesh material={toon('#5aa83c')} position-y={0.3}>
          <cylinderGeometry args={[0.035, 0.035, 0.6, 5]} />
        </mesh>
        <mesh material={toon('#5aa83c')} position={[0.12, 0.25, 0]} rotation-z={-0.7} scale={[1, 0.4, 0.6]}>
          <sphereGeometry args={[0.14, 8, 6]} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2
          return (
            <mesh key={i} material={toon(PALETTE.koralle)} position={[Math.sin(a) * 0.15, 0.68 + Math.cos(a) * 0.15, 0.02]}>
              <sphereGeometry args={[0.11, 10, 8]} />
            </mesh>
          )
        })}
        <mesh material={toon(PALETTE.gold)} position={[0, 0.68, 0.07]}>
          <sphereGeometry args={[0.09, 10, 8]} />
        </mesh>
      </group>
    </group>
  )
}
