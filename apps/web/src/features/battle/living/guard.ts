import type { Studio, V } from './studio'
import type { Squad } from './motion'
import { smooth } from '../playback'

export const gold = '#edac39',
  bronze = '#99491e',
  shine = '#ffe291',
  teak = '#732e17',
  hair = '#291a1b',
  iron = '#383344',
  blade = '#e9f1f4',
  skin = '#bf7042'
const faces = [
  '#204bb7',
  '#a12b19',
  '#008268',
  '#415773',
  '#aa2519',
  '#ce4939',
  '#1d41a9',
  '#9e2620',
]
export const cloth = (s: Squad) =>
  s.enemy ? '#dc2416' : s.ally ? '#06967c' : (s.palette?.[0] ?? '#164bd0')
export const dark = (s: Squad) =>
  s.enemy ? '#6a1017' : s.ally ? '#004142' : (s.palette?.[2] ?? '#101d58')
const sides = [-1, 1]
const sin = Math.sin,
  cos = Math.cos
function shield(g: Studio, color: string, royal: boolean) {
  g.piece('drum', bronze, 0, 0, 0, 7.5, 1.2, 7.5, 0, 0, Math.PI / 2)
  g.piece('drum', gold, 0, 0, 0.64, 7.3, 0.52, 7.3, 0, 0, Math.PI / 2)
  g.piece('drum', color, 0, 0, 1, 6.55, 0.3, 6.55, 0, 0, Math.PI / 2)
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4
    g.piece('cone', royal ? shine : gold, -3.7 * sin(t), 3.7 * cos(t), 1.24, 0.85, 3.55, 0.4, t)
  }
  g.piece('ball', gold, 0, 0, 1.2, 2.4, 2.4, 1.25)
  g.piece('ball', shine, 0, 0, 2.1, 1.3, 1.3, 0.72)
}
function weapon(
  g: Studio,
  kind: number,
  wind: number,
  cut: number,
  draw: number,
  release: number,
  mounted: boolean,
) {
  if (kind === 2) {
    for (const j of sides) {
      g.rod(teak, [0, 0, 0], [-1.5, 7 * j, 0], 0.65)
      g.rod(gold, [-1.5, 7 * j, 0], [-4, 12 * j, 0], 0.55)
      g.rod(shine, [-4, 12 * j, 0], [-6 - draw * 8, 0, 0], 0.19)
    }
    if (draw > 0 && !release) {
      g.rod(shine, [-6 - draw * 8, 0, 0], [10 - draw * 8, 0, 0], 0.4)
      g.rod(blade, [9 - draw * 8, 0, 0], [13 - draw * 8, 0, 0], 1.2, 'cone')
    }
  } else if (kind === 5) {
    g.piece('box', teak, 0, 0, 0, 24, 2, 1.5)
    g.piece('box', bronze, -11, -0.3, 0, 5, 2.9, 1.6, 0.18)
    g.rod(iron, [-6, 1, 0], [18, 1, 0], 0.97)
    for (const x of [-4, 6, 17]) g.rod(gold, [x, 1, 0], [x + 0.8, 1, 0], 1.05)
    if (release > 0.74) g.piece('ball', shine, 19, 1, 0, 3.6, 2.3, 2.3)
  } else if (kind === 1 || mounted) {
    const n = mounted ? 30 : 24
    g.rod(teak, [-18, 0, 0], [n, 0, 0], 0.77)
    g.rod(gold, [n - 4, 0, 0], [n, 0, 0], 1)
    g.rod(blade, [n, 0, 0], [n + 7, 0, 0], 1.35, 'cone')
    g.piece('box', '#d33a1c', n - 4, -2, 0, 5, 2.6, 0.4, 0.5)
  } else if (kind === 0) {
    g.joint(0, 0, 0, -0.1, 0.13, 0.82 + wind * 1.13 - cut * 1.12)
    g.rod(bronze, [-4, 0, 0], [2, 0, 0], 0.87)
    g.rod(gold, [1, -2.4, 0], [1, 2.4, 0], 0.63)
    g.piece('box', blade, 8, 0, 0, 14, 1.95, 0.75)
    g.rod(blade, [14, 0, 0], [19, 1.5, 0], 1.2, 'cone')
    g.pop()
  }
}

