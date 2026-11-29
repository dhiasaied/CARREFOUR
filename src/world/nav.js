// Walkable navigation graph (corridors + aisle centre lines) shared by the
// NPC simulation and the shopper's "Guide me" arrows, plus the zone registry
// behind "Vous êtes ici" and the teleport menu.
import { CATEGORIES, DEPARTMENTS } from '../data/catalog'
import { SERVICES } from '../data/services'
import { COLUMNS, KIOSKS, WEST_COLUMNS, aisleAt, departmentSigns } from './layout'
import { HALLS, insideBuilding } from './building'
import { LANES } from './services'
import { STAFF_ROOMS, DOCKS, ROBOT_DOCK, FREIGHT_LIFT } from './backOfHouse'

const nodes = [] // { id, x, z }
const adj = new Map()
const byId = new Map()

function node(id, x, z) {
  if (byId.has(id)) return byId.get(id)
  const n = { id, x, z }
  nodes.push(n)
  byId.set(id, n)
  adj.set(id, new Set())
  return n
}
function link(a, b) {
  adj.get(a.id).add(b.id)
  adj.get(b.id).add(a.id)
}
function chain(list, axis = 'x') {
  const s = [...list].sort((p, q) => p[axis] - q[axis])
  for (let i = 1; i < s.length; i++) link(s[i - 1], s[i])
}

// ---- Main hall ----
const Z = { mB: -23.6, mC: -9.5, mF: 5.0, wB: -23.2, wC: -8.5, wF: 5.0, g: 15.6, k: -35.0 }
const mainB = []
const mainC = []
const mainF = []
for (const [i, c] of COLUMNS.entries()) {
  const b = node(`m${i}B`, c.x, Z.mB)
  const cc = node(`m${i}C`, c.x, Z.mC)
  const f = node(`m${i}F`, c.x, Z.mF)
  link(b, cc)
  link(cc, f)
  mainB.push(b)
  mainC.push(cc)
  mainF.push(f)
}
// West hall
const westB = []
const westC = []
const westF = []
for (const [i, c] of WEST_COLUMNS.entries()) {
  const b = node(`w${i}B`, c.x, Z.wB)
  const cc = node(`w${i}C`, c.x, Z.wC)
  const f = node(`w${i}F`, c.x, Z.wF)
  link(b, cc)
  link(cc, f)
  westB.push(b)
  westC.push(cc)
  westF.push(f)
}
const passF = node('passF', -19.5, 5.0)
const passB = node('passB', -19.5, -23.4)
westF.push(node('wIsland', -36.5, 6.3))
// Checkout lanes and kiosks
const laneNodes = LANES.map((l) => {
  const q = node(`lane${l.number}Q`, l.x - 0.8, 8.0)
  const s = node(`lane${l.number}S`, l.x - 0.8, 11.0)
  const e = node(`lane${l.number}E`, l.x - 0.8, Z.g)
  const f = node(`lane${l.number}F`, l.x - 0.8, Z.mF)
  link(f, q)
  link(q, s)
  link(s, e)
  mainF.push(f)
  return { q, s, e, f }
})
const kioskRow = KIOSKS.map((k) => node(`kiosk${k.number}`, k.x, 9.6))
const kioskExit = node('kioskExit', -0.8, 9.6)
const kioskExitG = node('kioskExitG', -0.8, Z.g)
chain([...kioskRow, kioskExit])
link(kioskExit, kioskExitG)
for (const k of kioskRow) mainF.push(node(`${k.id}F`, k.x, Z.mF)), link(byId.get(`${k.id}F`), k)
// Entrance turnstile
const entG = node('entG', 11.0, Z.g)
const entIn = node('entIn', 11.0, 12.4)
const entF = node('entF', 11.0, Z.mF)
link(entG, entIn)
link(entIn, entF)
mainF.push(entF)
mainF.push(passF)
mainB.push(passB)
westF.push(passF)
westB.push(passB)
chain(mainB)
chain(mainC)
chain(mainF)
chain(westB)
chain(westC)
chain(westF)
// Back-wall counters / fridges are reached along the back corridors.

