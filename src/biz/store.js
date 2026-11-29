// Back-office state: commerce, purchasing, HR, incidents, promotions…
// Everything the manager changes here has a visible consequence in the 3D store
// (prices and shelf labels, staff on duty, trucks, agents dispatched, shelves emptied).
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { PRODUCTS, PRODUCTS_BY_ID } from '../data/catalog'
import { sim, logEvent, clockLabel } from '../world/sim'
import {
  SUPPLIERS, costOf, seedAbsences, seedBatches, seedComplaints, seedEmployees, seedInvoices, seedOvertime, seedProductTotals, seedPurchaseOrders,
  seedReturns, seedSalesHistory, supplierOf,
} from './seed'

const round2 = (v) => Math.round(v * 100) / 100
let seq = Date.now() % 100000
const uid = (prefix) => `${prefix}-${(seq++).toString(36).toUpperCase()}`

const SEED_PROMOS = [
  { id: 'PRM-1', name: '2 achetés + 1 offert sur le cola', type: 'bogo', x: 2, y: 1, targets: { products: ['cola'], cats: [] }, active: true, campaign: 'CMP-1', units: 0, revenue: 0 },
  { id: 'PRM-2', name: '−20 % sur les produits Bio', type: 'percent', value: 20, targets: { products: [], cats: ['bio'] }, active: true, campaign: 'CMP-2', units: 0, revenue: 0 },
  { id: 'PRM-3', name: 'Prix choc TV 55" 4K', type: 'price', value: 449, targets: { products: ['tv55'], cats: [] }, active: true, campaign: 'CMP-3', units: 0, revenue: 0 },
  { id: 'PRM-4', name: 'Vente flash Rôtisserie −30 %', type: 'flash', value: 30, targets: { products: [], cats: ['rotisserie'] }, active: false, startH: 12, endH: 13.5, campaign: 'CMP-1', units: 0, revenue: 0 },
]
const SEED_CAMPAIGNS = [
  { id: 'CMP-1', name: 'Les essentiels du quotidien', channels: ['Écrans magasin', 'Annonces micro'], budget: 1200, spent: 640, status: 'En cours', reach: 18400 },
  { id: 'CMP-2', name: 'Mois du Bio', channels: ['Appli', 'Affichage'], budget: 900, spent: 300, status: 'En cours', reach: 9600 },
  { id: 'CMP-3', name: 'Black Friday High-Tech', channels: ['Écrans magasin', 'Appli', 'SMS'], budget: 2500, spent: 1900, status: 'En cours', reach: 31200 },
]

function initial() {
  const employees = seedEmployees()
  const pos = seedPurchaseOrders()
  return {
    version: 1,
    employees,
    absences: seedAbsences(employees),
    overtime: seedOvertime(employees),
    salesDays: seedSalesHistory(),
    productTotals: seedProductTotals(),
    suppliers: SUPPLIERS,
    purchaseOrders: pos,
    invoices: seedInvoices(pos),
    payments: [],
    returns: seedReturns(),
    complaints: seedComplaints(),
    promotions: SEED_PROMOS,
    campaigns: SEED_CAMPAIGNS,
    batches: seedBatches(),
    damaged: [],
    recalls: [],
    reserve: Object.fromEntries(PRODUCTS.map((p) => [p.id, p.price > 100 ? 4 : 24])),
    incidents: [],
    posSales: [],
    notifications: [],
    acks: [],
    settings: { autoReplenish: true, autoDispatch: true, autoMarkdown: true, autoLanes: true, weatherAuto: true, music: 0.35, ambience: 0.6, announcements: 0.9, sfx: 0.7 },
    audit: [],
  }
}

