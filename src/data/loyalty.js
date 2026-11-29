// Carrefour loyalty programme (simulated): coupons, cagnotte, recommendations, reviews.
import { CATEGORIES, PRODUCTS, PRODUCTS_BY_ID } from './catalog'

export const COUPONS = [
  { id: 'bio10', title: '−10 % sur le rayon Bio', desc: 'Sur tous les produits Bio & Naturels', percent: 10, cats: ['bio'], icon: 'Sprout' },
  { id: 'surgeles20', title: '−20 % sur les surgelés', desc: 'Pizzas, légumes, poissons et glaces', percent: 20, cats: ['surgeles'], icon: 'Snowflake' },
  { id: 'bebe5', title: '5 € offerts au rayon Bébé', desc: 'Dès 30 € d’achats Bébé & Puériculture', amount: 5, cats: ['bebe', 'puericulture'], min: 30, icon: 'Baby' },
  { id: 'hightech15', title: '−15 % High-Tech', desc: 'Électronique, téléphonie, TV (remise max. 50 €)', percent: 15, cats: ['electronique', 'telephonie', 'tv'], max: 50, icon: 'Smartphone' },
  { id: 'fidelite5', title: '5 € dès 50 € d’achats', desc: 'Valable sur tout le magasin', amount: 5, min: 50, icon: 'CreditCard' },
  { id: 'frais2', title: '2 € sur la boucherie', desc: 'Dès 15 € en boucherie traditionnelle ou libre-service', amount: 2, cats: ['boucherie', 'boucherie_trad'], min: 15, icon: 'Drumstick' },
  { id: 'degustation', title: '−1 € sur le Comté AOP', desc: 'Offert lors de la dégustation', amount: 1, products: ['comte'], icon: 'ChefHat', hidden: true },
  { id: 'roue2', title: '2 € dès 20 €', desc: 'Gagné au jeu-concours', amount: 2, min: 20, icon: 'FerrisWheel', hidden: true },
  { id: 'roue10', title: '−10 % Fruits & Légumes', desc: 'Gagné au jeu-concours', percent: 10, cats: ['fruits'], icon: 'FerrisWheel', hidden: true },
  { id: 'roue20', title: '−20 % sur un rayon frais', desc: 'Gagné au jeu-concours (charcuterie, traiteur, rôtisserie)', percent: 20, cats: ['charcuterie', 'traiteur', 'rotisserie'], icon: 'FerrisWheel', hidden: true },
]
export const COUPON_BY_ID = Object.fromEntries(COUPONS.map((c) => [c.id, c]))

/** Discount lines for the active coupons on a priced cart. */
export function couponDiscounts(lines, activeIds) {
  const out = []
  for (const id of activeIds) {
    const c = COUPON_BY_ID[id]
    if (!c) continue
    const eligible = lines.filter((l) => {
      const p = PRODUCTS_BY_ID[l.id]
      if (c.products) return c.products.includes(l.id)
      if (c.cats) return c.cats.includes(p.cat)
      return true
    })
    const base = eligible.reduce((s, l) => s + l.total, 0)
    if (!base || (c.min && base < c.min)) continue
    let amount = c.percent ? (base * c.percent) / 100 : Math.min(c.amount, base)
    if (c.max) amount = Math.min(c.max, amount)
    amount = Math.round(amount * 100) / 100
    if (amount > 0) out.push({ id, label: c.title, icon: c.icon, amount, lines: eligible.map((l) => l.id) })
  }
  return out
}

// Complementary products ("souvent achetés ensemble")
const PAIRS = {
  spaghetti: ['sauce', 'comte'], penne: ['sauce'], chips: ['cola', 'cacahuetes'], cereales: ['lait'], cornflakes: ['lait'], cafe: ['sucre', 'croissants'],
  baguette: ['camembert', 'beurre', 'jambon'], steak: ['frites', 'pommesterre'], pouletroti: ['pommesterre', 'taboule'], tartiner: ['baguette'],
  couches: ['lingettes'], lessive: ['eponges'], tv55: ['barreson'], smartphone: ['cable'], laptop: ['souris'], pizza: ['cola'], bordeaux: ['comte', 'saucisson'],
  champagne: ['tarte'], tente: ['duvet', 'glaciere'], poussette: ['biberons'], saumon: ['citrons'], crevettes: ['citrons'], lavelinge: ['lessive'],
}

