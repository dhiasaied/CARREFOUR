// Manager mode: one full-screen back-office with two spaces (commercial
// management, store administration). The 3D store keeps running underneath, so
// every action here is visible when switching back to the 3D visit.
import { useEffect, useState } from 'react'
import { useStore } from '../../state/useStore'
import { useBiz } from '../../biz/store'
import { computeAlerts } from '../../biz/engine'
import { clockLabel, sim } from '../../world/sim'
import { CarrefourLogo } from '../../payments/logos'
import ModeSwitch from '../ModeSwitch'
import { Icon } from '../icons'
import { Journal, Incidents, Overview, Performance, Planning, SecurityAdmin, Staff, Alerts } from './Admin'
import { OnlineOrders, Pilotage, Promotions, Purchasing, Reports, Returns, Stock } from './Commerce'
import Pos from './Pos'

export const SPACES = {
  commerce: {
    label: 'Gestion commerciale',
    icon: 'Store',
    modules: [
      ['pilotage', 'Tableau de bord', 'LayoutDashboard', Pilotage],
      ['pos', 'Caisse', 'ScanBarcode', Pos],
      ['promos', 'Promotions & marketing', 'BadgePercent', Promotions],
      ['orders', 'Commandes en ligne', 'ShoppingBag', OnlineOrders],
      ['stock', 'Stocks & péremption', 'Boxes', Stock],
      ['suppliers', 'Achats & fournisseurs', 'Factory', Purchasing],
      ['returns', 'Retours & réclamations', 'Undo2', Returns],
      ['reports', 'Rapports & exports', 'ChartColumn', Reports],
    ],
  },
  admin: {
    label: 'Administration du magasin',
    icon: 'Building2',
    modules: [
      ['overview', 'Supervision', 'Gauge', Overview],
      ['alerts', 'Alertes', 'BellRing', Alerts],
      ['hr', 'Personnel & contrats', 'Contact', Staff],
      ['planning', 'Plannings & absences', 'Calendar', Planning],
      ['perf', 'Performance', 'UserCheck', Performance],
      ['incidents', 'Incidents & interventions', 'Wrench', Incidents],
      ['security', 'Sécurité & vidéo', 'Cctv', SecurityAdmin],
      ['journal', 'Journal d’audit', 'History', Journal],
    ],
  },
}
const WHERE = Object.fromEntries(Object.entries(SPACES).flatMap(([sp, s]) => s.modules.map((m) => [m[0], sp])))

export default function ManagerApp() {
  const mode = useBiz((s) => s.mode)
  const space = mode === 'admin' ? 'admin' : 'commerce'
  const S = SPACES[space]
  const [mod, setMod] = useState({ commerce: 'pilotage', admin: 'overview' })
  const cur = S.modules.find((m) => m[0] === mod[space]) || S.modules[0]
  const Body = cur[3]
  const [, tick] = useState(0)
  useEffect(() => {
    if (mode === 'visit') useBiz.getState().setMode('commerce')
    const id = setInterval(() => tick((n) => n + 1), 2000)
    const onKey = (e) => e.key === 'Escape' && !document.querySelector('[role="dialog"][aria-modal="true"]') && close()
    window.addEventListener('keydown', onKey)
    return () => (clearInterval(id), window.removeEventListener('keydown', onKey))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const close = () => {
    useBiz.getState().setMode('visit')
    useStore.getState().closeOverlay()
  }
  /** Jump to a module, switching space if needed (used by alerts and KPI links). */
  const go = (id) => {
    const sp = WHERE[id] || space
    if (sp !== space) useBiz.getState().setMode(sp)
    setMod((m) => ({ ...m, [sp]: id }))
  }
  const alerts = computeAlerts().length
  const open = sim.time >= 8.5 && sim.time < 21
  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-slate-100 text-slate-900" role="dialog" aria-modal="false" aria-label={S.label}>
      <header className="flex flex-wrap items-center gap-3 bg-crf-blue px-3 py-2 text-white shadow-md sm:px-4">
        <div className="flex items-center gap-2 rounded-xl bg-white px-2 py-1">
          <CarrefourLogo className="h-6" />
        </div>
        <div className="mr-auto min-w-0">
          <p className="truncate text-sm font-black">{S.label}</p>
          <p className="text-[11px] text-white/75">Hypermarché · {clockLabel()} · <span className={open ? 'text-emerald-200' : 'text-red-200'}>{open ? 'ouvert' : 'fermé'}</span></p>
        </div>
        <ModeSwitch dark />
        <button type="button" onClick={() => go('alerts')} className="relative grid h-9 w-9 place-items-center rounded-xl bg-white/10 hover:bg-white/20" aria-label={`${alerts} alerte(s)`}>
          <Icon name="Bell" className="h-5 w-5" />
          {alerts > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-crf-red px-1 text-[10px] font-black">{alerts > 99 ? '99+' : alerts}</span>}
        </button>
        <button type="button" onClick={close} className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 hover:bg-white/20" aria-label="Retour à la visite 3D">
          <Icon name="X" className="h-5 w-5" />
        </button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-200 bg-white p-2 md:w-60 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r" aria-label="Modules">
          {S.modules.map(([id, label, icon]) => (
            <button key={id} type="button" onClick={() => go(id)} aria-current={cur[0] === id ? 'page' : undefined} className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold transition ${cur[0] === id ? 'bg-crf-sky text-crf-blue' : 'text-slate-700 hover:bg-slate-100'}`}>
              <Icon name={icon} className="h-4.5 h-[18px] w-[18px]" />
              <span className="whitespace-nowrap">{label}</span>
            </button>
          ))}
          <div className="mt-auto hidden rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500 md:block">
            Toutes les actions sont synchronisées avec le magasin 3D : prix et étiquettes, personnel, camions, interventions, rayons.
          </div>
        </nav>
        <main className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-5">
          <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900">
            <Icon name={cur[2]} className="h-6 w-6 text-crf-blue" />
            {cur[1]}
          </h2>
          <Body go={go} />
        </main>
      </div>
    </div>
  )
}