export const useBiz = create(
  persist(
    (set, get) => ({
      ...initial(),
      mode: 'visit', // visit | commerce | admin  (not persisted)

      setMode: (mode) => set({ mode }),
      setting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
      audit: [],
      log(action, detail) {
        set((s) => ({ audit: [{ t: clockLabel(), day: sim.day, action, detail }, ...s.audit].slice(0, 200) }))
      },
      reset() {
        set({ ...initial() })
      },

      // ---------- Promotions & campaigns ----------
      savePromotion(p) {
        const promo = { units: 0, revenue: 0, ...p, id: p.id || uid('PRM') }
        set((s) => ({ promotions: s.promotions.some((x) => x.id === promo.id) ? s.promotions.map((x) => (x.id === promo.id ? promo : x)) : [promo, ...s.promotions] }))
        get().log('Promotion enregistrée', promo.name)
        logEvent('promo', `Promotion ${promo.active ? 'activée' : 'enregistrée'} : ${promo.name}`, 'success')
        return promo
      },
      togglePromotion(id) {
        set((s) => ({ promotions: s.promotions.map((x) => (x.id === id ? { ...x, active: !x.active } : x)) }))
        const p = get().promotions.find((x) => x.id === id)
        logEvent('promo', `Promotion ${p.active ? 'activée' : 'désactivée'} : ${p.name}`, p.active ? 'success' : 'info')
      },
      deletePromotion(id) {
        set((s) => ({ promotions: s.promotions.filter((x) => x.id !== id) }))
      },
      saveCampaign(c) {
        const camp = { spent: 0, reach: 0, status: 'En cours', ...c, id: c.id || uid('CMP') }
        set((s) => ({ campaigns: s.campaigns.some((x) => x.id === camp.id) ? s.campaigns.map((x) => (x.id === camp.id ? camp : x)) : [camp, ...s.campaigns] }))
      },

      // ---------- Sales ----------
      recordSale({ lines, total, channel = 'Magasin', cashierId = null, payment = null, receiptNo = null }) {
        const tx = { id: receiptNo || uid('TCK'), day: sim.day, t: clockLabel(), channel, cashierId, lines, total, payment }
        set((s) => {
          const totals = { ...s.productTotals }
          for (const l of lines) {
            const cur = totals[l.id] || { units: 0, revenue: 0 }
            totals[l.id] = { units: cur.units + l.qty, revenue: round2(cur.revenue + l.total) }
          }
          const promotions = s.promotions.map((pr) => {
            const hit = lines.filter((l) => l.promoId === pr.id)
            return hit.length ? { ...pr, units: pr.units + hit.reduce((a, l) => a + l.qty, 0), revenue: round2(pr.revenue + hit.reduce((a, l) => a + l.total, 0)) } : pr
          })
          const employees = cashierId ? s.employees.map((e) => (e.id === cashierId ? { ...e, kpi: { ...e.kpi, customers: e.kpi.customers + 1 } } : e)) : s.employees
          return { posSales: [tx, ...s.posSales].slice(0, 300), productTotals: totals, promotions, employees }
        })
        return tx
      },

      // ---------- Purchasing ----------
      createPO(supplierId, lines, status = 'Brouillon') {
        const total = round2(lines.reduce((a, l) => a + l.qty * l.cost, 0))
        const sup = get().suppliers.find((x) => x.id === supplierId)
        const po = { id: uid('BC'), supplierId, lines, total, status, created: sim.day, eta: sim.day + (sup?.lead ?? 2), createdAt: clockLabel() }
        set((s) => ({ purchaseOrders: [po, ...s.purchaseOrders] }))
        get().log('Bon de commande créé', `${po.id} · ${sup?.name}`)
        return po
      },
      setPOStatus(id, status) {
        set((s) => ({ purchaseOrders: s.purchaseOrders.map((p) => (p.id === id ? { ...p, status, transitAt: status === 'En transit' ? sim.time : p.transitAt } : p)) }))
        logEvent('achat', `Bon de commande ${id} : ${status}`)
      },
      /** Goods received at the dock: reserve stock up, supplier invoice issued. */
      receivePO(id) {
        const po = get().purchaseOrders.find((p) => p.id === id)
        if (!po || po.status === 'Livrée' || po.status === 'Facturée') return
        set((s) => {
          const reserve = { ...s.reserve }
          for (const l of po.lines) reserve[l.pid] = (reserve[l.pid] || 0) + l.qty
          const inv = { id: uid('FAF'), poId: po.id, supplierId: po.supplierId, amount: po.total, day: sim.day, due: sim.day + 30, status: 'À payer' }
          return { reserve, purchaseOrders: s.purchaseOrders.map((p) => (p.id === id ? { ...p, status: 'Livrée', receivedAt: clockLabel() } : p)), invoices: [inv, ...s.invoices] }
        })
        logEvent('achat', `Réception au quai : ${po.id} (${po.lines.length} références) — stock réserve mis à jour`, 'success')
      },
      payInvoice(id, method = 'Virement') {
        const inv = get().invoices.find((i) => i.id === id)
        if (!inv) return
        set((s) => ({ invoices: s.invoices.map((i) => (i.id === id ? { ...i, status: 'Payée' } : i)), payments: [{ id: uid('PAY'), invoiceId: id, amount: inv.amount, day: sim.day, method }, ...s.payments] }))
        get().log('Facture fournisseur payée', id)
      },
      /** Take goods from the reserve to refill a shelf. Returns units moved. */
      takeReserve(pid, qty) {
        const have = get().reserve[pid] || 0
        const n = Math.min(have, qty)
        set((s) => ({ reserve: { ...s.reserve, [pid]: have - n } }))
        return n
      },

      // ---------- Returns, refunds, complaints ----------
      saveReturn(r) {
        const ret = { ...r, id: r.id || uid('RET'), day: r.day ?? sim.day }
        set((s) => ({ returns: s.returns.some((x) => x.id === ret.id) ? s.returns.map((x) => (x.id === ret.id ? ret : x)) : [ret, ...s.returns] }))
      },
      refund(id) {
        const r = get().returns.find((x) => x.id === id)
        if (!r) return
        set((s) => ({ returns: s.returns.map((x) => (x.id === id ? { ...x, status: 'Remboursé' } : x)) }))
        sim.revenue = Math.max(0, sim.revenue - r.amount * r.qty)
        logEvent('client', `Remboursement ${id} : ${(r.amount * r.qty).toFixed(2).replace('.', ',')} € (${r.method})`, 'success')
      },
      addComplaint(c) {
        const rec = { status: 'Ouverte', priority: 'Normale', channel: 'Magasin', text: '', ...c, id: uid('REC'), day: sim.day, t: clockLabel() }
        set((s) => ({ complaints: [rec, ...s.complaints].slice(0, 200) }))
        return rec
      },
      setComplaint(id, patch) {
        set((s) => ({ complaints: s.complaints.map((x) => (x.id === id ? { ...x, ...patch } : x)) }))
      },

      // ---------- Expiry, damage, recalls ----------
      markdownBatch(id) {
        const b = get().batches.find((x) => x.id === id)
        if (!b) return
        set((s) => ({ batches: s.batches.map((x) => (x.id === id ? { ...x, status: 'Démarqué' } : x)) }))
        const p = PRODUCTS_BY_ID[b.pid]
        get().savePromotion({ id: 'MKD-' + b.pid, name: `Anti-gaspi −30 % : ${p.name}`, type: 'markdown', value: 30, targets: { products: [b.pid], cats: [] }, active: true })
      },
      withdrawBatch(id, reason = 'Date dépassée') {
        const b = get().batches.find((x) => x.id === id)
        if (!b) return
        const p = PRODUCTS_BY_ID[b.pid]
        set((s) => ({ batches: s.batches.map((x) => (x.id === id ? { ...x, status: 'Retiré' } : x)), damaged: [{ id: uid('DEM'), pid: b.pid, qty: b.qty, reason, day: sim.day, cost: round2(b.qty * costOf(p)) }, ...s.damaged] }))
        if (b.location === 'Rayon') sim.stock[p.index] = Math.max(0, sim.stock[p.index] - b.qty), sim.ruptureVersion++
        logEvent('stock', `Lot ${b.lot} retiré (${reason}) : ${p.name} ×${b.qty}`, 'warn')
      },
      declareDamage(pid, qty, reason) {
        const p = PRODUCTS_BY_ID[pid]
        set((s) => ({ damaged: [{ id: uid('DEM'), pid, qty, reason, day: sim.day, cost: round2(qty * costOf(p)) }, ...s.damaged] }))
        sim.stock[p.index] = Math.max(0, sim.stock[p.index] - qty)
        sim.ruptureVersion++
        logEvent('stock', `Casse déclarée : ${p.name} ×${qty} (${reason})`, 'warn')
      },
      createRecall(pid, reason) {
        const p = PRODUCTS_BY_ID[pid]
        const rec = { id: uid('RAP'), pid, reason, day: sim.day, status: 'Actif', removed: sim.stock[p.index] + (get().reserve[pid] || 0) }
        set((s) => ({ recalls: [rec, ...s.recalls], reserve: { ...s.reserve, [pid]: 0 } }))
        sim.stock[p.index] = 0
        sim.ruptureVersion++
        logEvent('stock', `RAPPEL PRODUIT : ${p.name} retiré de la vente (${reason})`, 'danger')
        get().notify(`Rappel produit : ${p.name}. Si vous l’avez acheté, rapportez-le à l’accueil pour un remboursement.`, 'recall')
        return rec
      },
      closeRecall(id) {
        set((s) => ({ recalls: s.recalls.map((r) => (r.id === id ? { ...r, status: 'Clôturé' } : r)) }))
      },

      // ---------- HR ----------
      saveEmployee(e) {
        set((s) => ({ employees: s.employees.some((x) => x.id === e.id) ? s.employees.map((x) => (x.id === e.id ? e : x)) : [{ ...e, id: uid('EMP'), kpi: { tasks: 0, customers: 0, incidents: 0, punctuality: 100, hoursOT: 0 } }, ...s.employees] }))
        get().log('Fiche salarié mise à jour', `${e.first} ${e.last}`)
      },
      saveAbsence(a) {
        const abs = { status: 'En attente', ...a, id: a.id || uid('ABS') }
        set((s) => ({ absences: s.absences.some((x) => x.id === abs.id) ? s.absences.map((x) => (x.id === abs.id ? abs : x)) : [abs, ...s.absences] }))
      },
      setAbsence(id, status) {
        set((s) => ({ absences: s.absences.map((x) => (x.id === id ? { ...x, status } : x)) }))
        get().log(`Absence ${status.toLowerCase()}`, id)
      },
      saveOvertime(o) {
        set((s) => ({ overtime: [{ status: 'En attente', ...o, id: uid('HS') }, ...s.overtime] }))
      },
      setOvertime(id, status) {
        set((s) => ({ overtime: s.overtime.map((x) => (x.id === id ? { ...x, status } : x)) }))
      },
      setShift(empId, shift, restDays) {
        set((s) => ({ employees: s.employees.map((e) => (e.id === empId ? { ...e, shift, restDays: restDays ?? e.restDays } : e)) }))
      },
      bumpKpi(empId, key, n = 1) {
        if (!empId) return
        set((s) => ({ employees: s.employees.map((e) => (e.id === empId ? { ...e, kpi: { ...e.kpi, [key]: (e.kpi[key] || 0) + n } } : e)) }))
      },

      // ---------- Incidents ----------
      openIncident(inc) {
        const existing = get().incidents.find((i) => i.key && i.key === inc.key && i.status !== 'Résolu')
        if (existing) return existing
        const it = { status: 'Ouvert', priority: 'Normale', assignee: null, ...inc, id: uid('INC'), day: sim.day, t: clockLabel(), timeline: [{ t: clockLabel(), text: 'Incident créé' + (inc.source ? ` (${inc.source})` : '') }] }
        set((s) => ({ incidents: [it, ...s.incidents].slice(0, 150) }))
        logEvent('incident', `Incident ${it.id} : ${it.title} — ${it.zone || ''}`, it.priority === 'Haute' ? 'danger' : 'warn')
        return it
      },
      updateIncident(id, patch, note) {
        set((s) => ({ incidents: s.incidents.map((i) => (i.id === id ? { ...i, ...patch, timeline: note ? [...i.timeline, { t: clockLabel(), text: note }] : i.timeline } : i)) }))
      },

      // ---------- Customer notifications ----------
      notify(text, kind = 'info') {
        set((s) => ({ notifications: [{ id: uid('NTF'), t: clockLabel(), day: sim.day, text, kind, read: false }, ...s.notifications].slice(0, 60) }))
      },
      readNotifications() {
        set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) }))
      },
      ack(key) {
        set((s) => ({ acks: [...new Set([...s.acks, key])].slice(-300) }))
      },
    }),
    {
      name: 'crf3d.biz',
      version: 2,
      migrate: (state, v) => (v < 2 ? { ...state, ...initial() } : state), // re-seed after data model changes
      partialize: (s) => Object.fromEntries(Object.entries(s).filter(([k, v]) => k !== 'mode' && typeof v !== 'function')),
    },
  ),
)

export const empName = (emps, id) => {
  const e = emps.find((x) => x.id === id)
  return e ? `${e.first} ${e.last}` : '—'
}
export { supplierOf, costOf, uid }
