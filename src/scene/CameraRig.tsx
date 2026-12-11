import { useFrame, useThree } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { CAMERA } from '../config'
import { curveUniforms } from '../materials/curve'
import { useGame } from '../store/game'
import { START_YAW, stationById } from '../world/layout'
import { runtime } from '../world/runtime'

function wrap(a: number) {
  while (a > Math.PI) a -= Math.PI * 2
  while (a < -Math.PI) a += Math.PI * 2
  return a
}

const look = new THREE.Vector3()
const focus = new THREE.Vector3()

/**
 * Verfolger-Kamera von schräg hinten. Dreht sich langsam in Laufrichtung,
 * aber nicht, wenn man auf die Kamera zuläuft. Aktualisiert die Rolling-Log-Biegung.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const st = useRef({ dist: 10.5, height: 4.4, lookH: 2.4, focusMix: 0, init: false, introFrom: 0, baseY: 0 })

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = clock.elapsedTime
    const s = st.current
    const game = useGame.getState()
    const p = runtime.player
    const reduced = game.settings.reducedMotion

    if (!s.init) {
      runtime.camYaw = Math.PI // Titelbild: schaut von Süden aufs Haus
      s.init = true
    }

    // ---------------- Blickrichtung
    if (game.phase === 'title') {
      runtime.camYaw = Math.PI + Math.sin(t * 0.25) * 0.08
    } else if (runtime.introUntil === 0) {
      runtime.introUntil = t + (reduced ? 0.01 : 2.2)
      s.introFrom = runtime.camYaw
    } else if (t < runtime.introUntil) {
      const k = 1 - (runtime.introUntil - t) / 2.2
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
      runtime.camYaw = s.introFrom + wrap(START_YAW - s.introFrom) * e
    } else if (game.dialog) {
      // Sprechblase: Kamera schwenkt etwas zur Seite, damit Figur und Wahrzeichen gut zu sehen sind
      const sta = stationById.get(game.dialog.stationId)
      if (sta) {
        const toSta = Math.atan2(sta.x - p.x, sta.z - p.z)
        const side = wrap(runtime.camYaw - toSta) >= 0 ? 0.5 : -0.5
        runtime.camYaw += wrap(toSta + side - runtime.camYaw) * (1 - Math.exp(-2.5 * dt))
      }
    } else if (runtime.speed > 0.4) {
      const diff = wrap(runtime.playerYaw - runtime.camYaw)
      const follow = CAMERA.yawFollow * THREE.MathUtils.clamp(Math.cos(diff) + 0.35, 0, 1)
      runtime.camYaw += diff * (1 - Math.exp(-follow * dt))
    }

    // ---------------- Abstand: Titel → Spiel → Sprechblase
    const dialogOpen = !!game.dialog
    s.focusMix = THREE.MathUtils.damp(s.focusMix, dialogOpen ? 1 : 0, 3, dt)
    const playing = game.phase === 'play'
    const focusSta = game.dialog ? stationById.get(game.dialog.stationId) : null
    const fDist = Math.max(CAMERA.focusDistance, (focusSta?.height ?? 0) * 1.15)
    const fHeight = Math.max(CAMERA.focusHeight, (focusSta?.height ?? 0) * 0.5)
    const targetDist = playing ? THREE.MathUtils.lerp(CAMERA.distance, fDist, s.focusMix) : 10.5
    const targetH = playing ? THREE.MathUtils.lerp(CAMERA.height, fHeight, s.focusMix) : 4.4
    const targetLook = playing ? CAMERA.lookHeight : 2.4
    s.dist = THREE.MathUtils.damp(s.dist, targetDist, 2.2, dt)
    s.height = THREE.MathUtils.damp(s.height, targetH, 2.2, dt)
    s.lookH = THREE.MathUtils.damp(s.lookH, targetLook, 2.2, dt)

    const fx = Math.sin(runtime.camYaw)
    const fz = Math.cos(runtime.camYaw)
    s.baseY = THREE.MathUtils.damp(s.baseY, p.y, 3, dt)
    camera.position.set(p.x - fx * s.dist, s.baseY + s.height, p.z - fz * s.dist)
    look.set(p.x + fx * CAMERA.lookAhead, s.baseY + s.lookH, p.z + fz * CAMERA.lookAhead)
    // bei offener Sprechblase etwas zur Station hin schauen
    const sta = game.dialog ? stationById.get(game.dialog.stationId) : null
    if (sta) {
      focus.set(sta.x, sta.height * 0.45, sta.z)
      look.lerp(focus, 0.45 * s.focusMix)
    }
    camera.lookAt(look)

    // ---------------- Rolling Log
    curveUniforms.uCurveOrigin.value.set(camera.position.x, camera.position.z)
    curveUniforms.uCurveDir.value.set(fx, fz)
    curveUniforms.uCurveStart.value = s.dist - 1
    curveUniforms.uTime.value = t
    runtime.time = t
  })
  return null
}
