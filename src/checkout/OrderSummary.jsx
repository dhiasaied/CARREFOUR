import { eur, pct, qtyLabel } from '../utils/money'
import { useStore } from '../state/useStore'

export function QtyStepper({ id, qty, name }) {
  const setQty = useStore((s) => s.setQty)
  return (
    <div className="inline-flex items-center rounded-full border border-slate-300 bg-white">
      <button type="button" className="h-8 w-8 rounded-full text-lg font-bold text-crf-blue hover:bg-slate-100" onClick={() => setQty(id, qty - 1)} aria-label={`Retirer un ${name}`}>
        −
      </button>
      <span className="w-7 text-center text-sm font-bold tabular-nums" aria-live="polite">
        {qty}
      </span>
      <button type="button" className="h-8 w-8 rounded-full text-lg font-bold text-crf-blue hover:bg-slate-100" onClick={() => setQty(id, qty + 1)} aria-label={`Ajouter un ${name}`}>
        +
      </button>
    </div>
  )
}

export function Totals({ order, big }) {
  return (
    <dl className="space-y-1.5 text-sm">
      {(order.discounts?.length > 0 || order.cagnotteUsed > 0) && (
        <>
          <div className="flex justify-between text-slate-600">
            <dt>Sous-total articles</dt>
            <dd className="tabular-nums">{eur(order.subtotal)}</dd>
          </div>
          {order.discounts.map((d) => (
            <div key={d.id} className="flex justify-between text-emerald-700">
              <dt>{d.label}</dt>
              <dd className="tabular-nums">−{eur(d.amount)}</dd>
            </div>
          ))}
          {order.cagnotteUsed > 0 && (
            <div className="flex justify-between text-emerald-700">
              <dt>Cagnotte fidélité</dt>
              <dd className="tabular-nums">−{eur(order.cagnotteUsed)}</dd>
            </div>
          )}
        </>
      )}
      {order.promoSavings > 0 && (
        <div className="flex justify-between font-semibold text-crf-red">
          <dt>Économies promotions</dt>
          <dd className="tabular-nums">−{eur(order.promoSavings)}</dd>
        </div>
      )}
      <div className="flex justify-between text-slate-600">
        <dt>Sous-total HT</dt>
        <dd className="tabular-nums">{eur(order.totalHT)}</dd>
      </div>
      {order.vat.map((v) => (
        <div key={v.rate} className="flex justify-between text-slate-600">
          <dt>
            TVA {pct(v.rate)} <span className="text-slate-400">(base {eur(v.base)})</span>
          </dt>
          <dd className="tabular-nums">{eur(v.amount)}</dd>
        </div>
      ))}
      <div className={`flex justify-between border-t border-slate-200 pt-2 font-extrabold text-slate-900 ${big ? 'text-xl' : 'text-base'}`}>
        <dt>Total TTC</dt>
        <dd className="tabular-nums">{eur(order.totalTTC)}</dd>
      </div>
    </dl>
  )
}

export default function OrderSummary({ order, editable = false, compact = false }) {
  return (
    <section aria-label="Récapitulatif de la commande" className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-lg font-extrabold text-slate-900">Votre caddie</h3>
        <span className="text-sm text-slate-500">
          {order.itemCount} article{order.itemCount > 1 ? 's' : ''}
        </span>
      </div>
      <ul className={`divide-y divide-slate-100 ${compact ? 'max-h-64 overflow-y-auto pr-1' : ''}`}>
        {order.lines.map((l) => (
          <li key={l.id} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{l.name}</p>
              <p className="text-xs text-slate-500">
                {l.brand} · {l.saving > 0 && l.unitPrice < l.basePrice && <s className="mr-1 text-slate-400">{eur(l.basePrice)}</s>}{eur(l.unitPrice)}
                {l.unit === 'kg' ? ' / kg' : ''} · TVA {pct(l.vat)}
                {l.promoLabel && <span className="ml-1.5 rounded bg-crf-red px-1.5 py-0.5 text-[10px] font-bold text-white">{l.promoLabel}</span>}
              </p>
            </div>
            {editable && l.unit !== 'kg' ? <QtyStepper id={l.id} qty={l.qty} name={l.name} /> : <span className="text-sm text-slate-500">× {qtyLabel(l.qty, l.unit)}</span>}
            <span className="w-20 text-right text-sm font-bold tabular-nums">{eur(l.total)}</span>
          </li>
        ))}
      </ul>
      <Totals order={order} big={!compact} />
    </section>
  )
}
