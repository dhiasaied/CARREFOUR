// Commercial management: KPIs, promotions & campaigns, online orders, stock &
// expiry, purchasing, returns & complaints, reporting. Reads the live 3D
// simulation (sim) and the persistent back-office store (useBiz).
import { useMemo, useState } from 'react'
import { CATEGORIES, DEPARTMENTS, PRODUCTS, PRODUCTS_BY_ID } from '../../data/catalog'
import { ORDER_TYPES, clockLabel, createOrder, restock, sim } from '../../world/sim'
import { useBiz, empName } from '../../biz/store'
import { PROMO_TYPES, isLive, priceInfo } from '../../biz/pricing'
import { CATEGORY_LABEL, EXPENSE_CATS, costOf, dailyExpenses, dayLabel, isFresh, marginOf, supplierOf } from '../../biz/seed'
import { invoicePDF } from '../../biz/docs'
import { buildOrder } from '../../utils/money'
import { useTick } from '../Dashboard'
import { Icon } from '../icons'
import { Badge, Btn, Card, DataTable, Dialog, Field, RankBars, Select, Stat, TrendChart, eur, eur0, inputCls, num, pct } from './kit'

const pname = (id) => PRODUCTS_BY_ID[id]?.name ?? id
const DEPT_OPTS = DEPARTMENTS.filter((d) => d.id !== 'promotions').map((d) => [d.id, d.label])
const payrollOf = (emps) => emps.reduce((a, e) => a + e.salary * 1.42, 0) // gross + employer charges

/** Revenue, cost of goods, expenses and profit for the last n closed days (+ the n before, for trends). */
export function useFinance(n) {
  const salesDays = useBiz((s) => s.salesDays)
  const employees = useBiz((s) => s.employees)
  return useMemo(() => {
    const payroll = payrollOf(employees)
    // closed days only: today is still running and is shown live in its own KPI
    const all = salesDays.filter((d) => d.day < sim.day)
    const days = all.slice(-n)
    const prev = all.slice(-2 * n, -n)
    const withExp = (d) => {
      const ex = dailyExpenses(d.day, payroll, 1)
      const expenses = Object.values(ex).reduce((a, b) => a + b, 0)
      return { ...d, expenses, ex, profit: d.revenue - d.cogs - expenses }
    }
    return { days: days.map(withExp), prev: prev.map(withExp), payroll }
  }, [salesDays, employees, n])
}
const sum = (arr, k) => arr.reduce((a, d) => a + (d[k] || 0), 0)
const trend = (cur, prev) => (prev ? (cur - prev) / prev : 0)

