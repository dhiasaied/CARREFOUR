// Gallery services, traditional checkouts, security post, vertical transport.
// Each service is a small built set + an interactive hotspot + a zone.
import { SIGN } from './signage'
import { ESCALATOR, HALLS } from './building'
import { chair, counterDesk, plant, screen, table } from './props'

// Traditional (staffed) checkout lanes 9–13, beside the self-checkouts.
export const LANES = [0.4, 2.6, 4.8, 7.0, 9.2].map((x, i) => ({ number: 9 + i, x, z0: 9.2, z1: 12.2 }))

export const SECURITY_POST = { x0: 14, x1: 17.6, z0: 14, z1: 17.6 }
// Live CCTV monitor wall inside the security post (4 live feeds + 2 status panels)
export const MONITORS = [0, 1, 2].flatMap((c) => [0, 1].map((r) => ({ x: 17.35, y: 1.55 + r * 0.5, z: 14.9 + c * 0.9, w: 0.82, h: 0.46, ry: -Math.PI / 2, feed: r * 3 + c })))

function boothSign(P, key, x, z, ry, w = 2.4) {
  P.sign(SIGN[key], x, 2.75, z, ry, w, w / 4, { double: false, frame: false })
}

function partition(P, x0, x1, z0, z1, color = '#e6e9ee', h = 2.6) {
  P.box((x0 + x1) / 2, h / 2, (z0 + z1) / 2, Math.max(0.08, x1 - x0), h, Math.max(0.08, z1 - z0), color, { mat: 'satin' })
  P.collide(x0 - 0.04, x1 + 0.04, z0 - 0.04, z1 + 0.04)
}

