// The glue between the back-office and the 3D store. Runs once per second.
// Every rule here turns data into something visible (and vice versa):
// - promotions → shelf labels repainted, shoppers drawn to the offer, PA announcement
// - shelf restock → taken from the reserve; empty reserve → purchase order → truck
// - purchase orders → truck arrives at dock 2, forklift unloads, stock received
// - incidents → staff dispatched in 3D, wet-floor signs, kiosks out of order
// - HR rota & absences → number of cashiers able to open lanes
// - expiry dates → anti-waste markdowns, expired lots withdrawn from the shelf
// - recalls → products blocked and removed, customers notified
// - opening hours → shutters, lights, announcements; weather → sky, rain, sound
import { PRODUCTS, PRODUCTS_BY_ID } from '../data/catalog'
import { sim, logEvent, clockLabel } from '../world/sim'
import { LANES } from '../world/services'
import { KIOSKS, COLUMNS, WEST_COLUMNS } from '../world/layout'
import { useBiz } from './store'
import { priceInfo, isLive } from './pricing'
import { costOf, dayDate, isFresh, supplierOf } from './seed'
import { announce } from '../audio/engine'

const round2 = (v) => Math.round(v * 100) / 100
let rnd = (() => {
  let s = 777
  return () => ((s = (s * 16807) % 2147483647) / 2147483647)
})()

// ---- Weather ----
export const WEATHER = {
  soleil: { label: 'Ensoleillé', clouds: 0.1, rain: 0, wind: 0.15, icon: 'Sun' },
  nuageux: { label: 'Nuageux', clouds: 0.65, rain: 0, wind: 0.35, icon: 'Cloud' },
  pluie: { label: 'Pluie', clouds: 0.9, rain: 0.7, wind: 0.45, icon: 'CloudRain' },
  orage: { label: 'Orage', clouds: 1, rain: 1, wind: 0.85, icon: 'CloudLightning' },
  vent: { label: 'Venteux', clouds: 0.45, rain: 0, wind: 1, icon: 'Wind' },
}
sim.weather = { type: 'soleil', target: 'soleil', clouds: 0.1, rain: 0, wind: 0.15, nextChange: 11.5 }
const NEXT = { soleil: ['soleil', 'nuageux', 'vent'], nuageux: ['soleil', 'pluie', 'nuageux'], pluie: ['nuageux', 'orage', 'pluie'], orage: ['pluie', 'nuageux'], vent: ['soleil', 'nuageux'] }
export function setWeather(type) {
  sim.weather.target = type
  sim.weather.type = type
  sim.weather.nextChange = sim.time + 1.5 + rnd() * 2
  logEvent('meteo', `Météo : ${WEATHER[type].label}`)
}

// ---- Store state shared with the 3D scene ----
sim.kiosksDown = new Set()
sim.spills = [] // { id, x, z }
sim.blocked = new Set()
sim.truck = { state: 'away', t: 0, poId: null, pallets: 0, unloaded: 0 }
sim.maxLanes = LANES.length
sim.laneCashier = {}
sim.lostSales = 0
sim.abandoned = 0

let lastDay = sim.day
let lastHour = Math.floor(sim.time)
let lastOpen = null
let lastTime = sim.time
let promoSig = ''
let flashSig = ''
let eventT = 0
let redraw = null
let crowd = null

const spotOf = () => {
  const cols = [...COLUMNS, ...WEST_COLUMNS]
  const c = cols[Math.floor(rnd() * cols.length)]
  return { x: c.x + (rnd() - 0.5) * 0.8, z: -20 + rnd() * 22, zone: `Allée rayon ${c.front}` }
}

