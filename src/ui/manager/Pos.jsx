// Back-office point of sale: scan/search items, promotions applied by the
// pricing engine, simulated card / contactless / cash payment, automatic
// receipt with barcode + QR (PDF) and A4 invoice. Sales update the live store
// (shelf stock, revenue, tickets), product statistics and the cashier's KPIs.
import { useMemo, useState } from 'react'
import { PRODUCTS, PRODUCTS_BY_ID } from '../../data/catalog'
import { clockLabel, recordSale as simSale, sim } from '../../world/sim'
import { useBiz } from '../../biz/store'
import { priceInfo } from '../../biz/pricing'
import { receiptPDF, invoicePDF } from '../../biz/docs'
import { buildOrder } from '../../utils/money'
import { staffOnDuty } from '../../biz/engine'
import { sfx } from '../../audio/engine'
import { Icon } from '../icons'
import { Badge, Btn, Card, Field, Select, eur, inputCls } from './kit'

const METHODS = [
  ['card', 'Carte bancaire', 'CreditCard'],
  ['nfc', 'Sans contact', 'Nfc'],
  ['cash', 'Espèces', 'Banknote'],
]
const ean = (p) => String(3560070000000 + p.index * 7919).slice(0, 13)

export default function Pos() {
  const employees = useBiz((s) => s.employees)
  useBiz((s) => s.promotions) // re-price when promotions change
  const record = useBiz((s) => s.recordSale)
  const cashiers = useMemo(() => {
    const on = staffOnDuty().filter((e) => e.role === 'cashier')
    return on.length ? on : employees.filter((e) => e.role === 'cashier')
  }, [employees])
  const [cashier, setCashier] = useState(cashiers[0]?.id || '')
  const [q, setQ] = useState('')
  const [cart, setCart] = useState({})
  const [method, setMethod] = useState('card')
  const [given, setGiven] = useState('')
  const [last, setLast] = useState(null)
  const [msg, setMsg] = useState('')

  const order = useMemo(() => buildOrder(cart), [cart])
  const found = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return PRODUCTS.filter((p) => p.promo || priceInfo(p).promo).slice(0, 18)
    return PRODUCTS.filter((p) => p.name.toLowerCase().includes(s) || p.brand?.toLowerCase().includes(s) || ean(p).startsWith(s)).slice(0, 18)
  }, [q])

  const add = (p, n = 1) => {
    if (sim.blocked?.has(p.index)) return setMsg(`${p.name} est sous rappel produit : vente bloquée.`)
    setMsg('')
    sfx('scan')
    setCart((c) => ({ ...c, [p.id]: Math.max(0, +((c[p.id] || 0) + n).toFixed(3)) }))
  }
  const scan = (e) => {
    e.preventDefault()
    const exact = PRODUCTS.find((p) => ean(p) === q.trim())
    if (exact) {
      add(exact)
      setQ('')
    } else if (found.length === 1) {
      add(found[0])
      setQ('')
    }
  }
  const cashGiven = parseFloat(String(given).replace(',', '.')) || 0
  const canPay = order.lines.length > 0 && (method !== 'cash' || cashGiven >= order.totalTTC)

  const pay = () => {
    if (!canPay) return
    const emp = employees.find((e) => e.id === cashier)
    const payment = {
      method: METHODS.find((m) => m[0] === method)[1],
      paid: method === 'cash' ? cashGiven : order.totalTTC,
      change: method === 'cash' ? Math.round((cashGiven - order.totalTTC) * 100) / 100 : 0,
      auth: method === 'cash' ? null : 'SIM-' + Math.random().toString(36).slice(2, 8).toUpperCase(),
    }
    const tx = record({ lines: order.lines, total: order.totalTTC, channel: 'Caisse back-office', cashierId: cashier || null, payment })
    // the live store sees the sale: shelf stock, revenue, tickets
    for (const l of order.lines) simSale(PRODUCTS_BY_ID[l.id].index, l.qty, 'caisse', l.unitPrice)
    sim.revenue += order.totalTTC - order.lines.reduce((a, l) => a + l.unitPrice * l.qty, 0)
    sim.tickets++
    setLast({ ...tx, order, cashier: emp ? `${emp.first} ${emp.last[0]}.` : null, lane: 'BO' })
    setCart({})
    setGiven('')
    sfx('clank', 0.4)
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
      <div className="space-y-4">
        <Card title="Saisie articles" icon="ScanBarcode" actions={<Field label=""><Select value={cashier} onChange={setCashier} options={[['', 'Hôte(sse) de caisse'], ...cashiers.map((e) => [e.id, `${e.first} ${e.last}`])]} /></Field>}>
          <form onSubmit={scan} className="relative">
            <Icon name="ScanLine" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Scanner un code EAN ou rechercher un produit…" aria-label="Code-barres ou nom du produit" className={`${inputCls} py-3 pl-11 text-base`} />
          </form>
          {msg && <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-sm font-semibold text-red-800"><Icon name="AlertTriangle" className="h-4 w-4" />{msg}</p>}
          <ul className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3">
            {found.map((p) => {
              const pi = priceInfo(p)
              return (
                <li key={p.id}>
                  <button type="button" onClick={() => add(p, p.unit === 'kg' ? 0.5 : 1)} className="flex h-full w-full flex-col rounded-xl p-2.5 text-left ring-1 ring-slate-200 transition hover:bg-crf-sky hover:ring-crf-blue/40">
                    <span className="line-clamp-2 text-sm font-semibold text-slate-900">{p.name}</span>
                    <span className="mt-auto flex items-end justify-between gap-1 pt-1">
                      <span className="font-mono text-[10px] text-slate-400">{ean(p)}</span>
                      <span className="text-right">
                        {pi.base > pi.price && <span className="block text-[10px] text-slate-400 line-through">{eur(pi.base)}</span>}
                        <span className={`text-sm font-black ${pi.promo ? 'text-crf-red' : 'text-crf-blue'}`}>{eur(pi.price)}{p.unit === 'kg' ? '/kg' : ''}</span>
                      </span>
                    </span>
                    {pi.label && <span className="mt-1"><Badge tone="red">{pi.label}</Badge></span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </Card>
        {last && (
          <Card title={`Ticket ${last.id} encaissé`} icon="CheckCircle2" actions={<><Btn small icon="Receipt" onClick={() => receiptPDF(last)}>Ticket PDF</Btn><Btn small kind="outline" icon="FileText" onClick={() => invoicePDF({ id: last.id.replace('TCK', 'FAC'), day: last.day, t: last.t, lines: last.order.lines, order: last.order, payment: last.payment })}>Facture A4</Btn></>}>
            <p className="text-sm text-slate-700">{last.order.lines.length} ligne(s) · <strong>{eur(last.order.totalTTC)}</strong> · {last.payment.method}{last.payment.change ? ` · rendu ${eur(last.payment.change)}` : ''}{last.payment.auth ? ` · autorisation ${last.payment.auth}` : ''}</p>
            <p className="mt-1 text-xs text-slate-500">Le stock rayon, le CA du jour et les statistiques produits ont été mis à jour. Ticket avec code-barres (retours) et QR code (e-ticket).</p>
          </Card>
        )}
      </div>
      <Card title="Ticket en cours" icon="Receipt" className="xl:sticky xl:top-0 xl:self-start">
        <ul className="max-h-[42vh] divide-y divide-slate-100 overflow-y-auto">
          {order.lines.map((l) => (
            <li key={l.id} className="flex items-center gap-2 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{l.name}</p>
                <p className="text-xs text-slate-500">{l.qty} × {eur(l.unitPrice)}{l.promoLabel && <span className="ml-1 font-bold text-crf-red">{l.promoLabel}</span>}</p>
              </div>
              <div className="flex items-center gap-1">
                <Btn small kind="ghost" icon="Minus" title="Retirer" onClick={() => add(PRODUCTS_BY_ID[l.id], l.unit === 'kg' ? -0.5 : -1)} />
                <Btn small kind="ghost" icon="Plus" title="Ajouter" onClick={() => add(PRODUCTS_BY_ID[l.id], l.unit === 'kg' ? 0.5 : 1)} />
              </div>
              <span className="w-20 text-right font-bold tabular-nums">{eur(l.total)}</span>
            </li>
          ))}
          {!order.lines.length && <li className="py-8 text-center text-sm text-slate-500">Scannez ou cliquez un article pour commencer.</li>}
        </ul>
        <dl className="mt-3 space-y-1 border-t border-slate-200 pt-3 text-sm">
          {order.promoSavings > 0 && <div className="flex justify-between text-crf-red"><dt>Économies promotions</dt><dd className="font-bold">−{eur(order.promoSavings)}</dd></div>}
          <div className="flex justify-between text-slate-500"><dt>dont TVA</dt><dd>{eur(order.totalVAT)}</dd></div>
          <div className="flex justify-between text-xl font-black"><dt>Total TTC</dt><dd>{eur(order.totalTTC)}</dd></div>
        </dl>
        <div className="mt-3 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Moyen de paiement">
          {METHODS.map(([id, label, icon]) => (
            <button key={id} type="button" role="radio" aria-checked={method === id} onClick={() => setMethod(id)} className={`flex flex-col items-center gap-1 rounded-xl p-2 text-xs font-bold ring-1 ${method === id ? 'bg-crf-blue text-white ring-crf-blue' : 'bg-white text-slate-700 ring-slate-200 hover:bg-slate-50'}`}>
              <Icon name={icon} className="h-5 w-5" />
              {label}
            </button>
          ))}
        </div>
        {method === 'cash' && (
          <div className="mt-3">
            <Field label="Montant remis par le client (€)"><input inputMode="decimal" value={given} onChange={(e) => setGiven(e.target.value)} className={inputCls} /></Field>
            <div className="mt-2 flex flex-wrap gap-1">
              {[5, 10, 20, 50, 100].map((v) => <Btn key={v} small kind="ghost" onClick={() => setGiven(String(v))}>{v} €</Btn>)}
              <Btn small kind="ghost" onClick={() => setGiven(String(order.totalTTC))}>Compte juste</Btn>
            </div>
            {cashGiven >= order.totalTTC && order.totalTTC > 0 && <p className="mt-2 text-sm font-bold text-emerald-700">À rendre : {eur(cashGiven - order.totalTTC)}</p>}
          </div>
        )}
        <div className="mt-4 flex gap-2">
          <Btn kind="ghost" icon="Trash2" disabled={!order.lines.length} onClick={() => setCart({})}>Annuler</Btn>
          <div className="flex-1">
            <button type="button" disabled={!canPay} onClick={pay} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-base font-black text-white hover:bg-emerald-700 disabled:opacity-40">
              <Icon name="Lock" className="h-5 w-5" /> Encaisser {eur(order.totalTTC)}
            </button>
          </div>
        </div>
        <p className="mt-2 text-center text-[11px] text-slate-500">Paiement simulé — aucune donnée bancaire n’est saisie ni stockée. Heure caisse {clockLabel()}.</p>
      </Card>
    </div>
  )
}
