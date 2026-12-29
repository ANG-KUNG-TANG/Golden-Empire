import { clamp, smooth } from '../playback'
import type { Structure } from '../command/theater'
import type { Studio } from './studio'
import { gold, teak, bronze, shine, iron } from './guard'
import { trajectory } from './ballistics'

export function barrier(b: Structure) {
  const name = 'name' in b ? String(b.name) : ''
  if (b.kind !== 'Wall') return 'settlement'
  if (name === 'Boom') return 'boom'
  if (/fence/i.test(name)) return 'fence'
  if (/gate/i.test(name)) return 'gate'
  return 'stone'
}
const sides = [-1, 1]
const stone = ['#bcaa92', '#d8c6ad', '#b19e88', '#cdb7a3']
const rubble = ['#665345', '#7b6a59', '#a6866e', '#4d413a']
// Fragments depend only on tile identity and playback progress. The last
// frame is also the persistent ruins mesh, including when a save is reloaded.
export function works(g: Studio, b: Structure, progress: number, hit = 0) {
  const kind = barrier(b)
  const wood = kind === 'fence' || kind === 'boom'
  const gate = kind === 'gate'
  const city = kind === 'settlement'
  const damage = 1 - b.hp / b.max
  const p = b.hp ? 0 : clamp(progress)
  const team = b.side === 'Enemy' ? '#a3371c' : b.side === 'Neutral' ? '#86623b' : '#214b75'
  g.joint(0, 0, 0, 0, -0.29, 0)
  g.shadow(0, 1, 42, wood ? 10 : 20)
  if (wood) {
    const boom = kind === 'boom'
    for (let i = -5; i <= 5; i++) {
      const q = smooth((p - 0.023 * Math.abs(i)) / 0.72)
      const h = boom ? 7 : 21 + ((i * i) % 5)
      const sway = Math.sin(i * 12 + b.at)
      g.joint(
        i * 7,
        1 + q,
        10 * q * sway,
        0.07 * sway + (i % 2 === 0 ? 1 : -1) * 1.49 * q,
        0,
        -0.09 * hit + 0.19 * q * sway,
      )
      g.rod(i % 2 ? teak : '#925430', [0, 0, 0], [0, h, 0], 2.95, 'fabric')
      g.rod(
        boom ? iron : '#ddab68',
        [0, h, 0],
        [0, h + (boom ? 1 : 6), 0],
        2.93,
        boom ? 'drum' : 'cone',
      )
      g.pop()
    }
    for (const j of sides) {
      const q = smooth(p / 0.7)
      g.joint(
        j * 19,
        2 + (1 - q) * (boom ? 3 : 12),
        3 + q * 10 * j,
        0,
        0.39 * j * q,
        0.07 * j * (1 - q),
      )
      g.rod(boom ? iron : bronze, [-19, 0, 0], [19, 0, 0], 2.22)
      for (const x of [-14, 0, 14])
        g.rod(boom ? gold : '#deb479', [x - 1, 0, 0], [x + 1, 0, 0], 2.56)
      g.pop()
    }
  } else {
    if (gate && p < 0.74) {
      const q = smooth(p / 0.74)
      for (const j of sides) {
        g.joint(j * 10.6, 0, 4.45, j * q * 1.46, 0, j * q * 0.26, 1 - q * 0.9)
        for (let i = 0; i < 4; i++)
          g.piece('beam', i % 2 ? teak : '#8a4623', j * (-1.5 - i * 2.7), 9, 0, 2.6, 18, 4)
        for (const y of [4, 15]) g.piece('box', iron, -j * 5.5, y, 2.2, 11, 2, 1)
        g.piece('ball', gold, -j * 8, 12, 2, 1.3, 1.3, 0.8)
        g.pop()
      }
    }
    for (let i = -3; i <= 3; i++) {
      for (let row = 0; row < 4; row++) {
        if (gate && !i && row < 3) continue
        const seed = b.at + row * 17 + i * 37
        const wave = Math.sin(seed * 4.24)
        const v = clamp((p - 0.04 * Math.abs(i) - 0.024 * row) / 0.74)
        const chipped = damage >= 0.4 && row === 3 && (i === 1 || i === -2)
        const t = chipped && b.hp ? 1 : v
        const y = trajectory(
          3 + row * 6 + (city ? row * 3 : 0),
          2 + Math.abs(wave) * 3,
          t,
          3 + row * 2,
        )
        const x = i * 10 + (row % 2) * 1.6 - 0.8 + wave * t * 7 + (gate ? Math.sign(i) * 5 : 0)
        const z = wave * t * 21
        g.piece(
          'brick',
          (t > 0.32 ? rubble : stone)[Math.abs(seed) % 4],
          x,
          y,
          z,
          (gate && !i ? 20 : 9.96) - t * 2,
          5.96,
          12 - t * 6,
          t * wave * 2,
          t * row,
          t * 0.72,
        )
      }
      if (!city && p < 0.5 && i % 2 === 0)
        g.piece(
          'brick',
          stone[1],
          i * 10 + (gate ? Math.sign(i) * 5 : 0),
          26 - p * 28,
          0,
          8,
          5,
          11,
          0,
          p * 3,
        )
    }
    if (!city && p < 0.5) {
      for (const j of sides) {
        const x = j * (gate ? 34 : 29)
        g.joint(x, 0, 0, 0, 0, -j * p * 0.7, 1 - p * 1.7)
        g.piece('brick', stone[2], 0, 13, 0, 12, 26, 16)
        for (const y of [2, 22, 26]) g.piece('brick', stone[1], 0, y, 0, 13.6, 2.4, 17)
        g.piece('beam', team, 0, 20, 8.42, 5, 10, 0.65)
        g.piece('box', gold, 0, 21, 8.88, 2.5, 2.5, 0.56, Math.PI / 4)
        g.piece('cone', gold, 0, 31, 0, 2.8, 8, 2.8)
        g.pop()
      }
    }
    if ((gate || city) && p < 0.87) {
      const drop = smooth(p / 0.87)
      g.joint(
        0,
        (city ? 34 : 24) * (1 - drop),
        0,
        drop * 0.93,
        0,
        -0.09 * hit + drop * 0.68,
        1 - drop * 0.93,
      )
      for (let layer = 0; layer < 3; layer++) {
        const w = 17 - layer * 4,
          y = layer * 7
        g.piece('beam', teak, 0, y + 2, 0, w * 1.55, 5, w * 0.82)
        for (const j of sides) {
          g.piece(
            'beam',
            layer === 1 ? team : '#9d371a',
            0,
            y + 6,
            j * w * 0.34,
            w * 2,
            1.8,
            w * 0.91,
            0,
            0,
            j * 0.52,
          )
          g.piece('box', gold, 0, y + 3, j * w * 0.73, w * 2 + 1, 1.3, 1.15)
          for (let tile = -3; tile <= 3; tile++)
            g.rod(
              '#c36a36',
              [tile * w * 0.268, y + 10, 0],
              [tile * w * 0.286, y + 3.59, j * w * 0.73],
              0.48,
            )
          for (const end of sides)
            g.rod(
              shine,
              [end * w, y + 3, j * w * 0.73],
              [end * (w + 1.9), y + 7, j * w * 0.73],
              0.98,
              'cone',
            )
        }
      }
      g.piece('cone', gold, 0, 26, 0, 2.5, 11, 2.5)
      g.pop()
    }
  }
  if (p > 0 && p < 1) {
    for (let i = 0; i < 12; i++) {
      const v = clamp((p - 0.015 * i) / 0.8)
      if (!v || v === 1) continue
      const r = Math.sin(Math.PI * v) * ((i % 3) + 1)
      g.piece(
        'beam',
        wood ? bronze : stone[i % 4],
        Math.cos(i * 3.85) * v * 42,
        trajectory(wood ? 5 : 16, 0, v, 8 + i * 1.8),
        Math.sin(i * 3.85) * v * 33,
        2 * r,
        r,
        r,
        i + 5 * v,
        i * v,
      )
    }
  }
  g.pop()
}
