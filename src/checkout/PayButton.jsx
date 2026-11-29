import { Icon } from '../ui/icons'

export default function PayButton({ method, amountLabel, busy, type = 'submit', onClick, label }) {
  const b = method.button
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={busy}
      className="group flex w-full items-center justify-center gap-3 rounded-2xl px-5 py-4 text-base font-extrabold shadow-lg transition hover:brightness-95 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
      style={{ background: b.bg, color: b.text }}
    >
      <Icon name="Lock" className="h-5 w-5" />
      <span>{`${label || b.label} · ${amountLabel}`}</span>
    </button>
  )
}
