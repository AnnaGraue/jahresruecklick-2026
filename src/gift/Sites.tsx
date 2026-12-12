import { RoundedBox } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { flat, toon } from '../materials/toon'
import { StaticMerge } from '../scene/StaticMerge'
import { TagBoard } from '../scene/TagBoard'
import { heartGeometry } from './shapes'
import { currentChapter, useGift } from './store'
import { sites, type Site } from './world'

/** Farben je Häuschen-Art. Eigene Modelle pro Erinnerung kommen mit dem Storyboard dazu. */
const STYLES: Record<string, { wall: string; roof: string; accent: string }> = {
  cafe: { wall: '#fff1d6', roof: '#e8564a', accent: '#ffd23f' },
  kino: { wall: '#ece6ff', roof: '#6c5bd6', accent: '#ff4f6d' },
  zelt: { wall: '#ffe9c9', roof: '#3fae8f', accent: '#ffd23f' },
  default: { wall: '#fbeed3', roof: '#3b8fe3', accent: '#ff4f6d' },
}

const easeOutBack = (k: number) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2)

function Cottage({ haus }: { haus: string }) {
  const c = STYLES[haus] ?? STYLES.default
  // etwas Eigenleuchten, damit die Wand auch im Schatten freundlich bleibt
  const wall = toon(c.wall, { emissive: c.wall, emissiveIntensity: 0.2 })
  return (
    <StaticMerge>
      <RoundedBox args={[4.5, 0.3, 3.9]} radius={0.12} smoothness={2} position-y={0.14} material={toon('#d9c7a5')} receiveShadow castShadow />
      <RoundedBox args={[4, 2.4, 3.4]} radius={0.3} smoothness={3} position-y={1.45} material={wall} castShadow receiveShadow />
      <mesh material={toon(c.roof)} position-y={3.5} rotation-y={Math.PI / 4} scale={[1, 1, 1]} castShadow>
        <coneGeometry args={[3.35, 1.9, 4]} />
      </mesh>
      <RoundedBox args={[0.55, 1.1, 0.55]} radius={0.1} smoothness={2} position={[1.2, 3.7, -0.6]} material={toon('#d9c7a5')} castShadow />
      {/* Tür mit Vordach */}
      <RoundedBox args={[1.05, 1.75, 0.22]} radius={0.12} smoothness={3} position={[0.7, 1.17, 1.72]} material={toon(PALETTE.holz)} />
      <mesh material={toon(PALETTE.gold)} position={[1.02, 1.15, 1.86]}>
        <sphereGeometry args={[0.07, 10, 8]} />
      </mesh>
      <RoundedBox args={[1.7, 0.22, 0.75]} radius={0.1} smoothness={2} position={[0.7, 2.22, 1.95]} rotation-x={0.25} material={toon(c.accent)} castShadow />
      {/* Fenster */}
      <group position={[-0.95, 1.6, 1.72]}>
        <RoundedBox args={[1.15, 1.05, 0.2]} radius={0.12} smoothness={2} material={toon('#ffffff')} />
        <mesh material={flat('#ffe39a')} position-z={0.105}>
          <planeGeometry args={[0.9, 0.8]} />
        </mesh>
        <mesh material={toon('#ffffff')} position-z={0.12}>
          <boxGeometry args={[0.08, 0.8, 0.02]} />
        </mesh>
        <RoundedBox args={[1.25, 0.24, 0.32]} radius={0.08} smoothness={2} position={[0, -0.62, 0.12]} material={toon(PALETTE.holz)} />
        {[-0.38, 0, 0.38].map((fx, i) => (
          <mesh key={fx} material={toon([PALETTE.koralle, PALETTE.gold, '#ff9fbf'][i])} position={[fx, -0.43, 0.14]}>
            <icosahedronGeometry args={[0.15, 0]} />
          </mesh>
        ))}
      </group>
      <RoundedBox args={[1.2, 0.05, 0.65]} radius={0.02} smoothness={1} position={[0.7, 0.32, 2.2]} material={toon(c.accent)} />
    </StaticMerge>
  )
}

/** Noch nicht geweckt: blasser Umriss und ein Schild mit Fragezeichen */
function Sleeping({ target }: { target: boolean }) {
  const ghost = useRef<THREE.Group>(null)
  const marker = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (ghost.current) ghost.current.scale.setScalar(1 + Math.sin(t * 1.4) * 0.015)
    if (marker.current) {
      marker.current.position.y = 5.3 + Math.abs(Math.sin(t * 2.6)) * 0.5
      marker.current.rotation.y = t * 1.6
    }
  })
  const mist = toon('#ffffff', { transparent: true, opacity: 0.38 })
  return (
    <group>
      <group ref={ghost}>
        <RoundedBox args={[4, 2.4, 3.4]} radius={0.3} smoothness={2} position-y={1.3} material={mist} />
        <mesh material={mist} position-y={3.35} rotation-y={Math.PI / 4}>
          <coneGeometry args={[3.35, 1.9, 4]} />
        </mesh>
      </group>
      {/* Schild */}
      <group position={[0.2, 0, 2.6]}>
        <mesh material={toon('#a8713f')} position-y={0.6}>
          <cylinderGeometry args={[0.07, 0.08, 1.2, 6]} />
        </mesh>
        <TagBoard text="?" y={1.45} color={PALETTE.holz} />
      </group>
      {target && (
        <group ref={marker} position-y={5.3}>
          <mesh geometry={heartGeometry()} material={flat(PALETTE.gold)} scale={1.1} />
        </group>
      )}
    </group>
  )
}

function SiteView({ site }: { site: Site }) {
  const open = useGift((s) => s.done.includes(site.id))
  const target = useGift((s) => s.stage === 'weg' && currentChapter(s)?.id === site.id)
  const grow = useRef<THREE.Group>(null)
  const vane = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const u = useGift.getState().unlock
    if (grow.current) {
      let k = 1
      if (u?.id === site.id) {
        const age = (performance.now() - u.at - 350) / 950
        k = age <= 0 ? 0.001 : age >= 1 ? 1 : Math.max(0.001, easeOutBack(age))
      }
      grow.current.scale.set(k, k * (1 + (1 - Math.min(1, k)) * 0.3), k)
    }
    if (vane.current) vane.current.rotation.y = clock.elapsedTime * 0.8
  })
  return (
    <group position={[site.x, 0, site.z]} rotation-y={site.rot}>
      {open ? (
        <group ref={grow}>
          <Cottage haus={site.chapter.haus} />
          <mesh ref={vane} geometry={heartGeometry()} material={toon(PALETTE.koralle)} position-y={4.95} scale={0.62} castShadow />
        </group>
      ) : (
        <Sleeping target={target} />
      )}
    </group>
  )
}

export function Sites() {
  return (
    <>
      {sites.map((s) => (
        <SiteView key={s.id} site={s} />
      ))}
    </>
  )
}
