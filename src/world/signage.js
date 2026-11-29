// Every painted sign in the store lives in one 2048×4096 atlas of 128 slots
// (512×128 each). Signs are declared once in SIGNS; SIGN[key] gives the slot.
import { DEPARTMENTS } from '../data/catalog'
import { drawCarrefourMark, fitFont } from './labels'
import { ICONS, drawIcon } from './canvasIcons'

const COLS = 4
const SW = 512
const SH = 128
const AW = 2048
const AH = 4096

const svc = (id, icon, title, sub, top, bot = top) => ({ key: 'svc:' + id, type: 'service', icon, title, sub, top, bot })
const room = (id, title, sub) => ({ key: 'room:' + id, type: 'room', title, sub })
const banner = (key, title, sub, top, bot, color = '#ffffff', subColor = '#ffffff', size = 104) => ({ key, type: 'banner', title, sub, top, bot, color, subColor, size })

export const SIGNS = [
  ...DEPARTMENTS.map((d) => ({ key: 'dept:' + d.id, type: 'dept', d })),
  banner('essentials', 'Everyday Essentials', 'L’essentiel du quotidien, au meilleur prix', '#ffffff', '#e9f0fb', '#0b3a7e', '#e30613'),
  banner('caisses', 'CAISSES AUTOMATIQUES', 'Scannez · Payez · C’est parti !', '#1a5bb5', '#0b3a7e'),
  banner('caissestrad', 'CAISSES', 'Nos hôtes et hôtesses vous accueillent', '#1a5bb5', '#0b3a7e'),
  banner('lowprices', 'LOW PRICES EVERY DAY', 'Prix bas tous les jours', '#ff2a2a', '#c4000b', '#ffe600'),
  { key: 'logo', type: 'logo' },
  { key: 'facade', type: 'facade' },
  { key: 'kiosk1', type: 'numbers', from: 1 },
  { key: 'kiosk2', type: 'numbers', from: 5 },
  { key: 'lanes1', type: 'numbers', from: 9 },
  { key: 'lanes2', type: 'numbers', from: 13 },
  banner('welcome', 'Bienvenue chez Carrefour', 'Prenez un caddie · Bonnes courses !', '#ffffff', '#f4f6fa', '#0b3a7e', '#e30613', 84),
  banner('entree', 'ENTRÉE', 'Bienvenue', '#1a5bb5', '#0b3a7e'),
  banner('sortie', 'SORTIE', 'Merci de votre visite', '#1a5bb5', '#0b3a7e'),
  banner('galerie', 'GALERIE MARCHANDE', 'Services · Restauration · Pharmacie', '#ffffff', '#eef2f8', '#0b3a7e', '#e30613'),
  banner('hallmaison', 'MAISON · HIGH-TECH · LOISIRS', 'Électroménager · TV · Sport · Marché frais', '#1a5bb5', '#0b3a7e'),
  // Services
  svc('accueil', 'ConciergeBell', 'Accueil & Service Client', 'Retours · Fidélité · Renseignements', '#e30613', '#b0000d'),
  svc('info', 'Info', 'Point Information', 'Plan · Recherche produit', '#0b4ea2', '#0b3a7e'),
  svc('drive', 'Car', 'Carrefour Drive', 'Commandez en ligne, retirez en 5 min', '#0b4ea2', '#0b3a7e'),
  svc('clickcollect', 'ShoppingBag', 'Click & Collect', 'Retrait de vos commandes', '#0b4ea2', '#0b3a7e'),
  svc('livraison', 'Truck', 'Livraison à domicile', 'Vos courses livrées chez vous', '#0b4ea2', '#0b3a7e'),
  svc('colis', 'Package', 'Retrait de colis', 'Consignes automatiques 24/7', '#5d4037', '#3e2723'),
  svc('banque', 'Landmark', 'Banque & Assurance', 'Carrefour Banque · Assurances', '#00695c', '#004d40'),
  svc('voyages', 'Plane', 'Agence de Voyages', 'Séjours · Vols · Week-ends', '#0277bd', '#01579b'),
  svc('billetterie', 'Ticket', 'Billetterie & Spectacles', 'Concerts · Sport · Parcs', '#6a1b9a', '#4a148c'),
  svc('photomaton', 'Camera', 'Photomaton & Impression', 'Photos d’identité · Tirages', '#37474f', '#263238'),
  svc('cles', 'KeyRound', 'Reproduction de clés', 'Clés · Badges · Cordonnerie', '#6d4c41', '#4e342e'),
  svc('location', 'CarFront', 'Location de véhicules', 'Voitures · Utilitaires', '#0b4ea2', '#0b3a7e'),
  svc('station', 'Fuel', 'Station-Service', 'Carburants · Lavage · Recharge', '#e30613', '#b0000d'),
  svc('cafeteria', 'UtensilsCrossed', 'Cafétéria & Restaurant', 'Cuisine maison · Menus du jour', '#ef6c00', '#e65100'),
  svc('sandwicherie', 'Sandwich', 'Sandwicherie', 'Sandwichs · Salades · Boissons', '#f9a825', '#f57f17'),
  svc('toilettes', 'Toilet', 'Toilettes & Espace Bébé', 'Accès PMR · Table à langer', '#455a64', '#37474f'),
  svc('ev', 'PlugZap', 'Bornes de recharge', 'Recharge électrique 22–150 kW', '#2e7d32', '#1b5e20'),
  svc('securite', 'ShieldCheck', 'Poste de sécurité', 'Vidéoprotection · Premiers secours', '#212121', '#000000'),
  svc('parking', 'SquareParking', 'Parking clients', 'Gratuit · 3 h · Places PMR & familles', '#0b4ea2', '#0b3a7e'),
  svc('rassemblement', 'Users', 'Point de rassemblement', 'En cas d’évacuation', '#2e7d32', '#1b5e20'),
  // Safety
  { key: 'exit', type: 'exit' },
  { key: 'extincteur', type: 'safety', title: 'EXTINCTEUR', bg: '#d32f2f', icon: 'FireExtinguisher' },
  { key: 'alarme', type: 'safety', title: 'ALARME INCENDIE', bg: '#d32f2f', icon: 'BellRing' },
  { key: 'nofumer', type: 'safety', title: 'DÉFENSE DE FUMER', bg: '#ffffff', fg: '#d32f2f', icon: 'CigaretteOff' },
  { key: 'videoprotection', type: 'safety', title: 'SITE SOUS VIDÉOPROTECTION', bg: '#ffd600', fg: '#111111', icon: 'Cctv' },
  { key: 'personnel', type: 'safety', title: 'ACCÈS RÉSERVÉ AU PERSONNEL', bg: '#1565c0', icon: 'Ban' },
  { key: 'eas', type: 'safety', title: 'PORTIQUES ANTIVOL', bg: '#263238', icon: 'Radar' },
  { key: 'evacuation', type: 'safety', title: 'PLAN D’ÉVACUATION', bg: '#00a651', icon: 'Map' },
  // Back of house
  room('entrepot', 'ENTREPÔT', 'Zone de stockage · Palettes'),
  room('quai', 'QUAI DE LIVRAISON', 'Réception marchandises'),
  room('froid', 'CHAMBRES FROIDES', 'Positif +2 °C · Négatif −22 °C'),
  room('recyclage', 'ESPACE RECYCLAGE', 'Carton · Plastique · Biodéchets'),
  room('direction', 'BUREAU DE DIRECTION', 'Direction du magasin'),
  room('repos', 'SALLE DE REPOS', 'Espace collaborateurs'),
  room('vestiaires', 'VESTIAIRES', 'Hommes · Femmes'),
  room('reunion', 'SALLE DE RÉUNION', 'Réservation sur l’intranet'),
  room('admin', 'BUREAUX ADMINISTRATIFS', 'Comptabilité · RH'),
  room('stocks', 'GESTION DES STOCKS', 'Pilotage · Commandes'),
  room('informatique', 'SALLE INFORMATIQUE', 'Serveurs · Réseau'),
  room('montecharge', 'MONTE-CHARGE', 'Charge max. 2 000 kg'),
  room('ascenseur', 'ASCENSEUR · PARKING −1', 'Escalators ↓ Parking couvert'),
  room('robots', 'ROBOTS', 'Station de recharge'),
  // Commercial animations & seasons
  banner('noel', 'JOYEUX NOËL', 'Les fêtes moins chères chez Carrefour', '#c62828', '#8e0000', '#ffffff', '#ffd54f'),
  banner('ramadan', 'RAMADAN MOUBARAK', 'Dattes · Pâtisseries · Épices du monde', '#004d40', '#00251a', '#ffd54f', '#ffffff'),
  banner('blackfriday', 'BLACK FRIDAY', 'Jusqu’à −40 % sur le High-Tech', '#111111', '#000000', '#ffd600', '#ffffff'),
  banner('soldes', 'SOLDES', 'Jusqu’à −50 % · Démarque inconnue', '#e30613', '#9a0007', '#ffffff', '#ffe600'),
  banner('concours', 'GRAND JEU-CONCOURS', 'Tournez la roue · Gagnez des bons', '#7b1fa2', '#4a148c', '#ffeb3b', '#ffffff'),
  banner('degustation', 'DÉGUSTATION', 'Goûtez nos produits du moment', '#2e7d32', '#1b5e20'),
  banner('demo', 'DÉMONSTRATION CULINAIRE', 'Recette du jour avec notre chef', '#ef6c00', '#e65100'),
  banner('enfants', 'ESPACE ENFANTS', 'Animations · Maquillage · Jeux', '#00acc1', '#00838f'),
  { key: 'fuel', type: 'fuel' },
  banner('ev2', 'RECHARGE ÉLECTRIQUE', 'Bornes 22 kW · 150 kW', '#2e7d32', '#1b5e20'),
  banner('velos', 'VÉLOS · MOTOS', 'Stationnement deux-roues', '#0b4ea2', '#0b3a7e'),
  banner('drivecanopy', 'CARREFOUR DRIVE', 'Retrait en 5 minutes · Bornes 1 à 6', '#e30613', '#b0000d'),
  banner('livraisoncamions', 'LIVRAISONS', 'Accès poids lourds · Quais 1 à 3', '#ffd600', '#f9a825', '#111111', '#111111'),
  banner('scango', 'SCAN & GO', 'Scannez avec l’app, payez sans attendre', '#00897b', '#00695c'),
]
export const SIGN = Object.fromEntries(SIGNS.map((s, i) => [s.key, i]))
if (SIGNS.length > 128) throw new Error('Sign atlas overflow')

