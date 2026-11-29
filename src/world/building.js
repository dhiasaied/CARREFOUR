// The hypermarket shell: four halls, walls with real openings, windows,
// facade glazing, emergency exits, floors and ceilings.
//
//            z = -50  ┌──────────── back of house (warehouse, docks, staff) ────────────┐
//                     │                                                                 │
//          z = -26.6  ├──────── west hall ────────┬──────────── main food hall ─────────┤
//                     │ maison · high-tech · marché│ 41 rayons, checkouts                │
//           z = 13.5  └────────────────────────────┼──────────── gallery ────────────────┤
//                                                  │ services, café, pharmacie, sécurité │
//             z = 34                               └──────────── facade / doors ─────────┘
//                         parking, drive, station-service (exterior, z > 34)
import { SIGN } from './signage'

export const HALLS = {
  main: { x0: -19.5, x1: 17.6, z0: -26.6, z1: 13.5, label: 'Hall alimentaire' },
  west: { x0: -46, x1: -19.5, z0: -26.6, z1: 13.5, label: 'Hall Maison · High-Tech · Loisirs' },
  gallery: { x0: -19.5, x1: 17.6, z0: 13.5, z1: 34, label: 'Galerie marchande' },
  boh: { x0: -46, x1: 17.6, z0: -50, z1: -26.6, label: 'Réserve & espaces du personnel' },
}
export const WORLD = { x0: -76, x1: 64, z0: -84, z1: 104 }
export const HEIGHT = 6
export const FACADE_Z = 34
export const DOORS_X = [2.5, 8.5] // main automatic doors in the facade
export const ESCALATOR = { x0: -3.6, x1: -0.4, z0: 19, z1: 26 }

export function insideBuilding(x, z) {
  for (const h of Object.values(HALLS)) if (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) return h
  return null
}

const T = 0.3 // wall thickness
const INNER = '#e9edf2'
const CLAD = '#c3cad3'

/** Wall along X (constant z) with door/window openings [[x0,x1], ...]. */
function wallZ(P, z, x0, x1, { openings = [], outside = 0, windows = [], color = INNER } = {}) {
  const cuts = [...openings].sort((a, b) => a[0] - b[0])
  let x = x0
  const seg = (a, b) => {
    if (b - a < 0.01) return
    P.box((a + b) / 2, HEIGHT / 2, z, b - a, HEIGHT, T, color)
    P.collide(a, b, z - T / 2, z + T / 2)
    if (outside) {
      P.ext = true
      P.box((a + b) / 2, HEIGHT / 2 + 0.2, z + outside * (T / 2 + 0.03), b - a, HEIGHT + 0.4, 0.06, CLAD)
      P.box((a + b) / 2, 5.55, z + outside * (T / 2 + 0.07), b - a, 0.3, 0.04, '#0b3a7e')
      P.box((a + b) / 2, 5.2, z + outside * (T / 2 + 0.07), b - a, 0.12, 0.04, '#e30613')
      P.ext = false
    }
  }
  for (const [a, b] of cuts) {
    seg(x, a)
    // lintel above doors
    P.box((a + b) / 2, (2.6 + HEIGHT) / 2, z, b - a, HEIGHT - 2.6, T, color)
    x = b
  }
  seg(x, x1)
  for (const [a, b] of windows) P.windows.push({ x: (a + b) / 2, z, w: b - a, y: 4.3, h: 1.4, ry: 0 })
}

