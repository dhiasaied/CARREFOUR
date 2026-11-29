import { PRODUCTS_BY_ID, vatOf } from '../data/catalog'
import { couponDiscounts } from '../data/loyalty'
import { priceLine } from '../biz/pricing'

const fmt = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

export const eur = (v) => fmt.format(v)
export const round2 = (v) => Math.round(v * 100) / 100
export const pct = (r) => `${String(+(r * 100).toFixed(1)).replace('.', ',')} %`
export const qtyLabel = (qty, unit) => (unit === 'kg' ? `${String(+qty.toFixed(3)).replace('.', ',')} kg` : String(qty))

/**
 * Turn the cart map into a priced order with French VAT breakdown (prices are TTC).
 * Coupons and the loyalty "cagnotte" reduce each VAT base pro rata, as on a real receipt.
 */
export function buildOrder(cart, { coupons = [], cagnotte = 0 } = {}) {
  const lines = Object.entries(cart)
    .filter(([id, q]) => q > 0 && PRODUCTS_BY_ID[id])
    .map(([id, qty]) => {
      const p = PRODUCTS_BY_ID[id]
      const pl = priceLine(id, qty)
      return { id, name: p.name, brand: p.brand, unit: p.unit, qty, unitPrice: pl.unitPrice, basePrice: pl.basePrice, total: pl.total, saving: pl.saving, promoId: pl.promoId, promoLabel: pl.promoLabel, vat: vatOf(p), antivol: p.antivol }
    })
  const subtotal = round2(lines.reduce((s, l) => s + l.total, 0))
  const discounts = couponDiscounts(lines, coupons)
  const discountTotal = round2(Math.min(subtotal, discounts.reduce((s, d) => s + d.amount, 0)))
  const cagnotteUsed = round2(Math.max(0, Math.min(cagnotte, subtotal - discountTotal)))
  const totalTTC = round2(subtotal - discountTotal - cagnotteUsed)
  const ratio = subtotal ? totalTTC / subtotal : 0
  const byRate = {}
  for (const l of lines) byRate[l.vat] = (byRate[l.vat] || 0) + l.total
  const vat = Object.entries(byRate)
    .map(([rate, ttc]) => {
      const r = Number(rate)
      const net = round2(ttc * ratio)
      const base = round2(net / (1 + r))
      return { rate: r, base, amount: round2(net - base), ttc: net }
    })
    .sort((a, b) => a.rate - b.rate)
  const totalHT = round2(vat.reduce((s, v) => s + v.base, 0))
  return {
    lines,
    subtotal,
    discounts,
    promoSavings: round2(lines.reduce((s, l) => s + (l.saving || 0), 0)),
    discountTotal,
    cagnotteUsed,
    vat,
    totalHT,
    totalVAT: round2(totalTTC - totalHT),
    totalTTC,
    amountCents: Math.round(totalTTC * 100),
    itemCount: lines.reduce((s, l) => s + (l.unit === 'kg' ? 1 : l.qty), 0),
    pointsEarned: Math.floor(totalTTC),
    currency: 'EUR',
  }
}
