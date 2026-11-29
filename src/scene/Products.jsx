import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SHAPES, SPAWN } from '../world/layout'
import { buildImpostorAtlas } from '../world/resources'
import { makeInstanced, disposeInstanced, pickables } from '../world/instancing'
import { sim } from '../world/sim'
import Instanced from './Instanced'
import { useStore } from '../state/useStore'

const LOD_DIST = { high: [20, 23], low: [14, 17] }
// Detailed products render on layer 1: the main camera sees it, the floor-reflection
// camera (layer 0 only) does not, which halves the product triangle cost in HD.
export const DETAIL_LAYER = 1
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0)

/** One spatial cell: up to 4 product draw calls + 1 price-tag draw call. */
function Cell({ cell, res, groupRef }) {
  const pickData = useMemo(
    () => Object.fromEntries(SHAPES.map((s) => [s, { kind: 'product', productIdx: cell.shapes[s]?.productIdx }])),
    [cell],
  )
  return (
    <group ref={groupRef}>
      {SHAPES.map((s) =>
        cell.shapes[s] ? (
          <Instanced key={s} geometry={res.geometries[s]} material={res.productMaterials[s]} data={cell.shapes[s]} pick userData={pickData[s]} layer={DETAIL_LAYER} />
        ) : null,
      )}
      <Instanced geometry={res.geometries.plane} material={res.materials.tag} data={cell.tags} layer={DETAIL_LAYER} />
    </group>
  )
}

/**
 * Product streaming + LOD.
 * - Cells mount progressively (nearest to spawn first) so the store is usable immediately.
 * - Far cells are hidden and replaced by one impostor quad per shelf chunk (1 draw call total).
 * - Each cell's InstancedMesh has a tight bounding sphere, so Three's frustum culling skips it off-screen.
 */
export default function Products({ layout, res }) {
  const quality = useStore((s) => s.quality)
  const setLoadProgress = useStore((s) => s.setLoadProgress)

  const order = useMemo(() => {
    const d = (c) => (c.always ? -1 : Math.hypot(c.center[0] - SPAWN.x, c.center[1] - SPAWN.z))
    return [...layout.cells].sort((a, b) => d(a) - d(b))
  }, [layout])

  const [mounted, setMounted] = useState(1)
  const groups = useRef({})
  const near = useRef({})

  const impostors = useMemo(() => buildImpostorAtlas(layout, res), [layout, res])
  const impostorMesh = useMemo(() => {
    const list = layout.chunks.filter((c) => c.impostor && impostors.slots[c.id])
    const matrices = new Float32Array(list.length * 16)
    const uv = new Float32Array(list.length * 4)
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    list.forEach((c, i) => {
      const f = c.face
      const len = (c.m1 - c.m0) * f.moduleW
      const inset = f.depth * 0.45
      m.compose(
        new THREE.Vector3(c.center[0] - f.normal[0] * inset, f.height / 2, c.center[1] - f.normal[1] * inset),
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), f.rotY),
        new THREE.Vector3(len, f.height, 1),
      )
      m.toArray(matrices, i * 16)
      uv.set(impostors.slots[c.id], i * 4)
    })
    const mesh = makeInstanced(res.geometries.plane, impostors.material, { matrices, uvRects: uv, count: list.length })
    mesh.userData.full = matrices.slice()
    mesh.userData.chunkIndex = Object.fromEntries(list.map((c, i) => [c.id, i]))
    return mesh
  }, [layout, res, impostors])

  useEffect(() => () => {
    disposeInstanced(impostorMesh)
    impostors.texture.dispose()
    impostors.material.dispose()
  }, [impostorMesh, impostors])

  // progressive streaming: a couple of cells per frame
  useFrame(() => {
    if (mounted < order.length) {
      const next = Math.min(order.length, mounted + 2)
      setMounted(next)
      setLoadProgress(next / order.length)
    }
  })

  const frame = useRef(0)
  useFrame(({ camera }) => {
    if (frame.current++ % 6) return
    const [inD, outD] = LOD_DIST[quality]
    let dirty = false
    const im = impostorMesh
    for (let i = 0; i < mounted; i++) {
      const cell = order[i]
      const g = groups.current[cell.key]
      if (!g) continue
      const d = cell.always ? 0 : Math.hypot(camera.position.x - cell.center[0], camera.position.z - cell.center[1])
      const wasNear = near.current[cell.key] ?? false
      const isNear = cell.always || (wasNear ? d < outD : d < inD)
      if (isNear === wasNear && near.current[cell.key] !== undefined) continue
      near.current[cell.key] = isNear
      g.visible = isNear
      for (const cid of cell.chunks) {
        const ii = im.userData.chunkIndex[cid]
        if (ii === undefined) continue
        if (isNear) ZERO.toArray(im.instanceMatrix.array, ii * 16)
        else im.instanceMatrix.array.set(im.userData.full.subarray(ii * 16, ii * 16 + 16), ii * 16)
        dirty = true
      }
    }
    if (dirty) im.instanceMatrix.needsUpdate = true
  })

  // Out-of-stock products vanish from the shelves until the robot restocks them.
  const stockSeen = useRef({ v: -1, n: 0, t: 0 })
  useFrame((_, dt) => {
    const s = stockSeen.current
    s.t += dt
    if (s.t < (s.filling ? 0.12 : 0.5)) return
    s.t = 0
    const meshes = [...pickables].filter((m) => m.userData.kind === 'product')
    // freshly restocked products appear facing by facing (shelf filling)
    const now = performance.now()
    const rev = sim.revealing || {}
    let filling = false
    for (const k in rev) if (now - rev[k] < 2400) filling = true
    else delete rev[k]
    if (!filling && !s.filling && sim.ruptureVersion === s.v && meshes.length === s.n) return
    s.filling = filling
    s.v = sim.ruptureVersion
    s.n = meshes.length
    for (const m of meshes) {
      const arr = m.instanceMatrix.array
      if (!m.userData.orig) m.userData.orig = arr.slice()
      const orig = m.userData.orig
      const idx = m.userData.productIdx
      if (!m.userData.rank) {
        const seen = {}
        m.userData.rank = Array.from({ length: m.count }, (_, i) => (seen[idx[i]] = (seen[idx[i]] || 0) + 1) - 1)
        m.userData.total = seen
      }
      const { rank, total } = m.userData
      for (let i = 0; i < m.count; i++) {
        const r = rev[idx[i]]
        const hidden = sim.stock[idx[i]] === 0 || sim.blocked?.has(idx[i]) || (r !== undefined && rank[i] / total[idx[i]] > (now - r) / 2000)
        if (hidden) arr.fill(0, i * 16, i * 16 + 16)
        else arr.set(orig.subarray(i * 16, i * 16 + 16), i * 16)
      }
      m.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <>
      <primitive object={impostorMesh} />
      {order.slice(0, mounted).map((cell) => (
        <Cell key={cell.key} cell={cell} res={res} groupRef={(g) => (groups.current[cell.key] = g)} />
      ))}
    </>
  )
}