// ---- Gallery ----
const gal = [kioskExitG, entG, ...laneNodes.map((l) => l.e), node('gPharma', -16.3, Z.g), node('gBank', -12.3, Z.g), node('gTravel', -8.8, Z.g), node('gTickets', -5.8, Z.g), node('gWestGap', -4.1, Z.g), node('gWalk0', 8.0, Z.g), node('gSecu', 13.0, Z.g)]
chain(gal)
const walk1 = node('gWalk1', 8.0, 22)
const walk2 = node('gWalk2', 8.0, 28)
const doorsIn = node('doorsIn', 5.5, 32.6)
const doorsOut = node('doorsOut', 5.5, 36.2)
link(byId.get('gWalk0'), walk1)
link(walk1, walk2)
link(walk2, doorsIn)
link(doorsIn, doorsOut)
const westGap = byId.get('gWestGap')
const westCorr = node('gWestCorr', -4.1, 24.4)
const westCorr2 = node('gWestCorr2', -4.1, 26.3)
const westFront = node('gWestFront', -4.1, 31.2)
link(westGap, westCorr)
link(westCorr, westCorr2)
link(westCorr2, westFront)
link(westFront, doorsIn)
const rowB = ['colis', 'clickcollect', 'photomaton', 'cles', 'location'].map((id) => node('g_' + id, SERVICES[id].spot[0], 26.0))
chain([...rowB, westCorr2])
const rowA = ['pharmacie', 'banque', 'voyages', 'billetterie'].map((id) => {
  const n = node('g_' + id, SERVICES[id].spot[0], 18.4)
  link(n, byId.get(id === 'pharmacie' ? 'gPharma' : id === 'banque' ? 'gBank' : id === 'voyages' ? 'gTravel' : 'gTickets'))
  return n
})
void rowA
link(walk1, node('g_accueil', 9.2, 20.6))
link(walk2, node('g_cafeteria', 9.8, 29.0))
link(walk1, node('g_sandwicherie', 12.8, 23.9))
link(byId.get('gSecu'), node('g_securite', 13.0, 15.8))
link(walk2, node('g_info', 3.2, 29.5))

// ---- Exterior car park grid ----
const extX = [-38, -22.6, -0.2, 24.8, 40]
const extZ = [41.5, 57, 73, 89]
const ext = extZ.map((z, zi) => extX.map((x, xi) => node(`p${zi}_${xi}`, x, z)))
for (const row of ext) chain(row)
for (let xi = 1; xi <= 3; xi++) for (let zi = 1; zi < extZ.length; zi++) link(ext[zi - 1][xi], ext[zi][xi])
link(doorsOut, node('fore', 5.5, 41.5))
chain([...ext[0], byId.get('fore')])
link(byId.get('p0_4'), node('station', 41, 60.5))
link(byId.get('p0_0'), node('drive', -26, 47.5))

// ---- Back of house ----
const staffIn = node('staffIn', 16.25, -24.6)
const staffOut = node('staffOut', 16.25, -28.0)
link(staffIn, staffOut)
const mEast = mainB[mainB.length - 1]
link(mEast, staffIn)
const corr = [node('k_e', 12.2, Z.k), ...STAFF_ROOMS.map((r) => node('k_' + r.id, r.x1 - 1.0, Z.k)), node('k_w', -44, Z.k)]
chain(corr)
link(staffOut, node('k_entry', 16.25, Z.k))
link(byId.get('k_entry'), byId.get('k_e'))
for (const r of STAFF_ROOMS) link(byId.get('k_' + r.id), node('room_' + r.id, r.x1 - 1.0, -30.5))
link(byId.get('k_e'), node('robotDock', ROBOT_DOCK.x, ROBOT_DOCK.z - 0.2))
link(byId.get('k_e'), node('recycle', 12.5, -43.8))
link(byId.get('k_entry'), node('freight', FREIGHT_LIFT.x - 1.6, FREIGHT_LIFT.z))
const whAisle = [node('wh1', -11, -43.4), node('wh2', -11, -39.6)]
link(byId.get('k_' + 'stocks'), whAisle[1])
link(whAisle[1], whAisle[0])
const dockNodes = DOCKS.map((x, i) => node('dock' + i, x, -47.5))
chain(dockNodes)
link(byId.get('k_w'), node('dockW', -44, -46))
link(byId.get('dockW'), dockNodes[0])