export function attachEngine({ redrawTags, crowdRef }) {
  redraw = redrawTags
  crowd = crowdRef
  // reserve feeds the shelves
  sim.supply = (idx, need) => {
    const p = PRODUCTS[idx]
    if (sim.blocked.has(idx)) return 0
    const got = useBiz.getState().takeReserve(p.id, need)
    if (got < need && useBiz.getState().settings.autoReplenish) orderFor([p])
    return got
  }
  sim.onTicket = (queueKey) => {
    const emp = sim.laneCashier[queueKey]
    if (emp) useBiz.getState().bumpKpi(emp, 'customers')
  }
  sim.onLaneOpen = (n) => announce(`La caisse numéro ${n} ouvre. Merci de vous y présenter.`)
  sim.onOrderStatus = (o) => {
    const b = useBiz.getState()
    const emps = b.employees
    if (o.step === 1 && !o.preparer) o.preparer = emps.find((e) => e.role === 'prep')?.id
    if (o.type === 'livraison' && o.step === 2 && !o.driver) {
      const drivers = emps.filter((e) => e.role === 'driver')
      o.driver = drivers[Math.floor(rnd() * drivers.length)]?.id
      o.eta = clockLabel(Math.min(23.5, sim.time + 0.75))
    }
    if (o.mine) b.notify(`Commande ${o.id} : ${o.status}${o.eta && o.step === 2 ? ` — arrivée estimée ${o.eta}` : ''}`, 'order')
    if (o.driver && o.step === 3) b.bumpKpi(o.driver, 'tasks')
    if (o.preparer && o.step === 2) b.bumpKpi(o.preparer, 'tasks')
  }
}

/** Group low-reserve products by supplier into sent purchase orders. */
function orderFor(products) {
  const b = useBiz.getState()
  const open = new Set(b.purchaseOrders.filter((p) => ['Brouillon', 'Envoyée', 'En transit'].includes(p.status)).flatMap((p) => p.lines.map((l) => l.pid)))
  const bySup = {}
  for (const p of products) {
    if (open.has(p.id)) continue
    const sup = supplierOf(p)
    ;(bySup[sup.id] ||= []).push({ pid: p.id, qty: p.price > 100 ? 4 : 36, cost: costOf(p) })
  }
  for (const [sid, lines] of Object.entries(bySup)) {
    const po = b.createPO(sid, lines, 'Envoyée')
    logEvent('achat', `Réapprovisionnement automatique : ${po.id} envoyé à ${b.suppliers.find((s) => s.id === sid)?.name}`)
  }
}

/** Who is working right now (rota − rest days − approved absences). */
export function staffOnDuty(b = useBiz.getState()) {
  const dow = dayDate(sim.day).getDay()
  const absent = new Set(b.absences.filter((a) => a.status === 'Approuvé' && sim.day >= a.from && sim.day <= a.to).map((a) => a.empId))
  const h = sim.time
  return b.employees.filter((e) => {
    if (absent.has(e.id) || e.restDays?.includes(dow)) return false
    const [s0, s1] = { matin: [6, 14], jour: [9, 17], soir: [13, 21], nuit: [21, 30] }[e.shift] || [9, 17]
    return (h >= s0 && h < s1) || (h + 24 >= s0 && h + 24 < s1)
  })
}

function openIncident(kind, title, x, z, zone, extra = {}) {
  const b = useBiz.getState()
  const inc = b.openIncident({ kind, title, x, z, zone, priority: extra.priority || 'Normale', source: extra.source, key: extra.key })
  if (b.settings.autoDispatch) dispatchIncident(inc.id)
  return inc
}