export function signRect(slot, sub = 0, subCount = 1) {
  const col = slot % COLS
  const row = Math.floor(slot / COLS)
  const w = SW / subCount
  const x = col * SW + sub * w
  const y = row * SH
  return [(x + 2) / AW, 1 - (y + SH - 2) / AH, (w - 4) / AW, (SH - 4) / AH]
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

// Painters work in a 1024×256 design space, scaled into each 512×128 slot.
const W = 1024
const H = 256

function grad(ctx, top, bot) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, top)
  g.addColorStop(1, bot)
  return g
}

const PAINT = {
  dept(ctx, { d }) {
    const promo = d.id === 'promotions'
    ctx.fillStyle = grad(ctx, promo ? '#ff2a2a' : '#1a5bb5', promo ? '#c4000b' : '#0b3a7e')
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath(); ctx.arc(128, H / 2, 96, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = promo ? '#c4000b' : '#0b3a7e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.font = `900 ${d.number > 9 ? 104 : 120}px Arial`
    ctx.fillText(String(d.number), 128, H / 2 + 6)
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'
    const s = fitFont(ctx, d.label, W - 280, 74, 900)
    ctx.font = `900 ${s}px Arial`
    ctx.fillText(d.label, 250, 100)
    ctx.fillStyle = '#cfe0ff'
    fitFont(ctx, d.sub, W - 280, 40, 600)
    ctx.fillText(d.sub, 250, 178)
    ctx.fillStyle = promo ? '#ffd400' : '#e30613'; ctx.fillRect(0, H - 14, W, 14)
  },
  banner(ctx, b) {
    ctx.fillStyle = grad(ctx, b.top, b.bot); ctx.fillRect(0, 0, W, H)
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillStyle = b.color
    const s = fitFont(ctx, b.title, W - 80, b.size, 900)
    ctx.font = `900 ${s}px Arial`
    ctx.fillText(b.title, W / 2, b.sub ? 100 : H / 2)
    if (b.sub) {
      ctx.fillStyle = b.subColor
      fitFont(ctx, b.sub, W - 80, 46, 700)
      ctx.fillText(b.sub, W / 2, 190)
    }
  },
  logo(ctx) {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H)
    drawCarrefourMark(ctx, 40, 28, 200)
    ctx.fillStyle = '#0b3a7e'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    ctx.font = '900 150px Arial'
    ctx.fillText('Carrefour', 260, H / 2 + 6)
  },
  facade(ctx) {
    ctx.fillStyle = '#0b3a7e'; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#ffffff'; roundRect(ctx, 30, 24, 208, 208, 40); ctx.fill()
    drawCarrefourMark(ctx, 34, 28, 200)
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    ctx.font = '900 150px Arial'
    ctx.fillText('Carrefour', 270, H / 2 + 6)
  },
  numbers(ctx, { from }) {
    for (let n = 0; n < 4; n++) {
      const sx = n * 256
      ctx.fillStyle = '#0b3a7e'; ctx.fillRect(sx, 0, 256, 256)
      ctx.fillStyle = '#ffffff'; roundRect(ctx, sx + 28, 28, 200, 200, 30); ctx.fill()
      ctx.fillStyle = '#0b3a7e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.font = `900 ${from + n > 9 ? 120 : 150}px Arial`
      ctx.fillText(String(from + n), sx + 128, 136)
    }
  },
  service(ctx, s) {
    ctx.fillStyle = grad(ctx, s.top, s.bot); ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#ffffff'; roundRect(ctx, 28, 28, 200, 200, 36); ctx.fill()
    drawIcon(ctx, ICONS[s.icon], 58, 58, 140, s.top, 2.2)
    ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'
    const fs = fitFont(ctx, s.title, W - 290, 72, 900)
    ctx.font = `900 ${fs}px Arial`
    ctx.fillText(s.title, 260, 100)
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    fitFont(ctx, s.sub, W - 290, 40, 600)
    ctx.fillText(s.sub, 260, 178)
  },
  room(ctx, s) {
    ctx.fillStyle = '#37474f'; ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = '#ffd600'; ctx.fillRect(0, 0, 24, H)
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff'
    const fs = fitFont(ctx, s.title, W - 100, 92, 900)
    ctx.font = `900 ${fs}px Arial`
    ctx.fillText(s.title, 60, 100)
    ctx.fillStyle = '#cfd8dc'
    fitFont(ctx, s.sub, W - 100, 44, 600)
    ctx.fillText(s.sub, 60, 186)
  },
  exit(ctx) {
    ctx.fillStyle = '#00a651'; ctx.fillRect(0, 0, W, H)
    // door + running figure pictogram
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(40, 40, 130, 176)
    ctx.fillStyle = '#00a651'; ctx.fillRect(56, 56, 98, 160)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath(); ctx.arc(250, 70, 24, 0, Math.PI * 2); ctx.fill()
    ctx.lineWidth = 26; ctx.lineCap = 'round'; ctx.strokeStyle = '#ffffff'
    ctx.beginPath(); ctx.moveTo(240, 104); ctx.lineTo(220, 160); ctx.lineTo(180, 210); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(220, 160); ctx.lineTo(262, 210); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(185, 120); ctx.lineTo(240, 108); ctx.lineTo(282, 140); ctx.stroke()
    // arrow
    ctx.beginPath(); ctx.moveTo(320, 128); ctx.lineTo(400, 128); ctx.stroke()
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(420, 128); ctx.lineTo(380, 92); ctx.lineTo(380, 164); ctx.fill()
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
    const fs = fitFont(ctx, 'SORTIE DE SECOURS', W - 470, 84, 900)
    ctx.font = `900 ${fs}px Arial`
    ctx.fillText('SORTIE DE SECOURS', 450, 132)
  },
  safety(ctx, s) {
    ctx.fillStyle = s.bg; ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = s.fg || '#ffffff'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, W - 20, H - 20)
    ctx.textBaseline = 'middle'
    drawIcon(ctx, ICONS[s.icon], 64, 52, 152, s.fg || '#ffffff', 2.2)
    ctx.textAlign = 'left'; ctx.fillStyle = s.fg || '#ffffff'
    const fs = fitFont(ctx, s.title, W - 300, 76, 900)
    ctx.font = `900 ${fs}px Arial`
    ctx.fillText(s.title, 270, 132)
  },
  fuel(ctx) {
    ctx.fillStyle = '#0b3a7e'; ctx.fillRect(0, 0, W, H)
    const rows = [['SP95-E10', '1,789'], ['Gazole', '1,679'], ['E85', '0,879']]
    ctx.textBaseline = 'middle'
    rows.forEach(([n, v], i) => {
      ctx.fillStyle = '#ffffff'; ctx.font = '800 50px Arial'; ctx.textAlign = 'left'
      ctx.fillText(n, 40, 50 + i * 78)
      ctx.fillStyle = '#ffd600'; ctx.font = '900 64px "Courier New", monospace'; ctx.textAlign = 'right'
      ctx.fillText(v + ' €', W - 40, 52 + i * 78)
    })
  },
}

