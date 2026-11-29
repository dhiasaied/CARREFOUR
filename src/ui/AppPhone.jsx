import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, PRODUCTS, PRODUCTS_BY_ID, unitPriceLabel } from '../data/catalog'
import { COUPON_BY_ID, personalCoupons, recommend } from '../data/loyalty'
import { productSpot } from '../world/nav'
import { SUGGESTIONS, answer, findProducts } from '../data/assistant'
import { input, useStore } from '../state/useStore'
import { buildOrder, eur, qtyLabel } from '../utils/money'
import { CarrefourLogo } from '../payments/logos'
import { sim, ORDER_TYPES } from '../world/sim'
import { useBiz } from '../biz/store'
import { priceInfo } from '../biz/pricing'
import Receipt from '../checkout/Receipt'
import { Icon } from './icons'

const TABS = [
  ['home', 'Home', 'Accueil'],
  ['scango', 'ScanLine', 'Scan & Go'],
  ['search', 'Search', 'Recherche'],
  ['lists', 'ListChecks', 'Listes'],
  ['coupons', 'Ticket', 'Coupons'],
  ['history', 'Receipt', 'Achats'],
  ['assistant', 'MessageCircle', 'Carla'],
  ['account', 'User', 'Compte'],
]

/** Web Speech API (fr-FR) wrapped as a tiny hook; degrades gracefully. */
function useVoice(onText) {
  const [listening, setListening] = useState(false)
  const rec = useRef(null)
  const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
  const start = () => {
    if (!SR) return useStore.getState().toast('Recherche vocale non disponible dans ce navigateur', 'info')
    const r = new SR()
    r.lang = 'fr-FR'
    r.interimResults = false
    r.onresult = (e) => onText(e.results[0][0].transcript)
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    rec.current = r
    setListening(true)
    r.start()
  }
  useEffect(() => () => rec.current?.abort?.(), [])
  return { listening, start, supported: !!SR }
}

function Barcode({ value }) {
  const bars = []
  let x = 0
  for (let i = 0; i < value.length * 4; i++) {
    const w = 1 + ((value.charCodeAt(i % value.length) + i) % 3)
    if (i % 2 === 0) bars.push(<rect key={i} x={x} y="0" width={w} height="44" fill="#111" />)
    x += w + 1
  }
  return (
    <svg viewBox={`0 0 ${x} 44`} className="h-12 w-full" preserveAspectRatio="none" aria-label={`Code-barres carte ${value}`}>
      {bars}
    </svg>
  )
}

function ProductRow({ p, why, onClose }) {
  const st = useStore()
  const spot = () => productSpot(p.index, p.name)
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="h-10 w-2 shrink-0 rounded-full" style={{ background: p.colors?.bg ?? p.fruit?.color }} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <button type="button" className="block w-full truncate text-left text-sm font-semibold text-slate-900 hover:underline" onClick={() => st.openOverlay('product', { productId: p.id })}>
          {p.name}
        </button>
        <p className="truncate text-xs text-slate-500">{why || `${p.brand} · Rayon ${CATEGORIES[p.cat].number} · ${unitPriceLabel(p)}`}</p>
      </div>
      <span className={`text-right text-sm font-black tabular-nums ${p.promo || priceInfo(p).promo ? 'text-crf-red' : ''}`}>{priceInfo(p).base > priceInfo(p).price && <span className="block text-[10px] font-semibold text-slate-400 line-through">{eur(p.price)}</span>}{eur(priceInfo(p).price)}</span>
      <div className="flex flex-col gap-1">
        <button type="button" className="rounded-full bg-crf-blue px-2.5 py-1 text-[11px] font-bold text-white" onClick={() => (p.unit === 'kg' ? st.openOverlay('weigh', { productId: p.id }) : (st.add(p.id), st.toast(`Ajouté : ${p.name}`, 'success')))} aria-label={`Ajouter ${p.name}`}>
          Ajouter
        </button>
        <button type="button" className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-crf-blue" onClick={() => { const s = spot(); if (s) { st.guideTo(s); onClose?.() } }} aria-label={`Guider vers ${p.name}`}>
          Y aller
        </button>
      </div>
    </li>
  )
}

