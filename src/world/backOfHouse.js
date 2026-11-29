// Back of house: staff rooms, warehouse, docks, cold rooms, recycling.
import { SIGN } from './signage'
import { chair, plant, screen, table } from './props'

export const STAFF_ROOMS = [
  { id: 'direction', x0: -45.7, x1: -38.2 },
  { id: 'reunion', x0: -38.0, x1: -30.5 },
  { id: 'admin', x0: -30.3, x1: -22.8 },
  { id: 'stocks', x0: -22.6, x1: -15.1 },
  { id: 'informatique', x0: -14.9, x1: -7.4 },
  { id: 'repos', x0: -7.2, x1: 0.3 },
  { id: 'vestiaires', x0: 0.5, x1: 8.0 },
]
const ROOM_LABEL = {
  direction: 'Bureau de direction', reunion: 'Salle de réunion', admin: 'Bureaux administratifs', stocks: 'Centre de gestion des stocks',
  informatique: 'Salle informatique', repos: 'Salle de repos', vestiaires: 'Vestiaires',
}
export const ROBOT_DOCK = { x: 10.5, z: -36 }
export const FREIGHT_LIFT = { x: 15.45, z: -39.5 }
export const DOCKS = [-38.25, -32.25, -26.25]

const RZ0 = -26.75 // rooms back against the hall wall
const RZ1 = -34 // corridor side

function desk(P, x, z, ry = 0, w = 1.4) {
  P.box(x, 0.74, z, w, 0.04, 0.7, '#f5f5f5', { ry, mat: 'satin' })
  P.box(x, 0.37, z, w - 0.1, 0.72, 0.04, '#b0bec5', { ry, mat: 'satin' })
  screen(P, x - Math.sin(ry) * 0.2, 1.05, z - Math.cos(ry) * 0.2, 0.5, 0.3, ry + Math.PI, '#1a5bb5')
  chair(P, x + Math.sin(ry) * 0.55, z + Math.cos(ry) * 0.55, ry + Math.PI, '#37474f')
  P.solid(x, z, w, 0.8, ry)
}

