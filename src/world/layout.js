// Deterministic store layout: fixtures, product placements, colliders and
// signage are generated once as flat typed arrays ready for InstancedMesh.
//
// Floor plan (top view, entrance at the bottom / +Z):
//   back wall   : 2 Boucherie (fridges) · 3 Poissonnerie (ice counter) · 4 Produits laitiers (fridges)
//   gondolas    : 7 double-sided gondolas split by a cross aisle → 16 shelf slots (back / front halves)
//   left side   : 1 Fruits & Légumes stands
//   right front : 5 Boulangerie & Pâtisserie (wooden wall racks + island)
//   centre      : 20 Promotions (red stands + têtes de gondole), self-checkouts at the entrance
import { Matrix4, Quaternion, Vector3, Euler } from 'three'
import { CATEGORIES, PRODUCTS, productsOf } from '../data/catalog'
import { cellRect, tagRect } from './labels'
import { SIGN } from './signage'

// Main food hall. The west hall, gallery, back-of-house and exterior live in building.js.
export const STORE = { minX: -19.5, maxX: 17.6, minZ: -26.6, maxZ: 13.5, height: 6 }
// Shoppers start outside, on the forecourt facing the illuminated entrance.
export const SPAWN = { x: 5.5, z: 41, yaw: 0 }
export const EYE = 1.62

const MODULE = 1.25
const G_X = [-12.6, -8.4, -4.2, 0, 4.2, 8.4, 12.6]
const G_Z0 = -22
const HALF_MODULES = 9
const CROSS = 2.5 // cross-aisle width between back and front gondola halves
const G_MID0 = G_Z0 + HALF_MODULES * MODULE // -10.75
const G_MID1 = G_MID0 + CROSS // -8.25
const G_END = G_MID1 + HALF_MODULES * MODULE // 3
const GONDOLA_LEVELS = [0.12, 0.5, 0.88, 1.26, 1.64]
const FRIDGE_LEVELS = [0.22, 0.6, 0.98, 1.36, 1.74]
const BOARD_T = 0.025
const CELL_X = 8.4
const CELL_Z = 12.5

// Shelf "slots": aisle columns between gondolas, each split into a front and back half.
// [column x, front department, back department]
export const COLUMNS = [
  { x: -14.45, range: [-15.6, -13.1], front: 'bebe', back: 'animalerie' },
  { x: -10.5, range: [-12.1, -8.9], front: 'epicerie', back: 'epicerie' },
  { x: -6.3, range: [-7.9, -4.7], front: 'snacks', back: 'surgeles' },
  { x: -2.1, range: [-3.7, -0.5], front: 'boissons', back: 'boissons' },
  { x: 2.1, range: [0.5, 3.7], front: 'hygiene', back: 'entretien' },
  { x: 6.3, range: [4.7, 7.9], front: 'electronique', back: 'maison' },
  { x: 10.5, range: [8.9, 12.1], front: 'jouets', back: 'papeterie' },
  { x: 15.1, range: [13.1, 17.6], front: 'vetements', back: 'jardinage' },
]
// West hall ("Maison · High-Tech · Loisirs · Marché frais"): same gondola system.
const W_G_X = [-42, -37.8, -33.6, -29.4, -25.2]
const W_Z0 = -21
const W_MID0 = W_Z0 + HALF_MODULES * MODULE // -9.75
const W_MID1 = W_MID0 + CROSS // -7.25
const W_END = W_MID1 + HALF_MODULES * MODULE // 4
export const WEST_COLUMNS = [
  { x: -44.1, range: [-45.45, -42.5], front: 'telephonie', back: 'petitelectro', wallFront: 'tv', wallBack: 'grostelectro' },
  { x: -39.9, range: [-41.5, -38.3], front: 'linge', back: 'puericulture' },
  { x: -35.7, range: [-37.3, -34.1], front: 'sport', back: 'camping' },
  { x: -31.5, range: [-33.1, -29.9], front: 'auto', back: 'cave' },
  { x: -27.3, range: [-28.9, -25.7], front: 'bio', back: 'local' },
  { x: -22.35, range: [-24.7, -20.0], front: 'monde', back: 'sansgluten' },
]
// Service counters on the west hall's back wall
export const WEST_COUNTERS = [
  { cat: 'boucherie_trad', x0: -45.3, style: 'deli' },
  { cat: 'charcuterie', x0: -39.6, style: 'deli' },
  { cat: 'traiteur', x0: -33.9, style: 'deli' },
  { cat: 'rotisserie', x0: -28.2, style: 'rotisserie' },
]
// kept for the minimap / lights (aisle centre lines)
export const AISLES = COLUMNS
export const WEST = { xs: W_G_X, z0: W_Z0, mid0: W_MID0, mid1: W_MID1, z1: W_END }

