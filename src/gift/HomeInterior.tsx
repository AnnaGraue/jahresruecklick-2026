import { RoundedBox } from '@react-three/drei'
import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { flat, toon } from '../materials/toon'
import { StaticMerge } from '../scene/StaticMerge'
import { FRAME_SLOTS, frameSlot } from './actions'
import { HOME } from './config'
import { heartGeometry } from './shapes'
import { chapterById, photoUrl } from './story'
import { useGift } from './store'

/** Bilderrahmen: zeigt das erste Foto des Kapitels (oder ein Herz, solange das Foto fehlt) */
function Frame({ id, index }: { id: string; index: number }) {
  const [tex, setTex] = useState<THREE.Texture | null>(null)
  const file = chapterById.get(id)?.fotos[0]?.datei
  useEffect(() => {
    if (!file) return
    let alive = true
    let loaded: THREE.Texture | null = null
    new THREE.TextureLoader().load(
      photoUrl(file),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace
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
      <RoundedBox args={[1.25, 1.0, 0.08]} radius={0.04} smoothness={2} material={toon('#ffffff')} castShadow />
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

/** Das gemeinsame Zuhause von innen: wie ein Puppenhaus, vorn offen. */
export function HomeInterior() {
  const visible = useGift((s) => s.scene === 'home')
  const done = useGift((s) => s.done)
  const wood = toon('#e4b97f')
  const wall = toon('#fff3da')
  return (
    <group position={[HOME.x, 0, HOME.z]} visible={visible}>
      {/* dunkler Hintergrund rundherum */}
      <mesh>
        <boxGeometry args={[90, 60, 90]} />
        <meshBasicMaterial color="#3b2c4d" side={THREE.BackSide} />
      </mesh>
      <StaticMerge>
        {/* Boden mit Dielen */}
        <RoundedBox args={[7.2, 0.3, 7.2]} radius={0.1} smoothness={2} position={[0, -0.15, 0]} material={wood} receiveShadow />
        {[-2.4, -1.2, 0, 1.2, 2.4].map((x) => (
          <mesh key={x} material={toon('#d6a96d')} position={[x, 0.004, 0]} rotation-x={-Math.PI / 2}>
            <planeGeometry args={[0.05, 6.8]} />
          </mesh>
        ))}
        {/* Wände */}
        <RoundedBox args={[7.2, 5.8, 0.3]} radius={0.1} smoothness={2} position={[0, 2.9, -3.45]} material={wall} receiveShadow />
        <RoundedBox args={[0.3, 5.8, 7.2]} radius={0.1} smoothness={2} position={[-3.45, 2.9, 0]} material={toon('#f9e7c6')} receiveShadow />
        <RoundedBox args={[0.3, 5.8, 7.2]} radius={0.1} smoothness={2} position={[3.45, 2.9, 0]} material={toon('#f9e7c6')} receiveShadow />
        <mesh material={toon('#e7cfa2')} position={[0, 0.16, -3.28]}>
          <boxGeometry args={[6.6, 0.3, 0.06]} />
        </mesh>
        {/* Teppich */}
        <mesh material={toon('#ff9db0')} position={[0.2, 0.02, 0.5]} rotation-x={-Math.PI / 2} receiveShadow>
          <circleGeometry args={[1.8, 40]} />
        </mesh>
        <mesh material={toon(PALETTE.creme)} position={[0.2, 0.03, 0.5]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[1.15, 1.35, 40]} />
        </mesh>
        {/* Sofa */}
        <group position={[-1.3, 0, -2.45]} scale={0.8}>
          <RoundedBox args={[3.3, 0.6, 1.3]} radius={0.22} smoothness={3} position-y={0.42} material={toon('#5fb6a8')} castShadow />
          <RoundedBox args={[3.3, 1.1, 0.45]} radius={0.2} smoothness={3} position={[0, 0.95, -0.45]} material={toon('#4fa598')} castShadow />
          <RoundedBox args={[0.45, 0.75, 1.3]} radius={0.2} smoothness={3} position={[-1.55, 0.72, 0]} material={toon('#4fa598')} castShadow />
          <RoundedBox args={[0.45, 0.75, 1.3]} radius={0.2} smoothness={3} position={[1.55, 0.72, 0]} material={toon('#4fa598')} castShadow />
          <RoundedBox args={[0.7, 0.6, 0.3]} radius={0.14} smoothness={2} position={[-0.7, 0.98, -0.12]} rotation-x={-0.3} material={toon(PALETTE.gold)} />
          <RoundedBox args={[0.7, 0.6, 0.3]} radius={0.14} smoothness={2} position={[0.6, 0.98, -0.12]} rotation-x={-0.3} material={toon(PALETTE.koralle)} />
        </group>
        {/* Regal mit Büchern an der rechten Wand */}
        <group position={[2.95, 0, -0.6]} rotation-y={-Math.PI / 2} scale={0.8}>
          <RoundedBox args={[1.9, 2.7, 0.8]} radius={0.08} smoothness={2} position-y={1.35} material={toon(PALETTE.holz)} castShadow />
          {[0.75, 1.5, 2.25].map((y, r) => (
            <group key={y} position={[0, y, 0.3]}>
              <mesh material={toon('#f3ddb4')}>
                <boxGeometry args={[1.65, 0.6, 0.3]} />
              </mesh>
              {[-0.6, -0.36, -0.14, 0.1, 0.36, 0.58].map((x, i) => (
                <mesh key={x} material={toon(['#ff4f6d', '#3b8fe3', '#ffd23f', '#5fb6a8', '#b79cff', '#ff8a3d'][(i + r * 2) % 6])} position={[x, -0.03 - (i % 2) * 0.04, 0.12]}>
                  <boxGeometry args={[0.17, 0.46 - (i % 2) * 0.08, 0.26]} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
        {/* Pflanze */}
        <group position={[-2.7, 0, 1.4]}>
          <mesh material={toon('#e08a5b')} position-y={0.35} castShadow>
            <cylinderGeometry args={[0.42, 0.3, 0.7, 12]} />
          </mesh>
          {[
            [0, 1.25, 0, 0.6],
            [0.35, 0.95, 0.1, 0.42],
            [-0.3, 1.0, -0.1, 0.44],
          ].map(([x, y, z, r], i) => (
            <mesh key={i} material={toon('#5fb06a')} position={[x, y, z]} castShadow>
              <icosahedronGeometry args={[r, 1]} />
            </mesh>
          ))}
        </group>
        {/* Stehlampe */}
        <group position={[2.85, 0, -2.85]}>
          <mesh material={toon('#a8713f')} position-y={0.06}>
            <cylinderGeometry args={[0.3, 0.34, 0.12, 12]} />
          </mesh>
          <mesh material={toon('#a8713f')} position-y={0.95}>
            <cylinderGeometry args={[0.05, 0.05, 1.8, 6]} />
          </mesh>
          <mesh material={flat('#ffe39a')} position-y={1.95}>
            <cylinderGeometry args={[0.26, 0.42, 0.5, 14]} />
          </mesh>
        </group>
        {/* Fußmatte am Ausgang */}
        <RoundedBox args={[1.7, 0.06, 0.8]} radius={0.03} smoothness={1} position={[0, 0.03, 3.0]} material={toon(PALETTE.koralle)} />
      </StaticMerge>
      {done.slice(0, FRAME_SLOTS).map((id, i) => (
        <Frame key={id} id={id} index={i} />
      ))}
    </group>
  )
}