const KIND_ROLE = { propreté: 'cleaner', technique: 'tech', sécurité: 'security', client: 'manager' }
export function dispatchIncident(id) {
  const b = useBiz.getState()
  const inc = b.incidents.find((i) => i.id === id)
  if (!inc || inc.status === 'Résolu' || inc.status === 'En cours') return
  const role = KIND_ROLE[inc.kind] || 'manager'
  const roleMap = { cleaner: 'cleaner', tech: 'tech', security: 'security', manager: 'manager' }
  const emp = staffOnDuty(b).find((e) => (role === 'tech' ? e.role === 'tech' : role === 'cleaner' ? e.role === 'cleaner' : role === 'security' ? e.role === 'security' : e.role === 'manager'))
  b.updateIncident(id, { status: 'En cours', assignee: emp?.id || null }, `Intervention lancée${emp ? ` : ${emp.first} ${emp.last}` : ''}`)
  const done = () => resolveIncident(id, emp?.id)
  const ag = crowd?.current?.dispatch(roleMap[role], inc.x ?? 0, inc.z ?? 0, inc.kind === 'technique' ? 9 : 7, done)
  if (!ag) setTimeout(done, 8000)
}
export function resolveIncident(id, empId) {
  const b = useBiz.getState()
  const inc = b.incidents.find((i) => i.id === id)
  if (!inc || inc.status === 'Résolu') return
  b.updateIncident(id, { status: 'Résolu', resolvedAt: clockLabel() }, 'Incident résolu')
  if (empId) b.bumpKpi(empId, 'incidents')
  if (inc.spill) sim.spills = sim.spills.filter((s) => s.id !== inc.spill)
  if (inc.kiosk) sim.kiosksDown.delete(inc.kiosk)
  logEvent('incident', `Incident ${id} résolu : ${inc.title}`, 'success')
}

function randomEvent() {
  const r = rnd()
  if (r < 0.4) {
    const p = spotOf()
    const id = 'sp' + Math.floor(rnd() * 1e6)
    sim.spills.push({ id, x: p.x, z: p.z })
    const inc = openIncident('propreté', 'Produit renversé au sol', p.x, p.z, p.zone, { key: id })
    useBiz.getState().updateIncident(inc.id, { spill: id })
    announce('Équipe de nettoyage demandée en rayon, merci.')
  } else if (r < 0.6) {
    const k = KIOSKS[Math.floor(rnd() * KIOSKS.length)]
    if (sim.kiosksDown.has(k.number)) return
    sim.kiosksDown.add(k.number)
    const inc = openIncident('technique', `Caisse automatique n° ${k.number} hors service`, k.x, k.z - 0.8, 'Caisses automatiques', { key: 'k' + k.number })
    useBiz.getState().updateIncident(inc.id, { kiosk: k.number })
  } else if (r < 0.75) {
    openIncident('technique', 'Alerte température vitrine produits laitiers (+6 °C)', 10, -24.8, 'Produits laitiers', { priority: 'Haute', key: 'fridge' })
  } else if (r < 0.88) {
    const p = spotOf()
    openIncident('technique', 'Étiquette électronique : batterie faible', p.x, p.z, p.zone, { key: 'esl' + Math.floor(p.x) })
  } else {
    const p = spotOf()
    openIncident('client', 'Client demandant assistance en rayon', p.x, p.z, p.zone)
  }
}

