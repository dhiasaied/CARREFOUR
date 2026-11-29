// Promotion engine: the single source of truth for shelf prices, cart lines,
// POS tickets, electronic shelf labels and shopper behaviour.
import { PRODUCTS_BY_ID } from '../data/catalog'
import { sim } from '../world/sim'
import { useBiz } from './store'

const round2 = (v) => Math.round(v * 100) / 100

export const PROMO_TYPES = {
  percent: 'Réduction en %',
  bogo: 'Offre X + Y offert',
  flash: 'Vente flash (horaire)',
  price: 'Prix barré (nouveau prix)',
  markdown: 'Démarque anti-gaspi',
}

export function isLive(pr, t = sim.time) {
  if (!pr.active) return false
  if (pr.type === 'flash') return t >= (pr.startH ?? 0) && t < (pr.endH ?? 24)
  return true
}

const applies = (pr, p) => pr.targets?.products?.includes(p.id) || pr.targets?.cats?.includes(p.cat)

/** The best live promotion for a product (or null). */
export function promoFor(p, promos = useBiz.getState().promotions) {
  let best = null
  let bestPrice = p.price
  for (const pr of promos) {
    if (!isLive(pr) || !applies(pr, p)) continue
    if (pr.type === 'bogo') {
      if (!best) best = pr
      continue
    }
    const price = pr.type === 'price' ? Math.min(p.price, pr.value) : round2(p.price * (1 - pr.value / 100))
    if (price < bestPrice) {
      best = pr
      bestPrice = price
    }
  }
  return best
}

export function promoLabel(pr) {
  if (!pr) return ''
  if (pr.type === 'bogo') return `${pr.x} + ${pr.y} offert`
  if (pr.type === 'price') return 'Prix choc'
  if (pr.type === 'flash') return `Flash −${pr.value} %`
  if (pr.type === 'markdown') return `Anti-gaspi −${pr.value} %`
  return `−${pr.value} %`
}

/** Unit shelf price (bogo keeps the unit price; the gift is applied per line). */
export function priceInfo(p, promos) {
  const pr = promoFor(p, promos)
  if (!pr) return { price: p.price, base: p.price, promo: null, label: '' }
  const price = pr.type === 'bogo' ? p.price : pr.type === 'price' ? Math.min(p.price, pr.value) : round2(p.price * (1 - pr.value / 100))
  return { price, base: p.price, promo: pr, label: promoLabel(pr) }
}

/** Price a cart line: unit price, total, savings and the promo that applied. */
export function priceLine(id, qty, promos) {
  const p = PRODUCTS_BY_ID[id]
  const info = priceInfo(p, promos)
  let total = round2(info.price * qty)
  if (info.promo?.type === 'bogo' && Number.isInteger(qty)) {
    const free = Math.floor(qty / (info.promo.x + info.promo.y)) * info.promo.y
    total = round2(p.price * (qty - free))
  }
  return { unitPrice: info.price, basePrice: p.price, total, saving: round2(p.price * qty - total), promoId: info.promo?.id || null, promoLabel: info.label }
}

/** Shopper attraction for a product (promotions draw the crowd). */
export function attraction(p) {
  const pr = promoFor(p)
  if (!pr) return 1
  return pr.type === 'flash' ? 6 : pr.type === 'markdown' ? 2.5 : 3.5
}

export function livePromos() {
  return useBiz.getState().promotions.filter((pr) => isLive(pr))
}
