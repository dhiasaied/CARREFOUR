import { Suspense, useCallback, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { EYE, SPAWN, generateLayout } from '../world/layout'
import { getResources } from '../world/resources'
import { insideBuilding } from '../world/building'
import { seasonFor } from '../world/events'
import { input, useStore } from '../state/useStore'
import StoreShell from './StoreShell'
import { Cabinets, CeilingLights, Kiosks, Produce, Shelving, Signs } from './Fixtures'
import Products from './Products'
import Player from './Player'
import Cart3D from './Cart3D'
import Interaction from './Interaction'
import Stats from './Stats'
import People from './People'
import Dynamic from './Dynamic'
import Security from './Security'
import DayNight from './DayNight'
import Operations from './Operations'
import Weather from './Weather'
import Soundscape from './Soundscape'
import Cartoon from './Cartoon'
import { setProductSpots } from '../world/nav'
import { dyn } from '../world/dynamic'
import { Decals, Hotspots, PropBatch, Season, buildWorld, useWorldMaterials } from './WorldProps'

/** Image-based lighting baked once from rows of tube "lightformers" → glossy PBR reflections. */
function StoreEnvironment() {
  const rows = [-14, -10.5, -6.3, -2.1, 2.1, 6.3, 10.5, 15]
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={['#9aa3ad']} />
      {rows.map((x) => (
        <Lightformer key={x} form="rect" intensity={3.2} color="#f4f8ff" position={[x, 5, 0]} rotation-x={Math.PI / 2} scale={[0.35, 60, 1]} />
      ))}
      <Lightformer form="rect" intensity={0.8} color="#dfe6ee" position={[0, 2, -30]} scale={[60, 4, 1]} />
      <Lightformer form="rect" intensity={1.2} color="#e8f4ff" position={[0, 2, 30]} rotation-y={Math.PI} scale={[60, 4, 1]} />
      <Lightformer form="rect" intensity={0.5} color="#c7ced6" position={[0, -1, 0]} rotation-x={-Math.PI / 2} scale={[60, 60, 1]} />
    </Environment>
  )
}

/** Falling snow around the shopper when outside during the Christmas season. */
function Snow() {
  const ref = useRef()
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(1500 * 3)
    for (let i = 0; i < 1500; i++) p.set([(Math.random() - 0.5) * 60, Math.random() * 20, (Math.random() - 0.5) * 60], i * 3)
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [])
  useFrame((_, dt) => {
    const pts = ref.current
    if (!pts) return
    pts.visible = !insideBuilding(input.player.x, input.player.z)
    pts.position.set(input.player.x, 0, input.player.z)
    const a = geo.attributes.position
    for (let i = 0; i < a.count; i++) {
      let y = a.getY(i) - dt * 1.2
      if (y < 0) y = 20
      a.setY(i, y)
    }
    a.needsUpdate = true
  })
  return (
    <points ref={ref} geometry={geo} frustumCulled={false}>
      <pointsMaterial color="#ffffff" size={0.08} transparent opacity={0.85} depthWrite={false} />
    </points>
  )
}

function World() {
  const gl = useThree((s) => s.gl)
  const quality = useStore((s) => s.quality)
  const seasonSetting = useStore((s) => s.season)
  const res = useMemo(() => getResources(gl), [gl])
  // Layout depends on quality (shelf depth rows); regenerate only when it changes.
  const layout = useMemo(() => generateLayout({ rows: quality === 'high' ? 2 : 1 }), [quality])
  const world = useMemo(() => buildWorld(), [])
  useMemo(() => setProductSpots(layout.productSpots), [layout])
  const mats = useWorldMaterials(res)
  const theme = seasonSetting === 'auto' ? seasonFor(new Date()) : seasonSetting
  const [seasonal, setSeasonal] = useState({ signs: [], snow: false })
  const onSeasonSigns = useCallback((signs, snow) => setSeasonal({ signs, snow }), [])
  const colliders = useMemo(() => [...layout.colliders, ...world.P.colliders], [layout, world])
  const signs = useMemo(() => [...layout.signs, ...world.P.signs, ...seasonal.signs], [layout, world, seasonal])
  const lights = useMemo(() => [...layout.lights, ...world.P.tubes], [layout, world])
  return (
    <>
      <StoreShell res={res} />
      <PropBatch buckets={world.buckets} res={res} mats={mats} />
      <Decals decals={world.P.decals} res={res} mats={mats} />
      <Hotspots hotspots={world.P.hotspots} res={res} />
      <Season theme={theme} res={res} mats={mats} onSigns={onSeasonSigns} />
      {seasonal.snow && <Snow />}
      <Shelving layout={layout} res={res} />
      <Cabinets layout={layout} res={res} />
      <Produce layout={layout} res={res} />
      <Kiosks res={res} />
      <Signs signs={signs} res={res} />
      <CeilingLights lights={lights} res={res} />
      <Products key={quality} layout={layout} res={res} />
      <Dynamic P={world.P} res={res} />
      <People layout={layout} />
      <Security />
      <DayNight extMats={mats.ext} park={mats.park} windows={world.P.windows} res={res} />
      <Operations res={res} />
      <Cartoon P={world.P} />
      <Weather park={mats.park} />
      <Soundscape />
      <Cart3D res={res} />
      <Player colliders={colliders} />
      <Interaction />
    </>
  )
}

export default function Experience() {
  const quality = useStore((s) => s.quality)
  const setQuality = useStore((s) => s.setQuality)
  const [dpr, setDpr] = useState(quality === 'high' ? 1.5 : 1)
  return (
    <Canvas
      style={{ position: 'fixed', inset: 0 }}
      dpr={dpr}
      gl={{ antialias: true, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 70, near: 0.05, far: 160, position: [SPAWN.x, EYE, SPAWN.z] }}
      onCreated={(state) => {
        const { gl, camera } = state
        dyn.three = state
        gl.toneMappingExposure = 0.92
        camera.layers.enable(1)
      }}
      aria-label="Vue 3D de l’hypermarché Carrefour"
      role="img"
    >
      <color attach="background" args={['#cfd6df']} />
      <fog attach="fog" args={['#d3d9e1', 70, 260]} />
      <hemisphereLight args={['#ffffff', '#aab3bd', 0.85]} />
      <directionalLight position={[4, 10, 6]} intensity={0.75} />
      <ambientLight intensity={0.15} />
      {/* Adaptive quality: lower DPR first, then drop reflections + depth rows if still slow */}
      <PerformanceMonitor
        onIncline={() => setDpr((d) => Math.min(quality === 'high' ? 1.75 : 1.25, d + 0.25))}
        onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))}
        flipflops={3}
        onFallback={() => setQuality('low')}
      />
      <Suspense fallback={null}>
        <StoreEnvironment />
        <World />
      </Suspense>
      <Stats />
    </Canvas>
  )
}
