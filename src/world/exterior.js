// Exterior: car park, drive, station-service, delivery yard, green spaces.
import { SIGN, PARK_ICONS } from './signage'
import { WORLD } from './building'
import { DOCKS } from './backOfHouse'

const CAR_COLORS = ['#e8e8e8', '#1c1c1c', '#9aa5b1', '#b71c1c', '#0d47a1', '#5d6b78', '#f5f5f5', '#2e7d32', '#3e2723', '#90a4ae', '#ffffff', '#455a64']
const rnd = (() => {
  let s = 1234567
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
})()

// Cars, trees and trucks are drawn by the cartoon renderer (scene/Cartoon.jsx);
// here they only reserve their place and their collider.
function car(P, x, z, ry, color, van = false) {
  P.cars.push({ x, z, ry, color, van })
  P.solid(x, z, 1.95, van ? 5.1 : 4.3, ry)
}

function lamp(P, x, z) {
  P.cyl(x, 4.5, z, 0.08, 9, '#7a8591', { mat: 'metal' })
  P.box(x, 9, z, 0.5, 0.12, 0.9, '#5f6b78', { mat: 'metal' })
  P.lamps.push([x, 8.9, z])
  P.solid(x, z, 0.3, 0.3)
}

function tree(P, x, z, s = 1) {
  P.trees.push({ x, z, s, kind: P.trees.length % 3 === 2 ? 'pine' : 'round' })
  P.solid(x, z, 0.5 * s, 0.5 * s)
}

function evCharger(P, x, z, ry, n) {
  P.box(x, 0.8, z, 0.45, 1.6, 0.3, '#eceff1', { ry, mat: 'satin' })
  P.box(x + Math.sin(ry) * 0.16, 1.15, z + Math.cos(ry) * 0.16, 0.3, 0.35, 0.01, '#20c05c', { ry, mat: 'emissive' })
  P.cyl(x + Math.sin(ry) * 0.2, 0.9, z + Math.cos(ry) * 0.2, 0.025, 0.9, '#111111', { ry })
  P.solid(x, z, 0.5, 0.4, ry)
  P.hotspot('service', 'ev', `Borne de recharge n° ${n}`, x, 1.0, z, 0.8, 1.8, 0.8)
}

