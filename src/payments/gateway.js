/**
 * Payment gateway abstraction.
 *
 * The UI only talks to this interface:
 *   createPaymentIntent(order)                 → intent
 *   tokenizeCard(fields) / authorizeWallet(…)  → payment-method token (no raw data leaves this call)
 *   confirmPayment(intent, token, onStage)     → { status: 'succeeded' | 'failed', … }
 *
 * `MockGateway` simulates a PSP for the prototype. To go live, implement the same
 * methods in an adapter backed by a real provider and swap the exported instance:
 *   - Cards (Visa / Mastercard): Stripe Elements, Adyen Web Drop-in or Checkout.com Frames —
 *     their hosted iframes collect the PAN so this app stays in PCI-DSS SAQ-A scope.
 *   - PayPal: PayPal JS SDK `paypal.Buttons()` → createOrder / onApprove on your server.
 *   - BBVA: BBVA / Redsys virtual POS (redirect or InSite) with 3-D Secure 2.
 * The server must create intents and confirm amounts — never trust a client-side total.
 */

// The mock answers immediately: no artificial waiting in the prototype.
const wait = () => Promise.resolve()
const rid = (prefix, len = 14) => {
  const bytes = new Uint8Array(len)
  crypto.getRandomValues(bytes)
  return `${prefix}_${Array.from(bytes, (b) => (b % 36).toString(36)).join('')}`
}

// Published-style test numbers (simulation only).
export const TEST_CARDS = [
  { number: '4242 4242 4242 4242', brand: 'visa', outcome: 'succeeded', label: 'Visa — paiement accepté' },
  { number: '4000 0000 0000 0002', brand: 'visa', outcome: 'card_declined', label: 'Visa — refusée' },
  { number: '5555 5555 5555 4444', brand: 'mastercard', outcome: 'succeeded', label: 'Mastercard — acceptée' },
  { number: '5105 1051 0510 5100', brand: 'mastercard', outcome: 'insufficient_funds', label: 'Mastercard — fonds insuffisants' },
]

export const DECLINE_MESSAGES = {
  card_declined: 'Votre banque a refusé le paiement.',
  insufficient_funds: 'Fonds insuffisants sur le compte associé à la carte.',
  paypal_declined: 'PayPal n’a pas pu autoriser ce paiement.',
  bank_rejected: 'BBVA a rejeté l’opération.',
  authentication_failed: 'L’authentification forte a échoué.',
  amount_limit: 'Montant supérieur au plafond autorisé pour ce moyen de paiement.',
}

export const STAGES = [
  { id: 'secure', label: 'Connexion sécurisée au serveur de paiement' },
  { id: 'authorize', label: 'Demande d’autorisation' },
  { id: 'capture', label: 'Validation de la transaction' },
]

export class MockGateway {
  constructor() {
    // Simulates the PSP-side vault: tokens map to a scenario only — no PAN/CVC is ever stored.
    this.vault = new Map()
  }

  async createPaymentIntent(order) {
    await wait()
    return { id: rid('pi'), amount: order.amountCents, currency: 'eur', status: 'requires_payment_method', createdAt: Date.now() }
  }

  async tokenizeCard({ number, brand }) {
    await wait()
    const pan = String(number).replace(/\D/g, '')
    const test = TEST_CARDS.find((c) => c.number.replace(/\s/g, '') === pan)
    const token = rid('tok')
    const last4 = pan.slice(-4)
    this.vault.set(token, { type: 'card', brand, last4, outcome: test?.outcome ?? 'succeeded' })
    return { token, brand, last4 }
  }

  async authorizeWallet(provider, { account }) {
    await wait()
    const token = rid(provider === 'paypal' ? 'pp' : 'bbva')
    let outcome = 'succeeded'
    if (provider === 'paypal' && /refus|decline/i.test(account)) outcome = 'paypal_declined'
    if (provider === 'bbva' && /0000$/.test(String(account).replace(/\D/g, ''))) outcome = 'bank_rejected'
    this.vault.set(token, { type: provider, account, outcome })
    return { token }
  }

  async confirmPayment(intent, token, onStage = () => {}) {
    const pm = this.vault.get(token)
    if (!pm) throw new Error('Moyen de paiement inconnu')
    for (const s of STAGES) {
      onStage(s.id)
      await wait()
      if (s.id === 'authorize' && pm.outcome !== 'succeeded') {
        this.vault.delete(token)
        return { status: 'failed', code: pm.outcome, message: DECLINE_MESSAGES[pm.outcome] }
      }
      if (s.id === 'authorize' && intent.amount > 150000) {
        this.vault.delete(token)
        return { status: 'failed', code: 'amount_limit', message: DECLINE_MESSAGES.amount_limit }
      }
    }
    this.vault.delete(token)
    return {
      status: 'succeeded',
      transactionId: rid('txn', 12).toUpperCase(),
      authCode: String(Math.floor(100000 + Math.random() * 900000)),
      paidAt: new Date().toISOString(),
    }
  }
}

export const gateway = new MockGateway()