export function Pilotage({ go }) {
  useTick(1000)
  const [period, setPeriod] = useState(30)
  const { days, prev } = useFinance(period)
  const totals = useBiz((s) => s.productTotals)
  const pos = useBiz((s) => s.purchaseOrders)
  const emps = useBiz((s) => s.employees)
  const orders = sim.orders
  const rev = sum(days, 'revenue')
  const profit = sum(days, 'profit')
  const ranked = useMemo(() => PRODUCTS.map((p) => ({ label: p.name, value: totals[p.id]?.revenue || 0, units: totals[p.id]?.units || 0 })).sort((a, b) => b.value - a.value), [totals])
  const exp = useMemo(() => {
    const o = Object.fromEntries(EXPENSE_CATS.map((k) => [k, 0]))
    for (const d of days) for (const k of EXPENSE_CATS) o[k] += d.ex[k]
    return EXPENSE_CATS.map((k) => ({ label: k, value: o[k] })).sort((a, b) => b.value - a.value)
  }, [days])
  const ruptures = PRODUCTS.filter((p) => sim.stock[p.index] === 0).length
  const best = [...emps].sort((a, b) => b.kpi.customers + b.kpi.tasks * 2 - (a.kpi.customers + a.kpi.tasks * 2)).slice(0, 5)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">Aujourd’hui {clockLabel()} — données temps réel du magasin 3D</p>
        <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold" role="group" aria-label="Période">
          {[[7, 'Semaine'], [30, 'Mois'], [90, 'Trimestre']].map(([n, l]) => (
            <button key={n} type="button" onClick={() => setPeriod(n)} className={`rounded-lg px-3 py-1.5 ${period === n ? 'bg-white text-crf-blue shadow' : 'text-slate-600'}`}>{l}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon="Wallet" label="CA du jour (live)" value={eur(sim.revenue)} sub={`${num(sim.tickets)} tickets · panier ${eur(sim.tickets ? sim.revenue / sim.tickets : 0)}`} />
        <Stat icon="TrendingUp" label={`CA ${period} j`} value={eur0(rev)} trend={trend(rev, sum(prev, 'revenue'))} sub="vs période préc." />
        <Stat icon="HandCoins" tone={profit >= 0 ? 'green' : 'red'} label={`Résultat net ${period} j`} value={eur0(profit)} trend={trend(profit, sum(prev, 'profit'))} sub={`marge ${pct(rev ? profit / rev : 0)}`} />
        <Stat icon="Coins" tone="amber" label={`Dépenses ${period} j`} value={eur0(sum(days, 'expenses'))} sub={`coût marchandises ${eur0(sum(days, 'cogs'))}`} />
        <Stat icon="ShoppingBag" label="Commandes en ligne" value={num(orders.length)} sub={`${orders.filter((o) => o.step < 3).length} en cours`} />
        <Stat icon="PackageX" tone={ruptures ? 'red' : 'green'} label="Ruptures en rayon" value={num(ruptures)} sub={<button type="button" className="font-bold text-crf-blue underline" onClick={() => go('stock')}>voir les stocks</button>} />
        <Stat icon="Truck" label="Livraisons fournisseurs" value={num(pos.filter((p) => ['Envoyée', 'En transit'].includes(p.status)).length)} sub={sim.truck?.state && sim.truck.state !== 'away' ? `camion au quai 2 : ${sim.truck.state === 'arriving' ? 'arrivée' : sim.truck.state === 'unloading' ? `déchargement ${sim.truck.unloaded}/${sim.truck.pallets}` : 'départ'}` : 'quai 2 libre'} />
        <Stat icon="Users" label="Personnel présent" value={num(sim.staffOnDuty || 0)} sub={`${sim.maxLanes ?? '–'} hôte(sse)s de caisse`} />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Chiffre d’affaires et résultat" icon="ChartColumn" className="xl:col-span-2">
          <TrendChart labels={days.map((d) => dayLabel(d.day))} series={[{ name: 'CA', data: days.map((d) => d.revenue) }, { name: 'Résultat', data: days.map((d) => Math.max(0, d.profit)), dashed: true }]} />
        </Card>
        <Card title="Répartition des dépenses" icon="Coins">
          <RankBars items={exp} tone="#fab219" />
        </Card>
        <Card title="Top 10 produits (30 j)" icon="TrendingUp">
          <RankBars items={ranked.slice(0, 10)} />
        </Card>
        <Card title="Flop 10 produits (30 j)" icon="TrendingDown">
          <RankBars items={ranked.slice(-10).reverse()} tone="#d03b3b" />
        </Card>
        <Card title="Performance du personnel" icon="UserCheck" actions={<Btn small kind="ghost" onClick={() => go('perf')}>Détail</Btn>}>
          <RankBars items={best.map((e) => ({ label: `${e.first} ${e.last}`, value: e.kpi.customers + e.kpi.tasks * 2 }))} fmt={(v) => `${num(v)} pts`} tone="#0ca30c" />
        </Card>
      </div>
    </div>
  )
}

// ---------------- Promotions & campaigns ----------------
function PromoForm({ initial, onClose }) {
  const save = useBiz((s) => s.savePromotion)
  const campaigns = useBiz((s) => s.campaigns)
  const [p, setP] = useState(initial || { name: '', type: 'percent', value: 15, x: 2, y: 1, targets: { products: [], cats: [] }, active: true, startH: 12, endH: 14, campaign: '' })
  const set = (k, v) => setP((x) => ({ ...x, [k]: v }))
  const [scope, setScope] = useState(p.targets.products.length ? 'product' : 'cat')
  return (
    <Dialog title={initial ? 'Modifier la promotion' : 'Nouvelle promotion'} onClose={onClose}>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => (e.preventDefault(), save(p), onClose())}>
        <Field label="Nom de l’opération" className="sm:col-span-2"><input required value={p.name} onChange={(e) => set('name', e.target.value)} className={inputCls} /></Field>
        <Field label="Mécanique"><Select value={p.type} onChange={(v) => set('type', v)} options={Object.entries(PROMO_TYPES)} /></Field>
        {p.type === 'bogo' ? (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Achetés"><input type="number" min="1" value={p.x} onChange={(e) => set('x', +e.target.value)} className={inputCls} /></Field>
            <Field label="Offerts"><input type="number" min="1" value={p.y} onChange={(e) => set('y', +e.target.value)} className={inputCls} /></Field>
          </div>
        ) : (
          <Field label={p.type === 'price' ? 'Nouveau prix (€)' : 'Réduction (%)'}><input type="number" min="1" step="0.01" value={p.value} onChange={(e) => set('value', +e.target.value)} className={inputCls} /></Field>
        )}
        {p.type === 'flash' && (
          <>
            <Field label="Début (heure)"><input type="number" min="0" max="24" step="0.25" value={p.startH} onChange={(e) => set('startH', +e.target.value)} className={inputCls} /></Field>
            <Field label="Fin (heure)"><input type="number" min="0" max="24" step="0.25" value={p.endH} onChange={(e) => set('endH', +e.target.value)} className={inputCls} /></Field>
          </>
        )}
        <Field label="Cible"><Select value={scope} onChange={(v) => (setScope(v), set('targets', { products: [], cats: [] }))} options={[['cat', 'Un rayon'], ['product', 'Un produit']]} /></Field>
        {scope === 'cat' ? (
          <Field label="Rayon"><Select value={p.targets.cats[0] || ''} onChange={(v) => set('targets', { products: [], cats: [v] })} options={[['', '— choisir —'], ...DEPT_OPTS]} /></Field>
        ) : (
          <Field label="Produit"><Select value={p.targets.products[0] || ''} onChange={(v) => set('targets', { products: [v], cats: [] })} options={[['', '— choisir —'], ...PRODUCTS.map((x) => [x.id, `${x.name} (${eur(x.price)})`])]} /></Field>
        )}
        <Field label="Campagne marketing"><Select value={p.campaign || ''} onChange={(v) => set('campaign', v)} options={[['', 'Aucune'], ...campaigns.map((c) => [c.id, c.name])]} /></Field>
        <label className="flex items-center gap-2 self-end text-sm font-semibold"><input type="checkbox" checked={p.active} onChange={(e) => set('active', e.target.checked)} className="h-4 w-4" /> Active immédiatement</label>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Btn kind="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="submit" icon="Check" disabled={!p.targets.products.length && !p.targets.cats.length}>Enregistrer</Btn>
        </div>
      </form>
      <p className="mt-3 text-xs text-slate-500">Les étiquettes électroniques des rayons, les prix en caisse et l’attractivité des produits pour les clients 3D sont mis à jour immédiatement.</p>
    </Dialog>
  )
}

function CampaignForm({ onClose }) {
  const save = useBiz((s) => s.saveCampaign)
  const [c, setC] = useState({ name: '', budget: 1000, channels: ['Écrans magasin'] })
  const CH = ['Écrans magasin', 'Annonces micro', 'Appli', 'SMS', 'Affichage', 'E-mail']
  return (
    <Dialog title="Nouvelle campagne marketing" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), save(c), onClose())}>
        <Field label="Nom"><input required value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} className={inputCls} /></Field>
        <Field label="Budget (€)"><input type="number" min="0" value={c.budget} onChange={(e) => setC({ ...c, budget: +e.target.value })} className={inputCls} /></Field>
        <fieldset>
          <legend className="text-xs font-semibold text-slate-600">Canaux</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {CH.map((ch) => (
              <label key={ch} className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
                <input type="checkbox" checked={c.channels.includes(ch)} onChange={(e) => setC({ ...c, channels: e.target.checked ? [...c.channels, ch] : c.channels.filter((x) => x !== ch) })} />
                {ch}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2"><Btn kind="ghost" onClick={onClose}>Annuler</Btn><Btn type="submit" icon="Check">Lancer</Btn></div>
      </form>
    </Dialog>
  )
}

export function Promotions() {
  useTick(2000)
  const promos = useBiz((s) => s.promotions)
  const campaigns = useBiz((s) => s.campaigns)
  const { togglePromotion, deletePromotion } = useBiz.getState()
  const [edit, setEdit] = useState(null)
  const [camp, setCamp] = useState(false)
  const target = (p) => [...(p.targets.products || []).map(pname), ...(p.targets.cats || []).map(CATEGORY_LABEL)].join(', ')
  const mech = (p) => (p.type === 'bogo' ? `${p.x} achetés + ${p.y} offert` : p.type === 'price' ? `Prix ${eur(p.value)}` : `−${p.value} %`) + (p.type === 'flash' ? ` · ${clockLabel(p.startH)}–${clockLabel(p.endH)}` : '')
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon="BadgePercent" label="Promotions en cours" value={promos.filter((p) => isLive(p)).length} sub={`${promos.length} au total`} />
        <Stat icon="ShoppingCart" label="Unités vendues en promo" value={num(promos.reduce((a, p) => a + p.units, 0))} />
        <Stat icon="Wallet" label="CA sous promotion" value={eur(promos.reduce((a, p) => a + p.revenue, 0))} />
        <Stat icon="Megaphone" label="Campagnes actives" value={campaigns.filter((c) => c.status === 'En cours').length} sub={`budget ${eur0(campaigns.reduce((a, c) => a + c.budget, 0))}`} />
      </div>
      <DataTable
        title="Promotions"
        icon="BadgePercent"
        name="promotions"
        actions={<Btn small icon="Plus" onClick={() => setEdit({})}>Nouvelle promotion</Btn>}
        filters={[{ key: 'type', label: 'Mécanique', options: Object.entries(PROMO_TYPES) }]}
        rows={promos}
        cols={[
          { key: 'name', label: 'Opération', render: (v) => <span className="font-semibold">{v}</span> },
          { key: (p) => PROMO_TYPES[p.type], label: 'Type' },
          { key: mech, label: 'Mécanique' },
          { key: target, label: 'Cible' },
          { key: (p) => (isLive(p) ? 'En cours' : p.active ? 'Programmée' : 'Inactif'), label: 'Statut', render: (v) => <Badge>{v}</Badge> },
          { key: 'units', label: 'Unités', align: 'right' },
          { key: 'revenue', label: 'CA', align: 'right', fmt: eur },
          {
            label: 'Actions',
            render: (_, p) => (
              <div className="flex gap-1">
                <Btn small kind={p.active ? 'ghost' : 'green'} onClick={() => togglePromotion(p.id)}>{p.active ? 'Désactiver' : 'Activer'}</Btn>
                <Btn small kind="ghost" icon="Pencil" title="Modifier" onClick={() => setEdit(p)} />
                <Btn small kind="ghost" icon="Trash2" title="Supprimer" onClick={() => deletePromotion(p.id)} />
              </div>
            ),
          },
        ]}
      />
      <DataTable
        title="Campagnes marketing"
        icon="Megaphone"
        name="campagnes"
        search={false}
        actions={<Btn small icon="Plus" onClick={() => setCamp(true)}>Nouvelle campagne</Btn>}
        rows={campaigns}
        cols={[
          { key: 'name', label: 'Campagne' },
          { key: (c) => c.channels.join(', '), label: 'Canaux' },
          { key: 'budget', label: 'Budget', align: 'right', fmt: eur0 },
          { key: 'spent', label: 'Dépensé', align: 'right', fmt: eur0 },
          { key: 'reach', label: 'Portée', align: 'right', fmt: num },
          { key: (c) => promos.filter((p) => p.campaign === c.id).reduce((a, p) => a + p.revenue, 0), label: 'CA généré', align: 'right', fmt: eur },
          { key: 'status', label: 'Statut', render: (v) => <Badge>{v}</Badge> },
        ]}
      />
      {edit && <PromoForm initial={edit.id ? edit : null} onClose={() => setEdit(null)} />}
      {camp && <CampaignForm onClose={() => setCamp(false)} />}
    </div>
  )
}