export function buildSignAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = AW
  canvas.height = AH
  const ctx = canvas.getContext('2d')
  SIGNS.forEach((s, i) => {
    ctx.save()
    ctx.translate((i % COLS) * SW, Math.floor(i / COLS) * SH)
    ctx.beginPath(); ctx.rect(0, 0, SW, SH); ctx.clip()
    ctx.scale(SW / W, SH / H)
    PAINT[s.type](ctx, s)
    ctx.restore()
  })
  return canvas
}

// ---- Ground markings for the car park: 16×16 cells of 128×64 ----
export const PARK_ICONS = { pmr: 240, family: 241, ev: 242, moto: 243, bike: 244, arrow: 245, drive: 246 }

export function parkRect(i) {
  const col = i % 16
  const row = Math.floor(i / 16)
  return [(col * 128 + 2) / 2048, 1 - (row * 64 + 62) / 1024, 124 / 2048, 60 / 1024]
}

export function buildParkingAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  const asphalt = '#3b3f45'
  for (let i = 0; i < 256; i++) {
    const x = (i % 16) * 128
    const y = Math.floor(i / 16) * 64
    ctx.fillStyle = asphalt
    ctx.fillRect(x, y, 128, 64)
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    if (i < 240) {
      ctx.fillStyle = '#e8e8e8'; ctx.font = '900 40px Arial'
      ctx.fillText(String(i + 1), x + 64, y + 34)
      continue
    }
    const icon = { 240: ['#1565c0', 'Accessibility'], 241: ['#2e7d32', 'Users'], 242: ['#2e7d32', 'Zap'], 243: [asphalt, 'Motorbike'], 244: [asphalt, 'Bike'], 245: [asphalt, 'ArrowUp'], 246: ['#e30613', 'Car'] }[i]
    if (!icon) continue
    ctx.fillStyle = icon[0]; ctx.fillRect(x + 4, y + 4, 120, 56)
    drawIcon(ctx, ICONS[icon[1]], x + 42, y + 10, 44, '#ffffff', 2.4)
  }
  return canvas
}

