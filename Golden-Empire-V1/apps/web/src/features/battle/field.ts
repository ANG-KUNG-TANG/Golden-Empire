import maps from '../../../../../content/campaigns/B01-board.json'
import { clamp, smooth, impact } from './playback'
import type { Battle, Unit, BattleView } from '../../adapters/wasm/battle'
import {
  oval,
  shadow,
  formation,
  standard,
  clash,
  line,
  type Motion,
  type Context,
} from './miniatures'
import type { Pose } from './useEffects'

export { maps }
export const width = 1000,
  height = 450
export const pitch = 100,
  hexHeight = 78
export const names: Record<string, string> = {
  bayin: 'Bayinnaung',
  shot: 'Matchlocks',
  gun: 'Artillery',
  ally: 'Allied spearmen',
  watch: 'Relief guard',
  tusk: 'Lan Na elephants',
  warden: 'Gate guard',
  garrison: 'Garrison',
  marksmen: 'Hill archers',
  horse: 'Cavalry',
  captain: 'Captain',
  refuge: 'Refuge',
  ward: 'Weavers',
  market: 'Market',
  reserve: 'Reserve',
  guard: 'Infantry',
  bow: 'Archers',
  king: 'Tabinshwehti',
  spear: 'Spearmen',
  flank: 'Vanguard',
  cart: 'Supply cart',
  scout: 'Scouts',
  raider: 'Raiders',
}
export const ground: Record<string, string> = {
  '.': 'Plain',
  r: 'Road',
  o: 'Gate',
  w: 'River',
  b: 'Bridge',
  h: 'Hill',
  m: 'Mountain',
  t: 'Fort',
  f: 'Forest',
}
export const coord = (n: number) => String.fromCharCode(65 + (n % 9)) + (1 + Math.floor(n / 9))
export function center(n: number) {
  const row = Math.floor(n / 9)
  return {
    x: width / 2 + ((n % 9) - 4.25 + (row % 2) * 0.5) * pitch,
    y: height / 2 + (row - 2.5) * hexHeight * 0.75,
  }
}
export type Markers = {
  north: Battle['north']
  linked: string[]
  mission: number
  actor: string
  target?: number
  options?: NonNullable<BattleView['options']>[string]
  units: Unit[]
  busy: boolean
}
function hex(c: Context, n: number, s = 1) {
  const { x, y } = center(n)
  const h = hexHeight * 0.5 * s,
    w = pitch * 0.5 * s
  c.beginPath()
  c.moveTo(x, y - h)
  c.lineTo(x + w, y - h * 0.5)
  c.lineTo(x + w, y + h * 0.5)
  c.lineTo(x, y + h)
  c.lineTo(x - w, y + h * 0.5)
  c.lineTo(x - w, y - h * 0.5)
  c.closePath()
}
function ring(c: Context, x: number, y: number, color: string, border: string, w: number) {
  c.save()
  c.shadowBlur = 12
  c.shadowColor = color
  oval(c, x, y, w, 20, '#21160d35', border, 4)
  oval(c, x, y, w, 20, 'transparent', color, 2.4)
  oval(c, x, y, w - 3, 17, 'transparent', color, 1)
  c.restore()
}
function destination(c: Context, x: number, y: number, text: string) {
  c.save()
  c.translate(x, y)
  c.fillStyle = '#422a12ef'
  c.strokeStyle = '#ffe396'
  c.lineWidth = 1
  c.beginPath()
  c.roundRect(-30, -8, 60, 16, 3)
  c.fill()
  c.stroke()
  c.fillStyle = '#ffeeba'
  c.font = 'bold 10px Inter,sans-serif'
  c.textAlign = 'center'
  c.fillText(text, 0, 3.5)
  c.restore()
}