/** Main tick (≈1 Hz). */
export function tickEngine(dt) {
  const b = useBiz.getState()
  sim.autoLanes = b.settings.autoLanes

  // ---- promotions: repaint shelf labels when the offer set changes ----
  const sig = b.promotions.map((p) => `${p.id}:${p.active ? 1 : 0}:${p.type}:${p.value}:${(p.targets.products || []).join('.')}:${(p.targets.cats || []).join('.')}:${isLive(p) ? 1 : 0}`).join('|')
  if (sig !== promoSig) {
    promoSig = sig
    redraw?.((p) => priceInfo(p))
  }
  const flash = b.promotions.filter((p) => p.type === 'flash' && isLive(p)).map((p) => p.id).join(',')
  if (flash !== flashSig) {
    for (const p of b.promotions) if (p.type === 'flash' && isLive(p) && !flashSig.includes(p.id)) announce(`Vente flash ! ${p.name}, jusqu’à ${clockLabel(p.endH)}. Profitez-en !`)
    flashSig = flash
  }

  // ---- recalls block sales ----
  sim.blocked = new Set(b.recalls.filter((r) => r.status === 'Actif').map((r) => PRODUCTS_BY_ID[r.pid].index))

  // ---- staffing → lanes ----
  const duty = staffOnDuty(b)
  const cashiers = duty.filter((e) => e.role === 'cashier')
  sim.maxLanes = Math.max(1, Math.min(LANES.length, cashiers.length))
  sim.staffOnDuty = duty.length
  LANES.forEach((l, i) => {
    sim.laneCashier['lane' + l.number] = cashiers[i]?.id
    if (sim.lanesOpen[i] && i >= sim.maxLanes) sim.lanesOpen[i] = false
  })

  // ---- opening / closing ----
  const open = sim.time >= 8.5 && sim.time < 21
  if (lastOpen !== null && open !== lastOpen) {
    if (open) {
      announce('Bonjour et bienvenue chez Carrefour. Votre magasin est ouvert jusqu’à vingt et une heures.')
      logEvent('system', 'Ouverture du magasin : rideaux levés, éclairage commercial allumé', 'success')
    } else {
      announce('Votre magasin est maintenant fermé. Merci de votre visite et à bientôt.')
      logEvent('system', 'Fermeture du magasin : rideaux baissés, éclairage de veille', 'info')
    }
  }
  if (lastTime < 20.75 && sim.time >= 20.75 && sim.time < 21) announce('Votre magasin fermera dans un quart d’heure. Merci de vous diriger vers les caisses.')
  lastOpen = open
  lastTime = sim.time

  // ---- hourly: random operational events, replenishment, weather ----
  const hour = Math.floor(sim.time)
  if (hour !== lastHour) {
    lastHour = hour
    if (open && hour % 2 === 0) announce(['N’oubliez pas votre carte Carrefour : 5 % de vos achats crédités sur votre cagnotte.', 'Découvrez nos promotions en tête de gondole et sur l’appli Carrefour.', 'Le Drive est ouvert : commandez en ligne, retirez en cinq minutes.'][hour % 3])
    if (b.settings.autoReplenish) {
      const low = PRODUCTS.filter((p) => (b.reserve[p.id] || 0) < (p.price > 100 ? 2 : 10) && !sim.blocked.has(p.index))
      if (low.length) orderFor(low.slice(0, 12))
    }
    // purchase orders move along: sent → in transit
    for (const po of b.purchaseOrders) if (po.status === 'Envoyée' && sim.day >= po.created && rnd() < 0.5) b.setPOStatus(po.id, 'En transit')
    // fresh produce: shelf-life check
    for (const bt of b.batches) {
      if (bt.status === 'Retiré') continue
      const left = bt.dlc - sim.day
      if (left < 0) b.withdrawBatch(bt.id, 'Date limite dépassée')
      else if (left <= 1 && bt.status === 'OK' && b.settings.autoMarkdown && bt.type === 'DLC') b.markdownBatch(bt.id)
    }
  }

  // ---- truck at dock 2 brings in-transit purchase orders ----
  const T = sim.truck
  if (T.state === 'away') {
    const po = b.purchaseOrders.find((p) => p.status === 'En transit')
    if (po && open) Object.assign(T, { state: 'arriving', t: 0, poId: po.id, pallets: Math.min(6, 2 + po.lines.length), unloaded: 0 })
  }
  if (T.state === 'unloaded') {
    b.receivePO(T.poId)
    // fresh deliveries bring new lots with their use-by dates
    const po = b.purchaseOrders.find((p) => p.id === T.poId)
    if (po) {
      const lots = po.lines.filter((l) => isFresh(PRODUCTS_BY_ID[l.pid])).map((l) => ({ id: 'LOT-' + Math.floor(rnd() * 1e6), pid: l.pid, lot: 'L' + Math.floor(rnd() * 1e5).toString(36).toUpperCase(), qty: l.qty, dlc: sim.day + 3 + Math.floor(rnd() * 5), type: 'DLC', location: 'Réserve', status: 'OK' }))
      if (lots.length) useBiz.setState((s) => ({ batches: [...lots, ...s.batches] }))
    }
    T.state = 'leaving'
    T.t = 0
  }

  // ---- random incidents while open ----
  eventT -= dt * sim.speed
  if (open && eventT <= 0) {
    eventT = 25 + rnd() * 35 // sim minutes
    randomEvent()
  }

  // ---- alarms become incidents ----
  if (sim.alarm && !sim.alarm.incident) {
    const a = sim.alarm
    a.incident = true
    const k = a.type === 'fire' ? 'Alarme incendie — évacuation' : a.type === 'eas' ? 'Alarme portique antivol' : 'Ouverture d’une issue de secours'
    openIncident('sécurité', k, a.x ?? 5.5, a.z ?? 30, a.type === 'eas' ? 'Sortie principale' : 'Magasin', { priority: 'Haute', source: 'détection automatique', key: 'alarm' + a.since })
  }

  // ---- weather ----
  const W = sim.weather
  if (b.settings.weatherAuto && sim.time >= W.nextChange && sim.time - W.nextChange < 1) {
    const opts = NEXT[W.target]
    setWeather(opts[Math.floor(rnd() * opts.length)])
  } else if (W.nextChange > 24 && sim.time < 1) W.nextChange -= 24

  // ---- day rollover: close the books ----
  if (sim.day !== lastDay) {
    const revenue = round2(sim.revenue)
    const entry = { day: lastDay, revenue, cogs: round2(revenue * 0.73), tickets: sim.tickets, items: sim.itemsSold, byCat: {} }
    useBiz.setState((s) => ({ salesDays: [...s.salesDays.filter((d) => d.day !== lastDay), entry].slice(-150) }))
    logEvent('system', `Clôture de la journée : CA ${revenue.toFixed(2).replace('.', ',')} €, ${sim.tickets} tickets`, 'success')
    sim.revenue = 0
    sim.tickets = 0
    sim.itemsSold = 0
    sim.visitors = 0
    lastDay = sim.day
  }
}

