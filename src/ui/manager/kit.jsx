// Small UI kit shared by the manager screens: cards, badges, buttons, a
// sortable/filterable data table with CSV/Excel/PDF export, form fields.
import { useMemo, useState } from 'react'
import { Icon } from '../icons'
import { exportCSV, exportPDF, exportXLSX } from '../../biz/export'

export const eur = (v) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(v || 0)
export const eur0 = (v) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v || 0)
export const num = (v) => new Intl.NumberFormat('fr-FR').format(Math.round(v || 0))
export const pct = (v) => `${(v * 100).toFixed(1).replace('.', ',')} %`

export function Card({ title, icon, actions, children, className = '' }) {
  return (
    <section className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`}>
      {(title || actions) && (
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && (
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              {icon && <Icon name={icon} className="h-4 w-4 text-crf-blue" />}
              {title}
            </h3>
          )}
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  )
}

export function Stat({ label, value, sub, icon, trend, tone = 'blue' }) {
  const toneCls = { blue: 'bg-crf-sky text-crf-blue', red: 'bg-red-50 text-crf-red', green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', slate: 'bg-slate-100 text-slate-700' }[tone]
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      {icon && (
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${toneCls}`}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
      )}
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
        <p className="truncate text-xl font-black tabular-nums text-slate-900">{value}</p>
        {(sub || trend != null) && (
          <p className="flex items-center gap-1 text-xs text-slate-500">
            {trend != null && (
              <span className={`inline-flex items-center font-bold ${trend >= 0 ? 'text-emerald-700' : 'text-crf-red'}`}>
                <Icon name={trend >= 0 ? 'ArrowUpRight' : 'ArrowDownRight'} className="h-3.5 w-3.5" />
                {Math.abs(trend * 100).toFixed(1).replace('.', ',')} %
              </span>
            )}
            {sub}
          </p>
        )}
      </div>
    </div>
  )
}

const BADGE = {
  green: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  red: 'bg-red-50 text-red-800 ring-red-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  blue: 'bg-crf-sky text-crf-blue ring-blue-200',
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
}
const STATUS_TONE = {
  OK: 'green', Payée: 'green', Livrée: 'green', Résolu: 'green', Résolue: 'green', Approuvé: 'green', Validé: 'green', Remboursé: 'green', Actif: 'red', 'En cours': 'blue', Ouvert: 'red', Ouverte: 'red',
  'À payer': 'amber', 'En attente': 'amber', Demandé: 'amber', Brouillon: 'slate', Envoyée: 'blue', 'En transit': 'blue', Facturée: 'green', Refusé: 'red', Retiré: 'slate', Démarqué: 'amber', Accepté: 'blue', Clôturé: 'slate',
  Haute: 'red', Normale: 'slate', Basse: 'slate', Terminée: 'slate', Programmée: 'blue', Inactif: 'slate',
}
export function Badge({ children, tone }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${BADGE[tone || STATUS_TONE[children] || 'slate']}`}>{children}</span>
}

export function Btn({ children, icon, onClick, kind = 'primary', small, disabled, type = 'button', title }) {
  const cls = {
    primary: 'bg-crf-blue text-white hover:bg-crf-blue-dark',
    red: 'bg-crf-red text-white hover:bg-red-700',
    ghost: 'bg-slate-100 text-slate-800 hover:bg-slate-200',
    outline: 'bg-white text-crf-blue ring-1 ring-crf-blue/30 hover:bg-crf-sky',
    green: 'bg-emerald-600 text-white hover:bg-emerald-700',
  }[kind]
  return (
    <button type={type} title={title} disabled={disabled} onClick={onClick} className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${small ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-2 text-sm'} ${cls}`}>
      {icon && <Icon name={icon} className={small ? 'h-3.5 w-3.5' : 'h-4 w-4'} />}
      {children}
    </button>
  )
}

export function Field({ label, children, className = '' }) {
  return (
    <label className={`block text-xs font-semibold text-slate-600 ${className}`}>
      {label}
      <div className="mt-1">{children}</div>
    </label>
  )
}
export const inputCls = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-crf-blue focus:outline-none focus:ring-2 focus:ring-crf-blue/20'

