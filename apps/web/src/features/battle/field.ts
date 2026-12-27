import type { Studio } from './living/studio'
import { drawSquad } from './living/ranks'
import { course, facing, marchAt, turn } from './living/motion'
import { actOf } from './command/chronicle'
import { waterway, pathRoad, companyIcon } from './terrainArt'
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
type Sheet = HTMLImageElement | HTMLCanvasElement
export type BattleArt = Record<
  'landforms' | 'citadels' | 'companies' | 'regional' | 'opponents',
  Sheet
>

// Apply the enemy palette once. Per-soldier filters otherwise run on every animation frame.
export function enemyColors(source: HTMLImageElement): Sheet {
  const canvas = document.createElement('canvas')
  canvas.width = source.naturalWidth
  canvas.height = source.naturalHeight
  const c = canvas.getContext('2d')
  if (!c) return source
  // Swap blue cloth for scarlet without tinting skin, gold or stone.
  c.drawImage(source, 0, 0)
  const pixels = c.getImageData(0, 0, canvas.width, canvas.height),
    rgba = pixels.data
  for (let i = 0; i < rgba.length; i += 4) {
    if (!rgba[i + 3]) continue
    const blue = Math.max(0, rgba[i + 2] - Math.max(rgba[i], rgba[i + 1]))
    rgba[i] += blue * 1.7
    rgba[i + 1] -= blue * 0.32
    rgba[i + 2] -= blue * 1.27
  }
  c.putImageData(pixels, 0, 0)
  return canvas
}

