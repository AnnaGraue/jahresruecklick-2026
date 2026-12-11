import { RoundedBox } from '@react-three/drei'
import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { MONTHS } from '../data/journal'
import { applyCurve } from '../materials/curve'
import { toon, toonGradient } from '../materials/toon'
import { monthSigns, seasonOf } from '../world/layout'
import { Culled } from './useHorizonCull'

function makeLabel(text: string) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 192
  const g = c.getContext('2d')!
  g.fillStyle = PALETTE.holz
  g.fillRect(0, 0, c.width, c.height)
  // Holzmaserung
  g.strokeStyle = 'rgba(120,70,30,0.18)'
  g.lineWidth = 4
  for (let i = 0; i < 6; i++) {
    g.beginPath()
    const y = 22 + i * 30
    g.moveTo(0, y)
    g.bezierCurveTo(170, y + 8, 340, y - 8, 512, y + 4)
    g.stroke()
  }
  g.fillStyle = PALETTE.creme
  g.font = '600 96px Fredoka, Nunito, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, 256, 102)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function useFontsReady() {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let alive = true
    Promise.all([document.fonts.load('600 96px Fredoka'), document.fonts.ready])
      .catch(() => undefined)
      .then(() => alive && setReady(true))
    return () => {
      alive = false
    }
  }, [])
  return ready
}

/** Holzschild mit Monatsnamen am Eingang jedes Monatsbereichs */
export function MonthSigns() {
  const ready = useFontsReady()
  const [materials, setMaterials] = useState<THREE.Material[] | null>(null)
  useEffect(() => {
    if (!ready) return
    const mats = MONTHS.map((name) => applyCurve(new THREE.MeshToonMaterial({ map: makeLabel(name), gradientMap: toonGradient() })))
    setMaterials(mats)
    return () => mats.forEach((m) => m.dispose())
  }, [ready])

  return (
    <group>
      {monthSigns.map((s) => (
        <Culled key={s.month} x={s.x} z={s.z} radius={1.2} height={2.2}>
        <group position={[s.x, 0, s.z]} rotation-y={s.yaw}>
          <mesh material={toon('#a8713f')} position-y={0.75} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 1.5, 6]} />
          </mesh>
          <RoundedBox args={[2.1, 0.8, 0.16]} radius={0.07} smoothness={2} position={[0, 1.5, 0]} material={toon('#b87a40')} castShadow />
          {materials && (
            <mesh material={materials[s.month]} position={[0, 1.5, 0.085]}>
              <planeGeometry args={[1.95, 0.7]} />
            </mesh>
          )}
          {seasonOf(s.month) === 'winter' && (
            <RoundedBox args={[2.15, 0.14, 0.24]} radius={0.06} smoothness={2} position={[0, 1.93, 0]} material={toon('#fbfdff')} />
          )}
        </group>
        </Culled>
      ))}
    </group>
  )
}
