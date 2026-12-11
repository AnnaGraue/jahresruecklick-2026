import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { runtime } from '../world/runtime'

/** Warmes Himmelslicht + Sonne mit weichem Schatten, der der Figur folgt */
export function Lights() {
  const sun = useRef<THREE.DirectionalLight>(null)
  useEffect(() => {
    const l = sun.current
    if (!l) return
    l.shadow.mapSize.set(1024, 1024)
    const c = l.shadow.camera
    c.left = -20
    c.right = 20
    c.top = 20
    c.bottom = -20
    c.near = 1
    c.far = 90
    l.shadow.bias = -0.0004
    l.shadow.normalBias = 0.04
    l.shadow.radius = 3
  }, [])
  useFrame(() => {
    const l = sun.current
    if (!l) return
    const p = runtime.player
    l.position.set(p.x - 18, 34, p.z + 14)
    l.target.position.set(p.x, 0, p.z)
    l.target.updateMatrixWorld()
  })
  return (
    <>
      <hemisphereLight args={['#fff6e6', '#b9dca0', 1.15]} />
      <directionalLight ref={sun} color="#fff1d8" intensity={1.25} castShadow />
    </>
  )
}
