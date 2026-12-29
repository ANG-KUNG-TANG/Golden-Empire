import type { Studio } from './studio'
import type { Squad } from './motion'
import { bronze, gold, guard, iron, shine, teak, cloth, dark, pennant } from './guard'
import { rails } from './profile'
import {
  bowPivot,
  deckHeight,
  elevation,
  ignition,
  mountHeight,
  muzzle,
  navalScale,
  recoil,
} from './ballistics'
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
      g.piece('box', iron, -(r + 0.92) * sin(a), (r + 0.92) * cos(a), 0, r * 0.48, 0.65, 3.2, a)
      if (k % 2 === 0) g.rod(bronze, [0, 0, 0], [-r * sin(a), r * cos(a), 0], 1.06)
    }
    g.piece('drum', gold, 0, 0, 0, 3.5, 5, 3.5, 0, 0, Math.PI / 2)
    g.piece('ball', iron, 0, 0, j * 2.5, 1.65, 1.65, 1.1)
    g.pop()
  }
}
export function carriage(g: Studio, s: Squad, cart: boolean) {
  const m = s.motion
  g.shadow(0, 0, 33, 16)
  wheels(g, s, 13)
  g.piece('beam', '#9c502d', 0, 14, 0, 35, 7, 20)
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
  for (const j of sides) {
    // Tapered trail, cheek plates and trunnion caps.
    g.rod(teak, [-33, 2, 4 * j], [6, 16, 7 * j], 2.55)
    g.piece('beam', dark(s), 1, 19, 7 * j, 24, 7, 2.6, 0.12)
    g.piece('box', gold, 2, 22, 7.5 * j, 22, 1, 2.5, 0.12)
    g.piece('ball', bronze, 0, 21, 8.8 * j, 3.4, 3.4, 1.6)
    g.piece('ball', shine, 0, 21, 10 * j, 1.4, 1.4, 0.7)
    for (let i = -2; i < 3; i++)
      g.piece('ball', gold, i * 4, 18 + i * 0.5, 8.4 * j, 0.45, 0.45, 0.35)
    g.joint(-26, 0, 15 * j, 0, -j * 0.25, 0, 0.91)
    guard(g, s, 6, j + 1, j === 1 && s.officer >= 0)
    g.pop()
  }
  g.joint(0, mountHeight, 0)
  gun(g, s)
  g.pop()
}

function gun(g: Studio, s: Squad) {
  const p = s.firing === undefined || s.firing === 6 || s.firing === 7 ? s.motion.attack : 0
  const kick = recoil(p)
  g.joint(-6 * kick, 0, 0, 0, 0, elevation + 0.065 * kick)
  g.piece('ordnance', '#85512b', 0, 0, 0, 1, 1, 1, -Math.PI / 2)
  for (const [x, r] of [
    [-12, 6.22],
    [-9, 5.87],
    [2, 5.69],
    [8, 5.05],
    [25, 4.57],
    [28, 4.76],
  ])
    g.piece('rim', gold, x, 0, 0, r, 0.86, r, -Math.PI / 2)
  g.piece('rim', iron, muzzle, 0, 0, 3.37, 0.24, 3.37, -Math.PI / 2)
  g.piece('rim', '#100b09', muzzle + 0.15, 0, 0, 2.72, 0.19, 2.72, -Math.PI / 2)
  const elapsed = p - ignition
  if (elapsed > 0 && elapsed < 0.36) {
    const v = elapsed / 0.36
    if (v < 0.29) {
      const f = 1 - v / 0.29
      g.piece('cone', '#ff912b', muzzle + 11 * f, 0, 0, 8 * f, 24 * f, 8 * f, -Math.PI / 2)
      g.piece('spark', '#fff6c3', muzzle + 6 * f, 0, 0, 10 * f, 5 * f, 5 * f)
    }
    for (let i = 0; i < 8; i++) {
      const r = (2 + 6 * v) * (1 - v) * (1 + (i % 3) * 0.31)
      g.piece(
        'flesh',
        i % 2 ? '#cfbda0' : '#8f8273',
        muzzle + 5 + (i + 3) * v * 3,
        v * (13 + 8 * sin(i * 4)),
        v * 12 * cos(i * 4),
        r,
        r,
        r,
      )
    }
  }
  g.pop()
}

