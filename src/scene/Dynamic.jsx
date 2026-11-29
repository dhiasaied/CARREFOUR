import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { dyn } from '../world/dynamic'
import { sim } from '../world/sim'
import { LANES } from '../world/services'
import { ESCALATOR } from '../world/building'
import { TURNSTILE } from '../world/safety'
import { DEMO_PAN, SPITS, WHEEL } from '../world/events'
import { ADS, adOffset } from '../world/signage'
import { atlasMaterial } from '../world/resources'
import { input } from '../state/useStore'
import { crowdRef } from './People'
import Instanced from './Instanced'

const M = new THREE.Matrix4()
const Q = new THREE.Quaternion()
const E = new THREE.Euler()
const V = new THREE.Vector3()
const SC = new THREE.Vector3()

function near(x, z, r) {
  if (Math.hypot(input.player.x - x, input.player.z - z) < r) return true
  const crowd = crowdRef.current
  if (!crowd) return false
  for (const a of crowd.agents) if (a.alive && Math.abs(a.x - x) < r && Math.abs(a.z - z) < r && Math.hypot(a.x - x, a.z - z) < r) return true
  return false
}

function stepsTexture() {
  const cv = document.createElement('canvas')
  cv.width = 64
  cv.height = 256
  const ctx = cv.getContext('2d')
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 ? '#2b2f35' : '#5f6670'
    ctx.fillRect(0, i * 16, 64, 16)
    ctx.fillStyle = '#ffd600'
    ctx.fillRect(0, i * 16, 64, 2)
  }
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1, 3)
  return t
}

function wheelTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 256
  const ctx = cv.getContext('2d')
  const cols = ['#e30613', '#ffd600', '#0b4ea2', '#43a047', '#ff7043', '#8e24aa', '#00acc1', '#f5f5f5']
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = cols[i]
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.arc(128, 128, 126, (i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2); ctx.fill()
  }
  ctx.fillStyle = '#ffffff'
  ctx.beginPath(); ctx.arc(128, 128, 18, 0, Math.PI * 2); ctx.fill()
  return new THREE.CanvasTexture(cv)
}

