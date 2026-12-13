import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { G } from './config'
import { Figure, makePose } from './Figure'
import { angleDamp } from './Player'
import { runtime } from './runtime'
import { spiel } from './story'
import { currentChapter, isUnlocked, useGift } from './store'
import { DOCK_MEET, PLAZA_SPOT, coastR, dist, heightAt, inlandD, landSd, polar, resolvePosition, route, siteById, sites, TAU, type Vec } from './world'

const SPEED = 4.4

/** Wo Anna beim Laden steht – passend zum Stand der Geschichte */
function startSpot(): Vec {
  const s = useGift.getState()
  if (s.stage === 'intro') return DOCK_MEET
  const ch = currentChapter(s)
  if (s.stage === 'weg' && ch) return siteById.get(ch.id)!.wait
  const last = s.done[s.done.length - 1]
  return last ? siteById.get(last)!.wait : PLAZA_SPOT
}

/** Ein hübscher Platz zum Hinschlendern */
function wanderSpot(): Vec {
  const open = sites.filter((s) => isUnlocked(s.id))
  const r = Math.random()
  if (open.length && r < 0.4) return open[Math.floor(Math.random() * open.length)].wait
  if (r < 0.6) return { x: PLAZA_SPOT.x + (Math.random() - 0.5) * 6, z: PLAZA_SPOT.z + Math.random() * 2 }
  if (r < 0.8) return polar(Math.random() * TAU, G.ring + (Math.random() - 0.5) * 2)
  // ans Wasser, aufs Meer schauen (nicht in die Flussmündung)
  for (let i = 0; i < 8; i++) {
    const phi = Math.random() * TAU
    const p = polar(phi, coastR(phi) + G.walk - 1.5)
    if (inlandD(p.x, p.z) > 7) return p
  }
  return polar(0.6, G.ring)
}

/**
 * Anna läuft selbstständig über die Insel: wartet am Steg, geht bei einer Mission voraus,
 * schlendert sonst herum. Kommt Clemens näher, bleibt sie stehen, dreht sich um und winkt.
 */
