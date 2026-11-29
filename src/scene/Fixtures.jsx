import { useMemo } from 'react'
import * as THREE from 'three'
import { KIOSKS, STORE } from '../world/layout'
import { signRect } from '../world/signage'
import Instanced from './Instanced'

const lin = (hex) => new THREE.Color(hex) // Color() converts sRGB hex → linear working space

/** Pack a list of boxes [x,y,z,sx,sy,sz,hex,rotY?,rotX?] into instance buffers. */
function packBoxes(list) {
  const matrices = new Float32Array(list.length * 16)
  const colors = new Float32Array(list.length * 3)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()
  list.forEach(([x, y, z, sx, sy, sz, hex, ry = 0, rx = 0], i) => {
    m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, 0, 'YXZ')), new THREE.Vector3(sx, sy, sz))
    m.toArray(matrices, i * 16)
    const c = lin(hex)
    colors.set([c.r, c.g, c.b], i * 3)
  })
  return { matrices, colors, count: list.length }
}

const OCCLUDER = { kind: 'occluder' }

export function Shelving({ layout, res }) {
  const { unitBox } = res.geometries
  return (
    <>
      <Instanced geometry={unitBox} material={res.materials.shelf} data={layout.boards} />
      <Instanced geometry={unitBox} material={res.materials.edge} data={layout.edges} />
      <Instanced geometry={unitBox} material={res.materials.panel} data={layout.panels} pick userData={OCCLUDER} />
    </>
  )
}

/**
 * Department-specific cabinetry derived from the shelf faces:
 * fridge canopies (dairy, butcher), glass-door freezers (frozen food),
 * sneeze-guard glass on the fish counter. 3 draw calls in total.
 */
export function Cabinets({ layout, res }) {
  const data = useMemo(() => {
    const body = []
    const light = []
    const glass = []
    const pt = (f, s, back = 0) => [f.origin[0] + f.along[0] * s - f.normal[0] * back, f.origin[1] + f.along[1] * s - f.normal[1] * back]
    for (const f of layout.faces) {
      const L = f.length
      const ry = f.rotY
      if (f.style === 'fridge' || f.style === 'butcher') {
        const header = f.style === 'butcher' ? '#8e1b1b' : '#0b3a7e'
        const [cx, cz] = pt(f, L / 2, f.depth / 2 - 0.05)
        body.push([cx, f.height + 0.17, cz, L + 0.1, 0.34, f.depth + 0.25, '#eef2f6', ry])
        const [hx, hz] = pt(f, L / 2, -0.07)
        body.push([hx, f.height + 0.03, hz, L + 0.1, 0.08, 0.06, header, ry])
        body.push([hx, 0.1, hz, L, 0.2, 0.05, header, ry])
        const [lx, lz] = pt(f, L / 2, 0.06)
        light.push([lx, f.height - 0.015, lz, L - 0.1, 0.012, 0.04, '#ffffff', ry])
      } else if (f.style === 'freezer') {
        // vertical glass doors, one per module, with frames and handles
        for (let m = 0; m < f.modules; m++) {
          const [gx, gz] = pt(f, (m + 0.5) * f.moduleW, -0.03)
          glass.push([gx, (f.height + 0.1) / 2, gz, f.moduleW - 0.05, f.height - 0.2, 1, ry])
          const [fx, fz] = pt(f, m * f.moduleW, -0.035)
          body.push([fx, f.height / 2, fz, 0.05, f.height - 0.1, 0.04, '#cfd8dc', ry])
          const [hx, hz] = pt(f, (m + 0.85) * f.moduleW, -0.06)
          body.push([hx, 1.05, hz, 0.025, 0.55, 0.03, '#eceff1', ry])
        }
        const [ex, ez] = pt(f, L, -0.035)
        body.push([ex, f.height / 2, ez, 0.05, f.height - 0.1, 0.04, '#cfd8dc', ry])
        const [lx, lz] = pt(f, L / 2, -0.03)
        light.push([lx, f.height - 0.12, lz, L - 0.1, 0.02, 0.03, '#ffffff', ry])
      } else if (f.style === 'jewelry') {
        // locked glass showcase
        const [gx, gz] = pt(f, L / 2, -0.01)
        glass.push([gx, f.height - 0.1, gz, L, 0.35, 1, ry])
        const [tx, tz] = pt(f, L / 2, f.depth / 2)
        glass.push([tx, f.height + 0.075, tz, L, f.depth, 1, ry, -Math.PI / 2])
        light.push([tx, f.height + 0.08, tz, L - 0.1, 0.01, 0.03, '#ffffff', ry])
      } else if (f.style === 'fish' || f.style === 'deli' || f.style === 'rotisserie') {
        // sloped sneeze guard above the ice display + chrome posts
        const [gx, gz] = pt(f, L / 2, 0.1)
        glass.push([gx, f.height + 0.28, gz, L, 0.5, 1, ry, -0.5])
        for (let m = 0; m <= f.modules; m++) {
          const [px, pz] = pt(f, m * f.moduleW, 0.25)
          body.push([px, f.height + 0.2, pz, 0.03, 0.4, 0.03, '#b0bec5', ry])
        }
        const [ix, iz] = pt(f, L / 2, f.depth / 2)
        body.push([ix, f.levels[0] + 0.02, iz, L - 0.05, 0.03, f.depth - 0.05, f.style === 'fish' ? '#f7fbff' : '#efe6d8', ry]) // ice bed / board
      }
    }
    const gm = new Float32Array(glass.length * 16)
    const m4 = new THREE.Matrix4()
    const e = new THREE.Euler()
    glass.forEach(([x, y, z, sx, sy, sz, ry, rx = 0], i) => {
      m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(e.set(rx, ry, 0, 'YXZ')), new THREE.Vector3(sx, sy, sz))
      m4.toArray(gm, i * 16)
    })
    return { body: packBoxes(body), light: packBoxes(light), glass: { matrices: gm, count: glass.length } }
  }, [layout])
  return (
    <>
      <Instanced geometry={res.geometries.unitBox} material={res.materials.panel} data={data.body} />
      <Instanced geometry={res.geometries.unitBox} material={res.materials.neon} data={data.light} />
      <Instanced geometry={res.geometries.plane} material={res.materials.glass} data={data.glass} />
    </>
  )
}

