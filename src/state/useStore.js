import { create } from 'zustand'
import { PRODUCTS_BY_ID } from '../data/catalog'
import { sim, takeStock } from '../world/sim'
import { route } from '../world/nav'
import { dyn } from '../world/dynamic'

const CART_KEY = 'crf3d.cart'
const PROFILE_KEY = 'crf3d.profile'

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable — state stays in memory */
  }
}

function loadCart() {
  const parsed = read(CART_KEY, {})
  return Object.fromEntries(Object.entries(parsed).filter(([id, q]) => PRODUCTS_BY_ID[id] && q > 0))
}

const DEFAULT_PROFILE = {
  card: '2' + String(Math.floor(1e11 + Math.random() * 9e11)),
  member: 'Client Carrefour',
  points: 120,
  cagnotte: 3.5,
  coupons: { active: [], used: [], won: [] },
  lists: [{ id: 'l1', name: 'Courses de la semaine', items: ['lait', 'pain', 'pommes', 'spaghetti', 'eau'].filter((x) => PRODUCTS_BY_ID[x]) }],
  history: [],
  reviews: {},
  favorites: [],
  cameraMode: 'fps',
  season: 'auto',
  scanGo: false,
}

function initialQuality() {
  const mobile = typeof navigator !== 'undefined' && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)
  return mobile ? 'low' : 'high'
}

let toastId = 0