export function ram(g: Studio, s: Squad) {
  const m = s.motion
  const strike = smooth((m.attack - 0.28) / 0.17) - smooth((m.attack - 0.5) / 0.28)
  const draw = smooth(m.attack / 0.22) - smooth((m.attack - 0.24) / 0.16)
  const swing = 12 * strike - 8 * draw + 1.2 * m.walk * sin(m.stride)
  g.shadow(0, 0, 38, 18)
  for (const j of sides) {
    g.joint(14 * j, 0, 0, 0, 0, 0, 0.67)
    wheels(g, s, 10)
    g.pop()
    g.piece('beam', teak, 0, 8, 8 * j, 44, 4, 3)
    g.piece('box', gold, 0, 9, 9.6 * j, 43, 1, 0.6)
    for (const i of sides) {
      g.rod(teak, [i * 14, 8, j * 8], [i * 14, 31, 0], 1.7)
      g.rod(iron, [i * 12, 29, j * 1.5], [i * 12 + swing, 16 + (swing * swing) / 28, j * 3.8], 0.65)
    }
    g.piece('beam', dark(s), 0, 28, j * 6.4, 48, 1.8, 16, 0, 0, j * 0.56)
    for (let i = -3; i <= 3; i++)
      g.piece('beam', cloth(s), i * 6.7, 29, j * 6.5, 6.25, 0.86, 16, 0, 0, j * 0.56)
    g.piece('box', gold, 0, 24, j * 13, 49, 1.2, 1.5)
    g.joint(-17, 0, j * 18, 0, -j * 0.18, 0, 0.76)
    guard(g, s, 6, j + 1, j === 1 && s.officer >= 0)
    g.pop()
  }
  g.rod(gold, [-25, 33, 0], [25, 33, 0], 1)
  g.joint(swing, 16 + (swing * swing) / 28, 0)
  g.rod('#aa6134', [-26, 0, 0], [28, 0, 0], 4.3, 'fabric')
  for (const x of [-23, -12, 12, 22, 27]) g.rod(iron, [x - 1, 0, 0], [x + 1, 0, 0], 4.86)
  g.rod(bronze, [27, 0, 0], [36, 0, 0], 5.4, 'skirt')
  g.rod(gold, [28, 0, 0], [29, 0, 0], 5.58)
  g.pop()
}

