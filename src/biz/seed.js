// Deterministic seed data for the back-office (suppliers, staff, history…).
// Figures are at the scale of the 3D simulation, not of a real hypermarket.
import { CATEGORIES, DEPARTMENTS, PRODUCTS } from '../data/catalog'

let s = 20261103
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
const pick = (a) => a[Math.floor(rnd() * a.length)]
const round2 = (v) => Math.round(v * 100) / 100

export const BASE_DATE = new Date(2026, 10, 3) // sim day 1 = 3 Nov 2026
export const dayDate = (day) => new Date(BASE_DATE.getTime() + (day - 1) * 86400000)
export const dayLabel = (day) => dayDate(day).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })

// Gross margin by department family (cost = price × (1 − margin))
const MARGIN = { fruits: 0.32, boucherie: 0.28, poissonnerie: 0.3, laitiers: 0.24, boulangerie: 0.45, electronique: 0.18, telephonie: 0.14, tv: 0.15, grostelectro: 0.2, petitelectro: 0.24, bijouterie: 0.5, pharmacie: 0.3, cave: 0.3 }
export const marginOf = (p) => MARGIN[p.cat] ?? 0.27
export const costOf = (p) => round2(p.price * (1 - marginOf(p)))

const FIRST = ['Camille', 'Lucas', 'Léa', 'Hugo', 'Chloé', 'Nathan', 'Manon', 'Louis', 'Inès', 'Yanis', 'Sarah', 'Mehdi', 'Emma', 'Thomas', 'Jade', 'Karim', 'Julie', 'Paul', 'Lina', 'Antoine', 'Nadia', 'Maxime', 'Fatou', 'Romain', 'Clara', 'Samir', 'Océane', 'Kevin', 'Amina', 'Julien', 'Laura', 'Rayan', 'Pauline', 'Bruno', 'Sofia', 'Didier']
const LAST = ['Martin', 'Bernard', 'Dubois', 'Thomas', 'Robert', 'Richard', 'Petit', 'Durand', 'Leroy', 'Moreau', 'Simon', 'Laurent', 'Lefebvre', 'Michel', 'Garcia', 'David', 'Bertrand', 'Roux', 'Vincent', 'Fournier', 'Morel', 'Girard', 'Benali', 'Nguyen', 'Diallo', 'Haddad', 'Lopez', 'Mercier', 'Blanc', 'Guerin']

// ---- Suppliers ----
export const SUPPLIERS = [
  { id: 'SUP-01', name: 'Vergers de France', cats: ['fruits', 'bio', 'local'], city: 'Rungis', lead: 1 },
  { id: 'SUP-02', name: 'Laiterie des Prés', cats: ['laitiers', 'charcuterie'], city: 'Rennes', lead: 1 },
  { id: 'SUP-03', name: 'Viandes de France Coop', cats: ['boucherie', 'boucherie_trad', 'rotisserie', 'traiteur'], city: 'Lyon', lead: 1 },
  { id: 'SUP-04', name: 'Marée Atlantique', cats: ['poissonnerie'], city: 'Lorient', lead: 1 },
  { id: 'SUP-05', name: 'Boulangerie du Centre', cats: ['boulangerie'], city: 'Orléans', lead: 1 },
  { id: 'SUP-06', name: 'Grossiste Épicerie SA', cats: ['epicerie', 'snacks', 'monde', 'sansgluten', 'vrac', 'promotions'], city: 'Marseille', lead: 2 },
  { id: 'SUP-07', name: 'Boissons Distribution', cats: ['boissons', 'cave'], city: 'Bordeaux', lead: 2 },
  { id: 'SUP-08', name: 'Froid Logistique', cats: ['surgeles'], city: 'Lille', lead: 2 },
  { id: 'SUP-09', name: 'Hygiène & Maison Pro', cats: ['entretien', 'hygiene', 'bebe', 'puericulture', 'pharmacie'], city: 'Paris', lead: 2 },
  { id: 'SUP-10', name: 'TechDistri Europe', cats: ['electronique', 'telephonie', 'tv', 'petitelectro', 'grostelectro'], city: 'Nanterre', lead: 3 },
  { id: 'SUP-11', name: 'Maison & Textile', cats: ['maison', 'linge', 'vetements', 'bijouterie'], city: 'Roubaix', lead: 3 },
  { id: 'SUP-12', name: 'Loisirs & Jardin Pro', cats: ['jouets', 'papeterie', 'jardinage', 'sport', 'camping', 'auto', 'animalerie'], city: 'Toulouse', lead: 3 },
].map((x, i) => ({ ...x, contact: `${pick(FIRST)} ${pick(LAST)}`, email: `commandes@${x.name.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}.fr`, phone: `0${1 + (i % 5)} ${String(10 + i * 7).padStart(2, '0')} 42 ${String(30 + i).padStart(2, '0')} 1${i % 9}`, rating: round2(3.6 + rnd() * 1.3), terms: 30, onTime: Math.round(86 + rnd() * 13) }))
export function supplierOf(p) {
  return SUPPLIERS.find((x) => x.cats.includes(p.cat)) || SUPPLIERS[5]
}

