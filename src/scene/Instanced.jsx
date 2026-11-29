import { useEffect, useMemo } from 'react'
import { disposeInstanced, makeInstanced, pickables } from '../world/instancing'

/** Declarative wrapper: one draw call for `data.count` instances. */
export default function Instanced({ geometry, material, data, pick, userData, castShadow = false, layer = 0 }) {
  const mesh = useMemo(() => {
    if (!data || !data.count) return null
    const m = makeInstanced(geometry, material, data)
    m.castShadow = castShadow
    if (layer) m.layers.set(layer)
    Object.assign(m.userData, userData)
    return m
  }, [geometry, material, data, castShadow, userData, layer])

  useEffect(() => {
    if (!mesh) return
    if (pick) pickables.add(mesh)
    return () => disposeInstanced(mesh)
  }, [mesh, pick])

  return mesh ? <primitive object={mesh} /> : null
}
