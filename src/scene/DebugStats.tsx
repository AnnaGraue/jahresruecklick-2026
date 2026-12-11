import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { useGame } from '../store/game'
import { stations } from '../world/layout'
import { runtime } from '../world/runtime'

/** Mit ?debug in der Adresse: fps, Draw Calls, Dreiecke */
export function DebugStats() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    ;(window as unknown as Record<string, unknown>).__scene = scene
  }, [scene])
  const el = useRef<HTMLDivElement | null>(null)
  const acc = useRef({ frames: 0, time: 0 })
  useEffect(() => {
    const d = document.createElement('div')
    d.id = 'debug-stats'
    d.style.cssText =
      'position:fixed;left:8px;bottom:8px;z-index:99;font:12px/1.3 monospace;background:rgba(0,0,0,.55);color:#fff;padding:4px 6px;border-radius:6px;pointer-events:none;white-space:pre'
    document.body.appendChild(d)
    el.current = d
    return () => d.remove()
  }, [])
  useFrame((_, dt) => {
    const a = acc.current
    a.frames++
    a.time += dt
    if (a.time > 0.5 && el.current) {
      const i = gl.info.render
      el.current.textContent = `${Math.round(a.frames / a.time)} fps\n${i.calls} calls\n${(i.triangles / 1000).toFixed(1)}k tris`
      a.frames = 0
      a.time = 0
    }
  })
  return null
}

/** Nur mit ?debug: Zugriff für automatische Tests (Playwright) */
export function exposeDebugHooks() {
  ;(window as unknown as Record<string, unknown>).__insel = { runtime, useGame, stations }
}
