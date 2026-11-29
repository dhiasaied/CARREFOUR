// Shared GPU resources: atlas textures, atlas-aware materials and unit
// geometries. Everything is created once and reused by every instanced mesh.
import * as THREE from 'three'
import { DEPARTMENTS, PRODUCTS } from '../data/catalog'
import { ATLAS_GRID, CELL, buildFloorTexture, buildKioskScreen, buildProductAtlas, buildTagAtlas } from './labels'
import { buildAdAtlas, buildParkingAtlas, buildSignAtlas } from './signage'
import { STYLES } from './layout'

/**
 * Patch a built-in material so each instance reads its own sub-rectangle of a
 * texture atlas via the per-instance `aUvRect` attribute (offset.xy, scale.zw).
 */
export function atlasMaterial(Base, params, key) {
  const m = new Base(params)
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aUvRect;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
#ifdef USE_MAP
  vMapUv = vMapUv * aUvRect.zw + aUvRect.xy;
#endif`,
      )
  }
  m.customProgramCacheKey = () => 'atlas-' + key
  return m
}

/** Geometry that shares the base attributes but can carry its own instanced attributes. */
export function shareGeometry(base) {
  const g = new THREE.BufferGeometry()
  g.index = base.index
  for (const [name, attr] of Object.entries(base.attributes)) g.setAttribute(name, attr)
  g.groups = base.groups
  g.boundingBox = base.boundingBox
  g.boundingSphere = base.boundingSphere
  return g
}

function canvasTexture(canvas, { anisotropy = 8, repeat } = {}) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = anisotropy
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.repeat.set(repeat[0], repeat[1])
  }
  return t
}

// Normalised heights so lathe UV.v equals height (label bands are painted by height).
function latheWithHeightUV(points, segments) {
  const g = new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments)
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i))
  g.rotateY(Math.PI) // seam to the back, label centre (u=0.5) faces +Z
  g.computeVertexNormals()
  return g
}

function boxGeometry() {
  const g = new THREE.BoxGeometry(1, 1, 1)
  g.translate(0, 0.5, 0)
  const uv = g.attributes.uv
  // Face order: +x, -x, +y, -y, +z, -z (4 verts each)
  for (let f = 0; f < 6; f++) {
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v
      const u0 = uv.getX(i)
      const v0 = uv.getY(i)
      if (f < 2) uv.setXY(i, u0 * 0.14, v0) // sides show the label edge
      else if (f < 4) uv.setXY(i, 0.04 + u0 * 0.1, 0.01 + v0 * 0.04) // top/bottom: accent band
    }
  }
  return g
}

function canGeometry() {
  const g = new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 1)
  g.translate(0, 0.5, 0)
  const uv = g.attributes.uv
  const n = g.attributes.normal
  for (let i = 0; i < uv.count; i++) if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, 0.5, 0.02)
  g.rotateY(Math.PI)
  return g
}

let cache = null

