import type { Studio, V } from './studio'
import type { Squad } from './motion'
import { gold, shine, bronze, teak, hair, cloth, dark, guard } from './guard'
import { smooth } from '../playback'
const sides = [-1, 1]
const sin = Math.sin,
  cos = Math.cos
export function mount(g: Studio, s: Squad, tusk: boolean) {
  const m = s.motion,
    time = m.time + s.key * 0.39,
    chief = s.officer >= 0
  const ivory = chief ? '#f1daae' : '#736b65'
  const hide = tusk ? ivory : chief ? '#ebd4b2' : '#86412b'
  const edge = tusk ? '#77655f' : teak
  const color = cloth(s)
  const bump = smooth(m.attack / 0.48) - smooth((m.attack - 0.58) / 0.29)
  const lift = Math.abs(sin(m.stride)) * m.walk * (tusk ? 1.53 : 2.94)
  const body = 25 + lift + 0.43 * sin(time * 2.31)
  g.shadow(-3, 0, 34, 14)
  // Legs keep the far and near pairs out of phase, with fixed hooves at rest.
  for (const j of sides)
    for (const i of sides) {
      // Elephants walk in four beats. Horses trot in diagonal pairs.
      const step =
        m.stride +
        (tusk ? (j === 1 ? Math.PI : 0) + (i === 1 ? Math.PI / 2 : 0) : j === i ? Math.PI : 0)
      const x = i * (tusk ? 15 : 13),
        z = j * (tusk ? 8 : 6)
      const gait = m.walk * sin(step),
        rise = Math.max(0, cos(step)) * m.walk
      const toe: V = [x + gait * (tusk ? 5 : 10) + i * 2, 2 + rise * (tusk ? 4 : 8), z]
      const knee: V = [x + gait * 4 + i * (tusk ? 1 : 3 + rise * 5), 12 + rise * 3, z]
      const r = tusk ? 4.84 : 2.32
      g.rod(hide, knee, [x, body, z], r * 1.22, 'haunch')
      g.piece('ball', hide, ...knee, r, r * 1.24, r)
      g.rod(hide, knee, toe, r, 'fetlock')
      if (tusk) {
        for (const nail of [-1, 0, 1])
          g.piece(
            'ball',
            '#c3ac8c',
            toe[0] + 4.9 - 0.6 * Math.abs(nail),
            toe[1] - 0.6,
            z + nail * 2,
            0.85,
            1,
            0.95,
          )
      } else g.piece('ball', edge, toe[0], toe[1] + 2, z, 2.45, 2.6, 2.3)
      g.piece('ball', tusk ? '#ae9479' : hair, ...toe, r * 1.15, 2.32, r * 1.09)
    }
  g.joint(0, body, 0, 0.043 * sin(m.stride) * m.walk, 0, 0.16 * bump - 0.1 * m.hurt)
  g.piece('barrel', hide, 0, 0, 0, tusk ? 1.42 : 1, tusk ? 1.1 : 1, tusk ? 1.62 : 1, -Math.PI / 2)
  for (const side of sides)
    g.piece('ball', hide, 13, -1, side * (tusk ? 8 : 5), 7, 9, tusk ? 6 : 4, -0.24)
  g.joint(-21, 2, 0, 0.23 * sin(time * 2.2), 0, -0.35 - 0.6 * m.walk)
  g.rod(tusk ? edge : hair, [0, 0, 0], [0, -19, 0], tusk ? 1.1 : 3.6, 'skirt')
  g.piece('ball', hair, 0, -17, 0, 2.2, 4.8, 2)
  g.pop()
  // Woven saddle blanket with a stepped gold border.
  for (const j of sides) {
    const z = j * (tusk ? 14 : 9)
    g.piece('box', dark(s), -2, 1, z, 26, 20, 1.3)
    g.piece('box', gold, -2, 1, z + j, 24, 18, 1.2)
    g.piece('textile', color, -2, 1, z + 1.7 * j, 0.87, 0.82, 1)
    for (const side of sides)
      g.piece('box', shine, -2 + side * 8, 1, z + 2.2 * j, 2.5, 2.5, 0.55, Math.PI / 4)
    g.piece('box', gold, -2, 1, z + 2 * j, 7, 7, 0.88, 0.78)
    g.piece('ball', bronze, -2, 1, z + 2.5 * j, 2.6, 2.6, 1.1)
    for (let i = -5; i <= 5; i++)
      g.piece(
        'box',
        gold,
        -2 + i * 2,
        -10.4 + sin(time * 3 + i) * 0.55,
        z,
        1.28,
        4.5,
        1.24,
        0.08 * sin(time * 3 + i),
      )
  }
  if (tusk) {
    // Reuse the training elephant's six-segment curl, ear flare and head lift.
    g.joint(21, 6, 0, 0, 0, 0.04 * sin(time * 2) + bump * 0.27 - 0.075 * m.walk)
    g.piece('bull', hide, 0, 0, 0, 1, 1, 1)
    g.piece('ball', color, 4, 8, 0, 11.23, 6.3, 11.91)
    g.piece('ball', gold, 5, 9, 0, 11.23, 4.9, 11.94)
    g.piece('box', gold, 14, 6, 0, 2.5, 8, 8, 0, 0, 0.78)
    for (const j of sides) {
      g.piece('ball', hair, 11, 1, 8 * j, 1, 0.85, 0.9)
      const fan = j * (0.25 + 0.15 * sin(time * 2) + bump * 0.47)
      g.piece('pinna', hide, -4, 0, j * 11, 1, 1, 1, 0.23, fan)
      g.piece('pinna', '#996e5c', -4, 0, j * 12, 0.78, 0.83, 0.65, 0.23, fan)
      g.rod(bronze, [7, 6, j * 9], [12, 3, j * 8], 0.52)
      g.rod(gold, [8, -4, 7 * j], [13, -7, 7 * j], 2.48)
      g.rod('#fff6d5', [12, -6.6, 7 * j], [19, -9, 7 * j], 1.94, 'skirt')
      g.rod('#fff6d5', [18, -9, 7 * j], [28, -6, 7 * j], 1.56, 'cone')
    }
    g.joint(11, -3, 0)
    const bend = [0.25, -0.14, -0.25, 0.1, 0.48, 0.82]
    bend.forEach((v, i) => {
      g.joint(
        0,
        i ? -4 : 0,
        0,
        0.085 * sin(time * 2 - i * 0.34),
        0,
        v + 0.06 * sin(time * 2 - i * 0.43) + bump * 0.235,
      )
      const width = 4.6 - i * 0.51
      g.piece('trunk', hide, 0, -2, 0, width, 5.5, width)
      if (i === 5) g.piece('ball', edge, 0, -4.7, 0, 1.35, 0.35, 1.25)
    })
    for (let i = 0; i < 8; i++) g.pop()
    g.piece('box', teak, -4, 14, 0, 24, 5, 21)
    g.piece('box', gold, -4, 17, 0, 25, 1.56, 21.89)
    for (const j of sides) {
      for (let k = -2; k <= 2; k++) g.piece('box', teak, -4 + k * 5, 21, j * 10, 1.65, 7, 1.65)
      g.piece('box', bronze, -4, 21, j * 10, 23, 1.2, 1.3)
      g.piece('box', gold, -4, 25, j * 10, 25, 2.16, 2.36)
      for (const i of sides) g.piece('cone', shine, -4 + i * 11.4, 29, j * 10, 1.95, 8, 1.83)
    }
    g.rod(bronze, [-11, 22, 0], [-11, 49, 0], 1.08)
    g.piece('cone', gold, -11, 49, 0, 19, 9, 19)
    g.piece('drum', bronze, -11, 44.86, 0, 19, 1.43, 19)
    g.piece('cone', shine, -11, 54, 0, 4, 9, 4)
    for (let i = 0; i < 14; i++)
      g.piece(
        'cone',
        gold,
        -11 + 18.5 * cos(i * 0.45),
        43,
        18.5 * sin(i * 0.45),
        1.1,
        4.5,
        1.05,
        Math.PI,
      )
    g.joint(14, 14, 0, 0, 0, 0, 0.5)
    guard(g, s, 1, 1, false, true)
    g.pop()
  } else {
    g.joint(13, 5, 0, 0, 0, 0.06 * sin(time * 2) + 0.1 * m.walk * sin(m.stride) - 0.26 * bump)
    g.piece('crest', hide, 0, 0, 0, 1, 1, 1)
    for (let k = 0; k < 7; k++)
      g.piece('ball', hair, -8 + k * 2.06, 2 + k * 2.6, 0, 2.5, 4.6, 2.5, -0.58)
    g.piece('equine', hide, 0, 0, 0, 1, 1, 1)
    g.piece('ball', '#402a23', 18, 5, 0, 4.35, 3, 3.8)
    g.piece('drum', bronze, 16.3, 8, 0, 4.55, 1.35, 4.05, 0.67)
    for (const j of sides) {
      g.piece('cone', hide, 7, 23, j * 3.1, 2.24, 7, 1.37, 0.19)
      g.piece('ball', hair, 13, 15, 4.5 * j, 0.94, 0.85, 0.7)
      g.rod(gold, [8, 21, 5 * j], [19, 8, 4 * j], 0.78)
      g.piece('ball', hair, 20.8, 5.4, 2.45 * j, 1, 0.65, 0.45)
      const slack: V = [5, 6 + sin(time * 3) * 0.5, 7 * j]
      g.rod(teak, [19, 7, 4 * j], slack, 0.48)
      g.rod(teak, slack, [-10, 13, 5 * j], 0.48)
      g.piece('ball', shine, 19, 7, j * 4, 1.1, 1.1, 0.6)
    }
    g.pop()
  }
  g.joint(tusk ? -3 : -2, tusk ? 23 : 11, 0, 0, 0, -0.08 * bump - 0.05 * m.walk, 0.79)
  guard(g, s, 1, 0, chief, true)
  g.pop()
  g.pop()
}
