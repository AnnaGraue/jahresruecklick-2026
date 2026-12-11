import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { toon } from '../../materials/toon'

/** Genf: oranges Zelt mit wehendem Fähnchen */
export function Tent() {
  const flag = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (flag.current) {
      const t = clock.elapsedTime
      flag.current.rotation.y = Math.sin(t * 3.2) * 0.35
      flag.current.scale.x = 1 + Math.sin(t * 4.1) * 0.08
    }
  })
  return (
    <group>
      {/* Zelt als Dreiecksprisma */}
      <mesh material={toon('#f6a23a')} position-y={0.95} rotation-x={-Math.PI / 2} scale={[1, 1, 0.7]} castShadow receiveShadow>
        <cylinderGeometry args={[1.6, 1.6, 2.6, 3, 1]} />
      </mesh>
      <mesh material={toon('#c96f1e')} position={[0, 0.55, 1.31]} scale={[1, 1, 0.2]}>
        <coneGeometry args={[0.55, 1.1, 3]} />
      </mesh>
      {/* Stange + Fähnchen */}
      <mesh material={toon('#a8713f')} position={[0, 2.35, -1.1]}>
        <cylinderGeometry args={[0.04, 0.04, 1.4, 5]} />
      </mesh>
      <mesh ref={flag} userData={{ dynamic: true }} material={toon(PALETTE.koralle, { side: THREE.DoubleSide })} position={[0, 2.85, -1.1]}>
        <planeGeometry args={[0.6, 0.38]} />
      </mesh>
      {/* Isomatte & Becher */}
      <mesh material={toon('#3b8fe3')} position={[1.6, 0.05, 1.0]} rotation-y={0.4}>
        <boxGeometry args={[0.6, 0.08, 1.3]} />
      </mesh>
      <mesh material={toon('#fff8e4')} position={[-1.5, 0.15, 1.2]}>
        <cylinderGeometry args={[0.1, 0.09, 0.22, 10]} />
      </mesh>
    </group>
  )
}
