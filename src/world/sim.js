// Store simulation state (mutable, outside React). The 3D scene writes to it
// every frame; dashboards and the app read snapshots a few times per second.
import { PRODUCTS } from '../data/catalog'
import { LANES } from './services'
import { KIOSKS } from './layout'

const N = PRODUCTS.length
const HOURS = 24
let seed = 99
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

// Popularity: everyday staples sell faster than TVs.
const popularity = PRODUCTS.map((p) => (p.price < 3 ? 1.6 : p.price < 10 ? 1.0 : p.price < 50 ? 0.45 : 0.12) * (0.6 + rnd() * 0.8))
const capacity = PRODUCTS.map((p) => Math.round((p.price > 100 ? 8 : p.price > 20 ? 18 : 40) * (0.7 + rnd() * 0.6)))

export const HEAT = { x0: -46, z0: -50, w: 64, h: 84, cell: 1 }

export const sim = {
  // clock (hours, 0–24) — day/night + opening hours
  time: 10.25,
  speed: 1, // sim minutes per real second
  paused: false,
  day: 1,
  open: true,
  // stock & sales
  capacity,
  // opening stock: most shelves well filled, a handful already running low
  stock: Int16Array.from(capacity, (c, i) => Math.max(1, Math.round(c * (i % 13 === 5 ? 0.1 : 0.45 + ((i * 37) % 50) / 100)))),
  popularity,
  hourlySales: Array.from({ length: N }, () => new Float32Array(HOURS)), // units per hour bucket (today)
  history: Array.from({ length: N }, (_, i) => Array.from({ length: 14 }, (_, d) => Math.round(popularity[i] * 18 * (0.75 + 0.5 * Math.abs(Math.sin(d * 1.3 + i))) * (d % 7 === 5 || d % 7 === 6 ? 1.35 : 1)))), // last 14 days
  revenue: 0,
  tickets: 0,
  itemsSold: 0,
  visitors: 0,
  // hidden instances for out-of-stock products are applied by the Stock manager
  ruptureVersion: 0,
  restockTasks: [], // { idx, status: 'queued'|'enroute'|'restocking'|'done', robot, createdAt }
  // checkouts
  lanesOpen: LANES.map((_, i) => i < 2),
  queues: { ...Object.fromEntries(LANES.map((l) => ['lane' + l.number, []])), ...Object.fromEntries(KIOSKS.map((k) => ['kiosk' + k.number, []])) },
  queueHistory: [],
  autoLanes: true,
  // customer flows
  heat: new Float32Array(HEAT.w * HEAT.h),
  zoneCounts: {},
  // events / security
  events: [], // { t, type, level, text }
  alarm: null, // { type: 'eas'|'fire'|'exit', since, text }
  // orders (drive, click & collect, delivery)
  orders: [],
  orderSeq: 1040,
  version: 0,
}