export function buildBackOfHouse(P) {
  // ---- Staff rooms (glazed fronts onto a corridor) ----
  for (const r of STAFF_ROOMS) {
    const doorA = r.x1 - 1.6
    const doorB = r.x1 - 0.4
    // front wall: solid base, glazing, header
    for (const [a, b] of [[r.x0, doorA], [doorB, r.x1]]) {
      P.box((a + b) / 2, 0.5, RZ1, b - a, 1.0, 0.12, '#cfd6df', { mat: 'satin' })
      P.box((a + b) / 2, 1.8, RZ1, b - a, 1.6, 0.04, '#d6ecff', { mat: 'glass' })
      P.collide(a, b, RZ1 - 0.08, RZ1 + 0.08)
    }
    P.box((r.x0 + r.x1) / 2, 2.9, RZ1, r.x1 - r.x0, 0.6, 0.12, '#cfd6df', { mat: 'satin' })
    // side partitions + room ceiling
    P.box(r.x1 + 0.1, 1.6, (RZ0 + RZ1) / 2, 0.12, 3.2, RZ0 - RZ1, '#dfe4ea', { mat: 'satin' })
    P.collide(r.x1 + 0.04, r.x1 + 0.16, RZ1, RZ0)
    P.box((r.x0 + r.x1) / 2, 3.22, (RZ0 + RZ1) / 2, r.x1 - r.x0 + 0.2, 0.06, RZ0 - RZ1, '#f2f2ef')
    P.sign(SIGN['room:' + r.id], (doorA + doorB) / 2 - 1.6, 2.9, RZ1 - 0.08, Math.PI, 2.4, 0.6)
    P.zone(r.id, ROOM_LABEL[r.id], r.x0, r.x1, RZ1, RZ0)
    P.downlights.push([(r.x0 + r.x1) / 2, 3.18, (RZ0 + RZ1) / 2])
  }
  P.box(-45.6, 1.6, (RZ0 + RZ1) / 2, 0.12, 3.2, RZ0 - RZ1, '#dfe4ea', { mat: 'satin' })
  const room = Object.fromEntries(STAFF_ROOMS.map((r) => [r.id, r]))
  const mid = (r) => (r.x0 + r.x1) / 2
  const zc = (RZ0 + RZ1) / 2

  // Direction
  desk(P, mid(room.direction), zc + 0.6, Math.PI, 1.8)
  chair(P, mid(room.direction) - 0.5, zc - 0.8, 0, '#455a64')
  chair(P, mid(room.direction) + 0.5, zc - 0.8, 0, '#455a64')
  P.box(room.direction.x0 + 0.3, 1.0, zc, 0.4, 2.0, 2.4, '#8d6e63', { mat: 'satin' })
  plant(P, room.direction.x1 - 0.7, RZ0 - 0.6)
  // Réunion
  P.box(mid(room.reunion), 0.74, zc, 4.2, 0.05, 1.3, '#eceff1', { mat: 'gloss' })
  P.solid(mid(room.reunion), zc, 4.2, 1.3)
  for (let i = 0; i < 4; i++) {
    chair(P, mid(room.reunion) - 1.5 + i, zc - 1.0, 0, '#0b4ea2')
    chair(P, mid(room.reunion) - 1.5 + i, zc + 1.0, Math.PI, '#0b4ea2')
  }
  screen(P, mid(room.reunion), 1.6, RZ0 - 0.1, 2.2, 1.2, Math.PI, '#0b4ea2')
  // Admin
  for (const [dx, dz] of [[-2, -0.9], [0, -0.9], [2, -0.9], [-2, 1.2], [0, 1.2], [2, 1.2]]) desk(P, mid(room.admin) + dx, zc + dz, 0, 1.3)
  // Stock management centre — wall of dashboards
  for (let i = 0; i < 3; i++) screen(P, mid(room.stocks) - 2.2 + i * 2.2, 1.7, RZ0 - 0.1, 2.0, 1.1, Math.PI, ['#00897b', '#0b4ea2', '#ef6c00'][i])
  desk(P, mid(room.stocks) - 1.6, zc - 0.6, 0, 1.6)
  desk(P, mid(room.stocks) + 1.6, zc - 0.6, 0, 1.6)
  P.hotspot('dashboard', 'stocks', 'Centre de gestion des stocks — ouvrir le tableau de bord', mid(room.stocks), 1.6, RZ0 - 0.4, 6.6, 1.4, 0.6)
  // Server room
  for (let i = 0; i < 5; i++) {
    const x = room.informatique.x0 + 1.0 + i * 1.3
    P.box(x, 1.05, zc + 0.6, 0.65, 2.1, 1.0, '#1b1f24', { mat: 'satin' })
    for (let k = 0; k < 10; k++) P.box(x - 0.2 + (k % 2) * 0.3, 0.35 + k * 0.17, zc + 0.09, 0.06, 0.02, 0.01, k % 3 ? '#20c05c' : '#29b6f6', { mat: 'emissive' })
    P.solid(x, zc + 0.6, 0.7, 1.05)
  }
  P.box(room.informatique.x1 - 0.6, 1.0, zc - 1.6, 0.8, 2.0, 0.8, '#eceff1', { mat: 'satin' }) // cooling unit
  P.hotspot('dashboard', 'informatique', 'Salle informatique — supervision', mid(room.informatique), 1.2, zc + 0.1, 6.5, 2.0, 0.4)
  // Break room
  for (const x of [room.repos.x0 + 1.2, room.repos.x0 + 2.6]) {
    P.box(x, 0.25, zc + 1.3, 1.2, 0.5, 0.8, '#ef6c00', { mat: 'satin' })
    P.box(x, 0.6, zc + 1.66, 1.2, 0.5, 0.15, '#ef6c00', { mat: 'satin' })
  }
  table(P, mid(room.repos) + 1.2, zc - 0.4, 0.6, '#fafafa')
  for (const a of [0, 1.6, 3.2, 4.8]) chair(P, mid(room.repos) + 1.2 + Math.sin(a) * 0.85, zc - 0.4 + Math.cos(a) * 0.85, a + Math.PI, '#0b4ea2')
  P.box(room.repos.x1 - 0.5, 0.95, RZ0 - 0.5, 0.8, 1.9, 0.7, '#e30613', { mat: 'satin' }) // vending machine
  P.box(room.repos.x1 - 0.5, 1.15, RZ0 - 0.86, 0.6, 1.1, 0.02, '#fff8e1', { mat: 'emissive' })
  P.box(room.repos.x1 - 1.4, 0.95, RZ0 - 0.4, 0.6, 1.9, 0.6, '#eceff1', { mat: 'satin' }) // fridge
  // Lockers
  for (let i = 0; i < 16; i++) P.box(room.vestiaires.x0 + 0.5 + i * 0.42, 0.95, RZ0 - 0.3, 0.4, 1.9, 0.45, i % 2 ? '#1e88e5' : '#1565c0', { mat: 'satin' })
  P.collide(room.vestiaires.x0, room.vestiaires.x1, RZ0 - 0.55, RZ0)
  for (const x of [mid(room.vestiaires) - 1.5, mid(room.vestiaires) + 1.5]) {
    P.box(x, 0.42, zc, 2.0, 0.06, 0.4, '#a1887f', { mat: 'satin' })
    P.solid(x, zc, 2.0, 0.4)
  }

  // ---- Warehouse: pallet racking ----
  const rack = (z, x0, x1, sides = 2) => {
    for (let x = x0; x <= x1 + 0.01; x += 2.7) {
      for (const dz of sides === 2 ? [-0.55, 0.55] : [0]) P.box(x, 2.6, z + dz, 0.1, 5.2, 0.1, '#ef6c00', { mat: 'satin' })
    }
    for (const y of [0.15, 1.6, 3.05, 4.5]) {
      for (const dz of sides === 2 ? [-0.55, 0.55] : [0]) P.box((x0 + x1) / 2, y, z + dz, x1 - x0, 0.12, 0.08, '#1565c0', { mat: 'satin' })
      for (let x = x0 + 0.65; x < x1; x += 1.35) {
        P.box(x, y + 0.13, z, 1.1, 0.14, 1.0, '#a1887f') // pallet
        const h = 0.5 + ((x * 7 + y * 3) % 1) * 0.6
        P.box(x, y + 0.2 + h / 2, z, 1.0, h, 0.9, ((x + y) * 3) % 2 > 1 ? '#c8a27a' : '#0b4ea2', { mat: 'satin' })
      }
    }
    P.collide(x0 - 0.1, x1 + 0.1, z - (sides === 2 ? 0.65 : 0.55), z + (sides === 2 ? 0.65 : 0.55))
  }
  rack(-48.9, -22, 0, 1)
  rack(-45.2, -22, 0)
  rack(-41.6, -22, 0)
  P.sign(SIGN['room:entrepot'], -11, 3.5, -40.5, 0, 3.2, 0.8, { double: true, frame: true })
  P.zone('entrepot', 'Entrepôt & zone de stockage', -23, 1, -50, -36)

  // ---- Loading docks ----
  for (const x of DOCKS) {
    P.box(x, 0.02, -49.2, 3.0, 0.04, 1.6, '#444b55', { mat: 'metal' }) // dock leveller
    for (let k = 0; k < 6; k++) P.box(x - 1.25 + k * 0.5, 0.045, -48.45, 0.25, 0.01, 0.12, k % 2 ? '#ffd600' : '#111111')
    P.box(x, 5.0, -49.95, 3.6, 2.0, 0.3, '#90a4ae', { mat: 'metal' }) // roller shutter (raised)
    for (const dx of [-1.85, 1.85]) {
      P.ext = true
      P.box(x + dx, 0.9, -50.35, 0.25, 0.5, 0.4, '#111111') // bumpers
      P.ext = false
    }
    // pallets waiting on the floor
    P.box(x, 0.4, -46.5, 1.2, 0.8, 1.0, '#c8a27a', { mat: 'satin' })
    P.box(x, 0.07, -46.5, 1.2, 0.14, 1.0, '#a1887f')
    P.solid(x, -46.5, 1.2, 1.0)
  }
  P.sign(SIGN['room:quai'], -32.25, 3.8, -49.7, 0, 4, 1)
  P.zone('quai', 'Quai de livraison', -42, -23, -50, -43)
  // Pallet truck / forklift
  P.box(-42.5, 0.6, -44, 0.9, 1.2, 1.6, '#ffd600', { mat: 'satin' })
  P.box(-42.5, 1.6, -44.2, 0.1, 2.0, 0.1, '#263238', { mat: 'metal' })
  P.box(-42.5, 0.08, -43, 0.8, 0.06, 1.0, '#263238', { mat: 'metal' })
  P.solid(-42.5, -43.6, 1.0, 2.4)

  // ---- Cold rooms (positive / negative) ----
  for (const [x, label, t] of [[3.8, '+2 °C', '#29b6f6'], [8.2, '−22 °C', '#0d47a1']]) {
    P.box(x, 1.6, -45.3, 4.0, 3.2, 8.4, '#f4f7fa', { mat: 'satin' })
    P.box(x, 1.1, -41.07, 1.4, 2.2, 0.06, '#c0c7cf', { mat: 'metal' })
    P.box(x + 0.5, 1.1, -41.02, 0.06, 0.4, 0.04, '#7a8591', { mat: 'metal' })
    P.box(x - 1.2, 2.2, -41.07, 0.5, 0.2, 0.02, t, { mat: 'emissive' })
    P.solid(x, -45.3, 4.0, 8.4)
    void label
  }
  P.sign(SIGN['room:froid'], 6, 3.7, -41.0, 0, 3.6, 0.9)
  P.zone('froid', 'Chambres froides', 1.6, 10.4, -49.6, -41)

  // ---- Recycling area ----
  P.box(12.5, 1.3, -48.6, 2.2, 2.6, 1.6, '#2e7d32', { mat: 'satin' }) // baler
  P.box(12.5, 1.6, -47.75, 1.6, 0.8, 0.05, '#263238', { mat: 'satin' })
  P.solid(12.5, -48.6, 2.2, 1.6)
  for (let i = 0; i < 6; i++) P.box(15.2 + (i % 2) * 1.2, 0.5 + Math.floor(i / 2) * 1.0, -48.9, 1.1, 0.95, 1.1, '#b08a5a')
  P.solid(15.8, -48.9, 2.4, 1.2)
  for (const [i, c] of ['#1e88e5', '#fdd835', '#43a047', '#795548'].entries()) {
    P.box(11.6 + i * 1.3, 0.6, -45.4, 1.1, 1.2, 1.1, c, { mat: 'satin' })
    P.solid(11.6 + i * 1.3, -45.4, 1.1, 1.1)
  }
  P.sign(SIGN['room:recyclage'], 14, 3.4, -44.6, 0, 3.4, 0.85, { double: true, frame: true })
  P.zone('recyclage', 'Espace recyclage', 10.6, 17.6, -50, -44.5)

  // ---- Freight lift (monte-charge) ----
  const F = FREIGHT_LIFT
  P.box(F.x + 0.6, 3, F.z, 2.4, 6, 3.4, '#9aa5b1', { mat: 'metal' })
  P.solid(F.x + 0.6, F.z, 2.4, 3.4)
  P.sign(SIGN['room:montecharge'], F.x - 0.62, 3.0, F.z, -Math.PI / 2, 2.4, 0.6)
  P.hotspot('elevator', 'freight', 'Monte-charge — appeler', F.x - 0.7, 1.2, F.z, 0.3, 2.2, 2.6)
  P.doors.push({ id: 'freight', type: 'freight', x: F.x - 0.62, z: F.z, w: 2.4 })
  P.zone('montecharge', 'Monte-charge', 13.8, 17.6, -41.5, -37.5)

  // ---- Robot charging bay ----
  for (let i = 0; i < 3; i++) {
    P.box(ROBOT_DOCK.x - 1 + i, 0.4, ROBOT_DOCK.z + 0.6, 0.6, 0.8, 0.15, '#eceff1', { mat: 'satin' })
    P.box(ROBOT_DOCK.x - 1 + i, 0.6, ROBOT_DOCK.z + 0.52, 0.2, 0.08, 0.01, '#20c05c', { mat: 'emissive' })
  }
  P.sign(SIGN['room:robots'], ROBOT_DOCK.x, 2.4, ROBOT_DOCK.z + 0.7, Math.PI, 2.0, 0.5)

  // Safety floor markings
  for (const x of [-44, 10]) P.box(x, 0.004, -38, 0.1, 0.008, 4, '#ffd600')
  P.box(-17, 0.004, -35, 54, 0.008, 0.1, '#ffd600')
  P.box(-17, 0.004, -36.8, 54, 0.008, 0.1, '#ffd600')
}
