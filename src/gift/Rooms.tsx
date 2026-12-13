import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { flat, toon } from '../materials/toon'
import { frameSlot, roomFrames } from './actions'
import { HOME } from './config'
import { fuse } from './geo'
import { B, C, DARKWOOD, IRON, K, S, WOOD, bulb, glowMaterial, lights, type Kit } from './Quarters'
import { runtime } from './runtime'
import { heartGeometry } from './shapes'
import { photoUrl } from './story'
import { useGift } from './store'
import { memorySpots, roomSpot, siteById } from './world'

/** Bilderrahmen an der Rückwand: zeigt ein Foto (oder ein Herz, solange das Foto fehlt) */
export function Frame({ file, index }: { file?: string; index: number }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  useEffect(() => {
    if (!file) return
    let alive = true
    let loaded: THREE.Texture | null = null
    new THREE.TextureLoader().load(
      photoUrl(file),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
        // Ausschnitt in der Mitte, passend zum Rahmen (1.05 × 0.72)
        const img = t.image as { width: number; height: number }
        const want = 1.05 / 0.72
        const have = img.width / img.height
        if (have > want) {
          t.repeat.set(want / have, 1)
          t.offset.set((1 - want / have) / 2, 0)
        } else {
          t.repeat.set(1, have / want)
          t.offset.set(0, (1 - have / want) * 0.62)
        }
        loaded = t
        if (alive) setTex(t)
        else t.dispose()
      },
      undefined,
      () => undefined,
    )
    return () => {
      alive = false
      loaded?.dispose()
    }
  }, [file])
  const f = frameSlot(index)
  const tilt = ((index * 37) % 7) / 7 - 0.5
  return (
    <group position={[f.x - HOME.x, f.y, f.z - HOME.z]} rotation-z={tilt * 0.12}>
      <mesh material={toon('#ffffff')} castShadow>
        <boxGeometry args={[1.25, 1.0, 0.08]} />
      </mesh>
      {tex ? (
        <mesh position={[0, 0.06, 0.045]}>
          <planeGeometry args={[1.05, 0.72]} />
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      ) : (
        <>
          <mesh position={[0, 0.06, 0.045]} material={flat('#ffe3ea')}>
            <planeGeometry args={[1.05, 0.72]} />
          </mesh>
          <mesh geometry={heartGeometry()} material={flat(PALETTE.koralle)} position={[0, 0.06, 0.07]} scale={[0.4, 0.4, 0.1]} />
        </>
      )}
    </group>
  )
}

// ---------------------------------------------------------------- Einrichtungen

interface Theme {
  floor: string
  floor2: string
  pattern: 'dielen' | 'kacheln'
  wall: string
  side: string
  /** Farbe der unteren Wandverkleidung (oder keine) */
  sockel?: string
  rug?: string
  build: (k: Kit) => void
}

const chair = (k: Kit, x: number, z: number, rot: number, color: string) => {
  const c = Math.cos(rot)
  const s = Math.sin(rot)
  k.solid.push(C(0.3, 0.3, 0.08, color, [x, 0.55, z], 10), C(0.04, 0.04, 0.55, DARKWOOD, [x, 0.27, z], 6), C(0.22, 0.26, 0.05, DARKWOOD, [x, 0.03, z], 8))
  k.solid.push(B(0.56, 0.6, 0.07, color, [x - s * 0.28, 0.95, z - c * 0.28], [0, rot, 0]))
}

const plant = (k: Kit, x: number, z: number, h = 1) => {
  k.solid.push(C(0.36, 0.26, 0.6, '#e08a5b', [x, 0.3, z], 10))
  k.solid.push(S(0.52 * h, '#5fb06a', [x, 1.1 * h, z]), S(0.36 * h, '#4fa05c', [x + 0.3, 0.85 * h, z + 0.1]), S(0.38 * h, '#6fbf5a', [x - 0.26, 0.9 * h, z - 0.1]))
}