function Home() {
  const s = useStore()
  const recos = useMemo(() => recommend(s.cart, s.history, 6), [s.cart, s.history])
  const promos = useMemo(() => personalCoupons(s.history, s.cart).filter((c) => c.forYou).slice(0, 3), [s.history, s.cart])
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-br from-crf-blue to-crf-blue-dark p-4 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <span className="rounded-lg bg-white px-2 py-1"><CarrefourLogo className="h-5" /></span>
          <span className="text-xs font-bold uppercase tracking-wider text-white/80">Carte fidélité</span>
        </div>
        <p className="mt-3 text-sm text-white/80">{s.member}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-white/10 p-2">
            <p className="text-[11px] uppercase text-white/70">Points</p>
            <p className="text-2xl font-black tabular-nums">{s.points}</p>
          </div>
          <div className="rounded-xl bg-white/10 p-2">
            <p className="text-[11px] uppercase text-white/70">Cagnotte</p>
            <p className="text-2xl font-black tabular-nums">{eur(s.cagnotte)}</p>
          </div>
        </div>
        <div className="mt-3 rounded-xl bg-white p-2">
          <Barcode value={s.card} />
          <p className="text-center font-mono text-xs tracking-[0.3em] text-slate-700">{s.card}</p>
        </div>
        <p className="mt-2 text-[11px] text-white/70">1 point par euro · 5 % de vos achats reversés sur la cagnotte, utilisable en caisse.</p>
      </div>
      {promos.length > 0 && (
        <section>
          <h3 className="mb-2 text-sm font-extrabold text-slate-900">Promotions personnalisées</h3>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {promos.map((c) => (
              <button key={c.id} type="button" onClick={() => s.activateCoupon(c.id)} className={`min-w-[10rem] rounded-xl p-3 text-left text-xs ring-1 ${s.coupons.active.includes(c.id) ? 'bg-emerald-50 ring-emerald-400' : 'bg-white ring-slate-200'}`}>
                <Icon name={c.icon} className="h-5 w-5 text-crf-blue" />
                <p className="font-bold text-slate-900">{c.title}</p>
                <p className="text-slate-500">{s.coupons.active.includes(c.id) ? 'Activé' : 'Toucher pour activer'}</p>
              </button>
            ))}
          </div>
        </section>
      )}
      <section>
        <h3 className="text-sm font-extrabold text-slate-900">Recommandé pour vous</h3>
        <p className="text-[11px] text-slate-500">Suggestions calculées sur l’appareil à partir de votre caddie et de vos achats.</p>
        <ul className="divide-y divide-slate-100">
          {recos.map((r) => (
            <ProductRow key={r.product.id} p={r.product} why={r.why} onClose={s.closeOverlay} />
          ))}
        </ul>
      </section>
    </div>
  )
}

