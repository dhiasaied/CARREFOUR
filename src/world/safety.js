// Security & fire safety equipment. Positions are data so the Security
// system (CCTV feeds, EAS alarm, fire alarm) can drive them at runtime.
import { SIGN } from './signage'
import { FACADE_Z, HALLS } from './building'

// Six cameras stream to the security post monitor wall and the dashboard.
export const CCTV_FEEDS = [
  { label: 'CAM 01 · Entrée principale', pos: [5.5, 4.4, 33.0], look: [5.5, 0.8, 20] },
  { label: 'CAM 02 · Caisses', pos: [-4, 5.2, 13.0], look: [2, 0.6, 6] },
  { label: 'CAM 03 · Allée centrale', pos: [-16, 5.3, 5.5], look: [12, 0.6, 2] },
  { label: 'CAM 04 · Parking', pos: [5, 8.5, 39.5], look: [5, 0, 66] },
  { label: 'CAM 05 · Hall Maison & High-Tech', pos: [-21, 5.3, 7], look: [-44, 0.5, -6] },
  { label: 'CAM 06 · Quai de livraison', pos: [-22, 5.3, -36.8], look: [-36, 0, -49] },
]

// EAS gates: crossing these lines with tagged, unpaid goods trips the alarm.
export const EAS_LINES = [
  { id: 'facade', label: 'Portiques sortie principale', z: FACADE_Z - 0.6, x0: 2.5, x1: 8.5 },
  { id: 'entrance', label: 'Portiques entrée magasin', z: HALLS.main.z1 - 0.4, x0: 10.2, x1: 11.8 },
]
// One-way entrance turnstile between gallery and store
export const TURNSTILE = { x0: 10.2, x1: 11.8, z: HALLS.main.z1, hub: 10.3 }

