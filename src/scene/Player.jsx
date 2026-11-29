import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { EYE, SPAWN } from '../world/layout'
import { WORLD } from '../world/building'
import { TURNSTILE } from '../world/safety'
import { zoneAt } from '../world/nav'
import { dyn } from '../world/dynamic'
import { crowdRef } from './People'
import { input, useStore } from '../state/useStore'

const BODY_R = 0.32
const CART_R = 0.42
const CART_AHEAD = 0.78
const WALK = 1.9
const RUN = 3.4
const LOOK_SPEED = 0.0032

const isTyping = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable

/** Push a circle out of every AABB it overlaps (xz plane). */
function resolveCircle(p, r, colliders) {
  for (const [x0, x1, z0, z1] of colliders) {
    const cx = Math.max(x0, Math.min(p.x, x1))
    const cz = Math.max(z0, Math.min(p.z, z1))
    const dx = p.x - cx
    const dz = p.z - cz
    const d2 = dx * dx + dz * dz
    if (d2 < r * r) {
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2)
        p.x += (dx / d) * (r - d)
        p.z += (dz / d) * (r - d)
      } else {
        // centre inside the box: exit along the shallowest axis
        const opts = [[x0 - r - p.x, 0], [x1 + r - p.x, 0], [0, z0 - r - p.z], [0, z1 + r - p.z]]
        opts.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))
        p.x += opts[0][0]
        p.z += opts[0][1]
      }
    }
  }
}