// ---------------- Online orders ----------------
const STEPS = { drive: ['Reçue', 'En préparation', 'Prête', 'Retirée'], clickcollect: ['Reçue', 'En préparation', 'Prête', 'Retirée'], livraison: ['Reçue', 'En préparation', 'En livraison', 'Livrée'] }
export function OnlineOrders() {
  useTick(1000)
  const emps = useBiz((s) => s.employees)
  const [type, setType] = useState('')
  const list = sim.orders.filter((o) => !type || o.type === type)
  const drivers = emps.filter((e) => e.role === 'driver')
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Object.entries(ORDER_TYPES).map(([k, l]) => <Stat key={k} icon={k === 'livraison' ? 'Truck' : k === 'drive' ? 'Car' : 'ShoppingBag'} label={l} value={sim.orders.filter((o) => o.type === k).length} sub={`${sim.orders.filter((o) => o.type === k && o.step < 3).length} en cours`} />)}
        <Stat icon="Wallet" label="CA en ligne" value={eur(sim.orders.reduce((a, o) => a + o.total, 0))} />
      </div>
      <Card
        title="Commandes en ligne — suivi temps réel"
        icon="ShoppingBag"
        actions={
          <>
            <Select value={type} onChange={setType} options={[['', 'Tous canaux'], ...Object.entries(ORDER_TYPES)]} className="w-auto" />
            {Object.entries(ORDER_TYPES).map(([k, l]) => <Btn key={k} small kind="outline" icon="Plus" onClick={() => createOrder(k)}>{l}</Btn>)}
          </>
        }
      >
        <ul className="space-y-2">
          {list.map((o) => (
            <li key={o.id} className="rounded-xl p-3 ring-1 ring-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-bold">{o.id} · {ORDER_TYPES[o.type]} {o.mine && <Badge tone="blue">client connecté</Badge>}</span>
                <span className="text-slate-500">{o.customer} · {o.items.length} art. · {eur(o.total)} · {o.slot}</span>
              </div>
              <ol className="mt-2 grid grid-cols-4 gap-1 text-[11px]">
                {STEPS[o.type].map((s, i) => (
                  <li key={s} className={`rounded px-1.5 py-1 text-center font-semibold ${i < o.step ? 'bg-emerald-50 text-emerald-800' : i === o.step ? 'bg-crf-blue text-white' : 'bg-slate-100 text-slate-400'}`}>{s}</li>
                ))}
              </ol>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1"><Icon name="ClipboardList" className="h-3.5 w-3.5" /> Préparateur : {o.preparer ? empName(emps, o.preparer) : 'à assigner'}</span>
                {o.type === 'livraison' && (
                  <span className="inline-flex items-center gap-1">
                    <Icon name="Truck" className="h-3.5 w-3.5" /> Livreur :
                    <select aria-label="Assigner un livreur" value={o.driver || ''} onChange={(e) => (o.driver = e.target.value)} className="rounded-lg border border-slate-300 px-1 py-0.5">
                      <option value="">à assigner</option>
                      {drivers.map((d) => <option key={d.id} value={d.id}>{d.first} {d.last}</option>)}
                    </select>
                    {o.eta && <span>· arrivée estimée {o.eta}</span>}
                  </span>
                )}
                <Btn small kind="ghost" icon="FileText" onClick={() => {
                  const cart = Object.fromEntries(o.items.map((l) => [l.id, l.qty]))
                  const order = buildOrder(cart)
                  invoicePDF({ id: o.id.replace('CMD', 'FAC'), day: sim.day, t: o.created, customer: { name: o.customer }, lines: order.lines, order, channel: ORDER_TYPES[o.type], payment: { method: 'Paiement en ligne (simulé)' } })
                }}>Facture PDF</Btn>
              </div>
            </li>
          ))}
          {!list.length && <li className="py-6 text-center text-sm text-slate-500">Aucune commande pour l’instant — utilisez les boutons pour en simuler.</li>}
        </ul>
      </Card>
    </div>
  )
}

