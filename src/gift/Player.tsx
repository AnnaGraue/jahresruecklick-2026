import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { sparkle, step } from '../audio/sound'
import { toon } from '../materials/toon'
import { collectHeart, interact, interactables } from './actions'
import { PLAYER } from './config'
import { Figure, makePose } from './Figure'
import { cancelLine, line } from './fishing'
import { collectShell, shellsLeft } from './inventory'
import { runtime } from './runtime'
import { spiel } from './story'
import { busy, isUnlocked, useGift } from './store'
import { heartSpots, heightAt, resolvePosition } from './world'

const PUFFS = 10

export function angleDamp(from: number, to: number, lambda: number, dt: number) {
  let d = to - from
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return from + d * (1 - Math.exp(-lambda * dt))
}

/** Clemens' Figur: läuft per Antippen oder mit dem Daumen, sammelt Herzen, meldet, was in der Nähe ist. */
export function Player() {
  const pose = useMemo(makePose, [])
  const puffs = useRef<THREE.InstancedMesh>(null)
  const st = useRef({ stuck: 0, pageKey: '', pageAt: 0, shellAt: 0, lastNear: null as string | null, puff: Array.from({ length: PUFFS }, () => ({ x: 0, z: 0, age: 9 })), puffIdx: 0 })
  const puffGeo = useMemo(() => new THREE.IcosahedronGeometry(0.18, 0), [])
  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const s = st.current
    const game = useGift.getState()
    const p = runtime.player
    const blocked = busy(game)
    const now = performance.now()
    if (runtime.act && now > runtime.act.until) runtime.act = null
    const acting = !!runtime.act || line.phase === 'wurf' || line.phase === 'zug'

    // ---------------------------------------------------- Bewegung
    let desiredYaw = runtime.playerYaw
    let speedTarget = 0
    const joy = runtime.joy
    // wer losläuft, holt die Angel ein
    if (line.phase !== 'aus' && !acting && ((joy.active && Math.hypot(joy.x, joy.y) > 0.18) || runtime.target)) cancelLine()
    if (acting || line.phase !== 'aus') {
      runtime.target = null
      runtime.pending = null
      const f = line.phase !== 'aus' ? line : runtime.faceTo
      if (f) desiredYaw = Math.atan2(f.x - p.x, f.z - p.z)
    } else if (blocked) {
      runtime.target = null
      runtime.pending = null
      if (game.dialog && runtime.focus) desiredYaw = Math.atan2(runtime.focus.x - p.x, runtime.focus.z - p.z)
    } else if (joy.active && Math.hypot(joy.x, joy.y) > 0.18) {
      runtime.target = null
      runtime.pending = null
      const len = Math.min(1, Math.hypot(joy.x, joy.y))
      const fx = Math.sin(runtime.camYaw)
      const fz = Math.cos(runtime.camYaw)
      const wx = fx * joy.y - fz * joy.x
      const wz = fz * joy.y + fx * joy.x
      desiredYaw = Math.atan2(wx, wz)
      speedTarget = PLAYER.speed * Math.max(0.45, len)
    } else if (runtime.target) {
      const tx = runtime.target.x - p.x
      const tz = runtime.target.z - p.z
      const d = Math.hypot(tx, tz)
      const pending = runtime.pending ? interactables().find((i) => i.id === runtime.pending) : null
      const arrived = pending && Math.hypot(pending.x - p.x, pending.z - p.z) - pending.r < 1.7
      if (d < 0.14 || arrived) {
        runtime.target = null
        if (pending) {
          runtime.pending = null
          interact(pending.id)
        }
      } else {
        speedTarget = Math.min(PLAYER.speed, d * 3 + 1)
        desiredYaw = Math.atan2(tx, tz)
      }
    }
    runtime.speed = THREE.MathUtils.damp(runtime.speed, speedTarget, speedTarget > runtime.speed ? 9 : 14, dt)
    runtime.playerYaw = angleDamp(runtime.playerYaw, desiredYaw, 11, dt)

    if (runtime.speed > 0.01 && speedTarget > 0) {
      const bx = p.x
      const bz = p.z
      p.x += Math.sin(runtime.playerYaw) * runtime.speed * dt
      p.z += Math.cos(runtime.playerYaw) * runtime.speed * dt
      resolvePosition(p, PLAYER.radius, isUnlocked)
      // feststecken beim Antippen? dann anhalten statt zappeln
      if (runtime.target) {
        const moved = Math.hypot(p.x - bx, p.z - bz)
        s.stuck = moved < runtime.speed * dt * 0.25 ? s.stuck + dt : 0
        if (s.stuck > 0.4) {
          const pend = runtime.pending
          runtime.target = null
          runtime.pending = null
          s.stuck = 0
          if (pend) {
            const it = interactables().find((i) => i.id === pend)
            if (it && Math.hypot(it.x - p.x, it.z - p.z) - it.r < PLAYER.interact + 0.6) interact(pend)
          }
        }
      }
    }
    p.y = THREE.MathUtils.damp(p.y, heightAt(p.x, p.z), 14, dt)

    // ---------------------------------------------------- was ist in der Nähe?
    let nearest: string | null = null
    if (!blocked) {
      let best = Infinity
      for (const it of interactables()) {
        const d = Math.hypot(it.x - p.x, it.z - p.z) - it.r
        if (d < PLAYER.interact && d < best) {
          best = d
          nearest = it.id
        }
      }
      if (game.scene === 'island') {
        for (const h of heartSpots) {
          if (!game.hearts.includes(h.id) && Math.hypot(h.x - p.x, h.z - p.z) < 1.25) collectHeart(h.id)
        }
        // Muscheln am Strand (nur prüfen, wenn er dort ist)
        if (Math.hypot(p.x, p.z) > 40.5 && now > s.shellAt) {
          s.shellAt = now + 150
          for (const m of shellsLeft()) if (Math.hypot(m.x - p.x, m.z - p.z) < 0.95) collectShell(m.id)
        }
      }
    }
    if (nearest !== s.lastNear) {
      if (nearest) sparkle()
      s.lastNear = nearest
    }
    game.setNear(nearest)

    // ---------------------------------------------------- Figur & Staubwölkchen
    pose.x = p.x
    pose.y = p.y
    pose.z = p.z
    pose.yaw = runtime.playerYaw
    pose.speed = runtime.speed
    const page = game.dialog?.pages[game.dialog.index]
    const key = page ? game.dialog!.index + page.text : ''
    if (key !== s.pageKey) {
      s.pageKey = key
      s.pageAt = now
    }
    pose.emote = page && page.wer === 'clemens' ? (page.gefuehl ?? null) : null
    pose.talk = !!page && page.wer === 'clemens' && now - s.pageAt < page.text.length * 25 + 200
    pose.tool = game.scene === 'island' ? game.tool : null
    pose.act = runtime.act?.kind ?? (line.phase === 'zug' ? 'ziehen' : line.phase === 'warten' || line.phase === 'biss' || line.phase === 'wurf' ? 'halten' : null)
    const a = runtime.anna
    pose.lookAt = game.scene === 'island' && Math.hypot(a.x - p.x, a.z - p.z) < 7 ? a : null
    runtime.tip.copy(pose.tip)
    if (puffs.current) {
      s.puff.forEach((pf, i) => {
        pf.age += dt
        const k = pf.age / 0.55
        dummy.position.set(pf.x, p.y + 0.12 + k * 0.35, pf.z)
        dummy.scale.setScalar(k < 1 ? Math.sin(k * Math.PI) * 0.9 : 0)
        dummy.updateMatrix()
        puffs.current!.setMatrixAt(i, dummy.matrix)
      })
      puffs.current.instanceMatrix.needsUpdate = true
    }
  })

  const onStep = () => {
    const s = st.current
    const p = runtime.player
    step(false)
    const pf = s.puff[s.puffIdx++ % PUFFS]
    pf.x = p.x - Math.sin(runtime.playerYaw) * 0.3 + (Math.random() - 0.5) * 0.3
    pf.z = p.z - Math.cos(runtime.playerYaw) * 0.3 + (Math.random() - 0.5) * 0.3
    pf.age = 0
  }

  return (
    <>
      <Figure look={spiel.spieler.look} pose={pose} onStep={onStep} />
      <instancedMesh ref={puffs} args={[puffGeo, toon('#ffffff', { transparent: true, opacity: 0.8 }), PUFFS]} frustumCulled={false} />
    </>
  )
}
