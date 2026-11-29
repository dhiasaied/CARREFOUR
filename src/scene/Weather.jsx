// Dynamic weather: drifting clouds, rain around the shopper when outdoors,
// wet car park, lightning flashes with thunder, wind for flags and trees.
// sim.weather.{clouds,rain,wind} ease toward the current type (set by the engine).
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sim } from '../world/sim'
import { insideBuilding } from '../world/building'
import { input } from '../state/useStore'
import { WEATHER } from '../biz/engine'
import { sfx } from '../audio/engine'

const DROPS = 2400

export const weatherFx = { flash: 0 }

export default function Weather({ park }) {
  const rain = useRef()
  const clouds = useRef()
  const rainGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const p = new Float32Array(DROPS * 6)
    for (let i = 0; i < DROPS; i++) {
      const x = (Math.random() - 0.5) * 50
      const y = Math.random() * 18
      const z = (Math.random() - 0.5) * 50
      p.set([x, y, z, x, y + 0.45, z], i * 6)
    }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3))
    return g
  }, [])
  const rainMat = useMemo(() => new THREE.LineBasicMaterial({ color: '#c9d6e3', transparent: true, opacity: 0, depthWrite: false }), [])
  const cloudTex = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const x = c.getContext('2d')
    for (let i = 0; i < 9; i++) {
      const gx = 30 + Math.random() * 68
      const gy = 40 + Math.random() * 48
      const r = 22 + Math.random() * 24
      const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r)
      gr.addColorStop(0, 'rgba(255,255,255,0.9)')
      gr.addColorStop(1, 'rgba(255,255,255,0)')
      x.fillStyle = gr
      x.fillRect(0, 0, 128, 128)
    }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  const cloudMat = useMemo(() => new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0, depthWrite: false, fog: false, color: '#ffffff' }), [cloudTex])
  const cloudSpots = useMemo(() => Array.from({ length: 18 }, () => [(Math.random() - 0.5) * 220, 55 + Math.random() * 20, (Math.random() - 0.5) * 220, 40 + Math.random() * 40]), [])
  const flashT = useRef(0)
  const nextBolt = useRef(6)

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const W = sim.weather
    if (!W) return
    const goal = WEATHER[W.type] || WEATHER.soleil
    const k = Math.min(1, dt * 0.25)
    W.clouds = THREE.MathUtils.lerp(W.clouds, goal.clouds, k)
    W.rain = THREE.MathUtils.lerp(W.rain, goal.rain, k)
    W.wind = THREE.MathUtils.lerp(W.wind, goal.wind, k)
    const px = input.player.x
    const pz = input.player.z
    const inside = !!insideBuilding(px, pz)

    // rain streaks follow the shopper; slanted by the wind
    if (rain.current) {
      rain.current.visible = W.rain > 0.02 && !inside
      rain.current.position.set(px, 0, pz)
      rainMat.opacity = Math.min(0.7, W.rain * 0.8)
      if (rain.current.visible) {
        const a = rainGeo.attributes.position.array
        const fall = dt * (16 + W.rain * 8)
        const drift = dt * W.wind * 4
        for (let i = 0; i < DROPS; i++) {
          const o = i * 6
          let y = a[o + 1] - fall
          if (y < 0) y += 18
          a[o + 1] = y
          a[o + 4] = y + 0.45
          a[o] += drift
          if (a[o] > 25) a[o] -= 50
          a[o + 3] = a[o] - W.wind * 0.15
        }
        rainGeo.attributes.position.needsUpdate = true
      }
    }
    // cloud deck drifts with the wind
    if (clouds.current) {
      clouds.current.position.set(state.camera.position.x, 0, state.camera.position.z)
      clouds.current.children.forEach((c, i) => {
        c.position.x += dt * (0.6 + W.wind * 3) * (1 + (i % 3) * 0.2)
        if (c.position.x > 110) c.position.x -= 220
      })
      cloudMat.opacity = Math.min(0.95, W.clouds)
      const night = sim.time < 6.5 || sim.time > 20.5
      cloudMat.color.setScalar(night ? 0.18 : 1 - W.clouds * 0.45 - W.rain * 0.15)
    }
    // wet car park: glossier when raining
    if (park && 'roughness' in park) park.roughness = THREE.MathUtils.lerp(0.9, 0.3, Math.min(1, W.rain * 1.2))

    // lightning during storms
    if (W.type === 'orage' && W.rain > 0.6) {
      nextBolt.current -= dt
      if (nextBolt.current <= 0) {
        nextBolt.current = 7 + Math.random() * 12
        flashT.current = 0.35
        setTimeout(() => sfx('thunder', inside ? 0.5 : 1), 600 + Math.random() * 1800)
      }
    }
    flashT.current = Math.max(0, flashT.current - dt)
    weatherFx.flash = flashT.current > 0 ? (Math.sin(flashT.current * 60) > 0 ? 1 : 0.4) * Math.min(1, flashT.current * 4) : 0
  })

  return (
    <>
      <lineSegments ref={rain} geometry={rainGeo} material={rainMat} frustumCulled={false} visible={false} />
      <group ref={clouds}>
        {cloudSpots.map(([x, y, z, s], i) => (
          <mesh key={i} material={cloudMat} position={[x, y, z]} rotation-x={Math.PI / 2} scale={[s, s * 0.6, 1]} frustumCulled={false}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        ))}
      </group>
    </>
  )
}
