import type { Studio, V } from './studio'
import type { Squad } from './motion'
import { smooth } from '../playback'

export const gold = '#d6a151',
  bronze = '#794123',
  shine = '#ffe291',
  teak = '#732e17',
  hair = '#291a1b',
  iron = '#29282b',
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
  s.enemy ? '#9d251e' : s.ally ? '#06967c' : (s.palette?.[0] ?? '#244e80')
export const dark = (s: Squad) =>
  s.enemy ? '#6a1017' : s.ally ? '#004142' : (s.palette?.[2] ?? '#152940')
const sides = [-1, 1]
const sin = Math.sin,
  cos = Math.cos
function shield(g: Studio, color: string, royal: boolean, detail: boolean) {
  g.piece('rim', bronze, 0, 0, 0, 7.5, 1.2, 7.5, 0, 0, Math.PI / 2)
  g.piece('rim', gold, 0, 0, 0.64, 7.3, 0.52, 7.3, 0, 0, Math.PI / 2)
  g.piece('rim', color, 0, 0, 1, 6.55, 0.3, 6.55, 0, 0, Math.PI / 2)
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6
    if (detail) g.piece('ball', gold, 5.9 * sin(t), 5.9 * cos(t), 1.12, 0.32, 0.32, 0.29)
    if (detail && i % 3 !== 0)
      g.piece(
        'ball',
        royal ? gold : '#b49361',
        4.31 * sin(t),
        4.31 * cos(t),
        1.18,
        0.3,
        1.05,
        0.14,
        -t,
      )
    if (i % 3 === 0)
      g.piece('ball', royal ? shine : bronze, 3.25 * sin(t), 3.25 * cos(t), 1.16, 0.97, 0.97, 0.54)
  }
  g.piece('rim', gold, 0, 0, 1.2, 2.21, 0.32, 2.21, 0, 0, Math.PI / 2)
  g.piece('ball', iron, 0, 0, 1.39, 1.81, 1.81, 1.42)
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
    g.rod(gold, [1, 0, 0], [2.3, 0, 0], 1.04)
    g.rod(gold, [-5, 0, 0], [-4, 0, 0], 0.92)
    g.piece('dha', blade, 2.2, 0, 0, 1, 1, 1, -Math.PI / 2)
    g.pop()
  }
}