const floorLamp = (k: Kit, x: number, z: number) => {
  k.solid.push(C(0.3, 0.34, 0.12, DARKWOOD, [x, 0.06, z], 10), C(0.05, 0.05, 1.8, DARKWOOD, [x, 0.95, z], 6))
  k.glow.push(C(0.26, 0.42, 0.5, '#ffe39a', [x, 1.95, z], 12))
}

const sofa = (k: Kit, x: number, z: number, color: string, dark: string) => {
  k.solid.push(B(2.6, 0.5, 1.0, color, [x, 0.35, z]), B(2.6, 0.9, 0.36, dark, [x, 0.75, z - 0.36]))
  for (const sx of [-1, 1]) k.solid.push(B(0.36, 0.6, 1.0, dark, [x + sx * 1.24, 0.58, z]))
  k.solid.push(B(0.56, 0.48, 0.24, PALETTE.gold, [x - 0.6, 0.8, z - 0.1], [-0.3, 0, 0]), B(0.56, 0.48, 0.24, PALETTE.koralle, [x + 0.5, 0.8, z - 0.1], [-0.3, 0, 0]))
}

const THEMES: Record<string, Theme> = {
  /** Café in Zürich: Theke mit Kaffeemaschine und Kuchen, runder Tisch mit dem goldenen Telefon */
  cafe: {
    floor: '#f3e3c4',
    floor2: '#d9a27a',
    pattern: 'kacheln',
    wall: '#fff3da',
    side: '#f9e7c6',
    sockel: '#5f8f6a',
    build: (k) => {
      // Theke
      k.solid.push(B(3.0, 1.0, 0.85, '#8a5f3c', [-1.15, 0.5, -2.55]), B(3.2, 0.1, 1.0, '#f1e6cf', [-1.15, 1.05, -2.5]))
      k.solid.push(B(0.8, 0.6, 0.5, '#c9ced6', [-2.1, 1.4, -2.6]), B(0.5, 0.12, 0.3, IRON, [-2.1, 1.16, -2.3]), C(0.08, 0.07, 0.14, '#fff8e4', [-2.1, 1.3, -2.28], 8))
      // Kuchen unter der Glasglocke
      k.solid.push(C(0.36, 0.36, 0.05, '#fff8e4', [-0.55, 1.13, -2.5], 14), C(0.26, 0.26, 0.2, '#f2c1c8', [-0.55, 1.26, -2.5], 12), S(0.05, '#e8564a', [-0.55, 1.4, -2.5], 1, 0))
      k.solid.push(C(0.09, 0.07, 0.15, '#d9534a', [0.05, 1.18, -2.35], 8), C(0.09, 0.07, 0.15, '#fff8e4', [0.3, 1.18, -2.5], 8))
      // Tafel an der Seitenwand
      k.solid.push(B(0.08, 1.3, 1.8, '#3f4a44', [-3.26, 2.3, -0.9]), B(0.1, 1.42, 0.08, WOOD, [-3.25, 2.3, -1.84]), B(0.1, 1.42, 0.08, WOOD, [-3.25, 2.3, 0.04]))
      for (let i = 0; i < 4; i++) k.solid.push(B(0.02, 0.05, 1.1 - i * 0.18, '#fff8e4', [-3.2, 2.7 - i * 0.25, -0.9]))
      // runder Tisch mit zwei Stühlen
      k.solid.push(C(0.72, 0.72, 0.07, '#f1e6cf', [1.3, 0.92, -0.6], 16), C(0.07, 0.09, 0.9, IRON, [1.3, 0.45, -0.6], 8), C(0.4, 0.46, 0.06, IRON, [1.3, 0.03, -0.6], 12))
      chair(k, 0.2, -0.6, Math.PI / 2, '#5f8f6a')
      chair(k, 2.4, -0.6, -Math.PI / 2, '#5f8f6a')
      k.solid.push(C(0.09, 0.07, 0.14, '#fff8e4', [0.95, 1.03, -0.35], 8))
      plant(k, -2.6, 1.0)
      floorLamp(k, 2.8, -2.8)
      // kleine Lampen auf der Theke und Lichterkette
      k.solid.push(C(0.03, 0.05, 0.3, IRON, [-1.25, 1.25, -2.6], 6))
      k.glow.push(K(0.16, 0.2, '#ffd98a', [-1.25, 1.48, -2.6], 10))
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** Berlin: helles Altbauzimmer mit Sofa, Plattenspieler und großer Pflanze */
  loft: {
    floor: '#d9b98a',
    floor2: '#c9a676',
    pattern: 'dielen',
    wall: '#f2efe6',
    side: '#e6e2d6',
    rug: '#6c8fb3',
    build: (k) => {
      sofa(k, -1.6, -2.45, '#d9a441', '#c08f33')
      // Regal mit Plattenspieler
      k.solid.push(B(1.5, 0.9, 0.6, '#8a5f3c', [2.55, 0.45, -2.6]), B(0.7, 0.12, 0.5, '#3f3a36', [2.55, 0.96, -2.6]), C(0.2, 0.2, 0.03, '#1f1d1b', [2.55, 1.04, -2.6], 14), C(0.06, 0.06, 0.035, '#d9534a', [2.55, 1.05, -2.6], 8))
      for (let i = 0; i < 6; i++) k.solid.push(B(0.05, 0.5, 0.5, ['#d9534a', '#3b8fe3', '#ffd23f', '#5fb6a8', '#fff8e4', '#b79cff'][i], [2.0 + i * 0.07, 0.35, -2.55]))
      plant(k, 2.7, 0.9, 1.35)
      floorLamp(k, -3.0, -1.0)
      // bunte Wimpel an einer Schnur
      for (let i = 0; i < 8; i++) {
        const y0 = 5.36 - Math.sin((i / 8) * Math.PI) * 0.3
        const y1 = 5.36 - Math.sin(((i + 1) / 8) * Math.PI) * 0.3
        k.solid.push(B(0.77, 0.03, 0.03, IRON, [-2.625 + i * 0.75, (y0 + y1) / 2, 3.2], [0, 0, Math.atan2(y1 - y0, 0.75)]))
      }
      for (let i = 0; i < 9; i++) k.solid.push(K(0.16, 0.3, ['#d9534a', '#ffd23f', '#3b8fe3'][i % 3], [-3.0 + i * 0.75, 5.2 - Math.sin((i / 8) * Math.PI) * 0.3, 3.2], 3, [Math.PI, 0, 0]))
    },
  },
  /** Mannheim: Wohnküche mit Zeile und großem Tisch */
  kueche: {
    floor: '#f1e6cf',
    floor2: '#b9c9d3',
    pattern: 'kacheln',
    wall: '#fff8e4',
    side: '#f6ecd4',
    sockel: '#d98f6c',
    build: (k) => {
      k.solid.push(B(4.4, 0.95, 0.8, '#fff8e4', [-0.8, 0.48, -2.75]), B(4.5, 0.09, 0.9, '#9a8f84', [-0.8, 1.0, -2.72]))
      for (let i = 0; i < 4; i++) k.solid.push(B(0.06, 0.06, 0.04, IRON, [-2.5 + i * 1.1, 0.7, -2.33]))
      k.solid.push(B(0.7, 0.06, 0.6, '#2f2c2a', [-2.2, 1.06, -2.75]), C(0.24, 0.2, 0.26, '#d9534a', [-2.2, 1.24, -2.75], 10), B(0.5, 0.36, 0.36, '#c9ced6', [0.6, 1.24, -2.8]))
      // Tisch mit vier Stühlen
      k.solid.push(B(2.3, 0.09, 1.2, '#e0a85e', [0.6, 0.86, 0.3]))
      for (const [x, z] of [
        [-0.4, -0.2],
        [1.6, -0.2],
        [-0.4, 0.8],
        [1.6, 0.8],
      ])
        k.solid.push(B(0.09, 0.84, 0.09, DARKWOOD, [x, 0.42, z]))
      chair(k, 0.1, -0.75, 0, '#d98f6c')
      chair(k, 1.1, -0.75, 0, '#d98f6c')
      chair(k, 0.1, 1.35, Math.PI, '#d98f6c')
      chair(k, 1.1, 1.35, Math.PI, '#d98f6c')
      k.solid.push(C(0.2, 0.14, 0.2, '#fff8e4', [0.6, 1.0, 0.3], 10), S(0.1, '#e8564a', [0.55, 1.13, 0.3], 1, 0), S(0.1, '#ffd23f', [0.68, 1.12, 0.26], 1, 0))
      floorLamp(k, 2.8, -2.6)
    },
  },
  /** Leipzig: Musikzimmer mit Klavier, Sessel und Büchern */
  musik: {
    floor: '#b98552',
    floor2: '#a9744a',
    pattern: 'dielen',
    wall: '#f4ead2',
    side: '#eadcbd',
    sockel: '#6c5bd6',
    rug: '#c96a6a',
    build: (k) => {
      // Klavier
      k.solid.push(B(2.4, 1.35, 0.75, '#3a2c28', [-1.5, 0.68, -2.7]), B(2.3, 0.12, 0.4, '#3a2c28', [-1.5, 0.85, -2.2]), B(2.1, 0.05, 0.3, '#fffaf0', [-1.5, 0.93, -2.18]))
      for (let i = 0; i < 9; i++) k.solid.push(B(0.07, 0.05, 0.18, '#1f1d1b', [-2.4 + i * 0.23, 0.96, -2.24]))
      k.solid.push(B(0.6, 0.42, 0.03, '#fff8e4', [-1.5, 1.62, -2.42], [-0.25, 0, 0]), B(1.0, 0.1, 0.42, '#6c3b3b', [-1.5, 0.52, -1.5]))
      for (const sx of [-1, 1]) k.solid.push(B(0.08, 0.5, 0.36, '#3a2c28', [-1.5 + sx * 0.4, 0.25, -1.5]))
      // Sessel und Bücherstapel
      k.solid.push(B(1.1, 0.5, 1.0, '#6c5bd6', [2.6, 0.35, -1.2]), B(0.3, 0.95, 1.0, '#5a4bc0', [3.0, 0.7, -1.2]), B(1.1, 0.7, 0.26, '#5a4bc0', [2.6, 0.7, -1.62]), B(1.1, 0.7, 0.26, '#5a4bc0', [2.6, 0.7, -0.78]))
      for (let i = 0; i < 5; i++) k.solid.push(B(0.6 - i * 0.04, 0.1, 0.42, ['#d9534a', '#3b8fe3', '#ffd23f', '#5fb6a8', '#fff8e4'][i], [2.5, 0.05 + i * 0.1, 0.4], [0, i * 0.3, 0]))
      plant(k, -2.7, 1.2)
      k.solid.push(C(0.03, 0.03, 1.2, IRON, [0.6, 0.6, -2.0], 5), B(0.55, 0.4, 0.03, '#fff8e4', [0.6, 1.3, -2.0], [-0.3, 0, 0]))
      floorLamp(k, 0.9, -2.8)
    },
  },
  /** München: holzgetäfelte Stube mit Kachelofen und Eckbank */
  stube: {
    floor: '#c2925c',
    floor2: '#b07f4c',
    pattern: 'dielen',
    wall: '#fffaf0',
    side: '#f6ecd4',
    sockel: '#b98552',
    build: (k) => {
      // Kachelofen
      k.solid.push(B(1.5, 1.6, 1.3, '#4d8f7a', [2.5, 0.8, -2.55]), B(1.2, 1.1, 1.05, '#5ba08a', [2.5, 2.15, -2.6]), B(1.6, 0.14, 1.4, '#fff8e4', [2.5, 1.62, -2.55]), B(1.3, 0.12, 1.15, '#fff8e4', [2.5, 2.74, -2.6]))
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) k.solid.push(B(0.34, 0.34, 0.04, '#6bb39c', [2.06 + i * 0.44, 0.5 + j * 0.5, -1.89]))
      k.glow.push(B(0.4, 0.3, 0.04, '#ffb35c', [2.5, 0.3, -1.88]))
      // Eckbank mit Tisch
      k.solid.push(B(2.6, 0.5, 0.6, WOOD, [-1.9, 0.25, -2.85]), B(2.6, 0.7, 0.12, DARKWOOD, [-1.9, 0.85, -3.1]), B(0.6, 0.5, 2.2, WOOD, [-2.9, 0.25, -1.6]), B(0.12, 0.7, 2.2, DARKWOOD, [-3.15, 0.85, -1.6]))
      k.solid.push(B(1.7, 0.09, 1.1, '#e0a85e', [-1.5, 0.86, -1.5]), B(0.14, 0.84, 0.14, DARKWOOD, [-1.5, 0.42, -1.5]), B(0.9, 0.06, 0.6, DARKWOOD, [-1.5, 0.03, -1.5]))
      // blau-weiße Tischdecke, Krug, Brezel
      k.solid.push(B(0.7, 0.02, 1.12, '#4d8fd1', [-1.5, 0.915, -1.5]), C(0.12, 0.11, 0.3, '#f6e2a0', [-1.2, 1.07, -1.6], 9), C(0.125, 0.125, 0.06, '#ffffff', [-1.2, 1.24, -1.6], 9))
      plant(k, 2.8, 1.0, 0.9)
      // Herzen an der Lichterkette
      lights(k, [-3.2, 5.2, 3.2], [3.2, 5.2, 3.2], 12, 0.45)
      for (let i = 0; i < 3; i++) k.glow.push(bulb([-0.5 + i * 0.5, 1.02, -1.3], i, 0.06))
    },
  },
  zimmer: {
    floor: '#e4b97f',
    floor2: '#d6a96d',
    pattern: 'dielen',
    wall: '#fff3da',
    side: '#f9e7c6',
    rug: '#ff9db0',
    build: (k) => {
      sofa(k, -1.3, -2.45, '#5fb6a8', '#4fa598')
      floorLamp(k, 2.6, -2.4)
    },
  },
}

function buildRoom(theme: Theme) {
  const k: Kit = { solid: [], glow: [] }
  // Boden
  k.solid.push(B(7.2, 0.3, 7.2, theme.floor, [0, -0.15, 0]))
  if (theme.pattern === 'dielen') {
    for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) k.solid.push(B(0.05, 0.02, 6.8, theme.floor2, [x, 0.005, 0]))
  } else {
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) k.solid.push(B(1.1, 0.02, 1.1, theme.floor2, [-2.75 + i * 1.1, 0.005, -2.75 + j * 1.1]))
  }
  if (theme.rug) {
    k.solid.push(C(1.8, 1.8, 0.03, theme.rug, [0.2, 0.02, 0.6], 28), C(1.3, 1.3, 0.035, '#fff8e4', [0.2, 0.022, 0.6], 28), C(1.12, 1.12, 0.04, theme.rug, [0.2, 0.024, 0.6], 28))
  }
  // Wände
  k.solid.push(B(7.2, 5.8, 0.3, theme.wall, [0, 2.9, -3.45]), B(0.3, 5.8, 7.2, theme.side, [-3.45, 2.9, 0]), B(0.3, 5.8, 7.2, theme.side, [3.45, 2.9, 0]))
  if (theme.sockel) {
    k.solid.push(B(6.62, 1.2, 0.06, theme.sockel, [0, 0.6, -3.28]), B(0.06, 1.2, 6.9, theme.sockel, [-3.28, 0.6, 0.15]), B(0.06, 1.2, 6.9, theme.sockel, [3.28, 0.6, 0.15]))
    k.solid.push(B(6.62, 0.08, 0.1, '#fffaf0', [0, 1.22, -3.26]))
  } else k.solid.push(B(6.6, 0.3, 0.06, '#e7cfa2', [0, 0.16, -3.28]))
  // Fußmatte am Ausgang
  k.solid.push(B(1.7, 0.06, 0.8, PALETTE.koralle, [0, 0.03, 3.0]))
  theme.build(k)
  return { solid: fuse(k.solid), glow: k.glow.length ? fuse(k.glow) : null }
}

