import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { toon } from '../../materials/toon'

/** Amsterdam & Haarlem: Windmühle mit drehenden Flügeln und Tulpen */
export function Windmill() {
  const sails = useRef<THREE.Group>(null)
  useFrame((_, dt) => {
    if (sails.current) sails.current.rotation.z -= dt * 0.9
  })
  const tulips = ['#ff4f6d', '#ffd23f', '#ff9fbf', '#ff4f6d', '#f6a23a', '#ffd23f']
  return (
    <group>
      <mesh material={toon('#cfc6ba')} position-y={0.3} castShadow receiveShadow>
        <cylinderGeometry args={[1.75, 1.9, 0.6, 8]} />
      </mesh>
      <mesh material={toon('#3b8fe3')} position-y={2.4} castShadow>
        <cylinderGeometry args={[1.05, 1.55, 3.6, 8]} />
      </mesh>
      <mesh material={toon('#fff8e4')} position-y={2.2} rotation-x={Math.PI / 2} scale={[1, 1, 1]}>
        <torusGeometry args={[1.33, 0.09, 6, 8]} />
      </mesh>
      <mesh material={toon('#4b7a5a')} position-y={4.75} castShadow>
        <coneGeometry args={[1.3, 1.5, 8]} />
      </mesh>
      <RoundedBox args={[0.7, 1.1, 0.2]} radius={0.12} smoothness={2} position={[0, 1.15, 1.55]} rotation-x={-0.13} material={toon(PALETTE.holz)} />
      <mesh material={toon('#ffe39a')} position={[0, 3.2, 1.25]} rotation-x={-0.13}>
        <circleGeometry args={[0.28, 14]} />
      </mesh>
      <group ref={sails} userData={{ dynamic: true }} position={[0, 4.3, 1.35]}>
        <mesh material={toon('#c9443a')}>
          <sphereGeometry args={[0.22, 12, 10]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation-z={(i * Math.PI) / 2}>
            <mesh material={toon('#8a5a34')} position-y={1.35}>
              <boxGeometry args={[0.12, 2.7, 0.08]} />
            </mesh>
            <RoundedBox args={[0.7, 2.1, 0.06]} radius={0.03} smoothness={1} position={[0.42, 1.6, -0.02]} material={toon('#fff8e4')} castShadow />
          </group>
        ))}
      </group>
      {tulips.map((c, i) => {
        const a = (i / tulips.length) * Math.PI * 2 + 0.3
        return (
          <group key={i} position={[Math.sin(a) * 2.15, 0, Math.cos(a) * 2.15]}>
            <mesh material={toon('#5aa83c', { wind: 1 })} position-y={0.22}>
              <cylinderGeometry args={[0.03, 0.03, 0.44, 4]} />
            </mesh>
            <mesh material={toon(c, { wind: 1 })} position-y={0.5} scale={[1, 1.3, 1]}>
              <sphereGeometry args={[0.12, 8, 6]} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}
