import { useEffect, useRef } from 'react'
import { pop } from '../../audio/sound'
import { missionTarget } from '../actions'
import { G } from '../config'
import { runtime } from '../runtime'
import { allMemories, spiel } from '../story'
import { currentChapter, useGift } from '../store'
import { memorySpots, pavings, pieces, route, sites, type Vec } from '../world'

const C = { deep: '#4fb0e6', sea: '#69c3ee', sand: '#f5e3b3', grass: '#9bd873', path: '#f6e7bd', wood: '#c98b4a', coral: '#ff4f6d', gold: '#ffd23f', text: '#6b5434', cream: '#fff8e4', blue: '#3b8fe3' }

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
  g.fillStyle = C.deep
  g.fillRect(0, 0, size, size)
  // Badebucht rund um die Insel
  g.fillStyle = C.sea
  g.beginPath()
  g.arc(cx, cy, (G.radius + (big ? 10.5 : 7.5)) * k, 0, Math.PI * 2)
  g.fill()
  if (big) {
    g.strokeStyle = 'rgba(255,255,255,0.55)'
    g.lineWidth = 1.5
    for (let i = 0; i < 9; i++) {
      const a = i * 0.74 + 0.4
      const r = (G.radius + 6.5 + (i % 3) * 1.6) * k
      const wx = cx + Math.cos(a) * r
      const wy = cy + Math.sin(a) * r + Math.sin(t * 1.6 + i) * 1.2
      g.beginPath()
      g.moveTo(wx - 5, wy)
      g.quadraticCurveTo(wx - 2.5, wy - 3, wx, wy)
      g.quadraticCurveTo(wx + 2.5, wy + 3, wx + 5, wy)
      g.stroke()
    }
  }
  g.fillStyle = C.sand
  g.beginPath()
  g.arc(cx, cy, (G.radius + 2.5) * k, 0, Math.PI * 2)
  g.fill()
  g.fillStyle = C.grass
  g.beginPath()
  g.arc(cx, cy, G.radius * k, 0, Math.PI * 2)
  g.fill()

  // gepflasterte Plätze der Viertel
  g.fillStyle = '#eadfc2'
  for (const pv of pavings) {
    g.beginPath()
    g.ellipse(X(pv), Y(pv), pv.rx * k, pv.rz * k, -pv.rot, 0, Math.PI * 2)
    g.fill()
  }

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

  // Wahrzeichen und Boote der offenen Viertel
  if (big) {
    for (const pc of pieces) {
      if (!game.done.includes(pc.site.id)) continue
      const x = X(pc)
      const y = Y(pc)
      if (pc.kind.startsWith('segelboot')) {
        g.fillStyle = '#ffffff'
        g.beginPath()
        g.moveTo(x, y - 7)
        g.lineTo(x + 5, y + 2)
        g.lineTo(x - 1, y + 2)
        g.closePath()
        g.fill()
        g.fillStyle = C.wood
        g.fillRect(x - 4.5, y + 2.5, 9.5, 2.4)
      } else if (pc.kind === 'tannenbaum') {
        g.fillStyle = '#3f9a5c'
        g.beginPath()
        g.moveTo(x, y - 7)
        g.lineTo(x + 4.5, y + 3)
        g.lineTo(x - 4.5, y + 3)
        g.closePath()
        g.fill()
        g.fillStyle = C.gold
        g.beginPath()
        g.arc(x, y - 7, 1.6, 0, Math.PI * 2)
        g.fill()
      } else if (pc.kind.startsWith('marktstand')) {
        g.fillStyle = '#e8564a'
        g.fillRect(x - 4, y - 3, 8, 3.2)
        g.fillStyle = C.cream
        g.fillRect(x - 4, y + 0.2, 8, 2.6)
      } else if (pc.kind === 'fernsehturm' || pc.kind === 'wasserturm' || pc.kind === 'maibaum' || pc.kind === 'pavillon' || pc.kind === 'fontaene') {
        g.fillStyle = pc.kind === 'fontaene' ? '#bfe8fb' : pc.kind === 'maibaum' ? '#4d8fd1' : '#c9ced6'
        g.strokeStyle = '#8f8778'
        g.lineWidth = 1.2
        g.beginPath()
        g.arc(x, y, pc.kind === 'pavillon' ? 4.5 : 3.2, 0, Math.PI * 2)
        g.fill()
        g.stroke()
      }
    }
  }

  // Erinnerungen: golden, solange sie noch zu finden sind
  for (const m of memorySpots) {
    if (!game.done.includes(m.site.id)) continue
    const found = game.hearts.includes(m.key)
    if (!big && found) continue
    const at = m.inside ? m.site.door : m
    const x = X(at)
    const y = Y(at)
    if (found) {
      g.fillStyle = C.coral
      heart(g, x, y, 3.4)
    } else {
      const r = (big ? 4.6 : 2.8) + Math.sin(t * 4 + m.x) * 0.7
      g.fillStyle = '#ffffff'
      g.beginPath()
      g.arc(x, y, r + 1.4, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = C.gold
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
    }
  }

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
  // Ortsschilder: ganz oben und nach außen ins Wasser versetzt
  if (big) {
    for (const s of sites) {
      if (!game.done.includes(s.id)) continue
      const name = s.chapter.ort || s.chapter.titel
      g.font = '800 12px Nunito, sans-serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      const w = g.measureText(name).width + 16
      const d = Math.hypot(s.x, s.z) || 1
      const lx = Math.min(size - w / 2 - 4, Math.max(w / 2 + 4, X(s) + (s.x / d) * 30))
      const ly = Math.min(size - 14, Math.max(14, Y(s) + (s.z / d) * 30))
      g.fillStyle = C.cream
      g.strokeStyle = '#ff8a3d'
      g.lineWidth = 1.8
      g.beginPath()
      g.roundRect(lx - w / 2, ly - 10, w, 20, 10)
      g.fill()
      g.stroke()
      g.fillStyle = C.text
      g.fillText(name, lx, ly + 0.5)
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
  const found = useGift((s) => s.hearts.filter((h) => h.startsWith('er:')).length)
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
            <i className="dot open" /> {done} von {sites.length} Orten
          </span>
          <span>
            <i className="dot mem" /> {found} von {allMemories.length} Erinnerungen
          </span>
        </div>
        <button className="sheet-close" onClick={close}>
          Zurück
        </button>
      </div>
    </div>
  )
}
