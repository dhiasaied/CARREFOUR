import { useState } from 'react'
import Field from './Field'
import PayButton from '../PayButton'
import { gateway } from '../../payments/gateway'
import { isEmail } from '../../payments/validation'
import { PayPalLogo } from '../../payments/logos'

/** Simulated PayPal approval sheet (stands in for the PayPal JS SDK popup). */
export default function PayPalForm({ method, amountLabel, onToken, busy }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState()
  const [stage, setStage] = useState('login') // login | review
  const [working, setWorking] = useState(false)

  const login = async (e) => {
    e.preventDefault()
    if (!isEmail(email)) return setError('Adresse e-mail invalide.')
    setError()
    setWorking(true)
    setWorking(false)
    setStage('review')
  }

  const approve = async () => {
    setWorking(true)
    try {
      const { token } = await gateway.authorizeWallet('paypal', { account: email })
      onToken({ token, display: `PayPal · ${email}`, methodLabel: method.label })
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
        <PayPalLogo className="h-7" />
        <span className="text-xs font-medium text-slate-500">Fenêtre PayPal simulée</span>
      </div>
      <div className="space-y-4 p-5">
        {stage === 'login' ? (
          <form onSubmit={login} noValidate className="space-y-4">
            <p className="text-sm text-slate-600">Connectez-vous pour payer avec votre compte PayPal.</p>
            <Field label="Adresse e-mail PayPal" type="email" autoComplete="off" placeholder="vous@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} error={error} hint="Démo : une adresse contenant « refus » simule un paiement refusé." />
            <button type="submit" disabled={working} className="w-full rounded-full bg-[#0070ba] py-3 font-bold text-white hover:bg-[#005ea6] disabled:opacity-60">
              {working ? 'Connexion…' : 'Suivant'}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm">
              <p className="text-slate-500">Connecté en tant que</p>
              <p className="font-semibold text-slate-900">{email}</p>
              <p className="mt-3 text-slate-500">Financement</p>
              <p className="font-semibold text-slate-900">Solde PayPal · carte liée en secours</p>
            </div>
            <button type="button" onClick={() => setStage('login')} className="text-sm font-semibold text-[#0070ba] underline">
              Changer de compte
            </button>
            <PayButton method={method} amountLabel={amountLabel} busy={busy || working} type="button" onClick={approve} label="Payer maintenant" />
          </div>
        )}
      </div>
    </div>
  )
}
