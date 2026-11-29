import { BBVALogo, MastercardLogo, PayPalLogo, VisaLogo } from './logos'

/**
 * Payment-method registry. Adding a provider = one entry here + a form
 * component + an adapter method in the gateway.
 */
export const PAYMENT_METHODS = [
  {
    id: 'cartvisa',
    label: 'CartVisa',
    kind: 'card',
    brand: 'visa',
    hint: 'Carte bancaire Visa',
    Logo: VisaLogo,
    button: { bg: '#1a1f71', hover: '#141857', text: '#ffffff', label: 'Payer par CartVisa' },
    card: ['#1a1f71', '#2b3aa8'],
  },
  {
    id: 'mastercard',
    label: 'Mastercard',
    kind: 'card',
    brand: 'mastercard',
    hint: 'Carte de crédit ou de débit',
    Logo: MastercardLogo,
    button: { bg: '#111111', hover: '#000000', text: '#ffffff', label: 'Payer par Mastercard' },
    card: ['#1b1b1b', '#3a3a3a'],
  },
  {
    id: 'paypal',
    label: 'PayPal',
    kind: 'wallet',
    hint: 'Compte PayPal',
    Logo: PayPalLogo,
    button: { bg: '#ffc439', hover: '#f2ba36', text: '#003087', label: 'Payer avec PayPal' },
  },
  {
    id: 'bbva',
    label: 'BBVA',
    kind: 'bank',
    hint: 'Paiement depuis l’app BBVA',
    Logo: BBVALogo,
    button: { bg: '#001391', hover: '#000d66', text: '#ffffff', label: 'Valider avec BBVA' },
  },
]

export const methodById = (id) => PAYMENT_METHODS.find((m) => m.id === id)
