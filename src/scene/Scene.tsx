import { Canvas } from '@react-three/fiber'
import { CAMERA } from '../config'
import { Player } from '../player/Player'
import { TapControls } from '../player/TapControls'
import { CameraRig } from './CameraRig'
import { DebugStats, exposeDebugHooks } from './DebugStats'
import { Harbor } from './Harbor'
import { Island } from './Island'
import { House } from './landmarks/House'
import { Lights } from './Lights'
import { MonthSigns } from './MonthSigns'
import { Nature } from './Nature'
import { Sky, SKY } from './Sky'
import { Snow } from './Snow'
import { Stations } from './Stations'
import { Water } from './Water'

const debug = typeof location !== 'undefined' && location.search.includes('debug')
if (debug) void exposeDebugHooks()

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
      <Harbor />
      <House />
      <Nature />
      <MonthSigns />
      <Stations />
      <Player />
      <Snow />
      <CameraRig />
      <TapControls />
      {debug && <DebugStats />}
    </Canvas>
  )
}
