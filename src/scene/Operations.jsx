// Store operations made visible: the business engine tick, entrance shutters
// and lighting following opening hours, the delivery truck + forklift cycle at
// dock 2, the baler, wet-floor signs on spills, out-of-order kiosks, flags in the wind.
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sim } from '../world/sim'
import { KIOSKS } from '../world/layout'
import { DOORS_X, FACADE_Z } from '../world/building'
import { DOCKS } from '../world/backOfHouse'
import { attachEngine, tickEngine } from '../biz/engine'
import { useBiz } from '../biz/store'
import { crowdRef } from './People'
import { sfx } from '../audio/engine'
import { makeTruck } from '../world/cartoon'

const DOCK_X = DOCKS[1]
const TRUCK_DOCKED = -57.6
const TRUCK_AWAY = -104
const STAGE = { x: -26.4, z: -44.6 } // where unloaded pallets are set down
const lerp = THREE.MathUtils.lerp
const ease = (t) => t * t * (3 - 2 * t)

function useMats() {
  return useMemo(
    () => ({
      white: new THREE.MeshStandardMaterial({ color: '#f5f5f5', roughness: 0.45 }),
      cab: new THREE.MeshStandardMaterial({ color: '#0b3a7e', roughness: 0.25, metalness: 0.3 }),
      glass: new THREE.MeshStandardMaterial({ color: '#1d2630', roughness: 0.1, metalness: 0.5 }),
      tyre: new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.9 }),
      chassis: new THREE.MeshStandardMaterial({ color: '#37474f', roughness: 0.6 }),
      red: new THREE.MeshStandardMaterial({ color: '#e30613', roughness: 0.4 }),
      yellow: new THREE.MeshStandardMaterial({ color: '#ffd600', roughness: 0.5 }),
      dark: new THREE.MeshStandardMaterial({ color: '#263238', roughness: 0.5, metalness: 0.6 }),
      pallet: new THREE.MeshStandardMaterial({ color: '#a1887f', roughness: 0.9 }),
      carton: new THREE.MeshStandardMaterial({ color: '#c8a27a', roughness: 0.85 }),
      shutter: new THREE.MeshStandardMaterial({ color: '#9aa5b1', roughness: 0.45, metalness: 0.7 }),
      puddle: new THREE.MeshStandardMaterial({ color: '#9fc7e8', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55, depthWrite: false }),
      alert: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a2a').multiplyScalar(1.6), toneMapped: false }),
      green: new THREE.MeshStandardMaterial({ color: '#2e7d32', roughness: 0.5 }),
      flag: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, side: THREE.DoubleSide }),
      pole: new THREE.MeshStandardMaterial({ color: '#c0c7cf', roughness: 0.3, metalness: 0.9 }),
    }),
    [],
  )
}

function Pallet({ m, ...props }) {
  return (
    <group {...props}>
      <mesh material={m.pallet} position={[0, 0.07, 0]}>
        <boxGeometry args={[1.2, 0.14, 1.0]} />
      </mesh>
      <mesh material={m.carton} position={[0, 0.55, 0]}>
        <boxGeometry args={[1.15, 0.82, 0.95]} />
      </mesh>
    </group>
  )
}

