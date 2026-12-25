import type { Studio } from './studio'
import type { Squad } from './motion'
import { bronze, gold, guard, hair, shine, teak, cloth, dark, pennant } from './guard'
import { smooth } from '../playback'
const sin = Math.sin,
  cos = Math.cos
const sides = [1, -1]
function wheels(g: Studio, s: Squad, r: number) {
  const m = s.motion
  g.rod(teak, [0, r, -14], [0, r, 14], 2)
  for (const j of sides) {
    g.joint(0, r, 12 * j, 0, 0, -m.stride * 0.59)
    for (let k = 0; k < 14; k++) {
      const a = (k * Math.PI) / 7
      g.piece('box', teak, -r * sin(a), r * cos(a), 0, r * 0.5, 2.22, 3, a)
      if (k % 2 === 0) g.rod(bronze, [0, 0, 0], [-r * sin(a), r * cos(a), 0], 1.06)
    }
    g.piece('drum', gold, 0, 0, 0, 3.5, 5, 3.5, 0, 0, Math.PI / 2)
    g.pop()
  }
}
export function carriage(g: Studio, s: Squad, cart: boolean) {
  const m = s.motion
  g.shadow(0, 0, 33, 16)
  wheels(g, s, 13)
  g.piece('box', teak, 0, 14, 0, 35, 7, 20)
  g.piece('box', bronze, 0, 17, 0, 36, 2, 22)
  if (cart) {
    for (let k = 0; k < 8; k++) {
      const a = (k - 3.5) * 0.39
      g.piece(
        'box',
        k === 0 || k === 7 ? bronze : '#d7af6f',
        0,
        26 + cos(a) * 12,
        sin(a) * 12,
        36,
        2,
        5.6,
        0,
        0,
        a,
      )
    }
    g.piece('box', teak, 0, 23, 0, 33, 10, 21)
    for (const j of sides) {
      g.rod(teak, [4, 15, j * 7], [40, 12, j * 7], 1.48)
      g.joint(36, 13, j * 7)
      g.piece('ball', '#dfc7a1', 0, 0, 0, 12, 6, 6)
      g.piece('ball', '#a97653', 10, 1, 0, 5.3, 5.8, 4.56)
      for (const i of sides) {
        g.rod(shine, [10, 4, 3 * i], [11, 9, 8 * i], 1.38, 'cone')
        for (const h of sides)
          g.rod(
            '#ccaf8c',
            [h * 7, 0, i * 3],
            [h * 7 + i * h * m.walk * sin(m.stride) * 3, -13, i * 3],
            1.67,
          )
      }
      g.pop()
    }
    return
  }
  const kick = smooth((m.attack - 0.28) / 0.045) - smooth((m.attack - 0.37) / 0.34)
  g.joint(-6 * kick, 21, 0, 0, 0, 0.27 + kick * 0.12)
  g.rod(bronze, [-15, 0, 0], [31, 0, 0], 6.6, 'skirt')
  g.piece('ball', teak, -14, 0, 0, 6.3, 6.57, 6.57)
  for (const k of [-14, -10, 4, 26, 31]) g.rod(gold, [k - 1, 0, 0], [k + 1, 0, 0], 6.7 - k * 0.04)
  g.rod(hair, [32, 0, 0], [32.4, 0, 0], 4.8)
  if (kick > 0.76) g.rod(shine, [32, 0, 0], [49, 0, 0], 8, 'cone')
  g.pop()
  for (const j of sides) {
    g.joint(-22, 0.8, 11 * j, 0, 0, 0, 0.94)
    guard(g, s, 6, j + 1, j === 1 && s.officer >= 0)
    g.pop()
  }
}

export function vessel(g: Studio, s: Squad) {
  const m = s.motion,
    t = m.time * 2.6 + s.key
  const power = smooth((m.attack - 0.27) / 0.1) - smooth((m.attack - 0.41) / 0.4)
  g.shadow(0, 0, 42, 11)
  g.joint(-2, 6 + 1.32 * sin(t), 0, 0.08 * cos(t), 0, 0.038 * sin(t + 0.8) - 0.12 * power)
  g.piece('ball', teak, 0, 1, 0, 44, 10, 13.34)
  g.piece('ball', gold, 0, 5, 0, 43, 7, 14.21)
  g.piece('ball', bronze, 0, 7, 0, 40, 6, 13)
  for (const j of sides) {
    for (let i = -4; i <= 4; i++) {
      const x = i * 8,
        h = x * x * 0.005
      const phase = (m.walk ? m.stride : t) + i * 0.09
      g.joint(
        x,
        8 + h,
        j * (12 - x * x * 0.004),
        j * (0.35 + 0.2 * cos(phase)),
        j * (0.53 * sin(phase)),
        0,
      )
      g.rod(teak, [0, 0, 0], [0, 0, j * 19], 0.82)
      g.piece('box', gold, 0, 0, 18 * j, 2.46, 0.81, 7)
      g.pop()
      g.piece('ball', cloth(s), x, 9 + h, j * (13 - x * x * 0.004), 3.66, 4.16, 1.3)
      g.piece('ball', gold, x, 9 + h, j * (14 - x * x * 0.004), 1.7, 1.7, 1)
    }
    g.rod(gold, [32 * j, 6, 0], [46 * j, 23, 0], 5, 'skirt')
    g.piece('cone', shine, 46 * j, 24, 0, 3.55, 10, 3.55, -0.5 * j)
  }
  g.piece('ball', gold, 47, 22, 0, 6, 4, 3.3, 0.34)
  g.piece('ball', hair, 47, 23, 2.96, 0.97, 0.97, 0.61)
  for (let k = -1; k <= 2; k++) {
    g.joint(k * 11, 12, 1, 0, 0, 0, k === 0 ? 0.54 : 0.41)
    guard(g, s, 2, k + 1, k === 0 && s.officer >= 0)
    g.pop()
  }
  g.piece('box', dark(s), -18, 16, 0, 21, 9, 18)
  g.piece('box', gold, -18, 21, 0, 22, 2, 19)
  g.piece('cone', gold, -18, 26, 0, 15, 9, 14)
  pennant(g, s, -18, 23, 0, 0.87)
  g.pop()
}
