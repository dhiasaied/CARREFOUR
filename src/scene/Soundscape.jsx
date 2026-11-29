// Feeds the procedural soundscape with what the shopper would hear: crowd
// density nearby, trolley speed, weather, indoor/outdoor, automatic doors, birds.
import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { sim } from '../world/sim'
import { insideBuilding, DOORS_X, FACADE_Z } from '../world/building'
import { input, useStore } from '../state/useStore'
import { useBiz } from '../biz/store'
import { setEnabled, setVolume, sfx, startAudio, updateMix } from '../audio/engine'
import { crowdRef } from './People'

export default function Soundscape() {
  useEffect(() => {
    const start = () => startAudio()
    window.addEventListener('pointerdown', start)
    window.addEventListener('keydown', start)
    const apply = () => {
      const s = useBiz.getState().settings
      for (const k of ['music', 'ambience', 'announcements', 'sfx']) setVolume(k, s[k])
    }
    apply()
    const un1 = useBiz.subscribe(apply)
    setEnabled(!useStore.getState().muted)
    const un2 = useStore.subscribe((s, p) => s.muted !== p.muted && setEnabled(!s.muted))
    return () => {
      window.removeEventListener('pointerdown', start)
      window.removeEventListener('keydown', start)
      un1()
      un2()
    }
  }, [])

  const t = useRef(0)
  const last = useRef({ x: input.player.x, z: input.player.z, nearDoor: false, bird: 3 })
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    t.current += dt
    const L = last.current
    if (t.current < 0.25) return
    const px = input.player.x
    const pz = input.player.z
    const speed = Math.hypot(px - L.x, pz - L.z) / t.current
    L.x = px
    L.z = pz
    const inside = !!insideBuilding(px, pz)
    const crowd = crowdRef.current?.near?.(px, pz, 12).n ?? 0
    const W = sim.weather || { rain: 0, wind: 0 }
    updateMix({ inside, crowd, speed, rain: W.rain, wind: W.wind, open: sim.time >= 8.5 && sim.time < 21 })
    // automatic doors swoosh when the shopper walks up to them
    const nearDoor = px > DOORS_X[0] - 0.5 && px < DOORS_X[1] + 0.5 && Math.abs(pz - FACADE_Z) < 2.6
    if (nearDoor && !L.nearDoor) sfx('door')
    L.nearDoor = nearDoor
    // birdsong outdoors on dry days
    L.bird -= t.current
    if (L.bird <= 0) {
      L.bird = 2 + Math.random() * 6
      if (!inside && W.rain < 0.1 && sim.time > 6 && sim.time < 20.5) {
        sfx('bird')
        if (Math.random() < 0.5) setTimeout(() => sfx('bird', 0.7), 220)
      }
    }
    t.current = 0
  })
  return null
}