export default function Player({ colliders }) {
  const { camera, gl } = useThree()
  const st = useRef({ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: -0.2, vx: 0, vz: 0, bob: 0, zoneT: 0 })
  const reduceMotion = useRef(typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    camera.rotation.order = 'YXZ'
    const el = gl.domElement
    let down = null
    const store = useStore.getState

    const blocked = () => store().phase !== 'store' || store().overlay

    // Dev-only camera hook for visual QA and profiling from the console.
    if (import.meta.env.DEV) {
      window.__crf = {
        teleport: (x, z, yaw = st.current.yaw, pitch = st.current.pitch) => Object.assign(st.current, { x, z, yaw, pitch, vx: 0, vz: 0 }),
        state: () => ({ ...st.current }),
        store: useStore,
        dyn,
        input,
      }
    }

    const onKeyDown = (e) => {
      if (isTyping(e) || blocked()) return
      input.keys[e.code] = true
      if (['KeyE', 'Enter', 'Space'].includes(e.code)) {
        e.preventDefault()
        input.actionQueued = true
      }
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault()
      if (e.code === 'KeyL') el.requestPointerLock?.()
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) store().setAimMode('center')
    }
    const onKeyUp = (e) => {
      input.keys[e.code] = false
    }
    const onBlur = () => {
      input.keys = {}
    }
    const ndc = (e) => {
      const r = el.getBoundingClientRect()
      input.pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1
      input.pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1
    }
    const onPointerDown = (e) => {
      if (blocked() || e.pointerType === 'touch') return
      down = { x: e.clientX, y: e.clientY, moved: false }
      el.setPointerCapture?.(e.pointerId)
    }
    const onPointerMove = (e) => {
      if (blocked() || e.pointerType === 'touch') return
      if (document.pointerLockElement === el) {
        input.lookDX += e.movementX
        input.lookDY += e.movementY
        return
      }
      if (down) {
        if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) down.moved = true
        if (down.moved) {
          input.lookDX -= e.movementX * 0.9
          input.lookDY -= e.movementY * 0.9
          return
        }
      }
      ndc(e)
      store().setAimMode('mouse')
    }
    const onPointerUp = (e) => {
      if (e.pointerType === 'touch') return
      const click = down && !down.moved
      down = null
      if (blocked()) return
      if (document.pointerLockElement === el || click) {
        if (document.pointerLockElement !== el) ndc(e)
        input.actionQueued = true
      }
    }
    const onLockChange = () => {
      if (document.pointerLockElement === el) store().setAimMode('center')
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    el.addEventListener('pointerdown', onPointerDown)
    el.addEventListener('pointermove', onPointerMove)
    el.addEventListener('pointerup', onPointerUp)
    document.addEventListener('pointerlockchange', onLockChange)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      el.removeEventListener('pointerdown', onPointerDown)
      el.removeEventListener('pointermove', onPointerMove)
      el.removeEventListener('pointerup', onPointerUp)
      document.removeEventListener('pointerlockchange', onLockChange)
    }
  }, [camera, gl])

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const s = st.current
    if (input.teleport) {
      Object.assign(s, { x: input.teleport.x, z: input.teleport.z, yaw: input.teleport.yaw ?? s.yaw, vx: 0, vz: 0, tps: null })
      input.teleport = null
    }
    const k = input.keys
    const active = useStore.getState().phase === 'store' && !useStore.getState().overlay

    // look
    if (active) {
      const turn = (k.ArrowLeft ? 1 : 0) - (k.ArrowRight ? 1 : 0)
      s.yaw += turn * 1.9 * dt
      s.yaw -= input.lookDX * LOOK_SPEED
      s.pitch -= input.lookDY * LOOK_SPEED
      s.pitch = Math.max(-1.15, Math.min(0.75, s.pitch))
    }
    input.lookDX = input.lookDY = 0

    // move (event.code is layout independent: ZQSD on AZERTY == WASD positions)
    let f = 0
    let r = 0
    if (active) {
      f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + input.moveY
      r = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + input.moveX
    }
    const len = Math.hypot(f, r)
    if (len > 1) { f /= len; r /= len }
    const speed = k.ShiftLeft || k.ShiftRight ? RUN : WALK
    const sin = Math.sin(s.yaw)
    const cos = Math.cos(s.yaw)
    const tx = (-sin * f + cos * r) * speed
    const tz = (-cos * f - sin * r) * speed
    const a = 1 - Math.exp(-dt * 7)
    s.vx += (tx - s.vx) * a
    s.vz += (tz - s.vz) * a

    const p = { x: s.x + s.vx * dt, z: s.z + s.vz * dt }
    // two circles: the shopper and the cart in front of them
    for (let it = 0; it < 2; it++) {
      const c = { x: p.x - sin * CART_AHEAD, z: p.z - cos * CART_AHEAD }
      const before = { ...c }
      resolveCircle(c, CART_R, colliders)
      p.x += c.x - before.x
      p.z += c.z - before.z
      resolveCircle(p, BODY_R, colliders)
    }
    // dynamic obstacles: closed doors + people (agents push back like real bodies)
    resolveCircle(p, BODY_R, dyn.colliders)
    const crowd = crowdRef.current
    if (crowd) {
      for (const ag of crowd.agents) {
        if (!ag.alive) continue
        const dx = p.x - ag.x
        const dz = p.z - ag.z
        const d2 = dx * dx + dz * dz
        const rr = ag.role === 'robotStock' ? 0.75 : 0.55
        if (d2 < rr * rr && d2 > 1e-6) {
          const d = Math.sqrt(d2)
          p.x += (dx / d) * (rr - d) * 0.6
          p.z += (dz / d) * (rr - d) * 0.6
        }
      }
    }
    // one-way entrance turnstile: you leave the store through the checkouts
    if (s.z < TURNSTILE.z && p.z >= TURNSTILE.z - 0.35 && p.x > TURNSTILE.x0 && p.x < TURNSTILE.x1) {
      p.z = TURNSTILE.z - 0.36
      if (performance.now() - (s.turnMsg || 0) > 4000) {
        s.turnMsg = performance.now()
        useStore.getState().toast('Portique d’entrée à sens unique — sortez par les caisses', 'info')
      }
    }
    const m = 0.45
    p.x = Math.max(WORLD.x0 + m, Math.min(WORLD.x1 - m, p.x))
    p.z = Math.max(WORLD.z0 + m, Math.min(WORLD.z1 - m, p.z))
    s.vx = (p.x - s.x) / Math.max(dt, 1e-4)
    s.vz = (p.z - s.z) / Math.max(dt, 1e-4)
    s.x = p.x
    s.z = p.z

    const moving = Math.hypot(s.vx, s.vz)
    if (!reduceMotion.current) s.bob += dt * moving * 5.2
    const bob = reduceMotion.current ? 0 : Math.sin(s.bob) * 0.012 * Math.min(1, moving / WALK)

    if (useStore.getState().cameraMode === 'tps') {
      // third person: orbit behind and above the avatar, looking past the cart
      const back = 3.4
      const tx2 = s.x + sin * back
      const tz2 = s.z + cos * back
      const ty = 2.5 - s.pitch * 1.6
      const cam = s.tps || (s.tps = { x: tx2, y: ty, z: tz2 })
      const k2 = 1 - Math.exp(-dt * 8)
      cam.x += (tx2 - cam.x) * k2
      cam.y += (ty - cam.y) * k2
      cam.z += (tz2 - cam.z) * k2
      camera.position.set(cam.x, cam.y, cam.z)
      camera.lookAt(s.x - sin * 1.6, 1.0 + s.pitch * 1.2, s.z - cos * 1.6)
    } else {
      s.tps = null
      camera.position.set(s.x, EYE + bob, s.z)
      camera.rotation.set(s.pitch, s.yaw, 0)
    }
    input.player.x = s.x
    input.player.z = s.z
    input.player.yaw = s.yaw
    input.player.speed = moving

    s.zoneT += dt
    if (s.zoneT > 0.3) {
      s.zoneT = 0
      useStore.getState().setZone(zoneAt(s.x, s.z))
    }
  })
  return null
}
