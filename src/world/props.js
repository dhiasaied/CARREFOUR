// PropBuilder: declarative static scenery packed into instance buckets.
// Every box/cylinder/sphere/cone added anywhere in the world ends up in one
// InstancedMesh per (geometry × material) pair, so hundreds of props cost a
// handful of draw calls. Exterior props use separate materials that the
// day/night cycle can dim without touching the interior.
import { Color, Euler, Matrix4, Quaternion, Vector3 } from 'three'

const _m = new Matrix4()
const _q = new Quaternion()
const _e = new Euler()
const _p = new Vector3()
const _s = new Vector3()
const _c = new Color()

export const PROP_MATS = ['matte', 'satin', 'gloss', 'metal', 'glass', 'emissive']

export class PropBuilder {
  constructor() {
    this.buckets = new Map()
    this.signs = []
    this.colliders = []
    this.hotspots = []
    this.windows = []
    this.tubes = []
    this.downlights = []
    this.lamps = []
    this.doors = []
    this.zones = []
    this.cctv = []
    this.decals = []
    this.trees = [] // { x, z, s, kind } cartoon trees (scene/Cartoon.jsx)
    this.cars = [] // { x, z, ry, color, van } parked cartoon cars
    this.trucks = [] // { x, z, cab } parked cartoon delivery trucks
    this.ads = []
    this.eas = []
    this.strobes = []
    this.monitors = []
    this.ext = false // when true, new props go to exterior (day/night dimmed) materials
  }

  _push(geom, mat, x, y, z, sx, sy, sz, rx, ry, rz, color) {
    const key = `${geom}|${mat}|${this.ext && mat !== 'emissive' ? 'ext' : 'int'}`
    let b = this.buckets.get(key)
    if (!b) this.buckets.set(key, (b = { geom, mat, ext: key.endsWith('ext'), m: [], c: [] }))
    _p.set(x, y, z)
    _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ'))
    _s.set(sx, sy, sz)
    _m.compose(_p, _q, _s)
    for (const v of _m.elements) b.m.push(v)
    _c.set(color)
    b.c.push(_c.r, _c.g, _c.b)
    return this
  }

  /** Axis-aligned (then rotated) box centred at x,y,z. */
  box(x, y, z, sx, sy, sz, color = '#ffffff', { mat = 'matte', ry = 0, rx = 0, rz = 0 } = {}) {
    return this._push('box', mat, x, y, z, sx, sy, sz, rx, ry, rz, color)
  }
  /** Box resting on the floor (y = bottom). */
  block(x, y0, z, sx, sy, sz, color, o) {
    return this.box(x, y0 + sy / 2, z, sx, sy, sz, color, o)
  }
  cyl(x, y, z, r, h, color = '#ffffff', { mat = 'matte', rx = 0, ry = 0, rz = 0, sz } = {}) {
    return this._push('cyl', mat, x, y, z, r, h, sz ?? r, rx, ry, rz, color)
  }
  sphere(x, y, z, r, color = '#ffffff', { mat = 'matte', sy, sx, sz, ry = 0 } = {}) {
    return this._push('sphere', mat, x, y, z, sx ?? r, sy ?? r, sz ?? r, 0, ry, 0, color)
  }
  cone(x, y, z, r, h, color = '#ffffff', { mat = 'matte', rx = 0, ry = 0, rz = 0 } = {}) {
    return this._push('cone', mat, x, y, z, r, h, r, rx, ry, rz, color)
  }
  /** Painted sign from the sign atlas (see signage.js). */
  sign(slot, x, y, z, rotY, w, h, { double = false, frame = false, sub = 0, subCount = 1 } = {}) {
    this.signs.push({ slot, x, y, z, rotY, w, h, sub, subCount, doubleSided: double, frame })
    return this
  }
  collide(x0, x1, z0, z1) {
    this.colliders.push([Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)])
    return this
  }
  /** Solid footprint: draws nothing, blocks the shopper. */
  solid(x, z, sx, sz, ry = 0) {
    const c = Math.abs(Math.cos(ry))
    const s = Math.abs(Math.sin(ry))
    const hx = (sx * c + sz * s) / 2
    const hz = (sx * s + sz * c) / 2
    return this.collide(x - hx, x + hx, z - hz, z + hz)
  }
  /** Invisible interactive volume picked by the reticle. */
  hotspot(kind, id, label, x, y, z, sx = 1, sy = 1, sz = 1, extra = {}) {
    this.hotspots.push({ kind, id, label, x, y, z, sx, sy, sz, ...extra })
    return this
  }
  zone(id, label, x0, x1, z0, z1, number = null) {
    this.zones.push({ id, label, number, rect: [x0, x1, z0, z1] })
    return this
  }

  finish() {
    const buckets = []
    for (const b of this.buckets.values()) {
      buckets.push({ geom: b.geom, mat: b.mat, ext: b.ext, data: { matrices: new Float32Array(b.m), colors: new Float32Array(b.c), count: b.c.length / 3 } })
    }
    return buckets
  }
}

// ---- Reusable furniture helpers (all built from primitives) ----
export function counterDesk(P, x, z, w, d, ry, top = '#f5f5f5', front = '#0b4ea2') {
  P.box(x, 0.5, z, w, 1.0, d, front, { ry, mat: 'satin' })
  P.box(x, 1.03, z, w + 0.06, 0.06, d + 0.06, top, { ry, mat: 'gloss' })
  P.solid(x, z, w + 0.1, d + 0.1, ry)
}

export function table(P, x, z, r = 0.45, color = '#f5f5f5') {
  P.cyl(x, 0.74, z, r, 0.04, color, { mat: 'gloss' })
  P.cyl(x, 0.37, z, 0.04, 0.74, '#9aa5b1', { mat: 'metal' })
  P.cyl(x, 0.02, z, 0.25, 0.04, '#9aa5b1', { mat: 'metal' })
}

export function chair(P, x, z, ry, color = '#e30613') {
  const fx = Math.sin(ry)
  const fz = Math.cos(ry)
  P.box(x, 0.45, z, 0.42, 0.05, 0.42, color, { ry, mat: 'satin' })
  P.box(x - fx * 0.2, 0.7, z - fz * 0.2, 0.42, 0.45, 0.04, color, { ry, mat: 'satin' })
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const lx = (a * Math.cos(ry) + b * Math.sin(ry)) * 0.18
    const lz = (-a * Math.sin(ry) + b * Math.cos(ry)) * 0.18
    P.cyl(x + lx, 0.22, z + lz, 0.015, 0.44, '#7d8792', { mat: 'metal' })
  }
}

export function screen(P, x, y, z, w, h, ry, color = '#0b0f14') {
  P.box(x, y, z, w + 0.04, h + 0.04, 0.05, '#1b1f24', { ry, mat: 'satin' })
  P.box(x + Math.sin(ry) * 0.026, y, z + Math.cos(ry) * 0.026, w, h, 0.005, color, { ry, mat: 'emissive' })
}

export function plant(P, x, z, s = 1) {
  P.cyl(x, 0.25 * s, z, 0.22 * s, 0.5 * s, '#6d4c41', { mat: 'satin' })
  P.sphere(x, 0.75 * s, z, 0.38 * s, '#2e7d32', { sy: 0.5 * s })
  P.sphere(x + 0.1 * s, 0.95 * s, z - 0.05 * s, 0.25 * s, '#388e3c')
}
