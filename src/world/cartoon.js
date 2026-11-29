// Cartoon 3D models in one consistent style: rounded shapes, saturated colours,
// clear-coated "toy" materials, soft blob shadows. Pure three.js builders, used
// by scene/Cartoon.jsx (trees, cars, shoppers) and scene/Operations.jsx (truck).
// Model conventions: origin on the ground, +Y up, metres.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const UP = V(0, 1, 0)

// ---------------------------------------------------------------- materials
/** Materials that follow daylight (scene/Cartoon.jsx scales them every frame). */
export const DAYLIT = []
const cache = new Map()
export function toon(color, o = {}) {
  const key = color + JSON.stringify(o)
  if (cache.has(key)) return cache.get(key)
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.28, ...o })
  DAYLIT.push({ mat: m, base: m.color.clone() })
  cache.set(key, m)
  return m
}
const glow = (color) => {
  const key = 'glow' + color
  if (!cache.has(key)) cache.set(key, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.3), toneMapped: false }))
  return cache.get(key)
}
export const M = {
  glass: () => toon('#24364f', { roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.05, metalness: 0.2 }),
  rubber: () => toon('#25272b', { roughness: 0.85, clearcoat: 0 }),
  chrome: () => toon('#dfe4ea', { roughness: 0.18, metalness: 0.9, clearcoat: 0.3 }),
  hub: () => toon('#eceff1', { roughness: 0.3, metalness: 0.4 }),
  white: () => toon('#ffffff'),
}

