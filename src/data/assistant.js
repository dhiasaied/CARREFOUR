// "Carla", the virtual assistant. A deterministic, on-device intent engine —
// no data leaves the browser. A production version would route free-form
// questions to an LLM on the server with this catalogue as grounding.
import { CATEGORIES, DEPARTMENTS, PRODUCTS, unitPriceLabel } from './catalog'
import { SERVICES, SERVICE_LIST } from './services'
import { COUPONS } from './loyalty'
import { departmentSigns } from '../world/layout'
import { sim, clockLabel } from '../world/sim'
import { eur } from '../utils/money'

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
const STOP = new Set(['ou', 'est', 'sont', 'le', 'la', 'les', 'de', 'des', 'du', 'un', 'une', 'je', 'trouve', 'trouver', 'cherche', 'il', 'y', 'a', 'quel', 'quelle', 'prix', 'en', 'stock', 'rayon', 'avez', 'vous', 'combien', 'coute', 'pour', 'mon', 'ma', 'mes', 'au', 'aux', 'et', 'svp', 'stp', 'merci', 'bonjour', 'puis'])

function tokens(q) {
  return norm(q).split(' ').filter((t) => t.length > 2 && !STOP.has(t)).map((t) => t.replace(/s$/, ''))
}

function deptSpot(id) {
  const s = departmentSigns().find((x) => x.dept === id)
  if (!s) return null
  const ry = s.rotY || 0
  const nx = s.single ? Math.sin(ry) : 0
  const nz = s.single ? Math.cos(ry) : 1
  return { x: s.x + nx * 2.5, z: s.z + nz * 2.5, yaw: Math.atan2(nx, nz), label: `Rayon ${CATEGORIES[id].number} · ${CATEGORIES[id].label}` }
}