/** Delivery truck at dock 2 + forklift unloading pallets to the staging area. */
function Delivery({ m }) {
  const truck = useRef()
  const truckModel = useMemo(() => makeTruck('#0b4ea2'), [])
  const lastZ = useRef(TRUCK_AWAY)
  const fork = useRef()
  const carried = useRef()
  const staged = useRef([])
  const st = useRef({ trip: 0, phase: 0, stagedN: 0, clearT: 0 })
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const T = sim.truck
    const s = st.current
    if (!T) return
    T.t += dt
    let z = TRUCK_AWAY
    if (T.state === 'arriving') {
      const k = Math.min(1, T.t / 8)
      z = lerp(TRUCK_AWAY, TRUCK_DOCKED, ease(k))
      if (k >= 1) {
        T.state = 'unloading'
        T.t = 0
        s.trip = 0
        s.phase = 0
        sfx('clank')
      }
    } else if (T.state === 'unloading' || T.state === 'unloaded') z = TRUCK_DOCKED
    else if (T.state === 'leaving') {
      const k = Math.min(1, T.t / 7)
      z = lerp(TRUCK_DOCKED, TRUCK_AWAY, ease(k))
      if (k >= 1) {
        T.state = 'away'
        T.t = 0
        s.clearT = 25
      }
    }
    // wheels roll with the distance driven
    for (const w of truckModel.userData.wheels) w.rotation.x -= (z - lastZ.current) / truckModel.userData.wheelR
    lastZ.current = z
    if (truck.current) {
      truck.current.position.z = z
      truck.current.visible = T.state !== 'away'
    }
    // forklift: dock leveller ↔ staging area, one pallet per trip (≈4 s)
    const from = { x: DOCK_X, z: -49.6 }
    let fx = from.x
    let fz = from.z
    let load = false
    if (T.state === 'unloading') {
      s.phase += dt / 4
      if (s.phase >= 1) {
        s.phase = 0
        s.trip++
        T.unloaded = s.trip
        s.stagedN = Math.min(6, s.stagedN + 1)
        sfx('clank', 0.6)
        if (s.trip >= T.pallets) {
          T.state = 'unloaded' // the engine receives the purchase order
          T.t = 0
        }
      }
      const p = s.phase
      const k = p < 0.5 ? ease(p * 2) : ease(1 - (p - 0.5) * 2)
      fx = lerp(from.x, STAGE.x - 1.4, k)
      fz = lerp(from.z, STAGE.z, k)
      load = p < 0.5
    }
    if (fork.current) {
      const g = fork.current
      const nx = lerp(g.position.x, fx, 0.25)
      const nz = lerp(g.position.z, fz, 0.25)
      const dx = nx - g.position.x
      const dz = nz - g.position.z
      if (Math.hypot(dx, dz) > 0.002) g.rotation.y = Math.atan2(dx, dz) + (load ? 0 : Math.PI)
      g.position.set(nx, 0, nz)
    }
    if (carried.current) carried.current.visible = load
    // staged pallets are moved into the racks a while after the truck leaves
    if (s.clearT > 0) {
      s.clearT -= dt
      if (s.clearT <= 0) s.stagedN = 0
    }
    staged.current.forEach((p, i) => p && (p.visible = i < s.stagedN))
  })
  return (
    <>
      <group ref={truck} position={[DOCK_X, 0, TRUCK_AWAY]} visible={false}>
        <primitive object={truckModel} />
      </group>
      <group ref={fork} position={[DOCK_X, 0, -49.6]}>
        <mesh material={m.yellow} position={[0, 0.6, -0.3]}>
          <boxGeometry args={[0.9, 1.2, 1.4]} />
        </mesh>
        <mesh material={m.dark} position={[0, 1.6, 0.45]}>
          <boxGeometry args={[0.8, 2.0, 0.08]} />
        </mesh>
        <mesh material={m.dark} position={[0, 0.1, 1.0]}>
          <boxGeometry args={[0.8, 0.06, 1.1]} />
        </mesh>
        <group ref={carried} position={[0, 0.16, 1.05]}>
          <Pallet m={m} />
        </group>
      </group>
      {Array.from({ length: 6 }, (_, i) => (
        <group key={i} ref={(el) => (staged.current[i] = el)} position={[STAGE.x + (i % 3) * 1.35, 0, STAGE.z + Math.floor(i / 3) * 1.15]} visible={false}>
          <Pallet m={m} />
        </group>
      ))}
    </>
  )
}

/** Entrance roller shutters + store lighting follow opening hours. */
function OpeningHours({ m, res }) {
  const shutter = useRef()
  const neonBase = useMemo(() => res.materials.neon.color.clone(), [res])
  const k = useRef(sim.open ? 0 : 1)
  useFrame((_, dt) => {
    const target = sim.time >= 8.5 && sim.time < 21 ? 0 : 1
    k.current = lerp(k.current, target, Math.min(1, dt * 0.8))
    const c = Math.max(0.02, k.current)
    if (shutter.current) {
      shutter.current.scale.y = c
      shutter.current.position.y = 3.95 - (3.9 * c) / 2
      shutter.current.visible = c > 0.03
    }
    // commercial lighting on while open, night lighting (≈30 %) when closed
    res.materials.neon.color.copy(neonBase).multiplyScalar(1 - k.current * 0.7)
  })
  const w = DOORS_X[1] - DOORS_X[0]
  return (
    <mesh ref={shutter} material={m.shutter} position={[(DOORS_X[0] + DOORS_X[1]) / 2, 2, FACADE_Z + 0.32]}>
      <boxGeometry args={[w, 3.9, 0.06]} />
    </mesh>
  )
}