export function buildSafety(P) {
  // ---- CCTV: ceiling domes in every hall ----
  const dome = (x, z, y = 5.95) => {
    P.cyl(x, y - 0.03, z, 0.13, 0.06, '#f4f6f9', { mat: 'satin' })
    P.sphere(x, y - 0.07, z, 0.11, '#1b1f24', { sy: 0.08, mat: 'gloss' })
    P.cctv.push({ x, y, z, type: 'dome' })
  }
  for (let x = -15; x <= 15; x += 10) for (let z = -22; z <= 8; z += 10) dome(x, z)
  for (const x of [-42, -33, -24]) for (const z of [-20, -6, 8]) dome(x, z)
  for (const [x, z] of [[-12, 20], [2, 20], [2, 30], [-12, 30], [-30, -38], [-5, -38], [12, -44]]) dome(x, z)
  // Bullet cameras on brackets (the six live feeds)
  for (const f of CCTV_FEEDS) {
    const [x, y, z] = f.pos
    const yaw = Math.atan2(f.look[0] - x, f.look[2] - z)
    P.box(x, y, z, 0.12, 0.12, 0.3, '#eceff1', { ry: yaw, mat: 'satin' })
    P.cyl(x + Math.sin(yaw) * 0.17, y, z + Math.cos(yaw) * 0.17, 0.045, 0.06, '#111111', { rx: Math.PI / 2, ry: yaw, mat: 'gloss' })
    P.cctv.push({ x, y, z, type: 'bullet', label: f.label })
  }
  for (const [x, z] of [[5.5, 33.4], [-6, 13.3], [11, 13.3]]) P.sign(SIGN.videoprotection, x, 2.6, z - 0.15, Math.PI, 1.2, 0.3)

  // ---- EAS anti-theft pedestals ----
  const pedestal = (id, x, z) => {
    P.box(x, 0.04, z, 0.12, 0.08, 0.55, '#b0bec5', { mat: 'metal' })
    P.box(x, 0.85, z, 0.05, 1.6, 0.5, '#e3f4ff', { mat: 'glass' })
    P.solid(x, z, 0.15, 0.55)
    P.eas.push({ id, x, z })
  }
  for (const x of [2.6, 5.5, 8.4]) pedestal('facade', x, FACADE_Z - 0.6)
  pedestal('entrance', 11.75, HALLS.main.z1 - 0.4)
  P.sign(SIGN.eas, 5.5, 2.25, FACADE_Z - 0.62, Math.PI, 1.6, 0.4, { double: true })

  // ---- Turnstile housing (arms animated in Dynamic) ----
  P.box(TURNSTILE.hub, 0.5, TURNSTILE.z, 0.25, 1.0, 0.7, '#9aa5b1', { mat: 'metal' })
  P.box(TURNSTILE.hub, 1.02, TURNSTILE.z, 0.27, 0.04, 0.72, '#20c05c', { mat: 'emissive' })
  P.collide(TURNSTILE.x0, TURNSTILE.hub + 0.13, TURNSTILE.z - 0.35, TURNSTILE.z + 0.35)

  // ---- Fire safety ----
  const extinguisher = (x, z, ry) => {
    const fx = Math.sin(ry) * 0.14
    const fz = Math.cos(ry) * 0.14
    P.cyl(x + fx, 0.55, z + fz, 0.085, 0.55, '#d32f2f', { mat: 'gloss' })
    P.cyl(x + fx, 0.86, z + fz, 0.03, 0.08, '#212121')
    P.sign(SIGN.extincteur, x + fx * 0.4, 1.55, z + fz * 0.4, ry, 0.72, 0.18)
  }
  const ext = [
    [-19.3, -10, Math.PI / 2], [17.4, -10, -Math.PI / 2], [17.4, 8, -Math.PI / 2], [-19.3, -20, Math.PI / 2],
    [-45.8, -15, Math.PI / 2], [-45.8, 5, Math.PI / 2], [-19.7, -15, -Math.PI / 2], [-30, 13.3, Math.PI],
    [-19.3, 30, Math.PI / 2], [17.4, 30, -Math.PI / 2], [-45.8, -45, Math.PI / 2], [17.4, -45, -Math.PI / 2], [-10, -34.2, Math.PI],
  ]
  for (const [x, z, ry] of ext) extinguisher(x, z, ry)
  // Smoke detectors (ceiling grid)
  const halls = Object.values(HALLS)
  for (const h of halls) {
    for (let x = h.x0 + 3.5; x < h.x1; x += 7) for (let z = h.z0 + 3.5; z < h.z1; z += 7) {
      P.cyl(x, 5.97, z, 0.07, 0.04, '#fafafa', { mat: 'satin' })
      P.cyl(x, 5.945, z, 0.012, 0.01, '#e53935', { mat: 'emissive' })
    }
  }
  // Manual call points + strobe/sounders near exits
  const callPoint = (id, x, z, ry) => {
    P.box(x + Math.sin(ry) * 0.04, 1.4, z + Math.cos(ry) * 0.04, 0.14, 0.14, 0.06, '#d32f2f', { ry, mat: 'gloss' })
    P.box(x + Math.sin(ry) * 0.075, 1.4, z + Math.cos(ry) * 0.075, 0.09, 0.09, 0.01, '#fafafa', { ry })
    P.sign(SIGN.alarme, x + Math.sin(ry) * 0.03, 1.7, z + Math.cos(ry) * 0.03, ry, 0.8, 0.2)
    P.hotspot('firepoint', id, 'Déclencheur manuel d’alarme incendie', x + Math.sin(ry) * 0.1, 1.4, z + Math.cos(ry) * 0.1, 0.3, 0.3, 0.3)
    P.strobes.push({ x: x + Math.sin(ry) * 0.05, y: 2.4, z: z + Math.cos(ry) * 0.05 })
  }
  callPoint('cp-west', -34.6, 13.3, Math.PI)
  callPoint('cp-gallery', 17.4, 23.4, -Math.PI / 2)
  callPoint('cp-boh', 17.4, -32, -Math.PI / 2)
  callPoint('cp-main', -19.3, 1.2, Math.PI / 2)
  callPoint('cp-facade', 9.3, 33.7, Math.PI)
  for (const [x, z] of [[0, -26.4], [-32, -26.4], [0, 13.3], [-30, 13.3], [5.5, 33.6]]) P.strobes.push({ x, y: 4.8, z })
  // Exit signs over the main passages and doors
  P.sign(SIGN.exit, 5.5, 3.9, FACADE_Z - 0.25, Math.PI, 1.6, 0.4)
  P.sign(SIGN.exit, -19.35, 3.0, 5.5, Math.PI / 2, 1.4, 0.35)
  P.sign(SIGN.exit, 16.25, 2.95, HALLS.main.z0 + 0.25, 0, 1.3, 0.33)
  for (const [x, z, ry] of [[0, 13.35, Math.PI], [-12, -34.1, Math.PI]]) P.sign(SIGN.nofumer, x, 2.4, z, ry, 1.0, 0.25)
  P.sign(SIGN.evacuation, -19.3, 1.6, 9.8, Math.PI / 2, 1.0, 0.25)
  P.sign(SIGN.evacuation, 17.4, 1.6, 31.5, -Math.PI / 2, 1.0, 0.25)
  // First aid kit in the security post
  P.box(17.45, 1.5, 17.2, 0.1, 0.35, 0.45, '#2e7d32', { mat: 'gloss' })
}
