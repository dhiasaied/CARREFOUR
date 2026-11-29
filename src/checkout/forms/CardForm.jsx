import { useEffect, useState } from 'react'
import Field from './Field'
import PayButton from '../PayButton'
import { gateway, TEST_CARDS } from '../../payments/gateway'
import { detectBrand, digits, formatCardNumber, formatExpiry, parseExpiry, validateCard } from '../../payments/validation'
import { MastercardLogo, VisaLogo } from '../../payments/logos'

const EMPTY = { number: '', holder: '', expiry: '', cvc: '' }

function CardPreview({ method, fields, flipped }) {
  const [c1, c2] = method.card
  const num = digits(fields.number).padEnd(16, '•').replace(/(.{4})(?=.)/g, '$1 ')
  return (
    <div className="mx-auto w-full max-w-sm [perspective:1000px]" aria-hidden="true">
      <div className={`relative aspect-[1.586] w-full transition-transform duration-500 [transform-style:preserve-3d] ${flipped ? '[transform:rotateY(180deg)]' : ''}`}>
        <div className="absolute inset-0 flex flex-col justify-between rounded-2xl p-5 text-white shadow-xl [backface-visibility:hidden]" style={{ background: `linear-gradient(135deg, ${c1}, ${c2})` }}>
          <div className="flex items-start justify-between">
            <div className="h-9 w-12 rounded-md bg-gradient-to-br from-amber-200 to-amber-400 opacity-90" />
            {method.brand === 'visa' ? <div className="rounded bg-white px-2 py-1"><VisaLogo className="h-5" /></div> : <MastercardLogo className="h-9" />}
          </div>
          <div className="font-mono text-lg tracking-[0.18em] sm:text-xl">{num}</div>
          <div className="flex items-end justify-between text-xs uppercase">
            <div>
              <div className="opacity-60">Titulaire</div>
              <div className="max-w-[12rem] truncate text-sm font-semibold">{fields.holder || 'NOM PRÉNOM'}</div>
            </div>
            <div className="text-right">
              <div className="opacity-60">Expire</div>
              <div className="text-sm font-semibold">{fields.expiry || 'MM/AA'}</div>
            </div>
          </div>
        </div>
        <div className="absolute inset-0 rounded-2xl text-white shadow-xl [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ background: `linear-gradient(135deg, ${c2}, ${c1})` }}>
          <div className="mt-6 h-10 bg-black/80" />
          <div className="mx-5 mt-5 flex items-center justify-end rounded bg-white/90 px-3 py-2 font-mono text-slate-900">{fields.cvc ? '•'.repeat(fields.cvc.length) : 'CVC'}</div>
        </div>
      </div>
    </div>
  )
}

/**
 * Simulated card entry. Raw card data lives only in this component's state, is
 * exchanged for a one-time token by the gateway, then wiped immediately.
 * In production these inputs are replaced by the PSP's hosted fields (iframes).
 */
export default function CardForm({ method, amountLabel, onToken, busy }) {
  const [fields, setFields] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [focusCvc, setFocusCvc] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => () => setFields(EMPTY), [])
  useEffect(() => {
    setFields(EMPTY)
    setErrors({})
  }, [method.id])

  const set = (k) => (e) => {
    let v = e.target.value
    if (k === 'number') v = formatCardNumber(v)
    if (k === 'expiry') v = formatExpiry(v)
    if (k === 'cvc') v = digits(v).slice(0, 3)
    if (k === 'holder') v = v.slice(0, 40)
    setFields((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const detected = detectBrand(fields.number)
  const tests = TEST_CARDS.filter((t) => t.brand === method.brand)

  const submit = async (e) => {
    e.preventDefault()
    const errs = validateCard(fields, method.brand)
    setErrors(errs)
    if (Object.keys(errs).length) {
      document.getElementById(Object.keys(errs)[0] + '-input')?.focus()
      return
    }
    setSubmitting(true)
    try {
      const { month, year } = parseExpiry(fields.expiry)
      const tok = await gateway.tokenizeCard({ number: fields.number, expMonth: month, expYear: year, brand: method.brand })
      setFields(EMPTY) // wipe PAN/CVC from memory as soon as we hold a token
      onToken({ token: tok.token, display: `${method.brand === 'visa' ? 'Visa' : 'Mastercard'} •••• ${tok.last4}`, methodLabel: method.label })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5" aria-label={`Paiement ${method.label}`}>
      <CardPreview method={method} fields={fields} flipped={focusCvc} />
      <div className="grid grid-cols-2 gap-4">
        <Field
          className="col-span-2"
          label="Numéro de carte"
          id="number-input"
          inputMode="numeric"
          autoComplete="off"
          placeholder="1234 5678 9012 3456"
          value={fields.number}
          onChange={set('number')}
          error={errors.number}
          hint={fields.number && detected && detected !== method.brand ? 'Ce numéro semble appartenir à un autre réseau.' : undefined}
        />
        <Field className="col-span-2" label="Nom du titulaire" id="holder-input" autoComplete="off" placeholder="Marie Dupont" value={fields.holder} onChange={set('holder')} error={errors.holder} />
        <Field label="Date d’expiration" id="expiry-input" inputMode="numeric" autoComplete="off" placeholder="MM/AA" value={fields.expiry} onChange={set('expiry')} error={errors.expiry} />
        <Field
          label="Cryptogramme (CVC)"
          id="cvc-input"
          inputMode="numeric"
          autoComplete="off"
          placeholder="123"
          value={fields.cvc}
          onChange={set('cvc')}
          onFocus={() => setFocusCvc(true)}
          onBlur={() => setFocusCvc(false)}
          error={errors.cvc}
        />
      </div>
      <div className="rounded-xl border border-dashed border-amber-400 bg-amber-50 p-3 text-xs text-amber-900">
        <p className="font-bold">Mode démonstration — n’entrez jamais une vraie carte.</p>
        <p className="mt-1">Cartes de test :</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {tests.map((t) => (
            <button
              key={t.number}
              type="button"
              className="rounded-lg bg-white px-2.5 py-1.5 font-mono font-semibold text-slate-800 shadow-sm ring-1 ring-amber-300 hover:bg-amber-100"
              onClick={() => {
                setFields({ number: t.number, holder: 'Client Démo', expiry: '12/29', cvc: '123' })
                setErrors({})
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <PayButton method={method} amountLabel={amountLabel} busy={busy || submitting} />
    </form>
  )
}