// ---- Staff ----

export const ROLES = {
  direction: { label: 'Directeur(rice) de magasin', dept: 'Direction', salary: 5200, n: 1 },
  adjoint: { label: 'Directeur(rice) adjoint(e)', dept: 'Direction', salary: 3900, n: 1 },
  manager: { label: 'Responsable de rayon', dept: 'Commerce', salary: 2650, n: 6 },
  employe: { label: 'Employé(e) libre-service', dept: 'Commerce', salary: 1850, n: 10 },
  cashier: { label: 'Hôte(sse) de caisse', dept: 'Caisses', salary: 1820, n: 10 },
  security: { label: 'Agent de sécurité', dept: 'Sécurité', salary: 2050, n: 6 },
  cleaner: { label: 'Agent d’entretien', dept: 'Services généraux', salary: 1800, n: 4 },
  service: { label: 'Conseiller(ère) accueil', dept: 'Service client', salary: 1950, n: 3 },
  fresh: { label: 'Artisan métier de bouche', dept: 'Marché frais', salary: 2250, n: 7 },
  prep: { label: 'Préparateur(rice) Drive', dept: 'Logistique', salary: 1880, n: 4 },
  driver: { label: 'Livreur(se)', dept: 'Logistique', salary: 1950, n: 4 },
  tech: { label: 'Technicien(ne) de maintenance', dept: 'Services généraux', salary: 2350, n: 3 },
  admin: { label: 'Assistant(e) administratif(ve)', dept: 'Administration', salary: 2100, n: 3 },
  pharma: { label: 'Pharmacien(ne)', dept: 'Pharmacie', salary: 3600, n: 2 },
}
const CONTRACT = () => {
  const r = rnd()
  return r < 0.7 ? 'CDI' : r < 0.85 ? 'CDD' : r < 0.93 ? 'Intérim' : 'Alternance'
}
// Shift templates (hours)
export const SHIFTS = { matin: [6, 14], jour: [9, 17], soir: [13, 21], nuit: [21, 30] }

export function seedEmployees() {
  const out = []
  let n = 1
  for (const [role, r] of Object.entries(ROLES)) {
    for (let i = 0; i < r.n; i++) {
      const contract = role === 'direction' || role === 'adjoint' ? 'CDI' : CONTRACT()
      const hours = contract === 'Alternance' ? 24 : rnd() < 0.2 ? 28 : 35
      const first = pick(FIRST)
      const last = pick(LAST)
      const startY = 2008 + Math.floor(rnd() * 18)
      out.push({
        id: `EMP-${String(n++).padStart(3, '0')}`,
        first,
        last,
        role,
        dept: r.dept,
        contract,
        start: `${String(1 + Math.floor(rnd() * 27)).padStart(2, '0')}/${String(1 + Math.floor(rnd() * 12)).padStart(2, '0')}/${startY}`,
        end: contract === 'CDD' || contract === 'Intérim' ? `${String(1 + Math.floor(rnd() * 27)).padStart(2, '0')}/0${1 + Math.floor(rnd() * 8)}/2027` : null,
        hours,
        salary: Math.round(r.salary * (hours / 35) * (0.95 + rnd() * 0.15)),
        email: `${first}.${last}@carrefour-demo.fr`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''),
        phone: `06 ${Math.floor(10 + rnd() * 89)} ${Math.floor(10 + rnd() * 89)} ${Math.floor(10 + rnd() * 89)} ${Math.floor(10 + rnd() * 89)}`,
        rating: round2(3 + rnd() * 2),
        shift: role === 'security' ? (i % 3 === 0 ? 'nuit' : i % 2 ? 'matin' : 'soir') : role === 'cashier' || role === 'service' ? (i % 2 ? 'matin' : 'soir') : role === 'cleaner' ? (i % 2 ? 'matin' : 'nuit') : 'jour',
        restDays: [(i * 2 + role.length) % 7, (i * 2 + role.length + 3) % 7],
        // live performance counters (fed by the 3D simulation)
        kpi: { tasks: Math.floor(20 + rnd() * 40), customers: Math.floor(rnd() * 120), incidents: Math.floor(rnd() * 6), punctuality: Math.round(88 + rnd() * 12), hoursOT: 0 },
      })
    }
  }
  return out
}

