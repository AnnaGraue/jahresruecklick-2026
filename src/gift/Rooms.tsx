import { useFrame } from '@react-three/fiber'
import { HomePlans } from './Kasse'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { flat, toon } from '../materials/toon'
import { frameSlot, roomFrames } from './actions'
import { HOME } from './config'
import { fuse } from './geo'
import { B, C, DARKWOOD, IRON, K, S, WOOD, glowMaterial, lights, type Kit } from './Quarters'
import { runtime } from './runtime'
import { heartGeometry } from './shapes'
import { photoUrl } from './story'
import { useGift } from './store'
import { HOME_SPOTS, memorySpots, roomOfMemory, roomSpot, siteById } from './world'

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
  /** Die Wohnung in Mannheim: Küchenzeile, Esstisch mit Adventskerzen, Balkontür mit Gitarre */
  wohnung: {
    floor: '#d9b98a',
    floor2: '#c9a676',
    pattern: 'dielen',
    wall: '#fff6e6',
    side: '#f4ead6',
    build: (k) => {
      const GREEN = '#4a6355'
      // ---- Küche an der rechten Wand: grüne Fronten, Holzplatte
      k.solid.push(B(0.8, 0.92, 3.3, GREEN, [2.9, 0.46, -0.75]), B(0.9, 0.09, 3.4, '#d9a05b', [2.86, 0.965, -0.75]))
      for (const z of [-1.9, -0.75, 0.4]) k.solid.push(B(0.04, 0.05, 0.34, '#e2c078', [2.48, 0.72, z]))
      for (const z of [-1.32, -0.18]) k.solid.push(B(0.02, 0.84, 0.03, '#3d5347', [2.495, 0.46, z]))
      // Kühlschrank mit Fotos und Magneten
      k.solid.push(B(0.8, 2.2, 0.78, '#c9ced6', [2.9, 1.1, -2.9]), B(0.82, 0.03, 0.8, '#a9afb8', [2.9, 1.38, -2.9]), B(0.05, 0.5, 0.05, '#8f959e', [2.47, 1.75, -2.62]), B(0.05, 0.4, 0.05, '#8f959e', [2.47, 1.05, -2.62]))
      ;[
        ['#fff8e4', 1.95, -3.05],
        ['#ffd23f', 1.7, -2.84],
        ['#fff8e4', 1.62, -3.1],
        ['#ff9db0', 1.98, -2.8],
        ['#8fd16a', 1.2, -3.0],
        ['#fff8e4', 0.95, -2.86],
      ].forEach(([c, y, z]) => k.solid.push(B(0.02, 0.2, 0.17, c as string, [2.49, y as number, z as number])))
      // Spüle, Wasserkocher
      k.solid.push(B(0.5, 0.03, 0.62, '#c9ced6', [2.92, 1.015, -2.0]), C(0.025, 0.025, 0.3, IRON, [3.14, 1.16, -2.0], 6), C(0.12, 0.14, 0.26, '#c9ced6', [2.98, 1.14, -0.55], 10), C(0.05, 0.05, 0.03, '#2f2c2a', [2.98, 1.285, -0.55], 8))
      // Tomate-Mozzarella und die große Pfeffermühle
      k.solid.push(C(0.3, 0.26, 0.04, '#e9a23b', [2.78, 1.03, -1.05], 14))
      for (let i = 0; i < 8; i++) k.solid.push(C(0.075, 0.075, 0.02, i % 2 ? '#fff8e4' : '#e8564a', [2.78 + Math.cos(i * 0.785) * 0.15, 1.06 + i * 0.002, -1.05 + Math.sin(i * 0.785) * 0.15], 8, [0.25, 0, 0]))
      k.solid.push(C(0.075, 0.095, 0.2, '#1f1d1b', [2.8, 1.11, -1.5], 10), C(0.05, 0.07, 0.18, '#1f1d1b', [2.8, 1.3, -1.5], 10), C(0.07, 0.055, 0.14, '#1f1d1b', [2.8, 1.46, -1.5], 10), S(0.07, '#1f1d1b', [2.8, 1.58, -1.5]), S(0.022, '#c9ced6', [2.8, 1.66, -1.5], 1, 0))
      // Bagel-Brett
      k.solid.push(B(0.52, 0.04, 0.78, '#c98b4a', [2.8, 1.03, 0.2]))
      for (const [z, y] of [
        [0.02, 1.09],
        [0.36, 1.09],
        [0.19, 1.17],
      ])
        k.solid.push(C(0.15, 0.15, 0.085, '#d9a05b', [2.8, y, z], 12), C(0.05, 0.05, 0.09, '#f6e2a0', [2.8, y + 0.001, z], 8))
      k.solid.push(C(0.09, 0.07, 0.1, '#fff8e4', [2.62, 1.06, -0.2], 10), C(0.09, 0.07, 0.1, '#8fbf4a', [3.02, 1.06, 0.62], 10))
      // Regal mit Gläsern über der Zeile
      k.solid.push(B(0.3, 0.06, 2.3, WOOD, [3.14, 2.25, -0.7]))
      ;['#e8564a', '#f6e2a0', '#8fbf4a', '#c98b4a', '#fff8e4'].forEach((c, i) => k.solid.push(C(0.1, 0.1, 0.26, c, [3.14, 2.41, -1.6 + i * 0.42], 8)))
      k.solid.push(C(0.12, 0.1, 0.16, '#e08a5b', [3.14, 2.36, 0.32], 8), S(0.17, '#5fb06a', [3.14, 2.56, 0.32]))
      // Glühbirnen an kurzen Wandarmen über der Arbeitsplatte
      for (const [z, y] of [
        [-1.5, 3.35],
        [0.1, 3.5],
      ]) {
        k.solid.push(B(0.75, 0.03, 0.03, IRON, [2.95, y + 0.62, z]), B(0.02, 0.5, 0.02, IRON, [2.6, y + 0.38, z]), C(0.05, 0.05, 0.08, IRON, [2.6, y + 0.16, z], 6))
        k.glow.push(S(0.15, '#ffe39a', [2.6, y, z]))
      }
      // bunt gestreiftes Tuch an der rechten Wand
      ;['#d9534a', '#ffd23f', '#3b8fe3', '#5fb06a', '#ff8a3d', '#b79cff', '#1f8f8a', '#e8564a', '#ffd23f'].forEach((c, i) => k.solid.push(B(0.04, 2.7, 0.145, c, [3.27, 2.1, 1.45 + i * 0.145])))
      // ---- Esstisch (Kork), zwei Stühle
      k.solid.push(B(2.0, 0.09, 1.1, '#b98a5e', [-1.5, 0.86, 0.9]))
      for (const [x, z] of [
        [-2.4, 0.45],
        [-0.6, 0.45],
        [-2.4, 1.35],
        [-0.6, 1.35],
      ])
        k.solid.push(B(0.09, 0.84, 0.09, DARKWOOD, [x, 0.42, z]))
      chair(k, -1.5, 0.12, 0, '#d9a441')
      chair(k, -0.25, 0.9, -Math.PI / 2, '#f1e6cf')
      // Adventsgesteck: Untersetzer, dicke Kerze, Teelichter, Farn
      k.solid.push(C(0.36, 0.36, 0.03, '#d9534a', [-2.05, 0.92, 0.9], 16), C(0.13, 0.13, 0.03, '#2f2c2a', [-2.05, 0.95, 0.9], 10), C(0.115, 0.115, 0.26, '#fff3d6', [-2.05, 1.09, 0.9], 12))
      k.glow.push(K(0.035, 0.11, '#ffb84d', [-2.05, 1.28, 0.9], 6))
      for (let i = 0; i < 4; i++) {
        const a = 0.6 + i * 1.57
        k.solid.push(C(0.055, 0.055, 0.04, i % 2 ? '#ff8a3d' : '#d9534a', [-2.05 + Math.cos(a) * 0.25, 0.955, 0.9 + Math.sin(a) * 0.25], 8))
        k.glow.push(K(0.02, 0.06, '#ffd98a', [-2.05 + Math.cos(a) * 0.25, 1.01, 0.9 + Math.sin(a) * 0.25], 5))
        k.solid.push(B(0.22, 0.012, 0.07, '#5fa05c', [-2.05 + Math.cos(a + 0.8) * 0.3, 0.945, 0.9 + Math.sin(a + 0.8) * 0.3], [0, -a, 0]))
      }
      k.solid.push(S(0.035, '#e8564a', [-1.93, 0.99, 1.0], [1, 0.6, 1], 0))
      // Blumenstrauß im roten Papier, Ahornsirup
      k.solid.push(C(0.1, 0.21, 0.34, '#d9534a', [-1.55, 1.08, 0.62], 9))
      ;[
        ['#ff8a3d', -1.6, 1.36, 0.66, 0.09],
        ['#ffd23f', -1.5, 1.4, 0.6, 0.09],
        ['#ff8a3d', -1.46, 1.32, 0.7, 0.075],
        ['#5fb06a', -1.62, 1.3, 0.56, 0.1],
        ['#ffffff', -1.42, 1.44, 0.58, 0.05],
        ['#ffffff', -1.56, 1.47, 0.68, 0.045],
        ['#ffffff', -1.64, 1.42, 0.6, 0.04],
        ['#d9534a', -1.5, 1.34, 0.52, 0.04],
      ].forEach(([c, x, y, z, r]) => k.solid.push(S(r as number, c as string, [x as number, y as number, z as number], 1, 1)))
      k.solid.push(C(0.065, 0.075, 0.2, '#6b3a1e', [-1.78, 1.01, 1.2], 8), C(0.028, 0.028, 0.07, '#e9c46a', [-1.78, 1.145, 1.2], 6))
      // zwei grüne Teller mit Pasta, Kerze dazwischen
      for (const z of [0.62, 1.16]) {
        k.solid.push(C(0.25, 0.2, 0.04, '#8fbf4a', [-0.95, 0.93, z], 14), S(0.15, '#f1c27a', [-0.95, 0.97, z], [1, 0.45, 1]), S(0.045, '#e8564a', [-0.9, 1.03, z + 0.03], 1, 0), S(0.04, '#fff8e4', [-1.0, 1.03, z - 0.04], 1, 0))
      }
      k.solid.push(C(0.075, 0.075, 0.15, '#fff3d6', [-0.6, 0.985, 0.9], 10))
      k.glow.push(K(0.028, 0.09, '#ffb84d', [-0.6, 1.11, 0.9], 6))
      // ---- Sofa mit Decke, Teppich, Sideboard
      sofa(k, -1.0, -2.45, '#5fb6a8', '#4fa598')
      k.solid.push(B(0.9, 0.08, 1.02, '#d9a441', [-0.2, 0.62, -2.44], [0, 0, -0.06]))
      k.solid.push(B(2.8, 0.03, 1.3, '#e9c9a0', [-1.0, 0.02, -1.15]))
      for (let i = 0; i < 5; i++) k.solid.push(B(2.8, 0.035, 0.08, ['#d9534a', '#1f8f8a'][i % 2], [-1.0, 0.022, -1.65 + i * 0.25]))
      k.solid.push(B(1.5, 0.8, 0.5, WOOD, [1.4, 0.4, -3.02]), B(1.56, 0.06, 0.56, DARKWOOD, [1.4, 0.83, -3.02]))
      for (let i = 0; i < 5; i++) k.solid.push(B(0.07, 0.32, 0.26, ['#d9534a', '#3b8fe3', '#ffd23f', '#5fb6a8', '#b79cff'][i], [0.9 + i * 0.08, 1.02, -3.02]))
      k.solid.push(C(0.03, 0.05, 0.3, IRON, [1.85, 1.0, -3.0], 6))
      k.glow.push(K(0.17, 0.22, '#ffd98a', [1.85, 1.24, -3.0], 10))
      // ---- Balkontür links: Sonne, Vorhang, Pflanzen draußen
      k.solid.push(B(0.08, 3.1, 1.6, '#fffaf0', [-3.27, 1.55, -1.5]), B(0.07, 3.2, 0.34, '#f2c1a0', [-3.2, 1.65, -0.5]), B(0.1, 0.06, 2.1, DARKWOOD, [-3.2, 3.28, -1.3]))
      k.glow.push(B(0.04, 2.8, 1.3, '#ffe9b0', [-3.235, 1.55, -1.5]))
      k.solid.push(B(0.05, 2.8, 0.06, '#fffaf0', [-3.2, 1.55, -1.5]), B(0.05, 0.06, 1.3, '#fffaf0', [-3.2, 1.7, -1.5]), S(0.2, '#7fbf6a', [-3.19, 0.42, -1.95], [0.2, 1, 1]), S(0.16, '#5fb06a', [-3.19, 0.6, -1.15], [0.2, 1, 1]), S(0.045, '#e8564a', [-3.17, 0.72, -1.2], 1, 0))
      // Gitarre lehnt an der Wand
      k.solid.push(S(0.3, '#e0a85e', [-3.02, 0.4, -0.3], [0.32, 1, 1]), S(0.23, '#e0a85e', [-3.06, 0.78, -0.3], [0.32, 1, 1]), C(0.085, 0.085, 0.02, '#3a2c28', [-2.92, 0.56, -0.3], 10, [0, 0, Math.PI / 2]))
      k.solid.push(B(0.05, 0.95, 0.085, '#6b3a1e', [-3.1, 1.4, -0.3], [0, 0, 0.07]), B(0.06, 0.22, 0.12, '#3a2c28', [-3.14, 1.95, -0.3], [0, 0, 0.07]))
      // große Pflanze vorn links, Lichterkette
      plant(k, -2.8, 2.4, 1.25)
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** Mannheim: kleines peruanisches Lokal mit Theke und bunten Tüchern */
  lokal: {
    floor: '#e9d3b0',
    floor2: '#c98b6a',
    pattern: 'kacheln',
    wall: '#fff3da',
    side: '#f6e2c0',
    sockel: '#1f8f8a',
    build: (k) => {
      // Theke mit Gläsern
      k.solid.push(B(3.0, 1.0, 0.85, '#8a5f3c', [-1.5, 0.5, -2.6]), B(3.2, 0.1, 1.0, '#e9c46a', [-1.5, 1.05, -2.55]))
      ;['#fff8e4', '#ffd23f', '#e8564a', '#8fbf4a'].forEach((c, i) => k.solid.push(C(0.08, 0.06, 0.2, c, [-2.5 + i * 0.6, 1.2, -2.5], 8)))
      // Regal mit Flaschen
      k.solid.push(B(2.6, 0.07, 0.3, DARKWOOD, [-1.5, 2.3, -3.2]))
      for (let i = 0; i < 7; i++) k.solid.push(C(0.07, 0.08, 0.36, ['#3f8f6d', '#6b3a1e', '#d9534a', '#e9c46a'][i % 4], [-2.6 + i * 0.36, 2.52, -3.2], 7))
      // gestreifte Tücher an der Wand
      ;['#d9534a', '#ffd23f', '#1f8f8a', '#ff8a3d', '#b79cff', '#d9534a', '#ffd23f', '#1f8f8a'].forEach((c, i) => k.solid.push(B(0.16, 1.5, 0.04, c, [1.0 + i * 0.16, 2.4, -3.27])))
      // zwei Tische
      for (const [x, z, col] of [
        [1.9, -0.4, '#f2b8c6'],
        [-2.3, 0.9, '#f2b8c6'],
      ] as [number, number, string][]) {
        k.solid.push(C(0.7, 0.7, 0.07, col, [x, 0.9, z], 16), C(0.07, 0.09, 0.88, IRON, [x, 0.45, z], 8), C(0.38, 0.44, 0.06, IRON, [x, 0.03, z], 12))
        k.solid.push(C(0.2, 0.16, 0.04, '#8fbf9f', [x - 0.2, 0.96, z + 0.1], 12), S(0.09, '#e9a23b', [x - 0.2, 1.0, z + 0.1], [1, 0.6, 1], 0), C(0.07, 0.05, 0.16, '#fff8e4', [x + 0.25, 1.02, z - 0.15], 8))
        k.glow.push(K(0.03, 0.09, '#ffb84d', [x + 0.05, 1.05, z + 0.3], 6))
        k.solid.push(C(0.06, 0.06, 0.1, '#4a6355', [x + 0.05, 0.98, z + 0.3], 8))
      }
      chair(k, 0.9, -0.4, Math.PI / 2, '#5f8f6a')
      chair(k, 2.9, -0.4, -Math.PI / 2, '#5f8f6a')
      chair(k, -2.3, -0.1, 0, '#5f8f6a')
      plant(k, 2.8, 2.2)
      lights(k, [-3.2, 5.3, 3.2], [3.2, 5.3, 3.2], 14, 0.5)
    },
  },
  /** München: das Hotelzimmer mit roter Samtbank, Marmortisch und Frühstück */
  hotel: {
    floor: '#d6b488',
    floor2: '#c4a074',
    pattern: 'dielen',
    wall: '#cfd6d4',
    side: '#c3cbc9',
    rug: '#b5483f',
    build: (k) => {
      // rote Samtbank an der Rückwand, Kissen
      k.solid.push(B(3.0, 0.5, 0.95, '#9c3b34', [-1.8, 0.35, -2.6]), B(3.0, 0.95, 0.3, '#8a322c', [-1.8, 0.85, -2.98]))
      for (let i = 0; i < 6; i++) k.solid.push(B(0.03, 0.9, 0.31, '#7a2a25', [-3.05 + i * 0.5, 0.86, -2.975]))
      k.solid.push(B(0.6, 0.5, 0.22, '#f1e6cf', [-2.9, 0.82, -2.7], [-0.3, 0, 0.1]), B(0.55, 0.48, 0.22, '#3f3a36', [-0.75, 0.82, -2.7], [-0.3, 0, -0.1]))
      // Wandbord mit dem rosa Bild und einer Skulptur
      k.solid.push(B(3.2, 0.06, 0.24, WOOD, [-1.8, 1.36, -3.18]), B(1.0, 1.0, 0.06, '#2f2c2a', [-1.5, 1.9, -3.2], [-0.08, 0, 0]), B(0.9, 0.9, 0.07, '#f2b8a6', [-1.5, 1.9, -3.19], [-0.08, 0, 0]))
      k.solid.push(S(0.2, '#6b4a3f', [-1.42, 2.0, -3.14], [1, 1.1, 0.2]), B(0.42, 0.36, 0.04, '#b9cfc6', [-1.42, 1.66, -3.14], [-0.08, 0, 0]), C(0.1, 0.1, 0.02, '#ff8a5c', [-1.8, 2.12, -3.14], 10, [1.5, 0, 0]))
      k.solid.push(K(0.16, 0.5, '#bdb7ae', [-2.7, 1.64, -3.16], 5))
      // runder Marmortisch mit Frühstück
      k.solid.push(C(0.75, 0.75, 0.07, '#f2f0ec', [-1.9, 0.88, -1.0], 18), C(0.07, 0.09, 0.86, '#b08d57', [-1.9, 0.44, -1.0], 8), C(0.4, 0.46, 0.05, '#b08d57', [-1.9, 0.03, -1.0], 12))
      k.solid.push(C(0.22, 0.18, 0.04, '#6f7f6c', [-2.15, 0.94, -0.85], 12), S(0.1, '#f1c27a', [-2.2, 0.98, -0.85], [1, 0.5, 1], 0), S(0.04, '#e8564a', [-2.05, 0.99, -0.8], 1, 0), S(0.04, '#fff8e4', [-2.1, 0.99, -0.95], 1, 0))
      k.solid.push(C(0.2, 0.16, 0.04, '#6f7f6c', [-1.6, 0.94, -1.15], 12), S(0.09, '#ff8a3d', [-1.62, 1.02, -1.2], 1, 1), S(0.08, '#e8564a', [-1.5, 1.01, -1.08], 1, 1))
      k.solid.push(C(0.07, 0.08, 0.3, '#e9c46a', [-1.55, 1.07, -0.62], 8), C(0.05, 0.05, 0.22, '#f27a8a', [-2.25, 1.03, -1.3], 8), C(0.06, 0.05, 0.12, '#3f4a44', [-1.9, 0.98, -0.6], 8))
      // Bett rechts hinten
      k.solid.push(B(2.2, 0.5, 2.4, '#fff8e4', [2.3, 0.4, -2.2]), B(2.3, 0.3, 2.5, DARKWOOD, [2.3, 0.15, -2.2]), B(2.3, 1.2, 0.16, '#6f7f6c', [2.3, 0.9, -3.3]), B(2.2, 0.12, 1.3, '#b5483f', [2.3, 0.7, -1.7]))
      k.solid.push(B(0.8, 0.2, 0.5, '#ffffff', [1.75, 0.75, -2.95]), B(0.8, 0.2, 0.5, '#ffffff', [2.85, 0.75, -2.95]))
      // Balkonfenster links
      k.solid.push(B(0.08, 3.1, 1.8, '#fffaf0', [-3.27, 1.6, 0.6]), B(0.07, 3.2, 0.4, '#a79c8f', [-3.2, 1.7, 1.75]))
      k.glow.push(B(0.04, 2.8, 1.5, '#dff1ff', [-3.235, 1.6, 0.6]))
      k.solid.push(B(0.05, 2.8, 0.06, '#fffaf0', [-3.2, 1.6, 0.6]))
      floorLamp(k, 2.9, 1.2)
      plant(k, -2.8, 2.5, 0.9)
    },
  },
  /** Botanischer Garten: das Tropenhaus mit großen Blättern, Palme und einem kleinen Weg */
  tropenhaus: {
    floor: '#c9b08a',
    floor2: '#b89a72',
    pattern: 'kacheln',
    wall: '#dff1ea',
    side: '#d3eae2',
    build: (k) => {
      // Glaswand mit Sprossen
      for (let i = 0; i < 7; i++) k.solid.push(B(0.07, 5.6, 0.07, '#ffffff', [-3.1 + i * 1.03, 2.9, -3.26]))
      for (const y of [1.6, 3.2, 4.8]) k.solid.push(B(6.6, 0.07, 0.07, '#ffffff', [0, y, -3.26]))
      k.glow.push(B(6.5, 3.4, 0.03, '#e9fbff', [0, 3.6, -3.285]))
      // Beete links und rechts
      k.solid.push(B(2.2, 0.36, 1.7, '#8a6a4a', [-2.5, 0.18, -2.5]), B(2.0, 0.1, 1.5, '#5a4030', [-2.5, 0.37, -2.5]), B(2.0, 0.36, 2.0, '#8a6a4a', [2.5, 0.18, -2.3]), B(1.8, 0.1, 1.8, '#5a4030', [2.5, 0.37, -2.3]))
      // Bananenstaude: Stamm und große Blätter
      k.solid.push(C(0.14, 0.2, 2.6, '#8fae5a', [2.6, 1.7, -2.5], 8))
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05
        k.solid.push(B(1.7, 0.04, 0.5, i % 2 ? '#4fa05c' : '#5fb06a', [2.6 + Math.cos(a) * 0.75, 3.0 - (i % 3) * 0.16, -2.5 + Math.sin(a) * 0.75], [0, -a, -0.45]))
      }
      // Palme links
      k.solid.push(C(0.12, 0.17, 3.2, '#9a7a52', [-2.7, 2.0, -2.7], 7))
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9
        k.solid.push(B(1.5, 0.03, 0.28, '#3f9a5a', [-2.7 + Math.cos(a) * 0.68, 3.55, -2.7 + Math.sin(a) * 0.68], [0, -a, -0.6]))
      }
      // Monstera, Farne, bunte Blattpflanzen
      for (const [x, z, s, c] of [
        [-2.0, -2.1, 0.5, '#3f9a5a'],
        [-3.0, -1.9, 0.42, '#5fb06a'],
        [1.9, -1.7, 0.46, '#4fa05c'],
        [3.0, -1.6, 0.4, '#6fbf5a'],
        [2.2, -2.9, 0.5, '#3f9a5a'],
      ] as [number, number, number, string][])
        k.solid.push(S(s, c, [x, 0.4 + s * 0.8, z], [1, 0.8, 1]))
      for (const [x, z, c] of [
        [-1.7, -1.75, '#ff8a3d'],
        [-2.9, -2.6, '#e8564a'],
        [1.7, -2.3, '#ffd23f'],
        [3.0, -2.7, '#ff9db0'],
      ] as [number, number, string][])
        k.solid.push(S(0.12, c, [x, 1.15, z], 1, 0))
      // hängende Pflanze und Gießkanne
      k.solid.push(B(0.02, 1.6, 0.02, IRON, [0.2, 5.0, -2.9]), C(0.22, 0.16, 0.22, '#e08a5b', [0.2, 4.1, -2.9], 10), S(0.34, '#5fb06a', [0.2, 4.0, -2.9], [1, 1.5, 1]))
      k.solid.push(C(0.16, 0.14, 0.26, '#5fb8c9', [2.8, 0.14, 0.4], 10), C(0.03, 0.03, 0.34, '#3f95a8', [2.98, 0.24, 0.4], 6, [0, 0, -0.9]))
      // Bank und Schild
      k.solid.push(B(1.4, 0.08, 0.45, WOOD, [0.2, 0.5, -2.9]), B(0.08, 0.5, 0.4, DARKWOOD, [-0.4, 0.25, -2.9]), B(0.08, 0.5, 0.4, DARKWOOD, [0.8, 0.25, -2.9]))
      plant(k, -2.8, 1.2, 1.2)
      k.solid.push(B(0.05, 0.7, 0.05, DARKWOOD, [-1.2, 0.35, -1.6]), B(0.6, 0.34, 0.04, '#fff8e4', [-1.2, 0.8, -1.6], [-0.2, 0, 0]))
    },
  },
  /** Kollersee: Bootshaus mit Paddeln, Decken und einer Laterne */
  bootshaus: {
    floor: '#c9a676',
    floor2: '#b98f5e',
    pattern: 'dielen',
    wall: '#e9d3a8',
    side: '#dfc898',
    rug: '#3f8f8a',
    build: (k) => {
      // Bank mit Kissen und Decken
      k.solid.push(B(2.6, 0.5, 0.8, WOOD, [-1.8, 0.25, -2.75]), B(2.6, 0.08, 0.85, DARKWOOD, [-1.8, 0.54, -2.75]), B(0.7, 0.2, 0.6, '#ffd23f', [-2.6, 0.68, -2.75]), B(0.7, 0.2, 0.6, '#d9534a', [-1.1, 0.68, -2.75]))
      // Paddel an der Wand, Rettungsring
      for (const x of [0.4, 0.9]) k.solid.push(B(0.06, 2.2, 0.05, '#e0a85e', [x, 1.6, -3.24], [0, 0, x === 0.4 ? 0.12 : -0.12]), B(0.24, 0.6, 0.05, '#d9534a', [x + (x === 0.4 ? -0.16 : 0.16), 2.85, -3.24], [0, 0, x === 0.4 ? 0.12 : -0.12]))
      k.solid.push(C(0.5, 0.5, 0.1, '#fff8e4', [2.4, 2.6, -3.24], 16, [Math.PI / 2, 0, 0]), C(0.3, 0.3, 0.11, '#e9d3a8', [2.4, 2.6, -3.235], 14, [Math.PI / 2, 0, 0]))
      for (let i = 0; i < 4; i++) k.solid.push(B(0.2, 0.2, 0.11, '#d9534a', [2.4 + Math.cos(i * 1.57 + 0.78) * 0.4, 2.6 + Math.sin(i * 1.57 + 0.78) * 0.4, -3.235]))
      // Kiste mit Laterne
      k.solid.push(B(1.1, 0.7, 0.8, DARKWOOD, [2.4, 0.35, -2.5]), C(0.12, 0.12, 0.05, IRON, [2.4, 0.73, -2.5], 8))
      k.glow.push(C(0.1, 0.1, 0.24, '#ffd98a', [2.4, 0.88, -2.5], 8))
      k.solid.push(K(0.14, 0.12, IRON, [2.4, 1.06, -2.5], 8))
      lights(k, [-3.2, 5.2, 3.2], [3.2, 5.2, 3.2], 12, 0.45)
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
  const phone = spot.mem.platz === 'telefon'
  const high = (spot.home ? HOME_SPOTS[spot.mem.platz]?.[2] : undefined) ?? 1.25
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
      runtime.fx.push({ kind: 'funkeln', x: at.x, y: high, z: at.z, n: 2 })
    }
  })
  return (
    <group ref={ref} position={[at.x - HOME.x, 0.97, at.z - HOME.z]} rotation-y={-0.5} visible={phone}>
      <mesh geometry={geo} material={toon('#ffffff', { vertexColors: true, emissive: '#ffb84d', emissiveIntensity: 0.35 })} castShadow />
    </group>
  )
}

function RoomInterior({ id }: { id: string }) {
  const site = siteById.get(id)
  const kind = id === 'home' ? 'wohnung' : (site?.q.room ?? 'zimmer')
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
  const inside = memorySpots.filter((m) => m.inside && roomOfMemory(m) === id && done.includes(m.site.id))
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
      {id === 'home' && <HomePlans />}
    </group>
  )
}

/** Das Innere der Stadthäuser: immer nur das, in dem er gerade ist */
export function Rooms() {
  const scene = useGift((s) => s.scene)
  const room = useGift((s) => s.room)
  if (scene !== 'home') return null
  return <RoomInterior key={room} id={room} />
}
