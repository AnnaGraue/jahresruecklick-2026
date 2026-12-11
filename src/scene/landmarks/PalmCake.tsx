import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { flat, toon } from '../../materials/toon'

/** Barcelona & Girona: Palme mit lachender Sonne und Geburtstagskuchen */
export function PalmCake() {
  const sun = useRef<THREE.Group>(null)
  const flames = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (sun.current) {
      sun.current.rotation.z = t * 0.4
      sun.current.position.y = 6.1 + Math.sin(t * 1.2) * 0.15
    }
    flames.current?.children.forEach((c, i) => c.scale.set(1, 1 + Math.sin(t * 12 + i * 2) * 0.2, 1))
  })
  const segs = 7
  return (
    <group>
      <mesh material={toon(PALETTE.sand)} position-y={0.04} receiveShadow>
        <cylinderGeometry args={[2.2, 2.3, 0.08, 20]} />
      </mesh>
      {/* geschwungener Stamm */}
      <group position={[-0.6, 0, -0.3]}>
        {Array.from({ length: segs }, (_, i) => (
          <mesh key={i} material={toon(i % 2 ? '#b98048' : '#a8713f')} position={[Math.sin(i * 0.22) * 0.5, 0.3 + i * 0.6, 0]} rotation-z={-0.12 - i * 0.02} castShadow>
            <cylinderGeometry args={[0.2 - i * 0.012, 0.24 - i * 0.012, 0.62, 8]} />
          </mesh>
        ))}
        <group position={[Math.sin(segs * 0.22) * 0.5, 0.3 + segs * 0.6, 0]}>
          {Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2
            return (
              <group key={i} rotation-y={a}>
                <mesh material={toon('#4fae4a', { wind: 0.06 })} position={[0.8, -0.15, 0]} rotation-z={-0.45} scale={[1.6, 0.18, 0.5]} castShadow>
                  <sphereGeometry args={[0.6, 10, 6]} />
                </mesh>
              </group>
            )
          })}
          {[0, 1, 2].map((i) => (
            <mesh key={i} material={toon('#8a5a34')} position={[Math.sin(i * 2.1) * 0.22, -0.3, Math.cos(i * 2.1) * 0.22]}>
              <sphereGeometry args={[0.14, 8, 6]} />
            </mesh>
          ))}
        </group>
      </group>
      {/* Sonne */}
      <group ref={sun} userData={{ dynamic: true }} position={[1.3, 6.1, -0.4]}>
        <mesh material={flat(PALETTE.gold)}>
          <sphereGeometry args={[0.55, 16, 12]} />
        </mesh>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} material={flat('#ffb020')} rotation-z={(i / 8) * Math.PI * 2} position={[Math.sin((i / 8) * -Math.PI * 2) * 0.85, Math.cos((i / 8) * Math.PI * 2) * 0.85, 0]}>
            <coneGeometry args={[0.13, 0.3, 5]} />
          </mesh>
        ))}
      </group>
      {/* Geburtstagskuchen */}
      <group position={[1.2, 0, 0.9]}>
        <mesh material={toon('#ffd0df')} position-y={0.3} castShadow>
          <cylinderGeometry args={[0.6, 0.62, 0.5, 18]} />
        </mesh>
        <mesh material={toon('#fff8e4')} position-y={0.58} >
          <cylinderGeometry args={[0.64, 0.64, 0.08, 18]} />
        </mesh>
        <mesh material={toon('#ff9fbf')} position-y={0.8} castShadow>
          <cylinderGeometry args={[0.4, 0.42, 0.38, 16]} />
        </mesh>
        <mesh material={toon('#fff8e4')} position-y={1.0}>
          <cylinderGeometry args={[0.43, 0.43, 0.06, 16]} />
        </mesh>
        <group ref={flames} userData={{ dynamic: true }}>
          {[0, 1, 2].map((i) => {
            const a = (i / 3) * Math.PI * 2
            return (
              <group key={i} position={[Math.sin(a) * 0.2, 1.15, Math.cos(a) * 0.2]}>
                <mesh material={toon(['#3b8fe3', '#ffd23f', '#ff4f6d'][i])}>
                  <cylinderGeometry args={[0.035, 0.035, 0.26, 6]} />
                </mesh>
                <mesh material={flat('#ffb020')} position-y={0.2}>
                  <sphereGeometry args={[0.06, 8, 6]} />
                </mesh>
              </group>
            )
          })}
        </group>
      </group>
    </group>
  )
}
