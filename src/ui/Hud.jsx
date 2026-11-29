import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, PRODUCTS, PRODUCTS_BY_ID, unitPriceLabel } from '../data/catalog'
import { SERVICES } from '../data/services'
import { cartCount, input, useStore } from '../state/useStore'
import { buildOrder, eur } from '../utils/money'
import { CarrefourLogo, CartIcon } from '../payments/logos'
import { perf } from '../scene/Stats'
import { ROLE_LABEL } from '../scene/People'
import { KIOSKS, buildFaces, departmentSigns } from '../world/layout'
import { HALLS } from '../world/building'
import { sim, clockLabel } from '../world/sim'
import { clearAlarm } from '../scene/Security'
import { priceInfo } from '../biz/pricing'
import { Icon } from './icons'
import ModeSwitch from './ModeSwitch'
import { onAnnouncement } from '../audio/engine'
import { WEATHER } from '../biz/engine'
import { useBiz } from '../biz/store'

export function Kbd({ children }) {
  return <kbd className="mx-0.5 rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">{children}</kbd>
}

const HOT_ACTION = {
  service: 'ouvrir le service', lane: 'payer à cette caisse', borne: 'utiliser la borne', door: 'ouvrir', badge: 'badger', firepoint: 'déclencher l’alarme',
  elevator: 'appeler', escalator: 'descendre', dashboard: 'ouvrir', tasting: 'goûter', demo: 'voir la recette', kids: 'voir le programme', wheel: 'jouer',
}

function Tooltip() {
  const hovered = useStore((s) => s.hovered)
  const scanGo = useStore((s) => s.scanGo)
  if (!hovered) return null
  const box = (title, sub, action, tone = 'white') => (
    <div className={`pointer-events-none absolute left-1/2 top-[56%] w-72 -translate-x-1/2 rounded-2xl p-3 shadow-xl ring-1 ring-black/5 ${tone === 'blue' ? 'bg-crf-blue/95 text-white' : 'bg-white/95'}`}>
      <p className={`text-sm font-bold leading-tight ${tone === 'blue' ? '' : 'text-slate-900'}`}>{title}</p>
      {sub && <p className={`mt-0.5 text-xs ${tone === 'blue' ? 'text-white/80' : 'text-slate-500'}`}>{sub}</p>}
      {action && (
        <p className={`mt-1.5 text-[11px] ${tone === 'blue' ? 'text-white/80' : 'text-slate-500'}`}>
          <Kbd>E</Kbd> / clic : {action}
        </p>
      )}
    </div>
  )
  if (hovered.kind === 'kiosk') return box(`Caisse automatique n° ${hovered.number}`, 'CartVisa · Mastercard · PayPal · BBVA', 'payer', 'blue')
  if (hovered.kind === 'hotspot') {
    const h = hovered.h
    const label = h.label || SERVICES[h.id]?.label || h.id
    return box(label, h.kind === 'service' ? SERVICES[h.id]?.hours : null, HOT_ACTION[h.kind] || 'interagir', 'blue')
  }
  if (hovered.kind === 'agent') return box(ROLE_LABEL[hovered.role] || 'Personne', hovered.role.startsWith('robot') ? 'Robot autonome Carrefour' : null, 'parler')
  if (hovered.kind === 'cartItem') {
    const p = PRODUCTS_BY_ID[hovered.id]
    return box(`${p.name} (dans le caddie)`, eur(p.price), 'retirer un article')
  }
  const p = PRODUCTS[hovered.idx]
  const pi = priceInfo(p)
  return (
    <div className="pointer-events-none absolute left-1/2 top-[56%] w-72 -translate-x-1/2 rounded-2xl bg-white/95 p-3 shadow-xl ring-1 ring-black/5">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-wide text-crf-blue">{p.brand}</p>
        <p className="text-[10px] font-semibold text-slate-500">Rayon {CATEGORIES[p.cat].number}</p>
      </div>
      <p className="text-sm font-bold leading-tight text-slate-900">{p.name}</p>
      <div className="mt-1 flex items-end justify-between">
        <span className={`text-xl font-black ${p.promo || pi.promo ? 'text-crf-red' : 'text-slate-900'}`}>
          {pi.price < pi.base && <s className="mr-1.5 text-sm font-semibold text-slate-400">{eur(pi.base)}</s>}
          {eur(pi.price)}
          {p.unit === 'kg' && <span className="text-xs font-semibold"> /kg</span>}
        </span>
        <span className="text-[11px] text-slate-500">{unitPriceLabel(p)}</span>
      </div>
      {pi.promo && <p className="mt-1 inline-flex items-center gap-1 rounded bg-crf-red px-1.5 py-0.5 text-[11px] font-bold text-white"><Icon name="BadgePercent" className="h-3.5 w-3.5" /> {pi.label}</p>}
      <p className="mt-1 text-[11px] text-slate-500">
        {sim.stock[p.index] === 0 ? (<span className="inline-flex items-center gap-1 text-crf-red"><Icon name="AlertTriangle" className="h-3 w-3" /> Rupture — réassort en cours</span>) : `En rayon : ${sim.stock[p.index]}`}
        {p.antivol && (<span className="ml-1 inline-flex items-center gap-1"><Icon name="Lock" className="h-3 w-3" /> antivol</span>)}
      </p>
      <p className="mt-1.5 text-[11px] text-slate-500">
        <Kbd>E</Kbd> / clic : {p.unit === 'kg' ? 'peser' : scanGo ? 'scanner (Scan & Go)' : 'ajouter'} · <Kbd>I</Kbd> fiche produit
      </p>
    </div>
  )
}