// Retain the terrain and route between frames. Only redraw when the order,
// camera resolution or art changes.
export function paintGround(c: Context, atlas: HTMLImageElement, marks: Markers) {
  const { units, options, busy, target } = marks
  const board = maps[marks.mission]
  const terrain = board.terrain.join('').split('')
  c.clearRect(0, 0, width, height)
  const reachable = new Set(busy ? [] : options?.moves.map((m) => m.path.at(-1)))
  c.lineJoin = 'round'
  c.lineCap = 'round'
  if (marks.mission === 9) {
    // Keep the current within the six river hexes. Draw both crossings on their centers.
    const bank = (y: number) =>
      500 - 18 * Math.cos(((y - center(4).y) * Math.PI) / 58.5) + 3 * Math.sin(y / 14)
    const river = Array.from({ length: 100 }, (_, j) => j * 5 - 20).flatMap((y) => [bank(y), y])
    for (const [tone, size] of [
      ['#493d24', 87],
      ['#b89652', 82],
      ['#a0cbb4', 74],
      ['#3b787b', 69],
      ['#306a77', 54],
      ['#265a6a', 29],
    ] as const)
      line(c, river, tone, size)
    for (let j = 0; j < 120; j++) {
      const y = j * 3.83,
        offset = 27 * Math.sin(j * 257)
      line(
        c,
        [bank(y) + offset, y, bank(y + 2) + offset + 5, y + 1, bank(y + 3) + offset + 9, y],
        j % 2 ? '#d6fff057' : '#c3e4d040',
        1.2,
      )
      if (j % 4 === 0) {
        const x = bank(y) + (j % 8 === 0 ? 42 : -42)
        oval(c, x, y, 4 + (j % 3), 2 + (j % 3), '#715e32', '#d2b278', 0.7)
        line(
          c,
          [x - 3, y, x - 6, y - 5, x, y, x + 1, y - 9, x + 1, y, x + 5, y - 5],
          '#535721',
          1.3,
        )
      }
    }
    for (const n of [4, 22]) {
      const { x, y } = center(n)
      for (let i = -6; i <= 6; i++)
        line(c, [x + i * 8, y - 14, x + i * 8, y + 14], i % 2 ? '#aa733e' : '#d8a65b', 7)
      for (const k of [-15, 15]) line(c, [x - 52, y + k, x + 52, y + k], '#482819', 3)
      destination(c, x, y + 23, `${coord(n)} · Ford`)
    }
  }
  if (marks.mission === 14 || marks.mission === 18) {
    const river = Array.from({ length: 6 }, (_, i) =>
      center((marks.mission === 18 ? 4 : 3) + i * 9),
    )
    const points = [river[0].x, -5, ...river.flatMap((p) => [p.x, p.y]), river[5].x, height + 5]
    line(c, points, '#534b28', 80)
    line(c, points, '#71acad', 72)
    line(c, points, '#217478', 64)
    for (const n of marks.mission === 18 ? [22, 40] : [21, 39]) {
      const { x, y } = center(n)
      for (let j = -6; j <= 6; j++)
        line(c, [x + 8 * j, y - 15, x + 8 * j, y + 15], j % 2 ? '#bb8648' : '#d7b170', 7)
      for (const dy of [-15, 15]) line(c, [x - 52, y + dy, x + 52, y + dy], '#482819', 3)
    }
  }
  if (marks.mission === 2) {
    const bank = (y: number) =>
      500 - 25 * Math.cos(((y - center(4).y) / (hexHeight * 0.75)) * Math.PI)
    const river = Array.from({ length: 111 }, (_, j) => j * 5 - 50).flatMap((y) => [bank(y), y])
    for (const [stroke, w] of [
      ['#594529', 103],
      ['#ccab66', 94],
      ['#97d4bb', 86],
      ['#427f83', 79],
      ['#2d6874', 64],
    ] as const)
      line(c, river, stroke, w)
    for (let j = 0; j < 100; j++) {
      const y = j * 4.55,
        x = bank(y) + Math.sin(j * 23) * 28
      line(c, [x, y, x + 5, y - 1, x + 9, y], '#cdf2dd70', 1)
    }
    const { x, y } = center(22)
    for (let i = -7; i <= 7; i++)
      line(c, [x + i * 8, y - 16, x + i * 8, y + 16], i % 2 ? '#ab7138' : '#d19b55', 7)
    for (const k of [-17, 17]) line(c, [x - 59, y + k, x + 59, y + k], '#4b2a17', 4)
    if (atlas.naturalWidth) {
      const d = atlas.naturalWidth / 2
      c.drawImage(atlas, d, d, d, d, 824, 126, 92, 83)
    }
  }
  for (let n = 0; n < terrain.length; n++) {
    hex(c, n)
    c.strokeStyle = '#34290850'
    c.lineWidth = 1.45
    c.stroke()
    c.strokeStyle = '#fffcd664'
    c.lineWidth = 0.74
    c.stroke()
    if (reachable.has(n)) {
      c.fillStyle = '#0b7f9959'
      c.fill()
      c.strokeStyle = '#b3ffffbd'
      c.lineWidth = 1.25
      c.stroke()
    }
    if (n === target && !busy) {
      hex(c, n, 0.965)
      c.fillStyle = '#ffdd682d'
      c.fill()
      c.strokeStyle = '#fff6a1'
      c.lineWidth = 2.8
      c.stroke()
    }
  }
  for (const [n, tile] of terrain.entries()) {
    const { x, y } = center(n)
    const occupied = units.some((u) => u.hp > 0 && u.at === n)
    if (tile === 'm') {
      c.save()
      c.translate(x, y + 6)
      for (const [dx, dy, peak] of [
        [-19, 1, 28],
        [17, 3, 36],
        [0, 10, 50],
      ]) {
        const apex = dy - peak
        c.beginPath()
        c.moveTo(dx - 24, dy)
        c.lineTo(dx, apex)
        c.lineTo(dx + 24, dy)
        c.closePath()
        c.fillStyle = '#756746'
        c.fill()
        c.strokeStyle = '#443c28'
        c.stroke()
        c.beginPath()
        c.moveTo(dx, apex)
        c.lineTo(dx + 24, dy)
        c.lineTo(dx - 4, dy)
        c.closePath()
        c.fillStyle = '#3e4536'
        c.fill()
        line(c, [dx - 13, dy - peak * 0.48, dx, apex, dx + 5, apex + 10], '#e8d8a6', 2)
      }
      c.restore()
      destination(c, x, y + 25, 'Ridge · 3')
    }
    if (marks.mission === 9 && n === 12) {
      if (!marks.north.depot) {
        for (const [dx, dy] of [
          [-13, 0],
          [6, 1],
          [-3, -14],
        ]) {
          c.fillStyle = '#b57637'
          c.fillRect(x + dx, y + dy - 14, 16, 14)
          c.strokeStyle = '#4f2c14'
          c.lineWidth = 1.8
          c.strokeRect(x + dx, y + dy - 14, 16, 14)
          line(c, [x + dx, y + dy - 14, x + dx + 16, y + dy], '#f2bf71', 2)
        }
      }
      destination(c, x, y + 22, marks.north.depot ? 'D2 · Empty' : 'D2 · +3')
    }
    if (tile === 't' && atlas.naturalWidth) {
      const s = atlas.naturalWidth / 2
      c.save()
      if (marks.north.breached) c.globalAlpha = 0.55
      c.drawImage(
        atlas,
        s,
        s,
        s,
        s,
        x - 44,
        y - (marks.north.breached ? 22 : 59),
        91,
        marks.north.breached ? 34 : 77,
      )
      c.restore()
    }
    if (tile === 'f' || tile === 'h') {
      const hill = tile === 'h',
        palm = !hill && n % 3 !== 1
      const w = occupied ? 49 : hill ? 89 : n % 2 ? 86 : 80
      const h = w * (hill ? 0.59 : palm ? 0.84 : 0.81)
      const dx = occupied ? 23 : 0
      shadow(c, x + dx + 3, y + 10, w * 0.51, h * 0.188)
      if (atlas.naturalWidth) {
        const s = atlas.naturalWidth / 2
        c.drawImage(atlas, hill ? s : 0, palm ? s : 0, s, s, x + dx - w * 0.5, y + 20 - h, w, h)
      } else {
        oval(c, x + dx, y, w * 0.32, h * 0.32, hill ? '#807759' : '#264b2b', '#eccb78')
        destination(c, x + dx, y, ground[tile])
      }
    }
    if (reachable.has(n)) {
      const offset = tile === 'f' || tile === 'h' ? 10 : 0
      oval(c, x, y + offset, 4.4, 3.7, '#bdffff', '#105c69', 1.6)
      oval(c, x, y + offset, 6.2, 5.25, 'transparent', '#ccffffb0', 0.9)
    }
    const site = units.find((u) => u.kind === 'Site' && u.hp && u.at === n)
    if (site && atlas.naturalWidth) {
      const s = atlas.naturalWidth / 2
      c.drawImage(atlas, s, s, s, s, x - 37, y - 44, 74, 63)
    }
    if (board.goals.includes(n) || site) {
      const control = marks.mission >= 10 ? marks.north.control[board.goals.indexOf(n)] : 0
      ring(
        c,
        x,
        y + 4,
        control === 1 ? '#60f3e1' : control === -1 ? '#ff694a' : '#ffdf5b',
        '#73441a',
        40,
      )
      destination(
        c,
        x,
        y + 25,
        coord(n) +
          (marks.mission === 20
            ? n === 43
              ? ' · Ferry'
              : ' · Watch'
            : marks.mission === 22 && site
              ? ` · ${names[site.id]}`
              : tile === 't'
                ? marks.north.breached
                  ? ' · Open'
                  : ' · Fort'
                : marks.mission === 9
                  ? ' · Exit'
                  : marks.mission === 14
                    ? ' · Gate'
                    : marks.mission === 16
                      ? site
                        ? ` · ${names[site.id]}`
                        : ' · Relief'
                      : marks.mission >= 10
                        ? control === 1
                          ? ' · Held'
                          : control === -1
                            ? ' · Foe'
                            : ' · Post'
                        : site
                          ? ` · ${names[site.id]}`
                          : marks.mission === 8
                            ? n === 24
                              ? ' · Court'
                              : ' · Trust'
                            : marks.mission === 6
                              ? ' · Prome'
                              : tile === 'b'
                                ? ' · Bridge'
                                : tile === 'o'
                                  ? ' · Gate'
                                  : ' · Hold'),
      )
    }
    if (occupied && !busy) {
      const unit = units.find((u) => u.hp > 0 && u.at === n)
      if (unit?.id === marks.actor) ring(c, x, y + 8, '#fff49c', '#975719', 46)
      if (options?.attacks.some((a) => a.target === unit?.id)) {
        hex(c, n, 0.945)
        c.strokeStyle = '#ff4522'
        c.lineWidth = 3
        c.stroke()
        c.fillStyle = '#d723153b'
        c.fill()
        ring(c, x, y + 8, '#ff6b46', '#790d09', 44)
      }
    }
  }
  const route = !busy && options?.moves.find((m) => m.path.at(-1) === target)
  if (route) {
    const points = route.path.map(center)
    const path = points.flatMap(({ x, y }) => [x, y])
    c.setLineDash([5, 7])
    line(c, path, '#062e32', 5.1)
    line(c, path, '#b0ffff', 2.9)
    c.setLineDash([])
    const a = points[points.length - 2],
      b = points[points.length - 1]
    c.save()
    c.translate(b.x, b.y)
    c.rotate(Math.atan2(b.y - a.y, b.x - a.x))
    line(c, [-10, -8, 1, 0, -10, 8], '#0b5058', 6)
    line(c, [-10, -8, 1, 0, -10, 8], '#c5ffff', 3)
    c.restore()
  }
}
function badge(c: Context, x: number, y: number, u: Unit, selected: boolean, canHit: boolean) {
  c.save()
  c.translate(x, y)
  const gold = selected ? '#fff89c' : '#e8c589'
  const base = u.enemy ? '#861a12' : '#103f69'
  const bright = u.enemy ? '#ff6541' : '#4bdaf8'
  c.beginPath()
  c.roundRect(-21, -8, 42, 15, 3)
  c.fillStyle = base
  c.fill()
  c.lineWidth = 1.15
  c.strokeStyle = gold
  c.stroke()
  c.fillStyle = '#fdf4d8'
  c.font = 'bold 10.4px Inter, sans-serif'
  c.textAlign = 'center'
  c.fillText(String(u.hp), 0, 2.2)
  line(c, [-18, 5, 18, 5], '#230f0d', 2.6)
  line(c, [-18, 5, -18 + 0.36 * u.hp, 5], bright, 2.45)
  if (canHit) {
    oval(c, -26, -1, 8, 8, '#b32514', '#fff0a4', 1.2)
    c.fillStyle = '#fff7cc'
    c.font = 'bold 12px Inter,sans-serif'
    c.fillText('!', -26, 3)
  }
  c.restore()
}