// Fixture palettes (structure colours per department style)
export const STYLES = {
  gondola: { back: '#dfe4ea', board: '#f4f6f9', edge: '#1d5fbf', header: '#1d5fbf', plinth: '#cfd6df', side: '#f4f6f9', upright: '#b9c2cc' },
  freezer: { back: '#1b2531', board: '#dbe6ef', edge: '#29b6f6', header: '#0b3a7e', plinth: '#0b3a7e', side: '#e8edf3', upright: '#90a4ae' },
  fridge: { back: '#2d3a4a', board: '#e9eef3', edge: '#1d5fbf', header: '#0b3a7e', plinth: '#0b3a7e', side: '#e8edf3', upright: '#90a4ae' },
  butcher: { back: '#3b2a2a', board: '#eceff1', edge: '#c62828', header: '#8e1b1b', plinth: '#8e1b1b', side: '#eceff1', upright: '#90a4ae' },
  fish: { back: '#e3f2fd', board: '#f1f8fd', edge: '#0277bd', header: '#0277bd', plinth: '#0277bd', side: '#ffffff', upright: '#b0bec5' },
  bakery: { back: '#8d6e63', board: '#c8a27a', edge: '#6d4c41', header: '#5d4037', plinth: '#6d4c41', side: '#a1887f', upright: '#6d4c41' },
  promo: { back: '#d7141a', board: '#d7141a', edge: '#ffd400', header: null, plinth: '#d7141a', side: '#d7141a', upright: '#b71c1c' },
  deli: { back: '#f3ece2', board: '#fbf7f1', edge: '#6d4c41', header: '#6d4c41', plinth: '#5d4037', side: '#efebe9', upright: '#a1887f' },
  rotisserie: { back: '#3e2723', board: '#efebe9', edge: '#bf360c', header: '#bf360c', plinth: '#4e342e', side: '#efebe9', upright: '#6d4c41' },
  jewelry: { back: '#1a1a2e', board: '#3a1030', edge: '#d4af37', header: null, plinth: '#111111', side: '#111111', upright: '#111111' },
  tvwall: { back: '#14171c', board: '#2a2f36', edge: '#00b0ff', header: '#0b3a7e', plinth: '#14171c', side: '#2a2f36', upright: '#2a2f36' },
  floor: { back: '#eceff1', board: '#cfd8dc', edge: '#1d5fbf', header: '#1d5fbf', plinth: '#b0bec5', side: '#eceff1', upright: '#cfd8dc' },
  bulk: { back: '#d7ccc8', board: '#a1887f', edge: '#5d4037', header: '#5d4037', plinth: '#5d4037', side: '#8d6e63', upright: '#6d4c41' },
  pharma: { back: '#e8f5e9', board: '#ffffff', edge: '#2e7d32', header: '#2e7d32', plinth: '#2e7d32', side: '#ffffff', upright: '#c8e6c9' },
}

