import * as THREE from 'three'
import { CURVE } from '../config'

/**
 * „Rolling Log“: Die Welt biegt sich vor der Kamera nach unten weg, wie ein Baumstamm.
 * Die Biegung hängt nur von der Entfernung in Blickrichtung ab (zylindrisch).
 * Alle Materialien teilen sich diese Uniforms; die Kamera aktualisiert sie jedes Bild.
 */
export const curveUniforms = {
  uCurve: { value: CURVE.strength as number },
  uCurveOrigin: { value: new THREE.Vector2() },
  uCurveDir: { value: new THREE.Vector2(0, -1) },
  uCurveStart: { value: CURVE.startOffset as number },
}

export const CURVE_PARS = /* glsl */ `
uniform float uCurve;
uniform vec2 uCurveOrigin;
uniform vec2 uCurveDir;
uniform float uCurveStart;
vec4 curveWorld(vec4 wp) {
  float d = max(dot(wp.xz - uCurveOrigin, uCurveDir) - uCurveStart, 0.0);
  wp.y -= uCurve * d * d;
  return wp;
}
`

const PROJECT = /* glsl */ `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = curveWorld( modelMatrix * mvPosition );
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`

/** Hängt die Biegung an ein eingebautes three.js-Material. */
export function applyCurve<T extends THREE.Material>(mat: T): T {
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, curveUniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + CURVE_PARS)
      .replace('#include <project_vertex>', PROJECT)
  }
  mat.customProgramCacheKey = () => 'curved-v1'
  return mat
}

/** Dieselbe Biegung auf der CPU (fürs Antippen und Stern-Positionen). */
export function curveDrop(x: number, z: number): number {
  const o = curveUniforms.uCurveOrigin.value
  const d = curveUniforms.uCurveDir.value
  const t = Math.max((x - o.x) * d.x + (z - o.y) * d.y - curveUniforms.uCurveStart.value, 0)
  return curveUniforms.uCurve.value * t * t
}
