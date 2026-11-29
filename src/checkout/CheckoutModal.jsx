import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../state/useStore'
import { buildOrder, eur } from '../utils/money'
import { DECLINE_MESSAGES, STAGES, gateway } from '../payments/gateway'
import { PAYMENT_METHODS, methodById } from '../payments/providers'
import { CarrefourLogo, LockIcon } from '../payments/logos'
import OrderSummary, { Totals } from './OrderSummary'
import { COUPON_BY_ID } from '../data/loyalty'
import { sim, createOrder, logEvent, ORDER_TYPES } from '../world/sim'
import { PRODUCTS_BY_ID } from '../data/catalog'
import CardForm from './forms/CardForm'
import PayPalForm from './forms/PayPalForm'
import BBVAForm from './forms/BBVAForm'
import Receipt, { receiptText } from './Receipt'
import { Icon } from '../ui/icons'
import { useBiz } from '../biz/store'

const STEPS = [
  { id: 'review', label: 'Caddie' },
  { id: 'method', label: 'Paiement' },
  { id: 'done', label: 'Confirmation' },
]

function Stepper({ step }) {
  const idx = step === 'review' ? 0 : step === 'method' ? 1 : 2
  return (
    <ol className="flex items-center gap-2 text-xs font-semibold sm:text-sm" aria-label="Étapes du paiement">
      {STEPS.map((s, i) => (
        <li key={s.id} className="flex items-center gap-2" aria-current={i === idx ? 'step' : undefined}>
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${i <= idx ? 'bg-white text-crf-blue' : 'bg-white/20 text-white'}`}>{i < idx ? <Icon name="Check" className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}</span>
          <span className={i <= idx ? 'text-white' : 'text-white/60'}>{s.label}</span>
          {i < STEPS.length - 1 && <span className="mx-1 h-px w-5 bg-white/40 sm:w-10" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  )
}

function MethodPicker({ value, onChange }) {
  const onKey = (e) => {
    const i = PAYMENT_METHODS.findIndex((m) => m.id === value)
    let n = null
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % PAYMENT_METHODS.length
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + PAYMENT_METHODS.length) % PAYMENT_METHODS.length
    if (n !== null) {
      e.preventDefault()
      onChange(PAYMENT_METHODS[n].id)
      document.getElementById('pm-' + PAYMENT_METHODS[n].id)?.focus()
    }
  }
  return (
    <div role="radiogroup" aria-label="Moyen de paiement" className="grid grid-cols-2 gap-3 sm:grid-cols-4" onKeyDown={onKey}>
      {PAYMENT_METHODS.map((m) => {
        const sel = m.id === value
        return (
          <button
            key={m.id}
            id={'pm-' + m.id}
            type="button"
            role="radio"
            aria-checked={sel}
            tabIndex={sel ? 0 : -1}
            onClick={() => onChange(m.id)}
            className={`relative flex flex-col items-center justify-center gap-2 rounded-2xl border-2 bg-white px-3 py-4 text-center transition ${sel ? 'border-crf-blue shadow-md ring-4 ring-crf-blue/10' : 'border-slate-200 hover:border-slate-300'}`}
          >
            {sel && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-crf-blue text-[11px] text-white" aria-hidden="true"><Icon name="Check" className="h-3 w-3" strokeWidth={3} /></span>}
            <span className="flex h-9 items-center text-slate-900">
              <m.Logo className="h-7" />
            </span>
            <span className="text-sm font-bold text-slate-900">{m.label}</span>
            <span className="text-[11px] leading-tight text-slate-500">{m.hint}</span>
          </button>
        )
      })}
    </div>
  )
}

function Processing({ stage, method }) {
  const current = STAGES.findIndex((s) => s.id === stage)
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10 text-center" role="status" aria-live="polite">
      <div className="relative mb-6 h-20 w-20">
        <span className="absolute inset-0 rounded-full border-4 border-crf-blue/20" />
        <span className="absolute inset-0 flex items-center justify-center text-crf-blue">
          <LockIcon className="h-8 w-8" />
        </span>
      </div>
      <h3 className="text-xl font-extrabold text-slate-900">Paiement en cours…</h3>
      <p className="mt-1 text-sm text-slate-500">Ne fermez pas cette fenêtre. Moyen de paiement : {method.label}</p>
      <ol className="mt-6 w-full space-y-3 text-left">
        {STAGES.map((s, i) => (
          <li key={s.id} className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${i < current ? 'bg-emerald-50 text-emerald-800' : i === current ? 'bg-crf-sky font-semibold text-crf-blue' : 'bg-white text-slate-400'}`}>
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs shadow-sm">
              {i < current ? <Icon name="Check" className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
            </span>
            {s.label}
          </li>
        ))}
      </ol>
    </div>
  )
}