function head(g: Studio, s: Squad, leader: boolean) {
  const id = leader ? s.officer : -1
  const wrap = id === 1 || id === 3
  const long = id === 2 || id === 5
  const turban = id === 3 ? '#fff4d0' : '#cb4021'
  g.piece('ball', hair, -0.75, 2.3, 0, 4.5, 5, 4.18)
  g.piece('ball', skin, 0.86, 1.42, 0, 3.89, 4.36, 3.72)
  g.piece('ball', skin, 4.43, 1.2, 0, 0.85, 1.05, 0.86)
  for (const side of sides) {
    g.piece('ball', hair, 4.04, 2, 1.83 * side, 0.45, 0.43, 0.51)
    if (leader) g.piece('ball', gold, 0.5, -0.1, 3.81 * side, 0.65, 0.95, 0.57)
  }
  if (leader && !long) g.piece('ball', hair, 4, 0.1, 0, 0.88, 0.55, 2.5)
  if (leader && s.king && s.line === 'A') {
    for (let i = 0; i < 3; i++)
      g.piece('drum', i === 1 ? bronze : gold, 0, 4.6 + i * 1.55, 0, 5 - i, 1.8, 5 - i)
    g.piece('cone', shine, 0, 10, 0, 3.1, 5.8, 3.1)
    g.piece('ball', '#b92015', 4.9, 4.7, 0, 0.65, 1, 1)
  } else if (long) {
    g.piece('ball', hair, -4, -0.4, 0, 2.6, 6.65, 4.18, -0.36)
    g.piece('drum', gold, 0, 4, 0, 4.6, 1.25, 4.46)
    g.piece('ball', cloth(s), 4.5, 4, 0, 0.74, 1.4, 1.42)
  } else if (wrap || (leader && s.king && s.line === 'K')) {
    if (s.king) g.piece('ball', gold, 4.95, 5, 0, 1.2, 1.4, 1.3)
    g.piece('ball', turban, -0.3, 4.7, 0, 5, 3.3, 4.8)
    g.piece('drum', turban, 0, 4, 0, 5.2, 2.52, 5.03, 0.25)
    g.piece('ball', hair, 2, -1.68, 0, 2.63, 2.1, 3.14)
  } else if (id === 0) {
    g.piece('ball', hair, -1, 5, 0, 4.8, 2.4, 4.84)
    g.piece('drum', gold, -2, 7.1, 0, 2, 0.83, 2)
    g.piece('ball', hair, -2, 8.8, 0, 2.6, 1.94, 2.5)
  } else {
    g.piece('ball', gold, 0, 4.15, 0, 4.94, 4.52, 4.73)
    g.piece('cone', leader ? shine : gold, 0, 7, 0, 5.25, 7.65, 5.25)
    g.piece('drum', shine, 0.16, 3.74, 0, 5.5, 0.87, 5.32)
    g.piece('drum', bronze, 0, 5.04, 0, 4.38, 0.69, 4.44)
    g.piece('cone', shine, 0, 10.65, 0, 1.56, 4.8, 1.5)
    if (leader) g.piece('cone', gold, 0, 12, 0, 1.4, 7.5, 1.4)
  }
}