function animate(u: Unit, pose: Pose, time: number) {
  const { beat, progress: p } = pose
  let { x, y } = center(u.at)
  const m: Motion = {
    time,
    walk: 0,
    stride: 0,
    attack: 0,
    hurt: 0,
    fall: 0,
    direction: u.enemy ? -1 : 1,
    slope: 0,
    initialHp: u.hp,
    hp: u.hp,
    loss: 0,
  }
  let hp = u.hp
  if (beat?.type === 'move' && beat.actor.id === u.id) {
    const t = (0.62 * p + 0.38 * smooth(p)) * (beat.path.length - 1)
    const i = Math.min(Math.floor(t), beat.path.length - 2)
    const a = center(beat.path[i]),
      b = center(beat.path[i + 1])
    m.direction = Math.sign(b.x - a.x) || m.direction
    m.walk = clamp(Math.min(p, 1 - p) * 10)
    m.stride = t * Math.PI * 3.5
    x = a.x + (b.x - a.x) * (t - i)
    y = a.y + (b.y - a.y) * (t - i)
  }
  if (beat?.type === 'attack') {
    const a = center(beat.actor.at),
      b = center(beat.victim.at)
    const dx = b.x - a.x,
      dy = b.y - a.y
    if (beat.actor.id === u.id) {
      const amount =
        u.range > 1
          ? 0
          : -0.065 * smooth(p / 0.18) +
            0.43 * smooth((p - 0.18) / 0.24) -
            0.365 * smooth((p - 0.61) / 0.33)
      x += dx * amount
      y += dy * amount
      m.attack = p
      m.walk =
        p < 0.45
          ? smooth(p / 0.2) - smooth((p - 0.33) / 0.12)
          : smooth((p - 0.57) / 0.16) - smooth((p - 0.81) / 0.14)
      m.stride = p * Math.PI * 5
      m.direction = Math.sign(dx)
      m.slope = dy / 60
      if (u.range > 1) m.walk = 0
    } else if (beat.victim.id === u.id) {
      if (u.id !== 'cart') m.direction = -Math.sign(dx)
      if (p >= impact) {
        hp -= beat.damage
        m.hp = hp
        m.loss = smooth((p - impact) / 0.45)
        m.hurt = smooth((p - impact) / 0.075) - smooth((p - impact - 0.09) / 0.24)
        x += Math.sign(dx) * m.hurt * 10
        y += Math.sign(dy) * m.hurt * 6
        if (hp <= 0) m.fall = smooth((p - impact) / 0.51)
      }
    }
  }
  return { x, y, u: { ...u, hp }, m }
}

