import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../config'
import { isStampable, isToday, stationName } from '../data/journal'
import { flat } from '../materials/toon'
import { useGame } from '../store/game'
import { landmarkOf, stations, type PlacedStation } from '../world/layout'
import { Campfire } from './landmarks/Campfire'
import { DiscoBall } from './landmarks/DiscoBall'
import { Fernsehturm } from './landmarks/Fernsehturm'
import { Fireworks } from './landmarks/Fireworks'
import { HeartLandmark } from './landmarks/HeartLandmark'
import { Lantern } from './landmarks/Lantern'
import { Mountain } from './landmarks/Mountain'
import { PalmCake } from './landmarks/PalmCake'
import { PondBoat } from './landmarks/PondBoat'
import { Sailboat } from './landmarks/Sailboat'
import { Signpost } from './landmarks/Signpost'
import { Tent } from './landmarks/Tent'
import { Windmill } from './landmarks/Windmill'
import { HomeMarkers } from './landmarks/HomeMarkers'
import { StaticMerge } from './StaticMerge'
import { TagBoard } from './TagBoard'
import { useHorizonCull } from './useHorizonCull'

/** Ort-ID → Wahrzeichen-Komponente (Maße stehen in world/landmarkMeta.ts) */
const LANDMARKS: Record<string, () => ReactNode> = {
  berlin: () => <Fernsehturm />,
  stuttgart: () => <HeartLandmark />,
  karlsruhe: () => <PondBoat />,
  muenchen: () => <DiscoBall />,
  nl: () => <Windmill />,
  chemnitz: () => (
    <group scale={1.35}>
      <Campfire />
    </group>
  ),
  bcn: () => <PalmCake />,
  dbv: () => <Sailboat />,
  gva: () => <Tent />,
  zrh: () => <Mountain />,
  fr: () => <Fireworks />,
}

function stationContent(st: PlacedStation): ReactNode {
  if (st.type === 'landmark' && st.placeId && LANDMARKS[st.placeId]) return LANDMARKS[st.placeId]()
  if (st.type === 'revisit') {
    const target = landmarkOf(st.placeId)
    const toTarget = target ? Math.atan2(target.x - st.x, target.z - st.z) : 0
    // Brett zeigt in lokaler +x-Richtung; yaw so drehen, dass es zum Wahrzeichen zeigt
    const pointYaw = toTarget - st.yaw - Math.PI / 2
    return <Signpost label={stationName(st)} pointYaw={pointYaw} />
  }
  if (st.type === 'marker') return <Lantern />
  return null // Erlebnisse zuhause werden gesammelt instanziert (HomeMarkers)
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
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const star = useRef<THREE.Mesh>(null)
  const sparks = useRef<THREE.Group>(null)
  const anim = useRef({ near: 0, bounce: 0, wasOpen: false })
  const stamps = useGame((s) => s.stamps)
  const open = useGame((s) => s.dialog?.stationId === st.id)
  const near = useGame((s) => s.nearStationId === st.id)
  const hasNew = st.items.some((it) => isStampable(it) && !stamps.includes(it.id))

  useHorizonCull(root, st.x, st.z, st.radius + 1, st.height + 1.5)
  useFrame(({ clock }, dt) => {
    if (root.current && !root.current.visible) return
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

  const content = useMemo(() => stationContent(st), [st])
  const soon = st.items.every((it) => it.soon)
  const today = st.items.some((it) => isToday(it))

  return (
    <group ref={root} position={[st.x, 0, st.z]}>
      <group ref={body} rotation-y={st.yaw}>
        <StaticMerge>{content}</StaticMerge>
      </group>
      <mesh ref={star} geometry={starGeo} material={flat(PALETTE.gold)} />
      {today && <TagBoard text="Du bist hier" y={st.height + 2.1} color={PALETTE.koralle} bob />}
      {soon && <TagBoard text="Bald" y={Math.max(st.height * 0.5, 1.6)} x={st.radius + 0.6} color="#9fb0c8" />}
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
      <HomeMarkers />
    </group>
  )
}
