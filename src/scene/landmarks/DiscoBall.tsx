import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { flat, toon } from '../../materials/toon'

/** München: Discokugel mit Glitzer und tanzenden Lichtflecken */
export function DiscoBall() {
  const ball = useRef<THREE.Mesh>(null)
  const spots = useRef<THREE.Group>(null)
  const geo = useMemo(() => {
    // facettiert: jede Fläche eigene Normale
    const g = new THREE.SphereGeometry(0.95, 14, 10).toNonIndexed()
    g.computeVertexNormals()
    return g
  }, [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (ball.current) ball.current.rotation.y = t * 0.8
    spots.current?.children.forEach((c, i) => {
      const a = t * 0.9 + (i / 6) * Math.PI * 2
      const r = 1.6 + Math.sin(t * 1.3 + i) * 0.35
      c.position.set(Math.cos(a) * r, 0.04, Math.sin(a) * r)
    })
  })
  const colors = ['#ff4f6d', '#ffd23f', '#3b8fe3', '#b48cff', '#8fd16a', '#ff9fbf']
  return (
    <group>
      <mesh material={toon('#6b5434')} position-y={0.2} castShadow receiveShadow>
        <cylinderGeometry args={[0.9, 1.05, 0.4, 14]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={toon('#c9d3df')} position={[s * 0.85, 2.1, 0]} rotation-z={s * 0.08}>
          <cylinderGeometry args={[0.07, 0.09, 3.8, 6]} />
        </mesh>
      ))}
      <mesh material={toon('#c9d3df')} position-y={4.0} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.08, 0.08, 1.9, 6]} />
      </mesh>
      <mesh material={toon('#8f98a6')} position-y={3.65}>
        <cylinderGeometry args={[0.02, 0.02, 0.7, 4]} />
      </mesh>
      <mesh ref={ball} userData={{ dynamic: true }} geometry={geo} material={toon('#dfe6ef', { emissive: '#3a3f52' })} position-y={2.45} castShadow />
      <group ref={spots} userData={{ dynamic: true }}>
        {colors.map((c) => (
          <mesh key={c} material={flat(c, { transparent: true, opacity: 0.55, additive: true })} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[0.32, 14]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