function hash(...n) {
  let h = 2166136261
  for (const v of n) {
    h ^= v + 0x9e3779b9 + (h << 6) + (h >>> 2)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h
}

const _m = new Matrix4()
const _q = new Quaternion()
const _p = new Vector3()
const _s = new Vector3()
const _e = new Euler()
const UP = new Vector3(0, 1, 0)

function compose(x, y, z, rotY, sx, sy, sz, out, offset) {
  _p.set(x, y, z)
  _q.setFromAxisAngle(UP, rotY)
  _s.set(sx, sy, sz)
  _m.compose(_p, _q, _s)
  _m.toArray(out, offset)
}

// Growable float buffer → typed array at the end.
class Buf {
  constructor(stride) { this.stride = stride; this.data = [] }
  get count() { return this.data.length / this.stride }
  push(...v) { for (const x of v) this.data.push(x) }
  toArray() { return new Float32Array(this.data) }
}

class BoxList {
  constructor() { this.m = []; this.c = [] }
  add(x, y, z, rotY, sx, sy, sz, color = [1, 1, 1]) {
    const arr = new Array(16)
    compose(x, y, z, rotY, sx, sy, sz, arr, 0)
    this.m.push(...arr)
    this.c.push(...color)
  }
  get count() { return this.m.length / 16 }
  finish() { return { matrices: new Float32Array(this.m), colors: new Float32Array(this.c), count: this.count } }
}

const hexToRgb = (h) => {
  const n = parseInt(h.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
}

export const SHAPES = ['box', 'bottle', 'can', 'jar']

function makeFace(def) {
  const rotY = Math.atan2(def.normal[0], def.normal[1])
  // Local +X of a rotated box/plane, used to orient impostors along the face.
  const localX = [Math.cos(rotY), -Math.sin(rotY)]
  return { style: 'gondola', ...def, rotY, localX, length: def.modules * def.moduleW }
}

export function buildFaces() {
  const faces = []
  let id = 0
  const add = (d) => faces.push(makeFace({ id: id++, ...d }))
  const G = { modules: HALF_MODULES, moduleW: MODULE, levels: GONDOLA_LEVELS, depth: 0.47, height: 2.05 }
  // Gondolas: west/east faces × back/front halves. The west face of gondola i
  // faces column i, its east face column i+1.
  G_X.forEach((gx, i) => {
    for (const [z0, half] of [[G_Z0, 'back'], [G_MID1, 'front']]) {
      const westCat = COLUMNS[i][half]
      const eastCat = COLUMNS[i + 1][half]
      add({ ...G, kind: 'gondola', cat: westCat, style: westCat === 'surgeles' ? 'freezer' : 'gondola', origin: [gx - 0.5, z0], along: [0, 1], normal: [-1, 0] })
      add({ ...G, kind: 'gondola', cat: eastCat, style: eastCat === 'surgeles' ? 'freezer' : 'gondola', origin: [gx + 0.5, z0], along: [0, 1], normal: [1, 0] })
    }
    // Tête de gondole (Promotions) facing the main transverse aisle — always rendered.
    add({ kind: 'endcap', cat: 'promotions', origin: [gx - 0.5, G_END + 0.5], along: [1, 0], normal: [0, 1], modules: 1, moduleW: 1.0, levels: GONDOLA_LEVELS, depth: 0.45, height: 2.05, style: 'gondola' })
  })
  // Right wall shelving (column 8): Jardinage at the back, Vêtements at the front
  const wallX = STORE.maxX - 0.55
  add({ ...G, kind: 'wall', cat: 'jardinage', origin: [wallX, G_Z0], normal: [-1, 0], along: [0, 1], depth: 0.5, height: 2.2 })
  add({ ...G, kind: 'wall', cat: 'vetements', origin: [wallX, G_MID1], normal: [-1, 0], along: [0, 1], depth: 0.5, height: 2.2 })
  // Back wall: butcher fridges · fish counter · dairy fridges
  const fz = STORE.minZ + 0.75
  add({ kind: 'fridge', cat: 'boucherie', style: 'butcher', origin: [-15, fz], along: [1, 0], normal: [0, 1], modules: 8, moduleW: MODULE, levels: FRIDGE_LEVELS, depth: 0.6, height: 2.15 })
  add({ kind: 'counter', cat: 'poissonnerie', style: 'fish', origin: [-4.4, fz + 0.8], along: [1, 0], normal: [0, 1], modules: 7, moduleW: MODULE, levels: [0.62, 0.9], depth: 0.85, height: 1.2 })
  add({ kind: 'fridge', cat: 'laitiers', style: 'fridge', origin: [5, fz], along: [1, 0], normal: [0, 1], modules: 8, moduleW: MODULE, levels: FRIDGE_LEVELS, depth: 0.6, height: 2.15 })
  // Bakery: wooden racks on the right wall near the entrance + an island
  add({ kind: 'wall', cat: 'boulangerie', style: 'bakery', origin: [wallX, 5.6], along: [0, 1], normal: [-1, 0], modules: 6, moduleW: MODULE, levels: [0.35, 0.75, 1.15, 1.55], depth: 0.5, height: 2.0 })
  add({ kind: 'island', cat: 'boulangerie', style: 'bakery', origin: [12.95, 8.4], along: [0, 1], normal: [-1, 0], modules: 3, moduleW: MODULE, levels: [0.55, 0.9], depth: 0.42, height: 1.25 })
  add({ kind: 'island', cat: 'boulangerie', style: 'bakery', origin: [13.85, 12.15], along: [0, -1], normal: [1, 0], modules: 3, moduleW: MODULE, levels: [0.55, 0.9], depth: 0.42, height: 1.25 })
  // ---- West hall ----
  W_G_X.forEach((gx, i) => {
    for (const [z0, half] of [[W_Z0, 'back'], [W_MID1, 'front']]) {
      add({ ...G, kind: 'gondola', cat: WEST_COLUMNS[i][half], origin: [gx - 0.5, z0], along: [0, 1], normal: [-1, 0] })
      add({ ...G, kind: 'gondola', cat: WEST_COLUMNS[i + 1][half], origin: [gx + 0.5, z0], along: [0, 1], normal: [1, 0] })
    }
  })
  // West wall: TV wall (front half) and large appliances on floor plinths (back half)
  add({ kind: 'wall', cat: 'tv', style: 'tvwall', origin: [-45.7, W_MID1], along: [0, 1], normal: [1, 0], modules: 7, moduleW: 1.6, levels: [0.6, 1.45], depth: 0.3, height: 2.4 })
  add({ kind: 'wall', cat: 'grostelectro', style: 'floor', origin: [-45.25, W_Z0], along: [0, 1], normal: [1, 0], modules: 9, moduleW: MODULE, levels: [0.05], depth: 0.75, height: 2.0 })
  // Shelving against the main hall wall (west side), back half only (front half is the passage)
  add({ ...G, kind: 'wall', cat: 'sansgluten', origin: [-20.0, W_Z0], along: [0, 1], normal: [-1, 0], depth: 0.5, height: 2.2 })
  // Marché frais: service counters on the back wall
  for (const c of WEST_COUNTERS) {
    add({ kind: 'counter', cat: c.cat, style: c.style, origin: [c.x0, fz + 0.8], along: [1, 0], normal: [0, 1], modules: 4, moduleW: MODULE, levels: [0.62, 0.9], depth: 0.85, height: 1.2 })
  }
  // Islands: bulk silos and jewellery showcases
  add({ kind: 'island', cat: 'vrac', style: 'bulk', origin: [-33.5, 8.42], along: [1, 0], normal: [0, 1], modules: 3, moduleW: MODULE, levels: [0.45, 0.95], depth: 0.4, height: 1.55 })
  add({ kind: 'island', cat: 'vrac', style: 'bulk', origin: [-29.75, 7.58], along: [-1, 0], normal: [0, -1], modules: 3, moduleW: MODULE, levels: [0.45, 0.95], depth: 0.4, height: 1.55 })
  add({ kind: 'island', cat: 'bijouterie', style: 'jewelry', origin: [-43.5, 9.45], along: [1, 0], normal: [0, 1], modules: 3, moduleW: MODULE, levels: [0.9], depth: 0.5, height: 1.25 })
  add({ kind: 'island', cat: 'bijouterie', style: 'jewelry', origin: [-39.75, 8.45], along: [-1, 0], normal: [0, -1], modules: 3, moduleW: MODULE, levels: [0.9], depth: 0.5, height: 1.25 })
  // Pharmacie & Parapharmacie (gallery shop)
  add({ ...G, kind: 'island', cat: 'pharmacie', style: 'pharma', origin: [-19.05, 18.2], along: [0, 1], normal: [1, 0], modules: 3, depth: 0.45 })
  add({ ...G, kind: 'island', cat: 'pharmacie', style: 'pharma', origin: [-18.8, 22.4], along: [1, 0], normal: [0, -1], modules: 3, depth: 0.45 })
  // Promotions: two red "Low prices every day" stands (two faces each)
  for (const cx of [7.6, 0]) {
    add({ kind: 'promo', cat: 'promotions', style: 'promo', origin: [cx - 1.2, 7.0], along: [1, 0], normal: [0, 1], modules: 2, moduleW: 1.2, levels: [0.42, 0.82, 1.22], depth: 0.38, height: 1.45 })
    add({ kind: 'promo', cat: 'promotions', style: 'promo', origin: [cx + 1.2, 6.2], along: [-1, 0], normal: [0, -1], modules: 2, moduleW: 1.2, levels: [0.42, 0.82, 1.22], depth: 0.38, height: 1.45 })
  }
  return faces
}

function facePoint(face, s) {
  return [face.origin[0] + face.along[0] * s, face.origin[1] + face.along[1] * s]
}

const ALWAYS = new Set(['endcap', 'promo', 'island'])

export function generateLayout({ rows = 2 } = {}) {
  const faces = buildFaces()

  // Face-chunks: LOD + streaming unit. Each belongs to a spatial cell.
  const chunks = []
  const cells = new Map()
  const getCell = (key, cx, cz, always) => {
    if (!cells.has(key)) cells.set(key, { key, center: [cx, cz], always, chunks: [], shapes: {}, tags: new Buf(20) })
    return cells.get(key)
  }

  const boards = new BoxList()
  const edges = new BoxList()
  const panels = new BoxList() // back panels — also used as pick occluders

  for (const face of faces) {
    const st = STYLES[face.style]
    const C = Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v && hexToRgb(v)]))
    const pool = productsOf(face.cat).filter((p) => p.shape !== 'fruit')
    const n = face.normal
    const always = ALWAYS.has(face.kind)
    const cm = face.modules // one chunk per face (≤ 11.25 m)
    const chunkCount = Math.ceil(face.modules / cm)
    const faceChunks = []
    for (let c = 0; c < chunkCount; c++) {
      const m0 = c * cm
      const m1 = Math.min(face.modules, m0 + cm)
      const sMid = ((m0 + m1) / 2) * face.moduleW
      const [mx, mz] = facePoint(face, sMid)
      const key = always ? 'always' : `${Math.floor((mx + 20) / CELL_X)}:${Math.floor((mz + 27) / CELL_Z)}`
      const cell = getCell(key, mx, mz, always)
      const chunk = { id: chunks.length, face, m0, m1, center: [mx, mz], cell: key, impostor: !always, placements: [] }
      chunks.push(chunk)
      cell.chunks.push(chunk.id)
      faceChunks.push(chunk)
    }
    if (cells.get('always')) cells.get('always').center = [4, 7]

    // Structure
    const L = face.length
    const [ox, oz] = facePoint(face, L / 2)
    panels.add(ox - n[0] * (face.depth + 0.02), face.height / 2, oz - n[1] * (face.depth + 0.02), face.rotY, L, face.height, 0.04, C.back)
    // kick plate
    boards.add(ox - n[0] * 0.04, face.levels[0] / 2, oz - n[1] * 0.04, face.rotY, L, face.levels[0], 0.03, C.plinth)
    // coloured top header strip, like the reference gondolas
    if (C.header) edges.add(ox - n[0] * 0.02, face.height - 0.05, oz - n[1] * 0.02, face.rotY, L, 0.1, 0.03, C.header)
    // end side panels
    for (const s of [0, L]) {
      const [ex, ez] = facePoint(face, s)
      boards.add(ex - n[0] * face.depth / 2, face.height / 2, ez - n[1] * face.depth / 2, face.rotY + Math.PI / 2, face.depth, face.height, 0.03, C.side)
    }
    for (let m = 0; m < face.modules; m++) {
      const chunk = faceChunks[Math.floor(m / cm)]
      const cell = cells.get(chunk.cell)
      const sMod = (m + 0.5) * face.moduleW
      const [mx, mz] = facePoint(face, sMod)
      // upright between modules
      const [ux, uz] = facePoint(face, m * face.moduleW)
      if (m > 0) panels.add(ux - n[0] * (face.depth - 0.01), face.height / 2, uz - n[1] * (face.depth - 0.01), face.rotY, 0.035, face.height, 0.035, C.upright)

      face.levels.forEach((ly, l) => {
        // shelf board + blue (or yellow on promo) front edge
        boards.add(mx - n[0] * face.depth / 2, ly + BOARD_T / 2, mz - n[1] * face.depth / 2, face.rotY, face.moduleW - 0.01, BOARD_T, face.depth, C.board)
        edges.add(mx + n[0] * 0.004, ly - 0.004, mz + n[1] * 0.004, face.rotY, face.moduleW - 0.01, 0.05, 0.012, C.edge)

        const nextY = face.levels[l + 1] ?? face.height - 0.1
        const clearance = nextY - ly - BOARD_T - 0.02
        const candidates = pool.filter((p) => p.dims[1] <= clearance)
        if (!candidates.length) return
        let u = 0.025
        const end = face.moduleW - 0.025
        let k = 0
        while (u < end) {
          const h = hash(face.id, m >> 1, l, k)
          const prod = candidates[(Math.floor(m / 2) + l * 2 + k + (h % 3)) % candidates.length]
          const pw = prod.dims[0] + 0.004
          const maxF = Math.floor((end - u) / pw)
          if (maxF < 1) {
            // try to fill the remaining gap with the narrowest product
            const narrow = candidates.reduce((a, b) => (a.dims[0] < b.dims[0] ? a : b))
            if (narrow.dims[0] + 0.004 > end - u) break
            k++
            if (k > 12) break
            continue
          }
          const facings = Math.max(1, Math.min(maxF, 2 + (h % 4)))
          const depthRows = Math.max(1, Math.min(rows, Math.floor((face.depth - 0.03) / (prod.dims[2] + 0.004))))
          const shapeBuf = cell.shapes[prod.shape] || (cell.shapes[prod.shape] = { m: new Buf(16), uv: new Buf(4), idx: [] })
          const uv = cellRect(prod.index)
          for (let f = 0; f < facings; f++) {
            const s = m * face.moduleW + u + pw * (f + 0.5)
            const [fx, fz] = facePoint(face, s)
            for (let r = 0; r < depthRows; r++) {
              const back = prod.dims[2] / 2 + 0.012 + r * (prod.dims[2] + 0.004)
              const jitter = ((hash(face.id, m, l, k, f, r) % 100) / 100 - 0.5) * 0.06
              const arr = new Array(16)
              compose(fx - n[0] * back, ly + BOARD_T, fz - n[1] * back, face.rotY + jitter, prod.dims[0], prod.dims[1], prod.dims[2], arr, 0)
              shapeBuf.m.push(...arr)
              shapeBuf.uv.push(...uv)
              shapeBuf.idx.push(prod.index)
            }
            chunk.placements.push({ s, y: ly + BOARD_T, idx: prod.index })
          }
          // price tag centred under the block
          const sTag = m * face.moduleW + u + (pw * facings) / 2
          const [tx, tz] = facePoint(face, sTag)
          const tm = new Array(16)
          compose(tx + n[0] * 0.012, ly - 0.004, tz + n[1] * 0.012, face.rotY, 0.078, 0.039, 1, tm, 0)
          cell.tags.push(...tm, ...tagRect(prod.index))
          u += facings * pw + 0.008
          k++
        }
      })
    }
  }

  // Finalise cell buffers
  const cellList = [...cells.values()].map((cell) => {
    const shapes = {}
    for (const [shape, b] of Object.entries(cell.shapes)) {
      shapes[shape] = { matrices: b.m.toArray(), uvRects: b.uv.toArray(), productIdx: Uint16Array.from(b.idx), count: b.idx.length }
    }
    const tagData = cell.tags.toArray()
    const tagCount = tagData.length / 20
    const tagM = new Float32Array(tagCount * 16)
    const tagUV = new Float32Array(tagCount * 4)
    for (let i = 0; i < tagCount; i++) {
      tagM.set(tagData.subarray(i * 20, i * 20 + 16), i * 16)
      tagUV.set(tagData.subarray(i * 20 + 16, i * 20 + 20), i * 4)
    }
    return { key: cell.key, center: cell.center, always: cell.always, chunks: cell.chunks, shapes, tags: { matrices: tagM, uvRects: tagUV, count: tagCount } }
  })

  // First shelf location of every product (robot restocking, "guide me to")
  const productSpots = {}
  for (const c of chunks) {
    const f = c.face
    for (const pl of c.placements) {
      if (productSpots[pl.idx]) continue
      productSpots[pl.idx] = { x: f.origin[0] + f.along[0] * pl.s + f.normal[0] * 0.75, z: f.origin[1] + f.along[1] * pl.s + f.normal[1] * 0.75, yaw: Math.atan2(f.normal[0], f.normal[1]) }
    }
  }
  const produce = buildProduce()
  Object.assign(productSpots, Object.fromEntries(Object.entries(produce.spots).filter(([k]) => !productSpots[k])))

  return {
    productSpots,
    faces,
    chunks,
    cells: cellList,
    boards: boards.finish(),
    edges: edges.finish(),
    panels: panels.finish(),
    produce,
    colliders: buildColliders(faces),
    kiosks: KIOSKS,
    signs: buildSigns(),
    lights: buildLights(),
  }
}

