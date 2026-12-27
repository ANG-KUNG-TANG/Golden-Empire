import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshPhongMaterial } from 'three'

// A repeating weave and laced plates, generated once, shared across regiments.
// Mipmaps retain the broad silhouette as a figure shrinks to a few pixels.
export function surface(plate: boolean) {
  const n = 256
  const pixels = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x % 32,
        v = y % 32
      const grain = ((x * 117 + y * 91 + x * y * 17) % 59) / 59
      let light = 0
      if (plate) {
        const seam = u < 2 || v < 3
        const pin = (u - 16) ** 2 + (v - 23) ** 2 < 10
        light = seam ? 30 : pin ? 255 : u === 2 || v === 3 ? 239 : 111 + v * 2 + grain * 32
      } else {
        const zig = Math.abs((x % 32) - 16)
        const braid = y > 30 && y < 67 && Math.abs(Math.abs(y - 48) - zig * 0.71) < 2
        light = braid || y === 28 || y === 68 ? 253 : 112 + grain * 44 + (x % 3) * 14 + (y % 3) * 9
      }
      pixels.set([light, light, light, 255], (y * n + x) * 4)
    }
  const map = new DataTexture(pixels, n, n)
  map.generateMipmaps = true
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.needsUpdate = true
  return new MeshPhongMaterial({
    map,
    bumpMap: map,
    bumpScale: plate ? 0.23 : 0.064,
    shininess: plate ? 32 : 5,
    specular: plate ? 0x625443 : 0x11100e,
  })
}