// ---------------------------------------------------------------- geometry
const gcache = new Map()
const memo = (key, make) => gcache.get(key) || (gcache.set(key, make()), gcache.get(key))
export const rbox = (w, h, d, r) => memo(`rb${w}|${h}|${d}|${r}`, () => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3)))
export const sphere = (r = 1) => memo(`sp${r}`, () => new THREE.SphereGeometry(r, 24, 16))
export const blob = () => memo('blob', () => new THREE.IcosahedronGeometry(1, 3))
export const capsule = (r, len) => memo(`cap${r}|${len}`, () => new THREE.CapsuleGeometry(r, len, 6, 14))
export const cyl = (rt, rb, h, seg = 20) => memo(`cy${rt}|${rb}|${h}|${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg))
export const wheelGeo = (r, w) => memo(`wh${r}|${w}`, () => new THREE.CylinderGeometry(r, r, w, 24).rotateZ(Math.PI / 2))
export const cone = (r, h) => memo(`co${r}|${h}`, () => new THREE.ConeGeometry(r, h, 20))

function mesh(geo, mat, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const m = new THREE.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  m.scale.set(sx, sy, sz)
  return m
}

// ---------------------------------------------------------------- soft shadow
let shadowTex = null
/** Soft round contact shadow (radial gradient), drawn just above the ground. */
export function shadowMaterial(opacity = 0.42) {
  if (!shadowTex) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    const x = c.getContext('2d')
    const g = x.createRadialGradient(64, 64, 4, 64, 64, 62)
    g.addColorStop(0, 'rgba(0,0,0,1)')
    g.addColorStop(0.45, 'rgba(0,0,0,0.55)')
    g.addColorStop(1, 'rgba(0,0,0,0)')
    x.fillStyle = g
    x.fillRect(0, 0, 128, 128)
    shadowTex = new THREE.CanvasTexture(c)
  }
  return new THREE.MeshBasicMaterial({ map: shadowTex, color: '#000000', transparent: true, opacity, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })
}
export const shadowGeo = () => memo('shadow', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2))
export function shadowMesh(w, d, opacity) {
  const m = new THREE.Mesh(shadowGeo(), shadowMaterial(opacity))
  m.scale.set(w, 1, d)
  m.position.y = 0.025
  m.renderOrder = 1
  return m
}

// ---------------------------------------------------------------- parts lists (instanced)
// A part = { geo, mat, m: Matrix4, tint } — tint parts take the per-instance colour.
const part = (geo, mat, x, y, z, o = {}) => {
  const e = new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)
  return { geo, mat, tint: !!o.tint, m: new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(e), V(o.sx || 1, o.sy || 1, o.sz || 1)) }
}

export const CAR_PALETTE = ['#ff5a5f', '#ffc93c', '#4cc38a', '#3d8bfd', '#ff8c42', '#9b5de5', '#f15bb5', '#00b4d8', '#ffffff', '#e63946', '#2ec4b6', '#ffd6a5']

/** Rounded toy car facing +Z (length ≈ 4.2 m). Van: tall one-box body. */
export function carParts(van = false) {
  const tint = toon('#ffffff', { clearcoat: 1, clearcoatRoughness: 0.12, roughness: 0.3 })
  const p = []
  const wz = van ? 1.75 : 1.35
  if (van) {
    p.push(part(rbox(1.95, 1.75, 5.0, 0.42), tint, 0, 1.27, 0, { tint: true }))
    p.push(part(rbox(1.72, 0.66, 0.4, 0.16), M.glass(), 0, 1.72, 2.36))
    p.push(part(rbox(2.0, 0.55, 1.15, 0.18), M.glass(), 0, 1.72, 1.55))
    p.push(part(rbox(2.0, 0.5, 2.2, 0.18), M.glass(), 0, 1.74, -0.9))
  } else {
    p.push(part(rbox(1.84, 0.74, 4.15, 0.33), tint, 0, 0.7, 0, { tint: true }))
    p.push(part(rbox(1.6, 0.72, 2.2, 0.34), tint, 0, 1.3, -0.25, { tint: true }))
    p.push(part(rbox(1.5, 0.5, 2.36, 0.22), M.glass(), 0, 1.33, -0.25)) // windscreens
    p.push(part(rbox(1.64, 0.46, 1.86, 0.2), M.glass(), 0, 1.34, -0.25)) // side windows
  }
  const bumper = toon('#3a3f47', { roughness: 0.6, clearcoat: 0.2 })
  const L2 = van ? 2.5 : 2.05
  for (const s of [-1, 1]) p.push(part(rbox(1.88, 0.24, 0.32, 0.11), bumper, 0, 0.44, s * L2))
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      p.push(part(wheelGeo(0.4, 0.34), M.rubber(), sx * 0.86, 0.4, sz * wz))
      p.push(part(wheelGeo(0.2, 0.36), M.hub(), sx * 0.86, 0.4, sz * wz))
    }
    p.push(part(sphere(0.14), glow('#fff4c2'), sx * 0.6, van ? 0.95 : 0.8, L2 + 0.05, { sz: 0.45, sy: 0.8 }))
    p.push(part(sphere(0.12), glow('#ff3b3b'), sx * 0.65, van ? 1.0 : 0.82, -L2 - 0.05, { sz: 0.45, sy: 0.8 }))
  }
  return p
}

/** Lollipop tree (round) or rounded stacked pine, about 4.5 m tall at s = 1. */
export function treeParts(kind) {
  const bark = toon('#8d5a3b', { roughness: 0.7, clearcoat: 0.15 })
  const leaf = toon('#ffffff', { roughness: 0.48, clearcoat: 0.35 })
  const p = []
  if (kind === 'pine') {
    p.push(part(cyl(0.11, 0.2, 1.3), bark, 0, 0.65, 0))
    p.push(part(cone(1.5, 1.7), leaf, 0, 1.9, 0, { tint: true }))
    p.push(part(cone(1.2, 1.5), leaf, 0, 2.85, 0, { tint: true, sx: 1, sy: 1 }))
    p.push(part(cone(0.85, 1.3), leaf, 0, 3.7, 0, { tint: true }))
    p.push(part(sphere(0.18), leaf, 0, 4.35, 0, { tint: true }))
  } else {
    p.push(part(cyl(0.13, 0.22, 2.3), bark, 0, 1.15, 0))
    p.push(part(cyl(0.06, 0.08, 0.8), bark, 0.28, 2.0, 0, { rz: -0.7 }))
    p.push(part(cyl(0.05, 0.07, 0.7), bark, -0.25, 2.15, 0.1, { rz: 0.75 }))
    for (const [x, y, z, r] of [[0, 3.05, 0, 1.25], [0.75, 2.75, 0.3, 0.88], [-0.7, 2.8, -0.25, 0.92], [0.15, 3.85, 0.1, 0.9], [-0.25, 2.65, 0.75, 0.75], [0.3, 2.7, -0.75, 0.72]]) {
      p.push(part(blob(), leaf, x, y, z, { tint: true, sx: r, sy: r * 0.95, sz: r }))
    }
  }
  return p
}

// ---------------------------------------------------------------- truck
function logoTexture() {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 256
  const x = c.getContext('2d')
  x.fillStyle = '#ffffff'
  x.fillRect(0, 0, 1024, 256)
  // stylised double chevron + wordmark
  x.lineWidth = 34
  x.lineCap = 'round'
  x.lineJoin = 'round'
  x.strokeStyle = '#e30613'
  x.beginPath()
  x.moveTo(190, 70)
  x.lineTo(120, 128)
  x.lineTo(190, 186)
  x.stroke()
  x.strokeStyle = '#0b4ea2'
  x.beginPath()
  x.moveTo(240, 70)
  x.lineTo(310, 128)
  x.lineTo(240, 186)
  x.stroke()
  x.fillStyle = '#0b4ea2'
  x.font = '900 128px system-ui, Arial, sans-serif'
  x.textBaseline = 'middle'
  x.fillText('Carrefour', 360, 136)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
let logoMat = null

/** Rounded toy delivery truck. Origin = trailer centre, cab towards −Z. */
export function makeTruck(cabColor = '#0b4ea2') {
  const g = new THREE.Group()
  const cab = toon(cabColor, { clearcoat: 1, clearcoatRoughness: 0.12, roughness: 0.28 })
  const white = toon('#fbfbfb', { clearcoat: 0.8 })
  g.add(mesh(rbox(2.55, 3.05, 12.6, 0.42), white, 0, 2.38, 0.4))
  g.add(mesh(rbox(2.6, 0.3, 12.2, 0.13), toon('#e30613'), 0, 1.25, 0.4))
  g.add(mesh(rbox(2.6, 0.22, 12.2, 0.1), toon('#0b4ea2'), 0, 3.62, 0.4))
  g.add(mesh(rbox(2.2, 0.42, 13.4, 0.16), toon('#3a3f47', { roughness: 0.6, clearcoat: 0.2 }), 0, 0.78, -0.3))
  g.add(mesh(rbox(2.5, 2.5, 2.7, 0.62), cab, 0, 2.0, -7.55))
  g.add(mesh(rbox(2.3, 0.62, 1.5, 0.3), cab, 0, 3.45, -7.25)) // roof spoiler
  g.add(mesh(rbox(2.12, 1.05, 0.14, 0.1), M.glass(), 0, 2.55, -8.88))
  g.add(mesh(rbox(2.56, 0.82, 1.1, 0.14), M.glass(), 0, 2.6, -7.85))
  g.add(mesh(rbox(1.5, 0.55, 0.1, 0.05), toon('#2b2f36'), 0, 1.35, -8.92))
  g.add(mesh(rbox(2.56, 0.36, 0.36, 0.15), toon('#9aa5b1', { metalness: 0.5 }), 0, 0.72, -8.9))
  for (const s of [-1, 1]) g.add(mesh(sphere(0.17), glow('#fff4c2'), s * 0.86, 1.3, -8.94, { sz: 0.4 }))
  for (const s of [-1, 1]) g.add(mesh(sphere(0.13), glow('#ff3b3b'), s * 1.0, 1.05, 6.72, { sz: 0.4 }))
  logoMat ||= new THREE.MeshPhysicalMaterial({ map: logoTexture(), roughness: 0.5, clearcoat: 0.6 })
  if (!DAYLIT.some((d) => d.mat === logoMat)) DAYLIT.push({ mat: logoMat, base: logoMat.color.clone() })
  for (const s of [-1, 1]) g.add(mesh(new THREE.PlaneGeometry(6.4, 1.6), logoMat, s * 1.285, 2.45, 0.6, { ry: s * Math.PI / 2 }))
  const wheels = []
  for (const z of [-7.9, 3.6, 4.95]) {
    for (const s of [-1, 1]) {
      const w = new THREE.Group()
      w.position.set(s * 1.07, 0.56, z)
      w.add(mesh(wheelGeo(0.56, 0.46), M.rubber()))
      w.add(mesh(wheelGeo(0.27, 0.48), M.hub()))
      w.add(mesh(rbox(0.5, 0.08, 0.08, 0.03), toon('#b0bec5'), 0, 0, 0)) // spoke, shows the rotation
      g.add(w)
      wheels.push(w)
    }
  }
  g.add(shadowMesh(3.8, 16.5, 0.45))
  g.userData.wheels = wheels
  g.userData.wheelR = 0.56
  return g
}

// ---------------------------------------------------------------- moving car
/** Single (non-instanced) toy car with spinning wheels, facing +Z. */
export function makeCar(color, van = false) {
  const g = new THREE.Group()
  const wheels = []
  for (const pr of carParts(van)) {
    const m = new THREE.Mesh(pr.geo, pr.tint ? toon(color, { clearcoat: 1, clearcoatRoughness: 0.12, roughness: 0.3 }) : pr.mat)
    pr.m.decompose(m.position, m.quaternion, m.scale)
    if (pr.geo.type === 'CylinderGeometry' && pr.geo.parameters.radiusTop >= 0.2) wheels.push(m)
    g.add(m)
  }
  g.add(shadowMesh(2.6, van ? 6 : 5.1, 0.45))
  g.userData.wheels = wheels
  g.userData.wheelR = 0.4
  return g
}

// ---------------------------------------------------------------- shopping cart
/** Toy shopping trolley facing +Z with a full shopping bag; handle at the back (−Z). */
export const CART_HANDLE = { y: 1.0, z: -0.62, half: 0.27 }
export function makeCart(color = '#e63946') {
  const g = new THREE.Group()
  const body = new THREE.Group() // bobs / sways; wheels stay on the ground
  g.add(body)
  const plastic = toon(color, { clearcoat: 1, clearcoatRoughness: 0.15, roughness: 0.3 })
  const rim = M.white()
  const chrome = M.chrome()
  // basket (open box with rounded walls)
  body.add(mesh(rbox(0.56, 0.04, 0.82, 0.018), plastic, 0, 0.48, 0))
  for (const s of [-1, 1]) body.add(mesh(rbox(0.04, 0.44, 0.82, 0.018), plastic, s * 0.28, 0.69, 0))
  body.add(mesh(rbox(0.56, 0.4, 0.04, 0.018), plastic, 0, 0.67, 0.4))
  body.add(mesh(rbox(0.56, 0.42, 0.04, 0.018), plastic, 0, 0.7, -0.4))
  for (const s of [-1, 1]) body.add(mesh(rbox(0.06, 0.05, 0.86, 0.022), rim, s * 0.28, 0.92, 0))
  body.add(mesh(rbox(0.62, 0.05, 0.06, 0.022), rim, 0, 0.88, 0.41))
  body.add(mesh(rbox(0.62, 0.05, 0.06, 0.022), rim, 0, 0.92, -0.41))
  // handle: chrome arms + blue grip bar
  for (const s of [-1, 1]) {
    const a = V(s * 0.27, 0.92, -0.42)
    const b = V(s * CART_HANDLE.half, CART_HANDLE.y, CART_HANDLE.z)
    const d = b.clone().sub(a)
    const arm = mesh(cyl(0.017, 0.017, d.length(), 10), chrome)
    arm.position.copy(a).add(b).multiplyScalar(0.5)
    arm.quaternion.setFromUnitVectors(UP, d.normalize())
    body.add(arm)
  }
  body.add(mesh(cyl(0.026, 0.026, CART_HANDLE.half * 2 + 0.04, 16), toon('#0b4ea2', { roughness: 0.5, clearcoat: 0.4 }), 0, CART_HANDLE.y, CART_HANDLE.z, { rz: Math.PI / 2 }))
  // chassis, tray, legs, casters
  for (const s of [-1, 1]) body.add(mesh(rbox(0.03, 0.03, 0.86, 0.012), chrome, s * 0.23, 0.17, 0))
  body.add(mesh(rbox(0.46, 0.02, 0.6, 0.01), toon('#9aa5b1', { metalness: 0.5 }), 0, 0.2, 0))
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) body.add(mesh(cyl(0.014, 0.014, 0.3, 8), chrome, sx * 0.23, 0.32, sz * 0.36))
  const wheels = []
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(mesh(rbox(0.04, 0.09, 0.05, 0.015), chrome, sx * 0.23, 0.13, sz * 0.36))
      const w = new THREE.Group()
      w.position.set(sx * 0.23, 0.065, sz * 0.36)
      w.add(mesh(wheelGeo(0.065, 0.04), M.rubber()))
      w.add(mesh(rbox(0.045, 0.1, 0.02, 0.008), M.hub()))
      g.add(w)
      wheels.push(w)
    }
  }
  // shopping inside: kraft bag with handles, baguette, salad, bottle, oranges
  const bag = toon('#d9a066', { roughness: 0.75, clearcoat: 0.1 })
  body.add(mesh(rbox(0.34, 0.38, 0.24, 0.035), bag, 0.06, 0.69, 0.08))
  body.add(mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 20, Math.PI), bag, 0.06, 0.88, 0.08))
  body.add(mesh(capsule(0.04, 0.42), toon('#e0a458', { roughness: 0.6 }), -0.14, 0.86, 0.12, { rx: -0.55, rz: 0.15 }))
  body.add(mesh(sphere(0.11), toon('#6cc551', { roughness: 0.55 }), 0.1, 0.9, 0.06, { sy: 0.8 }))
  body.add(mesh(cyl(0.045, 0.045, 0.3), toon('#4fc3f7', { roughness: 0.1, clearcoat: 1 }), -0.15, 0.68, -0.22))
  body.add(mesh(cyl(0.02, 0.02, 0.07), toon('#0b4ea2'), -0.15, 0.86, -0.22))
  for (const [x, z] of [[0.15, -0.2], [0.07, -0.26], [0.18, -0.29]]) body.add(mesh(sphere(0.055), toon('#ff9f1c', { roughness: 0.5 }), x, 0.56, z))
  g.add(shadowMesh(0.85, 1.25, 0.38))
  g.userData = { body, wheels, wheelR: 0.065 }
  return g
}

// ---------------------------------------------------------------- shopper
const SKIN = ['#f6c9a6', '#e8b48c', '#c68b62', '#8d5b3f', '#f1d2b6']
const HAIR = ['#3b2a20', '#1e1e1e', '#a0522d', '#e2b659', '#6d4c41', '#b0b0b0']
const SHIRT = ['#3d8bfd', '#ff5a5f', '#4cc38a', '#ffc93c', '#9b5de5', '#ff8c42', '#00b4d8']
const PANTS = ['#2f3e60', '#4a4e57', '#355c7d', '#5d4037', '#1f2a44']
export const ARM = { upper: 0.3, fore: 0.28 }

/**
 * Friendly cartoon person (big head, smile, rounded limbs). The legs animate in
 * place; the arms are separate meshes posed by two-bone IK each frame so the
 * hands sit exactly on a target (the trolley handle).
 */
export function makeShopper(seed = 0) {
  const pick = (a, k) => a[(seed * 7 + k * 3) % a.length]
  const skin = toon(pick(SKIN, 1), { roughness: 0.55, clearcoat: 0.2 })
  const shirt = toon(pick(SHIRT, 2), { roughness: 0.55, clearcoat: 0.25 })
  const pants = toon(pick(PANTS, 3), { roughness: 0.6, clearcoat: 0.15 })
  const hair = toon(pick(HAIR, 4), { roughness: 0.5, clearcoat: 0.4 })
  const shoe = toon(seed % 2 ? '#ffffff' : '#2b2f36', { roughness: 0.45 })
  const dark = toon('#1b1b1f', { roughness: 0.2, clearcoat: 1 })
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  // legs: hip → knee → foot
  const legs = []
  for (const s of [-1, 1]) {
    const hip = new THREE.Group()
    hip.position.set(s * 0.1, 0.9, 0)
    hip.add(mesh(capsule(0.078, 0.3), pants, 0, -0.21, 0))
    const knee = new THREE.Group()
    knee.position.y = -0.43
    knee.add(mesh(capsule(0.066, 0.28), pants, 0, -0.2, 0))
    knee.add(mesh(rbox(0.13, 0.1, 0.27, 0.045), shoe, 0, -0.42, 0.05))
    hip.add(knee)
    body.add(hip)
    legs.push({ hip, knee })
  }
  body.add(mesh(rbox(0.36, 0.2, 0.25, 0.09), pants, 0, 0.94, 0))
  body.add(mesh(capsule(0.2, 0.3), shirt, 0, 1.2, 0, { sz: 0.78 }))
  body.add(mesh(cyl(0.06, 0.065, 0.12), skin, 0, 1.47, 0))
  // head
  const head = new THREE.Group()
  head.position.set(0, 1.66, 0.01)
  head.add(mesh(sphere(0.19), skin, 0, 0, 0, { sy: 1.05 }))
  head.add(mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, 0.02, -0.01, { sy: 0.9 }))
  head.add(mesh(sphere(0.07), hair, 0.07, 0.13, 0.11, { sy: 0.6, sx: 1.4 })) // fringe
  for (const s of [-1, 1]) {
    head.add(mesh(sphere(0.045), skin, s * 0.19, -0.01, 0))
    head.add(mesh(sphere(0.046), M.white(), s * 0.072, 0.03, 0.158, { sz: 0.55 }))
    head.add(mesh(sphere(0.026), dark, s * 0.072, 0.03, 0.18, { sz: 0.55 }))
    head.add(mesh(rbox(0.07, 0.016, 0.02, 0.006), hair, s * 0.075, 0.1, 0.172, { rz: s * -0.15 }))
    head.add(mesh(sphere(0.03), toon('#ff9aa2', { roughness: 0.6, transparent: true, opacity: 0.7 }), s * 0.115, -0.04, 0.155, { sz: 0.4 }))
  }
  head.add(mesh(sphere(0.032), skin, 0, -0.01, 0.192))
  head.add(mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20, Math.PI), toon('#8c2f39', { roughness: 0.4 }), 0, -0.065, 0.17, { rz: Math.PI }))
  body.add(head)
  // arms: posed in world space by solveArms()
  const arms = new THREE.Group()
  const limb = (r, len, mat) => {
    const m = mesh(capsule(r, len), mat)
    arms.add(m)
    return m
  }
  const sides = [-1, 1].map((s) => ({
    s,
    shoulder: V(s * 0.215, 1.38, 0),
    upper: limb(0.064, ARM.upper, shirt),
    fore: limb(0.052, ARM.fore, skin),
    hand: (() => {
      const h = new THREE.Group()
      h.add(mesh(sphere(0.062), skin, 0, 0, 0, { sx: 1.05, sy: 0.85, sz: 1.15 }))
      h.add(mesh(sphere(0.026), skin, -s * 0.045, 0.03, 0.03)) // thumb over the bar
      arms.add(h)
      return h
    })(),
  }))
  root.add(shadowMesh(0.75, 0.75, 0.45))
  return { root, body, legs, head, arms, sides }
}

const _S = V(0, 0, 0)
const _D = V(0, 0, 0)
const _P = V(0, 0, 0)
const _E = V(0, 0, 0)
const _W = V(0, 0, 0)
const _T = V(0, 0, 0)

function placeLimb(m, a, b) {
  _T.subVectors(b, a)
  m.position.addVectors(a, b).multiplyScalar(0.5)
  m.quaternion.setFromUnitVectors(UP, _T.normalize())
}

/**
 * Two-bone IK: shoulder S → elbow → wrist on target. The elbow bends towards
 * `pole` (outwards, down, back), so arms never fold through the body.
 */
export function solveArm(S, target, pole, L1, L2, outE, outW) {
  _D.subVectors(target, S)
  const dist = THREE.MathUtils.clamp(_D.length(), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3)
  _D.normalize()
  const a = (L1 * L1 + dist * dist - L2 * L2) / (2 * dist)
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a))
  _P.copy(pole).addScaledVector(_D, -pole.dot(_D)).normalize()
  outE.copy(S).addScaledVector(_D, a).addScaledVector(_P, h)
  outW.copy(S).addScaledVector(_D, dist)
}

/** Pose both arms so each hand grips `grips[i]` (world space). */
export function poseArms(sh, grips, right, back) {
  for (const [i, side] of sh.sides.entries()) {
    sh.body.localToWorld(_S.copy(side.shoulder))
    const pole = _T.set(0, -1, 0).addScaledVector(right, side.s * 0.75).addScaledVector(back, 0.45)
    const poleCopy = pole.clone()
    solveArm(_S, grips[i], poleCopy, ARM.upper, ARM.fore, _E, _W)
    placeLimb(side.upper, _S, _E)
    placeLimb(side.fore, _E, _W)
    side.hand.position.copy(_W)
    side.hand.quaternion.copy(side.fore.quaternion)
  }
}