function Reticle() {
  const aim = useStore((s) => s.aimMode)
  const hovered = useStore((s) => s.hovered)
  if (aim === 'mouse') return null
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
      <div className={`rounded-full border-2 transition-all ${hovered ? 'h-7 w-7 border-crf-yellow' : 'h-3 w-3 border-white/90'} shadow-[0_0_0_1px_rgba(0,0,0,0.35)]`} />
    </div>
  )
}

const STYLE_FILL = { gondola: '#1d5fbf', freezer: '#4fc3f7', fridge: '#0b3a7e', butcher: '#c62828', fish: '#0288d1', bakery: '#8d6e63', promo: '#e30613', deli: '#8d6e63', rotisserie: '#bf360c', jewelry: '#d4af37', tvwall: '#263238', floor: '#90a4ae', bulk: '#a1887f', pharma: '#2e7d32' }
const MAP_FACES = buildFaces().map((f) => {
  const ex = f.origin[0] + f.along[0] * f.length
  const ez = f.origin[1] + f.along[1] * f.length
  const bx = f.origin[0] - f.normal[0] * f.depth
  const bz = f.origin[1] - f.normal[1] * f.depth
  return { id: f.id, style: f.style, box: [Math.min(f.origin[0], ex, bx), Math.max(f.origin[0], ex, bx), Math.min(f.origin[1], ez, bz), Math.max(f.origin[1], ez, bz)] }
})
const MAP_LABELS = (() => {
  const seen = new Set()
  return departmentSigns().filter((s) => (seen.has(s.dept) ? false : seen.add(s.dept)))
})()
const MB = { x0: -48, x1: 20, z0: -52, z1: 44 }

