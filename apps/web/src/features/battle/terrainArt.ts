import { asset } from '../../catalog'
import { artRegion } from './command/chronicle'

export type Point = { x: number; y: number }
type Brush = CanvasRenderingContext2D

// Quadrants are assigned by act, including the five interleaved tactical IDs.
export function provinceStyle(act: number, shade = 'linear-gradient(#10211911,#121d2140)') {
  return {
    backgroundImage: `${shade}, ${paint('provinces')}`,
    backgroundSize: '100% 100%, 201% 202%',
    backgroundPosition: `center, ${quadrant(act)}`,
  }
}
function quadrant(act: number) {
  return `${act % 2 ? 'right' : 'left'} ${act < 2 ? 'top' : 'bottom'}`
}
export function landscapeStyle(mission: number) {
  const act = artRegion(mission)
  if (act === 5)
    return {
      backgroundImage: `linear-gradient(135deg, #103d4522, transparent 48%, #33201530), ${paint('frontier')}`,
      backgroundSize: '100% 100%, 100% 100%',
      backgroundPosition: 'center',
    }
  if (act < 0 || act >= 4)
    return {
      backgroundImage: paint('floodlands'),
      backgroundSize: '100% 201%',
      backgroundPosition: 'center bottom',
    }
  const color = ['#647523', '#955732', '#894224', '#1f5754'][act]
  const angle = [92, 116, 153, 220, 44][mission % 5]
  return {
    backgroundImage: `linear-gradient(${angle}deg,${color}20,transparent 60%,#0e171f25), ${paint('battle-seasons')}`,
    backgroundSize: '100% 100%, 201% 201%',
    backgroundPosition: `center, ${quadrant(act)}`,
  }
}
export function regiment(id: number) {
  return {
    backgroundImage: paint('vanguard'),
    backgroundSize: '400% 300%',
    backgroundPosition: `${((id % 4) * 100) / 3}% ${Math.floor(id / 4) * 50}%`,
    backgroundRepeat: 'no-repeat',
  }
}
export function companyIcon(kind: string, leader = false) {
  if (kind === 'U06') return leader ? 10 : 5
  if (kind === 'U05') return leader ? 11 : 4
  if (leader && kind === 'U02') return 8
  return (
    ({ U01: 0, U02: 0, U03: 1, U04: 2, U07: 3, U08: 6, U09: 7, Cart: 9 } as Record<string, number>)[
      kind
    ] ?? 0
  )
}
export function regimentId(kind: number, officer = false) {
  if (officer && kind === 4) return 10
  if (officer && kind === 3) return 11
  if (officer && kind === 0) return 8
  return [0, 1, 2, 4, 5, 3, 6, 7][kind] ?? 0
}

// A single URL keeps large inlined sheets out of the styles of individual soldiers.
const paints = new Map<string, string>()
export function paint(sheet: string) {
  const cached = paints.get(sheet)
  if (cached) return cached
  let { url } = asset(sheet)
  const prefix = 'data:image/webp;base64,'
  if (url.startsWith(prefix)) {
    const binary = atob(url.slice(prefix.length)),
      bytes = new Uint8Array(binary.length)
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
    url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }))
  }
  const bg = `url(${url})`
  paints.set(sheet, bg)
  return bg
}

function dice(seed: number) {
  let state = seed + 2026
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

// Interpolate through the playable hexes. A smooth strip of sand follows
// each bank independently, so the width can change as the river turns.
function winding(points: Point[], y: number) {
  let i = 0
  while (i < points.length - 2 && points[i + 1].y < y) i++
  const a = points[i],
    b = points[i + 1],
    p = points[i - 1] ?? a,
    q = points[i + 2] ?? b
  const t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y)))
  return (
    a.x +
    0.5 *
      t *
      (b.x - p.x + t * (2 * p.x - 5 * a.x + 4 * b.x - q.x + t * (3 * (a.x - b.x) + q.x - p.x)))
  )
}

export function pathRoad(c: Brush, points: Point[], seed: number, size = 11) {
  const random = dice(seed),
    line = new Path2D()
  line.moveTo(points[0].x, points[0].y)
  const spots: Point[] = []
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]
    const vx = b.x - a.x,
      vy = b.y - a.y,
      len = Math.max(1, Math.hypot(vx, vy))
    const bend = (random() - 0.5) * Math.min(55, len * 0.24)
    for (let d = 0; d <= Math.ceil(len); d += 1) {
      const k = d / len
      const delta = bend * Math.sin(k * Math.PI) + Math.sin(10 * k) * 1.5
      const x = a.x + k * vx - (delta * vy) / len,
        y = a.y + k * vy + (delta * vx) / len
      line.lineTo(x, y)
      spots.push({ x, y })
    }
  }
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const [stroke, scale] of [
    ['#80613944', 1.6],
    ['#6d532958', 1.14],
    ['#d7aa7bbd', 1],
    ['#e3c18c60', 0.66],
    ['#7e5d3933', 0.3],
  ] as const) {
    c.lineWidth = size * scale
    c.strokeStyle = stroke
    c.stroke(line)
  }
  for (const { x, y } of spots) {
    c.fillStyle = random() > 0.45 ? '#714d2c59' : '#ffefd576'
    c.fillRect(
      x + (random() - 0.5) * size * 1.8,
      y + (random() - 0.5) * size * 1.4,
      1 + random() * 2,
      1.2,
    )
  }
  c.restore()
}