// ---- Fruits & légumes stands (left side) ----
function buildProduce() {
  const fruits = PRODUCTS.filter((p) => p.shape === 'fruit')
  const tables = []
  const crates = new BoxList()
  const fruitM = []
  const fruitC = []
  const fruitIdx = []
  const tags = []
  const spots = {}
  const tilt = -0.28 // crates lean toward the aisle (+x)
  const tableX = -16.7
  const m = new Matrix4()
  const local = new Vector3()
  for (let t = 0; t < 6; t++) {
    const tz = -19 + t * 3.6
    tables.push({ x: tableX, z: tz })
    for (let c = 0; c < 2; c++) {
      const prod = fruits[(t * 2 + c) % fruits.length]
      const cz = tz - 0.42 + c * 0.84
      // crate frame: tilted around Z so its top faces +x
      m.compose(new Vector3(tableX, 0.92, cz), new Quaternion().setFromEuler(_e.set(0, 0, tilt)), new Vector3(1, 1, 1))
      const crateCol = hexToRgb('#a87a4d')
      // crate base + sides in crate space
      const parts = [
        [0, -0.06, 0, 0.9, 0.02, 0.8],
        [0, 0.0, -0.4, 0.9, 0.14, 0.02],
        [0, 0.0, 0.4, 0.9, 0.14, 0.02],
        [-0.45, 0.0, 0, 0.02, 0.14, 0.8],
        [0.45, 0.0, 0, 0.02, 0.14, 0.8],
      ]
      for (const [px, py, pz, sx, sy, sz] of parts) {
        local.set(px, py, pz).applyMatrix4(m)
        const arr = new Array(16)
        new Matrix4().compose(local, new Quaternion().setFromEuler(_e.set(0, 0, tilt)), new Vector3(sx, sy, sz)).toArray(arr)
        crates.m.push(...arr)
        crates.c.push(...crateCol)
      }
      const { r, elong, color, color2 } = prod.fruit
      const c1 = hexToRgb(color)
      const c2 = hexToRgb(color2)
      const stepX = r * 2.05
      const stepZ = (elong > 2 ? r * 2.4 : r * 2.05 * Math.min(1.3, elong))
      for (let layer = 0; layer < 2; layer++) {
        for (let ix = 0; ix * stepX < 0.84; ix++) {
          for (let iz = 0; iz * stepZ < 0.74; iz++) {
            const h = hash(t, c, ix, iz, layer)
            local.set(-0.41 + ix * stepX + (layer ? r : 0), -0.05 + r + layer * r * 1.5, -0.36 + iz * stepZ + (layer ? r * 0.8 : 0))
            if (local.x > 0.43 || local.z > 0.38) continue
            local.applyMatrix4(m)
            const q = new Quaternion().setFromEuler(_e.set((h % 7) * 0.5, (h % 13) * 0.4, elong > 2 ? 0.3 : (h % 5) * 0.6))
            const sc = r * (0.9 + (h % 20) / 100)
            const arr = new Array(16)
            new Matrix4().compose(local, q, new Vector3(sc * (elong > 1 ? elong : 1), sc * (elong < 1 ? elong : 1), sc)).toArray(arr)
            fruitM.push(...arr)
            const mix = (h % 100) / 100
            fruitC.push(c1[0] * (1 - mix * 0.5) + c2[0] * mix * 0.5, c1[1] * (1 - mix * 0.5) + c2[1] * mix * 0.5, c1[2] * (1 - mix * 0.5) + c2[2] * mix * 0.5)
            fruitIdx.push(prod.index)
          }
        }
      }
      // price tag on the crate front lip, facing +x
      const tm = new Array(16)
      compose(tableX + 0.47, 0.84, cz, Math.PI / 2, 0.16, 0.08, 1, tm, 0)
      tags.push({ m: tm, uv: tagRect(prod.index) })
      if (!spots[prod.index]) spots[prod.index] = { x: tableX + 1.3, z: cz, yaw: Math.PI / 2 }
    }
  }
  const tagM = new Float32Array(tags.length * 16)
  const tagUV = new Float32Array(tags.length * 4)
  tags.forEach((t, i) => { tagM.set(t.m, i * 16); tagUV.set(t.uv, i * 4) })
  return {
    tables,
    spots,
    crates: crates.finish(),
    fruits: { matrices: new Float32Array(fruitM), colors: new Float32Array(fruitC), productIdx: Uint16Array.from(fruitIdx), count: fruitIdx.length },
    tags: { matrices: tagM, uvRects: tagUV, count: tags.length },
  }
}