export function MiniMap({ big = false, onPick }) {
  const arrow = useRef()
  const guide = useStore((s) => s.guide)
  const scale = big ? 7 : 3
  const W = (MB.x1 - MB.x0) * scale
  const H = (MB.z1 - MB.z0) * scale
  const X = (x) => (x - MB.x0) * scale
  const Z = (z) => (z - MB.z0) * scale
  useEffect(() => {
    let raf
    const tick = () => {
      if (arrow.current) arrow.current.setAttribute('transform', `translate(${X(Math.max(MB.x0, Math.min(MB.x1, input.player.x)))} ${Z(Math.max(MB.z0, Math.min(MB.z1, input.player.z)))}) rotate(${(-input.player.yaw * 180) / Math.PI})`)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [scale])
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={big ? 'h-auto w-full' : 'h-48 w-auto rounded-xl bg-white/90 shadow-lg ring-1 ring-black/10 sm:h-60'} role="img" aria-label="Plan du magasin">
      <rect x="0" y="0" width={W} height={H} fill="#6b7480" />
      {Object.entries(HALLS).map(([k, h]) => (
        <rect key={k} x={X(h.x0)} y={Z(h.z0)} width={(h.x1 - h.x0) * scale} height={(h.z1 - h.z0) * scale} fill={k === 'boh' ? '#cfd3d8' : k === 'gallery' ? '#f6f1ea' : '#eef2f6'} stroke="#9aa5b1" strokeWidth="1" />
      ))}
      {MAP_FACES.map((f) => (
        <rect key={f.id} x={X(f.box[0])} y={Z(f.box[2])} width={Math.max(1, (f.box[1] - f.box[0]) * scale)} height={Math.max(1, (f.box[3] - f.box[2]) * scale)} fill={STYLE_FILL[f.style] || '#1d5fbf'} rx="0.5" />
      ))}
      {Array.from({ length: 6 }, (_, t) => (
        <rect key={t} x={X(-17.2)} y={Z(-19 + t * 3.6 - 0.86)} width={scale * 1.1} height={scale * 1.72} fill="#7cb342" rx="1" />
      ))}
      {KIOSKS.map((k) => (
        <rect key={k.number} x={X(k.x - 0.36)} y={Z(k.z - 0.3)} width={scale * 0.72} height={scale * 0.6} fill="#e30613" rx="1" />
      ))}
      {MAP_LABELS.map((l) => (
        <g key={l.dept} onClick={onPick ? () => onPick(l) : undefined} style={onPick ? { cursor: 'pointer' } : undefined}>
          <circle cx={X(l.x)} cy={Z(l.z)} r={big ? 9 : 4.6} fill={l.dept === 'promotions' ? '#e30613' : '#0b3a7e'} />
          <text x={X(l.x)} y={Z(l.z) + (big ? 3.5 : 2.2)} fontSize={big ? 10 : 6} fontWeight="900" fill="#fff" textAnchor="middle">
            <title>{CATEGORIES[l.dept].label}</title>
            {CATEGORIES[l.dept].number}
          </text>
        </g>
      ))}
      {guide && <circle cx={X(guide.x)} cy={Z(guide.z)} r={big ? 10 : 6} fill="none" stroke="#ffd600" strokeWidth="3" />}
      <g ref={arrow}>
        <circle r={big ? 12 : 7} fill="#e30613" opacity="0.2" />
        <path d={big ? 'M0 -11 L8 8 L0 3 L-8 8 Z' : 'M0 -7 L5 5 L0 2 L-5 5 Z'} fill="#e30613" stroke="#fff" strokeWidth="1" />
      </g>
    </svg>
  )
}

function PerfOverlay() {
  const [, force] = useState(0)
  const quality = useStore((s) => s.quality)
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), 500)
    return () => clearInterval(id)
  }, [])
  const rows = [
    ['FPS', perf.fps],
    ['CPU frame', perf.ms.toFixed(1) + ' ms'],
    ['Draw calls', perf.calls],
    ['Triangles', perf.triangles.toLocaleString('fr-FR')],
    ['Géométries', perf.geometries],
    ['Textures', perf.textures],
    ['Shaders', perf.programs],
    ['DPR', perf.dpr.toFixed(2)],
    ['Qualité', quality],
  ]
  return (
    <div className="pointer-events-none absolute bottom-24 left-3 rounded-xl bg-slate-950/80 px-3 py-2 font-mono text-[11px] text-emerald-300 shadow-lg sm:bottom-14" aria-label="Statistiques de rendu">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-6">
          <span className="text-slate-400">{k}</span>
          <span>{v}</span>
        </div>
      ))}
    </div>
  )
}

function Toasts() {
  const toasts = useStore((s) => s.toasts)
  return (
    <div className="pointer-events-none absolute left-1/2 top-24 flex -translate-x-1/2 flex-col items-center gap-2" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="max-w-[90vw] animate-[toast_0.25s_ease-out] rounded-full bg-slate-900/90 px-4 py-2 text-center text-sm font-semibold text-white shadow-lg">
          {t.tone === 'success' && <Icon name="CheckCircle2" className="mr-1.5 inline h-4 w-4 align-[-3px] text-emerald-400" />}
          {t.tone === 'alert' && <Icon name="AlertTriangle" className="mr-1.5 inline h-4 w-4 align-[-3px] text-amber-400" />}
          {t.tone === 'announce' && <Icon name="Megaphone" className="mr-1.5 inline h-4 w-4 align-[-3px] text-sky-300" />}
          {t.message}
        </div>
      ))}
    </div>
  )
}