function ScanGo() {
  const s = useStore()
  const order = useMemo(() => buildOrder(s.cart), [s.cart])
  const hovered = s.hovered
  return (
    <div className="space-y-4">
      <div className={`rounded-2xl p-4 text-white ${s.scanGo ? 'bg-teal-600' : 'bg-slate-500'}`}>
        <p className="text-lg font-black">Scan & Go {s.scanGo ? 'activé' : 'désactivé'}</p>
        <p className="mt-1 text-sm text-white/85">Scannez vos articles en rayon avec l’app (visez + E), puis payez directement ici : pas de passage en caisse.</p>
        <button type="button" onClick={s.toggleScanGo} className="mt-3 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-teal-700">
          {s.scanGo ? 'Désactiver' : 'Activer Scan & Go'}
        </button>
      </div>
      <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600" role="status">
        <p className="flex items-center gap-1.5 font-bold text-slate-800"><Icon name="ScanLine" className="h-4 w-4" /> Reconnaissance produit</p>
        {hovered?.kind === 'product' ? (
          <p>
            Produit reconnu : <strong>{PRODUCTS[hovered.idx].name}</strong> — confiance 98 % · EAN 3560{String(70000 + hovered.idx * 37).padStart(9, '0')}
          </p>
        ) : (
          <p>Visez un produit en rayon pour l’identifier.</p>
        )}
      </div>
      <div className="flex items-center justify-between rounded-xl bg-white p-3 ring-1 ring-slate-200">
        <div>
          <p className="text-xs text-slate-500">{order.itemCount} article(s) scanné(s)</p>
          <p className="text-2xl font-black tabular-nums">{eur(order.totalTTC)}</p>
        </div>
        <button
          type="button"
          disabled={!order.itemCount}
          onClick={() => s.openOverlay('checkout', { kiosk: 'SG', checkoutLabel: 'Scan & Go — paiement dans l’app', checkoutMode: 'scango' })}
          className="rounded-full bg-crf-red px-4 py-2.5 text-sm font-extrabold text-white disabled:opacity-40"
        >
          Payer dans l’app
        </button>
      </div>
    </div>
  )
}

function Search() {
  const [q, setQ] = useState('')
  const close = useStore((s) => s.closeOverlay)
  const voice = useVoice((t) => setQ(t))
  const results = useMemo(() => (q.trim() ? findProducts(q, 12) : PRODUCTS.filter((p) => p.promo).slice(0, 8)), [q])
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Rechercher un produit par nom</span>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Produit, marque, rayon…" className="w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-crf-blue focus:ring-4 focus:ring-crf-blue/15" />
        </label>
        <button type="button" onClick={voice.start} className={`rounded-xl px-3 text-lg ${voice.listening ? 'animate-pulse bg-crf-red text-white' : 'bg-slate-100'}`} aria-label="Recherche vocale" title={voice.supported ? 'Recherche vocale' : 'Non supportée par ce navigateur'}>
          <Icon name="Mic" />
        </button>
      </div>
      <p className="text-xs text-slate-500">{q.trim() ? `${results.length} résultat(s)` : 'Promotions du moment'}</p>
      <ul className="divide-y divide-slate-100">
        {results.map((p) => (
          <ProductRow key={p.id} p={p} onClose={close} />
        ))}
      </ul>
    </div>
  )
}

function Lists() {
  const s = useStore()
  const [name, setName] = useState('')
  const [adding, setAdding] = useState(null)
  const [q, setQ] = useState('')
  const found = useMemo(() => findProducts(q, 5), [q])
  return (
    <div className="space-y-4">
      {s.lists.map((l) => {
        const done = l.items.filter((id) => s.cart[id]).length
        return (
          <section key={l.id} className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900">{l.name}</h3>
              <span className="text-xs text-slate-500">{done}/{l.items.length} dans le caddie</span>
            </div>
            <ul className="mt-2 space-y-1">
              {l.items.map((id) => {
                const p = PRODUCTS_BY_ID[id]
                if (!p) return null
                const inCart = !!s.cart[id]
                return (
                  <li key={id} className="flex items-center gap-2 text-sm">
                    <span className={`flex h-4 w-4 items-center justify-center rounded border ${inCart ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300'}`}>{inCart && <Icon name="Check" className="h-3 w-3" strokeWidth={3} />}</span>
                    <span className={`flex-1 ${inCart ? 'text-slate-400 line-through' : 'text-slate-800'}`}>{p.name}</span>
                    <span className="text-xs text-slate-500">R.{CATEGORIES[p.cat].number}</span>
                    <button type="button" className="text-xs text-slate-400 hover:text-crf-red" onClick={() => s.saveList({ ...l, items: l.items.filter((x) => x !== id) })} aria-label={`Retirer ${p.name} de la liste`}>
                      <Icon name="X" className="h-3.5 w-3.5" />
                    </button>
                  </li>
                )
              })}
            </ul>
            {adding === l.id ? (
              <div className="mt-2 space-y-1">
                <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ajouter un produit…" className="w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
                {found.map((p) => (
                  <button key={p.id} type="button" className="block w-full rounded px-2 py-1 text-left text-xs hover:bg-slate-100" onClick={() => { s.saveList({ ...l, items: [...new Set([...l.items, p.id])] }); setQ('') }}>
                    + {p.name}
                  </button>
                ))}
              </div>
            ) : (
              <div className="mt-2 flex gap-2">
                <button type="button" className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-crf-blue" onClick={() => setAdding(l.id)}>
                  + Article
                </button>
                <button type="button" className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-500" onClick={() => s.deleteList(l.id)}>
                  Supprimer
                </button>
              </div>
            )}
          </section>
        )
      })}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          s.saveList({ id: 'l' + Date.now(), name: name.trim(), items: [] })
          setName('')
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nouvelle liste…" className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" aria-label="Nom de la nouvelle liste" />
        <button type="submit" className="rounded-xl bg-crf-blue px-3 text-sm font-bold text-white">Créer</button>
      </form>
    </div>
  )
}