/** Live alert list for the manager screens. */
export function computeAlerts(b = useBiz.getState()) {
  const out = []
  const add = (key, level, kind, text, action) => !b.acks.includes(key) && out.push({ key, level, kind, text, action })
  for (const p of PRODUCTS) if (sim.stock[p.index] === 0 && !sim.blocked.has(p.index)) add('rupt-' + p.id + sim.ruptureVersion, 'warning', 'Rupture', `${p.name} en rupture en rayon`, 'stock')
  for (const bt of b.batches) {
    const left = bt.dlc - sim.day
    if (bt.status === 'Retiré') continue
    if (left <= 1) add('dlc-' + bt.id, left < 0 ? 'critical' : 'warning', 'Péremption', `${PRODUCTS_BY_ID[bt.pid].name} — lot ${bt.lot} : ${left < 0 ? 'dépassé' : left === 0 ? 'expire aujourd’hui' : 'expire demain'}`, 'stock')
  }
  for (const r of b.recalls) if (r.status === 'Actif') add('rap-' + r.id, 'critical', 'Rappel', `Rappel actif : ${PRODUCTS_BY_ID[r.pid].name}`, 'stock')
  for (const i of b.incidents) if (i.status !== 'Résolu') add('inc-' + i.id, i.priority === 'Haute' ? 'critical' : 'warning', 'Incident', `${i.title} — ${i.zone || ''}`, 'incidents')
  const q = sim.queueHistory.at(-1) || 0
  if (q > 2.5) add('queue-' + Math.floor(sim.time * 10), 'warning', 'File d’attente', `Attente moyenne ${q.toFixed(1)} clients/caisse`, 'pos')
  for (const a of b.absences) if (a.status === 'En attente') add('abs-' + a.id, 'info', 'RH', 'Demande d’absence à valider', 'hr')
  for (const inv of b.invoices) if (inv.status === 'À payer' && inv.due < sim.day) add('inv-' + inv.id, 'warning', 'Facture', `Facture ${inv.id} en retard de paiement`, 'suppliers')
  for (const c of b.complaints) if (c.status === 'Ouverte' && c.priority === 'Haute') add('rec-' + c.id, 'warning', 'Réclamation', c.subject, 'returns')
  if (sim.alarm) add('alarm-' + sim.alarm.since, 'critical', 'Sécurité', sim.alarm.text, 'incidents')
  return out.sort((a, b2) => ['critical', 'warning', 'info'].indexOf(a.level) - ['critical', 'warning', 'info'].indexOf(b2.level))
}
