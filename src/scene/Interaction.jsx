import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { PRODUCTS, PRODUCTS_BY_ID } from '../data/catalog'
import { input, useStore } from '../state/useStore'
import { isShown, pickables } from '../world/instancing'
import { dyn } from '../world/dynamic'
import { sim, logEvent } from '../world/sim'
import { beep } from '../utils/sound'
import { eur } from '../utils/money'
import { crowdRef, ROLE_LABEL } from './People'
import { raiseFireAlarm } from './Security'
import { priceInfo } from '../biz/pricing'
import { sfx } from '../audio/engine'

const REACH = 3.4
const CENTER = new THREE.Vector2(0, 0)

/** What happens when the shopper activates something (E, click, tap). */
export function activate(t) {
  const st = useStore.getState()
  switch (t.kind) {
    case 'kiosk':
      if (sim.kiosksDown?.has(t.number)) return st.toast(`Caisse automatique n° ${t.number} hors service — un technicien intervient`, 'alert')
      st.openOverlay('checkout', { kiosk: t.number, checkoutLabel: `Caisse automatique n° ${t.number}`, checkoutMode: 'kiosk' })
      return
    case 'product': {
      const p = PRODUCTS[t.idx]
      if (sim.blocked?.has(t.idx)) return st.toast(`${p.name} : produit rappelé, retiré de la vente`, 'alert')
      const price = priceInfo(p).price
      if (p.unit === 'kg') return st.openOverlay('weigh', { productId: p.id })
      st.add(p.id)
      if (!st.muted) beep(st.scanGo ? 2200 : 1760)
      sfx('scan')
      st.toast(`${st.scanGo ? 'Scanné (Scan & Go)' : 'Ajouté au caddie'} : ${p.name} — ${eur(price)}`, 'success')
      return
    }
    case 'cartItem': {
      const q = st.cart[t.id] || 0
      const p = PRODUCTS_BY_ID[t.id]
      st.setQty(t.id, p.unit === 'kg' ? 0 : q - 1)
      st.toast(`Retiré du caddie : ${p.name}`, 'info')
      return
    }
    case 'agent': {
      const a = crowdRef.current?.agents[t.agentId]
      if (!a) return
      crowdRef.current.talkTo(a, input.player)
      if (a.role.startsWith('robot')) return st.toast(`${ROLE_LABEL[a.role]} — ${a.role === 'robotStock' ? 'réassort automatique des ruptures' : a.role === 'robotScan' ? 'scan des rayons et détection des ruptures' : 'nettoyage autonome des sols'}`, 'info')
      if (a.role === 'shopper' || a.role === 'child' || a.role === 'kid') return st.toast('« Bonjour ! Bonnes courses ! »', 'info')
      st.openOverlay('app', { appTab: 'assistant', assistantSeed: `${ROLE_LABEL[a.role]} : Bonjour, je peux vous aider ? Que cherchez-vous ?` })
      return
    }
    case 'hotspot': {
      const h = t.h
      switch (h.kind) {
        case 'service':
          st.openOverlay('service', { serviceId: h.id })
          return
        case 'lane':
          if (!sim.lanesOpen[h.id - 9]) return st.toast(`Caisse n° ${h.id} fermée — elle ouvrira automatiquement si l’affluence augmente`, 'info')
          st.openOverlay('checkout', { kiosk: h.id, checkoutLabel: `Caisse n° ${h.id} · hôtesse`, checkoutMode: 'lane' })
          return
        case 'borne':
          st.openOverlay('app', { appTab: 'search' })
          return
        case 'door':
          dyn.emergencyOpen[h.id] = performance.now()
          sim.alarm = { type: 'exit', since: performance.now(), text: 'Issue de secours ouverte' }
          logEvent('exit', `Ouverture d’une issue de secours (${h.id})`, 'warn')
          if (!st.muted) beep(900, 600, 'sawtooth', 0.05)
          st.bumpAlarm()
          st.toast('Issue de secours ouverte — alarme de porte déclenchée au poste de sécurité', 'info')
          setTimeout(() => {
            if (sim.alarm?.type === 'exit') { sim.alarm = null; useStore.getState().bumpAlarm() }
          }, 6000)
          return
        case 'badge':
          st.toast('Badge accepté (démo) — accès réservé au personnel', 'success')
          return
        case 'firepoint':
          raiseFireAlarm('Déclencheur manuel actionné')
          return
        case 'elevator':
          if (h.id === 'freight') return st.toast('Monte-charge appelé — réservé aux marchandises et au personnel', 'info')
          st.openOverlay('elevator')
          return
        case 'escalator':
          st.teleport({ x: -27, z: 41.6, yaw: 0, label: 'Parking −1 (sortie piétons)' })
          return
        case 'dashboard':
          st.openOverlay('dashboard', { dashTab: h.id === 'stocks' ? 'stock' : 'security' })
          return
        case 'tasting':
          if (!st.coupons.won.includes('degustation')) {
            st.winCoupon('degustation')
            st.toast('Dégustation : Comté AOP 18 mois — un bon de −1 € a été ajouté à votre carte !', 'success')
          } else st.toast('Merci d’avoir goûté ! Votre bon de réduction est déjà sur votre carte.', 'info')
          return
        case 'demo':
        case 'kids':
          st.openOverlay('service', { serviceId: h.kind })
          return
        case 'wheel':
          st.openOverlay('contest')
          return
        default:
          return
      }
    }
    default:
  }
}

