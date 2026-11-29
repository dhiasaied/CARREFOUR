import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createCrowd, MAX_AGENTS } from '../world/agents'
import { pickables } from '../world/instancing'
import { input, useStore } from '../state/useStore'

export const crowdRef = { current: null }

export const ROLE_LABEL = {
  shopper: 'Client', child: 'Enfant', kid: 'Enfant', security: 'Agent de sécurité', patrol: 'Agent de sécurité (ronde)', service: 'Conseiller(ère) service client',
  pharma: 'Pharmacien(ne)', butcher: 'Artisan du rayon frais', chef: 'Chef de cuisine', hostess: 'Animatrice dégustation', animator: 'Animateur enfants',
  supervisor: 'Superviseur caisses automatiques', drive: 'Préparateur Drive', baker: 'Boulanger', office: 'Collaborateur administratif', docker: 'Réceptionnaire',
  manager: 'Responsable de rayon', restocker: 'Employé de mise en rayon', cleaner: 'Agent d’entretien', cashier: 'Hôte(sse) de caisse',
  tech: 'Technicien(ne) de maintenance', waste: 'Agent logistique (déchets & carton)',
  robotClean: 'Robot de nettoyage autonome', robotStock: 'Robot de réapprovisionnement', robotScan: 'Robot d’inventaire (reconnaissance produits)', player: 'Vous',
}

const CAP = MAX_AGENTS + 1
const c = new THREE.Color()

function shadowTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 64
  const ctx = cv.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31)
  g.addColorStop(0, 'rgba(0,0,0,0.45)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(cv)
}

export function wireTexture() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  const ctx = cv.getContext('2d')
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 3
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke()
  }
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(3, 3)
  return t
}

function makeMesh(geometry, material, count, pick) {
  const m = new THREE.InstancedMesh(geometry, material, count)
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3)
  m.frustumCulled = false
  m.count = 0
  if (pick) m.userData = { kind: 'agent', agentIds: new Int16Array(count) }
  return m
}