const FRUIT_PICK_PREFIX = 'produce'

export function Produce({ layout, res }) {
  const { produce } = layout
  const tables = useMemo(
    () =>
      packBoxes(
        produce.tables.flatMap((t) => [
          [t.x, 0.4, t.z, 1.0, 0.8, 1.72, '#6b4a2f'],
          [t.x + 0.505, 0.38, t.z, 0.02, 0.6, 1.72, '#2e7d32'],
          [t.x - 0.3, 1.3, t.z, 0.04, 1.0, 0.04, '#6b4a2f'],
          [t.x - 0.3, 1.82, t.z, 0.08, 0.06, 1.72, '#6b4a2f'],
        ]),
      ),
    [produce],
  )
  const fruitPick = useMemo(() => ({ kind: 'product', productIdx: produce.fruits.productIdx, source: FRUIT_PICK_PREFIX }), [produce])
  return (
    <>
      <Instanced geometry={res.geometries.unitBox} material={res.materials.crate} data={tables} />
      <Instanced geometry={res.geometries.unitBox} material={res.materials.crate} data={produce.crates} />
      <Instanced geometry={res.geometries.fruit} material={res.materials.fruit} data={produce.fruits} pick userData={fruitPick} />
      <Instanced geometry={res.geometries.plane} material={res.materials.tag} data={produce.tags} />
    </>
  )
}

