import type { Command } from '../roads/dynasty'
import type { Motion } from '../miniatures'
import { clamp, smooth } from '../playback'
import { at, site, arms, type Theater, type Company } from '../command/theater'
import { cell, duration } from '../command/Motion'
import type { Beat } from '../command/orders'

export type Squad = {
  x: number
  y: number
  size: number
  key: number
  yaw: number
  officer: number
  enemy: boolean
  ally: boolean
  selected: boolean
  kinds: number[]
  motion: Motion
  firing?: number
  equipment?: 'ram' | 'barge'
  loaded?: boolean
  kit?: string[]
  line?: string
  king?: boolean
  palette?: string[]
}
export const facing = (enemy: boolean) => (enemy ? -Math.PI + 0.44 : -0.44)
export const turn = (a: number, b: number, t: number) =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t
const angle = (dx: number, dy: number) => Math.atan2(-dy / 0.48, dx)
export function course(a: { x: number; y: number }, b: { x: number; y: number }) {
  return angle(b.x - a.x, b.y - a.y)
}
export function marchAt(
  path: number[],
  p: number,
  cellAt: (n: number) => { x: number; y: number },
  start: number,
) {
  const steps = path.length - 1
  const t = (0.62 * p + 0.38 * smooth(p)) * steps
  const i = Math.min(Math.floor(t), steps - 1)
  const a = cellAt(path[i]),
    b = cellAt(path[i + 1])
  const yaw = course(a, b)
  const prior = i ? course(cellAt(path[i - 1]), a) : start
  return {
    x: a.x + (b.x - a.x) * (t - i),
    y: a.y + (b.y - a.y) * (t - i),
    stride: t * Math.PI * 3.5,
    walk: clamp(Math.min(p, 1 - p) * 10),
    yaw: turn(prior, yaw, smooth((t - i) / 0.25)),
  }
}
export function tacticalSquad(
  s: Theater,
  u: Company,
  selected: number,
  time: number,
  beat: Beat | undefined,
  elapsed: number,
): Squad {
  const p = beat ? clamp(elapsed / duration(beat)) : 0
  const enemy = u.side === 'Enemy'
  const m: Motion = {
    time,
    walk: 0,
    stride: 0,
    attack: 0,
    hurt: 0,
    fall: 0,
    direction: enemy ? -1 : 1,
    slope: 0,
    initialHp: 100,
    hp: 100,
    loss: 0,
  }
  const era = 'dynasty' in s ? (s.dynasty as Command | undefined) : undefined
  const shot: Squad = {
    equipment:
      'role' in u
        ? u.role === 'Breach team'
          ? 'ram'
          : u.role === 'Barge'
            ? 'barge'
            : undefined
        : undefined,
    loaded: 'cargo' in u && !!u.cargo,
    line: era?.id[0],
    king: !!era && s.commander === u.id,
    palette: era?.palette,
    ...cell(s, u.at),
    size: site(s, u.at) ? 0.83 : 1,
    key: u.id,
    officer: u.general,
    enemy,
    ally: u.side === 'Ally',
    yaw: facing(enemy),
    selected: selected === u.at,
    kinds: 'cart' in u && u.cart ? [8] : u.slots.map((k) => k.kind),
    motion: m,
  }
  if (!beat) return shot
  const source = beat.from === u.at,
    target = beat.to === u.at
  const a = cell(s, beat.from),
    b = cell(s, beat.to)
  const dx = b.x - a.x,
    dy = b.y - a.y
  const move = beat.kind === 'march' && source,
    deploy = beat.kind === 'deploy' && target
  if (move || deploy) {
    const path = beat.path ?? [beat.from, beat.to]
    if (path.length < 2) return shot
    const walk = marchAt(path, p, (n) => cell(s, n), shot.yaw)
    shot.x = walk.x
    shot.y = walk.y
    shot.size = deploy ? 0.45 + 0.55 * smooth(p / 0.38) : 1
    shot.yaw = turn(walk.yaw, shot.yaw, smooth((p - 0.82) / 0.18))
    m.walk = walk.walk
    m.stride = walk.stride
  } else if (beat.kind === 'hit') {
    if (source && beat.weapon !== undefined && at(s, beat.from)?.side === beat.side) {
      shot.firing = beat.weapon
      const melee = arms[beat.weapon].range === 1
      const drive = smooth((p - 0.2) / 0.31) - smooth((p - 0.59) / 0.41)
      const lunge = melee
        ? -0.08 * (smooth(p / 0.18) - smooth((p - 0.18) / 0.15)) + 0.57 * drive
        : -0.023 * (smooth((p - 0.31) / 0.07) - smooth((p - 0.4) / 0.32))
      shot.x += dx * lunge
      shot.y += dy * lunge
      shot.yaw = turn(shot.yaw, angle(dx, dy), smooth(p / 0.16) - smooth((p - 0.78) / 0.22))
      m.walk = melee ? Math.min(1, Math.sin(p * Math.PI) * 1.2) : 0
      m.stride = p * Math.PI * 5
      m.attack = melee ? p * 0.87 : p
    } else if (target && !beat.work) {
      shot.yaw = turn(shot.yaw, angle(-dx, -dy), smooth(p / 0.22) - smooth((p - 0.72) / 0.28))
      m.hurt = smooth((p - 0.5) / 0.09) - smooth((p - 0.63) / 0.3)
      shot.x += Math.sign(dx) * m.hurt * 10
      shot.y += Math.sign(dy) * m.hurt * 6
      const health = u.slots.reduce((sum, k) => sum + k.hp, 0)
      if (Number(beat.value.slice(1)) >= health) m.fall = smooth((p - 0.57) / 0.42)
    }
  } else if ((beat.kind === 'assign' || beat.kind === 'skill') && target)
    m.attack = 0.25 * Math.sin(Math.PI * p)
  return shot
}