export function seedAbsences(emps) {
  const types = ['Congé payé', 'RTT', 'Maladie', 'Formation', 'Congé payé']
  return Array.from({ length: 9 }, (_, i) => {
    const e = emps[Math.floor(rnd() * emps.length)]
    const from = 1 + Math.floor(rnd() * 10) - 3
    return { id: `ABS-${100 + i}`, empId: e.id, type: types[i % types.length], from, to: from + 1 + Math.floor(rnd() * 4), status: i < 3 ? 'En attente' : 'Approuvé', note: '' }
  })
}

export function seedOvertime(emps) {
  return Array.from({ length: 7 }, (_, i) => {
    const e = emps[Math.floor(rnd() * emps.length)]
    return { id: `HS-${200 + i}`, empId: e.id, day: -Math.floor(rnd() * 6), hours: [1, 1.5, 2, 3][i % 4], reason: pick(['Inventaire', 'Réception camion', 'Remplacement absence', 'Fermeture tardive', 'Mise en place promo']), status: i < 2 ? 'En attente' : 'Validé' }
  })
}

// ---- Sales history (120 days) ----
export function seedSalesHistory() {
  const weekday = [0.55, 0.85, 0.9, 0.95, 1.05, 1.15, 1.4] // Sun..Sat
  const days = []
  for (let d = -119; d <= 0; d++) {
    const date = dayDate(d)
    const f = weekday[date.getDay()] * (1 + 0.08 * Math.sin(d / 9)) * (0.92 + rnd() * 0.16)
    const revenue = round2(32000 * f) // ≈ 11 M€/year: mid-size hypermarket
    const byCat = {}
    let cogs = 0
    for (const dep of DEPARTMENTS) {
      if (dep.id === 'promotions') continue
      const share = PRODUCTS.filter((p) => p.cat === dep.id).reduce((a, p) => a + (p.price < 3 ? 1.6 : p.price < 10 ? 1 : 0.5), 0)
      byCat[dep.id] = share
    }
    const tot = Object.values(byCat).reduce((a, b) => a + b, 0)
    for (const k of Object.keys(byCat)) {
      byCat[k] = round2((byCat[k] / tot) * revenue)
      cogs += byCat[k] * (1 - (MARGIN[k] ?? 0.27))
    }
    days.push({ day: d, revenue, cogs: round2(cogs), tickets: Math.round(revenue / 38), items: Math.round(revenue / 3.9), byCat })
  }
  return days
}

/** Product performance over the last 30 days (units, revenue). */
export function seedProductTotals() {
  const out = {}
  for (const p of PRODUCTS) {
    const base = p.price < 3 ? 70 : p.price < 10 ? 38 : p.price < 50 ? 12 : 3
    const units = Math.round(base * (0.35 + rnd() * 1.3))
    out[p.id] = { units, revenue: round2(units * p.price) }
  }
  return out
}

export const EXPENSE_CATS = ['Salaires', 'Énergie', 'Loyer & charges', 'Marketing', 'Maintenance', 'Démarque', 'Logistique']
export function dailyExpenses(day, payroll, weatherFactor = 1) {
  return {
    Salaires: round2(payroll / 30),
    Énergie: round2((310 + 40 * Math.sin(day / 5)) * weatherFactor),
    'Loyer & charges': 260,
    Marketing: 45,
    Maintenance: round2(30 + (Math.abs(day) % 4) * 6),
    Démarque: round2(18 + (Math.abs(day) % 5) * 4),
    Logistique: 55,
  }
}