// ---- Self-checkouts (entrance) ----
export const KIOSKS = Array.from({ length: 8 }, (_, i) => ({ number: i + 1, x: -15.6 + i * 1.85, z: 11 }))

// Every face's footprint becomes a collider, so new fixtures never need hand-made boxes.
function buildColliders(faces) {
  const c = []
  for (const f of faces) {
    const [ax, az] = f.origin
    const [bx, bz] = facePoint(f, f.length)
    const backX = ax - f.normal[0] * (f.depth + 0.05)
    const backZ = az - f.normal[1] * (f.depth + 0.05)
    const xs = [ax, bx, backX, bx - f.normal[0] * (f.depth + 0.05)]
    const zs = [az, bz, backZ, bz - f.normal[1] * (f.depth + 0.05)]
    c.push([Math.min(...xs) - 0.02, Math.max(...xs) + 0.02, Math.min(...zs) - 0.02, Math.max(...zs) + 0.02])
  }
  for (let t = 0; t < 6; t++) {
    const tz = -19 + t * 3.6
    c.push([-17.3, -16.1, tz - 0.9, tz + 0.9])
  }
  for (const k of KIOSKS) c.push([k.x - 0.42, k.x + 0.42, k.z - 0.38, k.z + 0.42])
  // bagging barrier behind the kiosks
  c.push([-16.6, -1.2, 12.4, 12.6])
  return c
}


