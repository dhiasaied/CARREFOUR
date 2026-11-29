import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { PropBuilder } from '../world/props'
import { buildBuilding } from '../world/building'
import { buildServices } from '../world/services'
import { buildBackOfHouse } from '../world/backOfHouse'
import { buildExterior } from '../world/exterior'
import { buildSafety } from '../world/safety'
import { buildAnimations, buildSeason } from '../world/events'
import { setZones } from '../world/nav'
import { parkRect } from '../world/signage'
import { atlasMaterial } from '../world/resources'
import { pickables } from '../world/instancing'
import Instanced from './Instanced'

/** Build every static part of the hypermarket once. */
export function buildWorld() {
  const P = new PropBuilder()
  buildBuilding(P)
  buildServices(P)
  buildBackOfHouse(P)
  buildSafety(P)
  buildAnimations(P)
  buildExterior(P)
  setZones(P.zones)
  return { P, buckets: P.finish() }
}

const HOTSPOT_MAT = new THREE.MeshBasicMaterial({ visible: false })

export function useWorldMaterials(res) {
  return useMemo(() => {
    const make = (ext) => ({
      matte: new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.02 }),
      satin: new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0.05 }),
      gloss: new THREE.MeshStandardMaterial({ roughness: 0.18, metalness: 0.05, envMapIntensity: 1.2 }),
      metal: new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.9, envMapIntensity: 1.3 }),
      glass: new THREE.MeshStandardMaterial({ roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }),
      emissive: new THREE.MeshBasicMaterial({ toneMapped: false }),
      ext,
    })
    const park = atlasMaterial(THREE.MeshStandardMaterial, { map: res.parkTex, roughness: 0.9 }, 'park')
    return { int: make(false), ext: make(true), park }
  }, [res])
}

export function PropBatch({ buckets, res, mats }) {
  const geoms = res.geometries
  const geomFor = { box: geoms.unitBox, cyl: geoms.cyl, sphere: geoms.sphere, cone: geoms.cone }
  return buckets.map((b) => <Instanced key={`${b.geom}|${b.mat}|${b.ext}`} geometry={geomFor[b.geom]} material={(b.ext ? mats.ext : mats.int)[b.mat]} data={b.data} />)
}

export function Decals({ decals, res, mats }) {
  const data = useMemo(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const e = new THREE.Euler()
    const matrices = new Float32Array(decals.length * 16)
    const uv = new Float32Array(decals.length * 4)
    decals.forEach((d, i) => {
      m.compose(new THREE.Vector3(d.x, 0.014, d.z), q.setFromEuler(e.set(-Math.PI / 2, d.ry, 0, 'YXZ')), new THREE.Vector3(d.w, d.h, 1))
      m.toArray(matrices, i * 16)
      uv.set(parkRect(d.cell), i * 4)
    })
    return { matrices, uvRects: uv, count: decals.length }
  }, [decals])
  return <Instanced geometry={res.geometries.plane} material={mats.park} data={data} />
}

/** Invisible pick volumes for services, doors, lifts, call points… */
export function Hotspots({ hotspots, res }) {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(res.geometries.unitBox, HOTSPOT_MAT, hotspots.length)
    const mm = new THREE.Matrix4()
    hotspots.forEach((h, i) => m.setMatrixAt(i, mm.compose(new THREE.Vector3(h.x, h.y, h.z), new THREE.Quaternion(), new THREE.Vector3(h.sx, h.sy, h.sz))))
    m.computeBoundingSphere()
    m.userData = { kind: 'hotspot', hotspots }
    return m
  }, [hotspots, res])
  useEffect(() => {
    pickables.add(mesh)
    return () => pickables.delete(mesh)
  }, [mesh])
  return <primitive object={mesh} />
}

/** Seasonal decoration set (rebuilt when the theme changes). */
export function Season({ theme, res, mats, onSigns }) {
  const built = useMemo(() => {
    const P = new PropBuilder()
    buildSeason(P, theme)
    return { buckets: P.finish(), signs: P.signs, snow: !!P.snow }
  }, [theme])
  useEffect(() => {
    onSigns?.(built.signs, built.snow)
  }, [built, onSigns])
  return <PropBatch buckets={built.buckets} res={res} mats={mats} />
}
