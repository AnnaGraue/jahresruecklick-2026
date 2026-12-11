import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { flat, toon } from '../../materials/toon'

/** Zuhause in der Mitte: rotes Dach, warme Fenster, Rauch aus dem Schornstein. Tür zeigt nach Süden (zum Hafen). */
export function House() {
  const smoke = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    smoke.current?.children.forEach((c, i) => {
      const k = (t * 0.35 + i / 3) % 1
      c.position.set(Math.sin(k * 5 + i) * 0.15, k * 2.2, 0)
      c.scale.setScalar(0.25 + k * 0.45)
      ;(c as THREE.Mesh).visible = k < 0.95
    })
  })
  const roofMat = toon(PALETTE.dach)
  const wall = toon('#fbeed3')
  return (
    <group>
      {/* Sockel */}
      <RoundedBox args={[5.6, 0.4, 5]} radius={0.15} smoothness={2} position-y={0.18} material={toon('#d9c7a5')} receiveShadow castShadow />
      {/* Wände */}
      <RoundedBox args={[5, 3, 4.4]} radius={0.3} smoothness={3} position-y={1.85} material={wall} castShadow receiveShadow />
      {/* Giebel */}
      <mesh material={wall} position={[0, 3.88, 0]} rotation-x={-Math.PI / 2} scale={[1, 1, 0.377]} castShadow>
        <cylinderGeometry args={[2.83, 2.83, 4.3, 3, 1]} />
      </mesh>
      {/* Dach */}
      <group position-y={3.35}>
        <RoundedBox args={[3.4, 0.36, 5.2]} radius={0.16} smoothness={3} position={[-1.15, 0.72, 0]} rotation-z={0.62} material={roofMat} castShadow />
        <RoundedBox args={[3.4, 0.36, 5.2]} radius={0.16} smoothness={3} position={[1.15, 0.72, 0]} rotation-z={-0.62} material={roofMat} castShadow />
        <RoundedBox args={[0.5, 0.42, 5.3]} radius={0.18} smoothness={3} position={[0, 1.66, 0]} material={toon('#c9443a')} castShadow />
      </group>
      {/* Schornstein + Rauch */}
      <group position={[1.35, 4.6, -0.9]}>
        <RoundedBox args={[0.6, 1.3, 0.6]} radius={0.1} smoothness={2} material={toon('#d9c7a5')} castShadow />
        <group ref={smoke} userData={{ dynamic: true }} position-y={0.8}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} material={toon('#ffffff', { transparent: true, opacity: 0.85 })}>
              <icosahedronGeometry args={[1, 1]} />
            </mesh>
          ))}
        </group>
      </group>
      {/* Tür */}
      <RoundedBox args={[1.15, 1.95, 0.24]} radius={0.12} smoothness={3} position={[0, 1.33, 2.2]} material={toon(PALETTE.holz)} castShadow />
      <mesh material={toon(PALETTE.gold)} position={[0.35, 1.3, 2.34]}>
        <sphereGeometry args={[0.08, 10, 8]} />
      </mesh>
      {/* Fenster vorne */}
      {[-1.65, 1.65].map((x) => (
        <group key={x} position={[x, 2.05, 2.2]}>
          <RoundedBox args={[1.05, 1.05, 0.2]} radius={0.12} smoothness={2} material={toon('#ffffff')} />
          <mesh material={flat('#ffe39a')} position-z={0.105}>
            <planeGeometry args={[0.8, 0.8]} />
          </mesh>
          <mesh material={toon('#ffffff')} position-z={0.12}>
            <boxGeometry args={[0.08, 0.8, 0.02]} />
          </mesh>
          <mesh material={toon('#ffffff')} position-z={0.12}>
            <boxGeometry args={[0.8, 0.08, 0.02]} />
          </mesh>
          {/* Blumenkasten */}
          <RoundedBox args={[1.15, 0.26, 0.34]} radius={0.08} smoothness={2} position={[0, -0.62, 0.12]} material={toon(PALETTE.holz)} />
          {[-0.36, 0, 0.36].map((fx, i) => (
            <mesh key={fx} material={toon([PALETTE.koralle, PALETTE.gold, '#ff9fbf'][i])} position={[fx, -0.42, 0.14]}>
              <icosahedronGeometry args={[0.15, 0]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* Fenster seitlich */}
      {[-2.5, 2.5].map((x) => (
        <group key={x} position={[x, 2.05, 0]} rotation-y={x > 0 ? Math.PI / 2 : -Math.PI / 2}>
          <RoundedBox args={[1.05, 1.05, 0.2]} radius={0.12} smoothness={2} material={toon('#ffffff')} />
          <mesh material={flat('#ffe39a')} position-z={0.105}>
            <planeGeometry args={[0.8, 0.8]} />
          </mesh>
        </group>
      ))}
      {/* Fußmatte & Briefkasten */}
      <RoundedBox args={[1.3, 0.05, 0.7]} radius={0.02} smoothness={1} position={[0, 0.42, 2.75]} material={toon(PALETTE.koralle)} receiveShadow />
      <group position={[2.4, 0, 3.4]}>
        <mesh material={toon('#a8713f')} position-y={0.55}>
          <cylinderGeometry args={[0.06, 0.07, 1.1, 6]} />
        </mesh>
        <RoundedBox args={[0.42, 0.36, 0.6]} radius={0.12} smoothness={2} position-y={1.2} material={toon(PALETTE.meer)} castShadow />
        <mesh material={toon(PALETTE.koralle)} position={[0.23, 1.35, 0.1]}>
          <boxGeometry args={[0.04, 0.3, 0.06]} />
        </mesh>
      </group>
    </group>
  )
}