// ---------------- Stock, expiry, damage, recalls ----------------
function stockState(p, reserve) {
  if (sim.blocked?.has(p.index)) return 'Rappel'
  const s = sim.stock[p.index]
  if (s === 0) return 'Rupture'
  if (s < sim.capacity[p.index] * 0.25) return 'Bas'
  if ((reserve[p.id] || 0) < (p.price > 100 ? 2 : 10)) return 'Réserve basse'
  return 'OK'
}
const STOCK_TONE = { Rappel: 'red', Rupture: 'red', Bas: 'amber', 'Réserve basse': 'amber', OK: 'green' }

function DamageForm({ onClose }) {
  const declare = useBiz((s) => s.declareDamage)
  const [d, setD] = useState({ pid: PRODUCTS[0].id, qty: 1, reason: 'Casse en rayon' })
  return (
    <Dialog title="Déclarer de la casse / démarque" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), declare(d.pid, d.qty, d.reason), onClose())}>
        <Field label="Produit"><Select value={d.pid} onChange={(v) => setD({ ...d, pid: v })} options={PRODUCTS.map((p) => [p.id, p.name])} /></Field>
        <Field label="Quantité"><input type="number" min="1" value={d.qty} onChange={(e) => setD({ ...d, qty: +e.target.value })} className={inputCls} /></Field>
        <Field label="Motif"><Select value={d.reason} onChange={(v) => setD({ ...d, reason: v })} options={['Casse en rayon', 'Emballage endommagé', 'Chaîne du froid rompue', 'Vol constaté', 'Produit abîmé à la réception']} /></Field>
        <div className="flex justify-end gap-2"><Btn kind="ghost" onClick={onClose}>Annuler</Btn><Btn type="submit" kind="red" icon="PackageX">Déclarer</Btn></div>
      </form>
    </Dialog>
  )
}
function RecallForm({ onClose }) {
  const create = useBiz((s) => s.createRecall)
  const [r, setR] = useState({ pid: PRODUCTS[0].id, reason: 'Présence possible de Listeria' })
  return (
    <Dialog title="Lancer un rappel produit" onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), create(r.pid, r.reason), onClose())}>
        <Field label="Produit"><Select value={r.pid} onChange={(v) => setR({ ...r, pid: v })} options={PRODUCTS.map((p) => [p.id, p.name])} /></Field>
        <Field label="Motif"><input required value={r.reason} onChange={(e) => setR({ ...r, reason: e.target.value })} className={inputCls} /></Field>
        <p className="rounded-xl bg-red-50 p-3 text-xs text-red-800">Le produit est immédiatement retiré des rayons 3D, bloqué en caisse et les clients sont notifiés dans l’appli.</p>
        <div className="flex justify-end gap-2"><Btn kind="ghost" onClick={onClose}>Annuler</Btn><Btn type="submit" kind="red" icon="ShieldAlert">Lancer le rappel</Btn></div>
      </form>
    </Dialog>
  )
}