export default function CheckoutModal() {
  const cart = useStore((s) => s.cart)
  const kiosk = useStore((s) => s.kiosk)
  const close = useStore((s) => s.closeOverlay)
  const clearCart = useStore((s) => s.clearCart)
  const setReceipt = useStore((s) => s.setReceipt)
  const toast = useStore((s) => s.toast)

  const label = useStore((s) => s.checkoutLabel)
  const mode = useStore((s) => s.checkoutMode)
  const activeCoupons = useStore((s) => s.coupons.active)
  const cagnotte = useStore((s) => s.cagnotte)
  const useCagnotte = useStore((s) => s.useCagnotte)
  const setUseCagnotte = useStore((s) => s.setUseCagnotte)
  const completePurchase = useStore((s) => s.completePurchase)
  const card = useStore((s) => s.card)
  const order = useMemo(() => buildOrder(cart, { coupons: activeCoupons, cagnotte: useCagnotte ? cagnotte : 0 }), [cart, activeCoupons, useCagnotte, cagnotte])
  const [step, setStep] = useState(order.itemCount ? 'review' : 'empty')
  const [methodId, setMethodId] = useState('cartvisa')
  const [stage, setStage] = useState(null)
  const [failure, setFailure] = useState(null)
  const [receipt, setReceiptLocal] = useState(null)
  const dialog = useRef(null)
  const heading = useRef(null)
  const method = methodById(methodId)
  const kioskNo = kiosk || 1

  const locked = step === 'processing'

  useEffect(() => {
    heading.current?.focus()
  }, [step])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !locked) {
        e.stopPropagation()
        close()
      }
      if (e.key === 'Tab' && dialog.current) {
        const f = [...dialog.current.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter((el) => el.offsetParent !== null)
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [close, locked])

  const pay = async ({ token, display, methodLabel }) => {
    const snapshot = order
    setFailure(null)
    setStep('processing')
    setStage('secure')
    try {
      const intent = await gateway.createPaymentIntent(snapshot)
      const res = await gateway.confirmPayment(intent, token, setStage)
      if (res.status === 'succeeded') {
        const remote = ['drive', 'clickcollect', 'livraison'].includes(mode)
        const r = {
          orderId: `CRF-${new Date().getFullYear()}-${res.transactionId.slice(-6)}`,
          kiosk: kioskNo,
          label: label || `Caisse automatique n° ${kioskNo}`,
          channel: remote ? ORDER_TYPES[mode] : mode === 'scango' ? 'Scan & Go' : 'Magasin',
          paidAt: res.paidAt,
          order: snapshot,
          card,
          antivol: snapshot.lines.filter((l) => l.antivol).length,
          payment: { display, methodLabel, authCode: res.authCode, transactionId: res.transactionId },
        }
        if (remote) {
          const o = createOrder(mode, { items: snapshot.lines.map((l) => ({ id: l.id, name: l.name, qty: l.qty, price: l.unitPrice })), total: snapshot.totalTTC, customer: 'Vous', mine: true })
          r.pickup = `${o.id} · ${o.slot}`
        }
        // store analytics: ticket + revenue; tags deactivated at payment
        sim.tickets++
        sim.revenue += snapshot.totalTTC
        for (const l of snapshot.lines) sim.hourlySales[PRODUCTS_BY_ID[l.id].index][Math.floor(sim.time)] += l.qty
        logEvent('checkout', `Paiement ${r.channel} ${r.label} : ${snapshot.totalTTC.toFixed(2).replace('.', ',')} €${r.antivol ? ` — ${r.antivol} antivol(s) désactivé(s)` : ''}`, 'success')
        // back-office: product statistics, promotion results, cashier KPIs
        useBiz.getState().recordSale({ lines: snapshot.lines, total: snapshot.totalTTC, channel: r.channel, payment: { method: methodLabel }, receiptNo: r.orderId, cashierId: sim.laneCashier?.['lane' + kiosk] || null })
        completePurchase({ receipt: r, pointsEarned: snapshot.pointsEarned, cagnotteUsed: snapshot.cagnotteUsed, couponsUsed: snapshot.discounts.map((d) => d.id) })
        setReceiptLocal(r)
        setReceipt(r)
        clearCart()
        setStep('success')
      } else {
        setFailure(res)
        setStep('declined')
      }
    } catch (err) {
      setFailure({ code: 'network', message: 'Connexion au serveur de paiement impossible. Réessayez.' })
      setStep('declined')
    }
  }

  const fail = (code) => {
    setFailure({ code, message: DECLINE_MESSAGES[code] })
    setStep('declined')
  }

  const downloadPDF = async () => {
    const { receiptPDF } = await import('../biz/docs')
    const d = new Date(receipt.paidAt)
    receiptPDF({ id: receipt.orderId, day: sim.day, t: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, lines: receipt.order.lines, order: receipt.order, payment: { method: receipt.payment.display, auth: receipt.payment.authCode } })
  }
  const download = () => {
    const blob = new Blob([receiptText(receipt)], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ticket-${receipt.orderId}.txt`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const amountLabel = eur(order.totalTTC)
  const FormFor = method.kind === 'card' ? CardForm : method.id === 'paypal' ? PayPalForm : BBVAForm

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && !locked && close()}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="checkout-title" className="flex h-full w-full max-w-5xl flex-col overflow-hidden bg-slate-50 shadow-2xl sm:h-auto sm:max-h-[94vh] sm:rounded-3xl">
        <header className="bg-gradient-to-r from-crf-blue-dark to-crf-blue px-4 py-3 text-white sm:px-6 sm:py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-white px-2 py-1">
                <CarrefourLogo className="h-6" />
              </span>
              <div>
                <h2 id="checkout-title" ref={heading} tabIndex={-1} className="text-base font-extrabold outline-none sm:text-lg">
                  {label || <>Caisse <span className="hidden sm:inline">automatique </span>n° {kioskNo}</>}
                </h2>
                <p className="flex items-center gap-1 text-xs text-white/75">
                  <LockIcon className="h-3.5 w-3.5" /> Paiement sécurisé · simulation
                </p>
              </div>
            </div>
            <button type="button" onClick={close} disabled={locked} className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-30" aria-label="Fermer la caisse">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </div>
          {step !== 'empty' && (
            <div className="mt-3 overflow-x-auto">
              <Stepper step={step} />
            </div>
          )}
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {step === 'empty' && (
            <div className="mx-auto max-w-sm py-16 text-center">
              <Icon name="ShoppingCart" className="mx-auto h-14 w-14 text-slate-300" />
              <h3 className="mt-4 text-xl font-extrabold text-slate-900">Votre caddie est vide</h3>
              <p className="mt-2 text-sm text-slate-500">Parcourez les allées et ajoutez des produits avant de passer en caisse.</p>
              <button type="button" onClick={close} className="mt-6 rounded-full bg-crf-blue px-6 py-3 font-bold text-white hover:bg-crf-blue-dark">
                Continuer mes courses
              </button>
            </div>
          )}

          {step === 'review' && (
            <div className="mx-auto grid max-w-4xl gap-6 lg:grid-cols-[1fr_320px]">
              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <OrderSummary order={order} editable />
              </div>
              <aside className="space-y-4 lg:sticky lg:top-0 lg:self-start">
                <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                  <Totals order={order} big />
                  <div className="mt-4 space-y-2 rounded-xl bg-crf-sky p-3 text-sm">
                    <p className="flex items-center gap-1.5 font-bold text-crf-blue"><Icon name="CreditCard" className="h-4 w-4" /> Carte fidélité {card}</p>
                    <label className="flex items-center gap-2">
                      <input type="checkbox" checked={useCagnotte} disabled={cagnotte <= 0} onChange={(e) => setUseCagnotte(e.target.checked)} />
                      Utiliser ma cagnotte ({eur(cagnotte)})
                    </label>
                    <p className="text-xs text-slate-600">
                      {activeCoupons.length ? `${activeCoupons.length} coupon(s) activé(s) : ${activeCoupons.map((c) => COUPON_BY_ID[c]?.title).filter(Boolean).join(', ')}` : 'Aucun coupon activé — voir l’appli.'}
                    </p>
                    <p className="text-xs text-slate-600">Vous gagnerez <strong>{order.pointsEarned} points</strong> et {eur(order.pointsEarned * 0.05)} de cagnotte.</p>
                  </div>
                  <button
                    type="button"
                    disabled={!order.itemCount}
                    onClick={() => setStep('method')}
                    className="mt-5 w-full rounded-2xl bg-crf-red py-4 text-base font-extrabold text-white shadow-lg hover:brightness-95 disabled:opacity-50"
                  >
                    Choisir le paiement · {amountLabel}
                  </button>
                  <button type="button" onClick={close} className="mt-2 w-full rounded-2xl py-3 text-sm font-semibold text-crf-blue hover:bg-crf-sky">
                    Continuer mes courses
                  </button>
                </div>
                <AcceptedMethods />
              </aside>
            </div>
          )}

          {step === 'method' && (
            <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[1fr_340px]">
              <div className="space-y-5">
                <button type="button" onClick={() => setStep('review')} className="text-sm font-semibold text-crf-blue hover:underline">
                  ← Modifier le caddie
                </button>
                <h3 className="text-lg font-extrabold text-slate-900">Choisissez votre moyen de paiement</h3>
                <MethodPicker value={methodId} onChange={setMethodId} />
                <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">
                  <FormFor key={method.id} method={method} amountLabel={amountLabel} onToken={pay} onFail={fail} />
                </div>
                <SecurityNote />
              </div>
              <aside className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 lg:sticky lg:top-0 lg:self-start">
                <OrderSummary order={order} compact />
              </aside>
            </div>
          )}

          {step === 'processing' && <Processing stage={stage} method={method} />}

          {step === 'declined' && (
            <div className="mx-auto max-w-md py-10 text-center" role="alert">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-4xl text-crf-red"><Icon name="X" className="h-10 w-10" strokeWidth={2.5} /></div>
              <h3 className="mt-5 text-2xl font-extrabold text-slate-900">Paiement refusé</h3>
              <p className="mt-2 text-slate-600">{failure?.message}</p>
              <p className="mt-1 font-mono text-xs text-slate-400">Code : {failure?.code}</p>
              <p className="mt-3 text-sm text-slate-500">Aucun montant n’a été débité. Votre caddie est conservé.</p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <button type="button" onClick={() => setStep('method')} className="rounded-full bg-crf-blue px-6 py-3 font-bold text-white hover:bg-crf-blue-dark">
                  Réessayer
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMethodId(PAYMENT_METHODS[(PAYMENT_METHODS.findIndex((m) => m.id === methodId) + 1) % PAYMENT_METHODS.length].id)
                    setStep('method')
                  }}
                  className="rounded-full px-6 py-3 font-bold text-crf-blue ring-2 ring-crf-blue/30 hover:bg-crf-sky"
                >
                  Changer de moyen de paiement
                </button>
              </div>
            </div>
          )}

          {step === 'success' && receipt && (
            <div className="mx-auto max-w-md py-10 text-center" role="status">
              <div className="mx-auto flex h-20 w-20 animate-[pop_0.5s_ease-out] items-center justify-center rounded-full bg-emerald-100 text-4xl text-emerald-600"><Icon name="Check" className="h-10 w-10" strokeWidth={2.5} /></div>
              <h3 className="mt-5 text-2xl font-extrabold text-slate-900">Paiement accepté</h3>
              <p className="mt-2 text-slate-600">
                {eur(receipt.order.totalTTC)} payés par {receipt.payment.display}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-400">Autorisation {receipt.payment.authCode}</p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <button type="button" onClick={() => setStep('receipt')} className="rounded-full bg-crf-blue px-6 py-3 font-bold text-white hover:bg-crf-blue-dark">
                  Voir mon ticket
                </button>
                <button type="button" onClick={downloadPDF} className="inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-bold text-crf-blue ring-2 ring-crf-blue/30 hover:bg-crf-sky">
                  <Icon name="Download" className="h-4 w-4" /> Ticket PDF
                </button>
                <button
                  type="button"
                  onClick={() => {
                    toast('Merci et à bientôt chez Carrefour !', 'success')
                    close()
                  }}
                  className="rounded-full px-6 py-3 font-bold text-crf-blue ring-2 ring-crf-blue/30 hover:bg-crf-sky"
                >
                  Terminer
                </button>
              </div>
            </div>
          )}

          {step === 'receipt' && receipt && (
            <div className="flex flex-col items-center gap-5 py-2">
              <Receipt receipt={receipt} />
              <div className="flex flex-wrap justify-center gap-2 print:hidden">
                <button type="button" onClick={() => window.print()} className="rounded-full bg-crf-blue px-5 py-2.5 font-bold text-white hover:bg-crf-blue-dark">
                  Imprimer
                </button>
                <button type="button" onClick={download} className="rounded-full px-5 py-2.5 font-bold text-crf-blue ring-2 ring-crf-blue/30 hover:bg-crf-sky">
                  Télécharger (.txt)
                </button>
                <button type="button" onClick={close} className="rounded-full px-5 py-2.5 font-bold text-slate-600 hover:bg-slate-200">
                  Nouvelle visite
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function AcceptedMethods() {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Moyens de paiement acceptés</p>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        {PAYMENT_METHODS.map((m) => (
          <m.Logo key={m.id} className="h-6" />
        ))}
      </div>
    </div>
  )
}

function SecurityNote() {
  return (
    <div className="flex gap-3 rounded-2xl bg-crf-sky p-4 text-xs text-slate-700">
      <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-crf-blue" />
      <p>
        <strong className="text-crf-blue">Prototype à transactions simulées.</strong> Les données saisies ne sont ni transmises ni enregistrées : elles sont
        remplacées par un jeton à usage unique puis effacées. En production, la saisie est déléguée aux champs sécurisés du prestataire de paiement
        (PCI-DSS, 3-D Secure 2).
      </p>
    </div>
  )
}