export function findProducts(q, limit = 6) {
  const t = tokens(q)
  if (!t.length) return []
  return PRODUCTS.map((p) => {
    const hay = norm(`${p.name} ${p.brand} ${CATEGORIES[p.cat].label}`)
    const score = t.reduce((s, w) => s + (hay.includes(w) ? (norm(p.name).includes(w) ? 3 : 1) : 0), 0)
    return { p, score }
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.p)
}

function findDept(q) {
  const t = tokens(q)
  let best = null
  let bs = 0
  for (const d of DEPARTMENTS) {
    const hay = norm(`${d.label} ${d.sub}`)
    const s = t.reduce((a, w) => a + (hay.includes(w) ? 1 : 0), 0)
    if (s > bs) { bs = s; best = d }
  }
  return best
}

function findService(q) {
  const t = tokens(q)
  let best = null
  let bs = 0
  for (const s of SERVICE_LIST) {
    const hay = norm(`${s.label} ${s.desc}`)
    const sc = t.reduce((a, w) => a + (hay.includes(w) ? 1 : 0), 0) + (norm(q).includes(norm(s.label.split(' ')[0])) ? 2 : 0)
    if (sc > bs) { bs = sc; best = s }
  }
  return bs >= 1 ? best : null
}

const go = (spot) => (spot ? [{ label: 'Me guider', type: 'guide', spot }, { label: 'Me téléporter', type: 'teleport', spot }] : [])

export function answer(question, ctx = {}) {
  const q = norm(question)
  if (!q) return { text: 'Posez-moi une question : « Où sont les pâtes ? », « Horaires de la pharmacie », « Mes points fidélité »…' }
  if (/^(bonjour|salut|hello|coucou|bonsoir)/.test(q)) return { text: 'Bonjour ! Je suis Carla, votre assistante Carrefour. Je peux trouver un produit, un rayon ou un service, vous guider, vérifier un prix ou vos avantages fidélité.' }
  if (/(horaire|heure|ouvert|ferme|fermeture|ouverture)/.test(q)) {
    const s = findService(question)
    if (s && !/magasin/.test(q)) return { text: `${s.label} : ${s.hours}.`, actions: go({ x: s.spot[0], z: s.spot[1], yaw: s.spot[2], label: s.label }) }
    return { text: `Le magasin est ouvert du lundi au samedi de 8h30 à 21h00 et le dimanche de 9h00 à 13h00. Il est ${clockLabel()} : le magasin est actuellement ${sim.open ? 'ouvert' : 'fermé'}. Drive 9h–20h30, station-service 24h/24.` }
  }
  if (/(point|fidelite|cagnotte|carte carrefour|avantage)/.test(q)) return { text: `Votre carte fidélité n° ${ctx.card || '—'} : ${ctx.points ?? 0} points et ${eur(ctx.cagnotte ?? 0)} sur votre cagnotte. Vous gagnez 1 point par euro et 5 % reversés sur la cagnotte.`, actions: [{ label: 'Ouvrir ma carte', type: 'app', tab: 'home' }] }
  if (/(promo|reduction|coupon|bon plan|offre|soldes)/.test(q)) {
    const promos = PRODUCTS.filter((p) => p.promo).slice(0, 5).map((p) => `${p.name} (${eur(p.price)})`)
    return { text: `Cette semaine : ${promos.join(', ')}… Et ${COUPONS.filter((c) => !c.hidden).length} coupons à activer dans l’app.`, actions: [{ label: 'Voir mes coupons', type: 'app', tab: 'coupons' }, ...go(deptSpot('promotions'))] }
  }
  if (/(payer|paiement|carte bancaire|paypal|bbva|visa|mastercard|cheque|especes)/.test(q)) return { text: 'Paiements acceptés : CartVisa, Mastercard, PayPal et BBVA, en caisse automatique (1–8), en caisse traditionnelle (9–13) ou directement dans l’app avec Scan & Go.', actions: [{ label: 'Activer Scan & Go', type: 'app', tab: 'scango' }] }
  if (/(incendie|evacuation|secours|urgence|feu)/.test(q)) return { text: 'En cas d’alarme incendie, suivez les panneaux verts « Sortie de secours » et rejoignez le point de rassemblement sur le parking (en face de l’entrée). Les agents de sécurité vous guident.', actions: go({ x: -10, z: 47.5, yaw: 0, label: 'Point de rassemblement' }) }
  if (/(antivol|portique|alarme|sonne)/.test(q)) return { text: 'Les articles de valeur (high-tech, bijoux, alcools…) portent une étiquette antivol désactivée lors du paiement. Si un portique sonne, présentez-vous à l’accueil avec votre ticket.' }
  if (/(livr|drive|click|retrait|commande)/.test(q)) {
    const s = /livr/.test(q) ? SERVICES.livraison : /click/.test(q) ? SERVICES.clickcollect : SERVICES.drive
    return { text: `${s.label} — ${s.desc} (${s.hours}). Vous pouvez transformer votre caddie en commande depuis le comptoir.`, actions: go({ x: s.spot[0], z: s.spot[1], yaw: s.spot[2], label: s.label }) }
  }
  // Products
  const prods = findProducts(question)
  const wantsPrice = /(prix|coute|combien|tarif)/.test(q)
  const wantsStock = /(stock|disponible|reste|rupture)/.test(q)
  if (prods.length && (prods.length === 1 || wantsPrice || wantsStock || !findService(question))) {
    const p = prods[0]
    const d = CATEGORIES[p.cat]
    const st = sim.stock[p.index]
    const stockTxt = st === 0 ? 'en rupture (réassort robotisé en cours)' : st < 5 ? `plus que ${st} en rayon` : 'en stock'
    const spot = ctx.productSpot?.(p.index)
    const more = prods.length > 1 ? ` Autres résultats : ${prods.slice(1, 4).map((x) => x.name).join(', ')}.` : ''
    return {
      text: `${p.name} (${p.brand}) : ${eur(p.price)}${p.unit === 'kg' ? ' le kg' : ''} — ${unitPriceLabel(p)}. Rayon ${d.number} « ${d.label} », ${stockTxt}.${p.antivol ? ' Article protégé par antivol.' : ''}${more}`,
      actions: [...go(spot ? { ...spot, label: p.name } : deptSpot(p.cat)), { label: 'Fiche produit', type: 'product', id: p.id }],
      products: prods,
    }
  }
  const s = findService(question)
  if (s) return { text: `${s.label} — ${s.desc} Horaires : ${s.hours}.`, actions: go({ x: s.spot[0], z: s.spot[1], yaw: s.spot[2], label: s.label }) }
  const d = findDept(question)
  if (d) return { text: `Le rayon ${d.number} « ${d.label} » (${d.sub}).`, actions: go(deptSpot(d.id)) }
  if (/(toilette|wc)/.test(q)) return { text: 'Les toilettes et l’espace bébé sont dans la galerie, à côté du poste de sécurité.', actions: go({ x: 12.2, z: 19.8, yaw: -Math.PI / 2, label: 'Toilettes' }) }
  return { text: 'Je n’ai pas bien compris. Essayez : « Où est le rayon bio ? », « Prix du Comté », « Horaires du Drive », « Mes coupons ».' }
}

export const SUGGESTIONS = ['Où sont les pâtes ?', 'Prix du Comté', 'Horaires de la pharmacie', 'Mes points fidélité', 'Promotions de la semaine', 'Où est le Drive ?', 'Que faire en cas d’incendie ?']