export function Stock() {
  useTick(1500)
  const reserve = useBiz((s) => s.reserve)
  const batches = useBiz((s) => s.batches)
  const damaged = useBiz((s) => s.damaged)
  const recalls = useBiz((s) => s.recalls)
  const { markdownBatch, withdrawBatch, closeRecall } = useBiz.getState()
  const [dlg, setDlg] = useState(null)
  const rows = PRODUCTS.map((p) => ({ id: p.id, p, name: p.name, cat: p.cat, shelf: sim.stock[p.index], cap: sim.capacity[p.index], reserve: reserve[p.id] || 0, state: stockState(p, reserve), price: priceInfo(p).price }))
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon="PackageX" tone="red" label="Ruptures" value={rows.filter((r) => r.state === 'Rupture').length} />
        <Stat icon="Package" tone="amber" label="Stocks bas" value={rows.filter((r) => r.state === 'Bas' || r.state === 'Réserve basse').length} />
        <Stat icon="Timer" tone="amber" label="Lots à date courte (≤ 1 j)" value={batches.filter((b) => b.status !== 'Retiré' && b.dlc - sim.day <= 1).length} />
        <Stat icon="Boxes" label="Valeur stock (coût)" value={eur0(rows.reduce((a, r) => a + (r.shelf + r.reserve) * costOf(r.p), 0))} />
      </div>
      <DataTable
        title="Stocks rayon & réserve"
        icon="Boxes"
        name="stocks"
        filters={[{ key: 'state', label: 'État', options: Object.keys(STOCK_TONE) }, { key: 'cat', label: 'Rayon', options: DEPT_OPTS }]}
        actions={<><Btn small kind="outline" icon="PackageX" onClick={() => setDlg('damage')}>Casse</Btn><Btn small kind="red" icon="ShieldAlert" onClick={() => setDlg('recall')}>Rappel produit</Btn></>}
        rows={rows}
        cols={[
          { key: 'name', label: 'Produit', render: (v) => <span className="font-semibold">{v}</span> },
          { key: (r) => CATEGORY_LABEL(r.cat), label: 'Rayon' },
          { key: 'shelf', label: 'Rayon (u.)', align: 'right', render: (v, r) => `${v} / ${r.cap}` },
          { key: 'reserve', label: 'Réserve', align: 'right' },
          { key: 'price', label: 'Prix', align: 'right', fmt: eur },
          { key: 'state', label: 'État', render: (v) => <Badge tone={STOCK_TONE[v]}>{v}</Badge> },
          { label: 'Action', render: (_, r) => <Btn small kind="ghost" icon="RefreshCcw" disabled={r.shelf >= r.cap || !r.reserve || r.state === 'Rappel'} onClick={() => restock(r.p.index)}>Réassort</Btn> },
        ]}
      />
      <DataTable
        title="Dates limites (DLC / DDM) — produits frais"
        icon="CalendarClock"
        name="dlc"
        filters={[{ key: 'status', label: 'Statut', options: ['OK', 'Démarqué', 'Retiré'] }, { key: 'location', label: 'Emplacement', options: ['Rayon', 'Réserve'] }]}
        rows={[...batches].sort((a, b) => a.dlc - b.dlc)}
        cols={[
          { key: (b) => pname(b.pid), label: 'Produit' },
          { key: 'lot', label: 'Lot' },
          { key: 'type', label: 'Type' },
          { key: 'qty', label: 'Qté', align: 'right' },
          { key: 'location', label: 'Emplacement' },
          { key: (b) => b.dlc - sim.day, label: 'Échéance', render: (v, b) => <span className={v < 0 ? 'font-bold text-crf-red' : v <= 1 ? 'font-bold text-amber-700' : ''}>{dayLabel(b.dlc)} ({v < 0 ? 'dépassée' : v === 0 ? 'aujourd’hui' : `J+${v}`})</span>, fmt: (v, b) => `${dayLabel(b.dlc)}` },
          { key: 'status', label: 'Statut', render: (v) => <Badge>{v}</Badge> },
          { label: 'Actions', render: (_, b) => b.status !== 'Retiré' && <div className="flex gap-1"><Btn small kind="ghost" disabled={b.status === 'Démarqué'} onClick={() => markdownBatch(b.id)}>Anti-gaspi −30 %</Btn><Btn small kind="ghost" onClick={() => withdrawBatch(b.id, 'Retrait manuel')}>Retirer</Btn></div> },
        ]}
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <DataTable title="Casse & démarque" icon="PackageX" name="demarque" search={false} pageSize={6} rows={damaged} cols={[{ key: (d) => pname(d.pid), label: 'Produit' }, { key: 'qty', label: 'Qté', align: 'right' }, { key: 'reason', label: 'Motif' }, { key: (d) => dayLabel(d.day), label: 'Jour' }, { key: 'cost', label: 'Coût', align: 'right', fmt: eur }]} empty="Aucune casse déclarée" />
        <DataTable title="Rappels produits" icon="ShieldAlert" name="rappels" search={false} pageSize={6} rows={recalls} cols={[{ key: (r) => pname(r.pid), label: 'Produit' }, { key: 'reason', label: 'Motif' }, { key: 'removed', label: 'Retirés', align: 'right' }, { key: 'status', label: 'Statut', render: (v) => <Badge>{v}</Badge> }, { label: 'Action', render: (_, r) => r.status === 'Actif' && <Btn small kind="ghost" onClick={() => closeRecall(r.id)}>Clôturer</Btn> }]} empty="Aucun rappel en cours" />
      </div>
      {dlg === 'damage' && <DamageForm onClose={() => setDlg(null)} />}
      {dlg === 'recall' && <RecallForm onClose={() => setDlg(null)} />}
    </div>
  )
}