function stamp(
  c: Context,
  sheet: Sheet,
  cols: number,
  id: number,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const sw = sheet.width / cols,
    sh = sheet.height / cols
  c.drawImage(sheet, sw * (id % cols), sh * Math.floor(id / cols), sw, sh, x - w / 2, y - h, w, h)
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
export function paintGround(c: Context, atlas: HTMLImageElement, marks: Markers, art?: BattleArt) {
  const { units, options, busy, target } = marks
  const board = maps[marks.mission]
  const region = actOf(marks.mission + 1)
  const local = region >= 0 && region < 4
  const terrain = board.terrain.join('').split('')
  c.clearRect(0, 0, width, height)
  const reachable = new Set(busy ? [] : options?.moves.map((m) => m.path.at(-1)))
  c.lineJoin = 'round'
  c.lineCap = 'round'
  if (terrain.includes('r')) {
    const road = terrain
      .flatMap((tile, n) => (tile === 'r' || tile === 'b' ? [center(n)] : []))
      .sort((a, b) => a.x - b.x)
    if (road.length > 1) {
      const first = road[0],
        last = road[road.length - 1]
      const end = terrain.findIndex((t, i) => t === 'o' && i % 9 === 8 && center(i).x > last.x)
      pathRoad(
        c,
        [{ x: 0, y: first.y + 31 }, ...road, end >= 0 ? center(end) : { x: width, y: last.y + 13 }],
        marks.mission + 7,
        11,
      )
    }
  }
  const stream = terrain.flatMap((tile, n) => {
    if (tile !== 'w' && tile !== 'b') return []
    const { x, y } = center(n)
    return [{ x: x + (Math.floor(n / 9) % 2 ? -15 : 15), y }]
  })
  if (stream.length > 1) {
    waterway(c, stream, width, 0, height, marks.mission + 1)
    for (const [n, tile] of terrain.entries()) {
      if (tile !== 'b') continue
      const { x, y } = center(n)
      if (art) {
        c.save()
        c.translate(x, y)
        c.rotate(0.32)
        stamp(c, art.landforms, 2, 3, 0, 45, 122, 100)
        c.restore()
      } else {
        for (let i = -6; i <= 6; i++)
          line(c, [x + 8 * i, y - 13, x + 8 * i, y + 13], i % 2 ? '#b6793d' : '#efba75', 7)
      }
      if (marks.mission === 9) destination(c, x, y + 23, `${coord(n)} · Ford`)
    }
  }
  for (let n = 0; n < terrain.length; n++) {
    hex(c, n)
    c.strokeStyle = '#34290850'
    c.lineWidth = 1.45
    c.stroke()
    c.strokeStyle = '#fff1c284'
    c.lineWidth = 0.74
    c.stroke()
    if (reachable.has(n)) {
      c.fillStyle = '#0b7f9935'
      c.fill()
      c.strokeStyle = '#b3ffff88'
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
    if (tile === 'm' && art) {
      stamp(
        c,
        local ? art.regional : art.landforms,
        local ? 4 : 2,
        local ? region * 4 : 0,
        x,
        y + 22,
        occupied ? 66 : 102,
        occupied ? 53 : 80,
      )
      destination(c, x, y + 25, 'Ridge · 3')
    } else if (tile === 'm') {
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
    if (tile === 't' && art && !marks.north.breached) {
      stamp(c, art.citadels, 3, 3, x, y + 16, 94, 78)
    } else if (tile === 't' && atlas.naturalWidth) {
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
      if (art) {
        stamp(
          c,
          local ? art.regional : art.landforms,
          local ? 4 : 2,
          (local ? region * 4 : 0) + (hill ? 2 : 1),
          x + dx,
          y + 20,
          w,
          h * 1.08,
        )
      } else if (atlas.naturalWidth) {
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
    if (art && (site || tile === 'o') && tile !== 't') {
      const city = board.goals.includes(n) && n % 9 >= 6
      const scale = occupied && !site ? 0.65 : 1
      if (city && local)
        stamp(c, art.regional, 4, region * 4 + 3, x, y + 21, scale * 105, scale * 83)
      else stamp(c, art.citadels, 3, city ? 0 : 1, x, y + 21, scale * 101, scale * 88)
    } else if (site && atlas.naturalWidth && tile !== 't') {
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
  let yaw = facing(u.enemy)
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
    const walk = marchAt(beat.path, p, center, yaw)
    m.direction = Math.sign(Math.cos(walk.yaw)) || m.direction
    m.walk = walk.walk
    m.stride = walk.stride
    x = walk.x
    y = walk.y
    yaw = turn(walk.yaw, yaw, smooth((p - 0.8) / 0.2))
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
      yaw = turn(yaw, course(a, b), smooth(p / 0.16) - smooth((p - 0.77) / 0.23))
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
      if (u.id !== 'cart') yaw = turn(yaw, course(b, a), smooth(p / 0.21) - smooth((p - 0.7) / 0.3))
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
  return { x, y, u: { ...u, hp }, m, yaw }
}

// Each rank advances separately, preserving the move, recoil and impact times of the story animation.

function company(c: Context, art: BattleArt, u: Unit, m: Motion, mission: number) {
  const leader = u.id === 'bayin' || u.id === 'king',
    horse = u.kind === 'U05',
    tusk = u.kind === 'U06'
  const royal = horse || tusk || leader
  const id = companyIcon(u.kind, leader)

  shadow(c, 1, 8, 39, 12)
  oval(c, 0, 6, 35, 10, u.enemy ? '#751b13ed' : '#143e66ed', u.enemy ? '#fb9b7e' : '#8edcff', 1.5)
  c.save()
  c.scale(m.direction, 1)
  const sheet = u.enemy ? art.opponents : art.companies
  const mount = horse || tusk
  const rank = royal || id === 6 || id === 9 ? [0] : [-1, 1, 0]
  for (const i of rank) {
    const step = m.walk * Math.sin(m.stride + i * 1.2)
    const h = mount ? 82 : leader ? 72 : id === 6 || id === 9 ? 82 : 54
    const advance = (1 - 0.28 * Math.abs(i)) * m.attack
    const size = sheet.width / 4
    c.drawImage(
      sheet,
      size * (id % 4),
      size * Math.floor(id / 4),
      size,
      size,
      i * 22 + step * 1.4 + advance * (id === 6 ? -5 : 9) - h / 2,
      (id === 6 || id === 9 ? 21 : 12) - Math.abs(i) * 9 - 2 * Math.abs(step) - advance * 3 - h,
      h,
      h,
    )
  }
  c.restore()
  c.save()
  c.scale(u.enemy ? -1 : 1, 1)
  c.translate(-29, 0)
  standard(
    c,
    m.time,
    u.enemy,
    leader,
    false,
    mission === 16 && !u.enemy && tusk,
    mission >= 18 && u.enemy,
  )
  if (leader && u.kit.includes('W09')) {
    c.translate(51, -8)
    standard(c, m.time, false, true, true)
  }
  c.restore()
  return true
}
export function paintUnits(
  c: Context,
  marks: Markers,
  pose: Pose,
  time: number,
  art?: BattleArt,
  studio?: Studio,
) {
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
  for (const { x, y, u, m, yaw } of troops) {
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
    if (u.kind !== 'Site') {
      if (studio) {
        const kind =
          u.id === 'cart'
            ? 8
            : ((
                { U03: 1, U04: 2, U05: 3, U06: 4, U07: 5, U08: 6, U09: 7 } as Record<string, number>
              )[u.kind] ?? 0)
        const officer = u.id === 'bayin' ? 6 : u.id === 'king' ? 7 : -1
        const weapon = officer >= 0 && kind === 0 && u.kit.includes('W02') ? 1 : kind
        drawSquad(studio, {
          x,
          y: y + 8,
          size: 0.96,
          yaw,
          key: u.at,
          officer,
          enemy: u.enemy,
          ally: u.id === 'ally',
          selected: u.id === marks.actor,
          kinds: [weapon],
          motion: m,
          kit: u.kit,
        })
      } else if (!art || !company(c, art, u, m, marks.mission))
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
    } else if (marks.mission === 16) {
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
        art && u.kind !== 'Site' && !marks.linked.includes(u.id) && !u.reload ? y + 20 : y - 47,
        u,
        !marks.busy && marks.actor === u.id,
        !marks.busy && !!marks.options?.attacks.some((a) => a.target === u.id),
      )
  }
  if (beat?.type === 'attack') {
    const a = center(beat.actor.at),
      b = center(beat.victim.at)
    if (p < 0.32) {
      c.save()
      c.globalAlpha = 1 - p / 0.32
      c.setLineDash([15, 7])
      oval(c, b.x, b.y, 51 - p * 57, 32 - p * 34, 'transparent', '#ffe395', 2.4)
      c.restore()
    }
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
