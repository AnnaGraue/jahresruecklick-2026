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
  uTime: { value: 0 },
}

export const CURVE_PARS = /* glsl */ `
uniform float uCurve;
uniform vec2 uCurveOrigin;
uniform vec2 uCurveDir;
uniform float uCurveStart;
uniform float uTime;
vec4 curveWorld(vec4 wp) {
  float d = max(dot(wp.xz - uCurveOrigin, uCurveDir) - uCurveStart, 0.0);
  wp.y -= uCurve * d * d;
  return wp;
}
`

const project = (wind: number) => /* glsl */ `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
  mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
  mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelMatrix * mvPosition;
${
  wind > 0
    ? `{
  // Wind: oben mehr Bewegung als unten
  float h = max(transformed.y, 0.0);
  float gust = 0.6 + 0.4 * sin(uTime * 0.35 + mvPosition.x * 0.02);
  mvPosition.x += sin(uTime * 1.6 + mvPosition.x * 0.35 + mvPosition.z * 0.21) * ${wind.toFixed(4)} * h * h * gust;
  mvPosition.z += cos(uTime * 1.25 + mvPosition.z * 0.31) * ${(wind * 0.6).toFixed(4)} * h * h * gust;
}`
    : ''
}
mvPosition = curveWorld( mvPosition );
mvPosition = viewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;
`

/** weiches Kantenlicht: Formen wirken wie aus Knete */
const RIM = /* glsl */ `
{
  float rim = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
  // auf dunklen Farben zurückhaltender, sonst wirken sie milchig
  outgoingLight += mix(diffuseColor.rgb * 1.6, vec3(1.0, 0.96, 0.88), 0.4) * pow(rim, 3.0) * 0.28;
}
#include <opaque_fragment>
`

/** Hängt Biegung (und optional Wind) an ein eingebautes three.js-Material. */
export function applyCurve<T extends THREE.Material>(mat: T, wind = 0): T {
  const isToon = (mat as unknown as { isMeshToonMaterial?: boolean }).isMeshToonMaterial
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, curveUniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + CURVE_PARS)
      .replace('#include <project_vertex>', project(wind))
    if (isToon) shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', RIM)
  }
  mat.customProgramCacheKey = () => `curved-v3-${wind}-${isToon ? 'rim' : ''}`
  return mat
}

/** Dieselbe Biegung auf der CPU (fürs Antippen und Stern-Positionen). */
export function curveDrop(x: number, z: number): number {
  const o = curveUniforms.uCurveOrigin.value
  const d = curveUniforms.uCurveDir.value
  const t = Math.max((x - o.x) * d.x + (z - o.y) * d.y - curveUniforms.uCurveStart.value, 0)
  return curveUniforms.uCurve.value * t * t
}