// ---------------- Purchasing: suppliers, purchase orders, invoices, payments ----------------
function POForm({ onClose }) {
  const suppliers = useBiz((s) => s.suppliers)
  const create = useBiz((s) => s.createPO)
  const [sid, setSid] = useState(suppliers[0].id)
  const sup = suppliers.find((s) => s.id === sid)
  const prods = PRODUCTS.filter((p) => sup.cats.includes(p.cat))
  const [qty, setQty] = useState({})
  const lines = prods.filter((p) => qty[p.id] > 0).map((p) => ({ pid: p.id, qty: qty[p.id], cost: costOf(p) }))
  return (
    <Dialog title="Nouveau bon de commande" onClose={onClose} wide>
      <Field label="Fournisseur"><Select value={sid} onChange={(v) => (setSid(v), setQty({}))} options={suppliers.map((s) => [s.id, `${s.name} — délai ${s.lead} j`])} /></Field>
      <div className="mt-3 max-h-72 overflow-y-auto rounded-xl ring-1 ring-slate-200">
        <table className="w-full text-sm">
          <tbody>
            {prods.map((p) => (
              <tr key={p.id} className="border-b border-slate-100">
                <td className="px-3 py-1.5">{p.name}</td>
                <td className="px-3 py-1.5 text-right text-slate-500">réserve {useBiz.getState().reserve[p.id] || 0}</td>
                <td className="px-3 py-1.5 text-right tabular-nums">{eur(costOf(p))}</td>
                <td className="w-24 px-3 py-1.5"><input type="number" min="0" aria-label={`Quantité ${p.name}`} value={qty[p.id] || ''} onChange={(e) => setQty({ ...qty, [p.id]: +e.target.value })} className={`${inputCls} py-1`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">Total HT : {eur(lines.reduce((a, l) => a + l.qty * l.cost, 0))}</p>
        <div className="flex gap-2">
          <Btn kind="ghost" disabled={!lines.length} onClick={() => (create(sid, lines, 'Brouillon'), onClose())}>Brouillon</Btn>
          <Btn icon="Mail" disabled={!lines.length} onClick={() => (create(sid, lines, 'Envoyée'), onClose())}>Envoyer au fournisseur</Btn>
        </div>
      </div>
    </Dialog>
  )
}

export function Purchasing() {
  useTick(2000)
  const suppliers = useBiz((s) => s.suppliers)
  const pos = useBiz((s) => s.purchaseOrders)
  const invoices = useBiz((s) => s.invoices)
  const payments = useBiz((s) => s.payments)
  const { setPOStatus, payInvoice } = useBiz.getState()
  const [form, setForm] = useState(false)
  const supName = (id) => suppliers.find((s) => s.id === id)?.name ?? id
  const due = invoices.filter((i) => i.status === 'À payer')
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon="Factory" label="Fournisseurs" value={suppliers.length} />
        <Stat icon="ClipboardList" label="Commandes ouvertes" value={pos.filter((p) => !['Livrée', 'Facturée'].includes(p.status)).length} />
        <Stat icon="Receipt" tone="amber" label="Factures à payer" value={eur0(due.reduce((a, i) => a + i.amount, 0))} sub={`${due.length} facture(s), ${due.filter((i) => i.due < sim.day).length} en retard`} />
        <Stat icon="Landmark" tone="green" label="Paiements effectués" value={eur0(payments.reduce((a, p) => a + p.amount, 0))} />
      </div>
      <DataTable
        title="Bons de commande"
        icon="ClipboardList"
        name="bons-de-commande"
        actions={<Btn small icon="Plus" onClick={() => setForm(true)}>Nouveau bon</Btn>}
        filters={[{ key: 'status', label: 'Statut', options: ['Brouillon', 'Envoyée', 'En transit', 'Livrée'] }, { key: 'supplierId', label: 'Fournisseur', options: suppliers.map((s) => [s.id, s.name]) }]}
        rows={pos}
        cols={[
          { key: 'id', label: 'N°', render: (v) => <span className="font-mono text-xs font-bold">{v}</span> },
          { key: (p) => supName(p.supplierId), label: 'Fournisseur' },
          { key: (p) => p.lines.length, label: 'Réf.', align: 'right' },
          { key: 'total', label: 'Montant HT', align: 'right', fmt: eur },
          { key: (p) => dayLabel(p.created), label: 'Créé' },
          { key: (p) => dayLabel(p.eta), label: 'Livraison prévue' },
          { key: 'status', label: 'Statut', render: (v, p) => <span className="inline-flex items-center gap-1"><Badge>{v}</Badge>{sim.truck?.poId === p.id && sim.truck.state !== 'away' && <Icon name="Truck" className="h-4 w-4 text-crf-blue" label="Camion au quai" />}</span> },
          { label: 'Action', render: (_, p) => (p.status === 'Brouillon' ? <Btn small icon="Mail" onClick={() => setPOStatus(p.id, 'Envoyée')}>Envoyer</Btn> : p.status === 'Envoyée' ? <Btn small kind="ghost" onClick={() => setPOStatus(p.id, 'En transit')}>Expédiée</Btn> : null) },
        ]}
      />
      <div className="grid gap-4 xl:grid-cols-2">
        <DataTable
          title="Factures fournisseurs"
          icon="Receipt"
          name="factures-fournisseurs"
          pageSize={8}
          filters={[{ key: 'status', label: 'Statut', options: ['À payer', 'Payée'] }]}
          rows={invoices}
          cols={[
            { key: 'id', label: 'N°' },
            { key: (i) => supName(i.supplierId), label: 'Fournisseur' },
            { key: 'amount', label: 'Montant', align: 'right', fmt: eur },
            { key: (i) => dayLabel(i.due), label: 'Échéance', render: (v, i) => <span className={i.status === 'À payer' && i.due < sim.day ? 'font-bold text-crf-red' : ''}>{v}</span> },
            { key: 'status', label: 'Statut', render: (v) => <Badge>{v}</Badge> },
            { label: 'Action', render: (_, i) => i.status === 'À payer' && <Btn small kind="green" icon="Landmark" onClick={() => payInvoice(i.id)}>Payer</Btn> },
          ]}
        />
        <DataTable
          title="Fournisseurs"
          icon="Factory"
          name="fournisseurs"
          pageSize={8}
          rows={suppliers}
          cols={[
            { key: 'name', label: 'Nom', render: (v) => <span className="font-semibold">{v}</span> },
            { key: 'contact', label: 'Contact' },
            { key: 'phone', label: 'Téléphone' },
            { key: 'lead', label: 'Délai (j)', align: 'right' },
            { key: 'onTime', label: 'À l’heure', align: 'right', fmt: (v) => `${v} %` },
            { key: 'rating', label: 'Note', align: 'right', fmt: (v) => `${v}/5` },
          ]}
        />
      </div>
      <DataTable title="Paiements" icon="Landmark" name="paiements" search={false} pageSize={6} rows={payments} cols={[{ key: 'id', label: 'N°' }, { key: 'invoiceId', label: 'Facture' }, { key: 'amount', label: 'Montant', align: 'right', fmt: eur }, { key: 'method', label: 'Mode' }, { key: (p) => dayLabel(p.day), label: 'Jour' }]} empty="Aucun paiement enregistré" />
      {form && <POForm onClose={() => setForm(false)} />}
    </div>
  )
}

// ---------------- Returns, refunds, complaints ----------------
function ReturnForm({ onClose }) {
  const save = useBiz((s) => s.saveReturn)
  const [r, setR] = useState({ customer: '', pid: PRODUCTS[0].id, qty: 1, reason: 'Produit défectueux', method: 'Carte bancaire', status: 'Demandé' })
  return (
    <Dialog title="Enregistrer un retour" onClose={onClose}>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => (e.preventDefault(), save({ ...r, amount: PRODUCTS_BY_ID[r.pid].price }), onClose())}>
        <Field label="Client" className="sm:col-span-2"><input required value={r.customer} onChange={(e) => setR({ ...r, customer: e.target.value })} className={inputCls} /></Field>
        <Field label="Produit" className="sm:col-span-2"><Select value={r.pid} onChange={(v) => setR({ ...r, pid: v })} options={PRODUCTS.map((p) => [p.id, `${p.name} (${eur(p.price)})`])} /></Field>
        <Field label="Quantité"><input type="number" min="1" value={r.qty} onChange={(e) => setR({ ...r, qty: +e.target.value })} className={inputCls} /></Field>
        <Field label="Motif"><Select value={r.reason} onChange={(v) => setR({ ...r, reason: v })} options={['Produit défectueux', 'Erreur d’achat', 'Emballage endommagé', 'Date dépassée', 'Ne correspond pas', 'Rappel produit']} /></Field>
        <Field label="Remboursement"><Select value={r.method} onChange={(v) => setR({ ...r, method: v })} options={['Carte bancaire', 'Espèces', 'Avoir']} /></Field>
        <div className="flex items-end justify-end gap-2"><Btn kind="ghost" onClick={onClose}>Annuler</Btn><Btn type="submit" icon="Check">Enregistrer</Btn></div>
      </form>
    </Dialog>
  )
}
function ComplaintForm({ onClose }) {
  const add = useBiz((s) => s.addComplaint)
  const [c, setC] = useState({ customer: '', channel: 'Magasin', subject: '', text: '', priority: 'Normale' })
  return (
    <Dialog title="Nouvelle réclamation client" onClose={onClose}>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => (e.preventDefault(), add(c), onClose())}>
        <Field label="Client"><input required value={c.customer} onChange={(e) => setC({ ...c, customer: e.target.value })} className={inputCls} /></Field>
        <Field label="Canal"><Select value={c.channel} onChange={(v) => setC({ ...c, channel: v })} options={['Magasin', 'Drive', 'Livraison', 'Service client', 'Appli']} /></Field>
        <Field label="Objet" className="sm:col-span-2"><input required value={c.subject} onChange={(e) => setC({ ...c, subject: e.target.value })} className={inputCls} /></Field>
        <Field label="Détail" className="sm:col-span-2"><textarea rows="3" value={c.text} onChange={(e) => setC({ ...c, text: e.target.value })} className={inputCls} /></Field>
        <Field label="Priorité"><Select value={c.priority} onChange={(v) => setC({ ...c, priority: v })} options={['Basse', 'Normale', 'Haute']} /></Field>
        <div className="flex items-end justify-end gap-2"><Btn kind="ghost" onClick={onClose}>Annuler</Btn><Btn type="submit" icon="Check">Créer</Btn></div>
      </form>
    </Dialog>
  )
}

export function Returns() {
  const returns = useBiz((s) => s.returns)
  const complaints = useBiz((s) => s.complaints)
  const { saveReturn, refund, setComplaint } = useBiz.getState()
  const [dlg, setDlg] = useState(null)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat icon="Undo2" label="Retours en attente" value={returns.filter((r) => r.status === 'Demandé').length} tone="amber" />
        <Stat icon="Wallet" label="Remboursé" value={eur(returns.filter((r) => r.status === 'Remboursé').reduce((a, r) => a + r.amount * r.qty, 0))} />
        <Stat icon="MessageCircle" label="Réclamations ouvertes" value={complaints.filter((c) => c.status !== 'Résolue').length} tone="red" />
        <Stat icon="CheckCircle2" tone="green" label="Taux de résolution" value={pct(complaints.length ? complaints.filter((c) => c.status === 'Résolue').length / complaints.length : 1)} />
      </div>
      <DataTable
        title="Retours & remboursements"
        icon="Undo2"
        name="retours"
        actions={<Btn small icon="Plus" onClick={() => setDlg('ret')}>Nouveau retour</Btn>}
        filters={[{ key: 'status', label: 'Statut', options: ['Demandé', 'Accepté', 'Refusé', 'Remboursé'] }]}
        rows={returns}
        cols={[
          { key: 'id', label: 'N°' },
          { key: 'customer', label: 'Client' },
          { key: (r) => pname(r.pid), label: 'Produit' },
          { key: 'qty', label: 'Qté', align: 'right' },
          { key: (r) => r.amount * r.qty, label: 'Montant', align: 'right', fmt: eur },
          { key: 'reason', label: 'Motif' },
          { key: 'method', label: 'Mode' },
          { key: 'status', label: 'Statut', render: (v) => <Badge>{v}</Badge> },
          {
            label: 'Actions',
            render: (_, r) => (
              <div className="flex gap-1">
                {r.status === 'Demandé' && <Btn small kind="ghost" onClick={() => saveReturn({ ...r, status: 'Accepté' })}>Accepter</Btn>}
                {r.status === 'Demandé' && <Btn small kind="ghost" onClick={() => saveReturn({ ...r, status: 'Refusé' })}>Refuser</Btn>}
                {r.status === 'Accepté' && <Btn small kind="green" icon="Wallet" onClick={() => refund(r.id)}>Rembourser</Btn>}
              </div>
            ),
          },
        ]}
      />
      <DataTable
        title="Réclamations clients"
        icon="MessageCircle"
        name="reclamations"
        actions={<Btn small icon="Plus" onClick={() => setDlg('rec')}>Nouvelle réclamation</Btn>}
        filters={[{ key: 'status', label: 'Statut', options: ['Ouverte', 'En cours', 'Résolue'] }, { key: 'channel', label: 'Canal', options: ['Magasin', 'Drive', 'Livraison', 'Service client', 'Appli'] }, { key: 'priority', label: 'Priorité', options: ['Basse', 'Normale', 'Haute'] }]}
        rows={complaints}
        cols={[
          { key: 'id', label: 'N°' },
          { key: (c) => dayLabel(c.day), label: 'Jour' },
          { key: 'customer', label: 'Client' },
          { key: 'channel', label: 'Canal' },
          { key: 'subject', label: 'Objet', render: (v, c) => <span title={c.text}>{v}</span> },
          { key: 'priority', label: 'Priorité', render: (v) => <Badge>{v}</Badge> },
          { key: 'status', label: 'Statut', render: (v) => <Badge>{v}</Badge> },
          { label: 'Actions', render: (_, c) => c.status !== 'Résolue' && <div className="flex gap-1">{c.status === 'Ouverte' && <Btn small kind="ghost" onClick={() => setComplaint(c.id, { status: 'En cours' })}>Prendre en charge</Btn>}<Btn small kind="green" onClick={() => setComplaint(c.id, { status: 'Résolue' })}>Résoudre</Btn></div> },
        ]}
      />
      {dlg === 'ret' && <ReturnForm onClose={() => setDlg(null)} />}
      {dlg === 'rec' && <ComplaintForm onClose={() => setDlg(null)} />}
    </div>
  )
}

