import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { flat, toon } from '../../materials/toon'

/** Berlin: runder, freundlicher Fernsehturm mit blinkendem Licht */
export function Fernsehturm() {
  const light = useRef<THREE.Mesh>(null)
  const halo = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const on = (t % 1.6) < 0.8
    if (light.current) light.current.material = on ? flat('#ff4f6d') : flat('#8a3443')
    if (halo.current) {
      const k = (t % 1.6) / 0.8
      halo.current.visible = on
      halo.current.scale.setScalar(0.6 + k * 0.5)
    }
  })
  const white = toon('#eef2f6')
  const silver = toon('#c9d3df')
  return (
    <group scale={0.82}>
      {/* Sockel mit kleinen Spitzen */}
      <mesh material={toon('#d9dee6')} position-y={0.35} castShadow receiveShadow>
        <cylinderGeometry args={[1.25, 1.45, 0.7, 14]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} material={white} position={[Math.sin((i / 3) * Math.PI * 2) * 0.9, 1.1, Math.cos((i / 3) * Math.PI * 2) * 0.9]} rotation-z={0}>
          <coneGeometry args={[0.3, 1.0, 8]} />
        </mesh>
      ))}
      {/* Schaft */}
      <mesh material={white} position-y={3.9} castShadow>
        <cylinderGeometry args={[0.3, 0.52, 6.4, 14]} />
      </mesh>
      {/* Kugel mit Fensterband */}
      <mesh material={silver} position-y={7.45} castShadow>
        <sphereGeometry args={[1.3, 24, 16]} />
      </mesh>
      <mesh material={toon('#5f6f93')} position-y={7.5} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.27, 0.12, 8, 30]} />
      </mesh>
      {/* oberer Schaft + Antenne rot-weiß */}
      <mesh material={white} position-y={9.2} castShadow>
        <cylinderGeometry args={[0.2, 0.26, 1.2, 10]} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} material={toon(i % 2 ? '#ffffff' : '#ff4f6d')} position-y={10.0 + i * 0.3}>
          <cylinderGeometry args={[0.1 - i * 0.008, 0.11 - i * 0.008, 0.3, 8]} />
        </mesh>
      ))}
      <mesh ref={light} userData={{ dynamic: true }} material={flat('#ff4f6d')} position-y={11.6}>
        <sphereGeometry args={[0.2, 12, 10]} />
      </mesh>
      <mesh ref={halo} userData={{ dynamic: true }} material={flat('#ff8095', { transparent: true, opacity: 0.35, additive: true })} position-y={11.6}>
        <sphereGeometry args={[0.55, 12, 10]} />
      </mesh>
    </group>
  )
}