export function getResources(gl) {
  if (cache) return cache
  const aniso = Math.min(8, gl?.capabilities?.getMaxAnisotropy?.() || 4)

  const productCanvas = buildProductAtlas()
  const productTex = canvasTexture(productCanvas, { anisotropy: aniso })
  const tagCanvas = buildTagAtlas()
  const tagTex = canvasTexture(tagCanvas, { anisotropy: aniso })
  const signTex = canvasTexture(buildSignAtlas(), { anisotropy: aniso })
  const floorTex = canvasTexture(buildFloorTexture(), { anisotropy: aniso, repeat: [37 / 2.4, 46 / 2.4] })
  const kioskTex = canvasTexture(buildKioskScreen(), { anisotropy: 2 })
  const parkTex = canvasTexture(buildParkingAtlas(), { anisotropy: aniso })
  const adTex = canvasTexture(buildAdAtlas(), { anisotropy: 2 })

  const geometries = {
    box: boxGeometry(),
    bottle: latheWithHeightUV(
      [[0, 0], [0.46, 0], [0.5, 0.025], [0.5, 0.6], [0.47, 0.66], [0.36, 0.75], [0.21, 0.83], [0.16, 0.87], [0.175, 0.885], [0.175, 1], [0, 1]],
      14,
    ),
    can: canGeometry(),
    jar: latheWithHeightUV([[0, 0], [0.47, 0], [0.5, 0.03], [0.5, 0.8], [0.44, 0.835], [0.46, 0.85], [0.46, 1], [0, 1]], 16),
    unitBox: new THREE.BoxGeometry(1, 1, 1),
    plane: new THREE.PlaneGeometry(1, 1),
    fruit: new THREE.IcosahedronGeometry(1, 1),
    tube: new THREE.CylinderGeometry(1, 1, 1, 6, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 14, 1),
    sphere: new THREE.SphereGeometry(1, 14, 10),
    cone: new THREE.ConeGeometry(1, 1, 14, 1),
  }

  const productMaterials = {
    box: atlasMaterial(THREE.MeshStandardMaterial, { map: productTex, roughness: 0.62, metalness: 0 }, 'box'),
    bottle: atlasMaterial(THREE.MeshStandardMaterial, { map: productTex, roughness: 0.16, metalness: 0, envMapIntensity: 1.3 }, 'bottle'),
    can: atlasMaterial(THREE.MeshStandardMaterial, { map: productTex, roughness: 0.3, metalness: 0.65, envMapIntensity: 1.2 }, 'can'),
    jar: atlasMaterial(THREE.MeshStandardMaterial, { map: productTex, roughness: 0.12, metalness: 0.05, envMapIntensity: 1.4 }, 'jar'),
  }

  const materials = {
    tag: atlasMaterial(THREE.MeshBasicMaterial, { map: tagTex, toneMapped: false }, 'tag'),
    sign: atlasMaterial(THREE.MeshBasicMaterial, { map: signTex, toneMapped: false }, 'sign'),
    impostor: null, // created by buildImpostorAtlas
    shelf: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, metalness: 0.05 }),
    edge: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, metalness: 0.1 }),
    panel: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, metalness: 0.1 }),
    fruit: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.42, metalness: 0 }),
    crate: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#d9dde2', roughness: 0.22, metalness: 1, envMapIntensity: 1.4 }),
    plasticRed: new THREE.MeshStandardMaterial({ color: '#d7141a', roughness: 0.35 }),
    plasticBlue: new THREE.MeshStandardMaterial({ color: '#0b3a7e', roughness: 0.4 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#1b1d21', roughness: 0.8 }),
    neon: new THREE.MeshBasicMaterial({ color: new THREE.Color('#f3f7ff').multiplyScalar(2.2), toneMapped: false }),
    fixture: new THREE.MeshStandardMaterial({ color: '#c8cdd4', roughness: 0.5, metalness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: '#e3f4ff', roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 }),
    kioskScreen: new THREE.MeshBasicMaterial({ map: kioskTex, toneMapped: false }),
    floorTex,
  }

  /** Repaint the electronic shelf labels (promotions changed). */
  const redrawTags = (priceOf) => {
    buildTagAtlas(tagCanvas, priceOf)
    tagTex.needsUpdate = true
  }
  cache = { productCanvas, productTex, parkTex, adTex, geometries, productMaterials, materials, redrawTags }
  return cache
}

/**
 * Impostor LOD: each shelf face-chunk is painted once into a 2048² "facade"
 * atlas (4×16 slots of 512×128) and shown as a single quad when far away.
 */
export function buildImpostorAtlas(layout, res) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const ctx = canvas.getContext('2d')
  const SW = 512
  const SH = 128
  const slots = []
  const src = res.productCanvas
  layout.chunks.filter((c) => c.impostor).forEach((chunk, slot) => {
    if (slot >= 64) return
    const face = chunk.face
    const sx = (slot % 4) * SW
    const sy = Math.floor(slot / 4) * SH
    const s0 = chunk.m0 * face.moduleW
    const len = (chunk.m1 - chunk.m0) * face.moduleW
    const ppmX = SW / len
    const ppmY = SH / face.height
    // local +X of the plane vs. the face "along" direction decides mirroring
    const flip = face.localX[0] * face.along[0] + face.localX[1] * face.along[1] < 0
    const X = (s) => sx + (flip ? len - (s - s0) : s - s0) * ppmX
    const Y = (y) => sy + SH - y * ppmY
    const style = STYLES[face.style]
    ctx.fillStyle = style.back
    ctx.fillRect(sx, sy, SW, SH)
    for (const p of chunk.placements) {
      const prod = PRODUCTS[p.idx]
      const [w, h] = prod.dims
      const round = prod.shape !== 'box'
      const col = prod.index % ATLAS_GRID
      const row = Math.floor(prod.index / ATLAS_GRID)
      const cx = col * CELL
      const cy = row * CELL
      const dx = X(p.s) - (w * ppmX) / 2
      ctx.drawImage(src, cx + (round ? CELL * 0.3 : 4), cy + 4, round ? CELL * 0.4 : CELL - 8, CELL - 8, dx, Y(p.y + h), w * ppmX, h * ppmY)
    }
    for (const ly of face.levels) {
      ctx.fillStyle = style.board
      ctx.fillRect(sx, Y(ly + 0.025), SW, Math.max(1, 0.025 * ppmY))
      ctx.fillStyle = style.edge
      ctx.fillRect(sx, Y(ly + 0.02), SW, Math.max(2, 0.05 * ppmY))
    }
    ctx.fillStyle = style.header || style.edge
    ctx.fillRect(sx, Y(face.height), SW, 0.1 * ppmY)
    slots[chunk.id] = [(sx + 1) / 2048, 1 - (sy + SH - 1) / 2048, (SW - 2) / 2048, (SH - 2) / 2048]
  })
  const tex = canvasTexture(canvas, { anisotropy: 4 })
  const mat = atlasMaterial(THREE.MeshStandardMaterial, { map: tex, roughness: 0.75 }, 'impostor')
  return { slots, texture: tex, material: mat }
}