// ---- Digital signage: 6 ads of 1024×576 in a 2048×2048 atlas ----
export const ADS = 6
export function adOffset(i) {
  return [(i % 2) * 0.5, 1 - (Math.floor(i / 2) + 1) * (576 / 2048)]
}

export function buildAdAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const ctx = canvas.getContext('2d')
  const ads = [
    ['#111111', '#2b2b2b', 'BLACK FRIDAY', '−40 % sur le High-Tech', '#ffd600', 'Tv'],
    ['#0b4ea2', '#0b3a7e', 'Carte Carrefour', '10 % crédités sur votre cagnotte', '#ffffff', 'CreditCard'],
    ['#2e7d32', '#1b5e20', 'Nouveau : rayon Bio', '+ de 3 000 produits bio', '#ffffff', 'Sprout'],
    ['#e30613', '#9a0007', 'Drive gratuit', 'dès 50 € d’achats', '#ffffff', 'Car'],
    ['#00897b', '#00695c', 'Scan & Go', 'Scannez, payez, partez', '#ffffff', 'Smartphone'],
    ['#ef6c00', '#bf360c', 'Rôtisserie', 'Poulet fermier 8,90 €', '#ffffff', 'Drumstick'],
  ]
  ads.forEach(([top, bot, title, sub, fg, icon], i) => {
    const x = (i % 2) * 1024
    const y = Math.floor(i / 2) * 576
    const g = ctx.createLinearGradient(x, y, x + 1024, y + 576)
    g.addColorStop(0, top); g.addColorStop(1, bot)
    ctx.fillStyle = g; ctx.fillRect(x, y, 1024, 576)
    ctx.fillStyle = 'rgba(255,255,255,0.08)'
    for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.arc(x + 860 - k * 40, y + 120 + k * 60, 160 - k * 20, 0, Math.PI * 2); ctx.fill() }
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'
    drawIcon(ctx, ICONS[icon], x + 690, y + 150, 230, 'rgba(255,255,255,0.92)', 1.6)
    ctx.fillStyle = fg
    ctx.font = '900 92px Arial'; ctx.fillText(title, x + 60, y + 220)
    ctx.font = '700 46px Arial'; ctx.fillText(sub, x + 60, y + 330)
    ctx.fillStyle = '#ffffff'; roundRect(ctx, x + 60, y + 430, 260, 80, 16); ctx.fill()
    drawCarrefourMark(ctx, x + 66, y + 436, 68)
    ctx.fillStyle = '#0b3a7e'; ctx.font = '900 40px Arial'; ctx.fillText('Carrefour', x + 140, y + 472)
  })
  return canvas
}