export function vessel(g: Studio, s: Squad) {
  const m = s.motion,
    t = m.time * 2.6 + s.key
  const barge = s.equipment === 'barge'
  const kick = barge || (s.firing !== undefined && s.firing !== 7) ? 0 : recoil(m.attack)
  const bob = 1.2 * sin(t) * (1 - kick)
  g.shadow(0, 0, 42, 11)
  g.joint(
    -2 - 2 * kick,
    deckHeight + bob,
    0,
    0.055 * cos(t),
    0,
    0.021 * sin(t + 0.8) - 0.045 * kick,
  )
  g.piece('hull', teak, 0, 0, 0, 1, 1, 1)
  for (const j of sides) {
    for (const {
      a: [x, w, h],
      b: [x2, w2, h2],
    } of rails) {
      g.rod(gold, [x, h + 9, w * j], [x2, h2 + 9, w2 * j], 0.94)
      g.rod(dark(s), [x, h + 5, w * j], [x2, h2 + 5, w2 * j], 1.7, 'fabric')
      g.rod(bronze, [x, h + 1, w * 0.92 * j], [x2, h2 + 1, w2 * 0.92 * j], 0.71)
    }
    for (let i = -3; i <= 3; i++) {
      const x = i * 8,
        h = x * x * 0.003,
        w = 13 - x * x * 0.0045
      const phase = (m.walk ? m.stride : t) + i * 0.12
      const stroke = m.walk ? 0.65 : 0.18
      g.joint(x, 8 + h, j * w, j * (0.52 + stroke * 0.46 * cos(phase)), j * stroke * sin(phase))
      g.rod('#b47a40', [0, 0, -3 * j], [0, 0, 20 * j], 0.63)
      g.piece('beam', teak, 0, 0, 18 * j, 3.1, 0.95, 7)
      g.piece('box', gold, 0, 0, 16 * j, 3.3, 1, 1)
      g.pop()
      if (!barge) {
        g.piece('rim', gold, x, 8 + h, (w + 0.4) * j, 3.45, 1.36, 3.45, 0, 0, Math.PI / 2)
        g.piece('rim', cloth(s), x, 8 + h, (w + 1) * j, 2.93, 0.78, 2.93, 0, 0, Math.PI / 2)
        g.piece('ball', shine, x, 8 + h, (w + 1.5) * j, 1.13, 1.13, 0.6)
      }
      if (m.walk) {
        const f = (sin(phase) + 1) * m.walk
        if (f > 0.02) g.piece('spark', '#ade2db', x - 9, -5, j * (18 + f * 4), 4 * f, 0.5, f)
      }
    }
    g.rod(gold, [-38, 11, j * 4], [-46, 24, j * 1.5], 1.36)
    g.rod(shine, [-46, 24, j * 1.5], [-44, 30, j * 1.5], 1.59, 'cone')
  }
  for (let i = -4; i <= 4; i++)
    g.piece(
      'beam',
      i % 2 ? '#ae6c3c' : '#95532c',
      i * 6,
      9.2 + i * i * 0.095,
      0,
      5.8,
      0.87,
      22 - i * i * 0.45,
    )
  if (barge || s.loaded) {
    for (let i = -1; i <= 1; i++) {
      const x = i * 9 - 4
      g.piece('beam', '#bf874e', x, 14, 0, 8, 9, 18)
      for (const j of sides) g.piece('box', iron, x, 14, 5 * j, 8.2, 9.35, 1)
    }
  }
  if (!barge) {
    g.piece('drum', bronze, bowPivot, 14, 0, 5, 7, 5)
    g.piece('drum', gold, bowPivot, 17.5, 0, 6, 1, 6)
    g.joint(bowPivot, mountHeight, 0, 0, 0, 0, navalScale)
    gun(g, s)
    g.pop()
    g.joint(s.loaded ? 12 : 9, 10, 0, 0, 0, 0, 0.51)
    guard(g, s, 6, 0, s.officer >= 0)
    g.pop()
  }
  // Gilded bird prow flanking the bow, below the line of fire.
  if (!barge) {
    g.rod(gold, [41, 12, 0], [47, 20, 0], 2.1, 'skirt')
    g.piece('ball', gold, 47, 20, 0, 3.4, 2.5, 2)
    g.rod(shine, [48, 20, 0], [53, 18, 0], 1.43, 'cone')
    for (const j of sides) {
      g.piece('ball', iron, 48, 20.7, j * 1.79, 0.53, 0.53, 0.35)
      for (let i = 0; i < 3; i++)
        g.rod(gold, [39 - i * 2, 12 - i, 3.7 * j], [33 - i * 2, 17 - i * 2, 7 * j], 1, 'cone')
    }
  }
  // Tiered stern pavilion and split finials leave the bow gun unobstructed.
  for (const j of sides) {
    for (const i of sides) g.rod(gold, [-20 + i * 8, 10, 7 * j], [-20 + i * 8, 25, 7 * j], 0.72)
    for (let i = 0; i < 2; i++) {
      const w = 12 - 4 * i
      g.piece(
        'beam',
        i ? cloth(s) : dark(s),
        -20,
        26 + i * 5,
        (j * w) / 2,
        w * 2.35,
        1.75,
        w * 1.18,
        0,
        0,
        j * 0.47,
      )
      g.piece('box', gold, -20, 26 + i * 5 - w * 0.26, j * w, w * 2.4, 1.24, 1.18)
      for (const end of sides)
        g.rod(
          shine,
          [-20 + end * w, 26 + i * 5 - w * 0.26, j * w],
          [-20 + end * w * 1.28, 30 + i * 5 - w * 0.26, j * w],
          0.93,
          'cone',
        )
    }
  }
  g.piece('cone', gold, -20, 35, 0, 4, 9, 4)
  pennant(g, s, -7, 10, 0, 0.97)
  g.pop()
}
