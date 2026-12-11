import { Canvas } from '@react-three/fiber'
import { CAMERA, ISLAND } from '../config'
import { Player } from '../player/Player'
import { TapControls } from '../player/TapControls'
import { Butterflies } from './Butterflies'
import { CameraRig } from './CameraRig'
import { DebugStats, exposeDebugHooks } from './DebugStats'
import { Harbor } from './Harbor'
import { Island } from './Island'
import { House } from './landmarks/House'
import { Lights } from './Lights'
import { MonthSigns } from './MonthSigns'
import { Nature } from './Nature'
import { Sky, SKY } from './Sky'
import { SeasonParticles } from './SeasonParticles'
import { StaticMerge } from './StaticMerge'
import { Stations } from './Stations'
import { Culled } from './useHorizonCull'
import { Water } from './Water'

const debug = typeof location !== 'undefined' && location.search.includes('debug')
if (debug) exposeDebugHooks()

export function Scene() {
  return (
    <Canvas
      flat
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ fov: CAMERA.fov, near: 0.3, far: 900, position: [0, 6, 25] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      style={{ touchAction: 'none' }}
    >
      <fog attach="fog" args={[SKY.fog, 75, 160]} />
      <Sky />
      <Lights />
      <Water />
      <Island />
      <Culled x={0} z={ISLAND.radius + 3} radius={7} height={3}>
        <StaticMerge>
          <Harbor />
        </StaticMerge>
      </Culled>
      <Culled x={0} z={0} radius={4} height={6}>
        <StaticMerge>
          <House />
        </StaticMerge>
      </Culled>
      <Nature />
      <MonthSigns />
      <Stations />
      <Player />
      <SeasonParticles />
      <Butterflies />
      <CameraRig />
      <TapControls />
      {debug && <DebugStats />}
    </Canvas>
  )
}