export function clockLabel(t = sim.time) {
  const h = Math.floor(t)
  const m = Math.floor((t - h) * 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function logEvent(type, text, level = 'info') {
  sim.events.unshift({ t: clockLabel(), real: Date.now(), type, level, text })
  if (sim.events.length > 80) sim.events.length = 80
  sim.version++
}

export function recordSale(idx, qty = 1, channel = 'magasin', price = null) {
  const p = PRODUCTS[idx]
  sim.hourlySales[idx][Math.floor(sim.time) % HOURS] += qty
  sim.itemsSold += qty
  sim.revenue += (price ?? p.price) * qty
  takeStock(idx, qty)
  void channel
}

export function takeStock(idx, qty = 1) {
  const before = sim.stock[idx]
  sim.stock[idx] = Math.max(0, before - qty)
  if (before > 0 && sim.stock[idx] === 0) {
    sim.ruptureVersion++
    logEvent('stock', `Rupture détectée : ${PRODUCTS[idx].name}`, 'warn')
  }
  if (sim.stock[idx] <= Math.max(1, Math.round(sim.capacity[idx] * 0.15)) && !sim.restockTasks.some((t) => t.idx === idx && t.status !== 'done')) {
    sim.restockTasks.push({ idx, status: 'queued', createdAt: clockLabel() })
    logEvent('robot', `Réassort demandé : ${PRODUCTS[idx].name} (stock ${sim.stock[idx]})`)
  }
}

export function restock(idx) {
  const wasOut = sim.stock[idx] === 0
  const need = sim.capacity[idx] - sim.stock[idx]
  // goods come from the back-store reserve when the business layer is attached
  const got = sim.supply ? sim.supply(idx, need) : need
  if (got <= 0) {
    logEvent('stock', `Réserve vide pour ${PRODUCTS[idx].name} — commande fournisseur nécessaire`, 'warn')
    return
  }
  sim.stock[idx] += got
  sim.revealing = sim.revealing || {}
  sim.revealing[idx] = performance.now()
  sim.ruptureVersion++
  void wasOut
  logEvent('robot', `Rayon réapprovisionné : ${PRODUCTS[idx].name} (+${got})`)
}

/** Holt double exponential smoothing on the 14-day history → next 7 days. */
export function forecast(idx, horizon = 7, alpha = 0.5, beta = 0.3) {
  const h = sim.history[idx]
  let level = h[0]
  let trend = h[1] - h[0]
  for (let i = 1; i < h.length; i++) {
    const prev = level
    level = alpha * h[i] + (1 - alpha) * (level + trend)
    trend = beta * (level - prev) + (1 - beta) * trend
  }
  return Array.from({ length: horizon }, (_, k) => Math.max(0, Math.round(level + trend * (k + 1))))
}

export function heatAdd(x, z, w = 1) {
  const cx = Math.floor((x - HEAT.x0) / HEAT.cell)
  const cz = Math.floor((z - HEAT.z0) / HEAT.cell)
  if (cx < 0 || cz < 0 || cx >= HEAT.w || cz >= HEAT.h) return
  sim.heat[cz * HEAT.w + cx] += w
}

const FIRST = ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Michel', 'Garcia', 'Benali', 'Nguyen']
const STATUS = {
  drive: ['Reçue', 'En préparation', 'Prête', 'Retirée'],
  clickcollect: ['Reçue', 'En préparation', 'Prête', 'Retirée'],
  livraison: ['Reçue', 'En préparation', 'En livraison', 'Livrée'],
}
export const ORDER_TYPES = { drive: 'Drive', clickcollect: 'Click & Collect', livraison: 'Livraison' }

export function createOrder(type, { items = null, total = null, customer = null, mine = false } = {}) {
  const list = items || Array.from({ length: 3 + Math.floor(rnd() * 8) }, () => {
    const p = PRODUCTS[Math.floor(rnd() * N)]
    return { id: p.id, name: p.name, qty: 1 + Math.floor(rnd() * 3), price: p.price }
  })
  const o = {
    id: 'CMD-' + sim.orderSeq++,
    type,
    customer: customer || `M./Mme ${FIRST[Math.floor(rnd() * FIRST.length)]}`,
    items: list,
    total: total ?? Math.round(list.reduce((s, l) => s + l.price * l.qty, 0) * 100) / 100,
    step: 0,
    status: STATUS[type][0],
    created: clockLabel(),
    slot: type === 'livraison' ? `${clockLabel(Math.min(21.5, sim.time + 2))}–${clockLabel(Math.min(22, sim.time + 3))}` : type === 'drive' ? `Borne ${1 + Math.floor(rnd() * 6)}` : 'Comptoir Click & Collect',
    mine,
    progress: 0,
  }
  sim.orders.unshift(o)
  if (sim.orders.length > 40) sim.orders.length = 40
  logEvent('order', `Nouvelle commande ${ORDER_TYPES[type]} ${o.id} (${o.total.toFixed(2).replace('.', ',')} €)`)
  return o
}

/** Advance the order pipeline with simulated time. */
export function tickOrders(simMinutes) {
  for (const o of sim.orders) {
    if (o.step >= 3) continue
    o.progress += simMinutes / (o.mine ? 6 : 25)
    if (o.progress >= 1) {
      o.progress = 0
      o.step++
      o.status = STATUS[o.type][o.step]
      o.timeline = [...(o.timeline || []), { t: clockLabel(), text: o.status }]
      sim.onOrderStatus?.(o)
      if (o.mine) logEvent('order', `Votre commande ${o.id} : ${o.status}`, 'success')
    }
  }
}

// Seed a few orders so the dashboard is not empty on first open
for (const t of ['drive', 'clickcollect', 'livraison', 'drive', 'drive', 'livraison']) {
  const o = createOrder(t)
  o.step = Math.floor(rnd() * 3)
  o.status = STATUS[t][o.step]
}
sim.events.length = 0
logEvent('system', 'Ouverture du magasin — tous les systèmes sont opérationnels', 'success')
// low shelves detected at opening → queued for the restocking robot
PRODUCTS.forEach((p, i) => {
  if (sim.stock[i] <= Math.max(1, Math.round(sim.capacity[i] * 0.15))) sim.restockTasks.push({ idx: i, status: 'queued', createdAt: clockLabel() })
})
if (sim.restockTasks.length) logEvent('robot', `${sim.restockTasks.length} rayons à réapprovisionner détectés à l’ouverture`, 'warn')
