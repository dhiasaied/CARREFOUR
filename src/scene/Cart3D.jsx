import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PRODUCTS_BY_ID } from '../data/catalog'
import { cellRect } from '../world/labels'
import { SHAPES } from '../world/layout'
import { input, useStore } from '../state/useStore'
import { makeInstanced, disposeInstanced, pickables } from '../world/instancing'
import { buildOrder, eur } from '../utils/money'
import { drawCarrefourMark } from '../world/labels'

const UP = new THREE.Vector3(0, 1, 0)

// Basket geometry (cart space, forward = -Z)
const TOP = { y: 1.0, zb: -0.42, zf: -1.28, hw: 0.29 }
const BOT = { y: 0.5, zb: -0.52, zf: -1.18, hw: 0.24 }
const lerp = (a, b, t) => a + (b - a) * t

function wireSegments() {
  const segs = [] // [ax,ay,az,bx,by,bz,r]
  const seg = (a, b, r) => segs.push([...a, ...b, r])
  const top = (sx, t) => [sx * TOP.hw, TOP.y, lerp(TOP.zb, TOP.zf, t)]
  const bot = (sx, t) => [sx * BOT.hw, BOT.y, lerp(BOT.zb, BOT.zf, t)]
  const mix = (a, b, h) => a.map((v, i) => lerp(v, b[i], h))
  const F = 0.0085
  const Wr = 0.0032
  // rims and corner posts
  for (const [rimFn, r] of [[top, F], [bot, 0.007]]) {
    seg(rimFn(-1, 0), rimFn(-1, 1), r)
    seg(rimFn(1, 0), rimFn(1, 1), r)
    seg(rimFn(-1, 0), rimFn(1, 0), r)
    seg(rimFn(-1, 1), rimFn(1, 1), r)
  }
  for (const sx of [-1, 1]) for (const t of [0, 1]) seg(bot(sx, t), top(sx, t), F)
  // side walls
  for (const sx of [-1, 1]) {
    for (let i = 1; i < 18; i++) seg(bot(sx, i / 18), top(sx, i / 18), Wr)
    for (const h of [0.25, 0.5, 0.75]) seg(mix(bot(sx, 0), top(sx, 0), h), mix(bot(sx, 1), top(sx, 1), h), Wr)
  }
  // front and back walls
  for (const t of [0, 1]) {
    const n = 12
    for (let i = 1; i < n; i++) {
      const u = (i / n) * 2 - 1
      seg([u * BOT.hw, BOT.y, lerp(BOT.zb, BOT.zf, t)], [u * TOP.hw, TOP.y, lerp(TOP.zb, TOP.zf, t)], Wr)
    }
    for (const h of [0.33, 0.66]) seg(mix(bot(-1, t), top(-1, t), h), mix(bot(1, t), top(1, t), h), Wr)
  }
  // basket floor grid
  for (let i = 1; i < 8; i++) { const u = (i / 8) * 2 - 1; seg([u * BOT.hw, BOT.y, BOT.zb], [u * BOT.hw, BOT.y, BOT.zf], Wr) }
  for (let i = 1; i < 10; i++) seg(bot(-1, i / 10), bot(1, i / 10), Wr)
  // handle arms
  for (const sx of [-1, 1]) seg(top(sx, 0), [sx * 0.3, 1.05, -0.3], F)
  // chassis and lower tray
  for (const sx of [-1, 1]) {
    seg(bot(sx, 0), [sx * 0.22, 0.1, -0.5], 0.011)
    seg(bot(sx, 1), [sx * 0.2, 0.1, -1.14], 0.011)
    seg([sx * 0.22, 0.1, -0.5], [sx * 0.2, 0.1, -1.14], 0.011)
    seg([sx * 0.21, 0.2, -0.52], [sx * 0.2, 0.2, -1.12], 0.006)
  }
  for (let i = 0; i <= 6; i++) { const z = lerp(-0.52, -1.12, i / 6); seg([-0.21, 0.2, z], [0.21, 0.2, z], 0.004) }
  return segs
}

function tubesData(segs) {
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  const dir = new THREE.Vector3()
  const matrices = new Float32Array(segs.length * 16)
  segs.forEach(([ax, ay, az, bx, by, bz, r], i) => {
    a.set(ax, ay, az)
    b.set(bx, by, bz)
    dir.subVectors(b, a)
    const len = dir.length()
    q.setFromUnitVectors(UP, dir.normalize())
    m.compose(a.add(b).multiplyScalar(0.5), q, new THREE.Vector3(r, len, r))
    m.toArray(matrices, i * 16)
  })
  return { matrices, count: segs.length }
}

