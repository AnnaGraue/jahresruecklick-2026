import { useFrame } from '@react-three/fiber'
import { useRef, type ReactNode, type RefObject } from 'react'
import type * as THREE from 'three'
import { CURVE } from '../config'
import { curveUniforms } from '../materials/curve'
import { useGame } from '../store/game'

/**
 * Blendet Objekte aus, die durch die Rolling-Log-Biegung hinter dem Horizont verschwunden sind
 * (oder hinter der Kamera liegen). three.js weiß nichts von der Biegung und würde sie sonst zeichnen.
 */
export function horizonVisible(x: number, z: number, radius: number, height: number): boolean {
  if (useGame.getState().phase === 'title') return Math.hypot(x, z) < 40
  const o = curveUniforms.uCurveOrigin.value
  const f = curveUniforms.uCurveDir.value
  const d = (x - o.x) * f.x + (z - o.y) * f.y
  if (d + radius < -4) return false
  const cutoff = curveUniforms.uCurveStart.value + Math.sqrt((height + 1.5) / CURVE.strength)
  return d - radius < cutoff
}

export function useHorizonCull(ref: RefObject<THREE.Object3D | null>, x: number, z: number, radius: number, height: number) {
  useFrame(() => {
    if (ref.current) ref.current.visible = horizonVisible(x, z, radius, height)
  })
}

/** Gruppe, die hinter dem gebogenen Horizont ausgeblendet wird */
export function Culled({ x, z, radius, height, children }: { x: number; z: number; radius: number; height: number; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null)
  useHorizonCull(ref, x, z, radius, height)
  return <group ref={ref}>{children}</group>
}