function describe(hit) {
  const ud = hit.object.userData
  const i = hit.instanceId
  if (ud.kind === 'kiosk') return { kind: 'kiosk', number: ud.numbers[i], key: 'k' + ud.numbers[i] }
  if (ud.kind === 'hotspot') {
    const h = ud.hotspots[i]
    return { kind: 'hotspot', h, key: 'h' + h.kind + h.id }
  }
  if (ud.kind === 'agent') {
    const id = ud.agentIds[i]
    const a = crowdRef.current?.agents[id]
    if (!a?.alive) return null
    return { kind: 'agent', agentId: id, role: a.role, key: 'a' + id }
  }
  if (ud.kind === 'cartItem') {
    const id = ud.items[i]
    return id ? { kind: 'cartItem', id, key: 'c' + id } : null
  }
  const idx = ud.productIdx?.[i]
  if (idx === undefined) return null
  return { kind: 'product', idx, key: 'p' + idx, mesh: hit.object, id: i }
}

/** Reticle / mouse picking (throttled to ~12 Hz). */
export default function Interaction() {
  const { camera } = useThree()
  const raycaster = useMemo(() => {
    const r = new THREE.Raycaster()
    r.far = REACH
    r.layers.enableAll()
    return r
  }, [])
  const highlight = useRef()
  const target = useRef(null)
  const acc = useRef(0)
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), s: new THREE.Matrix4() }), [])
  const edges = useMemo(() => {
    const g = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1))
    g.translate(0, 0.5, 0)
    return g
  }, [])

  if (import.meta.env.DEV) window.__pick = { pickables, raycaster, camera }

  const pick = () => {
    const st = useStore.getState()
    const ndc = st.aimMode === 'mouse' && !document.pointerLockElement ? input.pointer : CENTER
    raycaster.setFromCamera(ndc, camera)
    // third-person camera sits ~3.4 m behind: extend the reach accordingly
    raycaster.far = st.cameraMode === 'tps' ? REACH + 3.6 : REACH
    const list = []
    for (const m of pickables) if (isShown(m)) list.push(m)
    const hits = raycaster.intersectObjects(list, false)
    for (const hit of hits) {
      if (hit.instanceId === undefined) continue
      if (hit.object.userData.kind === 'occluder') return null
      if (hit.object.userData.kind === 'agent' && st.cameraMode === 'tps' && hit.distance < 3) continue
      const d = describe(hit)
      if (d) return d
    }
    return null
  }

  useFrame((_, dt) => {
    const st = useStore.getState()
    if (st.phase !== 'store' || st.overlay) {
      input.actionQueued = false
      if (highlight.current) highlight.current.visible = false
      return
    }
    acc.current += dt
    if (acc.current > 0.08 || input.actionQueued) {
      acc.current = 0
      const t = pick()
      target.current = t
      st.setHovered(t ? { ...t, mesh: undefined } : null)
      const h = highlight.current
      if (h) {
        if (t && t.kind === 'product' && PRODUCTS[t.idx].shape !== 'fruit') {
          t.mesh.getMatrixAt(t.id, tmp.m)
          h.matrix.copy(tmp.m).multiply(tmp.s.makeScale(1.08, 1.04, 1.08))
          h.visible = true
        } else h.visible = false
      }
    }
    if (input.actionQueued) {
      input.actionQueued = false
      if (target.current) activate(target.current)
    }
  })

  return (
    <lineSegments ref={highlight} geometry={edges} matrixAutoUpdate={false} visible={false} renderOrder={10}>
      <lineBasicMaterial color="#ffd400" depthTest={false} transparent toneMapped={false} />
    </lineSegments>
  )
}