const CAPACITY = 36

function slotFor(i) {
  const layer = Math.floor(i / 12)
  const k = i % 12
  return { x: ((k % 3) - 1) * 0.145, z: -0.6 - Math.floor(k / 3) * 0.17, y: BOT.y + 0.005 + layer * 0.16 }
}

export default function Cart3D({ res }) {
  const group = useRef()
  const cart = useStore((s) => s.cart)

  const wires = useMemo(() => {
    const mesh = makeInstanced(res.geometries.tube, res.materials.chrome, tubesData(wireSegments()))
    mesh.frustumCulled = false
    return mesh
  }, [res])

  const items = useMemo(() => {
    const meshes = {}
    for (const s of SHAPES) {
      const mesh = makeInstanced(res.geometries[s], res.productMaterials[s], {
        matrices: new Float32Array(CAPACITY * 16),
        uvRects: new Float32Array(CAPACITY * 4),
        count: CAPACITY,
      })
      mesh.count = 0
      mesh.frustumCulled = false
      meshes[s] = mesh
    }
    const fruit = makeInstanced(res.geometries.fruit, res.materials.fruit, {
      matrices: new Float32Array(CAPACITY * 3 * 16),
      colors: new Float32Array(CAPACITY * 3 * 3),
      count: CAPACITY * 3,
    })
    fruit.count = 0
    fruit.frustumCulled = false
    meshes.fruit = fruit
    // items in the basket are pickable: aim + E/click removes one
    for (const m of Object.values(meshes)) {
      m.userData = { kind: 'cartItem', items: new Array(m.count === 0 ? CAPACITY * 3 : CAPACITY * 3) }
      pickables.add(m)
    }
    return meshes
  }, [res])

  useEffect(() => () => {
    disposeInstanced(wires)
    Object.values(items).forEach(disposeInstanced)
  }, [wires, items])

  // Lay the cart contents out in the basket whenever the cart changes.
  useEffect(() => {
    const list = []
    for (const [id, qty] of Object.entries(cart)) for (let i = 0; i < qty && list.length < CAPACITY; i++) list.push(PRODUCTS_BY_ID[id])
    const counters = Object.fromEntries(Object.keys(items).map((k) => [k, 0]))
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const c = new THREE.Color()
    list.forEach((p, i) => {
      const slot = slotFor(i)
      const yaw = ((i * 37) % 11) / 11 - 0.5
      if (p.shape === 'fruit') {
        const mesh = items.fruit
        c.set(p.fruit.color)
        for (let j = 0; j < 3; j++) {
          const r = p.fruit.r
          const n = counters.fruit++
          mesh.userData.items[n] = p.id
          m.compose(
            new THREE.Vector3(slot.x + (j - 1) * r * 1.9, slot.y + r, slot.z + (j % 2) * r),
            q.setFromEuler(e.set(0, yaw + j, 0.3)),
            new THREE.Vector3(r * (p.fruit.elong > 1 ? p.fruit.elong : 1), r, r),
          )
          mesh.setMatrixAt(n, m)
          mesh.setColorAt(n, c)
        }
        return
      }
      const mesh = items[p.shape]
      const n = counters[p.shape]++
      mesh.userData.items[n] = p.id
      const [w, h, d] = p.dims
      const lie = h > 0.16
      e.set(lie ? -Math.PI / 2 : 0, yaw, 0, 'YXZ')
      // Lying packs pivot at their base: shift so the whole pack stays inside the basket floor.
      const zc = lie ? Math.max(BOT.zf + h / 2 + 0.01, Math.min(BOT.zb - h / 2 - 0.01, slot.z)) + h / 2 : slot.z
      m.compose(new THREE.Vector3(slot.x, slot.y + (lie ? d / 2 : 0), zc), q.setFromEuler(e), new THREE.Vector3(w, h, d))
      mesh.setMatrixAt(n, m)
      mesh.geometry.attributes.aUvRect.array.set(cellRect(p.index), n * 4)
    })
    for (const [k, mesh] of Object.entries(items)) {
      mesh.count = counters[k]
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      if (mesh.geometry.attributes.aUvRect) mesh.geometry.attributes.aUvRect.needsUpdate = true
    }
    for (const mesh of Object.values(items)) mesh.computeBoundingSphere()
  }, [cart, items])

  // Smart cart touchscreen on the handle: live total, Scan & Go, next list item
  const scanGo = useStore((s) => s.scanGo)
  const lists = useStore((s) => s.lists)
  const screen = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 300
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    return { canvas, tex, mat: new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) }
  }, [])
  useEffect(() => {
    const ctx = screen.canvas.getContext('2d')
    const order = buildOrder(cart)
    const g = ctx.createLinearGradient(0, 0, 0, 300)
    g.addColorStop(0, '#0b4ea2'); g.addColorStop(1, '#0b3a7e')
    ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 300)
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 512, 56)
    drawCarrefourMark(ctx, 10, 4, 48)
    ctx.fillStyle = '#0b3a7e'; ctx.font = '900 30px Arial'; ctx.textBaseline = 'middle'; ctx.fillText('Smart Cart', 66, 30)
    ctx.fillStyle = scanGo ? '#00897b' : '#90a4ae'
    ctx.fillRect(360, 12, 140, 34)
    ctx.fillStyle = '#fff'; ctx.font = '800 16px Arial'; ctx.textAlign = 'center'; ctx.fillText(scanGo ? 'SCAN&GO ON' : 'SCAN&GO', 430, 30)
    ctx.textAlign = 'left'; ctx.fillStyle = '#cfe0ff'; ctx.font = '700 24px Arial'
    ctx.fillText(`${order.itemCount} article${order.itemCount > 1 ? 's' : ''}`, 24, 96)
    ctx.fillStyle = '#ffffff'; ctx.font = '900 64px Arial'
    ctx.fillText(eur(order.totalTTC), 24, 158)
    const list = lists[0]
    const next = list?.items.find((id) => !cart[id])
    ctx.fillStyle = '#ffd600'; ctx.font = '700 22px Arial'
    ctx.fillText(next ? `Liste : prochain article → ${PRODUCTS_BY_ID[next]?.name ?? next}` : list ? `Liste « ${list.name} » complète` : 'Aucune liste', 24, 222)
    ctx.fillStyle = '#cfe0ff'; ctx.font = '600 18px Arial'
    ctx.fillText('Visez un article du panier + E pour le retirer', 24, 268)
    screen.tex.needsUpdate = true
  }, [cart, scanGo, lists, screen])

  const sway = useRef({ yaw: 0, t: 0 })
  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const s = sway.current
    // the cart trails the shopper's heading slightly, like a real trolley
    let dy = input.player.yaw - s.yaw
    dy = Math.atan2(Math.sin(dy), Math.cos(dy))
    s.yaw += dy * (1 - Math.exp(-dt * 10))
    s.t += dt * (input.player.speed || 0) * 6
    g.position.set(input.player.x, 0, input.player.z)
    g.rotation.set(0, s.yaw, Math.sin(s.t) * 0.004)
  })

  return (
    <group ref={group}>
      <primitive object={wires} />
      <mesh position={[0, 1.17, -0.37]} rotation-x={-0.55} material={screen.mat}>
        <planeGeometry args={[0.2, 0.117]} />
      </mesh>
      <mesh position={[0, 1.165, -0.375]} rotation-x={-0.55}>
        <boxGeometry args={[0.215, 0.132, 0.012]} />
        <meshStandardMaterial color="#1b1f24" roughness={0.4} />
      </mesh>
      {Object.entries(items).map(([k, mesh]) => (
        <primitive key={k} object={mesh} />
      ))}
      {/* push handle: red Carrefour plastic with a blue grip insert */}
      <mesh position={[0, 1.05, -0.3]} rotation-z={Math.PI / 2} material={res.materials.plasticRed}>
        <cylinderGeometry args={[0.021, 0.021, 0.64, 16]} />
      </mesh>
      <mesh position={[0, 1.05, -0.3]} rotation-z={Math.PI / 2} material={res.materials.plasticBlue}>
        <cylinderGeometry args={[0.023, 0.023, 0.18, 16]} />
      </mesh>
      <mesh position={[0, 0.9, -1.282]} material={res.materials.plasticBlue}>
        <boxGeometry args={[0.24, 0.09, 0.008]} />
      </mesh>
      <mesh position={[0, 0.9, -1.287]} material={res.materials.plasticRed}>
        <boxGeometry args={[0.07, 0.05, 0.004]} />
      </mesh>
      {[[-0.22, -0.5], [0.22, -0.5], [-0.2, -1.14], [0.2, -1.14]].map(([x, z]) => (
        <mesh key={x + ':' + z} position={[x, 0.055, z]} rotation-z={Math.PI / 2} material={res.materials.rubber}>
          <cylinderGeometry args={[0.055, 0.055, 0.035, 16]} />
        </mesh>
      ))}
    </group>
  )
}
