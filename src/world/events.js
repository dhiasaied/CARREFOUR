// Commercial animations (permanent stands) and seasonal decorations.
import { SIGN } from './signage'
import { table } from './props'

export const SEASONS = [
  { id: 'auto', label: 'Automatique (selon la date)' },
  { id: 'none', label: 'Aucune décoration' },
  { id: 'noel', label: 'Noël' },
  { id: 'ramadan', label: 'Ramadan' },
  { id: 'blackfriday', label: 'Black Friday' },
  { id: 'soldes', label: 'Soldes' },
]

/** Season shown for a date when the setting is "auto". */
export function seasonFor(date = new Date()) {
  const m = date.getMonth() + 1
  const d = date.getDate()
  if (m === 12 || (m === 11 && d > 30)) return 'noel'
  if (m === 11) return 'blackfriday'
  if (m === 1 || m === 7) return 'soldes'
  if ((m === 2 && d >= 8) || (m === 3 && d <= 9)) return 'ramadan' // Ramadan 2027
  return 'none'
}

export const WHEEL = { x: 6.6, y: 1.55, z: 19.8 }
export const DEMO_PAN = { x: -26.4, y: 1.0, z: 9.6 }
export const SPITS = [-27.4, -26.1, -24.8].map((x) => ({ x, z: -26.0 }))

/** Permanent animation stands: tasting, cooking demo, kids area, contest wheel. */
export function buildAnimations(P) {
  // Dégustation (main hall front aisle)
  const tx = -12.2
  const tz = 6.6
  P.box(tx, 0.45, tz, 1.6, 0.9, 0.7, '#2e7d32', { mat: 'satin' })
  P.box(tx, 0.92, tz, 1.7, 0.04, 0.8, '#fafafa')
  for (let i = 0; i < 8; i++) P.cyl(tx - 0.6 + (i % 4) * 0.4, 0.97, tz - 0.15 + Math.floor(i / 4) * 0.3, 0.035, 0.06, '#fff8e1')
  P.box(tx + 0.5, 1.0, tz, 0.3, 0.12, 0.25, '#ffd54f') // cheese board
  P.sign(SIGN.degustation, tx, 2.3, tz - 0.3, 0, 1.8, 0.45, { double: true })
  P.cyl(tx - 0.8, 1.2, tz - 0.3, 0.02, 2.2, '#9aa5b1', { mat: 'metal' })
  P.cyl(tx + 0.8, 1.2, tz - 0.3, 0.02, 2.2, '#9aa5b1', { mat: 'metal' })
  P.solid(tx, tz, 1.8, 0.8)
  P.hotspot('tasting', 'comte', 'Dégustation — goûter le Comté AOP', tx, 1.0, tz + 0.2, 1.8, 0.6, 0.9)
  P.zone('degustation', 'Dégustation', tx - 1.2, tx + 1.2, tz - 0.8, tz + 1.2)

  // Démonstration culinaire (west hall)
  const D = DEMO_PAN
  P.box(D.x, 0.45, D.z, 2.4, 0.9, 1.0, '#f5f5f5', { mat: 'satin' })
  P.box(D.x, 0.92, D.z, 2.5, 0.05, 1.1, '#263238', { mat: 'gloss' })
  P.cyl(D.x - 0.5, 0.96, D.z, 0.22, 0.03, '#111111', { mat: 'satin' }) // induction ring
  P.cyl(D.x - 0.5, 1.0, D.z, 0.2, 0.06, '#37474f', { mat: 'metal' }) // pan
  P.cyl(D.x + 0.5, 1.03, D.z, 0.14, 0.14, '#b0bec5', { mat: 'metal' }) // pot
  for (let i = 0; i < 5; i++) P.sphere(D.x + 0.1 + i * 0.12, 0.98, D.z + 0.35, 0.04, ['#e53935', '#fdd835', '#43a047', '#ff7043', '#8d6e63'][i])
  P.sign(SIGN.demo, D.x, 2.6, D.z - 0.6, 0, 2.6, 0.65, { double: true, frame: true })
  for (let i = 0; i < 6; i++) P.box(D.x - 1.5 + i * 0.6, 0.45, D.z + 1.8, 0.4, 0.04, 0.4, '#e30613', { mat: 'satin' })
  P.solid(D.x, D.z, 2.5, 1.1)
  P.hotspot('demo', 'recette', 'Démonstration culinaire — recette du jour', D.x, 1.1, D.z + 0.6, 2.5, 0.8, 0.4)
  P.zone('demo', 'Démonstration culinaire', D.x - 2, D.x + 2, D.z - 1, D.z + 2.5)

  // Espace enfants (gallery)
  P.box(11.5, 0.01, 24.2, 3.2, 0.02, 3.4, '#00acc1')
  for (let i = 0; i < 12; i++) P.box(10.1 + (i % 4) * 0.9, 0.025, 22.8 + Math.floor(i / 4) * 1.0, 0.8, 0.01, 0.9, ['#ffeb3b', '#ff7043', '#7cb342', '#e91e63'][i % 4])
  for (let i = 0; i < 5; i++) {
    P.sphere(10.2 + i * 0.6, 2.4 + (i % 2) * 0.3, 25.6, 0.22, ['#e91e63', '#ffeb3b', '#29b6f6', '#7cb342', '#ff7043'][i], { sy: 0.27, mat: 'gloss' })
    P.cyl(10.2 + i * 0.6, 1.6, 25.6, 0.004, 1.3, '#fafafa')
  }
  table(P, 12.6, 23.4, 0.4, '#ffeb3b')
  P.sign(SIGN.enfants, 11.5, 2.9, 25.9, Math.PI, 2.6, 0.65, { double: true })
  P.hotspot('kids', 'enfants', 'Espace enfants — programme des animations', 11.5, 0.8, 24.2, 3.0, 1.6, 3.0)
  P.zone('enfants', 'Espace enfants', 9.8, 13.3, 22.4, 26)

  // Grand jeu-concours: fortune wheel (rotor animated in Dynamic)
  P.box(WHEEL.x, 0.75, WHEEL.z + 0.15, 0.5, 1.5, 0.3, '#7b1fa2', { mat: 'satin' })
  P.box(WHEEL.x, 0.05, WHEEL.z + 0.15, 1.6, 0.1, 1.0, '#4a148c', { mat: 'satin' })
  P.sign(SIGN.concours, WHEEL.x, 3.05, WHEEL.z + 0.1, Math.PI, 2.4, 0.6, { double: true })
  P.solid(WHEEL.x, WHEEL.z + 0.15, 1.6, 1.0)
  P.hotspot('wheel', 'concours', 'Jeu-concours — tourner la roue', WHEEL.x, WHEEL.y, WHEEL.z - 0.2, 1.5, 1.5, 0.4)
  P.zone('concours', 'Jeu-concours', WHEEL.x - 1.2, WHEEL.x + 1.2, WHEEL.z - 1.5, WHEEL.z + 1)

  // Rôtisserie spits (animated chickens in Dynamic) behind the rotisserie counter
  P.box(-26.1, 1.5, -26.35, 4.2, 1.6, 0.4, '#3e2723', { mat: 'satin' })
  P.box(-26.1, 1.5, -26.14, 3.9, 1.3, 0.02, '#ff8f00', { mat: 'emissive' })
}

