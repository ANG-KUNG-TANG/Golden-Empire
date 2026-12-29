import type { Studio } from './studio'
import type { Squad } from './motion'
import { guard, pennant, dark, gold, shine } from './guard'
import { heavyScale } from './ballistics'
import { mount } from './cavalry'
import { carriage, vessel, ram } from './transport'

export function drawSquad(g: Studio, s: Squad) {
  const { kinds, officer, motion: m } = s
  const heavy =
    s.equipment === 'ram'
      ? 'ram'
      : s.firing === 6
        ? 6
        : kinds.find((k) => [3, 4, 6, 7, 8].includes(k))
  const royal = officer >= 0
  if (m.fall >= 0.995) return
  const tilt = m.fall * -1.42
  g.place(s.x, s.y, s.size * (1 - 0.59 * m.fall))
  if (!s.kit) {
    const edge = s.enemy ? '#ff966a' : s.ally ? '#6df7c0' : '#8bd4ff'
    g.piece('drum', '#22130d', 0, -3, 0, 43, 3, 36)
    g.piece('drum', s.selected ? shine : edge, 0, -1.3, 0, 43, 1.84, 36)
    g.piece('drum', dark(s), 0, -0.51, 0, s.selected ? 39 : 41, 0.9, s.selected ? 32 : 34)
    if (s.selected) g.piece('drum', gold, 0, -2.3, 0, 44, 1, 37)
  }
  const idle = (1 - m.walk) * (1 - m.hurt) * (m.attack ? 0 : 1)
  const direction = s.yaw + idle * 0.055 * Math.sin(m.time * 1.75 + s.key)
  if (heavy !== undefined) {
    g.joint(0, 0, 0, 0, direction, tilt, heavy === 3 ? 1.21 : heavyScale)
    if (heavy === 3 || heavy === 4) mount(g, s, heavy === 4)
    else if (heavy === 'ram') ram(g, s)
    else if (heavy === 7) vessel(g, s)
    else carriage(g, s, heavy === 8)
    g.pop()
  } else {
    // Let front and rear files turn in place so turning doesn't swap their ranks.
    const rows = royal
      ? [
          [-26, -14],
          [26, -14],
          [0, 8],
        ]
      : [
          [-25, -11],
          [25, -11],
          [0, 9],
        ]
    for (const [i, [x, z]] of rows.entries()) {
      const leader = i === 2 && royal
      const k = kinds[(i + 1) % 3] ?? kinds[0]
      const strike =
        s.firing === undefined ||
        k === s.firing ||
        ((s.firing === 1 || s.firing === 0) && (k === 1 || k === 0))
      const advance = (strike ? Math.sin(m.attack * Math.PI) : 0) * 4
      const step = m.walk * Math.sin(m.stride + i * 1.81) * 1.29
      const side = 1 - 0.12 * Math.abs(Math.sin(s.yaw))
      g.joint(
        x * side + Math.cos(s.yaw) * (advance + step),
        0,
        z - Math.sin(s.yaw) * (advance + step),
        0,
        direction + idle * 0.09 * Math.sin(m.time * 2.4 + i * 1.9),
        tilt,
        leader ? 1.39 : i === 2 ? 1.19 : 1.04,
      )
      g.shadow(-2, 2, 12, 6)
      guard(g, strike || leader ? s : { ...s, motion: { ...m, attack: 0 } }, k, i, leader)
      g.pop()
    }
    if (royal) {
      g.joint(s.enemy ? 27 : -27, 0, -17, 0, s.enemy ? Math.PI : 0, tilt)
      pennant(g, s, 0, 0, 0, 1.24)
      g.pop()
    }
  }
  g.pop()
}
