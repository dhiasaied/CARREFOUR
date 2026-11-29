// Segmented switch between the 3D visit and the two management spaces
// (manager mode). Lives outside the lazy manager chunk so the HUD can show it.
import { useStore } from '../state/useStore'
import { useBiz } from '../biz/store'
import { Icon } from './icons'

/** Segmented switch between the 3D visit and the two management spaces. */
export default function ModeSwitch({ dark }) {
  const overlay = useStore((s) => s.overlay)
  const mode = useBiz((s) => (overlay === 'manager' ? s.mode : 'visit'))
  const go = (m) => {
    useBiz.getState().setMode(m)
    const st = useStore.getState()
    if (m === 'visit') st.overlay === 'manager' && st.closeOverlay()
    else st.openOverlay('manager')
  }
  const items = [['visit', 'Visite 3D', 'Navigation'], ['commerce', 'Commerce', 'Store'], ['admin', 'Administration', 'Building2']]
  return (
    <div className={`flex rounded-2xl p-1 shadow-lg ring-1 ${dark ? 'bg-white/10 ring-white/15' : 'bg-white/95 ring-black/5'}`} role="tablist" aria-label="Mode">
      {items.map(([k, l, ic]) => {
        const on = (mode || 'visit') === k
        return (
          <button key={k} type="button" role="tab" aria-selected={on} onClick={() => go(k)} title={l} className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${on ? 'bg-crf-blue text-white shadow' : dark ? 'text-white/80 hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'}`}>
            <Icon name={ic} className="h-4 w-4" />
            <span className="hidden lg:inline">{l}</span>
          </button>
        )
      })}
    </div>
  )
}