// Where each department's hanging sign goes (x, y, z, rotY, width).
export function departmentSigns() {
  const list = []
  const backZ = (G_Z0 + G_MID0) / 2
  const frontZ = (G_MID1 + G_END) / 2
  for (const col of COLUMNS) {
    list.push({ dept: col.back, x: col.x, y: 3.75, z: backZ })
    list.push({ dept: col.front, x: col.x, y: 3.1, z: frontZ })
  }
  list.push({ dept: 'fruits', x: -16.9, y: 3.3, z: -9 })
  list.push({ dept: 'fruits', x: -16.9, y: 3.3, z: 2.4 })
  list.push({ dept: 'boucherie', x: -10, y: 3.2, z: -24.2 })
  list.push({ dept: 'poissonnerie', x: 0, y: 3.2, z: -23.8 })
  list.push({ dept: 'laitiers', x: 10, y: 3.2, z: -24.2 })
  list.push({ dept: 'boulangerie', x: 14.6, y: 3.2, z: 4.6 })
  list.push({ dept: 'promotions', x: 7.6, y: 3.45, z: 6.6 })
  // West hall
  const wBack = (W_Z0 + W_MID0) / 2
  const wFront = (W_MID1 + W_END) / 2
  for (const col of WEST_COLUMNS) {
    list.push({ dept: col.back, x: col.x, y: 3.75, z: wBack })
    list.push({ dept: col.front, x: col.x, y: 3.1, z: wFront })
  }
  list.push({ dept: 'tv', x: -45.85, y: 3.2, z: wFront, rotY: Math.PI / 2, single: true })
  list.push({ dept: 'grostelectro', x: -45.85, y: 3.2, z: wBack, rotY: Math.PI / 2, single: true })
  for (const c of WEST_COUNTERS) list.push({ dept: c.cat, x: c.x0 + 2.5, y: 3.0, z: -24.4 })
  list.push({ dept: 'vrac', x: -31.6, y: 3.0, z: 8 })
  list.push({ dept: 'bijouterie', x: -41.6, y: 3.0, z: 8.95 })
  list.push({ dept: 'pharmacie', x: -16.9, y: 3.3, z: 22.9, rotY: Math.PI })
  return list.map((s) => ({ ...s, slot: SIGN['dept:' + s.dept] }))
}

