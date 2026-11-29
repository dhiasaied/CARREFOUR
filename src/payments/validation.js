export const digits = (s) => String(s || '').replace(/\D/g, '')

export function luhn(num) {
  const d = digits(num)
  if (d.length < 12) return false
  let sum = 0
  for (let i = 0; i < d.length; i++) {
    let n = +d[d.length - 1 - i]
    if (i % 2) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
  }
  return sum % 10 === 0
}

export function detectBrand(num) {
  const d = digits(num)
  if (/^4/.test(d)) return 'visa'
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(d)) return 'mastercard'
  return null
}

export const formatCardNumber = (v) => digits(v).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 ')

export function formatExpiry(v) {
  const d = digits(v).slice(0, 4)
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
}

export function parseExpiry(v) {
  const [mm, yy] = String(v).split('/')
  return { month: +mm, year: 2000 + +yy }
}

export function validateCard({ number, holder, expiry, cvc }, expectedBrand, now = new Date()) {
  const errors = {}
  const d = digits(number)
  if (d.length !== 16) errors.number = 'Le numéro doit comporter 16 chiffres.'
  else if (!luhn(d)) errors.number = 'Numéro de carte invalide.'
  else if (expectedBrand && detectBrand(d) !== expectedBrand) errors.number = expectedBrand === 'visa' ? 'Ce numéro n’est pas une carte Visa.' : 'Ce numéro n’est pas une carte Mastercard.'
  if (!holder || holder.trim().length < 2) errors.holder = 'Indiquez le nom figurant sur la carte.'
  const { month, year } = parseExpiry(expiry)
  if (!/^\d{2}\/\d{2}$/.test(expiry || '') || month < 1 || month > 12) errors.expiry = 'Format attendu : MM/AA.'
  else if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) errors.expiry = 'Cette carte est expirée.'
  if (!/^\d{3}$/.test(cvc || '')) errors.cvc = 'Le cryptogramme comporte 3 chiffres.'
  return errors
}

export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v || '')
export const isPhone = (v) => digits(v).length >= 9 && digits(v).length <= 15
