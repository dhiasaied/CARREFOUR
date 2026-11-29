import { useEffect, useMemo, useRef, useState } from 'react'
import { DEPARTMENTS, productsOf, unitPriceLabel } from '../data/catalog'
import { useStore } from '../state/useStore'
import { buildOrder, eur } from '../utils/money'
import OrderSummary from '../checkout/OrderSummary'
import { Kbd } from './Hud'
import { Icon } from './icons'

/** Accessible side sheet shell with focus management and Escape to close. */
function Sheet({ title, onClose, children, footer, side = 'right' }) {
  const ref = useRef(null)
  const titleId = useMemo(() => 'sheet-' + Math.random().toString(36).slice(2), [])
  useEffect(() => {
    const prev = document.activeElement
    ref.current?.querySelector('h2')?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && ref.current) {
        const f = [...ref.current.querySelectorAll('button:not([disabled]),input,[href]')]
        if (!f.length) return
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault()
          f[f.length - 1].focus()
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault()
          f[0].focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prev?.focus?.()
    }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-40 flex bg-slate-950/40 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex h-full w-full max-w-md flex-col bg-white shadow-2xl ${side === 'right' ? 'ml-auto animate-[slidein_0.25s_ease-out]' : 'mr-auto'}`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 id={titleId} tabIndex={-1} className="text-lg font-extrabold text-slate-900 outline-none">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Fermer">
            <Icon name="X" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="border-t border-slate-100 p-4">{footer}</div>}
      </aside>
    </div>
  )
}

export function CartDrawer() {
  const cart = useStore((s) => s.cart)
  const close = useStore((s) => s.closeOverlay)
  const open = useStore((s) => s.openOverlay)
  const clear = useStore((s) => s.clearCart)
  const order = useMemo(() => buildOrder(cart), [cart])
  return (
    <Sheet
      title="Mon caddie"
      onClose={close}
      footer={
        <div className="space-y-2">
          <button
            type="button"
            disabled={!order.itemCount}
            onClick={() => open('checkout', { kiosk: 1, checkoutLabel: null, checkoutMode: 'kiosk' })}
            className="w-full rounded-2xl bg-crf-red py-4 font-extrabold text-white shadow-lg hover:brightness-95 disabled:opacity-40"
          >
            Passer en caisse · {eur(order.totalTTC)}
          </button>
          {order.itemCount > 0 && (
            <button type="button" onClick={clear} className="w-full rounded-2xl py-2 text-sm font-semibold text-slate-500 hover:bg-slate-100">
              Vider le caddie
            </button>
          )}
        </div>
      }
    >
      {order.itemCount ? (
        <OrderSummary order={order} editable />
      ) : (
        <div className="py-16 text-center text-slate-500">
          <Icon name="ShoppingCart" className="mx-auto h-12 w-12 text-slate-300" />
          <p className="mt-3 font-semibold">Votre caddie est vide.</p>
          <p className="mt-1 text-sm">Visez un produit en rayon et appuyez sur <Kbd>E</Kbd>.</p>
        </div>
      )}
    </Sheet>
  )
}

/** Non-3D alternative to browse and add every product (keyboard / screen-reader friendly). */
export function ProductList() {
  const close = useStore((s) => s.closeOverlay)
  const add = useStore((s) => s.add)
  const toast = useStore((s) => s.toast)
  const cart = useStore((s) => s.cart)
  const [q, setQ] = useState('')
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return DEPARTMENTS.map((d) => ({
      id: d.id,
      label: `${d.number}. ${d.label}`,
      items: productsOf(d.id).filter((p) => !needle || (p.name + ' ' + p.brand + ' ' + d.label).toLowerCase().includes(needle)),
    }))
      .filter((g) => g.items.length)
  }, [q])
  return (
    <Sheet title="Les 20 rayons" onClose={close} side="left">
      <label className="mb-4 block">
        <span className="sr-only">Rechercher un produit</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Rechercher un produit…"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 outline-none focus:border-crf-blue focus:ring-4 focus:ring-crf-blue/15"
        />
      </label>
      {groups.map((g) => (
        <section key={g.id} className="mb-5" aria-labelledby={'cat-' + g.id}>
          <h3 id={'cat-' + g.id} className="mb-2 text-xs font-bold uppercase tracking-wide text-crf-blue">
            {g.label}
          </h3>
          <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
            {g.items.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="h-8 w-2 rounded-full" style={{ background: p.colors?.bg ?? p.fruit.color }} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-500">
                    {p.brand} · {unitPriceLabel(p)}
                    {cart[p.id] ? ` · ${cart[p.id]} dans le caddie` : ''}
                  </p>
                </div>
                <span className={`text-sm font-black tabular-nums ${p.promo ? 'text-crf-red' : ''}`}>{eur(p.price)}</span>
                <button
                  type="button"
                  onClick={() => {
                    add(p.id)
                    toast(`Ajouté au caddie : ${p.name}`, 'success')
                  }}
                  className="rounded-full bg-crf-blue px-3 py-1.5 text-xs font-bold text-white hover:bg-crf-blue-dark"
                  aria-label={`Ajouter ${p.name} au caddie, ${eur(p.price)}`}
                >
                  Ajouter
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Sheet>
  )
}

export function HelpSheet() {
  const close = useStore((s) => s.closeOverlay)
  const rows = [
    ['Avancer / reculer', 'Z S · W S · ↑ ↓'],
    ['Pas de côté', 'Q D · A D'],
    ['Tourner', '← → · glisser la souris'],
    ['Courir', 'Maj (⇧)'],
    ['Viser librement', 'L (verrouiller la souris), Échap pour sortir'],
    ['Agir (prendre, payer, parler, ouvrir)', 'E · Entrée · Espace · clic'],
    ['Retirer un article du caddie 3D', 'viser l’article dans le panier + E'],
    ['Fiche produit (avis, comparateur)', 'I'],
    ['Vue première / troisième personne', 'V'],
    ['Aller à… (téléportation, itinéraire)', 'T · G pour arrêter le guidage'],
    ['Appli Carrefour (fidélité, Scan & Go…)', 'J'],
    ['Espace Direction (tableaux de bord)', 'B'],
    ['Ouvrir le caddie', 'C'],
    ['Liste des produits', 'F'],
    ['Plan du magasin', 'M'],
    ['Statistiques de rendu', 'P'],
  ]
  return (
    <Sheet title="Commandes & accessibilité" onClose={close}>
      <dl className="divide-y divide-slate-100">
        {rows.map(([a, b]) => (
          <div key={a} className="flex justify-between gap-4 py-2.5 text-sm">
            <dt className="text-slate-600">{a}</dt>
            <dd className="text-right font-semibold text-slate-900">{b}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 space-y-2 rounded-xl bg-crf-sky p-4 text-sm text-slate-700">
        <p>
          <strong>Sur mobile :</strong> le joystick (gauche) déplace le caddie, glissez à droite pour regarder, touchez « Ajouter » pour prendre l’article visé.
        </p>
        <p>
          <strong>Sans 3D :</strong> la liste des produits (bouton Menu) permet de faire toutes ses courses au clavier ou au lecteur d’écran.
        </p>
        <p>
          Pour payer, approchez-vous d’une caisse automatique à l’entrée, ou ouvrez le caddie et choisissez « Passer en caisse ».
        </p>
      </div>
    </Sheet>
  )
}
