import { BufferGeometry, Float32BufferAttribute } from 'three'

// Horizontal sections in local model units. The character looks down +X.
// Varying the forward center allows a projecting chin, sloped brow and calf.
type Section = [height: number, depth: number, halfWidth: number, offset?: number]
export function loft(rows: Section[], segments = 16, folds = 0) {
  const uv: number[] = [],
    xyz: number[] = [],
    faces: number[] = []
  const maxWidth = Math.max(...rows.map((r) => r[2])) * (1 + folds)
  const height = rows[rows.length - 1][0] - rows[0][0]
  for (const [row, [y, x, z, offset = 0]] of rows.entries()) {
    for (let j = 0; j < segments; j++) {
      const theta = (2 * Math.PI * j) / segments
      const k = 1 + (j % 2 ? folds : 0)
      uv.push(0.5 + (z * Math.sin(theta) * k) / (2 * maxWidth), (y - rows[0][0]) / height)
      xyz.push(offset + x * Math.cos(theta) * k, y, z * Math.sin(theta) * k)
      const a = row * segments + j,
        b = row * segments + ((j + 1) % segments)
      if (row) faces.push(a - segments, a, b, b, b - segments, a - segments)
    }
  }
  const last = (rows.length - 1) * segments
  for (let i = 1; i < segments - 1; i++) faces.push(0, i, i + 1, last, last + i + 1, last + i)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

export const forms = {
  face: () =>
    loft([
      [-2.65, 0.85, 0.95, 1.64],
      [-2.18, 1.94, 1.82, 0.75],
      [-1.35, 2.57, 2.31, 0.28],
      [-0.35, 2.91, 2.53, 0.12],
      [0.48, 3.08, 2.68],
      [1.25, 2.93, 2.61],
      [1.82, 3.14, 2.62],
      [2.7, 3.05, 2.55],
      [3.82, 2.42, 2.17],
      [4.41, 1.12, 1.21],
    ]),
  cuirass: () =>
    loft([
      [0, 3.54, 4.36],
      [3, 3.38, 4.21],
      [5, 3.56, 4.25],
      [9, 4.14, 5.08, 0.26],
      [11.6, 4.34, 5.71, 0.23],
      [13, 3.9, 5.84],
      [14.2, 2.85, 4.63],
      [14.8, 2.24, 2.64],
    ]),
  wrap: () =>
    loft(
      [
        [-6.7, 5, 6.82],
        [-5.9, 4.98, 6.8],
        [-1, 4.34, 5.16],
        [2.1, 3.71, 4.56],
      ],
      32,
      0.069,
    ),
  cap: () =>
    loft(
      [
        [0, 3.87, 3.53],
        [0.5, 3.84, 3.48],
        [1.44, 3.56, 3.17],
        [2.4, 3.1, 2.8],
        [3.28, 2.14, 2],
        [4, 0.9, 0.82],
        [5.7, 0.26, 0.25],
      ],
      20,
      0.04,
    ),
  shin: () =>
    loft(
      [
        [-0.5, 0.54, 0.54],
        [-0.31, 0.64, 0.6],
        [-0.02, 0.93, 0.86, -0.08],
        [0.21, 1, 1, -0.09],
        [0.5, 0.78, 0.82],
      ],
      10,
    ),
  // Curved cutting edge, thicker spine and a swept point. Rotate the loft to align the grip.
  dha: () =>
    loft(
      [
        [0, 0.62, 0.29],
        [9, 0.81, 0.26, -0.18],
        [14, 0.92, 0.25, -0.84],
        [16, 0.75, 0.18, -1.52],
        [18, 0.06, 0.035, -2.43],
      ],
      8,
    ),
}
