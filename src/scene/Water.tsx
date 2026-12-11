import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CURVE_PARS, curveUniforms } from '../materials/curve'
import { SKY } from './Sky'

/** Toon-Meer: hell am Strand, tiefblau draußen, Glitzerstreifen und Schaumkante. */
export function Water() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          ...curveUniforms,
          uTime: { value: 0 },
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
          uniform vec3 uShallow; uniform vec3 uSea; uniform vec3 uDeep; uniform vec3 uFog;
          varying vec3 vWorld;
          varying float vDepth;
          void main() {
            float r = length(vWorld.xz);
            float ang = atan(vWorld.x, vWorld.z);
            vec3 c = mix(uShallow, uSea, smoothstep(57.0, 66.0, r));
            c = mix(c, uDeep, smoothstep(85.0, 150.0, r));
            // Glitzerstreifen
            float g = sin(vWorld.x * 0.42 + uTime * 0.7) * sin(vWorld.z * 0.37 - uTime * 0.55)
                    + 0.6 * sin((vWorld.x + vWorld.z) * 0.19 + uTime * 0.4);
            c = mix(c, vec3(1.0), step(1.32, g) * 0.55 * (1.0 - smoothstep(60.0, 120.0, vDepth)));
            // Schaumkante, die sanft atmet
            float edge = 56.6 + 0.35 * sin(uTime * 1.3 + ang * 7.0) + 0.25 * sin(uTime * 0.8);
            float foam = step(r, edge + 0.55) * step(56.0, r);
            float foam2 = step(abs(r - (edge + 1.6 + 0.4 * sin(uTime * 1.1 + ang * 5.0))), 0.12);
            c = mix(c, vec3(1.0), max(foam, foam2 * 0.7));
            // Dunst am Horizont
            float fog = smoothstep(70.0, 170.0, vDepth);
            c = mix(c, uFog, fog);
            gl_FragColor = vec4(c, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )
  useFrame((_, dt) => {
    material.uniforms.uTime.value += dt
  })
  return (
    <mesh material={material} rotation-x={-Math.PI / 2} position-y={-0.45} frustumCulled={false}>
      <ringGeometry args={[0, 420, 160, 90]} />
    </mesh>
  )
}
