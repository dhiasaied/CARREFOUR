import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, PRODUCTS, PRODUCTS_BY_ID, netLabel, productsOf, unitPriceLabel } from '../data/catalog'
import { SERVICES } from '../data/services'
import { COUPON_BY_ID, ratingOf, seededReviews } from '../data/loyalty'
import { useStore } from '../state/useStore'
import { eur } from '../utils/money'
import { drawPackshot } from '../world/labels'
import { destinations, productSpot } from '../world/nav'
import { sim, createOrder, ORDER_TYPES } from '../world/sim'
import { LANES } from '../world/services'
import { SEASONS, seasonFor } from '../world/events'
import { dyn } from '../world/dynamic'
import { MiniMap } from './Hud'
import { SimControls } from './Dashboard'
import { Icon } from './icons'
import { priceInfo } from '../biz/pricing'

function Modal({ title, icon, children, onClose, wide = false, labelId = 'ov-title' }) {
  const ref = useRef(null)
  useEffect(() => {
    const prev = document.activeElement
    ref.current?.querySelector('h2')?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-950/50 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={labelId} className={`flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl ${wide ? 'max-w-4xl' : 'max-w-lg'}`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id={labelId} tabIndex={-1} className="flex items-center gap-2 text-lg font-extrabold text-slate-900 outline-none">{icon && <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-crf-sky text-crf-blue"><Icon name={icon} className="h-4 w-4" /></span>}{title}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Fermer"><Icon name="X" /></button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}

const Btn = ({ children, onClick, tone = 'blue', disabled }) => (
  <button type="button" disabled={disabled} onClick={onClick} className={`rounded-full px-4 py-2 text-sm font-bold disabled:opacity-40 ${tone === 'blue' ? 'bg-crf-blue text-white hover:bg-crf-blue-dark' : tone === 'red' ? 'bg-crf-red text-white' : 'bg-slate-100 text-crf-blue hover:bg-slate-200'}`}>
    {children}
  </button>
)

// ---------------- Services ----------------
const MENUS = {
  cafeteria: [['Menu du jour : blanquette de veau, riz, dessert', 9.9], ['Pavé de saumon, légumes vapeur', 11.5], ['Lasagnes maison', 8.5], ['Menu enfant', 5.9], ['Café + viennoiserie', 2.5]],
  sandwicherie: [['Jambon-beurre', 3.2], ['Poulet crudités', 4.5], ['Wrap végétarien', 4.9], ['Salade César', 5.9], ['Boisson 50 cl', 1.6]],
}
const OFFERS = {
  voyages: [['Week-end à Lisbonne · 3 j / 2 n', 'dès 289 €'], ['Séjour Crète tout compris · 7 n', 'dès 749 €'], ['Croisière Méditerranée · 8 j', 'dès 899 €'], ['Club enfants Vendée · 7 n', 'dès 590 €']],
  billetterie: [['Concert symphonique · Philharmonie', '45 €'], ['Parc d’attractions · billet 1 jour', '39 €'], ['Match de Ligue 1', 'dès 25 €'], ['Comédie musicale', 'dès 35 €']],
  location: [['Citadine · 24 h', '39 €'], ['Utilitaire 12 m³ · 4 h', '29 €'], ['Monospace 7 places · week-end', '149 €'], ['Voiture électrique · 24 h', '45 €']],
  cles: [['Clé plate standard', '4,90 €'], ['Clé de sécurité', '19,90 €'], ['Badge d’immeuble', '14,90 €'], ['Gravure plaque', '9,90 €']],
  banque: [['Carte PASS Carrefour', 'Paiement en 3 ou 4 fois'], ['Assurance auto', 'Devis en 3 minutes'], ['Assurance habitation', 'Dès 6 €/mois'], ['Prêt personnel', 'Simulation en agence']],
}

function OrderForm({ type }) {
  const s = useStore()
  const mine = sim.orders.filter((o) => o.mine && o.type === type)
  const count = Object.keys(s.cart).length
  return (
    <div className="space-y-3">
      <Btn tone="red" disabled={!count} onClick={() => s.openOverlay('checkout', { kiosk: type, checkoutLabel: `Commande ${ORDER_TYPES[type]}`, checkoutMode: type })}>
        Transformer mon caddie en commande {ORDER_TYPES[type]} ({count} article{count > 1 ? 's' : ''})
      </Btn>
      {mine.length > 0 && (
        <ul className="space-y-1 text-sm">
          {mine.map((o) => (
            <li key={o.id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2"><span>{o.id} · {o.slot}</span><strong>{o.status}</strong></li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Photomaton() {
  const [url, setUrl] = useState(null)
  const snap = () => {
    const t = dyn.three
    try {
      t.gl.render(t.scene, t.camera) // draw a fresh frame so the buffer is valid
      setUrl(t.gl.domElement.toDataURL('image/jpeg', 0.85))
    } catch {
      setUrl(null)
    }
  }
  return (
    <div className="space-y-3">
      <Btn onClick={snap}><span className="inline-flex items-center gap-2"><Icon name="Camera" className="h-4 w-4" /> Prendre une photo (capture de la vue 3D)</span></Btn>
      {url && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-white p-2 ring-1 ring-slate-200">
            {[0, 1, 2, 3].map((i) => <img key={i} src={url} alt={`Photo ${i + 1}`} className="aspect-[4/3] w-full rounded object-cover" style={{ filter: i % 2 ? 'grayscale(1)' : 'none' }} />)}
          </div>
          <a href={url} download="photomaton-carrefour.jpg" className="inline-block text-sm font-bold text-crf-blue underline">Télécharger la planche</a>
        </div>
      )}
    </div>
  )
}

function Lockers() {
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState(null)
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); setMsg(/^\d{6}$/.test(code) ? `Consigne n° ${10 + (Number(code) % 30)} ouverte — récupérez votre colis (démo).` : 'Le code de retrait comporte 6 chiffres.') }}>
      <label className="block text-sm font-semibold text-slate-700">
        Code de retrait
        <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2" placeholder="123456" />
      </label>
      <Btn>Ouvrir la consigne</Btn>
      {msg && <p role="status" className="text-sm text-slate-700">{msg}</p>}
    </form>
  )
}

export function ServicePanel() {
  const id = useStore((s) => s.serviceId)
  const close = useStore((s) => s.closeOverlay)
  const s = useStore()
  if (id === 'demo') {
    const ing = ['pastessg', 'comte', 'huile', 'sauce'].map((x) => PRODUCTS_BY_ID[x]).filter(Boolean)
    return (
      <Modal title="Démonstration culinaire — recette du jour" icon="ChefHat" onClose={close}>
        <p className="text-sm text-slate-600">Gratin de pâtes au Comté AOP, sauce tomate basilic. Préparation 15 min · cuisson 20 min · 4 personnes.</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-slate-700">
          <li>Cuire les pâtes al dente.</li><li>Mélanger avec la sauce tomate et un filet d’huile d’olive.</li><li>Couvrir de Comté râpé, gratiner 20 min à 200 °C.</li>
        </ol>
        <div className="mt-4"><Btn onClick={() => { ing.forEach((p) => s.add(p.id)); s.toast('Ingrédients ajoutés au caddie', 'success'); close() }}>Ajouter les {ing.length} ingrédients au caddie</Btn></div>
      </Modal>
    )
  }
  if (id === 'kids') {
    return (
      <Modal title="Espace enfants — programme" icon="Gamepad2" onClose={close}>
        <ul className="space-y-2 text-sm">
          {[['10h30', 'Maquillage'], ['14h00', 'Atelier dessin'], ['15h30', 'Spectacle de magie'], ['17h00', 'Sculpture de ballons']].map(([h, a]) => (
            <li key={h} className="flex justify-between rounded-lg bg-cyan-50 px-3 py-2"><span className="font-mono">{h}</span><strong>{a}</strong></li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">Les enfants restent sous la responsabilité de leurs parents.</p>
      </Modal>
    )
  }
  const svc = SERVICES[id]
  if (!svc) return null
  const extra = (() => {
    if (id === 'drive' || id === 'clickcollect' || id === 'livraison') return <OrderForm type={id} />
    if (MENUS[id]) return (
      <ul className="space-y-1 text-sm">
        {MENUS[id].map(([n, p]) => (
          <li key={n} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
            <span>{n}</span>
            <span className="flex items-center gap-2"><strong>{eur(p)}</strong><button type="button" className="rounded-full bg-crf-blue px-2 py-0.5 text-xs font-bold text-white" onClick={() => s.toast(`Commande n° ${100 + Math.floor(Math.random() * 900)} : ${n} — à retirer au comptoir (démo)`, 'success')}>Commander</button></span>
          </li>
        ))}
      </ul>
    )
    if (OFFERS[id]) return (
      <ul className="space-y-1 text-sm">
        {OFFERS[id].map(([n, p]) => (
          <li key={n} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
            <span>{n}</span>
            <span className="flex items-center gap-2"><strong className="text-crf-blue">{p}</strong><button type="button" className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-700" onClick={() => s.toast(`Demande enregistrée : ${n}. Un conseiller vous recontacte (démo).`, 'success')}>Réserver</button></span>
          </li>
        ))}
      </ul>
    )
    if (id === 'photomaton') return <Photomaton />
    if (id === 'colis') return <Lockers />
    if (id === 'pharmacie') return (
      <div className="space-y-2">
        <p className="text-sm text-slate-600">Parapharmacie en libre-service ; médicaments sur conseil du pharmacien.</p>
        <ul className="divide-y divide-slate-100 text-sm">
          {productsOf('pharmacie').map((p) => <li key={p.id} className="flex justify-between py-2"><span>{p.name}</span><button type="button" className="font-bold text-crf-blue" onClick={() => { s.add(p.id); s.toast(`Ajouté : ${p.name}`, 'success') }}>{eur(p.price)} +</button></li>)}
        </ul>
      </div>
    )
    if (id === 'station') return (
      <dl className="grid grid-cols-2 gap-2 text-sm">
        {[['SP95-E10', '1,789 €/L'], ['Gazole', '1,679 €/L'], ['E85', '0,879 €/L'], ['Recharge 150 kW', '0,49 €/kWh']].map(([k, v]) => <div key={k} className="rounded-lg bg-slate-50 p-2"><dt className="text-slate-500">{k}</dt><dd className="font-black">{v}</dd></div>)}
      </dl>
    )
    if (id === 'ev') return <p className="text-sm text-slate-700">Bornes disponibles : <strong>{14 + (Math.floor(sim.time * 7) % 6)}</strong> / 22 · Paiement par badge ou application. Places réservées au marquage vert.</p>
    if (id === 'securite') return <Btn onClick={() => s.openOverlay('dashboard', { dashTab: 'security' })}>Voir les caméras en direct</Btn>
    if (id === 'accueil' || id === 'info') return (
      <div className="flex flex-wrap gap-2">
        <Btn onClick={() => s.openOverlay('app', { appTab: 'assistant', assistantSeed: 'Accueil Carrefour : bonjour ! Que puis-je faire pour vous ?' })}>Parler à un conseiller</Btn>
        <Btn tone="light" onClick={() => s.openOverlay('teleport')}>Plan interactif</Btn>
        <Btn tone="light" onClick={() => s.openOverlay('app', { appTab: 'home' })}>Carte fidélité</Btn>
      </div>
    )
    if (id === 'caisses_trad') return <p className="text-sm">{LANES.filter((_, i) => sim.lanesOpen[i]).length} caisses ouvertes sur {LANES.length}.</p>
    return null
  })()
  return (
    <Modal title={svc.label} icon={svc.icon} onClose={close}>
      <p className="text-sm text-slate-600">{svc.desc}</p>
      <p className="mt-1 text-xs font-semibold text-slate-500">Horaires : {svc.hours}</p>
      <div className="mt-4">{extra}</div>
      <p className="mt-4 text-[11px] text-slate-400">Service simulé dans le cadre de la démonstration — aucune réservation ni transaction réelle.</p>
    </Modal>
  )
}

// ---------------- Product sheet ----------------
function Packshot({ p }) {
  const url = useMemo(() => {
    if (p.shape === 'fruit') return null
    const c = document.createElement('canvas')
    c.width = c.height = 256
    drawPackshot(c.getContext('2d'), p, 0, 0, 256)
    return c.toDataURL()
  }, [p])
  if (!url) return <div className="flex aspect-square w-32 items-center justify-center rounded-2xl text-5xl" style={{ background: p.fruit.color }} aria-hidden="true"><Icon name="Sprout" className="h-12 w-12 text-white" /></div>
  return <img src={url} alt={`Emballage ${p.name}`} className="aspect-square w-32 rounded-2xl object-cover shadow ring-1 ring-slate-200" />
}

const Stars = ({ v }) => (
  <span role="img" aria-label={`${v.toFixed(1)} sur 5`} className="inline-flex align-[-2px]">
    {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="Star" className={`h-3.5 w-3.5 ${n <= Math.round(v) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />)}
  </span>
)

export function ProductDetail() {
  const id = useStore((s) => s.productId)
  const close = useStore((s) => s.closeOverlay)
  const s = useStore()
  const [rating, setRating] = useState(5)
  const [text, setText] = useState('')
  const p = PRODUCTS_BY_ID[id]
  if (!p) return null
  const reviews = [...(s.reviews[id] || []), ...seededReviews(p)]
  const per = (x) => (x.net ? x.price / x.net[0] : x.price)
  const peers = productsOf(p.cat).filter((x) => x.shape !== 'fruit' || p.shape === 'fruit').sort((a, b) => per(a) - per(b)).slice(0, 6)
  const stock = sim.stock[p.index]
  const qty = s.cart[id] || 0
  return (
    <Modal title={p.name} onClose={close} wide>
      <div className="grid gap-5 md:grid-cols-[auto_1fr]">
        <Packshot p={p} />
        <div>
          <p className="text-xs font-bold uppercase text-crf-blue">{p.brand} · Rayon {CATEGORIES[p.cat].number} {CATEGORIES[p.cat].label}</p>
          {(() => {
            const pi = priceInfo(p)
            return (
              <p className={`text-3xl font-black ${pi.promo || p.promo ? 'text-crf-red' : ''}`}>
                {pi.base > pi.price && <span className="mr-2 text-lg font-bold text-slate-400 line-through">{eur(pi.base)}</span>}
                {eur(pi.price)}{p.unit === 'kg' && <span className="text-base"> /kg</span>}
                {pi.label && <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-crf-red px-2 py-0.5 align-middle text-xs font-bold text-white"><Icon name="BadgePercent" className="h-3.5 w-3.5" />{pi.label}</span>}
              </p>
            )
          })()}
          <p className="text-sm text-slate-500">{unitPriceLabel(p)} {netLabel(p) && `· ${netLabel(p)}`} {p.nutri && `· Nutri-Score ${p.nutri}`}</p>
          <p className="mt-1 text-sm"><Stars v={ratingOf(reviews)} /> <span className="text-slate-500">({reviews.length} avis)</span></p>
          <p className="mt-1 text-sm"><span className="inline-flex items-center gap-1"><Icon name={stock === 0 ? 'Ban' : stock < 5 ? 'AlertTriangle' : 'CheckCircle2'} className={`h-4 w-4 ${stock === 0 ? 'text-crf-red' : stock < 5 ? 'text-amber-600' : 'text-emerald-600'}`} />{stock === 0 ? 'Rupture en rayon — réassort robotisé déclenché' : stock < 5 ? `Plus que ${stock} en rayon` : `En stock (${stock} en rayon)`}</span>{p.antivol && <span className="ml-2 inline-flex items-center gap-1"><Icon name="Lock" className="h-4 w-4" /> Protégé par antivol (désactivé en caisse)</span>}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn tone="red" onClick={() => (p.unit === 'kg' ? s.openOverlay('weigh', { productId: id }) : (s.add(id), s.toast(`Ajouté : ${p.name}`, 'success')))}>Ajouter au caddie</Btn>
            {qty > 0 && <Btn tone="light" onClick={() => s.setQty(id, p.unit === 'kg' ? 0 : qty - 1)}>Retirer ({qty})</Btn>}
            <Btn tone="light" onClick={() => { const sp = productSpot(p.index, p.name); if (sp) s.guideTo(sp) }}>Me guider</Btn>
            <button type="button" aria-pressed={(s.favorites || []).includes(id)} onClick={() => s.toggleFavorite(id)} className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-bold text-crf-red ring-1 ring-crf-red/30 hover:bg-red-50">
              <Icon name="Heart" className="h-4 w-4" fill={(s.favorites || []).includes(id) ? 'currentColor' : 'none'} />
              {(s.favorites || []).includes(id) ? 'Favori' : 'Ajouter aux favoris'}
            </button>
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section>
          <h3 className="text-sm font-extrabold text-slate-900">Comparateur de prix (même rayon, prix au kg/L)</h3>
          <table className="mt-2 w-full text-left text-sm">
            <tbody>
              {peers.map((x, i) => (
                <tr key={x.id} className={`border-t border-slate-100 ${x.id === id ? 'bg-crf-sky font-bold' : ''}`}>
                  <td className="py-1.5">{i === 0 && <span className="mr-1 rounded bg-emerald-100 px-1 text-[10px] font-bold text-emerald-800">Meilleur prix</span>}{x.name}</td>
                  <td className="text-right tabular-nums">{eur(x.price)}</td>
                  <td className="text-right text-xs text-slate-500">{unitPriceLabel(x)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section>
          <h3 className="text-sm font-extrabold text-slate-900">Avis clients</h3>
          <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto">
            {reviews.map((r, i) => (
              <li key={i} className="rounded-lg bg-slate-50 p-2 text-sm">
                <Stars v={r.rating} /> <strong>{r.author}</strong> <span className="text-xs text-slate-400">{r.date}{r.demo ? ' · avis de démonstration' : ''}</span>
                <p className="text-slate-700">{r.text}</p>
              </li>
            ))}
          </ul>
          <form className="mt-2 space-y-1" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; s.addReview(id, { rating, text: text.trim(), author: 'Vous', date: new Date().toLocaleDateString('fr-FR') }); setText('') }}>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Votre note">
              {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} onClick={() => setRating(n)} aria-label={`${n} étoile${n > 1 ? 's' : ''}`}><Icon name="Star" className={`h-6 w-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} /></button>)}
            </div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="Votre avis…" className="w-full rounded-lg border border-slate-300 px-2 py-1 text-sm" aria-label="Votre avis" />
            <Btn>Publier mon avis</Btn>
          </form>
        </section>
      </div>
    </Modal>
  )
}

// ---------------- Teleport / navigation ----------------
export function Teleport() {
  const close = useStore((s) => s.closeOverlay)
  const s = useStore()
  const [q, setQ] = useState('')
  const all = useMemo(() => destinations(), [])
  const groups = useMemo(() => {
    const n = q.toLowerCase()
    const out = {}
    for (const d of all) if (!n || d.label.toLowerCase().includes(n)) (out[d.group] ||= []).push(d)
    return out
  }, [all, q])
  return (
    <Modal title="Aller à… (téléportation & itinéraire)" icon="Compass" onClose={close} wide>
      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div>
          <MiniMap big onPick={(l) => { const d = all.find((x) => x.id === 'dept:' + l.dept); if (d) s.teleport(d) }} />
          <p className="mt-1 text-xs text-slate-500">Cliquez sur un numéro de rayon pour vous y téléporter.</p>
        </div>
        <div>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rayon, service, zone…" className="mb-3 w-full rounded-xl border border-slate-300 px-3 py-2" aria-label="Filtrer les destinations" />
          <div className="max-h-[55vh] space-y-4 overflow-y-auto pr-1">
            {Object.entries(groups).map(([g, list]) => (
              <section key={g}>
                <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-crf-blue">{g}</h3>
                <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
                  {list.map((d) => (
                    <li key={d.id} className="flex items-center gap-2 px-3 py-2 text-sm">
                      <span className="flex-1 text-slate-800">{d.label}</span>
                      <button type="button" className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-crf-blue" onClick={() => s.guideTo(d)}>Guider</button>
                      <button type="button" className="rounded-full bg-crf-blue px-2 py-1 text-xs font-bold text-white" onClick={() => s.teleport(d)}>Y aller</button>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}

// ---------------- Electronic scale ----------------
export function WeighDialog() {
  const id = useStore((s) => s.productId)
  const close = useStore((s) => s.closeOverlay)
  const s = useStore()
  const p = PRODUCTS_BY_ID[id]
  const [kg, setKg] = useState(() => Math.round((0.6 + Math.random() * 0.9) * 1000) / 1000)
  if (!p) return null
  const isPiece = p.unit === 'pièce'
  return (
    <Modal title={`Balance électronique — ${p.name}`} icon="Scale" onClose={close}>
      <div className="rounded-2xl bg-slate-900 p-4 text-center font-mono text-emerald-300">
        <p className="text-xs text-emerald-500">POIDS NET</p>
        <p className="text-4xl font-black">{kg.toFixed(3).replace('.', ',')} kg</p>
        <p className="mt-1 text-sm">{eur(p.price)}/kg → <strong>{eur(p.price * kg)}</strong></p>
      </div>
      <label className="mt-4 block text-sm font-semibold text-slate-700">
        Ajuster la quantité
        <input type="range" min="0.1" max="3" step="0.05" value={kg} onChange={(e) => setKg(Number(e.target.value))} className="mt-1 w-full" />
      </label>
      <div className="mt-4 flex gap-2">
        <Btn tone="red" onClick={() => { s.add(p.id, Math.round(kg * 1000) / 1000); s.toast(`Étiquette imprimée : ${p.name} ${kg.toFixed(3).replace('.', ',')} kg — ${eur(p.price * kg)}`, 'success'); close() }}>Imprimer l’étiquette & ajouter</Btn>
        <Btn tone="light" onClick={close}>Annuler</Btn>
      </div>
      {isPiece && <p className="mt-2 text-xs text-slate-500">Vendu à la pièce en caisse ; le poids est indicatif.</p>}
    </Modal>
  )
}

// ---------------- Contest wheel ----------------
const PRIZES = [['roue2', '2 € dès 20 €'], [null, 'Perdu, retentez demain !'], ['roue10', '−10 % Fruits & Légumes'], [null, 'Perdu'], ['roue20', '−20 % rayons frais'], ['points', '+50 points fidélité'], [null, 'Perdu'], ['roue2', '2 € dès 20 €']]

export function Contest() {
  const close = useStore((s) => s.closeOverlay)
  const s = useStore()
  const [state, setState] = useState('idle')
  const [prize, setPrize] = useState(null)
  const spin = () => {
    setState('spinning')
    dyn.wheelSpin = 18
    setTimeout(() => {
      const pr = PRIZES[Math.floor(Math.random() * PRIZES.length)]
      setPrize(pr)
      setState('done')
      if (pr[0] === 'points') useStore.setState((st) => ({ points: st.points + 50 }))
      else if (pr[0]) s.winCoupon(pr[0])
    }, 2600)
  }
  return (
    <Modal title="Grand jeu-concours Carrefour" icon="FerrisWheel" onClose={close}>
      <p className="text-sm text-slate-600">Une participation par visite. Les gains sont crédités sur votre carte fidélité.</p>
      <div className="my-5 flex justify-center">
        <div className={`h-40 w-40 rounded-full border-8 border-purple-700 shadow-xl ${state === 'spinning' ? 'animate-spin' : ''}`} style={{ background: 'conic-gradient(#e30613 0 12.5%, #ffd600 0 25%, #0b4ea2 0 37.5%, #43a047 0 50%, #ff7043 0 62.5%, #8e24aa 0 75%, #00acc1 0 87.5%, #f5f5f5 0)', animationDuration: '0.4s' }} aria-hidden="true" />
      </div>
      {state === 'done' ? (
        <p role="status" className="text-center text-lg font-black text-slate-900">{prize[0] ? `Gagné : ${prize[0] === 'points' ? prize[1] : COUPON_BY_ID[prize[0]].title}` : prize[1]}</p>
      ) : (
        <div className="flex justify-center"><Btn tone="red" disabled={state === 'spinning'} onClick={spin}>{state === 'spinning' ? 'La roue tourne…' : 'Tourner la roue'}</Btn></div>
      )}
      <p className="mt-4 text-[11px] text-slate-400">Jeu simulé à des fins de démonstration.</p>
    </Modal>
  )
}

// ---------------- Lift ----------------
export function Elevator() {
  const close = useStore((s) => s.closeOverlay)
  const s = useStore()
  const levels = [
    ['−1', 'Parking couvert · sortie piétons', { x: -27, z: 41.6, yaw: 0, label: 'Parking −1' }],
    ['0', 'Galerie marchande', { x: 1.6, z: 26.0, yaw: Math.PI, label: 'Galerie marchande' }],
    ['R', 'Réserve (personnel — badge requis)', { x: 16.25, z: -30, yaw: Math.PI, label: 'Réserve' }],
  ]
  return (
    <Modal title="Ascenseur" icon="ArrowUpDown" onClose={close}>
      <ul className="space-y-2">
        {levels.map(([n, l, d]) => (
          <li key={n}>
            <button type="button" onClick={() => s.teleport(d)} className="flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 ring-slate-200 hover:bg-crf-sky">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-crf-blue font-black text-white">{n}</span>
              <span className="font-semibold text-slate-800">{l}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}

// ---------------- Settings ----------------
export function Settings() {
  const close = useStore((s) => s.closeOverlay)
  const s = useStore()
  return (
    <Modal title="Réglages" icon="Settings" onClose={close}>
      <div className="space-y-5">
        <SimControls />
        <fieldset>
          <legend className="text-sm font-bold text-slate-800">Animations saisonnières</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {SEASONS.map((x) => (
              <label key={x.id} className={`flex items-center gap-2 rounded-xl p-2 text-sm ring-1 ${s.season === x.id ? 'bg-crf-sky ring-crf-blue' : 'ring-slate-200'}`}>
                <input type="radio" name="season" checked={s.season === x.id} onChange={() => s.setSeason(x.id)} />
                {x.label}{x.id === 'auto' && ` (${SEASONS.find((y) => y.id === seasonFor())?.label})`}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-bold text-slate-800">Caméra</legend>
          <div className="mt-2 flex gap-2">
            {[['fps', 'Première personne'], ['tps', 'Troisième personne']].map(([k, l]) => (
              <button key={k} type="button" onClick={() => s.cameraMode !== k && s.toggleCamera()} className={`rounded-full px-3 py-1.5 text-sm font-bold ${s.cameraMode === k ? 'bg-crf-blue text-white' : 'bg-slate-100 text-slate-700'}`}>{l}</button>
            ))}
          </div>
        </fieldset>
      </div>
    </Modal>
  )
}

export { createOrder }
