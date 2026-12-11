import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { ISLAND, PALETTE, PLAYER } from '../config'
import { sparkle, step } from '../audio/sound'
import { toon } from '../materials/toon'
import { useGame } from '../store/game'
import { colliders, heightAt, monthAt, seasonOf, stationById, stations, START_YAW } from '../world/layout'
import { runtime } from '../world/runtime'

const SKIN = '#ffd8b5'
const HAIR = '#7a4b2a'
const TOP = PALETTE.koralle
const PUFFS = 10

function angleDamp(from: number, to: number, lambda: number, dt: number) {
  let d = to - from
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return from + d * (1 - Math.exp(-lambda * dt))
}

/** Die eigene Spielfigur: rund, große Augen, gelber Rucksack. Läuft per Tippen. */
export function Player() {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const armL = useRef<THREE.Mesh>(null)
  const armR = useRef<THREE.Mesh>(null)
  const footL = useRef<THREE.Mesh>(null)
  const footR = useRef<THREE.Mesh>(null)
  const eyes = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const puffs = useRef<THREE.InstancedMesh>(null)
  const st = useRef({
    phase: 0,
    squash: 0,
    squashVel: 0,
    wasMoving: false,
    lastStep: 0,
    blinkAt: 2,
    stuck: 0,
    lastNear: null as string | null,
    idle: 0,
    lookYaw: 0,
    lookNext: 3,
    puff: Array.from({ length: PUFFS }, () => ({ x: 0, z: 0, age: 9 })),
    puffIdx: 0,
    started: false,
  })
  const puffGeo = useMemo(() => new THREE.IcosahedronGeometry(0.18, 0), [])
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useLayoutEffect(() => {
    runtime.playerYaw = 0 // schaut zur Kamera, bis es losgeht
  }, [])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = clock.elapsedTime
    const s = st.current
    const game = useGame.getState()
    const p = runtime.player

    // nach dem Start einmal umdrehen und zum Januar schauen
    if (game.phase === 'play' && !s.started) {
      s.started = true
      s.squashVel = 3
    }
    let desiredYaw = runtime.playerYaw
    if (s.started && !runtime.target && t < runtime.introUntil) desiredYaw = START_YAW

    // ---------------------------------------------------- Bewegung
    let speedTarget = 0
    if (game.dialog) {
      runtime.target = null
      runtime.pendingStation = null
      const sta = stationById.get(game.dialog.stationId)
      if (sta) desiredYaw = Math.atan2(sta.x - p.x, sta.z - p.z)
    } else if (runtime.target) {
      const tx = runtime.target.x - p.x
      const tz = runtime.target.z - p.z
      const dist = Math.hypot(tx, tz)
      const pending = runtime.pendingStation ? stationById.get(runtime.pendingStation) : null
      const arrivedAtStation = pending && Math.hypot(pending.x - p.x, pending.z - p.z) < pending.radius + 1.5
      if (dist < 0.12 || arrivedAtStation) {
        runtime.target = null
        if (pending) {
          runtime.pendingStation = null
          game.openStation(pending.id)
        }
      } else {
        speedTarget = Math.min(PLAYER.speed, dist * 3 + 1)
        desiredYaw = Math.atan2(tx, tz)
      }
    }
    runtime.speed = THREE.MathUtils.damp(runtime.speed, speedTarget, speedTarget > runtime.speed ? 9 : 14, dt)
    runtime.playerYaw = angleDamp(runtime.playerYaw, desiredYaw, 11, dt)

    if (runtime.speed > 0.01 && runtime.target) {
      const dirX = Math.sin(runtime.playerYaw)
      const dirZ = Math.cos(runtime.playerYaw)
      const before = p.clone()
      p.x += dirX * runtime.speed * dt
      p.z += dirZ * runtime.speed * dt
      // sanft um Hindernisse herumschieben
      for (const c of colliders) {
        const dx = p.x - c.x
        const dz = p.z - c.z
        const min = c.r + PLAYER.radius
        const d2 = dx * dx + dz * dz
        if (d2 < min * min && d2 > 1e-6) {
          const d = Math.sqrt(d2)
          p.x = c.x + (dx / d) * min
          p.z = c.z + (dz / d) * min
        }
      }
      const r = Math.hypot(p.x, p.z)
      if (r > ISLAND.walkRadius) {
        // auf dem Steg darf man weiter
        const onDock = p.z > 0 && Math.abs(p.x) < 1.2 && p.z < ISLAND.radius + 9
        if (!onDock) {
          p.x *= ISLAND.walkRadius / r
          p.z *= ISLAND.walkRadius / r
        }
      }
      // feststecken? dann anhalten statt zappeln
      const moved = before.distanceTo(p)
      s.stuck = moved < runtime.speed * dt * 0.25 ? s.stuck + dt : 0
      if (s.stuck > 0.35) {
        runtime.target = null
        runtime.pendingStation = null
        s.stuck = 0
      }
    }

    const moving = runtime.speed > 0.3
    if (moving !== s.wasMoving) {
      s.squashVel += moving ? -2.2 : 2.6
      s.wasMoving = moving
    }

    // ---------------------------------------------------- Nähe zu Stationen & Monat
    let nearest: string | null = null
    let best = Infinity
    for (const sta of stations) {
      const d = Math.hypot(sta.x - p.x, sta.z - p.z) - sta.radius
      if (d < PLAYER.interactDistance && d < best) {
        best = d
        nearest = sta.id
      }
    }
    if (nearest !== s.lastNear) {
      if (nearest && !game.dialog) sparkle()
      s.lastNear = nearest
    }
    game.setNear(nearest)
    game.setMonth(monthAt(p.x, p.z))

    // ---------------------------------------------------- Animation
    const speedNorm = Math.min(runtime.speed / PLAYER.speed, 1)
    s.phase += dt * (4 + runtime.speed * 2.1)
    // Feder für Squash-and-Stretch
    s.squashVel += (-s.squash * 160 - s.squashVel * 11) * dt
    s.squash += s.squashVel * dt
    const walkBob = Math.abs(Math.sin(s.phase)) * 0.13 * speedNorm
    const breathe = Math.sin(t * 2.2) * 0.015 * (1 - speedNorm)
    const sq = s.squash * 0.12 + breathe - Math.cos(s.phase * 2) * 0.035 * speedNorm

    p.y = THREE.MathUtils.damp(p.y, heightAt(p.x, p.z), 14, dt)
    if (root.current) {
      root.current.position.set(p.x, p.y, p.z)
      root.current.rotation.y = runtime.playerYaw
    }
    if (body.current) {
      body.current.position.y = walkBob
      body.current.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5)
      body.current.rotation.x = speedNorm * 0.1
      body.current.rotation.z = Math.sin(s.phase) * 0.05 * speedNorm
    }
    const swing = Math.sin(s.phase) * 0.9 * speedNorm
    if (armL.current) armL.current.rotation.x = swing
    if (armR.current) armR.current.rotation.x = -swing
    if (footL.current) {
      footL.current.position.z = 0.05 + Math.sin(s.phase) * 0.2 * speedNorm
      footL.current.position.y = 0.09 + Math.max(0, Math.cos(s.phase)) * 0.1 * speedNorm
    }
    if (footR.current) {
      footR.current.position.z = 0.05 - Math.sin(s.phase) * 0.2 * speedNorm
      footR.current.position.y = 0.09 + Math.max(0, -Math.cos(s.phase)) * 0.1 * speedNorm
    }
    // Umschauen, wenn man eine Weile still steht
    s.idle = moving || game.dialog ? 0 : s.idle + dt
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
      head.current.rotation.z = Math.sin(s.phase) * 0.04 * speedNorm + Math.sin(t * 1.3) * 0.02 * (1 - speedNorm)
    }
    // Blinzeln
    if (eyes.current) {
      if (t > s.blinkAt + 0.13) s.blinkAt = t + 2.5 + Math.random() * 3
      const blinking = t > s.blinkAt ? 0.12 : 1
      eyes.current.scale.y = THREE.MathUtils.damp(eyes.current.scale.y, blinking, 30, dt)
    }

    // Schritte: Ton + Staubwölkchen
    const stepIdx = Math.floor(s.phase / Math.PI)
    if (moving && stepIdx !== s.lastStep) {
      s.lastStep = stepIdx
      const m = monthAt(p.x, p.z)
      step(m !== null && seasonOf(m) === 'winter')
      const pf = s.puff[s.puffIdx++ % PUFFS]
      pf.x = p.x - Math.sin(runtime.playerYaw) * 0.3 + (Math.random() - 0.5) * 0.3
      pf.z = p.z - Math.cos(runtime.playerYaw) * 0.3 + (Math.random() - 0.5) * 0.3
      pf.age = 0
    }
    if (puffs.current) {
      s.puff.forEach((pf, i) => {
        pf.age += dt
        const k = pf.age / 0.55
        const sc = k < 1 ? Math.sin(k * Math.PI) * 0.9 : 0
        dummy.position.set(pf.x, p.y + 0.12 + k * 0.35, pf.z)
        dummy.scale.setScalar(sc)
        dummy.updateMatrix()
        puffs.current!.setMatrixAt(i, dummy.matrix)
      })
      puffs.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <>
      <group ref={root}>
        <group ref={body}>
          {/* Körper */}
          <mesh material={toon(TOP)} position-y={0.52} scale={[1, 1.0, 0.94]} castShadow>
            <sphereGeometry args={[0.39, 20, 14]} />
          </mesh>
          {/* Kopf: groß und rund, dreht sich beim Umschauen */}
          <group ref={head} position-y={0.95} scale={1.14}>
            {/* Kopf */}
            <mesh material={toon(SKIN)} position-y={0.37} castShadow>
              <sphereGeometry args={[0.5, 24, 18]} />
            </mesh>
            {/* Haare: Kappe, Pony, Dutt */}
            <mesh material={toon(HAIR)} position={[0, 0.55, -0.1]} scale={[1.08, 0.86, 1.05]} castShadow>
              <sphereGeometry args={[0.5, 22, 16]} />
            </mesh>
            <mesh material={toon(HAIR)} position={[-0.17, 0.67, 0.3]} rotation-z={0.5} scale={[1.3, 0.55, 0.7]}>
              <sphereGeometry args={[0.2, 12, 10]} />
            </mesh>
            <mesh material={toon(HAIR)} position={[0.15, 0.69, 0.3]} rotation-z={-0.4} scale={[1.1, 0.5, 0.7]}>
              <sphereGeometry args={[0.18, 12, 10]} />
            </mesh>
            <mesh material={toon(HAIR)} position={[0, 1.00, -0.12]} castShadow>
              <sphereGeometry args={[0.2, 14, 12]} />
            </mesh>
            <mesh material={toon(PALETTE.gold)} position={[0, 0.87, -0.1]} rotation-x={0.3}>
              <torusGeometry args={[0.13, 0.04, 6, 14]} />
            </mesh>
            {/* Gesicht */}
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
            {[-0.29, 0.29].map((x) => (
              <mesh key={x} material={toon('#ff9aa8')} position={[x, 0.22, 0.39]} scale={[1, 0.6, 0.4]}>
                <sphereGeometry args={[0.08, 10, 8]} />
              </mesh>
            ))}
            <mesh material={toon('#c0574a')} position={[0, 0.18, 0.48]} rotation-x={Math.PI / 2} scale={[1, 1, 0.6]}>
              <torusGeometry args={[0.045, 0.014, 6, 10, Math.PI]} />
            </mesh>
</group>
          {/* Arme */}
          <mesh ref={armL} material={toon(TOP)} position={[-0.42, 0.68, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.22, 4, 8]} />
          </mesh>
          <mesh ref={armR} material={toon(TOP)} position={[0.42, 0.68, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.22, 4, 8]} />
          </mesh>
          {/* Rucksack */}
          <RoundedBox args={[0.55, 0.6, 0.3]} radius={0.12} smoothness={3} position={[0, 0.68, -0.4]} material={toon(PALETTE.gold)} castShadow />
          <RoundedBox args={[0.5, 0.22, 0.12]} radius={0.06} smoothness={2} position={[0, 0.86, -0.56]} material={toon('#f0b52a')} />
        </group>
        {/* Füße */}
        <mesh ref={footL} material={toon('#7a5236')} position={[-0.17, 0.09, 0.05]} scale={[1, 0.6, 1.35]} castShadow>
          <sphereGeometry args={[0.14, 10, 8]} />
        </mesh>
        <mesh ref={footR} material={toon('#7a5236')} position={[0.17, 0.09, 0.05]} scale={[1, 0.6, 1.35]} castShadow>
          <sphereGeometry args={[0.14, 10, 8]} />
        </mesh>
      </group>
      <instancedMesh ref={puffs} args={[puffGeo, toon('#ffffff', { transparent: true, opacity: 0.8 }), PUFFS]} frustumCulled={false} />
    </>
  )
}

