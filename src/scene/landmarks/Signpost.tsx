import { RoundedBox } from '@react-three/drei'
import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../../config'
import { applyCurve } from '../../materials/curve'
import { toon, toonGradient } from '../../materials/toon'

function labelTexture(text: string) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 128
  const g = c.getContext('2d')!
  g.fillStyle = PALETTE.creme
  g.fillRect(0, 0, 512, 128)
  g.fillStyle = PALETTE.text
  const size = text.length > 16 ? 46 : text.length > 11 ? 54 : 66
  g.font = `600 ${size}px Fredoka, Nunito, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 240, 68)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/**
 * Wegweiser für spätere Besuche: Pfeil zeigt zum Wahrzeichen im Monat des ersten Besuchs.
 * pointYaw ist relativ zum Wegweiser.
 */
export function Signpost({ label, pointYaw, accent = PALETTE.koralle }: { label: string; pointYaw: number; accent?: string }) {
  const [mat, setMat] = useState<THREE.Material | null>(null)
  useEffect(() => {
    let alive = true
    let m: THREE.Material | null = null
    document.fonts
      .load('600 60px Fredoka')
      .catch(() => undefined)
      .then(() => {
        if (!alive) return
        m = applyCurve(new THREE.MeshToonMaterial({ map: labelTexture(label), gradientMap: toonGradient() }))
        setMat(m)
      })
    return () => {
      alive = false
      m?.dispose()
    }
  }, [label])
  return (
    <group>
      <mesh material={toon('#a8713f')} position-y={1.1} castShadow>
        <cylinderGeometry args={[0.1, 0.12, 2.2, 6]} />
      </mesh>
      <mesh material={toon(accent)} position-y={2.28}>
        <sphereGeometry args={[0.16, 10, 8]} />
      </mesh>
      <group position-y={1.75} rotation-y={pointYaw} scale={1.45}>
        <group position-x={0.25}>
          <RoundedBox args={[1.9, 0.48, 0.1]} radius={0.05} smoothness={2} position-x={0.75} material={toon(PALETTE.holz)} castShadow />
          <mesh material={toon(PALETTE.holz)} position-x={1.78} rotation-z={-Math.PI / 2}>
            <cylinderGeometry args={[0.001, 0.34, 0.4, 3]} />
          </mesh>
          {mat && (
            <>
              <mesh material={mat} position={[0.75, 0, 0.055]}>
                <planeGeometry args={[1.76, 0.4]} />
              </mesh>
              <mesh material={mat} position={[0.75, 0, -0.055]} rotation-y={Math.PI}>
                <planeGeometry args={[1.76, 0.4]} />
              </mesh>
            </>
          )}
        </group>
      </group>
    </group>
  )
}
