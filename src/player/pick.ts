import * as THREE from 'three'
import { curveDrop } from '../materials/curve'
import { heightAt, stations, type PlacedStation } from '../world/layout'

const ray = new THREE.Raycaster()
const p = new THREE.Vector3()
const v = new THREE.Vector3()

/**
 * Wo trifft ein Tipp auf den (gebogenen) Boden? Wir laufen den Strahl ab,
 * bis er unter die sichtbare Oberfläche fällt, und verfeinern dann.
 * Rückgabe: die echte (ungebogene) Bodenposition.
 */
export function groundHit(camera: THREE.Camera, ndc: THREE.Vector2): THREE.Vector3 | null {
  ray.setFromCamera(ndc, camera)
  const o = ray.ray.origin
  const d = ray.ray.direction
  const f = (t: number) => {
    p.copy(o).addScaledVector(d, t)
    return p.y - heightAt(p.x, p.z) + curveDrop(p.x, p.z)
  }
  let prev = 0
  for (let t = 0.5; t < 260; t += 0.5) {
    if (f(t) <= 0) {
      let a = prev
      let b = t
      for (let i = 0; i < 14; i++) {
        const m = (a + b) / 2
        if (f(m) > 0) a = m
        else b = m
      }
      f(b)
      return new THREE.Vector3(p.x, heightAt(p.x, p.z), p.z)
    }
    prev = t
  }
  return null
}

/** Station unter dem Finger? Prüft auf dem Bildschirm, inklusive Biegung. */
export function pickStation(camera: THREE.Camera, ndc: THREE.Vector2, width: number, height: number): PlacedStation | null {
  let best: PlacedStation | null = null
  let bestScore = Infinity
  for (const s of stations) {
    const drop = curveDrop(s.x, s.z)
    v.set(s.x, s.height * 0.45 - drop, s.z).project(camera)
    if (v.z > 1) continue
    const cx = v.x
    const cy = v.y
    v.set(s.x, s.height - drop, s.z).project(camera)
    const halfH = Math.abs(v.y - cy) * (height / 2)
    const radiusPx = Math.max(44, halfH * 1.15)
    const dx = (ndc.x - cx) * (width / 2)
    const dy = (ndc.y - cy) * (height / 2)
    const dist = Math.hypot(dx, dy)
    if (dist < radiusPx && dist / radiusPx < bestScore) {
      bestScore = dist / radiusPx
      best = s
    }
  }
  return best
}
