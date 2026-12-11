import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { toon } from '../../materials/toon'

function heartGeometry() {
  const s = new THREE.Shape()
  s.moveTo(0, -1)
  s.bezierCurveTo(-0.35, -0.65, -1.15, -0.25, -1.1, 0.3)
  s.bezierCurveTo(-1.05, 0.85, -0.35, 1.05, 0, 0.55)
  s.bezierCurveTo(0.35, 1.05, 1.05, 0.85, 1.1, 0.3)
  s.bezierCurveTo(1.15, -0.25, 0.35, -0.65, 0, -1)
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.32, bevelSize: 0.28, bevelSegments: 5, curveSegments: 18 })
  g.center()
  g.computeVertexNormals()
  return g
}

/** Stuttgart: ein großes, pochendes Herz auf einem Steinsockel */
export function HeartLandmark() {
  const heart = useRef<THREE.Mesh>(null)
  const geo = useMemo(heartGeometry, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime % 1.3
    // Doppelschlag: bum-bum … Pause
    const beat = Math.exp(-((t - 0.1) ** 2) / 0.003) + 0.7 * Math.exp(-((t - 0.32) ** 2) / 0.003)
    heart.current?.scale.setScalar(1 + beat * 0.09)
    if (heart.current) heart.current.rotation.y = Math.sin(clock.elapsedTime * 0.6) * 0.25
  })
  return (
    <group>
      <mesh material={toon('#cfc6ba')} position-y={0.3} castShadow receiveShadow>
        <cylinderGeometry args={[1.0, 1.2, 0.6, 12]} />
      </mesh>
      <mesh material={toon('#e4dccf')} position-y={0.65} castShadow>
        <cylinderGeometry args={[0.75, 0.85, 0.2, 12]} />
      </mesh>
      <mesh ref={heart} userData={{ dynamic: true }} geometry={geo} material={toon(PALETTE.koralle)} position-y={2.15} castShadow />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2
        return (
          <mesh key={i} material={toon(i % 2 ? '#ff9fbf' : '#ffffff')} position={[Math.sin(a) * 1.35, 0.15, Math.cos(a) * 1.35]}>
            <icosahedronGeometry args={[0.18, 0]} />
          </mesh>
        )
      })}
    </group>
  )
}
