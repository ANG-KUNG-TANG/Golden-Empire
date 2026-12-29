import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshPhongMaterial } from 'three'

// Short grain running along each plank. A recessed mortar border around
// each block stays visible at mid zoom without individual bevel meshes.
export function finish(stone: boolean) {
  const n = 128
  const pixels = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const noise = ((x * 527 + y * 163 + x * y * 11) % 97) / 97
      const edge = Math.min(x, y, n - 1 - x, n - 1 - y)
      const knot = Math.hypot((x - 90) * 0.32, y - 44)
      const line = Math.sin(y * 0.87 + Math.sin(x * 0.085) * 0.88 + 9 * Math.exp(-knot * 0.14))
      const value = stone
        ? edge < 4
          ? 47
          : edge < 7
            ? 211
            : 158 + noise * 62 + 10 * Math.sin(x * 0.3 + y * 0.05)
        : 164 + line * 29 + noise * 38 - 39 * Math.exp(-knot * 0.24)
      pixels.set([value, value, value, 255], 4 * (n * y + x))
    }
  const map = new DataTexture(pixels, n, n)
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return new MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: stone ? 0.2 : 0.05,
    specular: 0x171413,
    shininess: 6,
  })
}