export function Select({ value, onChange, options, className = '' }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} ${className}`}>
      {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
    </select>
  )
}

export function ExportMenu({ name, title, cols, rows }) {
  const [open, setOpen] = useState(false)
  const run = (f) => {
    setOpen(false)
    f()
  }
  return (
    <div className="relative">
      <Btn small kind="outline" icon="Download" onClick={() => setOpen((o) => !o)}>Exporter</Btn>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl bg-white shadow-xl ring-1 ring-slate-200">
          <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => run(() => exportXLSX(name, cols, rows, title))}><Icon name="FileSpreadsheet" className="h-4 w-4 text-emerald-700" /> Excel (.xlsx)</button>
          <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => run(() => exportCSV(name, cols, rows))}><Icon name="FileText" className="h-4 w-4 text-slate-600" /> CSV</button>
          <button type="button" className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => run(() => exportPDF(name, title, cols, rows))}><Icon name="Printer" className="h-4 w-4 text-crf-red" /> PDF</button>
        </div>
      )}
    </div>
  )
}

/**
 * cols: [{ key, label, fmt?, render?, align?, sort? }]
 * filters: [{ key, label, options }] — exact-match dropdowns
 */
export function DataTable({ cols, rows, title, icon, name = 'export', filters = [], search = true, actions, pageSize = 12, empty = 'Aucune donnée', rowKey = (r) => r.id }) {
  const [q, setQ] = useState('')
  const [f, setF] = useState({})
  const [sort, setSort] = useState(null)
  const [page, setPage] = useState(0)
  const shown = useMemo(() => {
    let out = rows
    for (const flt of filters) if (f[flt.key]) out = out.filter((r) => String(typeof flt.get === 'function' ? flt.get(r) : r[flt.key]) === f[flt.key])
    if (q) {
      const s = q.toLowerCase()
      out = out.filter((r) => cols.some((c) => String(c.fmt ? c.fmt(typeof c.key === 'function' ? c.key(r) : r[c.key], r) : typeof c.key === 'function' ? c.key(r) : r[c.key] ?? '').toLowerCase().includes(s)))
    }
    if (sort) {
      const c = cols.find((x) => x.label === sort.label)
      const val = (r) => (c.sort ? c.sort(r) : typeof c.key === 'function' ? c.key(r) : r[c.key])
      out = [...out].sort((a, b) => {
        const va = val(a)
        const vb = val(b)
        return (typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va ?? '').localeCompare(String(vb ?? ''), 'fr')) * sort.dir
      })
    }
    return out
  }, [rows, q, f, sort, cols, filters])
  const pages = Math.max(1, Math.ceil(shown.length / pageSize))
  const p = Math.min(page, pages - 1)
  const exportCols = cols.filter((c) => c.key != null && !c.noExport)
  return (
    <Card
      title={title}
      icon={icon}
      actions={
        <>
          {actions}
          <ExportMenu name={name} title={title || name} cols={exportCols} rows={shown} />
        </>
      }
    >
      {(search || filters.length > 0) && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {search && (
            <div className="relative min-w-[12rem] flex-1">
              <Icon name="Search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} placeholder="Rechercher…" aria-label="Rechercher dans le tableau" className={`${inputCls} pl-9`} />
            </div>
          )}
          {filters.map((flt) => (
            <select key={flt.key} aria-label={flt.label} value={f[flt.key] || ''} onChange={(e) => (setF((x) => ({ ...x, [flt.key]: e.target.value })), setPage(0))} className={`${inputCls} w-auto`}>
              <option value="">{flt.label} : tous</option>
              {flt.options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>))}
            </select>
          ))}
          <span className="text-xs text-slate-500">{shown.length} résultat(s)</span>
        </div>
      )}
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] uppercase tracking-wide text-slate-500">
              {cols.map((c) => (
                <th key={c.label} className={`whitespace-nowrap px-2 py-2 font-bold ${c.align === 'right' ? 'text-right' : ''}`}>
                  {c.key != null ? (
                    <button type="button" className="inline-flex items-center gap-1 hover:text-crf-blue" onClick={() => setSort((s) => ({ label: c.label, dir: s?.label === c.label ? -s.dir : 1 }))}>
                      {c.label}
                      {sort?.label === c.label && <Icon name={sort.dir > 0 ? 'ChevronRight' : 'ChevronLeft'} className="h-3 w-3 rotate-90" />}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.slice(p * pageSize, (p + 1) * pageSize).map((r) => (
              <tr key={rowKey(r)} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                {cols.map((c) => {
                  const v = typeof c.key === 'function' ? c.key(r) : r[c.key]
                  return (
                    <td key={c.label} className={`px-2 py-2 align-middle ${c.align === 'right' ? 'text-right tabular-nums' : ''}`}>
                      {c.render ? c.render(v, r) : c.fmt ? c.fmt(v, r) : v}
                    </td>
                  )
                })}
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={cols.length} className="px-2 py-6 text-center text-sm text-slate-500">{empty}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="mt-3 flex items-center justify-end gap-2 text-xs text-slate-600">
          <Btn small kind="ghost" icon="ChevronLeft" disabled={p === 0} onClick={() => setPage(p - 1)} />
          Page {p + 1} / {pages}
          <Btn small kind="ghost" icon="ChevronRight" disabled={p >= pages - 1} onClick={() => setPage(p + 1)} />
        </div>
      )}
    </Card>
  )
}

/** Line/area chart for one or two series with hover readout. */
export function TrendChart({ series, labels, title, height = 180, fmt = eur0 }) {
  const [hover, setHover] = useState(null)
  const W = 640
  const H = height
  const n = labels.length
  const max = Math.max(1, ...series.flatMap((s) => s.data)) * 1.08
  const X = (i) => (n <= 1 ? W / 2 : (i / (n - 1)) * W)
  const Y = (v) => H - (v / max) * H
  const colors = ['#2a78d6', '#e30613', '#0ca30c']
  return (
    <figure>
      {title && <figcaption className="mb-1 flex flex-wrap items-center gap-3 text-sm font-bold text-slate-800">{title}{series.length > 1 && series.map((s, i) => <span key={s.name} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600"><span className="h-2 w-3 rounded" style={{ background: colors[i] }} />{s.name}</span>)}</figcaption>}
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H + 20}`} className="w-full" role="img" aria-label={title} onMouseLeave={() => setHover(null)} onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setHover(Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1)))))
        }}>
          {[0.25, 0.5, 0.75, 1].map((k) => <line key={k} x1="0" x2={W} y1={H - k * H} y2={H - k * H} stroke="#e6e5e0" />)}
          {series.map((s, si) => {
            const d = s.data.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')
            return (
              <g key={s.name}>
                {si === 0 && <path d={`${d}L${W},${H}L0,${H}Z`} fill={colors[0]} opacity="0.08" />}
                <path d={d} fill="none" stroke={colors[si]} strokeWidth="2" strokeDasharray={s.dashed ? '5 4' : undefined} />
              </g>
            )
          })}
          <line x1="0" x2={W} y1={H} y2={H} stroke="#6b6a66" />
          {labels.map((l, i) => (n <= 14 || i % Math.ceil(n / 10) === 0) && <text key={i} x={X(i)} y={H + 14} fontSize="10" textAnchor="middle" fill="#6b6a66">{l}</text>)}
          {hover != null && <line x1={X(hover)} x2={X(hover)} y1="0" y2={H} stroke="#94a3b8" strokeDasharray="3 3" />}
          {hover != null && series.map((s, si) => <circle key={si} cx={X(hover)} cy={Y(s.data[hover])} r="4" fill={colors[si]} />)}
        </svg>
        {hover != null && (
          <div className="pointer-events-none absolute top-0 rounded-lg bg-slate-900 px-2 py-1 text-xs text-white shadow" style={{ left: `${Math.min(80, (hover / Math.max(1, n - 1)) * 100)}%` }}>
            <p className="font-bold">{labels[hover]}</p>
            {series.map((s) => <p key={s.name}>{s.name} : {fmt(s.data[hover])}</p>)}
          </div>
        )}
      </div>
    </figure>
  )
}

/** Horizontal bars (ranking). */
export function RankBars({ items, fmt = eur0, tone = '#2a78d6' }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <ul className="space-y-1.5">
      {items.map((it) => (
        <li key={it.label} className="text-xs">
          <div className="flex justify-between gap-2"><span className="truncate font-semibold text-slate-700">{it.label}</span><span className="tabular-nums text-slate-600">{fmt(it.value)}</span></div>
          <div className="mt-0.5 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${(it.value / max) * 100}%`, background: tone }} /></div>
        </li>
      ))}
    </ul>
  )
}

export function Dialog({ title, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-900/50 p-3" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="text-lg font-black text-slate-900">{title}</h3>
          <button type="button" aria-label="Fermer" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-xl bg-slate-100 hover:bg-slate-200"><Icon name="X" className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}
