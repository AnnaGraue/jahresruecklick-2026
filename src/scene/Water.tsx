import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CURVE_PARS, curveUniforms } from '../materials/curve'
import { SKY } from './Sky'

/** Toon-Meer: hell am Strand, tiefblau draußen, Glitzerstreifen und Schaumkante. */
/** Ring, der zur Insel hin fein und zum Horizont hin grob unterteilt ist */
function fineRing(inner: number, outer: number, seg = 128, rings = 46) {
  const pos: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= rings; i++) {
    const r = inner + (outer - inner) * (i / rings) ** 2.2
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2
      pos.push(Math.cos(a) * r, Math.sin(a) * r, 0)
    }
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * seg + j
      const b = i * seg + ((j + 1) % seg)
      // Drehsinn so, dass die Fläche nach oben zeigt
      idx.push(a, a + seg, b, b, a + seg, b + seg)
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  return g
}

export function Water({ shore = 52, inner, ripples = false }: { shore?: number; inner?: number; ripples?: boolean } = {}) {
  const ring = useMemo(() => (inner ? fineRing(inner, 420) : null), [inner])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          ...curveUniforms,
          uTime: { value: 0 },
          uShore: { value: shore },
          uRipple: { value: ripples ? 1 : 0 },
          uShallow: { value: new THREE.Color('#6fd3f0') },
          uSea: { value: new THREE.Color('#3b8fe3') },
          uDeep: { value: new THREE.Color('#2f73cc') },
          uFog: { value: new THREE.Color(SKY.fog) },
        },
        vertexShader: /* glsl */ `
          ${CURVE_PARS}
          varying vec3 vWorld;
          varying float vDepth;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorld = wp.xyz;
            wp = curveWorld(wp);
            vec4 mv = viewMatrix * wp;
            vDepth = -mv.z;
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uShore;
          uniform float uRipple;
          uniform vec3 uShallow; uniform vec3 uSea; uniform vec3 uDeep; uniform vec3 uFog;
          varying vec3 vWorld;
          varying float vDepth;
          void main() {
            float r = length(vWorld.xz);
            float ang = atan(vWorld.x, vWorld.z);
            vec3 c = mix(uShallow, uSea, smoothstep(uShore + 5.0, uShore + 14.0, r));
            c = mix(c, uDeep, smoothstep(uShore + 33.0, uShore + 98.0, r));
            // Glitzerstreifen
            float g = sin(vWorld.x * 0.42 + uTime * 0.7) * sin(vWorld.z * 0.37 - uTime * 0.55)
                    + 0.6 * sin((vWorld.x + vWorld.z) * 0.19 + uTime * 0.4);
            c = mix(c, vec3(1.0), step(1.32, g) * 0.55 * (1.0 - smoothstep(60.0, 120.0, vDepth)));
            // feine Wellenlinien in Ufernähe und sanfte hell-dunkle Dünung
            if (uRipple > 0.5) {
              float near = 1.0 - smoothstep(22.0, 70.0, vDepth);
              float w1 = sin(vWorld.x * 0.9 + sin(vWorld.z * 0.6 + uTime * 0.5) * 1.6 + uTime * 0.7);
              float w2 = sin(vWorld.z * 1.1 + sin(vWorld.x * 0.5 - uTime * 0.4) * 1.4 - uTime * 0.6);
              c *= 0.965 + 0.035 * sin(vWorld.x * 0.23 + vWorld.z * 0.17 + uTime * 0.5);
              c = mix(c, vec3(1.0), (smoothstep(0.975, 1.0, w1) + smoothstep(0.975, 1.0, w2)) * 0.32 * near);
              // helles, flaches Wasser direkt am Strand
              c = mix(c, vec3(0.78, 0.95, 0.98), (1.0 - smoothstep(uShore + 4.6, uShore + 8.5, r)) * 0.35);
            }
            // Schaumkante, die sanft atmet
            float edge = uShore + 4.6 + 0.35 * sin(uTime * 1.3 + ang * 7.0) + 0.25 * sin(uTime * 0.8);
            float foam = step(r, edge + 0.55) * step(uShore + 4.0, r);
            float foam2 = step(abs(r - (edge + 1.6 + 0.4 * sin(uTime * 1.1 + ang * 5.0))), 0.12);
            c = mix(c, vec3(1.0), max(foam, foam2 * 0.7));
            // Dunst am Horizont
            float fog = smoothstep(70.0, 170.0, vDepth);
            c = mix(c, uFog, fog);
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [shore, ripples],
  )
  useFrame((_, dt) => {
    material.uniforms.uTime.value += dt
  })
  return (
    <mesh material={material} geometry={ring ?? undefined} rotation-x={-Math.PI / 2} position-y={-0.45} frustumCulled={false}>
      {!ring && <ringGeometry args={[0, 420, 160, 90]} />}
    </mesh>
  )
}