function NearCheckout() {
  const [near, setNear] = useState(null)
  const overlay = useStore((s) => s.overlay)
  useEffect(() => {
    const id = setInterval(() => {
      const { x, z } = input.player
      let best = null
      for (const k of KIOSKS) {
        const d = Math.hypot(k.x - x, k.z - z)
        if (d < 2.2 && (!best || d < best.d)) best = { d, number: k.number }
      }
      setNear(best?.number ?? null)
    }, 300)
    return () => clearInterval(id)
  }, [])
  if (!near || overlay) return null
  return (
    <button
      type="button"
      onClick={() => useStore.getState().openOverlay('checkout', { kiosk: near, checkoutLabel: `Caisse automatique n° ${near}`, checkoutMode: 'kiosk' })}
      className="pointer-events-auto absolute bottom-28 left-1/2 -translate-x-1/2 rounded-full bg-crf-red px-6 py-3 text-sm font-extrabold text-white shadow-xl hover:brightness-95 sm:bottom-16"
    >
      Payer à la caisse n° {near}
    </button>
  )
}

function AlarmBanner() {
  useStore((s) => s.alarmTick)
  const a = sim.alarm
  if (!a) return null
  const fire = a.type === 'fire'
  return (
    <div role="alert" className={`pointer-events-auto absolute inset-x-3 top-20 mx-auto flex max-w-2xl items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-2xl sm:top-24 ${fire ? 'animate-pulse bg-red-700' : a.type === 'eas' ? 'bg-red-600' : 'bg-amber-600'}`}>
      <Icon name={fire ? 'Flame' : a.type === 'eas' ? 'Siren' : 'DoorOpen'} className="h-7 w-7 shrink-0" />
      <div className="flex-1 text-sm">
        <p className="font-extrabold">{a.text}</p>
        {fire && <p className="text-white/85">Suivez les panneaux verts « Sortie de secours » et rejoignez le point de rassemblement sur le parking.</p>}
        {a.type === 'eas' && <p className="text-white/85">Article(s) non payé(s) : {a.items?.join(', ')}. Un agent de sécurité arrive — repassez en caisse.</p>}
      </div>
      {fire && (
        <button type="button" className="rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold hover:bg-white/30" onClick={() => useStore.getState().guideTo({ x: -10, z: 47, label: 'Point de rassemblement' })}>
          Itinéraire d’évacuation
        </button>
      )}
      <button type="button" className="rounded-full bg-white/20 px-3 py-1.5 text-xs font-bold hover:bg-white/30" onClick={clearAlarm}>
        {fire ? 'Fin d’alerte (démo)' : 'Acquitter'}
      </button>
    </div>
  )
}

