import { useMemo } from 'react'
import * as THREE from 'three'
import { toon } from '../../materials/toon'

/** Zürich: verschneiter Berg */
export function Mountain() {
  const geos = useMemo(() => {
    const rock = new THREE.ConeGeometry(3.0, 5.6, 7, 3)
    const p = rock.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      if (y < 2.7 && y > -2.7) {
        const k = 1 + Math.sin(i * 12.9898) * 0.08
        p.setX(i, p.getX(i) * k)
        p.setZ(i, p.getZ(i) * k)
      }
    }
    rock.computeVertexNormals()
    rock.translate(0, 2.8, 0)
    const cap = new THREE.ConeGeometry(1.32, 2.4, 7, 1).translate(0, 4.42, 0)
    const small = new THREE.ConeGeometry(1.8, 3.2, 6, 2).translate(0, 1.6, 0)
    const smallCap = new THREE.ConeGeometry(0.72, 1.25, 6, 1).translate(0, 2.6, 0)
    return { rock, cap, small, smallCap }
  }, [])
  return (
    <group>
      <mesh geometry={geos.rock} material={toon('#8fa3c4')} castShadow receiveShadow />
      <mesh geometry={geos.cap} material={toon('#fbfdff')} scale={[1.04, 1.02, 1.04]} />
      <group position={[2.1, 0, 0.8]}>
        <mesh geometry={geos.small} material={toon('#9db0cf')} castShadow />
        <mesh geometry={geos.smallCap} material={toon('#fbfdff')} scale={[1.05, 1.02, 1.05]} />
      </group>
    </group>
  )
}
