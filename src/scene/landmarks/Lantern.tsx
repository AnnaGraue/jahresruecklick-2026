import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { flat, toon } from '../../materials/toon'

/** Erlebnisse unterwegs ohne festen Ort: eine kleine Laterne am Weg */
export function Lantern() {
  const glow = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (glow.current) glow.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 2.2) * 0.08)
  })
  return (
    <group>
      <mesh material={toon('#6b5434')} position-y={0.75}>
        <cylinderGeometry args={[0.06, 0.08, 1.5, 6]} />
      </mesh>
      <mesh material={toon('#6b5434')} position-y={1.5}>
        <cylinderGeometry args={[0.24, 0.2, 0.08, 6]} />
      </mesh>
      <mesh ref={glow} userData={{ dynamic: true }} material={flat('#ffe39a')} position-y={1.7}>
        <cylinderGeometry args={[0.17, 0.17, 0.32, 6]} />
      </mesh>
      <mesh material={toon(PALETTE.dach)} position-y={1.95}>
        <coneGeometry args={[0.28, 0.24, 6]} />
      </mesh>
      <mesh material={flat('#fff3c4', { transparent: true, opacity: 0.25, additive: true })} position-y={1.7}>
        <sphereGeometry args={[0.45, 10, 8]} />
      </mesh>
    </group>
  )
}
