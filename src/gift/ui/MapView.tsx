import { useEffect, useRef } from 'react'
import { pop } from '../../audio/sound'
import { missionTarget } from '../actions'
import { G } from '../config'
import { runtime } from '../runtime'
import { spiel } from '../story'
import { currentChapter, useGift } from '../store'
import { route, sites, type Vec } from '../world'

const C = { sea: '#69c3ee', sand: '#f5e3b3', grass: '#9bd873', path: '#f6e7bd', wood: '#c98b4a', coral: '#ff4f6d', gold: '#ffd23f', text: '#6b5434', cream: '#fff8e4', blue: '#3b8fe3' }

function heart(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  g.beginPath()
  g.moveTo(x, y + s * 0.9)
  g.bezierCurveTo(x - s * 0.3, y + s * 0.6, x - s, y + s * 0.2, x - s, y - s * 0.3)
  g.bezierCurveTo(x - s, y - s * 0.8, x - s * 0.2, y - s * 0.9, x, y - s * 0.35)
  g.bezierCurveTo(x + s * 0.2, y - s * 0.9, x + s, y - s * 0.8, x + s, y - s * 0.3)
  g.bezierCurveTo(x + s, y + s * 0.2, x + s * 0.3, y + s * 0.6, x, y + s * 0.9)
  g.fill()
}

/** Zeichnet die Insel von oben (Norden oben). Dieselbe Funktion für kleine und große Karte. */
export function drawMap(g: CanvasRenderingContext2D, size: number, big: boolean, t: number) {
  const game = useGift.getState()
  const k = (size / 2 - (big ? 10 : 3)) / (G.radius + (big ? 13 : 9))
  const cx = size / 2
  const cy = size / 2 - (big ? 6 : 2) * k
  const X = (v: Vec) => cx + v.x * k
  const Y = (v: Vec) => cy + v.z * k
  g.clearRect(0, 0, size, size)
  g.save()
  if (!big) {
    g.beginPath()
    g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
    g.clip()
  }
  g.fillStyle = C.sea
  g.fillRect(0, 0, size, size)
  g.fillStyle = C.sand
  g.beginPath()
  g.arc(cx, cy, (G.radius + 2.5) * k, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = C.grass
  g.beginPath()
  g.arc(cx, cy, G.radius * k, 0, Math.PI * 2)
  g.fill()

  // Wege
  g.strokeStyle = C.path
  g.lineCap = 'round'
  g.lineWidth = Math.max(2.5, G.pathHalf * 2 * k)
  g.beginPath()
  g.arc(cx, cy, G.ring * k, 0, Math.PI * 2)
  g.moveTo(cx, cy + G.plaza * k)
  g.lineTo(cx, cy + G.radius * k)
  for (const s of sites) {
    g.moveTo(cx + (s.stand.x * G.ring * k) / (G.siteR - 4.6), cy + (s.stand.z * G.ring * k) / (G.siteR - 4.6))
    g.lineTo(X(s.stand), Y(s.stand))
  }
  g.stroke()
  g.fillStyle = C.path
  g.beginPath()
  g.arc(cx, cy, G.plaza * k, 0, Math.PI * 2)
  g.fill()
  // Steg
  g.strokeStyle = C.wood
  g.lineWidth = Math.max(2.5, 2.6 * k)
  g.lineCap = 'butt'
  g.beginPath()
  g.moveTo(cx, cy + (G.radius - 1) * k)
  g.lineTo(cx, cy + (G.radius + G.dockLen) * k)
  g.stroke()

  // Weg zum Ziel
  const target = missionTarget()
  if (target) {
    g.strokeStyle = C.coral
    g.lineWidth = big ? 3 : 2
    g.lineCap = 'round'
    g.setLineDash(big ? [1, 8] : [1, 5])
    g.lineDashOffset = -t * 10
    g.beginPath()
    g.moveTo(X(runtime.player), Y(runtime.player))
    for (const p of route(runtime.player, target)) g.lineTo(X(p), Y(p))
    g.stroke()
    g.setLineDash([])
  }

  // Zuhause
  const hs = big ? 9 : 5.5
  g.fillStyle = '#fbeed3'
  g.fillRect(cx - hs * 0.8, cy - hs * 0.2, hs * 1.6, hs * 1.1)
  g.fillStyle = '#e8564a'
  g.beginPath()
  g.moveTo(cx - hs * 1.15, cy - hs * 0.15)
  g.lineTo(cx, cy - hs * 1.2)
  g.lineTo(cx + hs * 1.15, cy - hs * 0.15)
  g.closePath()
  g.fill()

  // Häuschen
  const next = currentChapter(game)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  for (const s of sites) {
    const open = game.done.includes(s.id)
    const x = X(s)
    const y = Y(s)
    const r = big ? 11 : 6
    if (next?.id === s.id && game.stage === 'weg') {
      g.strokeStyle = C.gold
      g.lineWidth = big ? 4 : 3
      g.beginPath()
      g.arc(x, y, r + 3 + Math.sin(t * 4) * 2, 0, Math.PI * 2)
      g.stroke()
    }
    g.fillStyle = open ? C.cream : '#d8d2c2'
    g.strokeStyle = open ? C.coral : '#b9b1a0'
    g.lineWidth = big ? 2.5 : 1.5
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    if (open) {
      g.fillStyle = C.coral
      heart(g, x, y, r * 0.52)
    } else {
      g.fillStyle = '#8f8778'
      g.font = `700 ${big ? 14 : 9}px Fredoka, sans-serif`
      g.fillText('?', x, y + 0.5)
    }
    if (big && open) {
      g.font = '700 11px Nunito, sans-serif'
      g.fillStyle = C.text
      const below = s.z >= 0
      g.fillText(s.chapter.titel, Math.min(size - 50, Math.max(50, x)), y + (below ? 20 : -20))
    }
  }

  // Anna
  if (game.scene === 'island' || big) {
    const a = runtime.anna
    g.fillStyle = '#ffffff'
    g.beginPath()
    g.arc(X(a), Y(a), big ? 7 : 4.6, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = C.coral
    g.beginPath()
    g.arc(X(a), Y(a), big ? 5 : 3.2, 0, Math.PI * 2)
    g.fill()
    if (big) {
      g.font = '800 11px Nunito, sans-serif'
      g.fillStyle = C.coral
      g.fillText(spiel.anna.name, X(a), Y(a) - 14)
    }
  }
  // er selbst: Pfeil in Blickrichtung
  const p = game.scene === 'home' ? { x: 0, z: 1.5 } : runtime.player
  const yaw = game.scene === 'home' ? 0 : runtime.playerYaw
  g.save()
  g.translate(X(p), Y(p))
  g.rotate(Math.atan2(Math.sin(yaw), -Math.cos(yaw)))
  const a = big ? 9 : 6
  g.fillStyle = '#ffffff'
  g.beginPath()
  g.moveTo(0, -a - 2.5)
  g.lineTo(a * 0.8 + 2, a * 0.75 + 2)
  g.lineTo(0, a * 0.3 + 1)
  g.lineTo(-a * 0.8 - 2, a * 0.75 + 2)
  g.closePath()
  g.fill()
  g.fillStyle = C.blue
  g.beginPath()
  g.moveTo(0, -a)
  g.lineTo(a * 0.8, a * 0.75)
  g.lineTo(0, a * 0.3)
  g.lineTo(-a * 0.8, a * 0.75)
  g.closePath()
  g.fill()
  g.restore()
  g.restore()
}

function useMapCanvas(size: number, big: boolean, fps: number) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    c.width = size * dpr
    c.height = size * dpr
    const g = c.getContext('2d')
    if (!g) return
    let raf = 0
    let last = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (now - last < 1000 / fps) return
      last = now
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawMap(g, size, big, now / 1000)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [size, big, fps])
  return ref
}