function Coupons() {
  const s = useStore()
  const list = useMemo(() => [...personalCoupons(s.history, s.cart), ...s.coupons.won.map((id) => COUPON_BY_ID[id]).filter(Boolean).map((c) => ({ ...c, won: true }))], [s.history, s.cart, s.coupons.won])
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">Activez vos coupons : ils sont déduits automatiquement en caisse s’ils s’appliquent à votre caddie.</p>
      {list.map((c) => {
        const active = s.coupons.active.includes(c.id)
        const used = s.coupons.used.includes(c.id) && !active
        return (
          <button key={c.id} type="button" disabled={used} onClick={() => s.activateCoupon(c.id)} className={`flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 transition ${active ? 'bg-emerald-50 ring-emerald-400' : used ? 'bg-slate-50 opacity-50 ring-slate-200' : 'bg-white ring-slate-200 hover:ring-crf-blue'}`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-crf-sky text-crf-blue"><Icon name={c.icon} className="h-5 w-5" /></span>
            <span className="flex-1">
              <span className="block text-sm font-bold text-slate-900">{c.title}</span>
              <span className="block text-xs text-slate-500">{c.desc}</span>
              {c.forYou && <span className="mt-1 inline-block rounded-full bg-crf-sky px-2 py-0.5 text-[10px] font-bold text-crf-blue">Pour vous</span>}
              {c.won && <span className="mt-1 inline-block rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-700">Gagné</span>}
            </span>
            <span className={`text-xs font-bold ${active ? 'text-emerald-700' : 'text-crf-blue'}`}>{used ? 'Utilisé' : active ? 'Activé' : 'Activer'}</span>
          </button>
        )
      })}
    </div>
  )
}

