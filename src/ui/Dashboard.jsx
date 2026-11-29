import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, PRODUCTS } from '../data/catalog'
import { useStore } from '../state/useStore'
import { HEAT, ORDER_TYPES, clockLabel, createOrder, forecast, restock, sim } from '../world/sim'
import { LANES } from '../world/services'
import { CCTV_FEEDS } from '../world/safety'
import { cctv, clearAlarm, raiseFireAlarm, readFeed } from '../scene/Security'
import { crowdRef, ROLE_LABEL } from '../scene/People'
import { eur } from '../utils/money'
import { Icon } from './icons'

// Chart tokens (reference palette): one series hue, status colours reserved for states.
const SERIES = '#2a78d6'
const GRID = '#e6e5e0'
const MUTED = '#6b6a66'
const STATUS = { good: '#0ca30c', warning: '#fab219', critical: '#d03b3b' }
const SEQ = ['#cde2fb', '#9ec5f4', '#6da7ec', '#3987e5', '#256abf', '#184f95', '#0d366b']

export function useTick(ms = 1000) {
  const [, set] = useState(0)
  useEffect(() => {
    const id = setInterval(() => set((n) => n + 1), ms)
    return () => clearInterval(id)
  }, [ms])
}

export function Kpi({ label, value, sub }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-black tabular-nums text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  )
}

/** Single-series bar chart with per-bar hover tooltip. */
export function Bars({ data, labels, unit = '', title, height = 150, highlight }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(1, ...data)
  const W = 560
  const H = height
  const bw = W / data.length
  return (
    <figure className="relative">
      <figcaption className="mb-1 text-sm font-bold text-slate-800">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
        {[0.25, 0.5, 0.75, 1].map((k) => (
          <line key={k} x1="0" x2={W} y1={H - k * H} y2={H - k * H} stroke={GRID} strokeWidth="1" />
        ))}
        {data.map((v, i) => {
          const h = (v / max) * (H - 6)
          return (
            <g key={i} onMouseEnter={() => setHover(i)}>
              <rect x={i * bw} y="0" width={bw} height={H} fill="transparent" />
              <rect x={i * bw + 1} y={H - h} width={Math.max(1, bw - 2)} height={h} rx={Math.min(4, bw / 3)} fill={SERIES} opacity={highlight != null && highlight !== i ? 0.45 : hover === null || hover === i ? 1 : 0.6} />
            </g>
          )
        })}
        <line x1="0" x2={W} y1={H} y2={H} stroke={MUTED} strokeWidth="1" />
        {labels.map((l, i) => (i % Math.ceil(labels.length / 8) === 0 ? <text key={i} x={i * bw + bw / 2} y={H + 13} fontSize="10" fill={MUTED} textAnchor="middle">{l}</text> : null))}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute rounded-lg bg-slate-900 px-2 py-1 text-xs text-white shadow" style={{ left: `${((hover + 0.5) / data.length) * 100}%`, top: 18, transform: 'translateX(-50%)' }}>
          {labels[hover]} · <strong>{typeof data[hover] === 'number' ? Math.round(data[hover] * 100) / 100 : data[hover]}{unit}</strong>
        </div>
      )}
    </figure>
  )
}