function GuideBanner() {
  const guide = useStore((s) => s.guide)
  const clearGuide = useStore((s) => s.clearGuide)
  const [d, setD] = useState(0)
  useEffect(() => {
    if (!guide) return
    const id = setInterval(() => {
      const dist = Math.hypot(input.player.x - guide.x, input.player.z - guide.z)
      setD(dist)
      if (dist < 2.5) {
        useStore.getState().toast(`Vous êtes arrivé : ${guide.label}`, 'success')
        clearGuide()
      }
    }, 400)
    return () => clearInterval(id)
  }, [guide, clearGuide])
  if (!guide) return null
  return (
    <div className="pointer-events-auto absolute bottom-28 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full bg-slate-900/90 px-4 py-2 text-sm text-white shadow-xl sm:bottom-16">
      <Icon name="Navigation" className="h-4 w-4 text-crf-yellow" />
      <span>
        Vers <strong>{guide.label}</strong> · {Math.round(d)} m
      </span>
      <button type="button" onClick={clearGuide} className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-bold hover:bg-white/25" aria-label="Arrêter le guidage">
        <Icon name="X" className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

/** PA announcement caption (also spoken in French when speech is available). */
function Announcement() {
  const [text, setText] = useState(null)
  useEffect(() => {
    let t
    const off = onAnnouncement((s) => {
      setText(s)
      clearTimeout(t)
      t = setTimeout(() => setText(null), 7000)
    })
    return () => (off(), clearTimeout(t))
  }, [])
  if (!text) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 top-20 flex justify-center px-3 sm:top-24" role="status" aria-live="polite">
      <p className="flex max-w-xl items-start gap-2 rounded-2xl bg-crf-blue/95 px-4 py-2.5 text-sm font-semibold text-white shadow-xl">
        <Icon name="Megaphone" className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <span><span className="mr-1 text-[10px] font-black uppercase tracking-wide text-white/70">Annonce magasin</span>{text}</span>
      </p>
    </div>
  )
}

function Clock() {
  const [, force] = useState(0)
  useEffect(() => {
    const id = setInterval(() => force((n) => n + 1), 1000)
    return () => clearInterval(id)
  }, [])
  const h = sim.time
  const icon = h >= 7 && h < 19.5 ? 'Sun' : h >= 19.5 && h < 21 ? 'Sunset' : 'Moon'
  return (
    <button type="button" onClick={() => useStore.getState().openOverlay('settings')} className="hidden items-center gap-2 rounded-2xl bg-white/95 px-3 py-2 text-left shadow-lg ring-1 ring-black/5 md:flex" aria-label={`Heure du magasin ${clockLabel()}, ${sim.open ? 'ouvert' : 'fermé'} — réglages`}>
      <Icon name={icon} className="h-5 w-5 text-amber-500" />
      {sim.weather && sim.weather.type !== 'soleil' && <Icon name={WEATHER[sim.weather.type].icon} label={WEATHER[sim.weather.type].label} className="h-5 w-5 text-slate-500" />}
      <span>
        <span className="block font-mono text-sm font-bold text-slate-900">{clockLabel()}</span>
        <span className={`block text-[10px] font-bold uppercase ${sim.open ? 'text-emerald-700' : 'text-crf-red'}`}>{sim.open ? 'Ouvert' : 'Fermé'}</span>
      </span>
    </button>
  )
}

export default function Hud() {
  const cart = useStore((s) => s.cart)
  const zone = useStore((s) => s.zone)
  const showPerf = useStore((s) => s.showPerf)
  const showMap = useStore((s) => s.showMap)
  const quality = useStore((s) => s.quality)
  const muted = useStore((s) => s.muted)
  const cameraMode = useStore((s) => s.cameraMode)
  const scanGo = useStore((s) => s.scanGo)
  const { openOverlay, togglePerf, toggleMap, setQuality, toggleMute, toggleCamera } = useStore.getState()
  const count = cartCount(cart)
  const total = useMemo(() => buildOrder(cart).totalTTC, [cart])
  const [bump, setBump] = useState(false)
  const prev = useRef(count)
  useEffect(() => {
    if (count > prev.current) {
      setBump(true)
      const t = setTimeout(() => setBump(false), 300)
      prev.current = count
      return () => clearTimeout(t)
    }
    prev.current = count
  }, [count])

  useEffect(() => {
    const onKey = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || useStore.getState().overlay) return
      const st = useStore.getState()
      if (e.code === 'KeyC') openOverlay('cart')
      if (e.code === 'KeyP') togglePerf()
      if (e.code === 'KeyM') toggleMap()
      if (e.code === 'KeyF') openOverlay('list')
      if (e.code === 'KeyH' || e.key === '?') openOverlay('help')
      if (e.code === 'KeyV') toggleCamera()
      if (e.code === 'KeyT') openOverlay('teleport')
      if (e.code === 'KeyJ') openOverlay('app', { appTab: 'home' })
      if (e.code === 'KeyB') openOverlay('dashboard')
      if (e.code === 'KeyK') (useBiz.getState().setMode('commerce'), openOverlay('manager'))
      if (e.code === 'KeyI' && st.hovered?.kind === 'product') openOverlay('product', { productId: PRODUCTS[st.hovered.idx].id })
      if (e.code === 'KeyG') st.clearGuide()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openOverlay, togglePerf, toggleMap, toggleCamera])

  return (
    <div className="pointer-events-none fixed inset-0 z-10 select-none">
      <header className="pointer-events-auto absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-3 rounded-2xl bg-white/95 px-3 py-2 shadow-lg ring-1 ring-black/5">
            <CarrefourLogo className="h-7 sm:h-8" />
            <div className="hidden border-l border-slate-200 pl-3 sm:block">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Vous êtes ici</p>
              <p className="max-w-[16rem] truncate text-sm font-bold text-crf-blue" aria-live="polite">
                {zone.number ? `Rayon ${zone.number} · ` : ''}
                {zone.label}
              </p>
            </div>
          </div>
          <Clock />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <IconButton label="Appli Carrefour (fidélité, Scan & Go, listes, assistant)" onClick={() => openOverlay('app', { appTab: 'home' })}>
            <Icon name="Smartphone" />
          </IconButton>
          <IconButton label="Aller à… (téléportation et itinéraire)" onClick={() => openOverlay('teleport')}>
            <Icon name="Compass" />
          </IconButton>
          <IconButton label={`Vue ${cameraMode === 'fps' ? 'troisième personne' : 'première personne'} (V)`} onClick={toggleCamera}>
            <span className="text-[11px] font-black">{cameraMode === 'fps' ? 'FPS' : 'TPS'}</span>
          </IconButton>
          <ModeSwitch />
          <IconButton label="Espace Direction — tableaux de bord (B)" onClick={() => openOverlay('dashboard')}>
            <Icon name="LayoutDashboard" />
          </IconButton>
          <IconButton label={muted ? 'Activer le son' : 'Couper le son'} onClick={toggleMute}>
            <Icon name={muted ? 'VolumeX' : 'Volume2'} />
          </IconButton>
          <IconButton label={`Qualité graphique : ${quality === 'high' ? 'haute' : 'économie'}`} onClick={() => setQuality(quality === 'high' ? 'low' : 'high')}>
            <span className="text-xs font-black">{quality === 'high' ? 'HD' : 'SD'}</span>
          </IconButton>
          <IconButton label="Réglages (heure, saison, caméra)" onClick={() => openOverlay('settings')}>
            <Icon name="Settings" />
          </IconButton>
          <IconButton label="Aide et commandes" onClick={() => openOverlay('help')}>
            <Icon name="LifeBuoy" />
          </IconButton>
          <button
            type="button"
            onClick={() => openOverlay('cart')}
            className={`flex items-center gap-2 rounded-2xl px-3 py-2 text-white shadow-lg transition ${scanGo ? 'bg-teal-600 hover:bg-teal-700' : 'bg-crf-blue hover:bg-crf-blue-dark'} ${bump ? 'scale-110' : ''}`}
            aria-label={`Ouvrir le caddie : ${count} article${count > 1 ? 's' : ''}, ${eur(total)}${scanGo ? ', Scan & Go actif' : ''}`}
          >
            <span className="relative">
              <CartIcon className="h-6 w-6" />
              {count > 0 && <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-crf-red px-1 text-[11px] font-black">{count}</span>}
            </span>
            <span className="hidden text-sm font-extrabold tabular-nums sm:inline">{eur(total)}</span>
          </button>
        </div>
      </header>

      <AlarmBanner />
      <Reticle />
      <Tooltip />
      <Toasts />
      <Announcement />
      <NearCheckout />
      <GuideBanner />

      {showMap && (
        <div className="pointer-events-auto absolute bottom-24 right-3 sm:bottom-4 sm:right-4">
          <button type="button" onClick={() => openOverlay('teleport')} aria-label="Ouvrir le plan interactif">
            <MiniMap />
          </button>
        </div>
      )}
      {showPerf && <PerfOverlay />}

      <p className="absolute bottom-4 left-4 hidden rounded-xl bg-slate-900/70 px-3 py-2 text-xs text-white/90 xl:block">
        <Kbd>ZQSD</Kbd>/<Kbd>WASD</Kbd> · <Kbd>⇧</Kbd> courir · <Kbd>E</Kbd> agir · <Kbd>I</Kbd> fiche · <Kbd>V</Kbd> FPS/TPS · <Kbd>T</Kbd> aller à · <Kbd>J</Kbd> appli · <Kbd>B</Kbd> direction · <Kbd>K</Kbd> gestion · <Kbd>C</Kbd> caddie · <Kbd>M</Kbd> plan · <Kbd>H</Kbd> aide
      </p>
    </div>
  )
}

function IconButton({ label, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-lg text-slate-800 shadow-lg ring-1 ring-black/5 hover:bg-white">
      {children}
    </button>
  )
}
