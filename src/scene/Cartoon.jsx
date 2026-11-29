// Cartoon outdoor life: lollipop and pine trees swaying in the wind, toy cars
// (parked and driving round the car park), delivery trucks at the docks, and
// shoppers pushing their trolleys between the car park and the entrance.
// The shopper's hands are solved onto the trolley handle every frame (IK), so
// they stay gripping it whatever the walk, the turns or the trolley's sway.
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sim } from '../world/sim'
import { skyAt } from './DayNight'
import {
  CART_HANDLE, CAR_PALETTE, DAYLIT, carParts, makeCar, makeCart, makeShopper, makeTruck, poseArms, shadowGeo, shadowMaterial, treeParts,
} from '../world/cartoon'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const hash = (x, z) => Math.abs(Math.floor(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453))
const LEAF = ['#5cbf4d', '#4caf50', '#72cf5e', '#43a047', '#86d45f']
const PINE = ['#2f8f4e', '#3a9d5d', '#2c7a47']

/** One InstancedMesh per model part; tint parts take each item's colour. */
function useInstanced(parts, items, colorOf) {
  return useMemo(() => {
    if (!items.length) return []
    const m = new THREE.Matrix4()
    const c = new THREE.Color()
    return parts.map((p) => {
      const im = new THREE.InstancedMesh(p.geo, p.mat, items.length)
      items.forEach((it, i) => {
        im.setMatrixAt(i, m.multiplyMatrices(it.m, p.m))
        if (p.tint) im.setColorAt(i, c.set(colorOf(it, i)))
      })
      im.instanceMatrix.needsUpdate = true
      im.computeBoundingSphere()
      return im
    })
  }, [parts, items, colorOf])
}

const place = (x, z, ry = 0, s = 1) => new THREE.Matrix4().compose(V(x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s))

/** Trees: trunks are static, foliage sways around the trunk base with the wind. */
function Trees({ trees }) {
  const kinds = useMemo(() => ['round', 'pine'].map((kind) => {
    const items = trees.filter((t) => t.kind === kind).map((t) => ({ ...t, m: place(t.x, t.z, (hash(t.x, t.z) % 628) / 100, t.s), ph: (hash(t.z, t.x) % 628) / 100 }))
    return { kind, items, parts: treeParts(kind) }
  }), [trees])
  const round = useInstanced(kinds[0].parts, kinds[0].items, (it, i) => LEAF[(hash(it.x, it.z) + i) % LEAF.length])
  const pine = useInstanced(kinds[1].parts, kinds[1].items, (it) => PINE[hash(it.x, it.z) % PINE.length])
  const groups = [[kinds[0], round], [kinds[1], pine]]
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), r: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler() }), [])
  useFrame(({ clock }) => {
    const wind = sim.weather?.wind ?? 0.2
    const t = clock.elapsedTime
    for (const [k, meshes] of groups) {
      k.parts.forEach((p, pi) => {
        if (!p.tint) return
        const im = meshes[pi]
        k.items.forEach((it, i) => {
          const a = Math.sin(t * (1.1 + wind * 1.6) + it.ph + p.m.elements[13] * 0.6) * (0.015 + wind * 0.05)
          tmp.r.makeRotationFromQuaternion(tmp.q.setFromEuler(tmp.e.set(a * 0.6, 0, a)))
          im.setMatrixAt(i, tmp.m.multiplyMatrices(it.m, tmp.r).multiply(p.m))
        })
        im.instanceMatrix.needsUpdate = true
      })
    }
  })
  const shadows = useMemo(() => {
    const im = new THREE.InstancedMesh(shadowGeo(), shadowMaterial(0.38), trees.length)
    trees.forEach((t, i) => im.setMatrixAt(i, new THREE.Matrix4().compose(V(t.x + 0.4, 0.03, t.z + 0.3), new THREE.Quaternion(), V(3.4 * t.s, 1, 3.4 * t.s))))
    im.computeBoundingSphere()
    im.renderOrder = 1
    return im
  }, [trees])
  return (
    <>
      {[...round, ...pine].map((im) => <primitive key={im.uuid} object={im} />)}
      <primitive object={shadows} />
    </>
  )
}