function buildSigns() {
  const list = []
  const add = (slot, x, y, z, rotY, w, h, sub = 0, subCount = 1, doubleSided = true, frame = true) => list.push({ slot, x, y, z, rotY, w, h, sub, subCount, doubleSided, frame })
  for (const s of departmentSigns()) add(s.slot, s.x, s.y, s.z, s.rotY || 0, 2.6, 0.65, 0, 1, !s.single, !s.single)
  add(SIGN.essentials, 0, 3.6, 5.4, 0, 6.4, 1.6)
  add(SIGN.caisses, -8.6, 3.0, 11.6, Math.PI, 4.0, 1.0)
  add(SIGN.lowprices, 7.6, 2.25, 6.6, 0, 2.6, 0.65)
  add(SIGN.lowprices, 0, 2.25, 6.6, 0, 2.6, 0.65)
  add(SIGN.logo, 0, 4.1, STORE.minZ + 0.05, 0, 5.0, 1.25, 0, 1, false, false)
  add(SIGN.hallmaison, -19.4, 3.2, 5.5, -Math.PI / 2, 3.6, 0.9, 0, 1, false, false)
  // kiosk number plates on posts
  KIOSKS.forEach((k, i) => add(SIGN.kiosk1 + Math.floor(i / 4), k.x, 2.05, k.z, Math.PI, 0.34, 0.34, i % 4, 4, true, false))
  return list
}

