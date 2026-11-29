import { useEffect } from 'react'
import { addAfterEffect, addEffect, useThree } from '@react-three/fiber'

/** Frame profiler: accumulates renderer.info across every pass of a frame (reflections included). */
export const perf = { fps: 0, ms: 0, calls: 0, triangles: 0, geometries: 0, textures: 0, programs: 0, dpr: 1 }

export default function Stats() {
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    gl.info.autoReset = false
    let frames = 0
    let last = performance.now()
    let t0 = 0
    const unsubBefore = addEffect(() => {
      gl.info.reset()
      t0 = performance.now()
    })
    const unsubAfter = addAfterEffect(() => {
      frames++
      const now = performance.now()
      perf.ms = perf.ms * 0.9 + (now - t0) * 0.1
      if (now - last > 500) {
        perf.fps = Math.round((frames * 1000) / (now - last))
        frames = 0
        last = now
        perf.calls = gl.info.render.calls
        perf.triangles = gl.info.render.triangles
        perf.geometries = gl.info.memory.geometries
        perf.textures = gl.info.memory.textures
        perf.programs = gl.info.programs?.length ?? 0
        perf.dpr = gl.getPixelRatio()
      }
    })
    return () => {
      unsubBefore()
      unsubAfter()
      gl.info.autoReset = true
    }
  }, [gl])
  return null
}