export function Anna() {
  const pose = useMemo(makePose, [])
  const st = useRef({ pageKey: '', pageAt: 0, init: false, x: 0, z: 0, y: 0, yaw: 0, speed: 0, path: [] as Vec[], goalKey: '', pause: 2, waveUntil: 0, wasNear: false })

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = clock.elapsedTime
    const s = st.current
    const game = useGift.getState()
    if (!s.init) {
      const p = startSpot()
      s.x = p.x
      s.z = p.z
      s.yaw = Math.atan2(runtime.player.x - p.x, runtime.player.z - p.z)
      s.init = true
    }
    const here = { x: s.x, z: s.z }
    const playerDist = dist(here, runtime.player)
    const inDialog = !!game.dialog || !!game.unlock || !!game.photos || !!game.reward
    const island = game.scene === 'island'

    // ---------------------------------------------------- Ziel wählen
    let goal: Vec | null = null
    let goalKey = ''
    let leading = false
    const ch = currentChapter(game)
    if (game.stage === 'intro') {
      goal = DOCK_MEET
      goalKey = 'steg'
    } else if (game.stage === 'weg' && ch) {
      goal = siteById.get(ch.id)!.wait
      goalKey = 'ort:' + ch.id
      leading = true
    } else if (game.stage === 'frei') {
      goalKey = s.goalKey.startsWith('bummel') ? s.goalKey : ''
    } else {
      goalKey = 'warten'
    }
    if (game.stage === 'frei' && !inDialog) {
      // schlendern: am Ziel eine Weile bleiben, dann weiter
      if (!s.path.length) {
        s.pause -= dt
        if (s.pause <= 0 && playerDist > 5) {
          goal = wanderSpot()
          goalKey = 'bummel' + t.toFixed(1)
          s.pause = 5 + Math.random() * 6
        }
      }
    }
    if (goal && goalKey !== s.goalKey) {
      s.path = dist(here, goal) > 0.6 ? route(here, goal) : []
      s.goalKey = goalKey
    } else if (!goal && goalKey !== s.goalKey && !goalKey.startsWith('bummel')) {
      s.goalKey = goalKey
      s.path = []
    }

    // ---------------------------------------------------- laufen
    // Kommt er nah, bleibt sie stehen – außer sie geht gerade voraus
    const stopForHim = playerDist < 3.4 && !leading
    let speedTarget = 0
    let desiredYaw = s.yaw
    if (island && s.path.length && !inDialog && !stopForHim) {
      const next = s.path[0]
      const dx = next.x - s.x
      const dz = next.z - s.z
      const d = Math.hypot(dx, dz)
      if (d < 0.35) s.path.shift()
      else {
        // beim Vorausgehen nicht davonlaufen: wartet, wenn er weit zurückfällt
        const waitUp = leading && playerDist > 17 && dist(runtime.player, s.path[s.path.length - 1]) > dist(here, s.path[s.path.length - 1])
        if (!waitUp) {
          speedTarget = Math.min(SPEED, d * 3 + 1)
          desiredYaw = Math.atan2(dx, dz)
        } else desiredYaw = Math.atan2(runtime.player.x - s.x, runtime.player.z - s.z)
      }
    }
    const arrived = !s.path.length
    if (speedTarget === 0 && (inDialog || playerDist < 7)) {
      desiredYaw = Math.atan2(runtime.player.x - s.x, runtime.player.z - s.z)
    } else if (speedTarget === 0 && arrived && landSd(s.x, s.z) > G.walk - 3) {
      desiredYaw = Math.atan2(s.x, s.z) // aufs Meer schauen
    }
    s.speed = THREE.MathUtils.damp(s.speed, speedTarget, speedTarget > s.speed ? 8 : 14, dt)
    s.yaw = angleDamp(s.yaw, desiredYaw, 9, dt)
    if (s.speed > 0.01 && speedTarget > 0) {
      const pos = { x: s.x + Math.sin(s.yaw) * s.speed * dt, z: s.z + Math.cos(s.yaw) * s.speed * dt }
      resolvePosition(pos, 0.4, isUnlocked)
      s.x = pos.x
      s.z = pos.z
    }
    s.y = THREE.MathUtils.damp(s.y, heightAt(s.x, s.z), 14, dt)

    // ---------------------------------------------------- winken, wenn er kommt
    const near = playerDist < 8
    if (near && !s.wasNear && s.speed < 0.5 && !inDialog) s.waveUntil = t + 1.6
    s.wasNear = near
    // am Missionsziel winkt sie immer wieder, bis er da ist
    if (leading && arrived && playerDist > 3.5 && playerDist < 22 && t > s.waveUntil + 2.2) s.waveUntil = t + 1.4

    // Titelbild: sie winkt schon mal
    if (game.phase === 'title' && t > s.waveUntil + 1.6) s.waveUntil = t + 1.8

    runtime.anna.x = s.x
    runtime.anna.z = s.z
    runtime.anna.yaw = s.yaw
    runtime.anna.moving = s.speed > 0.3
    runtime.anna.arrived = arrived

    const page = game.dialog?.pages[game.dialog.index]
    pose.visible = island
    pose.x = s.x
    pose.y = s.y
    pose.z = s.z
    pose.yaw = s.yaw
    pose.speed = s.speed
    pose.wave = t < s.waveUntil && !inDialog
    const now = performance.now()
    const key = page ? game.dialog!.index + page.text : ''
    if (key !== s.pageKey) {
      s.pageKey = key
      s.pageAt = now
    }
    const mine = !!page && page.wer === 'anna' && !!runtime.focus && dist(runtime.focus, here) < 1
    pose.emote = mine ? (page.gefuehl ?? null) : null
    pose.talk = mine && now - s.pageAt < page.text.length * 25 + 200
    pose.lookAt = playerDist < 9 ? runtime.player : null
  })

  return <Figure look={spiel.anna.look} pose={pose} />
}