export default function People({ layout }) {
  const quality = useStore((s) => s.quality)
  const crowd = useMemo(() => createCrowd(layout, { maxShoppers: quality === 'high' ? 46 : 26 }), [layout, quality])
  crowdRef.current = crowd

  const meshes = useMemo(() => {
    const satin = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.02 })
    const skin = new THREE.MeshStandardMaterial({ roughness: 0.55 })
    const metal = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.8 })
    const glow = new THREE.MeshBasicMaterial({ toneMapped: false })
    const wire = new THREE.MeshStandardMaterial({ map: wireTexture(), alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.85, roughness: 0.3, color: '#cfd6de' })
    const shadow = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, color: '#000000' })
    const torsoGeo = new THREE.CylinderGeometry(0.17, 0.135, 0.58, 10)
    const hairGeo = new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56)
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    return {
      torso: makeMesh(torsoGeo, satin, CAP, true),
      box: makeMesh(new THREE.BoxGeometry(1, 1, 1), satin, CAP * 16),
      skin: makeMesh(new THREE.SphereGeometry(1, 14, 10), skin, CAP * 4),
      cyl: makeMesh(new THREE.CylinderGeometry(1, 1, 1, 12), satin, CAP * 4),
      hair: makeMesh(hairGeo, satin, CAP),
      metal: makeMesh(new THREE.BoxGeometry(1, 1, 1), metal, CAP * 2),
      wire: makeMesh(new THREE.BoxGeometry(1, 1, 1), wire, CAP * 2),
      glow: makeMesh(new THREE.BoxGeometry(1, 1, 1), glow, CAP * 3),
      shadow: makeMesh(plane, shadow, CAP),
    }
  }, [])

  useEffect(() => {
    pickables.add(meshes.torso)
    return () => pickables.delete(meshes.torso)
  }, [meshes])

  // scratch math
  const S = useRef(null)
  if (!S.current) {
    S.current = {
      root: new THREE.Matrix4(), a: new THREE.Matrix4(), b: new THREE.Matrix4(), q: new THREE.Quaternion(), v: new THREE.Vector3(), s: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0),
      player: { alive: true, id: -1, role: 'player', x: 0, z: 0, yaw: 0, phase: 0, anim: 'idle', prop: 'none', look: { scale: 1, skin: '#e0ac69', hair: '#2b1d14', shirt: '#0b4ea2', pants: '#1f3a5f', band: null, female: false } },
    }
  }

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const st = useStore.getState()
    crowd.update(st.overlay === 'checkout' ? dt * 0.5 : dt, input.player)
    const W = S.current
    const counts = { torso: 0, box: 0, skin: 0, cyl: 0, hair: 0, metal: 0, wire: 0, glow: 0, shadow: 0 }
    const camPos = state.camera.position

    const put = (key, m, color) => {
      const mesh = meshes[key]
      const i = counts[key]++
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, c.set(color))
      return i
    }
    const local = (x, y, z, rx, sx, sy, sz, pivot = 0, ry = 0, rz = 0) => {
      W.a.makeTranslation(x, y, z)
      if (ry) W.a.multiply(W.b.makeRotationY(ry))
      if (rx) W.a.multiply(W.b.makeRotationX(rx))
      if (rz) W.a.multiply(W.b.makeRotationZ(rz))
      if (pivot) W.a.multiply(W.b.makeTranslation(0, pivot, 0))
      W.a.multiply(W.b.makeScale(sx, sy, sz))
      return W.a.premultiply(W.root)
    }

    const drawRobot = (a) => {
      W.root.compose(W.v.set(a.x, 0, a.z), W.q.setFromAxisAngle(W.up, a.yaw), W.s.set(1, 1, 1))
      if (a.role === 'robotClean') {
        put('cyl', local(0, 0.07, 0, 0, 0.32, 0.12, 0.32), '#f4f6f9')
        put('glow', local(0, 0.135, 0, 0, 0.5, 0.012, 0.5), '#29b6f6')
        put('box', local(0, 0.15, -0.18, 0, 0.18, 0.03, 0.08), '#263238')
      } else if (a.role === 'robotStock') {
        put('box', local(0, 0.25, 0, 0, 0.62, 0.4, 0.85), '#f4f6f9')
        put('box', local(0, 1.0, 0.3, 0, 0.14, 1.2, 0.14), '#cfd6de')
        put('glow', local(0, 1.55, 0.22, 0, 0.36, 0.22, 0.02), '#1a5bb5')
        for (let k = 0; k < 3; k++) put('box', local(0, 0.55 + k * 0.32, -0.08, 0, 0.5, 0.03, 0.6), '#9aa5b1')
        if (a.task) put('box', local(0, 0.78, -0.08, 0, 0.42, 0.2, 0.5), '#c8a27a')
        put('glow', local(0, 0.08, -0.43, 0, 0.5, 0.04, 0.01), '#20c05c')
      } else {
        put('cyl', local(0, 0.18, 0, 0, 0.3, 0.36, 0.3), '#f4f6f9')
        put('cyl', local(0, 1.1, 0, 0, 0.05, 1.5, 0.05), '#cfd6de')
        for (const y of [0.7, 1.15, 1.6]) put('glow', local(0, y, -0.06, 0, 0.12, 0.06, 0.04), '#29b6f6')
        put('skin', local(0, 1.9, 0, 0, 0.11, 0.11, 0.11), '#e3f2fd')
      }
      put('shadow', local(0, 0.012, 0, 0, 0.9, 1, 0.9), '#000000')
    }

    const drawPerson = (a) => {
      const L = a.look
      const s = L.scale
      const sitting = a.sit || a.anim === 'sit'
      const t = a.phase
      let legL = 0
      let legR = 0
      let armL = 0.05
      let armR = 0.05
      let armLz = 0.08
      let armRz = -0.08
      let head = 0
      let lean = L.elderly ? 0.12 : 0
      let bounce = 0
      const walkRate = 7.5 * ((a.speed || 1.1) / 1.15)
      switch (a.anim) {
        case 'walk': {
          const w = Math.sin(t * walkRate)
          legL = w * 0.5
          legR = -w * 0.5
          armL = -w * 0.4
          armR = w * 0.4
          bounce = Math.abs(Math.cos(t * walkRate)) * 0.025
          break
        }
        case 'push': {
          const w = Math.sin(t * walkRate)
          legL = w * 0.45
          legR = -w * 0.45
          armL = armR = -1.15
          armLz = 0.18
          armRz = -0.18
          lean = 0.12
          bounce = Math.abs(Math.cos(t * walkRate)) * 0.02
          break
        }
        case 'pick':
          armR = -1.5 + Math.sin(t * 2.2) * 0.25
          armL = -0.2
          head = -0.12
          break
        case 'talk':
        case 'talkIdle':
          armR = -0.55 + Math.sin(t * 3.1) * 0.35
          armL = -0.25 + Math.sin(t * 2.3 + 1) * 0.2
          head = Math.sin(t * 2.0) * 0.08
          break
        case 'pay':
          armR = -1.0
          armL = -0.3
          break
        case 'cook':
          armR = -1.0 + Math.sin(t * 5) * 0.2
          armL = -0.9
          armRz = -0.25 + Math.sin(t * 5) * 0.15
          head = -0.25
          break
        case 'cheer':
          armL = -2.7 + Math.sin(t * 6) * 0.3
          armR = -2.7 - Math.sin(t * 6) * 0.3
          bounce = Math.abs(Math.sin(t * 6)) * 0.06
          break
        case 'dance':
          armL = -2.4 + Math.sin(t * 7) * 0.5
          armR = -0.6 + Math.cos(t * 7) * 0.6
          legL = Math.sin(t * 7) * 0.3
          legR = -legL
          bounce = Math.abs(Math.sin(t * 7)) * 0.08
          break
        case 'guard':
          armL = armR = 0.25
          armLz = 0.25
          armRz = -0.25
          break
        case 'inspect':
          armL = armR = -0.9
          head = -0.35
          break
        case 'restock':
          armL = armR = -1.25 + Math.sin(t * 2.6) * 0.3
          break
        case 'carry':
          armL = armR = -1.05
          break
        case 'shrug':
          armL = -0.35
          armR = -0.35
          armLz = 0.9
          armRz = -0.9
          head = Math.sin(t * 3) * 0.12
          break
        case 'impatient':
          armL = armR = 0.15
          legL = Math.max(0, Math.sin(t * 6)) * 0.25
          head = Math.sin(t * 1.5) * 0.15
          break
        case 'look':
          head = -0.05
          armL = armR = 0.05
          break
        case 'work':
          armL = armR = -1.4 + Math.sin(t * 4) * 0.25
          head = -0.3
          break
        case 'mop':
          armL = -0.9 + Math.sin(t * 3) * 0.3
          armR = -0.7 + Math.sin(t * 3) * 0.3
          armLz = Math.sin(t * 3) * 0.3
          lean = 0.15
          break
        default:
          armL = 0.04 + Math.sin(t * 1.3) * 0.03
          armR = 0.04 - Math.sin(t * 1.3) * 0.03
      }
      if (sitting) {
        legL = legR = -1.45
        if (a.role === 'cashier') {
          armR = -1.05 + Math.sin(t * 4) * 0.25
          armRz = -0.3 + Math.sin(t * 4) * 0.25
          armL = -0.7
        }
      }
      const baseY = (sitting ? -0.42 * s : 0) + bounce
      W.root.compose(W.v.set(a.x, baseY, a.z), W.q.setFromAxisAngle(W.up, a.yaw), W.s.set(s, s, s))
      const hipY = 0.9
      // legs + shoes
      for (const [side, ang] of [[-1, legL], [1, legR]]) {
        put('box', local(side * 0.085, hipY, 0, ang, 0.13, 0.86, 0.14, -0.43), L.pants)
        W.a.makeTranslation(side * 0.085, hipY, 0).multiply(W.b.makeRotationX(ang)).multiply(W.b.makeTranslation(0, -0.86, -0.04)).multiply(W.b.makeScale(0.12, 0.08, 0.24))
        put('box', W.a.premultiply(W.root), '#1d1f22')
      }
      // torso (leaning)
      const ti = put('torso', local(0, 1.2, 0, lean, L.female ? 0.92 : 1, 1, 0.82), L.shirt)
      meshes.torso.userData.agentIds[ti] = a.id
      if (L.band) put('box', local(0, 1.33, -Math.sin(lean) * 0.13, lean, 0.33, 0.06, 0.27), L.band)
      // arms + hands
      for (const [side, ang, rz] of [[-1, armL, armLz], [1, armR, armRz]]) {
        put('box', local(side * 0.215, 1.46, -Math.sin(lean) * 0.25, ang + lean, 0.095, 0.6, 0.1, -0.3, 0, rz), L.shirt)
        W.a.makeTranslation(side * 0.215, 1.46, -Math.sin(lean) * 0.25).multiply(W.b.makeRotationX(ang + lean)).multiply(W.b.makeRotationZ(rz)).multiply(W.b.makeTranslation(0, -0.63, 0)).multiply(W.b.makeScale(0.05, 0.06, 0.05))
        put('skin', W.a.premultiply(W.root), L.skin)
      }
      // head, hair, hat
      const hz = -Math.sin(lean) * 0.4
      put('skin', local(0, 1.64, hz, head, 0.11, 0.125, 0.115), L.skin)
      put('hair', local(0, 1.665, hz + 0.005, head - 0.1, 1, 1, 1), L.hair)
      if (L.longHair) put('box', local(0, 1.52, hz + 0.08, 0, 0.21, 0.3, 0.07), L.hair)
      if (L.hat === 'cap') {
        put('cyl', local(0, 1.75, hz, 0, 0.125, 0.05, 0.125), L.shirt === '#1c1c1c' ? '#111111' : L.band || '#0b4ea2')
        put('box', local(0, 1.73, hz - 0.13, 0, 0.18, 0.015, 0.12), '#111111')
      } else if (L.hat === 'toque') put('cyl', local(0, 1.86, hz, 0, 0.11, 0.22, 0.11), '#ffffff')
      // props
      switch (a.prop) {
        case 'cart':
          put('wire', local(0, 0.72, -0.85, 0, 0.5, 0.42, 0.78), '#cfd6de')
          put('metal', local(0, 0.18, -0.85, 0, 0.42, 0.04, 0.7), '#9aa5b1')
          put('cyl', local(0, 1.02, -0.38, 0, 0.022, 0.52, 0.022, 0, 0, Math.PI / 2), '#e30613')
          break
        case 'basket':
          put('box', local(0.27, 0.78, -0.05, 0, 0.36, 0.2, 0.25), '#e30613')
          break
        case 'bags':
          put('box', local(0.27, 0.66, 0, 0, 0.26, 0.3, 0.12), '#f5f5f5')
          put('box', local(-0.27, 0.66, 0, 0, 0.26, 0.3, 0.12), '#0b4ea2')
          break
        case 'tablet':
          put('box', local(0, 1.18, -0.33, -0.6, 0.2, 0.27, 0.015), '#111111')
          break
        case 'trolley':
          put('box', local(0, 0.45, -0.75, 0, 0.5, 0.7, 0.75), '#fbc02d')
          put('cyl', local(0.15, 1.05, -0.95, 0.15, 0.015, 1.3, 0.015), '#9aa5b1')
          break
        case 'cage':
          put('wire', local(0, 0.85, -0.85, 0, 0.7, 1.5, 0.75), '#b0bec5')
          put('box', local(0, 0.5, -0.85, 0, 0.6, 0.6, 0.6), '#c8a27a')
          break
        default:
          break
      }
      if (a.anim === 'carry') put('box', local(0, 1.1, -0.38, 0, 0.45, 0.3, 0.35), '#c8a27a')
      put('shadow', local(0, 0.012 - baseY / s, 0, 0, 0.75, 1, 0.75), '#000000')
    }

    for (const a of crowd.agents) {
      if (!a.alive) continue
      const far = Math.hypot(a.x - camPos.x, a.z - camPos.z)
      if (far > 75) continue
      if (a.role.startsWith('robot')) drawRobot(a)
      else drawPerson(a)
    }
    // the shopper's own avatar (third-person view)
    if (st.cameraMode === 'tps') {
      const p = W.player
      p.x = input.player.x
      p.z = input.player.z
      p.yaw = input.player.yaw
      p.phase += dt
      p.speed = Math.max(0.6, input.player.speed || 0)
      p.anim = (input.player.speed || 0) > 0.2 ? 'push' : 'idle'
      if (p.anim === 'idle') { p.anim = 'push'; p.phase = 0 }
      p.look = st.avatar || p.look
      drawPerson(p)
    }
    for (const [k, mesh] of Object.entries(meshes)) {
      mesh.count = counts[k]
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    meshes.torso.computeBoundingSphere()
  })

  return (
    <>
      {Object.entries(meshes).map(([k, m]) => (
        <primitive key={k} object={m} />
      ))}
    </>
  )
}