/** Das goldene Telefon (oder ein anderes Erinnerungsstück) auf dem Tisch: wackelt, bis er es anschaut */
function Keepsake({ k }: { k: string }) {
  const spot = memorySpots.find((m) => m.key === k)!
  const at = roomSpot(spot)
  const ref = useRef<THREE.Group>(null)
  const geo = useMemo(
    () =>
      fuse([
        B(0.44, 0.14, 0.3, '#ffd23f', [0, 0.07, 0]),
        C(0.11, 0.11, 0.03, '#fff3c4', [0, 0.15, 0.02], 10),
        B(0.56, 0.09, 0.1, '#ffc21a', [0, 0.27, 0]),
        S(0.085, '#ffc21a', [-0.25, 0.24, 0], 1, 1),
        S(0.085, '#ffc21a', [0.25, 0.24, 0], 1, 1),
        B(0.05, 0.1, 0.05, '#ffc21a', [-0.14, 0.19, 0]),
        B(0.05, 0.1, 0.05, '#ffc21a', [0.14, 0.19, 0]),
      ]),
    [],
  )
  const st = useRef({ next: 0 })
  useFrame(({ clock }) => {
    const g = ref.current
    if (!g) return
    const t = clock.elapsedTime
    const found = useGift.getState().hearts.includes(k)
    const ring = !found && t % 2.4 < 1.1
    g.rotation.z = ring ? Math.sin(t * 46) * 0.09 : 0
    g.position.y = 0.97 + (ring ? Math.abs(Math.sin(t * 23)) * 0.04 : 0)
    if (!found && t > st.current.next) {
      st.current.next = t + 0.8
      runtime.fx.push({ kind: 'funkeln', x: at.x, y: 1.25, z: at.z, n: 2 })
    }
  })
  return (
    <group ref={ref} position={[at.x - HOME.x, 0.97, at.z - HOME.z]} rotation-y={-0.5}>
      <mesh geometry={geo} material={toon('#ffffff', { vertexColors: true, emissive: '#ffb84d', emissiveIntensity: 0.35 })} castShadow />
    </group>
  )
}

