import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { isStampable } from '../data/journal'
import { flat } from '../materials/toon'
import { useGame } from '../store/game'
import { stations, type PlacedStation } from '../world/layout'
import { Fernsehturm } from './landmarks/Fernsehturm'
import { HeartLandmark } from './landmarks/HeartLandmark'
import { LocalMarker } from './landmarks/LocalMarker'

/** Ort-ID → Wahrzeichen-Komponente (Maße stehen in world/landmarkMeta.ts) */
const LANDMARKS: Record<string, () => ReactNode> = {
  berlin: () => <Fernsehturm />,
  stuttgart: () => <HeartLandmark />,
}

function starGeometry() {
  const s = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.17 : 0.4
    const a = (i / 10) * Math.PI * 2
    const x = Math.sin(a) * r
    const y = Math.cos(a) * r
    if (i) s.lineTo(x, y)
    else s.moveTo(x, y)
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 })
  g.center()
  return g
}

const SPARKS = 10

function Station({ st, starGeo, sparkGeo }: { st: PlacedStation; starGeo: THREE.BufferGeometry; sparkGeo: THREE.BufferGeometry }) {
  const body = useRef<THREE.Group>(null)
  const star = useRef<THREE.Mesh>(null)
  const sparks = useRef<THREE.Group>(null)
  const anim = useRef({ near: 0, bounce: 0, wasOpen: false })
  const stamps = useGame((s) => s.stamps)
  const open = useGame((s) => s.dialog?.stationId === st.id)
  const near = useGame((s) => s.nearStationId === st.id)
  const hasNew = st.items.some((it) => isStampable(it) && !stamps.includes(it.id))

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    const a = anim.current
    a.near = THREE.MathUtils.damp(a.near, near || open ? 1 : 0, 6, dt)
    if (open && !a.wasOpen) a.bounce = 1
    a.wasOpen = open
    a.bounce = Math.max(0, a.bounce - dt * 2.2)
    // Squash-and-Stretch beim Öffnen
    if (body.current) {
      const b = Math.sin(a.bounce * Math.PI * 3) * a.bounce * 0.12
      body.current.scale.set(1 - b * 0.5, 1 + b, 1 - b * 0.5)
    }
    if (star.current) {
      star.current.visible = hasNew
      star.current.position.y = st.height + 0.9 + Math.sin(t * 2.2) * 0.18
      star.current.rotation.y = t * (1.2 + a.near * 3)
      const s = 1 + a.near * 0.35
      star.current.scale.setScalar(s)
    }
    if (sparks.current) {
      sparks.current.visible = a.near > 0.02
      sparks.current.children.forEach((c, i) => {
        const k = (t * 0.5 + i / SPARKS) % 1
        const ang = i * 2.39996 + t * 0.4
        const r = st.radius + 0.4 + Math.sin(i * 7.1) * 0.3
        c.position.set(Math.cos(ang) * r, 0.3 + k * st.height * 0.9, Math.sin(ang) * r)
        c.scale.setScalar(a.near * Math.sin(k * Math.PI) * (0.6 + (i % 3) * 0.25))
        c.rotation.set(t * 2 + i, t * 3, 0)
      })
    }
  })

  const content =
    st.type === 'landmark' && st.placeId && LANDMARKS[st.placeId] ? LANDMARKS[st.placeId]() : <LocalMarker kind={st.items[0].kind} />

  return (
    <group position={[st.x, 0, st.z]}>
      <group ref={body} rotation-y={st.yaw}>
        {content}
      </group>
      <mesh ref={star} geometry={starGeo} material={flat(PALETTE.gold)} />
      <group ref={sparks}>
        {Array.from({ length: SPARKS }, (_, i) => (
          <mesh key={i} geometry={sparkGeo} material={flat(i % 3 ? '#fff6c9' : PALETTE.gold)} />
        ))}
      </group>
    </group>
  )
}

/** Alle Stationen aus den Daten, mit Stern (noch nicht gesammelt) und Funkeln (in der Nähe) */
export function Stations() {
  const starGeo = useMemo(starGeometry, [])
  const sparkGeo = useMemo(() => new THREE.OctahedronGeometry(0.12, 0), [])
  return (
    <group>
      {stations.map((st) => (
        <Station key={st.id} st={st} starGeo={starGeo} sparkGeo={sparkGeo} />
      ))}
    </group>
  )
}
