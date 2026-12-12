import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { applyCurve } from '../materials/curve'
import { toon } from '../materials/toon'
import { emoteTexture } from './shapes'
import type { Emote, Look } from './story'

/** Was eine Figur gerade tut. Wird von außen jedes Bild gesetzt (Spieler oder Bewohnerin). */
export interface Pose {
  x: number
  y: number
  z: number
  yaw: number
  /** Tempo in m/s */
  speed: number
  /** winkt gerade */
  wave: boolean
  emote: Emote | null
  visible: boolean
}

export const makePose = (): Pose => ({ x: 0, y: 0, z: 0, yaw: 0, speed: 0, wave: false, emote: null, visible: true })

const REF_SPEED = 5.6

/**
 * Eine kleine runde Figur aus einfachen Formen: großer Kopf, große Augen.
 * Aussehen kommt aus den Spieldaten (`look`), Bewegung aus der `pose`.
 */
export function Figure({ look, pose, onStep }: { look: Look; pose: Pose; onStep?: () => void }) {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const eyes = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Group>(null)
  const armR = useRef<THREE.Group>(null)
  const footL = useRef<THREE.Mesh>(null)
  const footR = useRef<THREE.Mesh>(null)
  const emote = useRef<THREE.Mesh>(null)
  const st = useRef({ phase: 0, squash: 0, squashVel: 0, wasMoving: false, lastStep: 0, blinkAt: 2 + Math.random() * 2, idle: 0, lookYaw: 0, lookNext: 3, wave: 0, emoteK: 0, emoteKind: '' })
  const emoteMat = useMemo(() => applyCurve(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })), [])

  useFrame(({ clock, camera }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = clock.elapsedTime
    const s = st.current
    const r = root.current
    if (!r) return
    r.visible = pose.visible
    if (emote.current) emote.current.visible = false
    if (!pose.visible) return
    r.position.set(pose.x, pose.y, pose.z)
    r.rotation.y = pose.yaw

    const speedNorm = Math.min(pose.speed / REF_SPEED, 1)
    const moving = pose.speed > 0.3
    if (moving !== s.wasMoving) {
      s.squashVel += moving ? -2.2 : 2.6
      s.wasMoving = moving
    }
    s.phase += dt * (4 + pose.speed * 2.1)
    s.squashVel += (-s.squash * 160 - s.squashVel * 11) * dt
    s.squash += s.squashVel * dt
    const walkBob = Math.abs(Math.sin(s.phase)) * 0.13 * speedNorm
    const breathe = Math.sin(t * 2.2 + pose.x) * 0.015 * (1 - speedNorm)
    const sq = s.squash * 0.12 + breathe - Math.cos(s.phase * 2) * 0.035 * speedNorm
    if (body.current) {
      body.current.position.y = walkBob
      body.current.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5)
      body.current.rotation.x = speedNorm * 0.1
      body.current.rotation.z = Math.sin(s.phase) * 0.05 * speedNorm
    }
    // Arme: schwingen beim Laufen, der rechte winkt
    s.wave = THREE.MathUtils.damp(s.wave, pose.wave ? 1 : 0, 9, dt)
    const swing = Math.sin(s.phase) * 0.9 * speedNorm
    if (armL.current) armL.current.rotation.set(swing, 0, 0)
    if (armR.current) {
      armR.current.rotation.set(-swing * (1 - s.wave), 0, s.wave * (2.5 + Math.sin(t * 13) * 0.35))
    }
    if (footL.current) {
      footL.current.position.z = 0.05 + Math.sin(s.phase) * 0.2 * speedNorm
      footL.current.position.y = 0.09 + Math.max(0, Math.cos(s.phase)) * 0.1 * speedNorm
    }
    if (footR.current) {
      footR.current.position.z = 0.05 - Math.sin(s.phase) * 0.2 * speedNorm
      footR.current.position.y = 0.09 + Math.max(0, -Math.cos(s.phase)) * 0.1 * speedNorm
    }
    // Umschauen, wenn man eine Weile still steht
    s.idle = moving || pose.wave || pose.emote ? 0 : s.idle + dt
    if (s.idle > s.lookNext) {
      s.lookYaw = s.lookYaw === 0 ? (Math.random() < 0.5 ? -0.6 : 0.6) : 0
      s.lookNext = s.idle + (s.lookYaw === 0 ? 3 + Math.random() * 3 : 1.4)
    }
    if (s.idle === 0) {
      s.lookYaw = 0
      s.lookNext = 3
    }
    if (head.current) {
      head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, s.lookYaw, 5, dt)
      head.current.rotation.z = Math.sin(s.phase) * 0.04 * speedNorm + Math.sin(t * 1.3 + pose.z) * 0.02 * (1 - speedNorm)
    }
    if (eyes.current) {
      if (t > s.blinkAt + 0.13) s.blinkAt = t + 2.5 + Math.random() * 3
      eyes.current.scale.y = THREE.MathUtils.damp(eyes.current.scale.y, t > s.blinkAt ? 0.12 : 1, 30, dt)
    }
    const stepIdx = Math.floor(s.phase / Math.PI)
    if (moving && stepIdx !== s.lastStep) {
      s.lastStep = stepIdx
      onStep?.()
    }
    // Gefühlszeichen über dem Kopf
    s.emoteK = THREE.MathUtils.damp(s.emoteK, pose.emote ? 1 : 0, 10, dt)
    const e = emote.current
    if (e && (pose.emote || s.emoteK > 0.02)) {
      if (pose.emote && pose.emote !== s.emoteKind) {
        s.emoteKind = pose.emote
        emoteMat.map = emoteTexture(pose.emote)
        emoteMat.needsUpdate = true
      }
      if (emoteMat.map) {
        e.visible = true
        e.position.set(pose.x, pose.y + 2.75 * look.groesse + Math.sin(t * 3) * 0.06, pose.z)
        e.quaternion.copy(camera.quaternion)
        e.scale.setScalar(Math.max(0.001, s.emoteK * (1 + Math.sin(t * 6) * 0.03)))
      }
    }
  })

  const top = toon(look.oberteil)
  const skin = toon(look.haut)
  const hair = toon(look.haare)
  return (
    <>
      <group ref={root} scale={look.groesse}>
        <group ref={body}>
          <mesh material={top} position-y={0.52} scale={[1, 1.0, 0.94]} castShadow>
            <sphereGeometry args={[0.39, 20, 14]} />
          </mesh>
          <group ref={head} position-y={0.95} scale={1.14}>
            <mesh material={skin} position-y={0.37} castShadow>
              <sphereGeometry args={[0.5, 24, 18]} />
            </mesh>
            <Hair look={look} material={hair} />
            <group ref={eyes} position={[0, 0.35, 0]}>
              {[-0.17, 0.17].map((x) => (
                <group key={x} position={[x, 0, 0.455]}>
                  <mesh material={toon('#3b2a1e')} scale={[1, 1.35, 0.6]}>
                    <sphereGeometry args={[0.075, 12, 10]} />
                  </mesh>
                  <mesh material={toon('#ffffff')} position={[0.022, 0.035, 0.04]}>
                    <sphereGeometry args={[0.024, 8, 6]} />
                  </mesh>
                </group>
              ))}
            </group>
            {look.brille &&
              [-0.17, 0.17].map((x) => (
                <mesh key={x} material={toon('#4a3b30')} position={[x, 0.35, 0.49]}>
                  <torusGeometry args={[0.115, 0.018, 6, 18]} />
                </mesh>
              ))}
            {look.brille && (
              <mesh material={toon('#4a3b30')} position={[0, 0.36, 0.5]} rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.014, 0.014, 0.12, 5]} />
              </mesh>
            )}
            {[-0.29, 0.29].map((x) => (
              <mesh key={x} material={toon('#ff9aa8')} position={[x, 0.22, 0.39]} scale={[1, 0.6, 0.4]}>
                <sphereGeometry args={[0.08, 10, 8]} />
              </mesh>
            ))}
            {look.bart && (
              <mesh material={toon(look.bartFarbe ?? look.haare)} position={[0, 0.37, 0.012]} rotation-x={-0.16}>
                <sphereGeometry args={[0.512, 22, 12, 0, Math.PI * 2, Math.PI * 0.67, Math.PI * 0.33]} />
              </mesh>
            )}
            <mesh material={toon('#c0574a')} position={[0, 0.17, look.bart ? 0.515 : 0.48]} rotation-x={Math.PI / 2} scale={[1, 1, 0.6]}>
              <torusGeometry args={[0.045, 0.014, 6, 10, Math.PI]} />
            </mesh>
            {look.nasenring && (
              <mesh material={toon('#e6e9ee')} position={[0, 0.262, 0.492]} rotation-x={0.25}>
                <torusGeometry args={[0.026, 0.008, 5, 12]} />
              </mesh>
            )}
            {look.ohrringe &&
              [-0.49, 0.49].map((x) => (
                <mesh key={x} material={toon('#e6e9ee')} position={[x, 0.2, 0.06]} rotation-y={Math.PI / 2}>
                  <torusGeometry args={[0.06, 0.016, 6, 14]} />
                </mesh>
              ))}
          </group>
          {look.schal && <Scarf colors={look.schal} />}
          {look.kapuze && (
            <mesh material={top} position={[0, 0.9, -0.3]} scale={[1.15, 0.7, 0.75]} castShadow>
              <sphereGeometry args={[0.3, 14, 10]} />
            </mesh>
          )}
          {/* Arme hängen an der Schulter */}
          <group ref={armL} position={[-0.42, 0.84, 0]}>
            <mesh material={top} position-y={-0.16} castShadow>
              <capsuleGeometry args={[0.1, 0.22, 4, 8]} />
            </mesh>
            <mesh material={skin} position-y={-0.36}>
              <sphereGeometry args={[0.095, 8, 6]} />
            </mesh>
          </group>
          <group ref={armR} position={[0.42, 0.84, 0]}>
            <mesh material={top} position-y={-0.16} castShadow>
              <capsuleGeometry args={[0.1, 0.22, 4, 8]} />
            </mesh>
            <mesh material={skin} position-y={-0.36}>
              <sphereGeometry args={[0.095, 8, 6]} />
            </mesh>
          </group>
        </group>
        <mesh ref={footL} material={toon(look.schuhe)} position={[-0.17, 0.09, 0.05]} scale={[1, 0.6, 1.35]} castShadow>
          <sphereGeometry args={[0.14, 10, 8]} />
        </mesh>
        <mesh ref={footR} material={toon(look.schuhe)} position={[0.17, 0.09, 0.05]} scale={[1, 0.6, 1.35]} castShadow>
          <sphereGeometry args={[0.14, 10, 8]} />
        </mesh>
      </group>
      <mesh ref={emote} material={emoteMat} visible={false} renderOrder={5}>
        <planeGeometry args={[0.95, 0.95]} />
      </mesh>
    </>
  )
}