/** Seasonal decorations — one builder per theme, mounted only when active. */
export function buildSeason(P, theme) {
  if (theme === 'noel') {
    // Christmas tree in the gallery
    const x = 4.2
    const z = 24.6
    P.cyl(x, 0.3, z, 0.18, 0.6, '#5d4037')
    for (let k = 0; k < 4; k++) P.cone(x, 1.0 + k * 0.9, z, 1.5 - k * 0.32, 1.4, '#1b5e20', { mat: 'satin' })
    P.cone(x, 4.55, z, 0.22, 0.4, '#ffd54f', { mat: 'emissive' })
    for (let i = 0; i < 40; i++) {
      const h = 0.7 + (i / 40) * 3.2
      const r = 1.45 * (1 - (h - 0.4) / 4.1) + 0.05
      const a = i * 2.4
      P.sphere(x + Math.cos(a) * r, h, z + Math.sin(a) * r, 0.09, ['#e53935', '#ffd54f', '#1e88e5', '#fafafa'][i % 4], { mat: i % 3 ? 'gloss' : 'emissive' })
    }
    for (let i = 0; i < 8; i++) P.box(x - 1.4 + (i % 4) * 0.9, 0.2 + Math.floor(i / 4) * 0.3, z + 1.3 - Math.floor(i / 4) * 2.6, 0.45, 0.4, 0.45, ['#e53935', '#1e88e5', '#ffd54f', '#43a047'][i % 4], { mat: 'gloss' })
    P.solid(x, z, 3, 3)
    // Garland lights along the bulkhead and canopy
    for (let gx = -19; gx < 17.5; gx += 0.6) P.sphere(gx, 3.0 + Math.sin(gx * 0.9) * 0.08, 13.7, 0.05, ['#ffd54f', '#e53935', '#43a047', '#29b6f6'][Math.abs(Math.round(gx / 0.6)) % 4], { mat: 'emissive' })
    P.ext = true
    for (let gx = 1.2; gx < 9.8; gx += 0.5) P.sphere(gx, 4.15, 36.4, 0.06, ['#ffd54f', '#e53935'][Math.abs(Math.round(gx * 2)) % 2], { mat: 'emissive' })
    P.ext = false
    for (const [bx, bz] of [[0, 4.6], [-10, 16], [-32, 5], [0, 33.2]]) P.sign(SIGN.noel, bx, 4.4, bz, Math.PI, 3.6, 0.9, { double: true, frame: true })
    P.snow = true
  } else if (theme === 'ramadan') {
    const lantern = (x, y, z, c) => {
      P.cyl(x, y + 0.6, z, 0.004, 1.2, '#d4af37')
      P.cone(x, y + 0.08, z, 0.14, 0.18, '#d4af37', { mat: 'metal' })
      P.cyl(x, y - 0.15, z, 0.12, 0.3, c, { mat: 'emissive' })
      P.cone(x, y - 0.36, z, 0.12, 0.14, '#d4af37', { mat: 'metal', rx: Math.PI })
    }
    for (let i = 0; i < 14; i++) lantern(-16 + i * 2.4, 3.4 + (i % 2) * 0.4, 20 + (i % 3) * 3, ['#ffb300', '#ff7043', '#29b6f6', '#7cb342'][i % 4])
    for (let i = 0; i < 10; i++) lantern(-16 + i * 3.4, 3.6, 4.8, ['#ffb300', '#ff7043'][i % 2])
    // crescent moon and stars over the entrance
    P.sphere(5.5, 4.6, 33.4, 0.6, '#ffd54f', { mat: 'emissive', sz: 0.08 })
    P.sphere(5.75, 4.75, 33.38, 0.55, '#f2f2ef', { sz: 0.1 })
    for (let i = 0; i < 6; i++) P.sphere(3.4 + i * 0.9, 5.3 + (i % 2) * 0.2, 33.4, 0.07, '#ffd54f', { mat: 'emissive' })
    for (const [bx, bz] of [[0, 4.6], [-10, 16], [-32, 5]]) P.sign(SIGN.ramadan, bx, 4.4, bz, Math.PI, 3.6, 0.9, { double: true, frame: true })
    // dates & pastries stand
    P.box(4.2, 0.45, 24.6, 2.2, 0.9, 1.0, '#004d40', { mat: 'satin' })
    for (let i = 0; i < 10; i++) P.box(3.3 + (i % 5) * 0.45, 0.98, 24.4 + Math.floor(i / 5) * 0.4, 0.35, 0.12, 0.3, i % 2 ? '#6d4c41' : '#d4af37', { mat: 'satin' })
    P.solid(4.2, 24.6, 2.2, 1.0)
  } else if (theme === 'blackfriday') {
    for (const [bx, bz] of [[0, 4.6], [-10, 16], [-32, 5], [0, 33.2], [-33, -8.5], [6.3, -9.5]]) P.sign(SIGN.blackfriday, bx, 4.4, bz, Math.PI, 3.6, 0.9, { double: true, frame: true })
    for (let i = 0; i < 10; i++) P.box(-15 + i * 3, 0.004, 5.2, 1.2, 0.008, 1.2, i % 2 ? '#111111' : '#ffd600')
    P.box(4.2, 0.6, 24.6, 2.4, 1.2, 1.2, '#111111', { mat: 'gloss' })
    P.box(4.2, 1.25, 24.6, 2.5, 0.1, 1.3, '#ffd600', { mat: 'emissive' })
    P.solid(4.2, 24.6, 2.4, 1.2)
  } else if (theme === 'soldes') {
    for (const [bx, bz] of [[0, 4.6], [-10, 16], [-32, 5], [0, 33.2], [-33, -8.5]]) P.sign(SIGN.soldes, bx, 4.4, bz, Math.PI, 3.6, 0.9, { double: true, frame: true })
    for (let i = 0; i < 16; i++) P.box(-38 + i * 2.2, 2.25, -8.5, 0.6, 0.6, 0.02, '#e30613', { mat: 'emissive', rz: Math.PI / 4 })
  }
}
