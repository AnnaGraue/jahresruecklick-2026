import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { CURVE } from '../config'
import { curveUniforms } from '../materials/curve'
import { CAM, HOME } from './config'
import { runtime } from './runtime'
import { isUnlocked, useGift } from './store'
import { DOCK_MEET, DOCK_START, islandColliders } from './world'

function wrap(a: number) {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

const look = new THREE.Vector3()
const focus = new THREE.Vector3()
const pos = new THREE.Vector3()
const titlePos = new THREE.Vector3()
const titleLook = new THREE.Vector3()
const dir = new THREE.Vector2()

/**
 * Verfolger-Kamera. Dreht sich sanft in Laufrichtung, lässt sich unten mit den Pfeiltasten
 * drehen und zoomen, hebt sich über Häuser, die im Weg stehen, und rückt bei Gesprächen
 * und beim Freischalten näher. Im Haus steht sie fest wie in einem Puppenhaus.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const st = useRef({ introK: 0, dist: 9, height: 3.6, lookH: 1.8, focusMix: 0, lift: 0, pull: 1, baseY: 0, wasHome: false, recenterTo: null as number | null })

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = clock.elapsedTime
    const s = st.current
    const game = useGift.getState()
    const p = runtime.player
    runtime.time = t
    curveUniforms.uTime.value = t

    // ---------------- im Haus: feste Kamera, keine Biegung
    if (game.scene === 'home') {
      curveUniforms.uCurve.value = 0
      const tx = HOME.x + (p.x - HOME.x) * 0.3
      if (!s.wasHome) camera.position.set(tx, 10.5, HOME.z + 15.5)
      s.wasHome = true
      camera.position.x = THREE.MathUtils.damp(camera.position.x, tx, 4, dt)
      camera.position.y = 10.5
      camera.position.z = HOME.z + 15.5
      camera.lookAt(camera.position.x, 2.3, HOME.z - 1)
      runtime.camYaw = Math.PI
      return
    }
    curveUniforms.uCurve.value = CURVE.strength
    const snap = s.wasHome
    s.wasHome = false

    // ---------------- Blickrichtung
    const cine = runtime.cine && t < runtime.cine.until ? runtime.cine : null
    if (!cine) runtime.cine = null
    if (game.phase === 'title') {
      runtime.camYaw = Math.PI
    } else if (cine) {
      const to = Math.atan2(cine.x - p.x, cine.z - p.z)
      runtime.camYaw += wrap(to + Math.sin((cine.until - t) * 0.9) * 0.5 - runtime.camYaw) * (1 - Math.exp(-2.2 * dt))
    } else if (game.dialog && runtime.focus) {
      // Sprechblase: etwas zur Seite schwenken, damit beide gut zu sehen sind
      const to = Math.atan2(runtime.focus.x - p.x, runtime.focus.z - p.z)
      const side = wrap(runtime.camYaw - to) >= 0 ? 0.55 : -0.55
      runtime.camYaw += wrap(to + side - runtime.camYaw) * (1 - Math.exp(-2.5 * dt))
    } else {
      if (runtime.camTurn !== 0) {
        runtime.camYaw += runtime.camTurn * CAM.turnSpeed * dt
        runtime.manualUntil = t + CAM.manualHold
        s.recenterTo = null
      }
      if (runtime.recenter) {
        runtime.recenter = false
        s.recenterTo = runtime.playerYaw
        runtime.manualUntil = 0
      }
      if (s.recenterTo !== null) {
        const d = wrap(s.recenterTo - runtime.camYaw)
        runtime.camYaw += d * (1 - Math.exp(-7 * dt))
        if (Math.abs(d) < 0.02) s.recenterTo = null
      } else if (game.settings.autoCam && runtime.speed > 0.4 && t > runtime.manualUntil) {
        // immer hinter ihn schwenken – auch wenn er auf die Kamera zuläuft, dann nur gemächlicher
        const diff = wrap(runtime.playerYaw - runtime.camYaw)
        const want = diff * (1 - Math.exp(-CAM.yawFollow * dt))
        const max = CAM.yawFollowMax * dt * (0.7 + 0.3 * Math.max(0, Math.cos(diff)))
        runtime.camYaw += THREE.MathUtils.clamp(want, -max, max)
      }
    }
    runtime.camYaw = wrap(runtime.camYaw)

    // ---------------- Abstand und Höhe
    const zoom = CAM.zooms[runtime.zoom]
    const talking = !!game.dialog && !!runtime.focus
    s.focusMix = THREE.MathUtils.damp(s.focusMix, talking || cine ? 1 : 0, 3, dt)
    const f = cine ?? runtime.focus
    const fDist = Math.max(8.2, (f?.h ?? 0) * 1.5 + (cine ? 5 : 0))
    const fHeight = Math.max(4.4, (f?.h ?? 0) * 0.75)
    const targetDist = THREE.MathUtils.lerp(zoom.dist, Math.min(fDist, zoom.dist + 2), s.focusMix)
    const targetH = THREE.MathUtils.lerp(zoom.height, Math.min(fHeight, zoom.height + 1), s.focusMix)
    const targetLook: number = CAM.lookHeight
    const k = snap ? 1 : 1 - Math.exp(-2.4 * dt)
    s.dist += (targetDist - s.dist) * k
    s.height += (targetH - s.height) * k
    s.lookH += (targetLook - s.lookH) * k

    const fx = Math.sin(runtime.camYaw)
    const fz = Math.cos(runtime.camYaw)

    // ---------------- über Häuser heben, die zwischen Kamera und Figur stehen
    let needLift = 0
    let pull = 1
    let dodge = 0
    const cx = p.x - fx * s.dist
    const cz = p.z - fz * s.dist
    for (const c of islandColliders) {
      // schmale Dinge (Maibaum, Turm, Säulen) verdecken kaum: nur über breite Häuser heben
      if (!c.h || c.r < 1.2 || (c.site && !isUnlocked(c.site))) continue
      const u = ((c.x - p.x) * (cx - p.x) + (c.z - p.z) * (cz - p.z)) / (s.dist * s.dist)
      if (u < 0.06 || u > 1.05) continue
      const off = Math.hypot(c.x - (p.x + (cx - p.x) * u), c.z - (p.z + (cz - p.z) * u))
      const reach = c.r + 0.9
      if (off > reach) continue
      // Haus direkt an der Kamera (z. B. man steht am Strand davor): lieber näher ran als von oben aufs Dach
      const free = u * s.dist - Math.sqrt(Math.max(0, reach * reach - off * off)) - 0.4
      if (u > 0.5 && free >= 6.2) {
        pull = Math.min(pull, free / s.dist)
        continue
      }
      const soft = 1 - Math.max(0, off - c.r * 0.6) / (reach - c.r * 0.6)
      const need = 1.2 + (c.h + 0.6 - 1.2) / Math.min(1, u + 0.08) - s.height
      needLift = Math.max(needLift, Math.min(13, need) * soft)
      // hohes Haus direkt vor der Kamera: zusätzlich seitlich daran vorbeischauen
      if (need > 4.5) {
        const side = wrap(Math.atan2(cx - p.x, cz - p.z) - Math.atan2(c.x - p.x, c.z - p.z)) >= 0 ? 1 : -1
        const push = side * soft * Math.min(1, (need - 4.5) / 3)
        if (Math.abs(push) > Math.abs(dodge)) dodge = push
      }
    }
    if (dodge && !cine && game.phase !== 'title' && t > runtime.manualUntil) runtime.camYaw = wrap(runtime.camYaw + dodge * 2.4 * dt)
    s.lift = THREE.MathUtils.damp(s.lift, Math.max(0, needLift), needLift > s.lift ? 5 : 2, dt)
    if (snap) s.lift = Math.max(0, needLift)

    s.pull = snap ? pull : THREE.MathUtils.damp(s.pull, pull, pull < s.pull ? 6 : 2.2, dt)

    s.baseY = snap ? p.y : THREE.MathUtils.damp(s.baseY, p.y, 3, dt)
    pos.set(p.x - fx * s.dist * s.pull, s.baseY + s.height * (0.6 + 0.4 * s.pull) + s.lift, p.z - fz * s.dist * s.pull)
    look.set(p.x + fx * CAM.lookAhead, s.baseY + s.lookH, p.z + fz * CAM.lookAhead)
    if (f) {
      focus.set((f.x + p.x) / 2, f.h * 0.5, (f.z + p.z) / 2)
      if (cine) focus.set(cine.x, cine.h * 0.5, cine.z)
      look.lerp(focus, (cine ? 0.8 : 0.6) * s.focusMix)
    }
    // Titelbild: Blick von der Seite auf den Steg, Anna winkt. Beim Start schwenkt die Kamera hinter ihn.
    if (game.phase === 'title') s.introK = 0
    else if (s.introK < 1) s.introK = Math.min(1, s.introK + dt / (game.settings.reducedMotion ? 0.05 : 1.7))
    if (s.introK < 1) {
      const e = s.introK < 0.5 ? 4 * s.introK ** 3 : 1 - Math.pow(-2 * s.introK + 2, 3) / 2
      titlePos.set(DOCK_START.x + 1.9 + Math.sin(t * 0.3) * 0.3, 3.1, DOCK_START.z + 5.6)
      titleLook.set(0.25, 1.5, DOCK_MEET.z + 1.5)
      pos.lerpVectors(titlePos, pos, e)
      look.lerpVectors(titleLook, look, e)
    }
    camera.position.copy(pos)
    camera.lookAt(look)

    // ---------------- Rolling Log: Biegung beginnt kurz vor der Figur, in Blickrichtung
    dir.set(look.x - pos.x, look.z - pos.z)
    if (dir.lengthSq() < 1e-4) dir.set(fx, fz)
    dir.normalize()
    curveUniforms.uCurveOrigin.value.set(pos.x, pos.z)
    curveUniforms.uCurveDir.value.copy(dir)
    curveUniforms.uCurveStart.value = Math.max(3, (p.x - pos.x) * dir.x + (p.z - pos.z) * dir.y - 1)
  })
  return null
}