/** Everything that moves: doors, turnstile, escalators, screens, lights, wheel, spits, guide arrows. */
export default function Dynamic({ P, res }) {
  const doors = P.doors
  const mats = useMemo(() => {
    const steps = stepsTexture()
    const steps2 = stepsTexture()
    const adMat = atlasMaterial(THREE.MeshBasicMaterial, { map: res.adTex, toneMapped: false }, 'ads')
    const m = {
      glass: new THREE.MeshStandardMaterial({ color: '#d6efff', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
      frame: new THREE.MeshStandardMaterial({ color: '#7a8591', roughness: 0.3, metalness: 0.9 }),
      door: new THREE.MeshStandardMaterial({ color: '#cfd6de', roughness: 0.4, metalness: 0.6 }),
      steps: new THREE.MeshStandardMaterial({ map: steps, roughness: 0.4, metalness: 0.6 }),
      steps2: new THREE.MeshStandardMaterial({ map: steps2, roughness: 0.4, metalness: 0.6 }),
      ad: adMat,
      led: new THREE.MeshBasicMaterial({ color: '#29b6f6', toneMapped: false }),
      strobe: new THREE.MeshBasicMaterial({ color: '#555555', toneMapped: false }),
      laneOn: new THREE.MeshBasicMaterial({ color: '#20c05c', toneMapped: false }),
      wheel: new THREE.MeshStandardMaterial({ map: wheelTexture(), roughness: 0.4 }),
      chicken: new THREE.MeshStandardMaterial({ color: '#b5651d', roughness: 0.35, metalness: 0.1 }),
      steam: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.18, depthWrite: false }),
      arrow: new THREE.MeshBasicMaterial({ color: '#ffd600', toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false }),
      lamp: new THREE.MeshBasicMaterial({ color: '#fff4d6', toneMapped: false }),
      pool: new THREE.MeshBasicMaterial({ color: '#ffe9b0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
      down: new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff8ec').multiplyScalar(1.6), toneMapped: false }),
    }
    nightMats.pool = m.pool
    nightMats.lamp = m.lamp
    return m
  }, [res])

  const refs = useRef({})
  const reg = (k) => (o) => (refs.current[k] = o)

  // Ad screens: one draw call, each screen cycles through the ad atlas
  const ads = useMemo(() => {
    const matrices = new Float32Array(P.ads.length * 16)
    const uv = new Float32Array(P.ads.length * 4)
    P.ads.forEach((a, i) => {
      M.compose(V.set(a.x, a.y, a.z), Q.setFromEuler(E.set(0, a.ry, 0)), SC.set(a.w, a.h, 1))
      M.toArray(matrices, i * 16)
      const [u, v] = adOffset(a.phase % ADS)
      uv.set([u, v, 0.5, 576 / 2048], i * 4)
    })
    return { matrices, uvRects: uv, count: P.ads.length }
  }, [P])
  const adMeshRef = useRef()

  const lampData = useMemo(() => {
    const heads = new Float32Array(P.lamps.length * 16)
    const pools = new Float32Array(P.lamps.length * 16)
    P.lamps.forEach(([x, y, z], i) => {
      M.compose(V.set(x, y - 0.08, z), Q.identity(), SC.set(0.4, 0.04, 0.75)).toArray(heads, i * 16)
      M.compose(V.set(x, 0.02, z), Q.setFromEuler(E.set(-Math.PI / 2, 0, 0)), SC.set(9, 9, 1)).toArray(pools, i * 16)
    })
    const downs = new Float32Array(P.downlights.length * 16)
    P.downlights.forEach(([x, y, z], i) => M.compose(V.set(x, y, z), Q.identity(), SC.set(0.18, 0.02, 0.18)).toArray(downs, i * 16))
    return { heads: { matrices: heads, count: P.lamps.length }, pools: { matrices: pools, count: P.lamps.length }, downs: { matrices: downs, count: P.downlights.length } }
  }, [P])

  const poolTex = useMemo(() => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 64
    const ctx = cv.getContext('2d')
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31)
    g.addColorStop(0, 'rgba(255,255,255,1)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
    mats.pool.map = new THREE.CanvasTexture(cv)
    return mats.pool.map
  }, [mats])
  void poolTex

  const adT = useRef(0)
  const adStep = useRef(0)
  const turnstile = useRef({ angle: 0, target: 0, prevZ: 99 })
  const arrows = useRef()
  const guideT = useRef(0)

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const t = state.clock.elapsedTime
    const R = refs.current
    const fire = sim.alarm?.type === 'fire'
    dyn.colliders.length = 0

    // ---- doors ----
    for (const d of doors) {
      const g = R['door:' + d.id]
      if (!g) continue
      if (d.type === 'sliding') {
        const open = fire || near(d.x, d.z, 3.4)
        g.userData.k = THREE.MathUtils.damp(g.userData.k || 0, open ? 1 : 0, 6, dt)
        g.children[0].position.x = -0.7 - g.userData.k * 1.3
        g.children[1].position.x = 0.7 + g.userData.k * 1.3
        if (g.userData.k < 0.6) dyn.colliders.push([d.x - d.w / 2, d.x + d.w / 2, d.z - 0.12, d.z + 0.12])
      } else if (d.type === 'swing') {
        const open = near(d.x, d.z, 2.4)
        g.userData.k = THREE.MathUtils.damp(g.userData.k || 0, open ? 1 : 0, 5, dt)
        g.children[0].rotation.y = g.userData.k * 1.4
        g.children[1].rotation.y = -g.userData.k * 1.4
      } else if (d.type === 'emergency') {
        const open = fire || dyn.emergencyOpen[d.id] !== undefined
        if (dyn.emergencyOpen[d.id] && performance.now() - dyn.emergencyOpen[d.id] > 15000) delete dyn.emergencyOpen[d.id]
        g.userData.k = THREE.MathUtils.damp(g.userData.k || 0, open ? 1 : 0, 4, dt)
        g.children[0].rotation.y = g.userData.k * 1.5 * d.outward
        if (g.userData.k < 0.5) dyn.colliders.push(d.axis === 'x' ? [d.x - 0.8, d.x + 0.8, d.z - 0.2, d.z + 0.2] : [d.x - 0.2, d.x + 0.2, d.z - 0.8, d.z + 0.8])
      } else if (d.type === 'freight') {
        const k = Math.max(0, Math.min(1, Math.sin(t * 0.25) * 3))
        g.children[0].position.z = -0.6 - k * 0.6
        g.children[1].position.z = 0.6 + k * 0.6
      }
    }

    // ---- turnstile: arms rotate when someone passes into the store ----
    const ts = turnstile.current
    const px = input.player.x
    const pz = input.player.z
    if (px > TURNSTILE.x0 && px < TURNSTILE.x1 && ts.prevZ > TURNSTILE.z && pz <= TURNSTILE.z) ts.target += (Math.PI * 2) / 3
    ts.prevZ = pz
    ts.angle = THREE.MathUtils.damp(ts.angle, ts.target, 6, dt)
    if (R.turnstile) R.turnstile.rotation.z = ts.angle

    // ---- escalator steps ----
    mats.steps.map.offset.y = (t * 0.45) % 1
    mats.steps2.map.offset.y = -(t * 0.45) % 1

    // ---- ads cycle every 7 s ----
    adT.current += dt
    if (adT.current > 7 && adMeshRef.current) {
      adT.current = 0
      adStep.current++
      const attr = adMeshRef.current.geometry.attributes.aUvRect
      P.ads.forEach((a, i) => {
        const [u, v] = adOffset((a.phase + adStep.current) % ADS)
        attr.array[i * 4] = u
        attr.array[i * 4 + 1] = v
      })
      attr.needsUpdate = true
    }

    // ---- EAS gate LEDs, fire strobes, lane lights ----
    const eas = sim.alarm?.type === 'eas'
    mats.led.color.set(eas ? (Math.sin(t * 18) > 0 ? '#ff1744' : '#4a0010') : '#29b6f6')
    mats.strobe.color.set(fire ? (Math.sin(t * 14) > 0.4 ? '#ffffff' : '#ff1744') : '#3a2020')
    if (R.lanes) {
      LANES.forEach((_, i) => {
        R.lanes.setColorAt(i, new THREE.Color(sim.lanesOpen[i] ? '#20c05c' : '#e53935'))
      })
      R.lanes.instanceColor.needsUpdate = true
    }

    // ---- contest wheel ----
    dyn.wheelAngle += dyn.wheelSpin * dt
    dyn.wheelSpin = Math.max(0.25, dyn.wheelSpin * (1 - dt * 0.9))
    if (R.wheel) R.wheel.rotation.z = dyn.wheelAngle

    // ---- rotisserie spits + cooking steam ----
    if (R.spits) R.spits.children.forEach((s) => (s.rotation.x = t * 1.4))
    if (R.steam) R.steam.children.forEach((s, i) => {
      const k = ((t * 0.35 + i / 5) % 1)
      s.position.set(DEMO_PAN.x - 0.5 + Math.sin(t + i) * 0.05, DEMO_PAN.y + k * 0.8, DEMO_PAN.z)
      s.scale.setScalar(0.06 + k * 0.18)
      s.material.opacity = 0.2 * (1 - k)
    })

    // ---- guide arrows along the computed route ----
    guideT.current -= dt
    const ar = arrows.current
    if (ar) {
      let n = 0
      if (dyn.guide && dyn.guide.length > 1) {
        const pts = dyn.guide
        let carry = ((t * 1.2) % 1.2)
        for (let i = 1; i < pts.length && n < 120; i++) {
          const a = pts[i - 1]
          const b = pts[i]
          const len = Math.hypot(b.x - a.x, b.z - a.z)
          const yaw = Math.atan2(b.x - a.x, b.z - a.z)
          for (let s = carry; s < len && n < 120; s += 1.2) {
            const k = s / len
            M.compose(V.set(a.x + (b.x - a.x) * k, 0.03, a.z + (b.z - a.z) * k), Q.setFromEuler(E.set(-Math.PI / 2, yaw, 0, 'YXZ')), SC.set(0.5, 0.5, 1))
            ar.setMatrixAt(n++, M)
          }
          carry = (carry - len % 1.2 + 1.2) % 1.2
        }
      }
      ar.count = n
      ar.instanceMatrix.needsUpdate = true
    }
  })

  const arrowGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(0, 0.5); s.lineTo(0.45, -0.1); s.lineTo(0.18, -0.1); s.lineTo(0.18, -0.5); s.lineTo(-0.18, -0.5); s.lineTo(-0.18, -0.1); s.lineTo(-0.45, -0.1); s.closePath()
    const g = new THREE.ShapeGeometry(s)
    g.rotateZ(Math.PI)
    return g
  }, [])

  const E2 = ESCALATOR
  const slope = Math.hypot(E2.z1 - E2.z0, 3)
  const tilt = Math.atan2(3, E2.z1 - E2.z0)

  return (
    <>
      {/* doors */}
      {doors.map((d) => {
        if (d.type === 'sliding') {
          return (
            <group key={d.id} ref={reg('door:' + d.id)} position={[d.x, 0, d.z]}>
              {[-1, 1].map((s) => (
                <group key={s}>
                  <mesh position={[0, 1.3, 0]} material={mats.glass}><boxGeometry args={[1.4, 2.5, 0.03]} /></mesh>
                  <mesh position={[0, 2.57, 0]} material={mats.frame}><boxGeometry args={[1.42, 0.06, 0.06]} /></mesh>
                  <mesh position={[0, 0.04, 0]} material={mats.frame}><boxGeometry args={[1.42, 0.06, 0.06]} /></mesh>
                </group>
              ))}
            </group>
          )
        }
        if (d.type === 'swing') {
          return (
            <group key={d.id} ref={reg('door:' + d.id)} position={[d.x, 0, d.z]}>
              {[-1, 1].map((s) => (
                <group key={s} position={[s * d.w / 2, 0, 0]}>
                  <mesh position={[-s * d.w / 4, 1.25, 0]} material={mats.door}><boxGeometry args={[d.w / 2 - 0.02, 2.5, 0.05]} /></mesh>
                  <mesh position={[-s * d.w / 4, 1.7, 0.03]} material={mats.glass}><boxGeometry args={[0.35, 0.45, 0.01]} /></mesh>
                </group>
              ))}
            </group>
          )
        }
        if (d.type === 'emergency') {
          const ry = d.axis === 'x' ? 0 : Math.PI / 2
          return (
            <group key={d.id} position={[d.x, 0, d.z]} rotation-y={ry}>
              <group ref={reg('door:' + d.id)} position={[-0.8, 0, 0]}>
                <group>
                  <mesh position={[0.8, 1.25, 0]} material={mats.door}><boxGeometry args={[1.58, 2.5, 0.06]} /></mesh>
                  <mesh position={[0.8, 1.05, -0.06 * d.outward]} material={mats.frame}><boxGeometry args={[1.3, 0.06, 0.06]} /></mesh>
                </group>
              </group>
            </group>
          )
        }
        return (
          <group key={d.id} ref={reg('door:' + d.id)} position={[d.x, 0, d.z]}>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[0, 1.2, s * 0.6]} material={mats.door}><boxGeometry args={[0.06, 2.4, 1.2]} /></mesh>
            ))}
          </group>
        )
      })}

      {/* turnstile arms */}
      <group position={[TURNSTILE.hub, 0.95, TURNSTILE.z]}>
        <group ref={reg('turnstile')} rotation-y={Math.PI / 2}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} rotation-z={(i * Math.PI * 2) / 3} position={[0, 0, 0]} material={mats.frame}>
              <boxGeometry args={[0.04, 1.2, 0.04]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* escalators (moving steps) */}
      {[[E2.x0 + 0.8, mats.steps], [E2.x1 - 0.8, mats.steps2]].map(([x, m], i) => (
        <mesh key={i} position={[x, -1.5, (E2.z0 + E2.z1) / 2 + 0.3]} rotation-x={-Math.PI / 2 + tilt} material={m}>
          <planeGeometry args={[1.0, slope]} />
        </mesh>
      ))}

      {/* ad screens */}
      <AdScreens res={res} data={ads} material={mats.ad} meshRef={adMeshRef} />

      {/* EAS pedestal LED strips */}
      <Instanced geometry={res.geometries.unitBox} material={mats.led} data={useMemo(() => {
        const mm = new Float32Array(P.eas.length * 16)
        P.eas.forEach((e, i) => M.compose(V.set(e.x, 1.62, e.z), Q.identity(), SC.set(0.07, 0.05, 0.5)).toArray(mm, i * 16))
        return { matrices: mm, count: P.eas.length }
      }, [P])} />
      {/* fire alarm strobes */}
      <Instanced geometry={res.geometries.unitBox} material={mats.strobe} data={useMemo(() => {
        const mm = new Float32Array(P.strobes.length * 16)
        P.strobes.forEach((e, i) => M.compose(V.set(e.x, e.y, e.z), Q.identity(), SC.set(0.14, 0.14, 0.14)).toArray(mm, i * 16))
        return { matrices: mm, count: P.strobes.length }
      }, [P])} />
      {/* checkout lane lights */}
      <LaneLights res={res} reg={reg('lanes')} />

      {/* contest wheel */}
      <mesh ref={reg('wheel')} position={[WHEEL.x, WHEEL.y, WHEEL.z - 0.05]} rotation-x={Math.PI / 2} material={mats.wheel}>
        <cylinderGeometry args={[0.7, 0.7, 0.06, 32]} />
      </mesh>
      <mesh position={[WHEEL.x, WHEEL.y + 0.78, WHEEL.z - 0.1]} rotation-z={Math.PI} material={mats.frame}>
        <coneGeometry args={[0.06, 0.16, 8]} />
      </mesh>

      {/* rotisserie spits */}
      <group ref={reg('spits')}>
        {SPITS.map((s, i) => (
          <group key={i} position={[s.x, 1.25 + (i % 2) * 0.35, s.z]}>
            <mesh rotation-z={Math.PI / 2} material={mats.frame}><cylinderGeometry args={[0.01, 0.01, 1.2, 6]} /></mesh>
            {[-0.4, -0.13, 0.13, 0.4].map((dx) => (
              <mesh key={dx} position={[dx, 0, 0]} scale={[0.1, 0.075, 0.085]} material={mats.chicken}><sphereGeometry args={[1, 12, 8]} /></mesh>
            ))}
          </group>
        ))}
      </group>
      <group ref={reg('steam')}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} material={mats.steam.clone()}><sphereGeometry args={[1, 8, 6]} /></mesh>
        ))}
      </group>

      {/* lamps, light pools, gallery downlights */}
      <Instanced geometry={res.geometries.unitBox} material={mats.lamp} data={lampData.heads} />
      <Instanced geometry={res.geometries.plane} material={mats.pool} data={lampData.pools} userData={POOL_UD} />
      <Instanced geometry={res.geometries.cyl} material={mats.down} data={lampData.downs} />

      {/* guide arrows */}
      <instancedMesh ref={arrows} args={[arrowGeo, mats.arrow, 120]} frustumCulled={false} renderOrder={5} />
    </>
  )
}

const POOL_UD = { kind: 'lightpool' }
/** Exterior lighting materials driven by the day/night cycle. */
export const nightMats = {}

function AdScreens({ res, data, material, meshRef }) {
  return (
    <group ref={(g) => { if (g) meshRef.current = g.children[0] }}>
      <Instanced geometry={res.geometries.plane} material={material} data={data} />
    </group>
  )
}

function LaneLights({ res, reg }) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(res.geometries.sphere, new THREE.MeshBasicMaterial({ toneMapped: false }), LANES.length)
    LANES.forEach((l, i) => {
      m.setMatrixAt(i, M.compose(V.set(l.x - 0.25, 2.88, l.z0 + 0.15), Q.identity(), SC.set(0.08, 0.08, 0.08)))
      m.setColorAt(i, new THREE.Color('#20c05c'))
    })
    return m
  }, [res])
  return <primitive object={mesh} ref={reg} />
}