export function buildServices(P) {
  // ---- Traditional checkouts (main hall) ----
  for (const l of LANES) {
    const zc = (l.z0 + l.z1) / 2
    P.box(l.x, 0.45, zc, 0.7, 0.9, l.z1 - l.z0, '#e6e9ee', { mat: 'satin' })
    P.box(l.x, 0.91, zc - 0.4, 0.5, 0.02, 2.0, '#1d1f22', { mat: 'satin' }) // conveyor belt
    P.box(l.x, 0.93, l.z1 - 0.35, 0.55, 0.05, 0.45, '#2b3440', { mat: 'gloss' }) // scanner
    P.box(l.x + 0.08, 1.15, l.z1 - 0.8, 0.3, 0.22, 0.04, '#0b0f14', { mat: 'emissive', ry: -0.6 }) // customer display
    P.box(l.x + 0.65, 0.55, zc + 0.35, 0.55, 1.1, 1.3, '#0b4ea2', { mat: 'satin' }) // cashier booth
    P.box(l.x + 0.65, 1.12, zc + 0.35, 0.6, 0.05, 1.35, '#f5f5f5', { mat: 'gloss' })
    P.cyl(l.x - 0.25, 1.4, l.z0 + 0.15, 0.03, 2.8, '#9aa5b1', { mat: 'metal' })
    P.sign(SIGN.lanes1 + Math.floor((l.number - 9) / 4), l.x - 0.25, 2.55, l.z0 + 0.15, Math.PI, 0.36, 0.36, { sub: (l.number - 9) % 4, subCount: 4, double: true })
    P.collide(l.x - 0.36, l.x + 0.95, l.z0, l.z1)
    P.hotspot('lane', l.number, `Caisse n° ${l.number} — payer avec un(e) hôte(sse)`, l.x - 0.1, 1.0, l.z1 - 0.35, 0.8, 0.5, 0.8)
  }
  P.sign(SIGN.caissestrad, 4.8, 3.15, 8.6, 0, 4.2, 1.05, { double: true, frame: true })

  // ---- Point Information (walkway island) + interactive kiosks ----
  P.cyl(1.6, 0.55, 29.5, 0.9, 1.1, '#0b4ea2', { mat: 'satin' })
  P.cyl(1.6, 1.12, 29.5, 0.95, 0.05, '#f5f5f5', { mat: 'gloss' })
  P.solid(1.6, 29.5, 1.9, 1.9)
  P.cyl(1.6, 2.6, 29.5, 0.04, 2.0, '#9aa5b1', { mat: 'metal' })
  P.sign(SIGN['svc:info'], 1.6, 3.4, 29.5, 0, 2.2, 0.55, { double: true })
  P.hotspot('service', 'info', 'Point Information — rechercher un produit, un rayon', 1.6, 1.1, 29.5, 1.9, 1.2, 1.9)
  P.zone('info', 'Point Information', 0.4, 2.8, 28.3, 30.7)
  const borne = (id, x, z, ry) => {
    P.box(x, 0.6, z, 0.45, 1.2, 0.3, '#eceff1', { ry, mat: 'satin' })
    screen(P, x + Math.sin(ry) * 0.12, 1.45, z + Math.cos(ry) * 0.12, 0.42, 0.62, ry, '#1a5bb5')
    P.solid(x, z, 0.5, 0.4, ry)
    P.hotspot('borne', id, 'Borne interactive — plan, recherche, promos', x, 1.3, z, 0.6, 1.0, 0.6)
  }
  borne('b-gallery', 0.6, 32.6, Math.PI)
  borne('b-main', 10.4, 7.6, 0)
  borne('b-west', -21.2, 6.2, -Math.PI / 2)

  // ---- Accueil & Service Client ----
  counterDesk(P, 11.3, 20.6, 0.7, 3.2, 0, '#f5f5f5', '#e30613')
  partition(P, 12.4, 12.5, 19, 22.2, '#eef0f3', 2.4)
  boothSign(P, 'svc:accueil', 12.35, 20.6, -Math.PI / 2, 3.0)
  P.hotspot('service', 'accueil', 'Accueil & Service Client', 10.9, 1.1, 20.6, 0.9, 1.0, 3.2)
  P.zone('accueil', 'Accueil & Service Client', 9.6, 13, 19, 22.2)
  screen(P, 11.25, 1.25, 19.5, 0.35, 0.25, -Math.PI / 2)

  // ---- Poste de sécurité (glazed room) ----
  const S = SECURITY_POST
  P.box(S.x0, 1.4, (S.z0 + S.z1) / 2, 0.06, 2.8, S.z1 - S.z0, '#cfe8ff', { mat: 'glass' })
  P.box(S.x0, 2.85, (S.z0 + S.z1) / 2, 0.12, 0.1, S.z1 - S.z0, '#37474f', { mat: 'metal' })
  P.collide(S.x0 - 0.05, S.x0 + 0.05, S.z0, S.z1)
  partition(P, S.x0, S.x1, S.z1, S.z1 + 0.1, '#37474f', 2.9)
  counterDesk(P, 16.5, 15.8, 0.8, 2.6, 0, '#263238', '#37474f')
  boothSign(P, 'svc:securite', S.x0 - 0.06, 15.8, -Math.PI / 2, 2.6)
  P.hotspot('service', 'securite', 'Poste de sécurité — vidéoprotection', S.x0 - 0.2, 1.2, 15.8, 0.4, 1.6, 3.4)
  P.zone('securite', 'Poste de sécurité', S.x0, S.x1, S.z0, S.z1)

  // ---- Toilettes & Espace Bébé ----
  partition(P, 13.4, 13.5, 18, 21.5, '#d6dbe1', 2.8)
  for (const [z, label] of [[18.7, 'Hommes'], [19.8, 'Femmes'], [20.9, 'Espace bébé · PMR']]) {
    P.box(13.38, 1.05, z, 0.05, 2.1, 0.9, '#8d6e63', { mat: 'satin' })
    P.box(13.35, 1.05, z + 0.32, 0.03, 0.04, 0.12, '#c0c7cf', { mat: 'metal' })
    void label
  }
  boothSign(P, 'svc:toilettes', 13.35, 19.8, -Math.PI / 2, 2.6)
  P.hotspot('service', 'toilettes', 'Toilettes & Espace Bébé', 13.2, 1.2, 19.8, 0.4, 2.0, 3.4)
  P.zone('toilettes', 'Toilettes & Espace Bébé', 13.4, 17.6, 18, 21.5)

  // ---- Sandwicherie ----
  counterDesk(P, 15.6, 22.8, 3.6, 0.7, 0, '#f5f5f5', '#f9a825')
  P.box(15.6, 1.3, 22.8, 3.2, 0.45, 0.5, '#e3f4ff', { mat: 'glass' })
  for (let i = 0; i < 10; i++) P.box(14.2 + i * 0.3, 1.13, 22.75, 0.2, 0.06, 0.12, i % 2 ? '#ffcc80' : '#c5e1a5')
  partition(P, 13.8, 17.6, 21.6, 21.7, '#fff3e0', 2.6)
  boothSign(P, 'svc:sandwicherie', 15.6, 21.75, 0, 2.6)
  screen(P, 15.6, 2.0, 21.72, 1.4, 0.5, 0, '#f9a825')
  P.hotspot('service', 'sandwicherie', 'Sandwicherie — voir le menu', 15.6, 1.1, 22.4, 3.6, 1.0, 0.6)
  P.zone('sandwicherie', 'Sandwicherie', 13.8, 17.6, 21.6, 23.8)

  // ---- Cafétéria & Restaurant ----
  for (const [x, z] of [[10.8, 27.4], [12.6, 27.4], [10.8, 29.6], [12.6, 29.6], [10.8, 31.8], [12.6, 31.8], [14.6, 30.6], [14.6, 32.6]]) {
    table(P, x, z, 0.45, '#fafafa')
    chair(P, x - 0.62, z, Math.PI / 2, '#e30613')
    chair(P, x + 0.62, z, -Math.PI / 2, '#0b4ea2')
    P.solid(x, z, 1.7, 0.9)
  }
  counterDesk(P, 16.9, 28.6, 0.7, 3.4, 0, '#f5f5f5', '#ef6c00')
  for (let i = 0; i < 6; i++) P.box(16.85, 1.12, 27.2 + i * 0.5, 0.35, 0.05, 0.3, ['#ffcc80', '#a5d6a7', '#ef9a9a'][i % 3])
  screen(P, 17.4, 2.2, 28.6, 2.0, 0.7, -Math.PI / 2, '#ef6c00')
  P.sign(SIGN['svc:cafeteria'], 13.6, 3.3, 26.2, 0, 3.6, 0.9, { double: true, frame: true })
  P.hotspot('service', 'cafeteria', 'Cafétéria & Restaurant — menus du jour', 16.4, 1.1, 28.6, 0.6, 1.0, 3.4)
  P.zone('cafeteria', 'Cafétéria & Restaurant', 9.8, 17.6, 26.2, 34)
  plant(P, 9.9, 26.4)
  plant(P, 9.9, 33.3)

  // ---- West block, row A (z 18–22, facing the exit corridor) ----
  // Pharmacie & Parapharmacie (shelving comes from layout faces)
  counterDesk(P, -16.3, 19.5, 1.8, 0.7, 0, '#ffffff', '#2e7d32')
  P.box(-14.6, 2.6, 18.05, 0.06, 0.5, 0.5, '#20c05c', { mat: 'emissive' })
  P.box(-14.6, 2.6, 18.05, 0.06, 0.16, 0.5, '#20c05c', { mat: 'emissive' })
  P.box(-14.6, 2.6, 18.05, 0.06, 0.5, 0.16, '#20c05c', { mat: 'emissive', ry: 0 })
  partition(P, -14.5, -14.4, 19.2, 22.8, '#e8f5e9', 2.6)
  P.hotspot('service', 'pharmacie', 'Pharmacie & Parapharmacie — conseil', -16.3, 1.1, 19.2, 1.8, 1.0, 0.8)
  P.zone('pharmacie', 'Pharmacie & Parapharmacie', -19.5, -14.4, 18, 22.8, 41)
  const rowA = [
    ['banque', -14.0, -10.6, '#00695c'],
    ['voyages', -10.4, -7.2, '#0277bd'],
    ['billetterie', -7.0, -4.6, '#6a1b9a'],
  ]
  for (const [id, x0, x1, color] of rowA) {
    const xc = (x0 + x1) / 2
    partition(P, x0, x1, 22.3, 22.4, '#eef0f3')
    partition(P, x1 - 0.05, x1 + 0.05, 19.4, 22.4, '#eef0f3')
    counterDesk(P, xc, 19.8, x1 - x0 - 0.6, 0.65, 0, '#f5f5f5', color)
    chair(P, xc - 0.5, 19.1, Math.PI, '#455a64')
    chair(P, xc + 0.5, 19.1, Math.PI, '#455a64')
    screen(P, xc, 1.9, 22.24, Math.min(1.6, x1 - x0 - 0.8), 0.7, 0, color)
    boothSign(P, 'svc:' + id, xc, 22.2, 0, Math.min(2.6, x1 - x0))
    P.sign(SIGN['svc:' + id], xc, 2.95, 19.2, Math.PI, Math.min(2.4, x1 - x0 - 0.2), Math.min(2.4, x1 - x0 - 0.2) / 4)
    P.hotspot('service', id, null, xc, 1.1, 19.5, x1 - x0, 1.2, 1.0)
    P.zone(id, null, x0, x1, 18, 22.4)
  }
  // Bank ATM column (information only)
  P.box(-13.6, 0.85, 18.4, 0.6, 1.7, 0.5, '#455a64', { mat: 'satin' })
  screen(P, -13.6, 1.25, 18.66, 0.32, 0.24, 0, '#00695c')

  // ---- West block, row B (z 26.5–33.6, backing onto the facade) ----
  // Retrait de colis: automated lockers
  for (let c = 0; c < 6; c++) for (let r = 0; r < 5; r++) P.box(-19.05, 0.35 + r * 0.42, 27 + c * 0.42, 0.5, 0.4, 0.4, r === 2 && c === 2 ? '#263238' : '#795548', { mat: 'satin' })
  screen(P, -18.77, 1.19, 28.05, 0.3, 0.38, Math.PI / 2, '#5d4037')
  P.collide(-19.5, -18.75, 26.8, 29.6)
  P.sign(SIGN['svc:colis'], -18.0, 2.9, 26.5, Math.PI, 2.4, 0.6)
  P.hotspot('service', 'colis', 'Retrait de colis — consignes 24/7', -18.6, 1.2, 28.2, 0.8, 2.2, 2.8)
  P.zone('colis', 'Retrait de colis', -19.5, -16.6, 26.5, 30)
  // Click & Collect / Livraison à domicile counter with roll cages
  counterDesk(P, -14.2, 27.4, 3.0, 0.7, 0, '#f5f5f5', '#0b4ea2')
  for (const x of [-15.3, -14.4, -13.5]) {
    P.box(x, 0.85, 28.6, 0.7, 1.6, 0.6, '#9aa5b1', { mat: 'metal' })
    for (let k = 0; k < 3; k++) P.box(x, 0.3 + k * 0.5, 28.6, 0.6, 0.35, 0.5, k % 2 ? '#0b4ea2' : '#e30613')
  }
  P.collide(-15.7, -13.1, 28.25, 28.95)
  P.sign(SIGN['svc:clickcollect'], -15.0, 2.9, 26.95, Math.PI, 2.3, 0.58)
  P.sign(SIGN['svc:livraison'], -12.9, 2.9, 26.95, Math.PI, 2.3, 0.58)
  P.hotspot('service', 'clickcollect', 'Click & Collect — retirer / commander', -14.9, 1.1, 27.0, 1.5, 1.0, 0.6)
  P.hotspot('service', 'livraison', 'Livraison à domicile — se faire livrer', -13.4, 1.1, 27.0, 1.5, 1.0, 0.6)
  P.zone('clickcollect', 'Click & Collect · Livraison à domicile', -16.2, -12.4, 26.5, 30)
  // Photomaton
  P.box(-11.3, 1.1, 28.2, 1.2, 2.2, 1.6, '#37474f', { mat: 'satin' })
  P.box(-11.3, 1.05, 27.39, 0.7, 1.7, 0.02, '#e30613', { mat: 'satin' }) // curtain
  P.solid(-11.3, 28.2, 1.3, 1.7)
  P.sign(SIGN['svc:photomaton'], -11.3, 2.55, 27.38, Math.PI, 1.3, 0.33)
  P.hotspot('service', 'photomaton', 'Photomaton — prendre une photo', -11.3, 1.2, 27.3, 1.0, 2.0, 0.4)
  P.zone('photomaton', 'Photomaton & Impression photo', -12, -10.6, 26.5, 30)
  // Reproduction de clés
  counterDesk(P, -9.4, 27.4, 1.6, 0.6, 0, '#f5f5f5', '#6d4c41')
  P.box(-9.4, 1.6, 28.4, 1.6, 1.4, 0.05, '#8d6e63', { mat: 'satin' })
  for (let i = 0; i < 40; i++) P.box(-10.1 + (i % 10) * 0.16, 1.1 + Math.floor(i / 10) * 0.28, 28.36, 0.03, 0.09, 0.01, i % 3 ? '#d4af37' : '#c0c7cf', { mat: 'metal' })
  P.box(-9.0, 1.15, 27.4, 0.35, 0.25, 0.3, '#455a64', { mat: 'metal' }) // cutting machine
  P.sign(SIGN['svc:cles'], -9.4, 2.65, 26.95, Math.PI, 1.6, 0.4)
  P.hotspot('service', 'cles', 'Reproduction de clés', -9.4, 1.1, 27.1, 1.6, 1.0, 0.6)
  P.zone('cles', 'Reproduction de clés', -10.4, -8.4, 26.5, 30)
  // Location de véhicules
  counterDesk(P, -6.4, 27.4, 2.6, 0.65, 0, '#f5f5f5', '#0b4ea2')
  screen(P, -6.4, 1.9, 28.6, 1.8, 0.8, Math.PI, '#0b4ea2')
  P.sign(SIGN['svc:location'], -6.4, 2.9, 26.95, Math.PI, 2.4, 0.6)
  P.hotspot('service', 'location', 'Location de véhicules', -6.4, 1.1, 27.0, 2.6, 1.0, 0.6)
  P.zone('location', 'Location de véhicules', -8.2, -4.6, 26.5, 30)
  partition(P, -19.5, -4.6, 29.95, 30.05, '#eef0f3', 2.8)

  // ---- Escalators to the underground car park + lift ----
  const E = ESCALATOR
  for (const [x, dir] of [[E.x0 + 0.8, 1], [E.x1 - 0.8, -1]]) {
    // balustrades (glass) + handrails; the moving steps are animated in Dynamic
    for (const s of [-0.55, 0.55]) {
      P.box(x + s, -0.2, (E.z0 + E.z1) / 2, 0.05, 1.6, E.z1 - E.z0, '#cfe8ff', { mat: 'glass', rx: -Math.atan2(3, E.z1 - E.z0) * 0 })
      P.box(x + s, 0.95, (E.z0 + E.z1) / 2, 0.08, 0.06, E.z1 - E.z0 + 0.4, '#111111', { mat: 'gloss' })
    }
    void dir
  }
  P.box((E.x0 + E.x1) / 2, -1.6, (E.z0 + E.z1) / 2, E.x1 - E.x0, 3.2, E.z1 - E.z0, '#2b3036') // pit
  P.collide(E.x0, E.x1, E.z0 + 0.6, E.z1)
  P.box((E.x0 + E.x1) / 2, 0.55, E.z0 + 0.6, E.x1 - E.x0, 1.1, 0.04, '#cfe8ff', { mat: 'glass' })
  P.sign(SIGN['room:ascenseur'], (E.x0 + E.x1) / 2, 3.1, E.z0 - 0.1, Math.PI, 3.0, 0.75, { double: true, frame: true })
  P.hotspot('escalator', 'parking', 'Escalator — descendre au parking −1', (E.x0 + E.x1) / 2, 0.8, E.z0 + 0.3, E.x1 - E.x0, 1.4, 0.6)
  // glass lift shaft
  P.box(-2.6, 3, 27.6, 1.8, 6, 1.8, '#cfe8ff', { mat: 'glass' })
  for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) P.box(-2.6 + dx, 3, 27.6 + dz, 0.08, 6, 0.08, '#7a8591', { mat: 'metal' })
  P.box(-2.6, 1.2, 27.6, 1.5, 2.4, 1.5, '#9aa5b1', { mat: 'metal' }) // cabin
  P.solid(-2.6, 27.6, 1.9, 1.9)
  P.hotspot('elevator', 'lift', 'Ascenseur — choisir un niveau', -2.6, 1.2, 26.6, 1.6, 2.2, 0.3)
  P.zone('escalators', 'Escalators & Ascenseur', E.x0, E.x1 + 0.2, E.z0, 28.6)

  // ---- Gallery planters & benches ----
  for (const [x, z] of [[0.2, 17.4], [9.2, 17.4], [0.2, 33.2]]) plant(P, x, z, 1.1)
  for (const z of [23.5, 31.0]) {
    P.box(8.6, 0.42, z, 0.5, 0.06, 1.8, '#a1887f', { mat: 'satin' })
    P.box(8.6, 0.2, z, 0.4, 0.4, 0.1, '#7a8591', { mat: 'metal' })
    P.solid(8.6, z, 0.6, 1.9)
  }

  // ---- Digital ad screens (animated in Dynamic) ----
  P.ads.push(
    { x: -4.4, y: 2.0, z: 16.2, w: 1.6, h: 0.9, ry: Math.PI / 2, phase: 0 },
    { x: 9.45, y: 2.0, z: 24.4, w: 1.6, h: 0.9, ry: -Math.PI / 2, phase: 1 },
    { x: 4.8, y: 3.9, z: 13.35, w: 2.4, h: 1.35, ry: Math.PI, phase: 2 },
    { x: -10, y: 3.9, z: 13.35, w: 2.4, h: 1.35, ry: Math.PI, phase: 3 },
    { x: 0, y: 4.6, z: -26.4, w: 3.2, h: 1.8, ry: 0, phase: 4 },
    { x: -32.5, y: 4.3, z: 13.35, w: 3.2, h: 1.8, ry: Math.PI, phase: 5 },
    { x: 17.4, y: 3.8, z: -2, w: 3.2, h: 1.8, ry: -Math.PI / 2, phase: 0 },
  )
  P.zone('caisses', 'Caisses traditionnelles', -0.2, 9.8, 8.6, 13.5)
  P.zone('scos', 'Caisses automatiques', -16.6, -1.2, 9.5, 13.5)
  void HALLS
}
