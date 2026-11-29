import { eur, pct, qtyLabel } from '../utils/money'
import { CarrefourLogo } from '../payments/logos'

function Barcode({ value }) {
  // Deterministic pseudo-barcode from the order id (decorative).
  const bars = []
  let x = 0
  for (let i = 0; i < value.length * 3; i++) {
    const c = value.charCodeAt(i % value.length) + i * 7
    const w = 1 + (c % 3)
    if (i % 2 === 0) bars.push(<rect key={i} x={x} y="0" width={w} height="40" fill="#111" />)
    x += w + 1
  }
  return (
    <svg viewBox={`0 0 ${x} 40`} className="h-10 w-full" aria-hidden="true" preserveAspectRatio="none">
      {bars}
    </svg>
  )
}

export function receiptText(r) {
  const L = (a, b = '', w = 38) => a + ' '.repeat(Math.max(1, w - a.length - b.length)) + b
  const out = [
    'CARREFOUR — Supermarché virtuel 3D',
    r.label || 'Caisse automatique n° ' + r.kiosk,
    new Date(r.paidAt).toLocaleString('fr-FR'),
    'Ticket ' + r.orderId,
    '-'.repeat(38),
    ...r.order.lines.map((l) => L(`${l.qty} x ${l.name}`.slice(0, 28), eur(l.total))),
    '-'.repeat(38),
    L('Sous-total HT', eur(r.order.totalHT)),
    ...r.order.vat.map((v) => L(`TVA ${pct(v.rate)}`, eur(v.amount))),
    L('TOTAL TTC', eur(r.order.totalTTC)),
    '-'.repeat(38),
    'Payé par ' + r.payment.display,
    'Autorisation ' + r.payment.authCode,
    'Transaction ' + r.payment.transactionId,
    '',
    'Paiement simulé — aucune somme débitée.',
    'Merci de votre visite !',
  ]
  return out.join('\n')
}

export default function Receipt({ receipt }) {
  const { order, payment } = receipt
  return (
    <article className="print-receipt mx-auto w-full max-w-sm rounded-sm bg-white px-6 py-6 font-mono text-[13px] leading-relaxed text-slate-900 shadow-xl ring-1 ring-slate-200 [background-image:radial-gradient(circle_at_50%_0,transparent_6px,white_6.5px)] [background-size:16px_12px] [background-position:0_-6px] [background-repeat:repeat-x]" aria-label="Ticket de caisse">
      <div className="flex flex-col items-center gap-1 pt-2 text-center">
        <CarrefourLogo className="h-9" />
        <p className="text-xs">Supermarché virtuel 3D · 75000 Paris</p>
        <p className="text-xs">{receipt.label || `Caisse automatique n° ${receipt.kiosk}`}</p>
        <p className="text-xs">{new Date(receipt.paidAt).toLocaleString('fr-FR')}</p>
      </div>
      <div className="my-3 border-t border-dashed border-slate-400" />
      <ul className="space-y-1">
        {order.lines.map((l) => (
          <li key={l.id}>
            <div className="flex justify-between gap-2">
              <span className="truncate">{l.name}</span>
              <span className="tabular-nums">{eur(l.total)}</span>
            </div>
            <div className="text-xs text-slate-500">
              {qtyLabel(l.qty, l.unit)} × {eur(l.unitPrice)}
              {l.unit === 'kg' ? '/kg' : ''}
            </div>
          </li>
        ))}
      </ul>
      <div className="my-3 border-t border-dashed border-slate-400" />
      <div className="space-y-0.5 text-xs">
        <div className="flex justify-between"><span>Sous-total HT</span><span>{eur(order.totalHT)}</span></div>
        {order.vat.map((v) => (
          <div key={v.rate} className="flex justify-between"><span>TVA {pct(v.rate)} sur {eur(v.base)}</span><span>{eur(v.amount)}</span></div>
        ))}
      </div>
      {order.discounts?.map((d) => (
        <div key={d.id} className="flex justify-between text-xs"><span>Remise {d.label}</span><span>−{eur(d.amount)}</span></div>
      ))}
      {order.promoSavings > 0 && <div className="flex justify-between text-xs font-bold"><span>Économies promotions</span><span>−{eur(order.promoSavings)}</span></div>}
      {order.cagnotteUsed > 0 && <div className="flex justify-between text-xs"><span>Cagnotte fidélité</span><span>−{eur(order.cagnotteUsed)}</span></div>}
      <div className="mt-2 flex justify-between text-lg font-bold">
        <span>TOTAL</span>
        <span>{eur(order.totalTTC)}</span>
      </div>
      <p className="text-xs text-slate-500">{order.itemCount} article(s)</p>
      <div className="my-3 border-t border-dashed border-slate-400" />
      <div className="space-y-0.5 text-xs">
        <p>Payé par : {payment.display}</p>
        <p>N° d’autorisation : {payment.authCode}</p>
        <p>Transaction : {payment.transactionId}</p>
        <p>Ticket : {receipt.orderId}</p>
        {receipt.card && <p>Carte fidélité : {receipt.card} · +{order.pointsEarned} pts</p>}
        {receipt.antivol > 0 && <p>Antivol désactivé sur {receipt.antivol} article(s)</p>}
        {receipt.pickup && <p>Retrait : {receipt.pickup}</p>}
      </div>
      <div className="mt-4">
        <Barcode value={receipt.orderId} />
        <p className="mt-1 text-center text-[11px] tracking-[0.3em]">{receipt.orderId}</p>
      </div>
      <p className="mt-4 text-center text-xs">Paiement simulé — aucune somme n’a été débitée.</p>
      <p className="text-center text-xs font-bold">Merci de votre visite !</p>
    </article>
  )
}
