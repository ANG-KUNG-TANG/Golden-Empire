import { clamp, smooth } from '../playback'
import type { Studio } from './studio'
import type { Squad } from './motion'

// Hit beats last 1060 ms. Land on the existing damage cue, before the breach beat.
export const ignition = 0.27
export const impact = 0.525
export const recoil = (p: number) => smooth((p - ignition) / 0.06) - smooth((p - 0.36) / 0.39)
export const elevation = 0.22
export const mountHeight = 21
export const deckHeight = 6
export const bowPivot = 22
export const navalScale = 0.55
export const muzzle = 29
export const heavyScale = 1.06
export const flight = (p: number) => clamp((p - ignition) / (impact - ignition))
export function trajectory(start: number, end: number, t: number, rise: number) {
  return start + (end - start) * t + 4 * rise * t * (1 - t)
}

type Point = { x: number; y: number }
export function barrage(
  g: Studio,
  source: Squad,
  goal: Point,
  size: number,
  work: boolean,
  wet: boolean,
) {
  const p = source.motion.attack
  if (size <= 0 || p < ignition || p > 0.94) return
  const afloat = source.firing === 7
  const k = source.size * heavyScale
  const l = afloat ? navalScale : 1
  const offset = (afloat ? bowPivot - 2 : 0) + muzzle * l * Math.cos(elevation)
  const height =
    (afloat ? deckHeight + mountHeight : mountHeight) + muzzle * l * Math.sin(elevation)
  const dx = offset * k * Math.cos(source.yaw),
    dz = -offset * k * Math.sin(source.yaw)
  const a = source.x + dx,
    b = source.y + dz * Math.sin(0.425)
  const end = (work ? 18 : 9) * size
  const travel = Math.hypot(a - goal.x, b - goal.y)
  const rise = Math.min(54 * size, travel * 0.16 + 6 * size)
  const t = flight(p)
  if (p < impact) {
    // Ground displacement and elevation are independent in the orthographic camera.
    // The glowing tail samples the very same path as the shot.
    for (let j = 5; j >= 0; j--) {
      const v = t - j * 0.036
      if (v < 0) continue
      const x = a + (goal.x - a) * v,
        y = b + (goal.y - b) * v
      const h = trajectory(k * height, end, v, rise)
      g.place(x, y, size)
      if (!j) {
        g.shadow(0, 0, 4, 2)
        g.piece('ball', '#211918', 0, h / size, 0, 4.4, 4.4, 4.4)
        g.piece('spark', '#ffda83', -0.8, h / size + 2.5, 2.7, 1.55, 1.55, 1.55)
      } else {
        const r = 3.35 - j * 0.53
        g.piece('spark', j < 3 ? '#ffc467' : '#ed8243', 0, h / size, 0, r, r, r)
      }
      g.pop()
    }
  } else {
    const age = clamp((p - impact) / 0.38)
    if (age >= 1) return
    g.place(goal.x, goal.y, size)
    const r = 15 * (1 - age) ** 3
    g.piece('spark', wet ? '#dbffff' : '#ffe3a4', 0, end / size, 0, r, r, r)
    for (let j = 0; j < 14; j++) {
      const phi = j * 2.4
      const v = age * (22 + (j % 5) * 5)
      const y = trajectory(end / size, 0, age, 10 + (j % 4) * 5)
      const f = (1 - age) * ((j % 3) + 1.6)
      g.piece(
        wet ? 'flesh' : 'beam',
        wet ? '#a8e8eb' : work ? '#976647' : '#db993f',
        v * Math.cos(phi),
        y,
        v * Math.sin(phi),
        f,
        2 * f,
        f,
        phi + age * 6,
      )
    }
    g.pop()
  }
}
