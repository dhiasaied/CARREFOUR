import { useMemo } from 'react'
import { MeshReflectorMaterial } from '@react-three/drei'
import * as THREE from 'three'
import { STORE } from '../world/layout'
import { CEILINGS, FLOORS, HEIGHT } from '../world/building'
import { useStore } from '../state/useStore'

const W = STORE.maxX - STORE.minX
const D = STORE.maxZ - STORE.minZ
const CX = (STORE.maxX + STORE.minX) / 2
const CZ = (STORE.maxZ + STORE.minZ) / 2
const H = STORE.height

function MainFloor({ res }) {
  const quality = useStore((s) => s.quality)
  return (
    <mesh rotation-x={-Math.PI / 2} position={[CX, 0, CZ]} receiveShadow>
      <planeGeometry args={[W, D]} />
      {quality === 'high' ? (
        <MeshReflectorMaterial
          map={res.materials.floorTex}
          resolution={512}
          blur={[500, 200]}
          mixBlur={2}
          mixStrength={0.55}
          mirror={0.22}
          color="#dde1e6"
          depthScale={0.6}
          minDepthThreshold={0.6}
          maxDepthThreshold={1.2}
          roughness={0.22}
          metalness={0.05}
          envMapIntensity={0.9}
        />
      ) : (
        <meshStandardMaterial map={res.materials.floorTex} roughness={0.16} metalness={0.05} envMapIntensity={1.1} />
      )}
    </mesh>
  )
}

/** Floors & ceilings for every hall (walls come from the building prop batch). */
export default function StoreShell({ res }) {
  const floors = useMemo(() => {
    const tex = res.materials.floorTex
    const mk = (rect, color, rough) => {
      const t = tex.clone()
      t.needsUpdate = true
      t.repeat.set((rect[1] - rect[0]) / 2.4, (rect[3] - rect[2]) / 2.4)
      return new THREE.MeshStandardMaterial({ map: t, color, roughness: rough, metalness: 0.05, envMapIntensity: 1 })
    }
    return FLOORS.map((f) => ({
      ...f,
      mat:
        f.kind === 'tile' ? mk(f.rect, '#ffffff', 0.18)
          : f.kind === 'gallery' ? mk(f.rect, '#f3eee6', 0.12)
            : new THREE.MeshStandardMaterial({ color: '#8f969e', roughness: 0.9 }),
    }))
  }, [res])
  const beams = useMemo(() => {
    const out = []
    for (let x = STORE.minX + 2; x < STORE.maxX; x += 6) out.push(x)
    return out
  }, [])
  return (
    <group>
      <MainFloor res={res} />
      {floors.map((f) => (
        <mesh key={f.id} rotation-x={-Math.PI / 2} position={[(f.rect[0] + f.rect[1]) / 2, 0.001, (f.rect[2] + f.rect[3]) / 2]} material={f.mat}>
          <planeGeometry args={[f.rect[1] - f.rect[0], f.rect[3] - f.rect[2]]} />
        </mesh>
      ))}
      {/* Ceilings: dark exposed structure in the sales halls, light in the gallery */}
      <mesh rotation-x={Math.PI / 2} position={[CX, H, CZ]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#4b535e" roughness={0.9} />
      </mesh>
      {CEILINGS.map((c, i) => (
        <mesh key={i} rotation-x={Math.PI / 2} position={[(c.rect[0] + c.rect[1]) / 2, HEIGHT, (c.rect[2] + c.rect[3]) / 2]}>
          <planeGeometry args={[c.rect[1] - c.rect[0], c.rect[3] - c.rect[2]]} />
          <meshStandardMaterial color={c.color} roughness={0.9} />
        </mesh>
      ))}
      {beams.map((x) => (
        <mesh key={x} position={[x, H - 0.25, CZ]}>
          <boxGeometry args={[0.18, 0.5, D]} />
          <meshStandardMaterial color="#5b6470" roughness={0.7} metalness={0.4} />
        </mesh>
      ))}
      {[-7, 7, -33].map((x) => (
        <mesh key={x} position={[x, H - 0.75, x < -19 ? -6.5 : CZ]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.32, 0.32, x < -19 ? 40 : D, 16, 1, true]} />
          <meshStandardMaterial color="#aab2bc" roughness={0.35} metalness={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}