export const useStore = create((set, get) => {
  const profile = read(PROFILE_KEY, DEFAULT_PROFILE)
  const persist = () => {
    const s = get()
    write(PROFILE_KEY, { card: s.card, member: s.member, points: s.points, cagnotte: s.cagnotte, coupons: s.coupons, lists: s.lists, history: s.history, reviews: s.reviews, favorites: s.favorites, cameraMode: s.cameraMode, season: s.season, scanGo: s.scanGo })
  }
  return {
    phase: 'store', // the store opens directly (no intro screen)
    overlay: null, // cart | checkout | list | help | app | dashboard | service | product | teleport | weigh | contest | elevator | settings
    cart: loadCart(),
    hovered: null,
    zone: { label: '', number: null },
    quality: initialQuality(),
    showPerf: false,
    showMap: true,
    muted: false,
    aimMode: 'center',
    loadProgress: 0,
    toasts: [],
    kiosk: null,
    checkoutLabel: null,
    checkoutMode: 'kiosk', // kiosk | lane | scango | drive | clickcollect | livraison
    lastReceipt: null,
    serviceId: null,
    productId: null,
    appTab: 'home',
    dashTab: 'overview',
    assistantSeed: null,
    guide: null, // { label, x, z }
    alarmTick: 0,
    useCagnotte: false,
    ...profile,

    start: () => set({ phase: 'store' }),
    setHovered: (hovered) => {
      const cur = get().hovered
      if (cur?.key === hovered?.key) return
      set({ hovered })
    },
    setZone: (zone) => {
      if (get().zone.label !== zone.label) set({ zone })
    },
    setQuality: (quality) => set({ quality }),
    togglePerf: () => set((s) => ({ showPerf: !s.showPerf })),
    toggleMap: () => set((s) => ({ showMap: !s.showMap })),
    toggleMute: () => set((s) => ({ muted: !s.muted })),
    toggleCamera: () => {
      set((s) => ({ cameraMode: s.cameraMode === 'fps' ? 'tps' : 'fps' }))
      persist()
    },
    setSeason: (season) => {
      set({ season })
      persist()
    },
    setAimMode: (aimMode) => get().aimMode !== aimMode && set({ aimMode }),
    setLoadProgress: (loadProgress) => set({ loadProgress }),
    bumpAlarm: () => set((s) => ({ alarmTick: s.alarmTick + 1 })),

    // ---- cart (shelf stock follows: taking an item removes it from the shelf) ----
    add: (id, qty = 1) => {
      const p = PRODUCTS_BY_ID[id]
      if (p && Number.isInteger(qty)) takeStock(p.index, qty)
      const cart = { ...get().cart, [id]: Math.round(((get().cart[id] || 0) + qty) * 1000) / 1000 }
      write(CART_KEY, cart)
      set({ cart })
    },
    setQty: (id, qty) => {
      const prev = get().cart[id] || 0
      const p = PRODUCTS_BY_ID[id]
      if (p && qty < prev && Number.isInteger(prev)) sim.stock[p.index] = Math.min(sim.capacity[p.index], sim.stock[p.index] + Math.ceil(prev - Math.max(0, qty)))
      const cart = { ...get().cart }
      if (qty <= 0) delete cart[id]
      else cart[id] = Math.min(99, Math.round(qty * 1000) / 1000)
      write(CART_KEY, cart)
      set({ cart })
    },
    clearCart: () => {
      write(CART_KEY, {})
      set({ cart: {} })
    },

    openOverlay: (overlay, extra = {}) => {
      if (document.pointerLockElement) document.exitPointerLock?.()
      set({ overlay, ...extra })
    },
    closeOverlay: () => set({ overlay: null }),

    toast: (message, tone = 'info') => {
      const id = ++toastId
      set((s) => ({ toasts: [...s.toasts.slice(-3), { id, message, tone }] }))
      setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2800)
    },
    setReceipt: (lastReceipt) => set({ lastReceipt }),

    // ---- navigation ----
    teleport: (d) => {
      input.teleport = { x: d.x, z: d.z, yaw: d.yaw }
      set({ overlay: null })
      get().toast(`Téléportation : ${d.label}`, 'success')
    },
    guideTo: (d) => {
      dyn.guide = route(input.player.x, input.player.z, d.x, d.z)
      set({ guide: { label: d.label, x: d.x, z: d.z }, overlay: null })
      get().toast(`Itinéraire vers ${d.label} — suivez les flèches jaunes`, 'success')
    },
    clearGuide: () => {
      dyn.guide = null
      set({ guide: null })
    },

    // ---- loyalty, coupons, lists, history, reviews ----
    toggleScanGo: () => {
      set((s) => ({ scanGo: !s.scanGo }))
      persist()
    },
    setUseCagnotte: (useCagnotte) => set({ useCagnotte }),
    activateCoupon: (id) => {
      set((s) => ({ coupons: { ...s.coupons, active: s.coupons.active.includes(id) ? s.coupons.active.filter((x) => x !== id) : [...s.coupons.active, id] } }))
      persist()
    },
    winCoupon: (id) => {
      set((s) => ({ coupons: { ...s.coupons, won: [...new Set([...s.coupons.won, id])], active: [...new Set([...s.coupons.active, id])], used: s.coupons.used.filter((x) => x !== id) } }))
      persist()
    },
    completePurchase: ({ receipt, pointsEarned, cagnotteUsed, couponsUsed }) => {
      set((s) => ({
        points: s.points + pointsEarned,
        cagnotte: Math.round((s.cagnotte - cagnotteUsed + pointsEarned * 0.05) * 100) / 100,
        coupons: { ...s.coupons, active: s.coupons.active.filter((c) => !couponsUsed.includes(c)), used: [...s.coupons.used, ...couponsUsed] },
        history: [receipt, ...s.history].slice(0, 20),
        useCagnotte: false,
      }))
      persist()
    },
    saveList: (list) => {
      set((s) => ({ lists: s.lists.some((l) => l.id === list.id) ? s.lists.map((l) => (l.id === list.id ? list : l)) : [...s.lists, list] }))
      persist()
    },
    deleteList: (id) => {
      set((s) => ({ lists: s.lists.filter((l) => l.id !== id) }))
      persist()
    },
    toggleFavorite: (pid) => {
      set((s) => ({ favorites: (s.favorites || []).includes(pid) ? s.favorites.filter((x) => x !== pid) : [pid, ...(s.favorites || [])] }))
      persist()
    },
    addReview: (pid, review) => {
      set((s) => ({ reviews: { ...s.reviews, [pid]: [review, ...(s.reviews[pid] || [])] } }))
      persist()
    },
  }
})

export const cartCount = (cart) => Object.entries(cart).reduce((a, [id, q]) => a + (PRODUCTS_BY_ID[id]?.unit === 'kg' ? 1 : q), 0)

// Mutable per-frame input shared by DOM controls and the render loop
// (kept outside React to avoid re-rendering on every pointer move).
export const input = {
  keys: {},
  moveX: 0,
  moveY: 0,
  lookDX: 0,
  lookDY: 0,
  pointer: { x: 0, y: 0 },
  player: { x: 0, z: 0, yaw: 0, speed: 0 },
  actionQueued: false,
  teleport: null,
}
