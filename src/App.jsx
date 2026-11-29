import { Component, Suspense, lazy } from 'react'

import Experience from './scene/Experience'
import Hud from './ui/Hud'
import TouchControls from './ui/TouchControls'
import { CartDrawer, HelpSheet, ProductList } from './ui/Panels'
import { useStore } from './state/useStore'

// Heavy panels are code-split and only load when opened.
const CheckoutModal = lazy(() => import('./checkout/CheckoutModal'))
const AppPhone = lazy(() => import('./ui/AppPhone'))
const Dashboard = lazy(() => import('./ui/Dashboard'))
const ManagerApp = lazy(() => import('./ui/manager/ManagerApp'))
const Overlays = {
  service: lazy(() => import('./ui/Overlays').then((m) => ({ default: m.ServicePanel }))),
  product: lazy(() => import('./ui/Overlays').then((m) => ({ default: m.ProductDetail }))),
  teleport: lazy(() => import('./ui/Overlays').then((m) => ({ default: m.Teleport }))),
  weigh: lazy(() => import('./ui/Overlays').then((m) => ({ default: m.WeighDialog }))),
  contest: lazy(() => import('./ui/Overlays').then((m) => ({ default: m.Contest }))),
  elevator: lazy(() => import('./ui/Overlays').then((m) => ({ default: m.Elevator }))),
  settings: lazy(() => import('./ui/Overlays').then((m) => ({ default: m.Settings }))),
}

/** Keeps the UI alive (and explains) if WebGL or the 3D scene fails. */
class SceneBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="fixed inset-0 z-50 grid place-items-center bg-slate-900 p-6 text-center text-white">
        <div className="max-w-md">
          <p className="text-xl font-black">La vue 3D n’a pas pu démarrer.</p>
          <p className="mt-2 text-sm text-white/80">Vérifiez que WebGL est activé, puis rechargez la page. La liste des produits reste utilisable.</p>
          <p className="mt-3 font-mono text-xs text-white/50">{String(this.state.error.message || this.state.error)}</p>
        </div>
      </div>
    )
  }
}
/** A failing panel closes itself with a message instead of taking the whole UI down. */
class OverlayBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidCatch(error) {
    const st = useStore.getState()
    st.closeOverlay()
    st.toast(`Ce panneau a rencontré une erreur : ${error.message}`, 'info')
    this.setState({ error: null })
  }
  render() {
    return this.state.error ? null : this.props.children
  }
}

// Code-split panels are fetched in the background right after start, so they open instantly.
const prefetch = () => [import('./checkout/CheckoutModal'), import('./ui/AppPhone'), import('./ui/Dashboard'), import('./ui/Overlays'), import('./ui/manager/ManagerApp')]
if (typeof window !== 'undefined') (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => prefetch())

export default function App() {
  const overlay = useStore((s) => s.overlay)
  const Lazy = Overlays[overlay]
  return (
    <>
      <a href="#main-actions" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2">
        Aller aux actions
      </a>
      <SceneBoundary>
        <Experience />
      </SceneBoundary>
      <div id="main-actions">
        <Hud />
        {!overlay && <TouchControls />}
      </div>
      {overlay === 'cart' && <CartDrawer />}
      {overlay === 'list' && <ProductList />}
      {overlay === 'help' && <HelpSheet />}
      <OverlayBoundary>
      <Suspense fallback={null}>
        {overlay === 'checkout' && <CheckoutModal />}
        {overlay === 'app' && <AppPhone />}
        {overlay === 'dashboard' && <Dashboard />}
        {overlay === 'manager' && <ManagerApp />}
        {Lazy && <Lazy />}
      </Suspense>
      </OverlayBoundary>
    </>
  )
}
