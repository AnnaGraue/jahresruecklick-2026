import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import * as THREE from 'three'
import { CURVE_PARS, curveUniforms } from '../materials/curve'
import { useGame } from '../store/game'
import { monthAt, seasonOf } from '../world/layout'
import { runtime } from '../world/runtime'

const BOX = 46
const HEIGHT = 20

/** Schneeflocken rund um die Figur – nur in den Wintermonaten. Läuft komplett auf der GPU. */
export function Snow() {
  const dpr = useThree((s) => s.viewport.dpr)
  const reduced = useGame((s) => s.settings.reducedMotion)
  const count = reduced ? 220 : 650
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = Math.random()
      pos[i * 3 + 1] = Math.random()
      pos[i * 3 + 2] = Math.random()
      seed[i] = Math.random()
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5)
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        ...curveUniforms,
        uTime: { value: 0 },
        uAmount: { value: 0 },
        uCenter: { value: new THREE.Vector3() },
        uScale: { value: 1 },
      },
      vertexShader: /* glsl */ `
        ${CURVE_PARS}
        attribute float aSeed;
        uniform float uTime; uniform float uAmount; uniform vec3 uCenter; uniform float uScale;
        varying float vAlpha;
        void main() {
          float fall = uTime * (0.8 + aSeed * 0.7);
          vec3 p;
          p.x = uCenter.x + mod(position.x * ${BOX}.0 - uCenter.x + sin(uTime * 0.6 + aSeed * 30.0) * 0.7, ${BOX}.0) - ${BOX / 2}.0;
          p.z = uCenter.z + mod(position.z * ${BOX}.0 - uCenter.z + cos(uTime * 0.5 + aSeed * 20.0) * 0.7, ${BOX}.0) - ${BOX / 2}.0;
          p.y = mod(position.y * ${HEIGHT}.0 - fall, ${HEIGHT}.0) - 1.0;
          vec4 wp = curveWorld(vec4(p, 1.0));
          vec4 mv = viewMatrix * wp;
          gl_Position = projectionMatrix * mv;
          float depth = -mv.z;
          gl_PointSize = uScale * (0.09 + aSeed * 0.08) * 900.0 / max(depth, 1.0);
          vAlpha = uAmount * smoothstep(1.0, 3.0, depth) * (1.0 - smoothstep(30.0, 48.0, depth));
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.2, d) * vAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(1.0, 1.0, 1.0, a * 0.95);
        }`,
    })
    return { geometry: g, material: m }
  }, [count])

  useFrame((_, dt) => {
    const u = material.uniforms
    u.uTime.value += dt
    u.uCenter.value.copy(runtime.player)
    u.uScale.value = dpr
    const p = runtime.player
    const m = monthAt(p.x, p.z)
    // zuhause rieselt es ein bisschen (es ist ja gerade Dezember)
    const target = m === null ? 0.35 : seasonOf(m) === 'winter' ? 1 : 0
    u.uAmount.value = THREE.MathUtils.damp(u.uAmount.value, target, 1.5, dt)
  })

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />
}