/** Parked toy cars (instanced, one draw call per part). */
function ParkedCars({ cars }) {
  const cartParts = useMemo(() => carParts(false), [])
  const vanParts = useMemo(() => carParts(true), [])
  const items = useMemo(() => cars.map((c) => ({ ...c, m: place(c.x, c.z, c.ry) })), [cars])
  const colorOf = useMemo(() => (it) => (it.van ? '#ffffff' : CAR_PALETTE[hash(it.x, it.z) % CAR_PALETTE.length]), [])
  const a = useInstanced(cartParts, useMemo(() => items.filter((i) => !i.van), [items]), colorOf)
  const b = useInstanced(vanParts, useMemo(() => items.filter((i) => i.van), [items]), colorOf)
  const shadows = useMemo(() => {
    const im = new THREE.InstancedMesh(shadowGeo(), shadowMaterial(0.42), cars.length)
    cars.forEach((c, i) => im.setMatrixAt(i, new THREE.Matrix4().compose(V(c.x, 0.03, c.z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), c.ry), V(2.6, 1, c.van ? 6 : 5.1))))
    im.computeBoundingSphere()
    im.renderOrder = 1
    return im
  }, [cars])
  return (
    <>
      {[...a, ...b].map((im) => <primitive key={im.uuid} object={im} />)}
      <primitive object={shadows} />
    </>
  )
}

function DockTrucks({ trucks }) {
  const objs = useMemo(() => trucks.map((t) => {
    const g = makeTruck(t.cab)
    g.position.set(t.x, 0, t.z)
    return g
  }), [trucks])
  return objs.map((o) => <primitive key={o.uuid} object={o} />)
}

// Car-park ring used by moving cars (lanes z = 73 and z = 89.5, turning outside the bays).
const CAR_LOOP = [[-50, 73.2], [0, 73.2], [42, 73.2], [47.5, 75.5], [48.5, 81.5], [47, 87.5], [42, 89.6], [0, 89.6], [-48, 89.6], [-52.5, 87], [-53.2, 81.2], [-52.5, 75.5]]
function DrivingCars() {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(CAR_LOOP.map(([x, z]) => V(x, 0, z)), true, 'centripetal'), [])
  const len = useMemo(() => curve.getLength(), [curve])
  const cars = useMemo(() => [['#ff5a5f', false], ['#3d8bfd', false], ['#ffffff', true], ['#ffc93c', false], ['#4cc38a', false]].map(([c, van], i) => ({ g: makeCar(c, van), s: (i / 5) * len, v: 5.2 + (i % 3) * 0.4 })), [len])
  const p = useMemo(() => V(0, 0, 0), [])
  const t = useMemo(() => V(0, 0, 0), [])
  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    for (const [i, c] of cars.entries()) {
      // keep a safe gap to the car ahead
      const ahead = cars[(i + cars.length - 1) % cars.length]
      const gap = (((ahead.s - c.s) % len) + len) % len
      const v = gap < 9 ? c.v * Math.max(0, (gap - 6) / 3) : c.v
      c.s = (c.s + v * dt) % len
      const u = c.s / len
      curve.getPointAt(u, p)
      curve.getTangentAt(u, t)
      c.g.position.set(p.x, Math.abs(Math.sin(clock.elapsedTime * 9 + i)) * 0.012, p.z)
      c.g.rotation.y = Math.atan2(t.x, t.z)
      for (const w of c.g.userData.wheels) w.rotation.x += (v * dt) / c.g.userData.wheelR
    }
  })
  return cars.map((c) => <primitive key={c.g.uuid} object={c.g} />)
}

// Shoppers' loop: entrance → car-park aisle → back to the entrance (clear of bays, lamps and racks).
const SHOP_LOOP = [[6.8, 35.7], [6.6, 38.4], [3.4, 41.6], [1.4, 44.5], [1.3, 54.5], [-1.5, 57.3], [-10, 57.6], [-18.5, 57.3], [-21.2, 54.5], [-21.2, 44.5], [-19, 41.3], [-10, 40.7], [-4, 40.6], [1.6, 40.5], [3.7, 38.5], [3.9, 35.8]]
const TO_HANDLE = 0.42 // shoulder plane → handle bar, horizontal (comfortable push)