// ---- Emergency exits & assembly point (used by the fire evacuation) ----
const exWin = node('exitWin', -34.6, 5.0)
link(exWin, byId.get('w1F'))
link(exWin, byId.get('w2F'))
const exW = node('exitW', -34.6, 11.6)
const exW2 = node('exitW2', -33, 13.0)
const exWout = node('exitWout', -33, 16.5)
link(exWin, exW)
link(exW, exW2)
link(exW2, exWout)
link(exWout, byId.get('p0_1'))
const exG = node('exitG', 16.6, 25.0)
link(byId.get('g_sandwicherie'), exG)
const exGout = node('exitGout', 19.4, 25.0)
link(exG, exGout)
link(exGout, byId.get('p0_3'))
const exB = node('exitB', 16.6, -30.2)
link(byId.get('staffOut'), exB)
const exBout = node('exitBout', 19.6, -30.2)
link(exB, exBout)
link(exBout, byId.get('p0_3'))
const assembly = node('assembly', -10, 45.5)
link(assembly, byId.get('fore'))
link(assembly, byId.get('p0_2'))
link(assembly, byId.get('p0_1'))

export const NAV = { nodes, byId, adj, Z }

export function nearestNode(x, z, filter) {
  let best = null
  let bd = Infinity
  for (const n of nodes) {
    if (filter && !filter(n)) continue
    const d = (n.x - x) ** 2 + (n.z - z) ** 2
    if (d < bd) { bd = d; best = n }
  }
  return best
}

/** A* over the corridor graph. Returns an array of {x,z} points. */
export function findPath(fromId, toId) {
  if (fromId === toId) return [byId.get(fromId)]
  const goal = byId.get(toId)
  const open = new Map([[fromId, 0]])
  const g = new Map([[fromId, 0]])
  const came = new Map()
  const h = (id) => Math.hypot(byId.get(id).x - goal.x, byId.get(id).z - goal.z)
  while (open.size) {
    let cur = null
    let best = Infinity
    for (const [id, f] of open) if (f < best) { best = f; cur = id }
    if (cur === toId) break
    open.delete(cur)
    const cn = byId.get(cur)
    for (const nb of adj.get(cur)) {
      const nn = byId.get(nb)
      const t = g.get(cur) + Math.hypot(nn.x - cn.x, nn.z - cn.z)
      if (t < (g.get(nb) ?? Infinity)) {
        g.set(nb, t)
        came.set(nb, cur)
        open.set(nb, t + h(nb))
      }
    }
  }
  if (!came.has(toId)) return null
  const path = [byId.get(toId)]
  let c = toId
  while (came.has(c)) { c = came.get(c); path.unshift(byId.get(c)) }
  return path
}

/** Route from any world point to any world point (via the nearest graph nodes). */
export function route(x0, z0, x1, z1) {
  const a = nearestNode(x0, z0)
  const b = nearestNode(x1, z1)
  const p = findPath(a.id, b.id) || [a, b]
  return [{ x: x0, z: z0 }, ...p.map((n) => ({ x: n.x, z: n.z })), { x: x1, z: z1 }]
}

// ---- Zones: "Vous êtes ici" + teleport destinations ----
let builderZones = []
export function setZones(zones) {
  builderZones = zones
    .map((z) => ({ ...z, label: z.label ?? SERVICES[z.id]?.label ?? z.id, area: (z.rect[1] - z.rect[0]) * (z.rect[3] - z.rect[2]) }))
    .sort((a, b) => a.area - b.area)
}

