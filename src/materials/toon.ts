import * as THREE from 'three'
import { applyCurve } from './curve'

let gradient: THREE.DataTexture | null = null

/** drei weiche Lichtstufen – der typische Toon-Look */
export function toonGradient() {
  if (!gradient) {
    gradient = new THREE.DataTexture(new Uint8Array([120, 200, 255]), 3, 1, THREE.RedFormat)
    gradient.minFilter = THREE.NearestFilter
    gradient.magFilter = THREE.NearestFilter
    gradient.generateMipmaps = false
    gradient.needsUpdate = true
  }
  return gradient
}

const cache = new Map<string, THREE.Material>()

interface ToonOpts {
  emissive?: string
  emissiveIntensity?: number
  vertexColors?: boolean
  transparent?: boolean
  opacity?: number
  side?: THREE.Side
  /** Wind-Stärke (0 = still) */
  wind?: number
}

/** Geteiltes, gebogenes Toon-Material pro Farbe (spart Shader und Draw-Call-Wechsel). */
export function toon(color: string | number, opts: ToonOpts = {}): THREE.MeshToonMaterial {
  const key = 't' + color + JSON.stringify(opts)
  let m = cache.get(key) as THREE.MeshToonMaterial | undefined
  if (!m) {
    m = applyCurve(
      new THREE.MeshToonMaterial({
        color,
        gradientMap: toonGradient(),
        emissive: opts.emissive ?? '#000000',
        emissiveIntensity: opts.emissiveIntensity ?? 1,
        vertexColors: opts.vertexColors ?? false,
        transparent: opts.transparent ?? false,
        opacity: opts.opacity ?? 1,
        side: opts.side ?? THREE.FrontSide,
      }),
      opts.wind ?? 0,
    )
    cache.set(key, m)
  }
  return m
}

/** Unbeleuchtetes, gebogenes Material (Lichter, Fenster, Glanzpunkte). */
export function flat(color: string | number, opts: { transparent?: boolean; opacity?: number; additive?: boolean } = {}) {
  const key = 'b' + color + JSON.stringify(opts)
  let m = cache.get(key) as THREE.MeshBasicMaterial | undefined
  if (!m) {
    m = applyCurve(
      new THREE.MeshBasicMaterial({
        color,
        transparent: opts.transparent ?? false,
        opacity: opts.opacity ?? 1,
        blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: !opts.additive,
      }),
    )
    cache.set(key, m)
  }
  return m
}