const rivers = [
  ['#afc5ad', '#548d86', '#346b6c', '#254e56'],
  ['#cdc39a', '#8f9f86', '#688b80', '#39605b'],
  ['#b6ccbb', '#679b9f', '#406c7c', '#243f54'],
  ['#a1c4ac', '#529990', '#356d71', '#235054'],
  ['#c5b893', '#829f91', '#4a787a', '#254e5a'],
  ['#cca575', '#918b66', '#597d70', '#2d5861'],
]

// The bank scatter and glints are seeded so that zoom, rerenders and replays
// never move a rock or a reed into a different position.
export function waterway(
  c: Brush,
  channel: Point[],
  w: number,
  top: number,
  bottom: number,
  mission: number,
  coast?: number,
) {
  if (!channel.length) return
  const random = dice(mission * 173 + channel.length)
  const tint = rivers[artRegion(mission)]
  const first = channel[0],
    last = channel.at(-1) ?? first
  const curve = [
    { x: first.x + 96, y: top - 50 },
    { x: first.x - 35, y: top + (first.y - top) * 0.46 },
    ...channel,
    { x: last.x + 35, y: bottom + 60 },
  ]
  const river = (y: number) => winding(curve, y)
  const swell = (t: number) =>
    Math.cos(t / 31 + mission) * 3.6 + Math.sin(t / 15) * 1.6 + Math.cos(t / 6.1) * 0.9
  const surf = (x: number) => (coast ?? bottom) + swell(x) * 1.3 + Math.sin(x / 86 + mission) * 9
  const left: Point[] = [],
    right: Point[] = [],
    beach: Point[] = []
  for (let y = top; y <= bottom + 4; y += 2) {
    const x = river(y),
      radius =
        (41 + Math.cos(y / 48) * 3) *
        (y < first.y ? 0.38 + (0.62 * (y - top)) / (first.y - top) : 1)
    left.push({ x: x - radius + swell(y) + (random() - 0.5) * 2.8, y })
    right.push({ x: x + radius + swell(y + 123) + (random() - 0.5) * 2.8, y })
  }
  if (coast !== undefined)
    for (let x = -4; x <= w + 4; x += 2) beach.push({ x, y: surf(x) + (random() - 0.5) * 3 })
  function shape(pad: number) {
    const path = new Path2D()
    for (const p of left) path.lineTo(p.x - pad, p.y)
    for (let i = right.length - 1; i >= 0; i--) path.lineTo(right[i].x + pad, right[i].y)
    path.closePath()
    if (beach.length) {
      path.moveTo(w + 5, bottom + 5)
      for (let i = beach.length - 1; i >= 0; i--) path.lineTo(beach[i].x, beach[i].y - pad)
      path.lineTo(-4, bottom + 5)
      path.closePath()
    }
    return path
  }
  c.save()
  const water = c.createLinearGradient(0, top, 0, bottom)
  for (let i = 0; i < tint.length; i++) water.addColorStop([0, 0.24, 0.61, 1][i], tint[i])
  for (const [n, color] of [
    [18, '#352f1536'],
    [13, '#4a512abe'],
    [10, '#a8955b'],
    [6, '#ceb682'],
    [3, '#e0cda2'],
    [1, '#d6e0bf'],
    [0, '#87aa99'],
    [-3, tint[1]],
    [-8, water],
  ] as const) {
    c.fillStyle = color
    c.fill(shape(n))
  }
  c.save()
  c.clip(shape(0))
  for (let i = 0; i < (bottom - top) * 2.3; i++) {
    const ocean = coast !== undefined && random() < 0.43
    const y =
      ocean && coast !== undefined
        ? coast + random() * (bottom - coast)
        : top + random() * (bottom - top)
    const x = ocean ? random() * w : river(y) + random() * 94 - 47
    const n = 2 + random() ** 4 * 23
    c.strokeStyle = random() < 0.45 ? '#172f3655' : random() < 0.93 ? '#e4ead334' : '#fffad4a5'
    c.lineWidth = 0.35 + random() * 0.9
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + n * 0.48, y - 1.6, x + n, y - n * 0.07)
    c.stroke()
  }
  c.restore()
  for (const bank of [left, right, beach]) {
    const dx = bank === left ? -1 : bank === right ? 1 : 0,
      dy = bank === beach ? -1 : 0
    for (const p of bank) {
      if (
        (coast !== undefined && bank !== beach && p.y > surf(p.x) - 10) ||
        (bank === beach && Math.abs(p.x - river(p.y)) < 51)
      )
        continue
      const d = random() * 18 - 3
      const x = p.x + d * dx,
        y = p.y + d * dy
      c.fillStyle = d > 9 ? '#493f2899' : '#6c55394d'
      c.fillRect(x, y, 1.5 + random() * 2, 1.1)
      if (random() < 0.06) {
        const radius = random() * 4 + 1.5
        c.fillStyle = '#45452f'
        c.beginPath()
        c.ellipse(x, y, radius, radius * 0.64, 0, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = '#c5b586'
        c.fillRect(x - radius * 0.6, y - radius * 0.52, radius, 1.6)
      }
      if (random() < 0.14 && d > 6) {
        for (let k = -3; k <= 3; k++) {
          c.strokeStyle = k % 2 ? '#465329' : '#a8a15a'
          c.lineWidth = 1.4
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + k * 1.7, y - 2 - random() * 8)
          c.stroke()
        }
      }
    }
  }
  c.restore()
}
