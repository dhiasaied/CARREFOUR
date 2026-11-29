import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CCTV_FEEDS, EAS_LINES } from '../world/safety'
import { MONITORS, SECURITY_POST } from '../world/services'
import { sim, logEvent } from '../world/sim'
import { PRODUCTS_BY_ID } from '../data/catalog'
import { input, useStore } from '../state/useStore'
import { startSiren, stopSiren } from '../utils/sound'
import { crowdRef } from './People'

const FEED_W = 256
const FEED_H = 144

/** Shared handle so the dashboard can pull live CCTV frames. */
export const cctv = { targets: [], wanted: false, gl: null, buffer: new Uint8Array(FEED_W * FEED_H * 4) }

export function readFeed(i, ctx2d) {
  const rt = cctv.targets[i]
  if (!rt || !cctv.gl) return false
  cctv.gl.readRenderTargetPixels(rt, 0, 0, FEED_W, FEED_H, cctv.buffer)
  const img = ctx2d.createImageData(FEED_W, FEED_H)
  for (let y = 0; y < FEED_H; y++) {
    const src = (FEED_H - 1 - y) * FEED_W * 4
    img.data.set(cctv.buffer.subarray(src, src + FEED_W * 4), y * FEED_W * 4)
  }
  ctx2d.putImageData(img, 0, 0)
  return true
}

export function raiseFireAlarm(source = 'Déclencheur manuel') {
  if (sim.alarm?.type === 'fire') return
  sim.alarm = { type: 'fire', since: performance.now(), text: `Alarme incendie — ${source}. Évacuation en cours.` }
  logEvent('fire', `ALARME INCENDIE : ${source} — évacuation générale`, 'danger')
  if (!useStore.getState().muted) startSiren('fire')
  useStore.getState().bumpAlarm()
}

export function clearAlarm() {
  if (!sim.alarm) return
  logEvent(sim.alarm.type, sim.alarm.type === 'fire' ? 'Fin d’alerte incendie — retour à la normale' : 'Alarme acquittée par la sécurité', 'success')
  sim.alarm = null
  stopSiren()
  useStore.getState().bumpAlarm()
}

export default function Security() {
  const { gl, scene } = useThree()
  const monitorsRef = useRef()

  const feeds = useMemo(() => {
    const list = CCTV_FEEDS.map((f) => {
      const cam = new THREE.PerspectiveCamera(72, FEED_W / FEED_H, 0.1, 70)
      // lens sits just in front of the housing so the camera body is not in its own shot
      const dir = new THREE.Vector3(...f.look).sub(new THREE.Vector3(...f.pos)).normalize()
      cam.position.set(...f.pos).addScaledVector(dir, 0.45)
      cam.lookAt(...f.look)
      cam.layers.enable(1)
      cam.updateMatrixWorld()
      const rt = new THREE.WebGLRenderTarget(FEED_W, FEED_H, { colorSpace: THREE.SRGBColorSpace })
      return { ...f, cam, rt }
    })
    cctv.targets = list.map((f) => f.rt)
    return list
  }, [])

  useEffect(() => {
    cctv.gl = gl
    return () => feeds.forEach((f) => f.rt.dispose())
  }, [gl, feeds])

  const monitorMats = useMemo(() => MONITORS.map((m) => new THREE.MeshBasicMaterial({ map: feeds[m.feed % feeds.length].rt.texture, toneMapped: false })), [feeds])

  const frame = useRef(0)
  const prev = useRef({ x: input.player.x, z: input.player.z })
  const easTimer = useRef(0)

  useFrame((_, dt) => {
    // ---- live CCTV: one feed per few frames, only when someone is watching ----
    const near = Math.hypot(input.player.x - (SECURITY_POST.x0 + SECURITY_POST.x1) / 2, input.player.z - (SECURITY_POST.z0 + SECURITY_POST.z1) / 2) < 16
    if ((near || cctv.wanted) && frame.current++ % 3 === 0) {
      const f = feeds[(frame.current / 3) % feeds.length | 0]
      const mon = monitorsRef.current
      if (mon) mon.visible = false
      const prevTarget = gl.getRenderTarget()
      gl.setRenderTarget(f.rt)
      gl.render(scene, f.cam)
      gl.setRenderTarget(prevTarget)
      if (mon) mon.visible = true
    }

    // ---- EAS gates: tagged, unpaid goods leaving through a gate ----
    const p = input.player
    const st = useStore.getState()
    for (const line of EAS_LINES) {
      const crossed = (prev.current.z - line.z) * (p.z - line.z) < 0 && p.x > line.x0 - 0.3 && p.x < line.x1 + 0.3
      if (!crossed) continue
      const tagged = Object.keys(st.cart).filter((id) => PRODUCTS_BY_ID[id]?.antivol)
      const leaving = line.id === 'facade' ? p.z > line.z : p.z > line.z
      if (leaving && tagged.length && sim.alarm?.type !== 'fire') {
        sim.alarm = { type: 'eas', since: performance.now(), x: p.x, z: p.z, text: `Alarme antivol — ${line.label}`, items: tagged.map((id) => PRODUCTS_BY_ID[id].name) }
        logEvent('eas', `Alarme antivol (${line.label}) : ${tagged.map((id) => PRODUCTS_BY_ID[id].name).join(', ')} non payé(s)`, 'danger')
        if (!st.muted) startSiren('eas')
        easTimer.current = 6
        crowdRef.current?.callGuard(p.x, p.z)
        st.bumpAlarm()
      }
    }
    prev.current = { x: p.x, z: p.z }
    if (sim.alarm?.type === 'eas') {
      easTimer.current -= dt
      if (easTimer.current <= 0) {
        stopSiren()
        if (performance.now() - sim.alarm.since > 12000) clearAlarm()
      }
    }
  })

  return (
    <group ref={monitorsRef}>
      {MONITORS.map((m, i) => (
        <group key={i} position={[m.x, m.y, m.z]} rotation-y={m.ry}>
          <mesh position={[0, 0, -0.03]}>
            <boxGeometry args={[m.w + 0.05, m.h + 0.05, 0.04]} />
            <meshStandardMaterial color="#111418" roughness={0.4} />
          </mesh>
          <mesh material={monitorMats[i]}>
            <planeGeometry args={[m.w, m.h]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
