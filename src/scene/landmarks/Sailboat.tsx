import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { flat, toon } from '../../materials/toon'

function sailGeometry(w: number, h: number) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, w, 0, 0, 0, h, 0], 3))
  g.computeVertexNormals()
  return g
}

const MAIN = sailGeometry(1.5, 3.3)
const JIB = sailGeometry(-1.1, 2.6)

/** Dubrovnik: Segelboot in einer kleinen Bucht */
export function Sailboat() {
  const boat = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (boat.current) {
      boat.current.rotation.z = Math.sin(t * 0.9) * 0.06
      boat.current.rotation.x = Math.sin(t * 0.7) * 0.03
      boat.current.position.y = 0.18 + Math.sin(t * 1.2) * 0.05
    }
  })
  return (
    <group>
      <mesh material={toon(PALETTE.sand)} position-y={0.03} receiveShadow>
        <cylinderGeometry args={[2.6, 2.7, 0.06, 22]} />
      </mesh>
      <mesh material={flat('#6fd3f0')} position={[0, 0.07, -0.2]} rotation-x={-Math.PI / 2} scale={[1, 0.75, 1]}>
        <circleGeometry args={[2.05, 26]} />
      </mesh>
      <group ref={boat} userData={{ dynamic: true }} position={[0, 0.18, -0.2]} rotation-y={0.5}>
        <mesh material={toon('#fff8e4')} scale={[0.6, 0.42, 1.6]} castShadow>
          <sphereGeometry args={[1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
        <mesh material={toon('#3b8fe3')} position-y={0.02} scale={[0.62, 0.1, 1.63]}>
          <cylinderGeometry args={[1, 1, 1, 18, 1, true]} />
        </mesh>
        <mesh material={toon('#a8713f')} position={[0, 1.9, 0.1]}>
          <cylinderGeometry args={[0.05, 0.06, 3.8, 6]} />
        </mesh>
        <mesh geometry={MAIN} material={toon('#ffffff', { side: THREE.DoubleSide })} position={[0.02, 0.35, 0.1]} rotation-y={-Math.PI / 2} castShadow />
        <mesh geometry={JIB} material={toon(PALETTE.koralle, { side: THREE.DoubleSide })} position={[0.02, 0.35, 0.15]} rotation-y={-Math.PI / 2} />
      </group>
    </group>
  )
}