/** Kleine runde Karte oben rechts; antippen öffnet die große */
export function MiniMap() {
  const ref = useMapCanvas(96, false, 12)
  return (
    <button
      className="minimap"
      aria-label="Karte öffnen"
      onClick={() => {
        pop(1.2)
        useGift.getState().markHint('karte')
        useGift.setState({ mapOpen: true })
      }}
    >
      <canvas ref={ref} style={{ width: 96, height: 96 }} />
    </button>
  )
}

export function BigMap() {
  const open = useGift((s) => s.mapOpen)
  if (!open) return null
  return <BigMapSheet />
}

function BigMapSheet() {
  const size = Math.min(340, typeof window !== 'undefined' ? window.innerWidth - 48 : 340)
  const ref = useMapCanvas(size, true, 30)
  const done = useGift((s) => s.done.length)
  const close = () => {
    pop(0.9)
    useGift.setState({ mapOpen: false })
  }
  return (
    <div className="sheet-layer map-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet map-sheet">
        <div className="nameplate">{spiel.titel}</div>
        <canvas ref={ref} className="map-canvas" style={{ width: size, height: size }} />
        <div className="map-legend">
          <span>
            <i className="dot me" /> Du
          </span>
          <span>
            <i className="dot anna" /> {spiel.anna.name}
          </span>
          <span>
            <i className="dot open" /> {done} von {sites.length} Erinnerungen
          </span>
        </div>
        <button className="sheet-close" onClick={close}>
          Zurück
        </button>
      </div>
    </div>
  )
}