function History() {
  const history = useStore((s) => s.history)
  const [open, setOpen] = useState(null)
  if (open) {
    return (
      <div className="space-y-3">
        <button type="button" className="text-sm font-semibold text-crf-blue" onClick={() => setOpen(null)}>← Retour</button>
        <Receipt receipt={open} />
      </div>
    )
  }
  if (!history.length) return <p className="py-10 text-center text-sm text-slate-500">Aucun achat pour l’instant. Vos tickets apparaîtront ici après paiement.</p>
  return (
    <ul className="divide-y divide-slate-100">
      {history.map((r) => (
        <li key={r.orderId}>
          <button type="button" onClick={() => setOpen(r)} className="flex w-full items-center justify-between py-3 text-left">
            <span>
              <span className="block text-sm font-bold text-slate-900">{new Date(r.paidAt).toLocaleDateString('fr-FR')} · {r.channel || 'Magasin'}</span>
              <span className="block text-xs text-slate-500">{r.order.itemCount} article(s) · {r.payment.display}</span>
            </span>
            <span className="font-black tabular-nums">{eur(r.order.totalTTC)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Assistant() {
  const s = useStore()
  const [msgs, setMsgs] = useState(() => [{ from: 'bot', text: s.assistantSeed || 'Bonjour ! Je suis Carla, comment puis-je vous aider ?' }])
  const [q, setQ] = useState('')
  const end = useRef(null)
  const ask = (text) => {
    if (!text.trim()) return
    const a = answer(text, { card: s.card, points: s.points, cagnotte: s.cagnotte, productSpot: (i) => productSpot(i) })
    setMsgs((m) => [...m, { from: 'me', text }, { from: 'bot', ...a }])
    setQ('')
  }
  const voice = useVoice(ask)
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [msgs])
  const run = (act) => {
    if (act.type === 'guide') s.guideTo(act.spot)
    else if (act.type === 'teleport') s.teleport(act.spot)
    else if (act.type === 'app') s.openOverlay('app', { appTab: act.tab })
    else if (act.type === 'product') s.openOverlay('product', { productId: act.id })
  }
  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-2 overflow-y-auto pb-2" role="log" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${m.from === 'me' ? 'ml-auto bg-crf-blue text-white' : 'bg-slate-100 text-slate-800'}`}>
            <p>{m.text}</p>
            {m.actions?.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {m.actions.map((a, k) => (
                  <button key={k} type="button" onClick={() => run(a)} className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-crf-blue ring-1 ring-crf-blue/30">
                    {a.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="flex flex-wrap gap-1.5 pb-2">
        {SUGGESTIONS.slice(0, 4).map((t) => (
          <button key={t} type="button" onClick={() => ask(t)} className="rounded-full bg-crf-sky px-2.5 py-1 text-[11px] font-semibold text-crf-blue">
            {t}
          </button>
        ))}
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); ask(q) }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Votre question…" className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" aria-label="Question pour l’assistante" />
        <button type="button" onClick={voice.start} className={`rounded-xl px-3 ${voice.listening ? 'animate-pulse bg-crf-red text-white' : 'bg-slate-100'}`} aria-label="Dicter la question"><Icon name="Mic" /></button>
        <button type="submit" className="rounded-xl bg-crf-blue px-3 text-sm font-bold text-white">Envoyer</button>
      </form>
      <p className="mt-1 text-[10px] text-slate-400">Assistante locale : vos questions ne quittent pas l’appareil.</p>
    </div>
  )
}

const ORDER_STEPS = { drive: ['Reçue', 'En préparation', 'Prête', 'Retirée'], clickcollect: ['Reçue', 'En préparation', 'Prête', 'Retirée'], livraison: ['Reçue', 'En préparation', 'En livraison', 'Livrée'] }

/** Customer space: live order tracking, invoices, loyalty, favourites, notifications. */
function Account() {
  const s = useStore()
  const notifications = useBiz((b) => b.notifications)
  const employees = useBiz((b) => b.employees)
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const mine = sim.orders.filter((o) => o.mine)
  const favs = (s.favorites || []).map((id) => PRODUCTS_BY_ID[id]).filter(Boolean)
  const recos = useMemo(() => recommend(s.cart, s.history, 4), [s.cart, s.history])
  const tier = s.points >= 1000 ? 'Platine' : s.points >= 500 ? 'Or' : s.points >= 200 ? 'Argent' : 'Bienvenue'
  const next = s.points >= 1000 ? null : [200, 500, 1000].find((t) => t > s.points)
  const unread = notifications.filter((n) => !n.read).length
  const invoice = async (r) => {
    const { invoicePDF } = await import('../biz/docs')
    const d = new Date(r.paidAt)
    invoicePDF({ id: r.orderId.replace(/^\w+-/, 'FAC-'), day: sim.day, t: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, customer: { name: s.member, card: s.card }, lines: r.order.lines, order: r.order, payment: { method: r.payment.display }, channel: r.channel || 'Magasin' })
  }
  const name = (id) => {
    const e = employees.find((x) => x.id === id)
    return e ? `${e.first} ${e.last[0]}.` : null
  }
  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-crf-sky text-crf-blue"><Icon name="User" className="h-6 w-6" /></span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold text-slate-900">{s.member}</p>
            <p className="text-xs text-slate-500">Carte n° {s.card}</p>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-black text-amber-800">{tier}</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <p className="rounded-xl bg-slate-50 p-2"><span className="block text-lg font-black tabular-nums">{s.points}</span><span className="text-[10px] uppercase text-slate-500">points</span></p>
          <p className="rounded-xl bg-slate-50 p-2"><span className="block text-lg font-black tabular-nums">{eur(s.cagnotte)}</span><span className="text-[10px] uppercase text-slate-500">cagnotte</span></p>
          <p className="rounded-xl bg-slate-50 p-2"><span className="block text-lg font-black tabular-nums">{s.history.length}</span><span className="text-[10px] uppercase text-slate-500">achats</span></p>
        </div>
        {next && (
          <div className="mt-3">
            <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-amber-400" style={{ width: `${Math.min(100, (s.points / next) * 100)}%` }} /></div>
            <p className="mt-1 text-[11px] text-slate-500">Encore {next - s.points} points pour le niveau suivant.</p>
          </div>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><Icon name="Bell" className="h-4 w-4 text-crf-blue" /> Notifications {unread > 0 && <span className="rounded-full bg-crf-red px-1.5 text-[10px] text-white">{unread}</span>}</h3>
          {unread > 0 && <button type="button" className="text-xs font-bold text-crf-blue" onClick={() => useBiz.getState().readNotifications()}>Tout marquer comme lu</button>}
        </div>
        <ul className="space-y-1.5">
          {notifications.slice(0, 6).map((n) => (
            <li key={n.id} className={`flex gap-2 rounded-xl p-2.5 text-xs ring-1 ring-slate-200 ${n.read ? 'bg-white text-slate-600' : 'bg-crf-sky font-semibold text-slate-900'}`}>
              <Icon name={n.kind === 'recall' ? 'ShieldAlert' : n.kind === 'order' ? 'Package' : 'Info'} className={`h-4 w-4 shrink-0 ${n.kind === 'recall' ? 'text-crf-red' : 'text-crf-blue'}`} />
              <span className="flex-1">{n.text}</span>
              <span className="font-mono text-[10px] text-slate-400">{n.t}</span>
            </li>
          ))}
          {!notifications.length && <li className="text-xs text-slate-500">Aucune notification.</li>}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><Icon name="Truck" className="h-4 w-4 text-crf-blue" /> Mes commandes en ligne</h3>
        <ul className="space-y-2">
          {mine.map((o) => (
            <li key={o.id} className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold">{o.id} · {ORDER_TYPES[o.type]}</span>
                <span className="font-black tabular-nums">{eur(o.total)}</span>
              </div>
              <ol className="mt-2 grid grid-cols-4 gap-1 text-[10px]">
                {ORDER_STEPS[o.type].map((st, i) => (
                  <li key={st} className={`rounded px-1 py-1 text-center font-semibold ${i < o.step ? 'bg-emerald-50 text-emerald-800' : i === o.step ? 'bg-crf-blue text-white' : 'bg-slate-100 text-slate-400'}`}>{st}</li>
                ))}
              </ol>
              <div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-crf-blue transition-all" style={{ width: `${Math.min(100, ((o.step + (o.step < 3 ? o.progress || 0 : 0)) / 3) * 100)}%` }} /></div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {o.slot}
                {o.preparer && ` · préparée par ${name(o.preparer)}`}
                {o.driver && ` · livreur ${name(o.driver)}`}
                {o.eta && o.step === 2 && ` · arrivée estimée ${o.eta}`}
              </p>
            </li>
          ))}
          {!mine.length && <li className="rounded-xl bg-white p-3 text-xs text-slate-500 ring-1 ring-slate-200">Aucune commande. Choisissez Drive, Click & Collect ou Livraison au paiement pour la suivre ici en temps réel.</li>}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><Icon name="FileText" className="h-4 w-4 text-crf-blue" /> Mes factures</h3>
        <ul className="divide-y divide-slate-100 rounded-xl bg-white ring-1 ring-slate-200">
          {s.history.slice(0, 8).map((r) => (
            <li key={r.orderId} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
              <span><span className="block font-bold text-slate-900">{new Date(r.paidAt).toLocaleDateString('fr-FR')} · {r.channel || 'Magasin'}</span><span className="text-slate-500">{r.order.itemCount} article(s) · {eur(r.order.totalTTC)}</span></span>
              <button type="button" onClick={() => invoice(r)} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-bold text-crf-blue"><Icon name="Download" className="h-3.5 w-3.5" /> PDF</button>
            </li>
          ))}
          {!s.history.length && <li className="px-3 py-3 text-xs text-slate-500">Vos factures apparaîtront ici après vos achats.</li>}
        </ul>
      </section>

      <section>
        <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><Icon name="Heart" className="h-4 w-4 text-crf-red" /> Mes favoris</h3>
        <ul className="divide-y divide-slate-100">
          {favs.map((p) => <ProductRow key={p.id} p={p} onClose={s.closeOverlay} />)}
          {!favs.length && <li className="py-2 text-xs text-slate-500">Ajoutez des produits en favoris depuis leur fiche (touche I en rayon).</li>}
        </ul>
      </section>

      <section>
        <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900"><Icon name="Sparkles" className="h-4 w-4 text-crf-blue" /> Recommandations</h3>
        <ul className="divide-y divide-slate-100">
          {recos.map((r) => <ProductRow key={r.product.id} p={r.product} why={r.why} onClose={s.closeOverlay} />)}
        </ul>
      </section>
    </div>
  )
}

export default function AppPhone() {
  const tab = useStore((s) => s.appTab)
  const close = useStore((s) => s.closeOverlay)
  const set = (appTab) => useStore.setState({ appTab })
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])
  const Body = { home: Home, scango: ScanGo, search: Search, lists: Lists, coupons: Coupons, history: History, assistant: Assistant, account: Account }[tab] || Home
  void sim
  void input
  return (
    <div className="fixed inset-0 z-40 flex items-stretch justify-end bg-slate-950/40 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-modal="true" aria-label="Application Carrefour" className="flex h-full w-full flex-col overflow-hidden bg-slate-50 shadow-2xl sm:h-[min(820px,92vh)] sm:w-[400px] sm:rounded-[2.5rem] sm:border-[10px] sm:border-slate-900">
        <header className="flex items-center justify-between bg-white px-4 py-3 shadow-sm">
          <CarrefourLogo className="h-6" />
          <span className="text-xs font-bold text-slate-500">{TABS.find((t) => t[0] === tab)?.[2]}</span>
          <button type="button" onClick={close} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Fermer l’application"><Icon name="X" /></button>
        </header>
        <main className="flex-1 overflow-y-auto p-4">
          <Body />
        </main>
        <nav className="grid grid-cols-8 border-t border-slate-200 bg-white" aria-label="Sections de l’application">
          {TABS.map(([id, icon, label]) => (
            <button key={id} type="button" onClick={() => set(id)} aria-current={tab === id ? 'page' : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold ${tab === id ? 'text-crf-blue' : 'text-slate-500'}`}>
              <Icon name={icon} className="h-5 w-5" />
              {label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  )
}

export { qtyLabel }