/** Baler pressing cardboard in the recycling area. */
function Baler({ m }) {
  const plate = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime % 9
    const k = t < 3 ? 0 : t < 5 ? (t - 3) / 2 : t < 6 ? 1 : 1 - (t - 6) / 3
    if (plate.current) plate.current.position.y = 2.4 - Math.min(1, k) * 1.2
  })
  return (
    <mesh ref={plate} material={m.dark} position={[12.5, 2.4, -47.72]}>
      <boxGeometry args={[1.5, 0.12, 0.12]} />
    </mesh>
  )
}

/** Wet-floor signs on spills, red "out of order" lamps on broken kiosks. */
function Markers({ m }) {
  const spills = useRef([])
  const kiosks = useRef([])
  useFrame(({ clock }) => {
    spills.current.forEach((g, i) => {
      if (!g) return
      const s = sim.spills[i]
      g.visible = !!s
      if (s) g.position.set(s.x, 0, s.z)
    })
    const blink = Math.sin(clock.elapsedTime * 6) > 0
    kiosks.current.forEach((g, i) => g && (g.visible = sim.kiosksDown.has(KIOSKS[i].number) && blink))
  })
  return (
    <>
      {Array.from({ length: 8 }, (_, i) => (
        <group key={i} ref={(el) => (spills.current[i] = el)} visible={false}>
          <mesh material={m.puddle} rotation-x={-Math.PI / 2} position={[0, 0.012, 0]}>
            <circleGeometry args={[0.55, 20]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} material={m.yellow} position={[0.7, 0.32, s * 0.09]} rotation-x={s * 0.28}>
              <boxGeometry args={[0.3, 0.64, 0.02]} />
            </mesh>
          ))}
        </group>
      ))}
      {KIOSKS.map((k, i) => (
        <mesh key={k.number} ref={(el) => (kiosks.current[i] = el)} material={m.alert} position={[k.x, 2.05, k.z]} visible={false}>
          <sphereGeometry args={[0.09, 10, 8]} />
        </mesh>
      ))}
    </>
  )
}

/** Carrefour flags in front of the entrance, waving with the wind. */
function Flags({ m, res }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.8, 1.1, 12, 6)
    g.translate(0.9, 0, 0)
    return g
  }, [])
  const base = useMemo(() => geo.attributes.position.array.slice(), [geo])
  const flagMat = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 160
    const x = c.getContext('2d')
    x.fillStyle = '#ffffff'
    x.fillRect(0, 0, 256, 160)
    x.fillStyle = '#0b4ea2'
    x.fillRect(0, 0, 128, 160)
    x.fillStyle = '#e30613'
    x.fillRect(128, 0, 128, 160)
    x.fillStyle = '#ffffff'
    x.font = '900 34px system-ui, sans-serif'
    x.textAlign = 'center'
    x.fillText('CARREFOUR', 128, 92)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide })
  }, [])
  useFrame(({ clock }) => {
    const wind = sim.weather?.wind ?? 0.2
    const a = geo.attributes.position
    const t = clock.elapsedTime * (2 + wind * 5)
    for (let i = 0; i < a.count; i++) {
      const x = base[i * 3]
      a.setZ(i, Math.sin(x * 2.4 - t) * x * (0.05 + wind * 0.16))
      a.setY(i, base[i * 3 + 1] - x * (1 - Math.min(1, wind * 1.6)) * 0.18)
    }
    a.needsUpdate = true
    geo.computeVertexNormals()
  })
  void m
  void res
  return (
    <>
      {[12.5, 14.3, 16.1].map((x) => (
        <group key={x} position={[x, 0, FACADE_Z + 3.2]}>
          <mesh material={m.pole} position={[0, 3, 0]}>
            <cylinderGeometry args={[0.04, 0.05, 6, 10]} />
          </mesh>
          <mesh geometry={geo} material={flagMat} position={[0.04, 5.35, 0]} />
        </group>
      ))}
    </>
  )
}

export default function Operations({ res }) {
  const m = useMats()
  useEffect(() => {
    attachEngine({ redrawTags: res.redrawTags, crowdRef })
    if (import.meta.env.DEV) window.__ops = { sim, useBiz }
  }, [res])
  const acc = useRef(0)
  useFrame((_, dt) => {
    acc.current += Math.min(dt, 0.1)
    if (acc.current < 1) return
    if (!sim.paused) tickEngine(acc.current)
    acc.current = 0
  })
  return (
    <>
      <Delivery m={m} />
      <OpeningHours m={m} res={res} />
      <Baler m={m} />
      <Markers m={m} />
      <Flags m={m} res={res} />
    </>
  )
}