// The older story timing is shared by both battle cameras. The two legs
// alternate planted feet. Weapon sockets follow the hands through each cut.
export function guard(
  g: Studio,
  s: Squad,
  kind: number,
  index: number,
  leader = false,
  mounted = false,
) {
  const m = s.motion,
    clock = m.time * 3 + s.key * 1.17 + index * 2.7
  const step = m.stride + index * 0.9
  const stride = sin(step) * m.walk
  const p = m.attack - (index % 3) * 0.017
  const wind = smooth(p / 0.29) - smooth((p - 0.29) / 0.13)
  const cut = smooth((p - 0.3) / 0.15) - smooth((p - 0.56) / 0.31)
  const draw = smooth(p / 0.26) - smooth((p - 0.29) / 0.065)
  const release = smooth((p - 0.28) / 0.025) - smooth((p - 0.33) / 0.13)
  const aim = smooth(p / 0.21) - smooth((p - 0.55) / 0.35)
  const color = cloth(s),
    shade = dark(s)
  const sash =
    leader && s.king
      ? s.line === 'A'
        ? '#126450'
        : '#c9361f'
      : leader && !s.enemy
        ? (faces[s.officer] ?? color)
        : color
  const ranged = kind === 2 || kind === 5
  const ride = mounted ? 1 : 0
  const crouch = (kind === 5 ? 2.4 : 0) + wind * 1.85 + m.hurt * 1.6
  const hip = mounted ? 0 : 16 + 0.74 * sin(clock) + Math.abs(stride) * 1.48 - crouch
  for (const j of sides) {
    const stance = 4.65 * (1 - m.walk) + 2.2 * cut
    const footX = mounted ? 1 : j * ((s.enemy ? stance : -stance) + stride * 7.9) + cut * 1.6
    const footY = mounted ? -11 : 1.4 + Math.max(0, j * cos(step)) * m.walk * 5.8
    const toe: V = [footX, footY, j * (3.7 + ride * 4)]
    const knee: V = [
      mounted ? 6 : 2.12 + footX * 0.54 + crouch * 0.4,
      (hip + footY) * 0.5 + 1,
      j * (3.84 + ride * 3.6),
    ]
    g.rod(shade, [0, hip, j * 2.8], knee, 2.88)
    g.piece('ball', color, ...knee, 2.58, 2.65, 2.5)
    g.rod(teak, toe, knee, 1.81)
    g.piece('drum', gold, knee[0], knee[1] - 0.4, knee[2], 2.56, 1.4, 2.56)
    g.piece('ball', hair, footX + 1, footY, toe[2], 3.2, 1.6, 2.02)
  }
  const lean = 0.07 - 0.19 * wind + 0.31 * cut - 0.33 * m.hurt + 0.07 * m.walk + 0.045 * sin(clock)
  g.joint(0, hip, 0, 0.04 * stride, 0.15 * stride - 0.48 * wind + 0.26 * cut, -lean)
  if (leader) {
    // Overlapping panels form a flowing mantle, attached behind the shoulders.
    g.joint(-4, 13, 0, 0, 0, -0.59 - 0.47 * m.walk)
    for (let i = 0; i < 4; i++) {
      g.joint(
        0,
        i ? -5.2 : 0,
        0,
        0.12 * sin(clock - i * 0.62),
        0,
        -0.11 + 0.16 * sin(clock - i * 0.84),
      )
      g.piece('box', i === 3 ? shade : sash, 0, -2.4, 0, 1.38, 6.5, 12 + i * 1.45)
      for (const j of sides) g.piece('box', gold, 0, -2.4, (5.85 + i * 0.72) * j, 1.56, 6.64, 0.9)
    }
    for (let i = 0; i < 5; i++) g.pop()
  }
  g.piece('skirt', shade, 0, -0.48, 0, 6.36, 8, 7.4)
  g.piece('skirt', gold, 0, -3.66, 0, 6.62, 1.6, 7.76)
  g.piece('ball', color, 0, 7.62, 0, 5.2, 8.77, 6.52)
  g.piece('skirt', leader ? gold : bronze, 0, 8, 0, 5.96, 10.6, 7.07, Math.PI)
  for (const level of [7, 10])
    g.piece('drum', gold, 0, level, 0, 5.44 + (level - 7) * 0.18, 0.7, 6.34 + (level - 7) * 0.16)
  g.piece('drum', shade, 0, 3, 0, 5.37, 2.9, 6.02)
  g.piece('drum', shine, 0, 4.63, 0, 5.41, 0.9, 5.98)
  g.piece('ball', gold, 4.8, 3, 0, 1.64, 1.92, 1.9)
  g.rod(sash, [5.2, 13.42, -4.37], [4.74, 4.94, 4.47], 1.57)
  g.piece('drum', gold, 0, 13.6, 0, 4.67, 2.3, 5.3)
  g.joint(0.76, 16.18, 0, 0, -0.14 + 0.12 * sin(clock * 0.67), lean * 0.53 + 0.026 * cos(clock))
  head(g, s, leader)
  g.pop()
  for (const j of sides) {
    const right = j === 1
    const swing = right ? -stride : stride
    const elbow: V = [3.1 - 3 * swing + wind * 1.8, 7.9 + 2.8 * wind, j * 7.92]
    const hand: V = [
      7.57 - 3 * swing + cut * 6,
      (right ? 9.3 + 1.3 * sin(clock) : 12.4 + 0.7 * cos(clock)) +
        wind * (right ? 1 : 10.5) +
        cut * 0.6,
      j * 6.6,
    ]
    if (ranged) {
      const offset = kind === 2 ? draw * 8 : 4 * release
      elbow[0] = right ? -1 - offset * 0.6 : 7 + aim * 1.55
      elbow[1] = 7 + aim * 6
      hand[0] = right ? 7.4 - offset : 13 + aim * 3
      hand[1] = 9.58 + aim * 5
      hand[2] = right ? 4.1 - aim * 3.1 : 1
    } else if (kind === 1 || mounted) {
      hand[0] = right ? 6.3 + 7 * cut : 10 + cut * 4
      hand[1] = right ? 10 + wind * 4 : 13
    }
    g.rod(color, [0, 12.65, 6 * j], elbow, 2.57)
    g.piece('ball', leader ? shine : gold, 0, 12.8, 6.32 * j, 3.98, 3.45, 3.54)
    g.rod(leader ? gold : skin, elbow, hand, 1.77)
    g.rod(
      gold,
      hand,
      [
        hand[0] * 0.68 + elbow[0] * 0.32,
        hand[1] * 0.68 + elbow[1] * 0.32,
        hand[2] * 0.68 + elbow[2] * 0.32,
      ],
      1.96,
    )
    g.piece('ball', skin, ...hand, 1.91, 2.07, 1.89)
    if (right && kind === 0 && !mounted) {
      g.joint(hand[0], hand[1], hand[2] + 1, 0, 0.68, -lean)
      shield(g, leader ? bronze : color, leader)
      g.pop()
    } else if (!right || kind === 1 || mounted) {
      if ((kind === 1 || mounted) && !right) continue
      const tilt =
        kind === 1 || mounted
          ? (mounted ? 0.63 : 1.22) - cut * 0.96 + wind * 0.43 - 0.06 * stride
          : kind === 5
            ? 0.58 * (1 - aim) + release * 0.19
            : kind === 2
              ? 0.12 + 0.05 * sin(clock)
              : 0.19
      g.joint(...hand, 0, 0, tilt + lean * 0.7)
      weapon(g, kind, wind, cut, draw, release, mounted)
      g.pop()
    }
  }
  g.pop()
}

export function pennant(g: Studio, s: Squad, x: number, y: number, z: number, k = 1) {
  g.joint(x, y, z, 0, 0, 0, k)
  g.rod(teak, [0, 0, 0], [0, 47, 0], 0.83)
  g.rod(gold, [0, 44, 0], [0, 52, 0], 1.41, 'cone')
  for (let j = 0; j < 5; j++) {
    const wave = sin(s.motion.time * 4 + s.key - j * 0.86)
    g.piece(
      'box',
      cloth(s),
      -2 - j * 4,
      38 + wave * 0.86,
      j * 0.55 * wave,
      4.6,
      11 - j * 0.46,
      1.1,
      0,
      0.18 * wave,
    )
    g.piece(
      'box',
      shine,
      -2 - j * 4,
      43.24 + wave * 0.86 - j * 0.23,
      j * 0.55 * wave,
      4.85,
      0.94,
      1.14,
      0,
      0.18 * wave,
    )
  }
  g.piece('box', gold, -7, 38, 1.9, 4, 4, 0.8, 0.77)
  g.pop()
}
