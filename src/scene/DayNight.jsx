import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { sim, tickOrders } from '../world/sim'
import { insideBuilding } from '../world/building'
import { input } from '../state/useStore'
import { nightMats } from './Dynamic'
import Instanced from './Instanced'
import { weatherFx } from './Weather'

const OVERCAST = new THREE.Color('#8a949e')
const FLASH = new THREE.Color('#eef3ff')

const DAY = { top: new THREE.Color('#3f86d9'), hor: new THREE.Color('#cfe5f7') }
const DUSK = { top: new THREE.Color('#3b3f7a'), hor: new THREE.Color('#f39a5b') }
const NIGHT = { top: new THREE.Color('#020611'), hor: new THREE.Color('#0d1a33') }
const INSIDE_FOG = new THREE.Color('#d3d9e1')

/** Sky colours for an hour of the day. */
export function skyAt(h) {
  const elev = Math.sin(((h - 6) / 12) * Math.PI) // 1 at noon, <0 at night
  const top = new THREE.Color()
  const hor = new THREE.Color()
  if (elev > 0.25) {
    const k = Math.min(1, (elev - 0.25) / 0.4)
    top.copy(DUSK.top).lerp(DAY.top, k)
    hor.copy(DUSK.hor).lerp(DAY.hor, k)
  } else if (elev > -0.15) {
    const k = (elev + 0.15) / 0.4
    top.copy(NIGHT.top).lerp(DUSK.top, k)
    hor.copy(NIGHT.hor).lerp(DUSK.hor, k)
  } else {
    top.copy(NIGHT.top)
    hor.copy(NIGHT.hor)
  }
  return { top, hor, elev, light: THREE.MathUtils.clamp(elev * 1.6 + 0.3, 0.12, 1) }
}

/** Day/night cycle: sky dome, sun & moon, stars, windows, exterior dimming, street lights. */
export default function DayNight({ extMats, park, windows, res }) {
  const { scene } = useThree()
  const sky = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float k = smoothstep(-0.05, 0.6, vP.y); gl_FragColor = vec4(mix(hor, top, k), 1.0); }',
      }),
    [],
  )
  const winMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#cfe5f7', toneMapped: false, side: THREE.DoubleSide }), [])
  const stars = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pts = []
    for (let i = 0; i < 900; i++) {
      const a = Math.random() * Math.PI * 2
      const e = Math.random() * 0.9 + 0.08
      pts.push(Math.cos(a) * Math.cos(e) * 130, Math.sin(e) * 130, Math.sin(a) * Math.cos(e) * 130)
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
    return g
  }, [])
  const starMat = useMemo(() => new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false }), [])
  const sun = useRef()
  const moon = useRef()
  const domeRef = useRef()

  const winData = useMemo(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const list = []
    for (const w of windows) {
      const nx = Math.sin(w.ry)
      const nz = Math.cos(w.ry)
      for (const s of [-1, 1]) {
        m.compose(new THREE.Vector3(w.x + nx * s * 0.17, w.y, w.z + nz * s * 0.17), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), w.ry), new THREE.Vector3(w.w, w.h, 1))
        list.push(...m.elements)
      }
    }
    return { matrices: new Float32Array(list), count: list.length / 16 }
  }, [windows])

  const fog = useRef(scene.fog)
  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    if (!sim.paused) {
      const before = sim.time
      sim.time += (dt * sim.speed) / 60
      tickOrders(dt * sim.speed)
      if (sim.time >= 24) {
        sim.time -= 24
        sim.day++
        // roll today's sales into the 14-day history
        sim.hourlySales.forEach((h, i) => {
          sim.history[i].shift()
          sim.history[i].push(Math.round(h.reduce((s, v) => s + v, 0)))
          h.fill(0)
        })
      }
      void before
    }
    const s = skyAt(sim.time)
    // overcast skies are greyer and darker; lightning flashes light everything up
    const W = sim.weather
    if (W) {
      const c = W.clouds * 0.75
      s.top.lerp(OVERCAST, c * Math.max(0.2, s.light)).multiplyScalar(1 - W.rain * 0.35)
      s.hor.lerp(OVERCAST, c * 0.7 * Math.max(0.2, s.light)).multiplyScalar(1 - W.rain * 0.25)
      s.light *= 1 - W.clouds * 0.3 - W.rain * 0.15
      if (weatherFx.flash > 0) {
        s.top.lerp(FLASH, weatherFx.flash * 0.8)
        s.hor.lerp(FLASH, weatherFx.flash * 0.8)
        s.light = Math.min(1.4, s.light + weatherFx.flash)
      }
      if (sun.current) sun.current.scale.setScalar(1 - Math.min(0.95, W.clouds))
    }
    sky.uniforms.top.value.copy(s.top)
    sky.uniforms.hor.value.copy(s.hor)
    domeRef.current?.position.copy(state.camera.position)
    // sun & moon on an east→west arc
    const a = ((sim.time - 6) / 12) * Math.PI
    if (sun.current) {
      sun.current.position.set(state.camera.position.x + Math.cos(a) * 110, Math.sin(a) * 110, state.camera.position.z - 50)
      sun.current.visible = s.elev > -0.1
    }
    if (moon.current) {
      moon.current.position.set(state.camera.position.x - Math.cos(a) * 110, -Math.sin(a) * 110, state.camera.position.z - 60)
      moon.current.visible = s.elev < 0.1
    }
    starMat.opacity = THREE.MathUtils.clamp(-s.elev * 3, 0, 0.9)
    // windows show the sky (slightly brighter so they read as glazing)
    winMat.color.copy(s.hor).lerp(s.top, 0.35).multiplyScalar(s.light > 0.5 ? 1.15 : 1.4)
    // exterior materials follow daylight
    const k = s.light
    for (const m of Object.values(extMats)) if (m.color && !m.isMeshBasicMaterial) m.color.setScalar(k)
    if (park) park.color.setScalar(k)
    const night = THREE.MathUtils.clamp((0.55 - k) / 0.35, 0, 1)
    if (nightMats.pool) nightMats.pool.opacity = night * 0.35
    if (nightMats.lamp) nightMats.lamp.color.setScalar(0.25 + night * 1.6)
    // fog: neutral indoors, sky-tinted outdoors
    const f = fog.current
    if (f) {
      const inside = insideBuilding(input.player.x, input.player.z)
      if (inside) {
        f.color.lerp(INSIDE_FOG, 0.1)
        f.near = THREE.MathUtils.lerp(f.near, 28, 0.1)
        f.far = THREE.MathUtils.lerp(f.far, 85, 0.1)
      } else {
        f.color.lerp(s.hor, 0.1)
        f.near = THREE.MathUtils.lerp(f.near, 70, 0.1)
        f.far = THREE.MathUtils.lerp(f.far, 260, 0.1)
      }
    }
  })

  return (
    <>
      <mesh ref={domeRef} material={sky} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[140, 32, 16]} />
      </mesh>
      <points geometry={stars} material={starMat} frustumCulled={false} />
      <mesh ref={sun}>
        <sphereGeometry args={[5, 16, 12]} />
        <meshBasicMaterial color="#fff3c4" toneMapped={false} fog={false} />
      </mesh>
      <mesh ref={moon}>
        <sphereGeometry args={[3.2, 16, 12]} />
        <meshBasicMaterial color="#e8eefc" toneMapped={false} fog={false} />
      </mesh>
      <Instanced geometry={res.geometries.plane} material={winMat} data={winData} />
    </>
  )
}