function RoomInterior({ id }: { id: string }) {
  const site = siteById.get(id)
  const kind = site?.q.room ?? 'zimmer'
  const geo = useMemo(() => buildRoom(THEMES[kind] ?? THEMES.zimmer), [kind])
  useEffect(
    () => () => {
      geo.solid.dispose()
      geo.glow?.dispose()
    },
    [geo],
  )
  const done = useGift((s) => s.done)
  const hearts = useGift((s) => s.hearts)
  const frames = roomFrames(id, done, hearts)
  const inside = memorySpots.filter((m) => m.inside && m.site.id === id)
  return (
    <group position={[HOME.x, 0, HOME.z]}>
      <mesh>
        <boxGeometry args={[90, 60, 90]} />
        <meshBasicMaterial color="#3b2c4d" side={THREE.BackSide} />
      </mesh>
      <mesh geometry={geo.solid} material={toon('#ffffff', { vertexColors: true })} castShadow receiveShadow />
      {geo.glow && <mesh geometry={geo.glow} material={glowMaterial()} />}
      {frames.map((f, i) => (
        <Frame key={f.id} file={f.fotos[0]?.datei} index={i} />
      ))}
      {inside.map((m) => (
        <Keepsake key={m.key} k={m.key} />
      ))}
    </group>
  )
}

/** Das Innere der Stadthäuser: immer nur das, in dem er gerade ist */
export function Rooms() {
  const scene = useGift((s) => s.scene)
  const room = useGift((s) => s.room)
  if (scene !== 'home' || room === 'home') return null
  return <RoomInterior key={room} id={room} />
}
