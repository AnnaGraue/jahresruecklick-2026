import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { flat, toon } from '../../materials/toon'

/** Karlsruhe: kleiner Teich mit Ruderboot (Arons Wettkampf) und schwebenden Musiknoten (Konzert) */
export function PondBoat() {
  const boat = useRef<THREE.Group>(null)
  const notes = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (boat.current) {
      boat.current.position.y = 0.12 + Math.sin(t * 1.6) * 0.04
      boat.current.rotation.z = Math.sin(t * 1.2) * 0.06
      boat.current.rotation.y = Math.sin(t * 0.3) * 0.25
    }
    if (notes.current) {
      notes.current.position.y = 2.2 + Math.sin(t * 1.4) * 0.18
      notes.current.rotation.z = Math.sin(t * 1.1) * 0.12
    }
  })
  return (
    <group>
      <mesh material={toon('#cfc6ba')} position-y={0.05} receiveShadow>
        <cylinderGeometry args={[2.6, 2.75, 0.14, 20]} />
      </mesh>
      <mesh material={flat('#6fd3f0')} position-y={0.13} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[2.25, 28]} />
      </mesh>
      <mesh material={flat('#ffffff', { transparent: true, opacity: 0.5 })} position-y={0.14} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[2.0, 2.18, 28]} />
      </mesh>
      <group ref={boat} userData={{ dynamic: true }} position={[-0.3, 0.12, 0.2]}>
        <mesh material={toon(PALETTE.holz)} scale={[0.55, 0.3, 1.25]} castShadow>
          <sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
        <RoundedBox args={[0.95, 0.08, 0.28]} radius={0.03} smoothness={1} position={[0, 0.02, 0]} material={toon('#a8713f')} />
        {[-1, 1].map((s) => (
          <mesh key={s} material={toon('#fff8e4')} position={[s * 0.75, 0.05, 0]} rotation={[0.2, 0, s * 1.2]}>
            <cylinderGeometry args={[0.03, 0.03, 1.4, 5]} />
          </mesh>
        ))}
      </group>
      {/* zwei verbundene Achtelnoten */}
      <group ref={notes} userData={{ dynamic: true }} position={[1.1, 2.2, -0.6]}>
        {[-0.3, 0.3].map((x) => (
          <group key={x}>
            <mesh material={toon(PALETTE.gold)} position={[x - 0.12, -0.55, 0]} rotation-z={0.4} scale={[1.3, 0.95, 0.7]}>
              <sphereGeometry args={[0.18, 12, 10]} />
            </mesh>
            <mesh material={toon(PALETTE.gold)} position={[x + 0.07, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 1.1, 6]} />
            </mesh>
          </group>
        ))}
        <mesh material={toon(PALETTE.gold)} position={[0.07, 0.52, 0]} rotation-z={-0.12}>
          <boxGeometry args={[0.72, 0.14, 0.1]} />
        </mesh>
      </group>
    </group>
  )
}
