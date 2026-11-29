// Lightweight SVG brand marks for the prototype. Replace with the official
// artwork from each provider's brand centre before going to production.

export function CarrefourLogo({ className = 'h-8', wordmark = true, light = false }) {
  return (
    <svg className={className} viewBox={wordmark ? '0 0 250 64' : '0 0 64 64'} role="img" aria-label="Carrefour">
      <path d="M28 14 8 32l20 18V40l-9-8 9-8z" fill="#e30613" />
      <path d="M36 14l20 18-20 18V40l9-8-9-8z" fill={light ? '#ffffff' : '#0b3a7e'} />
      {wordmark && (
        <text x="66" y="44" fontFamily="Arial, Helvetica, sans-serif" fontWeight="900" fontSize="34" fill={light ? '#ffffff' : '#0b3a7e'}>
          Carrefour
        </text>
      )}
    </svg>
  )
}

export function VisaLogo({ className = 'h-6' }) {
  return (
    <svg className={className} viewBox="0 0 96 32" role="img" aria-label="Visa">
      <text x="2" y="27" fontFamily="Arial Black, Arial, Helvetica, sans-serif" fontStyle="italic" fontWeight="900" fontSize="31" fill="#1a1f71" letterSpacing="1">
        VISA
      </text>
      <path d="M2 4h18l-2 4H2z" fill="#f7b600" opacity="0.9" />
    </svg>
  )
}

export function MastercardLogo({ className = 'h-7', withText = false }) {
  return (
    <svg className={className} viewBox={withText ? '0 0 150 48' : '0 0 64 40'} role="img" aria-label="Mastercard">
      <defs>
        <clipPath id="mc-left">
          <circle cx="24" cy="20" r="16" />
        </clipPath>
      </defs>
      <circle cx="24" cy="20" r="16" fill="#eb001b" />
      <circle cx="40" cy="20" r="16" fill="#f79e1b" />
      <circle cx="40" cy="20" r="16" fill="#ff5f00" clipPath="url(#mc-left)" />
      {withText && (
        <text x="62" y="27" fontFamily="Arial, Helvetica, sans-serif" fontWeight="700" fontSize="17" fill="currentColor">
          mastercard
        </text>
      )}
    </svg>
  )
}

export function PayPalLogo({ className = 'h-6' }) {
  return (
    <svg className={className} viewBox="0 0 124 32" role="img" aria-label="PayPal">
      <path d="M8 4h11c6 0 9 3 8 8-1 6-5 9-11 9h-4l-1.6 8H4z" fill="#003087" />
      <path d="M13 8h10c5 0 7 3 6 7-1 5-5 8-10 8h-3l-1.5 7H9z" fill="#009cde" opacity="0.9" />
      <text x="34" y="24" fontFamily="Verdana, Arial, sans-serif" fontStyle="italic" fontWeight="700" fontSize="21">
        <tspan fill="#003087">Pay</tspan>
        <tspan fill="#009cde">Pal</tspan>
      </text>
    </svg>
  )
}

export function BBVALogo({ className = 'h-6', light = false }) {
  return (
    <svg className={className} viewBox="0 0 96 32" role="img" aria-label="BBVA">
      <text x="2" y="26" fontFamily="Arial Black, Arial, Helvetica, sans-serif" fontWeight="900" fontSize="27" fill={light ? '#ffffff' : '#001391'} letterSpacing="1.5">
        BBVA
      </text>
    </svg>
  )
}

export function LockIcon({ className = 'h-4 w-4' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 1 1 8 0v4" />
    </svg>
  )
}

export function CartIcon({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h9.2a1 1 0 0 0 1-.8L20 8H6.2" />
      <circle cx="9" cy="20" r="1.4" />
      <circle cx="17" cy="20" r="1.4" />
      <path d="M8 8v6M11 8v6M14 8v6M17 8v6" opacity="0.5" />
    </svg>
  )
}