// ---- Expiry: batches for fresh departments ----
const FRESH = new Set(['fruits', 'boucherie', 'poissonnerie', 'laitiers', 'boulangerie', 'charcuterie', 'traiteur', 'rotisserie', 'boucherie_trad', 'surgeles', 'bio'])
export const isFresh = (p) => FRESH.has(p.cat)
export function seedBatches() {
  const out = []
  let n = 1
  for (const p of PRODUCTS) {
    if (!FRESH.has(p.cat)) continue
    const shelfLife = p.cat === 'boulangerie' || p.cat === 'rotisserie' ? 1 : p.cat === 'poissonnerie' ? 2 : p.cat === 'surgeles' ? 120 : p.cat === 'fruits' ? 6 : 8
    for (let k = 0; k < 2; k++) {
      out.push({ id: `LOT-${String(n++).padStart(4, '0')}`, pid: p.id, lot: `L${(26000 + Math.floor(rnd() * 9999)).toString(36).toUpperCase()}`, qty: 6 + Math.floor(rnd() * 20), dlc: 1 + Math.floor(rnd() * shelfLife) + k, type: p.cat === 'surgeles' ? 'DDM' : 'DLC', location: k ? 'Réserve' : 'Rayon', status: 'OK' })
    }
  }
  return out
}

// ---- Customers' claims ----
export function seedComplaints() {
  const subj = [['Produit abîmé à l’achat', 'Magasin'], ['Attente en caisse trop longue', 'Magasin'], ['Commande Drive incomplète', 'Drive'], ['Livraison en retard', 'Livraison'], ['Erreur de prix en rayon', 'Magasin'], ['Remboursement non reçu', 'Service client']]
  return subj.map(([t, c], i) => ({ id: `REC-${300 + i}`, day: -i, customer: `${pick(FIRST)} ${pick(LAST)}`, channel: c, subject: t, text: 'Réclamation enregistrée à l’accueil.', status: i < 3 ? 'Ouverte' : i < 5 ? 'En cours' : 'Résolue', priority: i % 3 === 0 ? 'Haute' : 'Normale' }))
}
export function seedReturns() {
  return Array.from({ length: 6 }, (_, i) => {
    const p = PRODUCTS[(i * 29 + 7) % PRODUCTS.length]
    return { id: `RET-${400 + i}`, day: -i, customer: `${pick(FIRST)} ${pick(LAST)}`, pid: p.id, qty: 1, reason: pick(['Produit défectueux', 'Erreur d’achat', 'Emballage endommagé', 'Date dépassée', 'Ne correspond pas']), status: i < 2 ? 'Demandé' : i < 4 ? 'Accepté' : 'Remboursé', amount: p.price, method: pick(['Carte bancaire', 'Espèces', 'Avoir']) }
  })
}

export function seedPurchaseOrders() {
  const out = []
  for (let i = 0; i < 10; i++) {
    const sup = SUPPLIERS[i % SUPPLIERS.length]
    const prods = PRODUCTS.filter((p) => sup.cats.includes(p.cat)).slice(0, 4)
    const lines = prods.map((p) => ({ pid: p.id, qty: 12 + Math.floor(rnd() * 36), cost: costOf(p) }))
    const total = round2(lines.reduce((a, l) => a + l.qty * l.cost, 0))
    const status = i < 2 ? 'Brouillon' : i < 4 ? 'Envoyée' : i < 5 ? 'En transit' : 'Livrée'
    out.push({ id: `BC-${2600 + i}`, supplierId: sup.id, lines, total, status, created: -i - 1, eta: -i + sup.lead })
  }
  return out
}
export function seedInvoices(pos) {
  return pos.filter((p) => p.status === 'Livrée').map((p, i) => ({ id: `FAF-${7100 + i}`, poId: p.id, supplierId: p.supplierId, amount: p.total, day: p.eta, due: p.eta + 30, status: i % 3 === 0 ? 'Payée' : 'À payer' }))
}

export const CATEGORY_LABEL = (id) => CATEGORIES[id]?.label ?? id