/** Wall along Z (constant x). */
function wallX(P, x, z0, z1, { openings = [], outside = 0, windows = [], color = INNER } = {}) {
  const cuts = [...openings].sort((a, b) => a[0] - b[0])
  let z = z0
  const seg = (a, b) => {
    if (b - a < 0.01) return
    P.box(x, HEIGHT / 2, (a + b) / 2, T, HEIGHT, b - a, color)
    P.collide(x - T / 2, x + T / 2, a, b)
    if (outside) {
      P.ext = true
      P.box(x + outside * (T / 2 + 0.03), HEIGHT / 2 + 0.2, (a + b) / 2, 0.06, HEIGHT + 0.4, b - a, CLAD)
      P.box(x + outside * (T / 2 + 0.07), 5.55, (a + b) / 2, 0.04, 0.3, b - a, '#0b3a7e')
      P.box(x + outside * (T / 2 + 0.07), 5.2, (a + b) / 2, 0.04, 0.12, b - a, '#e30613')
      P.ext = false
    }
  }
  for (const [a, b] of cuts) {
    seg(z, a)
    P.box(x, (2.6 + HEIGHT) / 2, (a + b) / 2, T, HEIGHT - 2.6, b - a, color)
    z = b
  }
  seg(z, z1)
  for (const [a, b] of windows) P.windows.push({ x, z: (a + b) / 2, w: b - a, y: 4.3, h: 1.4, ry: Math.PI / 2 })
}

function emergencyDoor(P, id, x, z, axis, outward) {
  // axis 'x' = door in a wall running along X (opening spans x±0.8)
  P.doors.push({ id, type: 'emergency', x, z, axis, w: 1.6, outward })
  P.sign(SIGN.exit, x + (axis === 'z' ? -outward * 0.2 : 0), 2.95, z + (axis === 'x' ? -outward * 0.2 : 0), axis === 'x' ? (outward > 0 ? Math.PI : 0) : outward > 0 ? -Math.PI / 2 : Math.PI / 2, 1.2, 0.3)
  P.hotspot('door', id, 'Sortie de secours — ouvrir (déclenche l’alarme)', x, 1.1, z, axis === 'x' ? 1.6 : 0.4, 2.2, axis === 'x' ? 0.4 : 1.6)
}

