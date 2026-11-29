import * as THREE from 'three'
import { shareGeometry } from './resources'

/** Registry of meshes the interaction raycaster tests against. */
export const pickables = new Set()

export function isShown(obj) {
  for (let o = obj; o; o = o.parent) if (!o.visible) return false
  return true
}

/**
 * Build an InstancedMesh straight from packed typed arrays.
 * `uvRects` (vec4 per instance) feeds atlas materials; `colors` (rgb, linear) feeds instanceColor.
 */
export function makeInstanced(baseGeometry, material, { matrices, count, uvRects, colors }) {
  const geometry = uvRects ? shareGeometry(baseGeometry) : baseGeometry
  if (uvRects) geometry.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(uvRects, 4))
  const mesh = new THREE.InstancedMesh(geometry, material, count)
  mesh.instanceMatrix.array.set(matrices.subarray(0, count * 16))
  mesh.instanceMatrix.needsUpdate = true
  if (colors) mesh.instanceColor = new THREE.InstancedBufferAttribute(colors, 3)
  mesh.computeBoundingSphere()
  mesh.matrixAutoUpdate = false
  mesh.updateMatrix()
  mesh.userData.ownsGeometry = !!uvRects
  return mesh
}

export function disposeInstanced(mesh) {
  pickables.delete(mesh)
  if (mesh.userData.ownsGeometry) mesh.geometry.dispose()
  mesh.dispose()
}