/** dicker Schal um den Hals, ein Ende hängt vorn herunter */
function Scarf({ colors }: { colors: string[] }) {
  const [main, ...stripes] = colors
  return (
    <group position-y={0.93}>
      <mesh material={toon(main)} rotation-x={Math.PI / 2} scale={[1, 1, 1.5]}>
        <torusGeometry args={[0.27, 0.115, 8, 18]} />
      </mesh>
      <group position={[0.17, -0.2, 0.3]} rotation-z={-0.12}>
        <mesh material={toon(main)} scale={[1, 1, 0.5]}>
          <capsuleGeometry args={[0.1, 0.26, 4, 8]} />
        </mesh>
        {stripes.slice(0, 2).map((c, i) => (
          <mesh key={c} material={toon(c)} position={[0, 0.02 - i * 0.14, 0.012]} scale={[1.04, 0.3, 0.52]}>
            <sphereGeometry args={[0.105, 10, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Hair({ look, material }: { look: Look; material: THREE.Material }) {
  const cap = (
    <mesh material={material} position={[0, 0.55, -0.1]} scale={[1.08, 0.86, 1.05]} castShadow>
      <sphereGeometry args={[0.5, 22, 16]} />
    </mesh>
  )
  const fringe = (
    <>
      <mesh material={material} position={[-0.17, 0.67, 0.3]} rotation-z={0.5} scale={[1.3, 0.55, 0.7]}>
        <sphereGeometry args={[0.2, 12, 10]} />
      </mesh>
      <mesh material={material} position={[0.15, 0.69, 0.3]} rotation-z={-0.4} scale={[1.1, 0.5, 0.7]}>
        <sphereGeometry args={[0.18, 12, 10]} />
      </mesh>
    </>
  )
  switch (look.frisur) {
    case 'dutt':
      return (
        <>
          {cap}
          {fringe}
          <mesh material={material} position={[0, 1.0, -0.12]} castShadow>
            <sphereGeometry args={[0.2, 14, 12]} />
          </mesh>
          <mesh material={toon('#ffd23f')} position={[0, 0.87, -0.1]} rotation-x={0.3}>
            <torusGeometry args={[0.13, 0.04, 6, 14]} />
          </mesh>
        </>
      )
    case 'lang':
      return (
        <>
          {cap}
          {fringe}
          <mesh material={material} position={[0, 0.2, -0.3]} scale={[1.05, 1.25, 0.6]} castShadow>
            <sphereGeometry args={[0.46, 16, 12]} />
          </mesh>
        </>
      )
    case 'schulterlang':
      // Mittelscheitel, die Haare fallen weich bis auf die Schultern
      return (
        <>
          {cap}
          <mesh material={material} position={[-0.2, 0.7, 0.26]} rotation-z={0.75} scale={[1.5, 0.5, 0.75]}>
            <sphereGeometry args={[0.2, 12, 10]} />
          </mesh>
          <mesh material={material} position={[0.2, 0.7, 0.26]} rotation-z={-0.75} scale={[1.5, 0.5, 0.75]}>
            <sphereGeometry args={[0.2, 12, 10]} />
          </mesh>
          {[-1, 1].map((sd) => (
            <group key={sd}>
              <mesh material={material} position={[sd * 0.43, 0.28, -0.02]} scale={[0.5, 1.2, 0.8]} castShadow>
                <sphereGeometry args={[0.3, 12, 10]} />
              </mesh>
              <mesh material={material} position={[sd * 0.4, -0.02, 0.08]} scale={[0.6, 0.7, 0.75]}>
                <sphereGeometry args={[0.22, 10, 8]} />
              </mesh>
            </group>
          ))}
          <mesh material={material} position={[0, 0.2, -0.3]} scale={[1.05, 1.15, 0.6]} castShadow>
            <sphereGeometry args={[0.46, 16, 12]} />
          </mesh>
        </>
      )
    case 'wuschel':
      // kurz an den Seiten, oben voller und nach oben gewuschelt
      return (
        <>
          <mesh material={material} position={[0, 0.58, -0.07]} scale={[1.05, 0.84, 1.05]} castShadow>
            <sphereGeometry args={[0.5, 22, 16]} />
          </mesh>
          <mesh material={material} position={[0, 0.88, 0.02]} scale={[1.25, 0.62, 1.2]} castShadow>
            <sphereGeometry args={[0.3, 16, 12]} />
          </mesh>
          <mesh material={material} position={[0.04, 0.82, 0.27]} rotation-z={-0.18} scale={[1.9, 0.78, 0.95]}>
            <sphereGeometry args={[0.2, 14, 10]} />
          </mesh>
          <mesh material={material} position={[-0.2, 0.96, 0.1]} scale={[1.1, 0.8, 1.1]}>
            <sphereGeometry args={[0.13, 10, 8]} />
          </mesh>
          <mesh material={material} position={[0.18, 0.99, -0.02]} scale={[1.1, 0.8, 1.1]}>
            <sphereGeometry args={[0.14, 10, 8]} />
          </mesh>
        </>
      )
    case 'locken':
      return (
        <>
          {cap}
          {[
            [-0.3, 0.78, 0.2],
            [0, 0.86, 0.28],
            [0.3, 0.78, 0.2],
            [-0.42, 0.62, -0.05],
            [0.42, 0.62, -0.05],
            [0, 0.95, -0.1],
            [-0.25, 0.9, -0.2],
            [0.25, 0.9, -0.2],
          ].map(([x, y, z], i) => (
            <mesh key={i} material={material} position={[x, y, z]}>
              <sphereGeometry args={[0.17, 10, 8]} />
            </mesh>
          ))}
        </>
      )
    default:
      // kurz: flachere Kappe, kleine Tolle vorn
      return (
        <>
          <mesh material={material} position={[0, 0.56, -0.08]} scale={[1.05, 0.8, 1.04]} castShadow>
            <sphereGeometry args={[0.5, 22, 16]} />
          </mesh>
          <mesh material={material} position={[0.05, 0.76, 0.26]} rotation-z={-0.25} scale={[1.7, 0.6, 0.8]}>
            <sphereGeometry args={[0.19, 12, 10]} />
          </mesh>
        </>
      )
  }
}
