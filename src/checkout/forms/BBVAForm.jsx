import { useState } from 'react'
import Field from './Field'
import PayButton from '../PayButton'
import { gateway } from '../../payments/gateway'
import { digits, isPhone } from '../../payments/validation'
import { BBVALogo } from '../../payments/logos'

const MAX_ATTEMPTS = 3

/** Simulated BBVA in-app approval with a one-time code (strong customer authentication). */
export default function BBVAForm({ method, amountLabel, onToken, onFail, busy }) {
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(null)
  const [error, setError] = useState()
  const [attempts, setAttempts] = useState(0)
  const [working, setWorking] = useState(false)

  const send = async (e) => {
    e.preventDefault()
    if (!isPhone(phone)) return setError('Numéro de mobile invalide.')
    setError()
    setWorking(true)
    setSent(String(Math.floor(100000 + Math.random() * 900000)))
    setWorking(false)
  }

  const confirm = async (e) => {
    e.preventDefault()
    if (code !== sent) {
      const n = attempts + 1
      setAttempts(n)
      setCode('')
      if (n >= MAX_ATTEMPTS) return onFail('authentication_failed')
      return setError(`Code incorrect. ${MAX_ATTEMPTS - n} essai(s) restant(s).`)
    }
    setWorking(true)
    try {
      const { token } = await gateway.authorizeWallet('bbva', { account: phone })
      onToken({ token, display: `BBVA · mobile ••${digits(phone).slice(-2)}`, methodLabel: method.label })
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between bg-[#001391] px-5 py-3">
        <BBVALogo className="h-6" light />
        <span className="text-xs font-medium text-white/70">Validation BBVA simulée</span>
      </div>
      <div className="space-y-4 p-5">
        {!sent ? (
          <form onSubmit={send} noValidate className="space-y-4">
            <p className="text-sm text-slate-600">Recevez une demande de validation dans votre application BBVA.</p>
            <Field label="Numéro de mobile" type="tel" inputMode="tel" autoComplete="off" placeholder="+34 600 00 00 00" value={phone} onChange={(e) => setPhone(e.target.value)} error={error} hint="Démo : un numéro finissant par 0000 simule un refus bancaire." />
            <button type="submit" disabled={working} className="w-full rounded-xl bg-[#001391] py-3 font-bold text-white hover:bg-[#000d66] disabled:opacity-60">
              {working ? 'Envoi…' : 'Recevoir le code'}
            </button>
          </form>
        ) : (
          <form onSubmit={confirm} noValidate className="space-y-4">
            <div role="status" className="flex items-start gap-3 rounded-xl bg-[#e8ecff] p-3 text-sm text-[#001391]">
              <span className="mt-0.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-[#2dcccd]" aria-hidden="true" />
              <p>
                Notification BBVA (démo) : votre code est <strong className="font-mono text-base tracking-widest">{sent}</strong>
              </p>
            </div>
            <Field label="Code de validation à 6 chiffres" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(digits(e.target.value).slice(0, 6))} error={error} />
            <PayButton method={method} amountLabel={amountLabel} busy={busy || working} />
          </form>
        )}
      </div>
    </div>
  )
}