export function Kiosks({ res }) {
  const data = useMemo(() => {
    const parts = []
    const bodies = []
    const screens = []
    for (const k of KIOSKS) {
      // Kiosks face -Z (towards the shopping floor).
      bodies.push([k.x, 0.5, k.z, 0.72, 1.0, 0.6, '#f1f3f6'])
      parts.push(
        [k.x, 1.012, k.z - 0.05, 0.62, 0.025, 0.42, '#25303b'], // scanner glass
        [k.x, 1.32, k.z + 0.14, 0.56, 0.44, 0.06, '#1f2731', 0, 0.32], // screen housing
        [k.x + 0.52, 0.86, k.z, 0.38, 0.03, 0.5, '#d9dee5'], // bagging shelf
        [k.x + 0.52, 0.43, k.z + 0.2, 0.04, 0.86, 0.04, '#9aa5b1'],
        [k.x - 0.31, 1.12, k.z - 0.2, 0.09, 0.14, 0.05, '#111418', 0, 0.4], // card terminal
        [k.x, 1.4, k.z + 0.26, 0.04, 1.3, 0.04, '#9aa5b1'], // number post
        [k.x, 0.03, k.z, 0.74, 0.06, 0.62, '#0b3a7e'], // plinth
        [k.x, 0.75, k.z - 0.305, 0.5, 0.06, 0.005, '#e30613'], // red brand stripe
      )
      screens.push(k)
    }
    const sm = new Float32Array(screens.length * 16)
    const m = new THREE.Matrix4()
    screens.forEach((k, i) => {
      m.compose(
        new THREE.Vector3(k.x, 1.333, k.z + 0.104),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.32, Math.PI, 0, 'YXZ')),
        new THREE.Vector3(0.5, 0.37, 1),
      )
      m.toArray(sm, i * 16)
    })
    return { parts: packBoxes(parts), bodies: packBoxes(bodies), screens: { matrices: sm, count: screens.length } }
  }, [])
  const pick = useMemo(() => ({ kind: 'kiosk', numbers: KIOSKS.map((k) => k.number) }), [])
  return (
    <>
      <Instanced geometry={res.geometries.unitBox} material={res.materials.panel} data={data.bodies} pick userData={pick} />
      <Instanced geometry={res.geometries.unitBox} material={res.materials.panel} data={data.parts} />
      <Instanced geometry={res.geometries.plane} material={res.materials.kioskScreen} data={data.screens} />
    </>
  )
}

export function Signs({ signs, res }) {
  const data = useMemo(() => {
    const planes = []
    const frames = []
    const wires = []
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const up = new THREE.Vector3(0, 1, 0)
    for (const s of signs) {
      const nx = Math.sin(s.rotY)
      const nz = Math.cos(s.rotY)
      const uv = signRect(s.slot, s.sub, s.subCount)
      const faces = s.doubleSided ? [[s.rotY, 1], [s.rotY + Math.PI, -1]] : [[s.rotY, 1]]
      for (const [ry, dir] of faces) {
        m.compose(new THREE.Vector3(s.x + nx * 0.026 * dir, s.y, s.z + nz * 0.026 * dir), q.setFromAxisAngle(up, ry), new THREE.Vector3(s.w, s.h, 1))
        planes.push({ m: m.toArray(), uv })
      }
      if (s.frame) {
        frames.push([s.x, s.y, s.z, s.w + 0.08, s.h + 0.08, 0.05, '#0b3a7e', s.rotY])
        const cx = Math.cos(s.rotY)
        const cz = -Math.sin(s.rotY)
        for (const side of [-1, 1]) {
          const top = s.y + s.h / 2
          const len = STORE.height - top
          wires.push([s.x + cx * side * s.w * 0.4, top + len / 2, s.z + cz * side * s.w * 0.4, 0.012, len, 0.012, '#7d8792'])
        }
      }
    }
    const pm = new Float32Array(planes.length * 16)
    const pu = new Float32Array(planes.length * 4)
    planes.forEach((p, i) => { pm.set(p.m, i * 16); pu.set(p.uv, i * 4) })
    return { planes: { matrices: pm, uvRects: pu, count: planes.length }, frames: packBoxes(frames), wires: packBoxes(wires) }
  }, [signs])
  return (
    <>
      <Instanced geometry={res.geometries.plane} material={res.materials.sign} data={data.planes} />
      <Instanced geometry={res.geometries.unitBox} material={res.materials.edge} data={data.frames} />
      <Instanced geometry={res.geometries.unitBox} material={res.materials.fixture} data={data.wires} />
    </>
  )
}

export function CeilingLights({ lights, res }) {
  const data = useMemo(
    () => ({
      tubes: packBoxes(lights.map(([x, z]) => [x, 5.28, z, 0.09, 0.035, 1.9, '#ffffff'])),
      housings: packBoxes(lights.map(([x, z]) => [x, 5.32, z, 0.26, 0.05, 2.0, '#c8cdd4'])),
    }),
    [lights],
  )
  return (
    <>
      <Instanced geometry={res.geometries.unitBox} material={res.materials.neon} data={data.tubes} />
      <Instanced geometry={res.geometries.unitBox} material={res.materials.fixture} data={data.housings} />
    </>
  )
}
