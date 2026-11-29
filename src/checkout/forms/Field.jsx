import { useId } from 'react'

export default function Field({ label, error, hint, className = '', children, ...props }) {
  const genId = useId()
  const id = props.id || genId
  const errId = `${id}-err`
  const hintId = `${id}-hint`
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      {children ? (
        children({ id, 'aria-invalid': !!error, 'aria-describedby': [error && errId, hint && hintId].filter(Boolean).join(' ') || undefined })
      ) : (
        <input
          id={id}
          aria-invalid={!!error}
          aria-describedby={[error && errId, hint && hintId].filter(Boolean).join(' ') || undefined}
          className={`w-full rounded-xl border bg-white px-3.5 py-3 text-base text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-crf-blue focus:ring-4 focus:ring-crf-blue/15 ${error ? 'border-crf-red' : 'border-slate-300'}`}
          {...props}
        />
      )}
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-slate-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="mt-1 text-xs font-semibold text-crf-red" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