export function zoneAt(x, z) {
  for (const zn of builderZones) {
    const [x0, x1, z0, z1] = zn.rect
    if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return { label: zn.label, number: zn.number }
  }
  const hall = insideBuilding(x, z)
  if (hall === HALLS.main || hall === HALLS.west) return aisleAt(x, z)
  if (hall) return { label: hall.label, number: null }
  return { label: 'Extérieur · Parking', number: null }
}

/** Teleport/guide destinations grouped for the menu. */
export function destinations() {
  const out = []
  const seen = new Set()
  for (const s of departmentSigns()) {
    if (seen.has(s.dept)) continue
    seen.add(s.dept)
    const ry = s.rotY || 0
    const nx = s.single ? Math.sin(ry) : 0
    const nz = s.single ? Math.cos(ry) : 1
    const d = CATEGORIES[s.dept]
    out.push({ id: 'dept:' + s.dept, group: 'Rayons', label: `${d.number}. ${d.label}`, number: d.number, x: s.x + nx * 2.5, z: s.z + nz * 2.5, yaw: Math.atan2(nx, nz) })
  }
  out.sort((a, b) => a.number - b.number)
  for (const [id, s] of Object.entries(SERVICES)) out.push({ id: 'svc:' + id, group: 'Services', label: s.label, icon: s.icon, x: s.spot[0], z: s.spot[1], yaw: s.spot[2] })
  const extra = [
    ['Entrées & sécurité', 'Parvis · entrée principale', 5.5, 41, 0],
    ['Entrées & sécurité', 'Portiques d’entrée (tourniquet)', 11, 15.5, 0],
    ['Entrées & sécurité', 'Sorties de secours · Hall Maison', -33, 11.5, Math.PI],
    ['Entrées & sécurité', 'Point de rassemblement', -10, 47.5, 0],
    ['Animations', 'Dégustation', -12.2, 8.4, 0],
    ['Animations', 'Démonstration culinaire', -26.4, 12, 0],
    ['Animations', 'Espace enfants', 8.4, 24.2, -Math.PI / 2],
    ['Animations', 'Jeu-concours (roue)', 6.6, 17.6, Math.PI],
    ['Réserve & personnel', 'Entrepôt', -11, -38.2, 0],
    ['Réserve & personnel', 'Quai de livraison', -32.25, -45.5, 0],
    ['Réserve & personnel', 'Chambres froides', 6, -39, 0],
    ['Réserve & personnel', 'Espace recyclage', 14, -42.6, 0],
    ['Réserve & personnel', 'Monte-charge', 13.4, -39.5, -Math.PI / 2],
    ['Réserve & personnel', 'Station des robots', 10.5, -37.4, Math.PI],
    ...STAFF_ROOMS.map((r) => ['Réserve & personnel', zoneLabel(r.id), r.x1 - 1.0, -35.0, Math.PI]),
    ['Extérieur', 'Carrefour Drive', -26, 47.5, Math.PI / 2],
    ['Extérieur', 'Station-Service', 41, 60.5, 0],
    ['Extérieur', 'Bornes de recharge', 30, 55, Math.PI],
    ['Extérieur', 'Zone de livraison camions', -32, -70, Math.PI],
    ['Extérieur', 'Sortie parking −1', -27, 41.5, 0],
  ]
  for (const [group, label, x, z, yaw] of extra) out.push({ id: 'x:' + label, group, label, x, z, yaw })
  return out
}

function zoneLabel(id) {
  return { direction: 'Bureau de direction', reunion: 'Salle de réunion', admin: 'Bureaux administratifs', stocks: 'Centre de gestion des stocks', informatique: 'Salle informatique', repos: 'Salle de repos', vestiaires: 'Vestiaires' }[id]
}

export const DEPARTMENT_COUNT = DEPARTMENTS.length

// Shelf location of each product (filled once the layout is generated)
const spots = {}
export function setProductSpots(s) {
  Object.assign(spots, s)
}
/** Where to stand to face a product on its shelf: { x, z, yaw, label }. */
export function productSpot(idx, label) {
  const s = spots[idx]
  return s ? { x: s.x, z: s.z, yaw: s.yaw, label } : null
}