export function buildBuilding(P) {
  const { main, west, gallery, boh } = HALLS

  // ---- Outer walls ----
  // West hall
  wallX(P, west.x0, west.z0, west.z1, { outside: -1, windows: [[-22, -12], [-8, 2], [5, 11]] })
  wallZ(P, west.z1, west.x0, west.x1, { outside: 1, openings: [[-33.8, -32.2]] })
  emergencyDoor(P, 'exit-west', -33, west.z1, 'x', 1)
  // Back of house
  wallX(P, boh.x0, boh.z0, boh.z1, { outside: -1 })
  wallZ(P, boh.z0, boh.x0, boh.x1, { outside: -1, openings: [[-40, -36.5], [-34, -30.5], [-28, -24.5]] })
  wallX(P, boh.x1, boh.z0, boh.z1, { outside: 1, openings: [[-31, -29.4]] })
  emergencyDoor(P, 'exit-boh', boh.x1, -30.2, 'z', 1)
  // East side of main hall + gallery
  wallX(P, main.x1, main.z0, main.z1, { outside: 1, windows: [[-20, -12], [-6, 2]] })
  wallX(P, gallery.x1, gallery.z0, gallery.z1, { outside: 1, openings: [[24.2, 25.8]], windows: [[27, 33]] })
  emergencyDoor(P, 'exit-gallery', gallery.x1, 25, 'z', 1)
  // Gallery west wall (faces the outside forecourt of the west hall)
  wallX(P, gallery.x0, gallery.z0, gallery.z1, { outside: -1, windows: [[24, 32]] })

  // ---- Inner walls ----
  // Main ↔ back of house (staff door), continuing behind the west hall
  wallZ(P, main.z0, boh.x0, main.x1, { openings: [[15.3, 17.2]] })
  P.doors.push({ id: 'staff', type: 'swing', x: 16.25, z: main.z0, axis: 'x', w: 1.9 })
  P.sign(SIGN.personnel, 16.25, 2.85, main.z0 + 0.17, 0, 1.6, 0.4)
  P.hotspot('badge', 'staff', 'Accès personnel — badger', 15.05, 1.3, main.z0 + 0.25, 0.25, 0.35, 0.2)
  P.box(15.05, 1.3, main.z0 + 0.18, 0.12, 0.18, 0.04, '#263238', { mat: 'satin' })
  P.box(15.05, 1.33, main.z0 + 0.205, 0.05, 0.03, 0.01, '#20c05c', { mat: 'emissive' })
  // Main ↔ west hall: two wide passages
  wallX(P, main.x0, main.z0, main.z1, { openings: [[-24.8, -22.4], [2, 9]] })

  // ---- Facade (glazed curtain wall) with automatic doors ----
  const fz = gallery.z1
  for (const [a, b] of [[gallery.x0, DOORS_X[0]], [DOORS_X[1], gallery.x1]]) {
    P.box((a + b) / 2, 0.2, fz, b - a, 0.4, T, '#5f6b78', { mat: 'satin' })
    P.box((a + b) / 2, 2.3, fz, b - a, 3.8, 0.04, '#bfe3ff', { mat: 'glass' })
    P.box((a + b) / 2, 5.1, fz, b - a, 1.8, T, '#2b3440', { mat: 'satin' })
    for (let x = a; x <= b + 0.01; x += 1.5) P.box(x, 2.3, fz, 0.07, 3.8, 0.12, '#7a8591', { mat: 'metal' })
    P.collide(a, b, fz - T / 2, fz + T / 2)
  }
  P.box((DOORS_X[0] + DOORS_X[1]) / 2, 5.1, fz, DOORS_X[1] - DOORS_X[0], 1.8, T, '#2b3440', { mat: 'satin' })
  P.box((DOORS_X[0] + DOORS_X[1]) / 2, 4.05, fz, DOORS_X[1] - DOORS_X[0] + 0.3, 0.3, 0.4, '#7a8591', { mat: 'metal' })
  P.doors.push({ id: 'main-in', type: 'sliding', x: 4.0, z: fz, w: 2.8 })
  P.doors.push({ id: 'main-out', type: 'sliding', x: 7.0, z: fz, w: 2.8 })
  // Entrance canopy + illuminated CARREFOUR sign (lit brighter at night)
  P.ext = true
  P.box(5.5, 4.35, fz + 2.2, 9, 0.25, 4.4, '#0b3a7e', { mat: 'satin' })
  for (const x of [1.3, 9.7]) P.cyl(x, 2.2, fz + 4.1, 0.12, 4.4, '#9aa5b1', { mat: 'metal' })
  P.ext = false
  for (const x of [1.6, 3.5, 5.5, 7.5, 9.4]) P.downlights.push([x, 4.2, fz + 2.2])
  P.sign(SIGN.facade, 5.5, 5.15, fz + 0.2, 0, 7.2, 1.8)
  P.sign(SIGN.logo, -10, 5.1, fz + 0.2, 0, 5.2, 1.3)
  P.sign(SIGN.entree, 4.0, 3.35, fz + 0.25, 0, 2.2, 0.55)
  P.sign(SIGN.sortie, 7.0, 3.35, fz + 0.25, 0, 2.2, 0.55)
  P.sign(SIGN.welcome, 5.5, 3.35, fz - 0.25, Math.PI, 3.6, 0.9)
  P.sign(SIGN.videoprotection, 0.6, 2.2, fz + 0.2, 0, 1.4, 0.35)
  // Roof parapet with the blue/red band
  P.ext = true
  P.box((gallery.x0 + gallery.x1) / 2, HEIGHT + 0.35, fz, gallery.x1 - gallery.x0, 0.7, 0.4, '#f1f3f6', { mat: 'satin' })
  P.box((gallery.x0 + gallery.x1) / 2, HEIGHT + 0.12, fz + 0.21, gallery.x1 - gallery.x0, 0.12, 0.02, '#e30613')
  P.ext = false

  // ---- Main hall ↔ gallery: bulkhead with entrance (turnstiles) and exit (checkouts) ----
  const bz = main.z1
  P.box((main.x0 + main.x1) / 2, 4.5, bz, main.x1 - main.x0, 3, T, INNER)
  P.box((main.x0 + main.x1) / 2, 3.1, bz + 0.16, main.x1 - main.x0, 0.2, 0.02, '#0b3a7e')
  const rail = (a, b) => {
    P.box((a + b) / 2, 0.55, bz, b - a, 1.1, 0.04, '#cfe8ff', { mat: 'glass' })
    P.box((a + b) / 2, 1.12, bz, b - a, 0.05, 0.06, '#9aa5b1', { mat: 'metal' })
    P.collide(a, b, bz - 0.12, bz + 0.12)
  }
  rail(main.x0, -16.8)
  rail(9.8, 10.2)
  rail(11.8, main.x1)
  P.sign(SIGN.entree, 11, 2.85, bz + 0.18, 0, 1.8, 0.45)
  P.sign(SIGN.entree, 11, 2.85, bz - 0.18, Math.PI, 1.8, 0.45)
  P.sign(SIGN.sortie, -4, 2.85, bz + 0.18, 0, 2.4, 0.6)
  P.sign(SIGN.galerie, -10, 3.6, bz + 0.18, 0, 4.4, 1.1)

  // ---- Ceilings & tube lighting for the extra halls ----
  for (const x of [-44, -40.5, -37, -33.5, -30, -26.5, -23]) for (let z = -49; z <= -28; z += 3) P.tubes.push([x, z])
  for (const x of [-12, -8, -4, 0, 4, 8, 12, 16]) for (let z = -48; z <= -38; z += 3) P.tubes.push([x, z])
  for (let x = -17; x <= 16; x += 3) for (let z = 15.5; z <= 33; z += 3) P.downlights.push([x, HEIGHT - 0.05, z])

  // ---- Zones (for "Vous êtes ici", teleport and analytics) ----
  P.zone('gallery', 'Galerie marchande', gallery.x0, gallery.x1, gallery.z0, gallery.z1)
  P.zone('boh', 'Réserve & espaces du personnel', boh.x0, boh.x1, boh.z0, boh.z1)
}