export function buildExterior(P) {
  P.ext = true
  // Ground: asphalt everywhere, forecourt + sidewalks
  P.box((WORLD.x0 + WORLD.x1) / 2, -0.03, (WORLD.z0 + WORLD.z1) / 2, WORLD.x1 - WORLD.x0, 0.04, WORLD.z1 - WORLD.z0, '#3b3f45')
  P.box(-1, 0.003, 37, 40, 0.006, 6, '#b9bec5')
  P.box(-33, 0.003, 15.5, 27, 0.006, 4, '#b9bec5')
  P.box(-48, 0.003, -18, 4, 0.006, 64, '#b9bec5')
  P.box(19.6, 0.003, -8, 4, 0.006, 84, '#b9bec5')

  // ---- Numbered car park ----
  // 6 bands of bays (5 m deep) along X, driving lanes between them.
  const bands = [
    { z: 44, dir: 1 }, { z: 54, dir: -1 }, { z: 60, dir: 1 }, { z: 70, dir: -1 }, { z: 76, dir: 1 }, { z: 86, dir: -1 },
  ]
  let n = 0
  const W = 2.5
  for (const [bi, band] of bands.entries()) {
    const zc = band.z + 2.5 * band.dir
    for (let i = 0; i < 34; i++) {
      const x = -42 + i * W
      if (i % 9 === 8) {
        // green island with a tree / lamp every 9 bays
        P.box(x, 0.06, zc, W - 0.3, 0.12, 4.6, '#5d8a3a')
        if (bi % 2 === 0) lamp(P, x, zc)
        else tree(P, x, zc, 0.8)
        continue
      }
      n++
      // bay lines
      P.box(x - W / 2, 0.006, zc, 0.1, 0.012, 5, '#e8e8e8')
      // special bays near the entrance (first band)
      let cell = n - 1
      let fill = null
      if (bi === 0 && x > -8 && x < 6) { cell = PARK_ICONS.pmr; fill = '#1565c0' }
      else if (bi === 0 && x >= 6 && x < 18) { cell = PARK_ICONS.family; fill = '#2e7d32' }
      else if (bi === 1 && x > 20) { cell = PARK_ICONS.ev; fill = '#2e7d32' }
      if (fill) P.box(x, 0.004, zc, W - 0.15, 0.008, 4.9, fill)
      P.decals.push({ x, z: zc + 1.6 * band.dir, ry: band.dir > 0 ? Math.PI : 0, w: 1.6, h: 0.8, cell: Math.min(cell, 255) })
      if (bi === 1 && x > 20) evCharger(P, x, zc + 2.3 * band.dir, band.dir > 0 ? Math.PI : 0, n)
      // ~45 % occupancy
      if (rnd() < 0.45 && !(bi === 0 && x > -2 && x < 2)) car(P, x, zc + 0.2 * band.dir, band.dir > 0 ? 0 : Math.PI, CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)])
    }
    P.box(-42 + 33.5 * W - W / 2, 0.006, zc, 0.1, 0.012, 5, '#e8e8e8')
  }
  // Lane arrows
  for (const z of [49, 65, 81]) for (const x of [-30, -5, 20]) P.decals.push({ x, z, ry: Math.PI / 2, w: 1.6, h: 0.8, cell: PARK_ICONS.arrow })
  P.zone('parking', 'Parking clients', -45, 45, 40, 92)
  P.sign(SIGN['svc:parking'], 22, 3.0, 95, Math.PI, 3.2, 0.8, { double: true })
  P.cyl(22, 1.5, 95, 0.08, 3, '#7a8591', { mat: 'metal' })

  // Motorbike + bicycle parking by the forecourt
  for (let i = 0; i < 6; i++) {
    const x = -16 + i * 1.3
    P.box(x, 0.006, 41.5, 0.08, 0.012, 2.5, '#e8e8e8')
    if (i % 2 === 0) {
      P.box(x + 0.65, 0.65, 41.5, 0.35, 0.5, 1.6, '#263238', { mat: 'gloss' })
      for (const dz of [-0.65, 0.65]) P.cyl(x + 0.65, 0.33, 41.5 + dz, 0.32, 0.12, '#111111', { rz: Math.PI / 2 })
      P.solid(x + 0.65, 41.5, 0.5, 2.0)
    }
  }
  P.decals.push({ x: -12.5, z: 43.2, ry: Math.PI, w: 1.6, h: 0.8, cell: PARK_ICONS.moto })
  for (let i = 0; i < 8; i++) {
    const x = -24 + i * 0.8
    P.cyl(x, 0.45, 36.4, 0.03, 0.9, '#9aa5b1', { mat: 'metal', rz: 0 })
    P.box(x, 0.9, 36.4, 0.03, 0.03, 0.7, '#9aa5b1', { mat: 'metal' })
    if (i % 3 !== 2) {
      for (const dz of [-0.45, 0.45]) P.cyl(x + 0.15, 0.35, 36.4 + dz, 0.33, 0.03, '#212121', { rz: Math.PI / 2 })
      P.box(x + 0.15, 0.6, 36.4, 0.04, 0.04, 0.9, ['#e30613', '#0b4ea2', '#2e7d32'][i % 3], { mat: 'gloss' })
    }
  }
  P.collide(-24.4, -18.0, 35.9, 36.9)
  P.decals.push({ x: -21, z: 38, ry: Math.PI, w: 1.6, h: 0.8, cell: PARK_ICONS.bike })
  P.sign(SIGN.velos, -21, 2.2, 35.5, 0, 2.4, 0.6)

  // Trolley shelters (chariots de courses)
  for (const [x, z] of [[-9.5, 48.6], [19, 48.6], [-9.5, 64.6], [19, 64.6]]) {
    P.box(x, 2.3, z, 2.2, 0.08, 5, '#0b4ea2', { mat: 'satin' })
    for (const dx of [-1, 1]) for (const dz of [-2.3, 2.3]) P.cyl(x + dx, 1.15, z + dz, 0.05, 2.3, '#9aa5b1', { mat: 'metal' })
    for (let k = 0; k < 7; k++) {
      P.box(x - 0.45, 0.75, z - 1.9 + k * 0.6, 0.55, 0.5, 0.85, '#c0c7cf', { mat: 'metal' })
      P.box(x + 0.45, 0.75, z - 1.9 + k * 0.6, 0.55, 0.5, 0.85, '#c0c7cf', { mat: 'metal' })
      P.box(x - 0.45, 1.05, z - 2.25 + k * 0.6, 0.55, 0.04, 0.04, '#e30613')
      P.box(x + 0.45, 1.05, z - 2.25 + k * 0.6, 0.55, 0.04, 0.04, '#e30613')
    }
    P.solid(x, z, 2.3, 5.1)
  }

  // Forecourt lamps, planters, assembly point, car-park pedestrian exit
  for (const x of [-15, -3, 14, 26]) lamp(P, x, 39.5)
  for (const x of [-30, -38, -44]) tree(P, x, 18.5, 1.0)
  for (const z of [0, -12, -24]) tree(P, -49.5, z, 1.1)
  for (const z of [5, -10, -22]) tree(P, 21.5, z, 1.1)
  P.box(-10, 0.005, 45.5, 4, 0.01, 4, '#2e7d32')
  P.cyl(-10, 1.4, 44, 0.06, 2.8, '#7a8591', { mat: 'metal' })
  P.sign(SIGN['svc:rassemblement'], -10, 2.6, 44, Math.PI, 2.4, 0.6, { double: true })
  P.zone('rassemblement', 'Point de rassemblement', -12, -8, 43.5, 47.5)
  // Underground car park pedestrian pavilion (escalators arrive here)
  P.box(-27, 1.4, 38.5, 3.2, 2.8, 2.2, '#cfe8ff', { mat: 'glass' })
  P.box(-27, 2.9, 38.5, 3.6, 0.2, 2.6, '#0b3a7e', { mat: 'satin' })
  P.solid(-27, 38.5, 3.2, 2.2)
  P.sign(SIGN['room:ascenseur'], -27, 3.3, 39.85, 0, 3.0, 0.75)
  P.zone('parkingm1', 'Sortie parking −1', -29, -25, 37, 40.5)

  // Billboards
  for (const [x, z, ry] of [[-55, 70, Math.PI / 2], [52, 30, -Math.PI / 2]]) {
    for (const d of [-2.5, 2.5]) P.cyl(x + Math.cos(ry) * d, 3, z - Math.sin(ry) * d, 0.18, 6, '#5f6b78', { mat: 'metal' })
    P.box(x, 6.2, z, 7, 3.6, 0.3, '#263238', { ry, mat: 'satin' })
    P.ads.push({ x: x + Math.sin(ry) * 0.17, y: 6.2, z: z + Math.cos(ry) * 0.17, w: 6.6, h: 3.3, ry, phase: Math.round(x) % 6 })
    P.solid(x, z, 7, 0.4, ry)
  }

  // ---- Station-service ----
  const SX = 41
  const SZ = 52
  P.box(SX, 5.2, SZ, 16, 0.6, 11, '#f5f5f5', { mat: 'satin' })
  P.box(SX, 4.85, SZ + 5.52, 16, 0.4, 0.05, '#e30613')
  P.box(SX, 4.85, SZ - 5.52, 16, 0.4, 0.05, '#0b3a7e')
  for (const dx of [-6, 0, 6]) {
    P.box(SX + dx, 2.5, SZ, 0.6, 5, 0.6, '#e6e9ee', { mat: 'satin' })
    P.solid(SX + dx, SZ, 0.6, 0.6)
  }
  for (const [i, dx] of [-4.5, -1.5, 1.5, 4.5].entries()) {
    P.box(SX + dx, 0.08, SZ, 1.2, 0.16, 4, '#9aa5b1')
    P.box(SX + dx, 1.0, SZ, 0.6, 1.8, 0.9, '#f5f5f5', { mat: 'satin' })
    P.box(SX + dx, 1.4, SZ + 0.46, 0.4, 0.3, 0.01, '#0b0f14', { mat: 'emissive' })
    P.box(SX + dx, 1.4, SZ - 0.46, 0.4, 0.3, 0.01, '#0b0f14', { mat: 'emissive' })
    P.box(SX + dx, 1.85, SZ, 0.62, 0.15, 0.92, '#e30613')
    P.solid(SX + dx, SZ, 0.8, 1.1)
    P.hotspot('service', 'station', `Pompe ${i + 1} — carburants`, SX + dx, 1.2, SZ, 1.0, 1.8, 1.4)
    if (i === 1) car(P, SX + dx + 1.5, SZ + 0.2, 0, '#0d47a1')
  }
  P.sign(SIGN['svc:station'], SX, 4.85, SZ + 5.56, 0, 6, 1.5)
  // shop
  P.box(SX + 2, 1.6, SZ - 10, 8, 3.2, 5, '#f5f5f5', { mat: 'satin' })
  P.box(SX + 2, 1.4, SZ - 7.48, 6, 2.2, 0.04, '#cfe8ff', { mat: 'glass' })
  P.box(SX + 2, 3.35, SZ - 7.45, 8.2, 0.4, 0.1, '#e30613')
  P.solid(SX + 2, SZ - 10, 8, 5)
  // price totem
  P.box(SX + 10, 3.2, SZ + 7, 1.6, 6.4, 0.5, '#0b3a7e', { mat: 'satin' })
  P.sign(SIGN.fuel, SX + 10, 4.6, SZ + 7.26, 0, 1.5, 0.375)
  P.sign(SIGN.logo, SX + 10, 6.0, SZ + 7.26, 0, 1.5, 0.375)
  P.solid(SX + 10, SZ + 7, 1.6, 0.5)
  for (const [k, dz] of [-2, 2].entries()) evCharger(P, SX + 9, SZ - 2 + dz, -Math.PI / 2, 300 + k)
  P.zone('station', 'Station-Service', SX - 8, SX + 11, SZ - 13, SZ + 8)

  // ---- Carrefour Drive ----
  const DX = -33
  const DZ = 44
  P.box(DX, 4.4, DZ, 14, 0.4, 7, '#f5f5f5', { mat: 'satin' })
  P.box(DX, 4.05, DZ + 3.52, 14, 0.5, 0.05, '#e30613')
  for (const dx of [-6.8, 0, 6.8]) for (const dz of [-3.3, 3.3]) {
    P.cyl(DX + dx, 2.1, DZ + dz, 0.12, 4.2, '#9aa5b1', { mat: 'metal' })
    P.solid(DX + dx, DZ + dz, 0.3, 0.3)
  }
  for (let b = 0; b < 6; b++) {
    const x = DX - 6 + b * 2.4
    P.box(x - 1.2, 0.006, DZ, 0.1, 0.012, 6, '#e8e8e8')
    P.decals.push({ x, z: DZ + 2.4, ry: Math.PI, w: 1.4, h: 0.7, cell: b })
    P.box(x, 1.0, DZ - 3.0, 0.5, 2.0, 0.3, '#e30613', { mat: 'satin' })
    P.box(x, 1.45, DZ - 2.84, 0.32, 0.3, 0.01, '#0b0f14', { mat: 'emissive' })
    if (b === 1 || b === 4) car(P, x, DZ + 0.3, Math.PI, CAR_COLORS[b])
  }
  P.box(DX + 8.5, 1.4, DZ - 2, 3, 2.8, 3, '#0b4ea2', { mat: 'satin' })
  P.box(DX + 7.0, 1.3, DZ - 2, 0.04, 1.2, 1.6, '#cfe8ff', { mat: 'glass' })
  P.solid(DX + 8.5, DZ - 2, 3, 3)
  P.sign(SIGN.drivecanopy, DX, 4.05, DZ + 3.56, 0, 6, 1.5)
  P.hotspot('service', 'drive', 'Carrefour Drive — retrait de commande', DX + 6.9, 1.3, DZ - 2, 0.4, 1.6, 1.8)
  P.zone('drive', 'Carrefour Drive', DX - 7.5, DX + 10.5, DZ - 4, DZ + 4)

  // Vehicle rental bays
  for (let i = 0; i < 3; i++) car(P, -45 + i * 2.6, 34, Math.PI, '#f5f5f5', true)
  for (let i = 0; i < 3; i++) P.box(-45 + i * 2.6, 2.0, 31.39 + 0.0, 1.6, 0.4, 0.02, '#0b4ea2')
  P.sign(SIGN['svc:location'], -42.4, 3.0, 37.4, 0, 3.2, 0.8, { double: true })
  P.cyl(-42.4, 1.5, 37.4, 0.07, 3, '#7a8591', { mat: 'metal' })

  // ---- Delivery yard (north) ----
  for (const [i, x] of DOCKS.entries()) {
    const z = -57.6
    if (i === 1) continue // dock 2: the delivery truck is animated (scene/Operations.jsx)
    P.trucks.push({ x, z, cab: i === 0 ? '#e30613' : '#0b4ea2' })
    P.solid(x, z - 1.2, 2.6, 16)
  }
  P.box(-32, 0.005, -66, 30, 0.01, 0.2, '#ffd600')
  P.cyl(-18, 1.6, -54, 0.07, 3.2, '#7a8591', { mat: 'metal' })
  P.sign(SIGN.livraisoncamions, -18, 3.0, -54, 0, 3.2, 0.8, { double: true })
  P.zone('livraisons', 'Zone de livraison', -45, -15, -84, -50)
  for (const x of [-44, -20, 5]) lamp(P, x, -53)

  // Building-side lamps and the road loop markings
  for (const z of [-40, -10, 20]) lamp(P, -52, z)
  for (let z = -78; z < 100; z += 8) P.box(-58, 0.005, z, 0.15, 0.01, 4, '#e8e8e8')
  for (let x = -55; x < 60; x += 8) P.box(x, 0.005, 98, 4, 0.01, 0.15, '#e8e8e8')

  // Green belts of cartoon trees around the site (beyond the ring road)
  for (let z = -72; z <= 96; z += 10) tree(P, -66 + (Math.abs(z) % 3) * 0.6, z, 0.9 + ((z + 80) % 7) * 0.05)
  for (let x = -58; x <= 56; x += 9) tree(P, x, 102 - (Math.abs(x) % 2) * 0.8, 0.95 + ((x + 60) % 5) * 0.05)
  for (let z = 68; z <= 94; z += 9) tree(P, 57.5, z, 1)
  for (const [x, z] of [[-28.5, 37.3], [-33.5, 37.4], [29.5, 37.2], [34.5, 37.4]]) tree(P, x, z, 0.75)
  P.ext = false
}