function Shoppers({ count = 6 }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(SHOP_LOOP.map(([x, z]) => V(x, 0, z)), true, 'centripetal'), [])
  const len = useMemo(() => curve.getLength(), [curve])
  const crowd = useMemo(() => Array.from({ length: count }, (_, i) => {
    const sh = makeShopper(i + 1)
    const cart = makeCart(['#e63946', '#0b4ea2', '#e63946', '#2ec4b6', '#e63946', '#ff8c42'][i % 6])
    return { sh, cart, s: (i / count) * len, v: 1.0 + (i % 3) * 0.12, phase: i * 0.7 }
  }), [count, len])
  const group = useRef()
  if (import.meta.env.DEV) window.__shoppers = crowd
  const tmp = useMemo(() => ({ p: V(0, 0, 0), t: V(0, 0, 0), h: V(0, 0, 0), d: V(0, 0, 0), right: V(0, 0, 0), back: V(0, 0, 0), grips: [V(0, 0, 0), V(0, 0, 0)] }), [])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const open = sim.time >= 8.5 && sim.time < 21
    if (group.current) group.current.visible = open
    if (!open) return
    for (const [i, c] of crowd.entries()) {
      // slow down behind the shopper ahead (no trolley pile-ups)
      const ahead = crowd[(i + crowd.length - 1) % crowd.length]
      const gap = (((ahead.s - c.s) % len) + len) % len
      const v = gap < 3.2 ? c.v * Math.max(0, (gap - 2.2)) : c.v
      c.s = (c.s + v * dt) % len
      c.phase += (v * dt) / 1.3 * Math.PI * 2 // one stride cycle per 1.3 m
      const ph = c.phase

      // trolley: leads along the path, wheels roll, pushes give a gentle bob/sway
      const { cart, sh } = c
      const u = c.s / len
      curve.getPointAt(u, tmp.p)
      curve.getTangentAt(u, tmp.t)
      cart.position.copy(tmp.p)
      cart.rotation.y = Math.atan2(tmp.t.x, tmp.t.z)
      const body = cart.userData.body
      body.position.y = Math.abs(Math.sin(ph)) * 0.008
      body.rotation.z = Math.sin(ph) * 0.012
      for (const w of cart.userData.wheels) w.rotation.x += (v * dt) / cart.userData.wheelR
      cart.updateMatrixWorld(true)

      // shopper: walks behind the trolley, facing the handle at arm's length
      body.localToWorld(tmp.h.set(0, CART_HANDLE.y, CART_HANDLE.z))
      curve.getPointAt((((c.s - 1.0) % len) + len) % len / len, tmp.p)
      tmp.d.set(tmp.h.x - tmp.p.x, 0, tmp.h.z - tmp.p.z).normalize()
      const yaw = Math.atan2(tmp.d.x, tmp.d.z)
      sh.root.position.set(tmp.h.x - tmp.d.x * TO_HANDLE, 0, tmp.h.z - tmp.d.z * TO_HANDLE)
      sh.root.rotation.y = yaw
      // walk cycle: legs swing, knees bend on the passing leg, body bobs and leans into the push
      sh.legs.forEach(({ hip, knee }, k) => {
        const a = ph + k * Math.PI
        hip.rotation.x = -Math.sin(a) * 0.42 * Math.min(1, v)
        knee.rotation.x = (0.08 + Math.max(0, Math.sin(a - 0.9)) * 0.62) * Math.min(1, v)
      })
      sh.body.position.y = -0.012 + Math.abs(Math.cos(ph)) * 0.028
      sh.body.rotation.x = 0.09
      sh.body.rotation.z = Math.sin(ph) * 0.02
      sh.head.rotation.y = Math.sin(ph * 0.25 + i) * 0.18 // glances around
      sh.root.updateMatrixWorld(true)

      // hands on the handle bar (both grips, world space) → two-bone IK
      body.localToWorld(tmp.grips[0].set(-0.19, CART_HANDLE.y, CART_HANDLE.z))
      body.localToWorld(tmp.grips[1].set(0.19, CART_HANDLE.y, CART_HANDLE.z))
      tmp.right.set(Math.cos(yaw), 0, -Math.sin(yaw))
      tmp.back.set(-tmp.d.x, 0, -tmp.d.z)
      poseArms(sh, tmp.grips, tmp.right, tmp.back)
    }
  })
  return (
    <group ref={group}>
      {crowd.map((c) => (
        <group key={c.cart.uuid}>
          <primitive object={c.cart} />
          <primitive object={c.sh.root} />
          <primitive object={c.sh.arms} />
        </group>
      ))}
    </group>
  )
}

/** Toy materials follow daylight and cloud cover like the rest of the exterior. */
function Daylight() {
  const t = useRef(1)
  useFrame((_, dt) => {
    t.current += dt
    if (t.current < 0.25) return
    t.current = 0
    const k = Math.max(0.24, skyAt(sim.time).light * (1 - (sim.weather?.clouds ?? 0) * 0.25))
    for (const d of DAYLIT) d.mat.color.copy(d.base).multiplyScalar(k)
  })
  return null
}

export default function Cartoon({ P }) {
  return (
    <>
      <Daylight />
      <Trees trees={P.trees} />
      <ParkedCars cars={P.cars} />
      <DockTrucks trucks={P.trucks} />
      <DrivingCars />
      <Shoppers />
    </>
  )
}