function buildLights() {
  // Fluorescent tube fixtures: rows above aisles, segmented along Z.
  const tubes = []
  const xs = [...COLUMNS.map((a) => a.x), -17.8]
  for (const x of xs) for (let z = -25; z <= 12.5; z += 2.6) tubes.push([x, z])
  for (let x = -14; x <= 15; x += 3.5) for (const z of [-9.5, 5.4 + 1.3, 9.3]) tubes.push([x, z])
  for (const col of WEST_COLUMNS) for (let z = -25; z <= 12; z += 2.6) tubes.push([col.x, z])
  for (let x = -44; x <= -21; x += 3.5) for (const z of [-8.5, 6.5, 10.5]) tubes.push([x, z])
  return tubes
}

/** Department under the shopper (for the "Vous êtes ici" banner). */
export function aisleAt(x, z) {
  const d = (id) => ({ label: CATEGORIES[id].label, number: CATEGORIES[id].number })
  if (x < STORE.minX) {
    // West hall
    if (z < W_Z0 - 0.5) { const c = WEST_COUNTERS.find((k) => x < k.x0 + 5.4) || WEST_COUNTERS[3]; return d(c.cat) }
    if (z > W_END + 0.5) return x < -38 ? d('bijouterie') : x < -27 ? d('vrac') : { label: 'Maison · High-Tech · Loisirs', number: null }
    let w = WEST_COLUMNS[0]
    for (const col of WEST_COLUMNS) if (Math.abs(col.x - x) < Math.abs(w.x - x)) w = col
    if (z > W_MID0 && z < W_MID1) return { label: 'Allée transversale', number: null }
    const front = z >= W_MID1
    if (w.wallFront && x < -44.6) return d(front ? w.wallFront : w.wallBack)
    return d(front ? w.front : w.back)
  }
  if (x > 10.6 && z > 4.2 && z < 16) return d('boulangerie')
  if (z > 9.5) return { label: 'Entrée · Caisses automatiques', number: null }
  if (z > G_END + 0.5) return d('promotions')
  if (z < G_Z0 - 0.4) return x < -4.7 ? d('boucherie') : x < 4.7 ? d('poissonnerie') : d('laitiers')
  if (x < -15.6) return d('fruits')
  let best = COLUMNS[0]
  for (const col of COLUMNS) if (Math.abs(col.x - x) < Math.abs(best.x - x)) best = col
  if (z > G_MID0 && z < G_MID1) return { label: 'Allée transversale', number: null }
  return d(z >= G_MID1 ? best.front : best.back)
}

export const GONDOLAS = { xs: G_X, z0: G_Z0, z1: G_END, mid0: G_MID0, mid1: G_MID1 }
