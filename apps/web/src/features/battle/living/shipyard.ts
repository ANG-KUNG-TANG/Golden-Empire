import { BufferGeometry, Float32BufferAttribute } from 'three'
import { loft } from './forms'

import { stations } from './profile'
export function longboat() {
  const pos: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  const ring = [
    [0, -5],
    [0.52, -4],
    [0.87, 0],
    [1, 6],
    [0.98, 9],
    [-0.98, 9],
    [-1, 6],
    [-0.87, 0],
    [-0.52, -4],
  ]
  const n = ring.length
  for (const [i, [x, w, rise]] of stations.entries()) {
    for (const [j, [z, y]] of ring.entries()) {
      pos.push(x, y + rise, z * w)
      uv.push((x + 46) / 92, j / n)
      const a = i * n + j,
        b = i * n + ((j + 1) % n)
      if (i) indices.push(a - n, a, b, b, b - n, a - n)
    }
  }
  const last = (stations.length - 1) * n
  for (let i = 1; i < n - 1; i++) indices.push(0, i, i + 1, last, last + i + 1, last + i)
  const mesh = new BufferGeometry()
  mesh.setAttribute('position', new Float32BufferAttribute(pos, 3))
  mesh.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  return mesh
}
// Raised reinforcing rings, flared lip and a narrower chase.
export const gunTube = () =>
  loft(
    [
      [-18, 0.7, 0.7],
      [-17, 2, 2],
      [-15, 2, 2],
      [-14, 5, 5],
      [-12, 6, 6],
      [-11, 6, 6],
      [-10, 5.6, 5.6],
      [2, 5.3, 5.3],
      [3, 5.7, 5.7],
      [4, 5, 5],
      [23, 3.8, 3.8],
      [26, 4.6, 4.6],
      [28, 4.6, 4.6],
      [29, 4, 4],
    ],
    24,
  )