export function paintUnits(c: Context, marks: Markers, pose: Pose, time: number) {
  c.clearRect(0, 0, width, height)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const { beat, progress: p } = pose
  const troops = (beat?.before ?? marks.units)
    .filter((u) => u.hp > 0)
    .map((u) => animate(u, pose, time))
    .sort((a, b) => a.y - b.y)
  const pair = troops.filter((t) => marks.linked.includes(t.u.id) && t.u.hp)
  if (pair.length === 2) {
    c.save()
    c.setLineDash([6, 5])
    line(c, [pair[0].x, pair[0].y, pair[1].x, pair[1].y], '#ffe38a', 3)
    c.restore()
    for (const t of pair) ring(c, t.x, t.y + 4, '#fff2a1', '#ae5d11', 39)
  }
  for (const goal of maps[marks.mission].goals) {
    const gate = center(goal)
    if (troops.some((t) => t.u.at === goal)) continue
    c.save()
    c.translate(gate.x + 24, gate.y - 1)
    standard(c, time, false, false, true)
    c.restore()
  }
  for (const { x, y, u, m } of troops) {
    c.save()
    c.translate(x, y + 5)
    c.globalAlpha = 1 - m.fall
    if (m.walk > 0) {
      for (let j = 0; j < 12; j++) {
        const phase = (p * 2.6 + j * 0.327) % 1
        c.globalAlpha = m.walk * (1 - phase) * 0.52
        oval(
          c,
          (j % 2 ? 9 : -18) - m.direction * phase * 32,
          12 - Math.sin(j * 24) * 9 - phase * 9,
          3 + phase * 11,
          1 + phase * 6,
          '#f7ce89',
        )
      }
      c.globalAlpha = 1
    }
    if (u.kind !== 'Site')
      formation(
        c,
        u.id,
        u.enemy,
        m,
        u.kind,
        u.kit,
        marks.mission === 16,
        marks.mission >= 18 && u.enemy,
        u.reload > 0,
      )
    else if (marks.mission === 16) {
      c.translate(32, 0)
      c.scale(0.68, 0.68)
      standard(c, time, false, false, false, true)
    }
    c.restore()
  }
  for (const { x, y, u } of troops) {
    if (!beat && u.hp > 0 && (u.reload || marks.linked.includes(u.id)))
      destination(c, x, y + 24, u.reload ? 'Reload' : '↑ 8%')
    if (u.hp > 0 && (beat?.type !== 'attack' || u.id === beat.actor.id || u.id === beat.victim.id))
      badge(
        c,
        x,
        y - 47,
        u,
        !marks.busy && marks.actor === u.id,
        !marks.busy && !!marks.options?.attacks.some((a) => a.target === u.id),
      )
  }
  if (beat?.type === 'attack') {
    const a = center(beat.actor.at),
      b = center(beat.victim.at)
    c.save()
    if (beat.actor.kind === 'U04' && p > 0.16 && p < impact) {
      const t = (p - 0.16) / (impact - 0.16)
      for (const k of [-1, 0, 1]) {
        const x = a.x + (b.x - a.x) * t + k * 9,
          y = a.y + (b.y - a.y) * t - 18 - 140 * t * (1 - t) + k * 6
        c.save()
        c.translate(x, y)
        c.rotate(Math.atan2(b.y - a.y - 140 + 280 * t, b.x - a.x))
        line(c, [-28, 0, 0, 0], '#fff0b99c', 2)
        line(c, [-15, 0, 0, 0], '#381b0d', 1.6)
        line(c, [-4, -2, 1, 0, -4, 2], '#fff3c6', 1.5)
        c.restore()
      }
    }
    if (['U07', 'U08'].includes(beat.actor.kind) && p > 0.22 && p < 0.83) {
      const heavy = beat.actor.kind === 'U08'
      const theta = Math.atan2(b.y - a.y, b.x - a.x)
      const t = clamp((p - 0.22) / (impact - 0.22))
      const dx = Math.cos(theta) * 38,
        dy = Math.sin(theta) * 38
      const fade = clamp((0.83 - p) * 2)
      c.save()
      if (p < impact) {
        const x = a.x + dx + (b.x - a.x - dx) * t,
          y = a.y + dy + (b.y - a.y - dy) * t - 14
        line(c, [x - 15 * Math.cos(theta), y - 15 * Math.sin(theta), x, y], '#ffecb3', 2.5)
        if (heavy) oval(c, x, y, 4.5, 4.5, '#30291c', '#ffa749')
      }
      c.translate(a.x + dx, a.y + dy - 15)
      if (p < 0.32) oval(c, 0, 0, heavy ? 14 : 7, 7, '#ffdc86bf')
      for (let k = 0; k < (heavy ? 10 : 6); k++) {
        c.globalAlpha = fade * 0.46
        const drift = (p - 0.22) * 48
        oval(
          c,
          Math.cos(k * 3.8) * drift * 0.7 + drift * 0.34,
          -drift * (0.7 + k * 0.08),
          6 + drift * 0.37,
          6 + drift * 0.31,
          k % 2 ? '#efe9da' : '#a7a19a',
        )
      }
      c.restore()
    }
    c.translate(b.x, b.y - 4)
    clash(c, b.x - a.x, b.y - a.y, p, beat.damage, beat.actor.range > 1)
    c.restore()
  }
}