// ---------------- Reporting ----------------
export function Reports() {
  const [period, setPeriod] = useState(30)
  const [dept, setDept] = useState('')
  const { days } = useFinance(period)
  const totals = useBiz((s) => s.productTotals)
  const posSales = useBiz((s) => s.posSales)
  const catTotals = useMemo(() => {
    const o = {}
    for (const d of days) for (const [k, v] of Object.entries(d.byCat || {})) o[k] = (o[k] || 0) + v
    return Object.entries(o).map(([k, v]) => ({ label: CATEGORY_LABEL(k), id: k, value: v })).sort((a, b) => b.value - a.value)
  }, [days])
  const prodRows = PRODUCTS.filter((p) => !dept || p.cat === dept).map((p) => {
    const t = totals[p.id] || { units: 0, revenue: 0 }
    return { id: p.id, name: p.name, cat: CATEGORY_LABEL(p.cat), supplier: supplierOf(p).name, units: t.units, revenue: t.revenue, margin: t.revenue * marginOf(p), fresh: isFresh(p) ? 'Oui' : 'Non' }
  })
  return (
    <div className="space-y-4">
      <Card title="Filtres du rapport" icon="Filter">
        <div className="flex flex-wrap gap-3">
          <Field label="Période"><Select value={period} onChange={(v) => setPeriod(+v)} options={[[7, '7 derniers jours'], [30, '30 derniers jours'], [90, '90 derniers jours'], [120, '120 derniers jours']]} /></Field>
          <Field label="Rayon"><Select value={dept} onChange={setDept} options={[['', 'Tous les rayons'], ...DEPT_OPTS]} /></Field>
        </div>
      </Card>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card title={dept ? `CA du rayon ${CATEGORY_LABEL(dept)}` : 'CA, coût d’achat et dépenses'} icon="ChartColumn" className="xl:col-span-2">
          <TrendChart labels={days.map((d) => dayLabel(d.day))} series={dept ? [{ name: 'CA rayon', data: days.map((d) => d.byCat?.[dept] || 0) }] : [{ name: 'CA', data: days.map((d) => d.revenue) }, { name: 'Coût d’achat', data: days.map((d) => d.cogs), dashed: true }, { name: 'Dépenses', data: days.map((d) => d.expenses), dashed: true }]} />
        </Card>
        <Card title="CA par rayon" icon="Layers">
          <RankBars items={catTotals.slice(0, 12)} />
        </Card>
      </div>
      <DataTable
        title="Ventes journalières"
        icon="Calendar"
        name="ventes-journalieres"
        search={false}
        rows={[...days].reverse()}
        rowKey={(d) => d.day}
        cols={[
          { key: (d) => dayLabel(d.day), label: 'Jour' },
          { key: 'revenue', label: 'CA TTC', align: 'right', fmt: eur },
          { key: 'tickets', label: 'Tickets', align: 'right', fmt: num },
          { key: (d) => (d.tickets ? d.revenue / d.tickets : 0), label: 'Panier moyen', align: 'right', fmt: eur },
          { key: 'cogs', label: 'Coût d’achat', align: 'right', fmt: eur },
          { key: 'expenses', label: 'Dépenses', align: 'right', fmt: eur },
          { key: 'profit', label: 'Résultat', align: 'right', fmt: eur, render: (v) => <span className={v < 0 ? 'font-bold text-crf-red' : 'font-bold text-emerald-700'}>{eur(v)}</span> },
        ]}
      />
      <DataTable
        title="Performance produits (30 j)"
        icon="Package"
        name="produits"
        filters={[{ key: 'fresh', label: 'Frais', options: ['Oui', 'Non'] }]}
        rows={prodRows}
        cols={[
          { key: 'name', label: 'Produit' },
          { key: 'cat', label: 'Rayon' },
          { key: 'supplier', label: 'Fournisseur' },
          { key: 'units', label: 'Unités', align: 'right', fmt: num },
          { key: 'revenue', label: 'CA', align: 'right', fmt: eur },
          { key: 'margin', label: 'Marge brute', align: 'right', fmt: eur },
        ]}
      />
      <DataTable
        title="Tickets de caisse (caisse back-office)"
        icon="Receipt"
        name="tickets"
        rows={posSales}
        cols={[{ key: 'id', label: 'Ticket' }, { key: (t) => `${dayLabel(t.day)} ${t.t}`, label: 'Date' }, { key: 'channel', label: 'Canal' }, { key: (t) => t.lines.length, label: 'Lignes', align: 'right' }, { key: (t) => t.payment?.method, label: 'Paiement' }, { key: 'total', label: 'Total', align: 'right', fmt: eur }]}
        empty="Aucun ticket encaissé depuis la caisse de gestion"
      />
    </div>
  )
}
