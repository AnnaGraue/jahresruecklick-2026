import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { pop } from '../audio/sound'
import { flat } from '../materials/toon'
import { useGame } from '../store/game'
import { runtime } from '../world/runtime'
import { groundHit, pickStation } from './pick'

/** Tippen = hinlaufen. Tippen auf eine Station = hinlaufen und anschauen. */
export function TapControls() {
  const { camera, gl, size } = useThree()
  const sizeRef = useRef(size)
  sizeRef.current = size

  useEffect(() => {
    const el = gl.domElement
    let down: { x: number; y: number; t: number } | null = null
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now() }
    }
    const onUp = (e: PointerEvent) => {
      if (!down) return
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y)
      const quick = performance.now() - down.t < 600
      down = null
      if (moved > 14 || !quick) return
      const game = useGame.getState()
      if (game.phase !== 'play' || game.dialog || game.settingsOpen || game.slam) return
      const rect = el.getBoundingClientRect()
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      const st = pickStation(camera, ndc, rect.width, rect.height)
      if (st) {
        const p = runtime.player
        const dx = p.x - st.x
        const dz = p.z - st.z
        const d = Math.hypot(dx, dz) || 1
        const r = st.radius + 1.0
        runtime.target = new THREE.Vector3(st.x + (dx / d) * r, 0, st.z + (dz / d) * r)
        runtime.pendingStation = st.id
        runtime.tapAt = new THREE.Vector3(st.x, 0, st.z)
        if (d - st.radius < 1.6) {
          runtime.target = null
          runtime.pendingStation = null
          game.openStation(st.id)
        }
      } else {
        const hit = groundHit(camera, ndc)
        if (!hit) return
        runtime.target = hit
        runtime.pendingStation = null
        runtime.tapAt = hit.clone()
      }
      runtime.tapTime = performance.now()
      pop(1.1)
      game.markHintSeen()
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerup', onUp)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
    }
  }, [camera, gl])
  return <TapMarker />
}

/** kleiner Ring, der sich am Zielpunkt öffnet */
function TapMarker() {
  const ref = useRef<THREE.Mesh>(null)
  const mat = useMemo(() => flat('#ffffff', { transparent: true, opacity: 0.9 }), [])
  useFrame(() => {
    const m = ref.current
    if (!m) return
    const age = (performance.now() - runtime.tapTime) / 1000
    if (!runtime.tapAt || age > 0.6) {
      m.visible = false
      return
    }
    m.visible = true
    m.position.set(runtime.tapAt.x, runtime.tapAt.y + 0.06, runtime.tapAt.z)
    const k = age / 0.6
    m.scale.setScalar(0.4 + k * 1.1)
    ;(m.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k)
  })
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} material={mat} visible={false}>
      <ringGeometry args={[0.55, 0.75, 32]} />
    </mesh>
  )
}