/** Single-series line with crosshair tooltip. */
export function Line({ data, labels, title, unit = '', split }) {
  const [hover, setHover] = useState(null)
  const ref = useRef()
  const W = 560
  const H = 140
  const max = Math.max(1, ...data) * 1.1
  const x = (i) => (i / Math.max(1, data.length - 1)) * W
  const y = (v) => H - (v / max) * H
  const d = data.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')
  return (
    <figure className="relative">
      <figcaption className="mb-1 text-sm font-bold text-slate-800">{title}</figcaption>
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${H + 18}`}
        className="w-full"
        role="img"
        aria-label={title}
        onMouseMove={(e) => {
          const r = ref.current.getBoundingClientRect()
          setHover(Math.max(0, Math.min(data.length - 1, Math.round(((e.clientX - r.left) / r.width) * (data.length - 1)))))
        }}
        onMouseLeave={() => setHover(null)}
      >
        {[0.25, 0.5, 0.75].map((k) => (
          <line key={k} x1="0" x2={W} y1={H - k * H} y2={H - k * H} stroke={GRID} />
        ))}
        {split != null && <line x1={x(split)} x2={x(split)} y1="0" y2={H} stroke={MUTED} strokeDasharray="4 4" />}
        <path d={split != null ? data.slice(0, split + 1).map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ') : d} fill="none" stroke={SERIES} strokeWidth="2" />
        {split != null && <path d={data.slice(split).map((v, i) => `${i ? 'L' : 'M'}${x(i + split)},${y(v)}`).join(' ')} fill="none" stroke={SERIES} strokeWidth="2" strokeDasharray="5 4" />}
        {hover !== null && (
          <>
            <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke={MUTED} />
            <circle cx={x(hover)} cy={y(data[hover])} r="4.5" fill={SERIES} stroke="#fff" strokeWidth="2" />
          </>
        )}
        <line x1="0" x2={W} y1={H} y2={H} stroke={MUTED} />
        {labels.map((l, i) => (i % Math.ceil(labels.length / 7) === 0 ? <text key={i} x={x(i)} y={H + 13} fontSize="10" fill={MUTED} textAnchor="middle">{l}</text> : null))}
      </svg>
      {hover !== null && (
        <div className="pointer-events-none absolute rounded-lg bg-slate-900 px-2 py-1 text-xs text-white shadow" style={{ left: `${(hover / Math.max(1, data.length - 1)) * 100}%`, top: 18, transform: 'translateX(-50%)' }}>
          {labels[hover]} · <strong>{Math.round(data[hover] * 10) / 10}{unit}</strong>{split != null && hover > split ? ' (prévision)' : ''}
        </div>
      )}
    </figure>
  )
}

function stockStatus(i) {
  const s = sim.stock[i]
  const cap = sim.capacity[i]
  if (s === 0) return { key: 'critical', icon: 'Ban', label: 'Rupture' }
  if (s <= cap * 0.15) return { key: 'warning', icon: 'AlertTriangle', label: 'Stock bas' }
  return { key: 'good', icon: 'CheckCircle2', label: 'OK' }
}

function Overview() {
  useTick(1000)
  const crowd = crowdRef.current
  const present = crowd ? crowd.agents.filter((a) => a.alive && (a.role === 'shopper' || a.role === 'child')).length : 0
  const hourly = Array.from({ length: 14 }, (_, k) => PRODUCTS.reduce((s, p, i) => s + sim.hourlySales[i][8 + k] * p.price, 0))
  const ruptures = PRODUCTS.filter((p) => sim.stock[p.index] === 0).length
  const basket = sim.tickets ? sim.revenue / sim.tickets : 0
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Chiffre d’affaires (jour)" value={eur(sim.revenue)} sub={`${sim.itemsSold} articles vendus`} />
        <Kpi label="Clients présents" value={present} sub={`${sim.visitors} visiteurs aujourd’hui`} />
        <Kpi label="Panier moyen" value={eur(basket)} sub={`${sim.tickets} tickets`} />
        <Kpi label="Ruptures" value={ruptures} sub={`${sim.restockTasks.filter((t) => t.status !== 'done').length} réassorts robot en cours`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <Bars title="Ventes par heure (€)" data={hourly} labels={hourly.map((_, k) => `${8 + k}h`)} unit=" €" highlight={Math.floor(sim.time) - 8} />
        </div>
        <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <Line title="File d’attente moyenne aux caisses (clients/caisse, dernières minutes)" data={sim.queueHistory.length > 1 ? sim.queueHistory : [0, 0]} labels={(sim.queueHistory.length > 1 ? sim.queueHistory : [0, 0]).map((_, i, a) => `−${(a.length - 1 - i) * 4}s`)} />
        </div>
      </div>
      <Events />
    </div>
  )
}

export function Events() {
  useTick(1000)
  return (
    <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <h3 className="text-sm font-bold text-slate-800">Journal en temps réel</h3>
      <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto text-xs" aria-live="polite">
        {sim.events.slice(0, 40).map((e, i) => (
          <li key={e.real + '' + i} className="flex gap-2">
            <span className="font-mono text-slate-400">{e.t}</span>
            <Icon name={{ danger: 'Siren', warn: 'AlertTriangle', success: 'CheckCircle2' }[e.level] || 'Info'} className={`h-3.5 w-3.5 shrink-0 ${{ danger: 'text-red-600', warn: 'text-amber-600', success: 'text-emerald-600' }[e.level] || 'text-slate-400'}`} />
            <span className="text-slate-700">{e.text}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Flows() {
  useTick(1500)
  const canvas = useRef()
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const ctx = c.getContext('2d')
    const max = Math.max(1, ...sim.heat)
    ctx.fillStyle = '#f4f3ef'
    ctx.fillRect(0, 0, c.width, c.height)
    for (let z = 0; z < HEAT.h; z++) {
      for (let x = 0; x < HEAT.w; x++) {
        const v = sim.heat[z * HEAT.w + x]
        if (!v) continue
        const k = Math.min(SEQ.length - 1, Math.floor(Math.sqrt(v / max) * SEQ.length))
        ctx.fillStyle = SEQ[k]
        ctx.fillRect(x * 6, z * 6, 6, 6)
      }
    }
  })
  const zones = {}
  const crowd = crowdRef.current
  if (crowd) for (const a of crowd.agents) if (a.alive && a.role === 'shopper') {
    const k = a.x < -19.5 ? 'Hall Maison' : a.z > 13.5 ? 'Galerie' : a.z > 8 ? 'Caisses' : 'Hall alimentaire'
    zones[k] = (zones[k] || 0) + 1
  }
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
      <figure className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <figcaption className="mb-2 text-sm font-bold text-slate-800">Carte de chaleur des flux clients (vue de dessus, cumul du jour)</figcaption>
        <canvas ref={canvas} width={HEAT.w * 6} height={HEAT.h * 6} className="mx-auto h-auto max-h-[60vh] w-auto max-w-full rounded-lg" role="img" aria-label="Carte de chaleur des déplacements clients" />
        <div className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
          <span>Faible</span>
          {SEQ.map((c) => <span key={c} className="h-3 w-6" style={{ background: c }} />)}
          <span>Forte affluence</span>
        </div>
      </figure>
      <div className="space-y-3">
        <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <h3 className="text-sm font-bold text-slate-800">Clients par zone (instantané)</h3>
          <dl className="mt-2 space-y-1 text-sm">
            {Object.entries(zones).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
              <div key={k} className="flex justify-between"><dt className="text-slate-600">{k}</dt><dd className="font-bold tabular-nums">{v}</dd></div>
            ))}
          </dl>
        </div>
        <p className="text-xs text-slate-500">Analyse anonyme : positions agrégées sur une grille de 1 m, aucune donnée personnelle.</p>
      </div>
    </div>
  )
}

export function Stock() {
  useTick(1500)
  const [filter, setFilter] = useState('alert')
  const [sel, setSel] = useState(null)
  const alerts = PRODUCTS.filter((p) => sim.stock[p.index] <= sim.capacity[p.index] * 0.3)
  const rows = (filter === 'alert' && alerts.length ? alerts : PRODUCTS).sort((a, b) => sim.stock[a.index] / sim.capacity[a.index] - sim.stock[b.index] / sim.capacity[b.index])
  const p = sel ?? rows[0]
  const hist = p ? sim.history[p.index] : []
  const fc = p ? forecast(p.index) : []
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800">Stocks en rayon · détection automatique des ruptures</h3>
          <div className="flex gap-1 text-xs" role="tablist">
            {[['alert', 'Alertes'], ['all', 'Tout']].map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={`rounded-full px-2.5 py-1 font-bold ${filter === k ? 'bg-crf-blue text-white' : 'bg-slate-100 text-slate-600'}`}>{l}</button>
            ))}
          </div>
        </div>
        <div className="mt-2 max-h-[52vh] overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-white text-slate-500">
              <tr><th className="py-1">Produit</th><th>Rayon</th><th>Stock</th><th>État</th><th className="text-right">Prév. 7 j</th><th /></tr>
            </thead>
            <tbody>
              {rows.slice(0, 80).map((r) => {
                const s = stockStatus(r.index)
                const f = forecast(r.index).reduce((a, b) => a + b, 0)
                return (
                  <tr key={r.id} className={`border-t border-slate-100 ${p?.id === r.id ? 'bg-crf-sky' : ''}`}>
                    <td className="py-1.5"><button type="button" className="text-left font-semibold text-slate-800 hover:underline" onClick={() => setSel(r)}>{r.name}</button></td>
                    <td className="text-slate-500">{CATEGORIES[r.cat].number}</td>
                    <td className="tabular-nums">
                      <span className="inline-block h-1.5 w-16 rounded bg-slate-100 align-middle"><span className="block h-1.5 rounded" style={{ width: `${(sim.stock[r.index] / sim.capacity[r.index]) * 100}%`, background: STATUS[s.key] }} /></span>{' '}
                      {sim.stock[r.index]}/{sim.capacity[r.index]}
                    </td>
                    <td><span className="whitespace-nowrap font-semibold" style={{ color: s.key === 'warning' ? '#8a5a00' : STATUS[s.key] }}><Icon name={s.icon} className="inline h-3.5 w-3.5 align-[-2px]" /> {s.label}</span></td>
                    <td className="text-right tabular-nums">{f}</td>
                    <td className="text-right">{s.key !== 'good' && <button type="button" className="rounded-full bg-slate-100 px-2 py-0.5 font-bold text-crf-blue" onClick={() => restock(r.index)}>Réassort</button>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
      <div className="space-y-4">
        {p && (
          <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <p className="text-xs font-semibold uppercase text-slate-500">Prévision de la demande</p>
            <p className="font-bold text-slate-900">{p.name}</p>
            <Line title="Ventes 14 j + prévision 7 j (lissage exponentiel de Holt)" data={[...hist, ...fc]} labels={[...hist.map((_, i) => `J−${14 - i}`), ...fc.map((_, i) => `J+${i + 1}`)]} split={hist.length - 1} unit=" u." />
            <p className="mt-2 text-xs text-slate-600">
              Couverture du stock en rayon : <strong>{(sim.stock[p.index] / Math.max(0.1, fc[0])).toFixed(1)} jour(s)</strong>. Commande suggérée : <strong>{Math.max(0, fc.reduce((a, b) => a + b, 0) - sim.stock[p.index])} unités</strong>.
            </p>
          </section>
        )}
        <section className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
          <h3 className="text-sm font-bold text-slate-800">Robots & tâches de réassort</h3>
          <ul className="mt-2 space-y-1 text-xs">
            {(crowdRef.current?.agents || []).filter((a) => a.alive && a.role.startsWith('robot')).map((a) => (
              <li key={a.id} className="flex justify-between"><span className="flex items-center gap-1.5"><Icon name="Bot" className="h-3.5 w-3.5" /> {ROLE_LABEL[a.role]}</span><span className="text-slate-500">{a.state === 'dock' ? 'À la station' : a.state === 'restocking' ? 'Réassort en cours' : a.state === 'toShelf' ? 'En route vers le rayon' : 'En mission'}</span></li>
            ))}
          </ul>
          <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto text-xs">
            {sim.restockTasks.slice(-12).reverse().map((t, i) => (
              <li key={i} className="flex justify-between"><span>{PRODUCTS[t.idx].name}</span><span className="text-slate-500">{{ queued: 'En attente', enroute: 'En route', restocking: 'En cours', done: 'Terminé' }[t.status]}</span></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

export function Checkouts() {
  useTick(800)
  const qs = LANES.map((l) => sim.queues['lane' + l.number].length)
  const kq = Object.entries(sim.queues).filter(([k]) => k.startsWith('kiosk')).map(([, v]) => v.length)
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={sim.autoLanes} onChange={(e) => { sim.autoLanes = e.target.checked }} className="h-4 w-4" />
          Gestion intelligente des caisses (ouverture/fermeture automatique selon la file)
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-5">
        {LANES.map((l, i) => (
          <div key={l.number} className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
            <p className="text-xs text-slate-500">Caisse {l.number}</p>
            <p className="font-bold" style={{ color: sim.lanesOpen[i] ? STATUS.good : STATUS.critical }}><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-current align-middle" aria-hidden="true" />{sim.lanesOpen[i] ? 'Ouverte' : 'Fermée'}</p>
            <p className="text-2xl font-black tabular-nums">{qs[i]}</p>
            <p className="text-xs text-slate-500">client(s) en file</p>
            <button type="button" className="mt-2 w-full rounded-full bg-slate-100 py-1 text-xs font-bold text-crf-blue" onClick={() => { sim.lanesOpen[i] = !sim.lanesOpen[i] }}>{sim.lanesOpen[i] ? 'Fermer' : 'Ouvrir'}</button>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <Bars title="Clients en file par caisse automatique (1–8)" data={kq} labels={kq.map((_, i) => `SCO ${i + 1}`)} height={110} />
      </div>
    </div>
  )
}

export function Orders() {
  useTick(1000)
  const steps = { drive: ['Reçue', 'En préparation', 'Prête', 'Retirée'], clickcollect: ['Reçue', 'En préparation', 'Prête', 'Retirée'], livraison: ['Reçue', 'En préparation', 'En livraison', 'Livrée'] }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {Object.entries(ORDER_TYPES).map(([k, l]) => (
          <button key={k} type="button" className="rounded-full bg-crf-blue px-3 py-1.5 text-xs font-bold text-white" onClick={() => createOrder(k)}>+ Simuler une commande {l}</button>
        ))}
      </div>
      <ul className="space-y-2">
        {sim.orders.map((o) => (
          <li key={o.id} className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-bold">{o.id} · {ORDER_TYPES[o.type]} {o.mine && <span className="rounded-full bg-crf-sky px-2 text-[10px] text-crf-blue">vous</span>}</span>
              <span className="text-slate-500">{o.customer} · {o.items.length} art. · {eur(o.total)} · {o.slot}</span>
            </div>
            <ol className="mt-2 grid grid-cols-4 gap-1 text-[11px]">
              {steps[o.type].map((s, i) => (
                <li key={s} className={`rounded px-1.5 py-1 text-center font-semibold ${i < o.step ? 'bg-emerald-50 text-emerald-800' : i === o.step ? 'bg-crf-blue text-white' : 'bg-slate-100 text-slate-400'}`}>{i < o.step && <Icon name="Check" className="mr-0.5 inline h-3 w-3" />}{s}</li>
              ))}
            </ol>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Feed({ i }) {
  const ref = useRef()
  useEffect(() => {
    const id = setInterval(() => {
      const c = ref.current
      if (c) readFeed(i, c.getContext('2d'))
    }, 500)
    return () => clearInterval(id)
  }, [i])
  return (
    <figure className="overflow-hidden rounded-xl bg-black ring-1 ring-slate-700">
      <div className="relative">
        <canvas ref={ref} width={256} height={144} className="block h-auto w-full" aria-label={CCTV_FEEDS[i].label} />
        <span className="absolute left-2 top-1 font-mono text-[10px] text-white/90"><span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-red-500 align-middle" aria-hidden="true" />REC {clockLabel()}</span>
      </div>
      <figcaption className="px-2 py-1 font-mono text-[11px] text-white/80">{CCTV_FEEDS[i].label}</figcaption>
    </figure>
  )
}

export function Security() {
  useTick(1000)
  useEffect(() => {
    cctv.wanted = true
    return () => { cctv.wanted = false }
  }, [])
  const alarm = sim.alarm
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
        <span className="font-bold" style={{ color: alarm ? STATUS.critical : STATUS.good }}><span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-current align-middle" aria-hidden="true" />{alarm ? alarm.text : 'Aucune alarme active'}</span>
        <span className="flex-1" />
        <button type="button" className="rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white" onClick={() => raiseFireAlarm('Test depuis le poste de sécurité')}>Déclencher l’alarme incendie (test)</button>
        <button type="button" className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700" onClick={clearAlarm} disabled={!alarm}>Acquitter / fin d’alerte</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CCTV_FEEDS.map((_, i) => <Feed key={i} i={i} />)}
      </div>
      <p className="text-xs text-slate-500">Vidéoprotection : 6 caméras en direct (rendu temps réel) + {29} dômes. Portiques EAS aux sorties, détecteurs de fumée et déclencheurs manuels reliés au poste.</p>
      <Events />
    </div>
  )
}

export function SimControls() {
  useTick(500)
  return (
    <div className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-slate-800">Horloge du magasin</span>
        <span className="font-mono text-lg font-black">{clockLabel()} · Jour {sim.day}</span>
      </div>
      <label className="block text-xs font-semibold text-slate-600">
        Heure
        <input type="range" min="0" max="23.9" step="0.1" value={sim.time} onChange={(e) => { sim.time = Number(e.target.value) }} className="mt-1 w-full" />
      </label>
      <div className="flex flex-wrap gap-2 text-xs">
        {[[0, 'Pause'], [1, '×1 (1 min/s)'], [10, '×10'], [60, '×60']].map(([v, l]) => (
          <button key={l} type="button" onClick={() => { sim.paused = v === 0; if (v) sim.speed = v }} className={`rounded-full px-3 py-1 font-bold ${(v === 0 ? sim.paused : !sim.paused && sim.speed === v) ? 'bg-crf-blue text-white' : 'bg-slate-100 text-slate-700'}`}>{v === 0 && <Icon name="Pause" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />}{l}</button>
        ))}
        {[[9, 'Matin'], [13, 'Midi'], [19.5, 'Crépuscule'], [23, 'Nuit']].map(([h, l]) => (
          <button key={l} type="button" onClick={() => { sim.time = h }} className="rounded-full bg-slate-100 px-3 py-1 font-bold text-slate-700">{l}</button>
        ))}
      </div>
    </div>
  )
}

const TABS = [
  ['overview', 'Vue d’ensemble', Overview, 'ChartColumn'],
  ['flows', 'Flux clients', Flows, 'Compass'],
  ['stock', 'Stocks & prévisions', Stock, 'Package'],
  ['checkouts', 'Caisses', Checkouts, 'ScanBarcode'],
  ['orders', 'Commandes', Orders, 'Truck'],
  ['security', 'Sécurité & vidéo', Security, 'Cctv'],
]

export default function Dashboard() {
  const tab = useStore((s) => s.dashTab)
  const close = useStore((s) => s.closeOverlay)
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])
  const Body = useMemo(() => (TABS.find((t) => t[0] === tab) || TABS[0])[2], [tab])
  return (
    <div className="fixed inset-0 z-40 flex bg-slate-950/50 sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-labelledby="dash-title" className="mx-auto flex h-full w-full max-w-7xl flex-col overflow-hidden bg-[#fcfcfb] shadow-2xl sm:rounded-3xl">
        <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 px-4 py-3">
          <h2 id="dash-title" className="text-lg font-black text-slate-900">Espace Direction · Pilotage en temps réel</h2>
          <span className="rounded-full bg-crf-sky px-2 py-0.5 font-mono text-xs font-bold text-crf-blue">{clockLabel()}</span>
          <span className="flex-1" />
          <button type="button" onClick={close} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Fermer le tableau de bord"><Icon name="X" /></button>
          <nav className="flex w-full gap-1 overflow-x-auto" role="tablist" aria-label="Sections du tableau de bord">
            {TABS.map(([id, label, , icon]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => useStore.setState({ dashTab: id })} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold ${tab === id ? 'bg-crf-blue text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                <Icon name={icon} className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
        </header>
        <div className="flex-1 overflow-y-auto p-4">
          <Body />
        </div>
      </div>
    </div>
  )
}