/** Floors and ceilings rendered by StoreShell (textured). */
export const FLOORS = [
  { id: 'west', rect: [HALLS.west.x0, HALLS.west.x1, HALLS.west.z0, HALLS.west.z1], kind: 'tile' },
  // gallery floor around the escalator pit
  { id: 'g1', rect: [HALLS.gallery.x0, ESCALATOR.x0, HALLS.gallery.z0, HALLS.gallery.z1], kind: 'gallery' },
  { id: 'g2', rect: [ESCALATOR.x1, HALLS.gallery.x1, HALLS.gallery.z0, HALLS.gallery.z1], kind: 'gallery' },
  { id: 'g3', rect: [ESCALATOR.x0, ESCALATOR.x1, HALLS.gallery.z0, ESCALATOR.z0], kind: 'gallery' },
  { id: 'g4', rect: [ESCALATOR.x0, ESCALATOR.x1, ESCALATOR.z1, HALLS.gallery.z1], kind: 'gallery' },
  { id: 'boh', rect: [HALLS.boh.x0, HALLS.boh.x1, HALLS.boh.z0, HALLS.boh.z1], kind: 'concrete' },
]
export const CEILINGS = [
  { rect: [HALLS.west.x0, HALLS.west.x1, HALLS.west.z0, HALLS.west.z1], color: '#4b535e' },
  { rect: [HALLS.gallery.x0, HALLS.gallery.x1, HALLS.gallery.z0, HALLS.gallery.z1], color: '#f2f2ef' },
  { rect: [HALLS.boh.x0, HALLS.boh.x1, HALLS.boh.z0, HALLS.boh.z1], color: '#3a4049' },
]