/** "IA" recommendations: co-purchase rules + affinity with the shopper's favourite departments + promotions. */
export function recommend(cart, history, n = 8) {
  const score = new Map()
  const bump = (id, v, why) => {
    if (!PRODUCTS_BY_ID[id] || cart[id]) return
    const cur = score.get(id) || { v: 0, why }
    cur.v += v
    score.set(id, cur)
  }
  for (const id of Object.keys(cart)) for (const o of PAIRS[id] || []) bump(o, 3, `Souvent acheté avec ${PRODUCTS_BY_ID[id].name}`)
  const catFreq = {}
  for (const r of history) for (const l of r.order.lines) catFreq[PRODUCTS_BY_ID[l.id]?.cat] = (catFreq[PRODUCTS_BY_ID[l.id]?.cat] || 0) + l.qty
  for (const id of Object.keys(cart)) catFreq[PRODUCTS_BY_ID[id].cat] = (catFreq[PRODUCTS_BY_ID[id].cat] || 0) + 1
  const favs = Object.entries(catFreq).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => c)
  for (const p of PRODUCTS) {
    if (favs.includes(p.cat)) bump(p.id, 1.2 + (p.promo ? 0.8 : 0), `Vous aimez le rayon ${CATEGORIES[p.cat].label}`)
    else if (p.promo) bump(p.id, 0.6, 'En promotion cette semaine')
  }
  return [...score.entries()].sort((a, b) => b[1].v - a[1].v).slice(0, n).map(([id, s]) => ({ product: PRODUCTS_BY_ID[id], why: s.why }))
}

/** Personalised promotions: coupons matching the shopper's habits first. */
export function personalCoupons(history, cart) {
  const cats = new Set([...history.flatMap((r) => r.order.lines.map((l) => PRODUCTS_BY_ID[l.id]?.cat)), ...Object.keys(cart).map((id) => PRODUCTS_BY_ID[id].cat)])
  return COUPONS.filter((c) => !c.hidden).map((c) => ({ ...c, forYou: !c.cats || c.cats.some((x) => cats.has(x)) })).sort((a, b) => Number(b.forYou) - Number(a.forYou))
}

const AUTHORS = ['Sophie L.', 'Karim B.', 'Julie M.', 'Thomas D.', 'Inès R.', 'Marc P.', 'Lina G.', 'Paul V.', 'Nadia H.', 'Hugo T.']
const FOOD = [
  [5, 'Excellent rapport qualité-prix, je rachète chaque semaine.'],
  [4, 'Très bon goût, conforme à mes attentes.'],
  [5, 'Produit frais et savoureux, toute la famille adore.'],
  [3, 'Correct, mais j’ai connu mieux.'],
  [4, 'Bonne qualité pour le prix, emballage pratique.'],
]
const GOODS = [
  [5, 'Solide et bien fini, je recommande.'],
  [4, 'Fait le travail, bon rapport qualité-prix.'],
  [4, 'Livré rapidement en Click & Collect, conforme à la description.'],
  [3, 'Correct pour un usage occasionnel.'],
  [5, 'Très satisfait de cet achat.'],
]
const FOOD_CATS = new Set(['fruits', 'boucherie', 'poissonnerie', 'laitiers', 'boulangerie', 'epicerie', 'snacks', 'boissons', 'surgeles', 'bebe', 'bio', 'local', 'monde', 'sansgluten', 'vrac', 'charcuterie', 'traiteur', 'rotisserie', 'boucherie_trad'])

/** Deterministic demonstration reviews (clearly labelled as such in the UI). */
export function seededReviews(p) {
  const pool = FOOD_CATS.has(p.cat) ? FOOD : GOODS
  const n = 2 + (p.index % 3)
  return Array.from({ length: n }, (_, k) => {
    const [rating, text] = pool[(p.index * 7 + k * 3) % pool.length]
    return { rating, text, author: AUTHORS[(p.index + k * 5) % AUTHORS.length], date: `${1 + ((p.index + k * 11) % 27)}/10/2026`, demo: true }
  })
}

export function ratingOf(reviews) {
  if (!reviews.length) return 0
  return reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
}
