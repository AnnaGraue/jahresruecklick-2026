import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { CURVE_PARS, curveUniforms } from '../materials/curve'
import { useGame } from '../store/game'
import { monthAt, seasonOf, type Season } from '../world/layout'
import { runtime } from '../world/runtime'

const BOX = 46
const HEIGHT = 20

type Kind = 'snow' | 'petals' | 'leaves'

const STYLE: Record<Kind, { count: number; size: number; fall: number; sway: number; spin: number; colors: string[]; shape: number }> = {
  snow: { count: 650, size: 0.09, fall: 0.8, sway: 0.7, spin: 0, colors: ['#ffffff'], shape: 0 },
  petals: { count: 260, size: 0.13, fall: 0.55, sway: 1.6, spin: 2.2, colors: ['#ffb7cf', '#ffd0df', '#fff0f5'], shape: 1 },
  leaves: { count: 200, size: 0.16, fall: 0.7, sway: 1.4, spin: 1.6, colors: ['#f29b38', '#e7663d', '#f2c14e', '#d9532f'], shape: 1 },
}

/** Wie viel von welcher Sorte fällt – abhängig vom Monat, in dem die Figur gerade steht */
function amountFor(kind: Kind, season: Season | 'home'): number {
  if (kind === 'snow') return season === 'winter' ? 1 : season === 'home' ? 0.3 : 0
  if (kind === 'petals') return season === 'spring' ? 0.9 : 0
  return season === 'autumn' ? 0.9 : 0
}

function Particles({ kind }: { kind: Kind }) {
  const dpr = useThree((s) => s.viewport.dpr)
  const reduced = useGame((s) => s.settings.reducedMotion)
  const st = STYLE[kind]
  const ref = useRef<THREE.Points>(null)
  const count = Math.round(st.count * (reduced ? 0.35 : 1))
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3)
    const seed = new Float32Array(count)
    const col = new Float32Array(count * 3)
    const c = new THREE.Color()
    for (let i = 0; i < count; i++) {
      pos.set([Math.random(), Math.random(), Math.random()], i * 3)
      seed[i] = Math.random()
      c.set(st.colors[i % st.colors.length])
      col.set([c.r, c.g, c.b], i * 3)
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5)
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...curveUniforms, uAmount: { value: 0 }, uCenter: { value: new THREE.Vector3() }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        ${CURVE_PARS}
        attribute float aSeed;
        attribute vec3 aColor;
        uniform float uAmount; uniform vec3 uCenter; uniform float uScale;
        varying float vAlpha;
        varying float vAngle;
        varying vec3 vColor;
        void main() {
          float fall = uTime * (${st.fall.toFixed(2)} + aSeed * 0.6);
          float sway = ${st.sway.toFixed(2)};
          vec3 p;
          p.x = uCenter.x + mod(position.x * ${BOX}.0 - uCenter.x + sin(uTime * 0.6 + aSeed * 30.0) * sway, ${BOX}.0) - ${BOX / 2}.0;
          p.z = uCenter.z + mod(position.z * ${BOX}.0 - uCenter.z + cos(uTime * 0.5 + aSeed * 20.0) * sway, ${BOX}.0) - ${BOX / 2}.0;
          p.y = uCenter.y + mod(position.y * ${HEIGHT}.0 - fall, ${HEIGHT}.0) - 1.0;
          vec4 wp = curveWorld(vec4(p, 1.0));
          vec4 mv = viewMatrix * wp;
          gl_Position = projectionMatrix * mv;
          float depth = -mv.z;
          gl_PointSize = uScale * (${st.size.toFixed(3)} + aSeed * 0.08) * 900.0 / max(depth, 1.0);
          vAlpha = uAmount * smoothstep(1.0, 3.0, depth) * (1.0 - smoothstep(30.0, 48.0, depth));
          vAngle = aSeed * 6.283 + uTime * ${st.spin.toFixed(2)} * (aSeed - 0.5);
          vColor = aColor;
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        varying float vAngle;
        varying vec3 vColor;
        void main() {
          vec2 q = gl_PointCoord - 0.5;
          float a;
          if (${st.shape} == 0) {
            a = smoothstep(0.5, 0.2, length(q));
          } else {
            // gedrehtes Blatt / Blütenblatt, das beim Fallen „flattert“
            float s = sin(vAngle), c = cos(vAngle);
            q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
            q.x *= 1.0 + 0.9 * abs(sin(vAngle * 1.7));
            a = smoothstep(0.5, 0.36, length(q * vec2(1.0, 1.9)));
          }
          a *= vAlpha;
          if (a < 0.01) discard;
          gl_FragColor = vec4(vColor, a * 0.95);
          #include <colorspace_fragment>
        }`,
    })
    return { geometry: g, material: m }
  }, [count, st])

  useFrame((_, dt) => {
    const u = material.uniforms
    u.uCenter.value.copy(runtime.player)
    u.uScale.value = dpr
    const p = runtime.player
    const m = monthAt(p.x, p.z)
    const target = amountFor(kind, m === null ? 'home' : seasonOf(m))
    u.uAmount.value = THREE.MathUtils.damp(u.uAmount.value, target, 1.5, dt)
    if (ref.current) ref.current.visible = u.uAmount.value > 0.01
  })

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />
}

/** Schnee im Winter, Kirschblüten im Frühling, Laub im Herbst */
export function SeasonParticles() {
  return (
    <>
      <Particles kind="snow" />
      <Particles kind="petals" />
      <Particles kind="leaves" />
    </>
  )
}