function head(g: Studio, s: Squad, leader: boolean, kind: number, tone: string) {
  const officer = leader ? s.officer : -1
  const archer = kind === 2 || kind === 5
  const royal = leader && s.king
  const clothCap = royal ? s.line === 'K' : officer === 1 || officer === 3 || (!leader && archer)
  const trim = leader ? gold : '#b18a4f'
  g.piece('face', tone, 0, 0, 0, 1, 1, 1)
  g.piece('flesh', hair, -1.5, 1.07, 0, 2.12, 3.37, 2.85)
  g.piece('flesh', tone, 3.06, 0.54, 0, 0.42, 1.07, 0.39, 0.19)
  g.piece('flesh', tone, 3.36, -0.12, 0, 0.45, 0.34, 0.49)
  g.piece('flesh', '#602f25', 2.92, -1.07, 0, 0.17, 0.1, 0.81)
  for (const j of sides) {
    g.piece('flesh', tone, -0.22, 0.12, 2.67 * j, 0.53, 0.96, 0.39)
    g.piece('flesh', hair, 2.87, 1.47, j * 1.17, 0.23, 0.21, 0.88, -0.04, -j * 0.42, j * 0.18)
    g.piece('flesh', '#35231e', 2.75, 1.01, j * 1.18, 0.19, 0.16, 0.54, 0, -j * 0.39)
    if (leader) {
      g.piece('ball', gold, 0, -0.86, 2.83 * j, 0.25, 0.5, 0.26)
      if (officer !== 2 && officer !== 5)
        g.piece('flesh', hair, 2.96, -0.82, 0.69 * j, 0.36, 0.24, 0.98, 0, -0.41 * j, 0.31 * j)
    }
  }
  if (clothCap) {
    const dye = royal ? '#9c241c' : leader ? '#d29a57' : cloth(s)
    for (let i = 0; i < 3; i++)
      g.piece(
        'fabric',
        i === 1 ? dark(s) : dye,
        -0.32,
        2.75 + i * 0.96,
        0,
        3.97 - i * 0.16,
        1.48,
        3.32 - i * 0.14,
        i === 1 ? -0.19 : 0.12,
      )
    g.piece('flesh', dye, -2.85, 5.18, 1.02, 2.07, 1.36, 1.54)
    g.piece('fabric', dye, -4.35, 2.18, 1.08, 0.8, 6.3, 1.13, -0.27)
    if (leader) g.piece('ball', gold, 3.45, 3.15, 0, 0.42, 0.98, 0.88)
  } else {
    const crown = royal && s.line === 'A'
    g.piece(
      'cap',
      crown ? gold : leader ? '#967038' : '#41464a',
      -0.12,
      2.05,
      0,
      1,
      crown ? 1.38 : 1,
      1,
    )
    g.piece('drum', trim, -0.12, 2.32, 0, 3.96, 0.64, 3.59)
    g.piece('drum', bronze, -0.12, 2.83, 0, 3.84, 0.31, 3.51)
    g.piece('drum', trim, -0.12, 5.88, 0, 1.45, 0.52, 1.39)
    g.piece('cone', trim, -0.12, 7.12, 0, 0.77, 2.4, 0.77)
    for (const j of sides) {
      g.piece('skirt', iron, -1.43, 0.91, j * 2.61, 1.34, 3.39, 0.54, -0.11, 0, j * 0.15)
      g.piece('drum', trim, -1.45, -0.71, 2.86 * j, 1.33, 0.31, 0.53)
    }
    if (leader) {
      g.piece('ball', shine, 3.75, 2.72, 0, 0.4, 1.3, 1.02)
      g.piece('ball', '#9c1610', 4.05, 2.72, 0, 0.3, 0.69, 0.56)
      g.piece('cone', gold, -0.12, 8.8, 0, 0.87, 4.63, 0.87)
    }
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
  // Cull subpixel trim at map scale while keeping every joint animated.
  const detail = (s.size ?? 2) >= 1.45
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
  const tone = [skin, '#ac633d', '#975634', '#bd7850'][(s.key + index) & 3]
  const hip = mounted ? 0 : 21 + 0.16 * sin(clock) - Math.abs(stride) * 1.28 - crouch
  for (const j of sides) {
    const stance = 4.65 * (1 - m.walk) + 2.2 * cut
    const footX = mounted ? 1 : j * (-stance + stride * 7.9) + cut * 1.6
    const footY = mounted ? -11 : 1.4 + Math.max(0, j * cos(step)) * m.walk * 5.8
    const toe: V = [footX, footY, j * (2.82 + ride * 5)]
    const knee: V = [
      mounted ? 6 : 2.12 + footX * 0.54 + crouch * 0.4,
      (hip + footY) * 0.5 + 1,
      j * (2.97 + ride * 4.6),
    ]
    g.rod(shade, [0, hip, j * 2.54], knee, 2.24, 'fabric')
    g.piece('flesh', shade, ...knee, 1.92, 2.05, 1.94)
    g.rod(tone, toe, knee, 1.78, 'shin')
    g.rod(
      shade,
      toe,
      [footX * 0.66 + knee[0] * 0.34, footY * 0.66 + knee[1] * 0.34, toe[2]],
      1.36,
      'fabric',
    )
    g.piece('fabric', color, knee[0], knee[1] - 0.74, knee[2], 1.95, 1.16, 1.95)
    g.piece('flesh', tone, footX + 1, footY - 0.14, toe[2], 2.86, 1.01, 1.36)
    g.piece('flesh', hair, footX + 1, footY - 0.91, toe[2], 3.06, 0.49, 1.46)
    if (detail)
      for (const x of [0.85, 2.36])
        g.piece(
          'fabric',
          teak,
          footX + x,
          footY - 0.1,
          toe[2],
          1.41,
          0.53,
          1.11,
          Math.PI / 2,
          0,
          Math.PI / 2,
        )
  }
  const lean = 0.07 - 0.19 * wind + 0.31 * cut - 0.33 * m.hurt + 0.07 * m.walk + 0.045 * sin(clock)
  g.joint(0, hip, 0, 0.04 * stride, 0.15 * stride - 0.48 * wind + 0.26 * cut, -lean)
  if (leader) {
    // Overlapping panels form a flowing mantle, attached behind the shoulders.
    g.joint(-4, 13, 0, 0, 0, -0.28 - 0.49 * m.walk)
    for (let i = 0; i < 4; i++) {
      g.joint(
        0,
        i ? -5.2 : 0,
        0,
        0.12 * sin(clock - i * 0.62),
        0,
        -0.05 + 0.066 * sin(clock - i * 0.84),
      )
      g.piece('box', i === 3 ? shade : sash, 0, -2.4, 0, 1.38, 6.5, 12 + i * 1.45)
      for (const j of sides) g.piece('box', gold, 0, -2.4, (5.85 + i * 0.72) * j, 1.56, 6.64, 0.9)
    }
    for (let i = 0; i < 5; i++) g.pop()
  }
  const trim = leader ? gold : '#b78a50'
  const plate = leader ? '#81512d' : ranged ? shade : '#343d43'
  g.piece('wrap', color, 0, 0, 0, 1, 1, 1)
  for (const y of [-6.35, -5.55])
    g.piece('fabric', y < -6 ? trim : shade, 0, y, 0, 5.44, 0.42, 7.42)
  g.piece('box', shade, 4.65, -2.28, 0.72, 1.01, 8.61, 3.31, 0.15)
  g.piece('box', trim, 5.22, -5.67, 0.72, 0.41, 0.46, 3.42, 0.15)
  g.piece('cuirass', plate, 0, 0, 0, 1, 1, 1)
  // Overlapping bands of dark lacquer above a wrapped waist.
  for (let i = 0; i < 4; i++) {
    const y = 4.43 + i * 1.91
    if (detail)
      for (const side of sides)
        for (const t of [0.28, 0.83]) {
          g.piece(
            'ball',
            trim,
            0.21 + (3.95 + i * 0.19) * cos(t),
            y + 0.47,
            side * (4.74 + i * 0.32) * sin(t),
            0.21,
            0.21,
            0.21,
          )
        }
    g.piece(
      'skirt',
      i % 2 ? plate : leader ? '#996539' : '#465159',
      0.21,
      y,
      0,
      3.93 + i * 0.19,
      2.24,
      4.74 + i * 0.32,
      Math.PI,
    )
    g.piece(
      'drum',
      i === 3 ? trim : iron,
      0.21,
      y + 0.86,
      0,
      3.98 + i * 0.19,
      0.27,
      4.78 + i * 0.32,
    )
  }
  g.piece('fabric', sash, 0, 2.33, 0, 4.08, 2.9, 5.02, 0.07)
  g.piece('drum', teak, 0, 2.6, 0, 4.21, 1.27, 5.15)
  g.piece('ball', trim, 4.21, 2.63, 0, 0.58, 1.04, 1.37)
  g.rod(sash, [3.75, 13.4, -3.82], [4.03, 3.64, 3.52], 1.04, 'fabric')
  g.piece('fabric', tone, 0.21, 15, 0, 1.93, 4.05, 1.94)
  g.piece('drum', trim, 0, 14.35, 0, 3.16, 0.83, 3.56)
  g.joint(0.58, 17.7, 0, 0, -0.1 + 0.08 * sin(clock * 0.67), lean * 0.53 + 0.019 * cos(clock))
  head(g, s, leader, kind, tone)
  g.pop()
  for (const j of sides) {
    const right = j === 1
    const swing = right ? -stride : stride
    const elbow: V = [3.1 - 3 * swing + wind * 1.8, 7.9 + 2.8 * wind, j * 6.43]
    const hand: V = [
      7.57 - 3 * swing + cut * 6,
      (right ? 9.3 + 1.3 * sin(clock) : 12.4 + 0.7 * cos(clock)) +
        wind * (right ? 1 : 10.5) +
        cut * 0.6,
      j * 6.21,
    ]
    if (kind === 6) {
      // Crew brace at the waist instead of performing a swordsman's cut.
      const reach = s.equipment === 'ram' ? cut : wind
      elbow[0] = 4 + reach * 2
      elbow[1] = 7 + reach
      hand[0] = 9 + reach * 3
      hand[1] = (right ? 8 : 10) + reach * 1.6
      hand[2] = j * 4.6
    } else if (ranged) {
      const offset = kind === 2 ? draw * 8 : 4 * release
      elbow[0] = right ? -1 - offset * 0.6 : 7 + aim * 1.55
      elbow[1] = 7 + aim * 6
      hand[0] = right ? 7 - offset + 3 * aim : 13 + aim * 3
      hand[1] = 9.58 + aim * 5 - (right && kind === 2 ? 0.94 : 0)
      hand[2] = right ? 1.66 - aim * 0.66 : 1
    } else if (kind === 1 || mounted) {
      hand[0] = right ? 2.75 + 9 * cut : 5.3 + cut * 2
      hand[1] = right ? 10 + wind * 4 : 6.1 + cut * 3
      hand[2] = right ? 8.4 : -6.35
    } else if (right && kind === 0) {
      hand[0] = 4.24 + cut * 3.1
      hand[1] = 7.2 + 0.45 * sin(clock) + wind * 2
      hand[2] = 7.1
    }
    g.rod(color, [0, 12.65, 5.21 * j], elbow, 1.77, 'fabric')
    for (let i = 0; i < 3; i++) {
      g.piece(
        'skirt',
        i === 0 ? trim : plate,
        0.58 + i * 0.52,
        13.69 - i * 1.31,
        (5.25 + i * 0.38) * j,
        2.77,
        1.93,
        2.18,
        -0.12,
        0,
        -j * 0.14,
      )
      g.piece(
        'drum',
        trim,
        0.58 + i * 0.52,
        12.86 - i * 1.31,
        (5.25 + i * 0.38) * j,
        2.78,
        0.26,
        2.21,
        -0.12,
      )
    }
    g.rod(tone, elbow, hand, 1.49, 'skirt')
    g.rod(
      gold,
      hand,
      [
        hand[0] * 0.68 + elbow[0] * 0.32,
        hand[1] * 0.68 + elbow[1] * 0.32,
        hand[2] * 0.68 + elbow[2] * 0.32,
      ],
      1.36,
    )
    g.piece('flesh', tone, ...hand, 1.08, 1.39, 1.03)
    if (detail)
      for (let k = 0; k < 4; k++)
        g.piece('flesh', tone, hand[0] + 0.75, hand[1] - 0.92 + k * 0.57, hand[2], 0.64, 0.34, 0.89)
    g.piece(
      'flesh',
      tone,
      hand[0] + 0.35,
      hand[1] + 0.74,
      hand[2] - 0.74 * j,
      0.86,
      0.59,
      0.43,
      0.42,
    )

    if (kind === 6 && s.equipment !== 'ram' && !right && s.kinds.includes(6)) {
      g.joint(...hand, 0, -0.25, -0.34 - 0.34 * wind + 0.72 * cut)
      g.rod(teak, [-6, 0, 0], [12, 0, 0], 0.6)
      g.rod(iron, [11, 0, 0], [13, 0, 0], 0.91)
      g.piece('ball', gold, 13, 0, 0, 0.83, 0.85, 0.85)
      g.pop()
    } else if (right && kind === 0 && !mounted) {
      g.joint(hand[0], hand[1], hand[2] + 1, 0, 0.84, -lean)
      shield(g, leader ? bronze : color, leader, detail)
      g.pop()
    } else if (!right || kind === 1 || mounted) {
      if ((kind === 1 || mounted) && !right) {
        if (!mounted) {
          g.joint(...hand, 0, 2.35, 0, 0.69)
          shield(g, shade, false, detail)
          g.pop()
        }
        continue
      }
      const tilt =
        kind === 1 || mounted
          ? (mounted ? 0.63 : 1.29) - cut * 0.96 + wind * 0.43 - 0.06 * stride
          : kind === 5
            ? 0.58 * (1 - aim) + release * 0.19
            : kind === 2
              ? 0.12 + 0.05 * sin(clock)
              : 0.19
      g.joint(...hand, 0, kind === 1 && !mounted ? 0.08 * (1 - cut) : 0, tilt + lean * 0.7)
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
