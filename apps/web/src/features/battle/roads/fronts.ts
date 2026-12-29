import { distance, neighbors, type Ground } from '../command/theater'
import { frontActOf, frontLevels } from './atlas'
import { deploy } from './fields'
import { add, spawn, terrain, troop, work, type Field, type Work } from './model'
import { plan } from './strategy'

// A road can pass through a gate, but never paints a shortcut over water.
// Trace hex by hex so the painted junctions match the actual movement graph.
function road(s: Field, ...stops: number[]) {
  const line = [stops[0]]
  for (const end of stops.slice(1)) {
    const start = line[line.length - 1]
    const prev = new Map([[start, start]])
    const queue = [start]
    for (const n of queue) {
      if (prev.has(end)) break
      for (const k of neighbors(s, n).sort((a, b) => distance(s, a, end) - distance(s, b, end))) {
        if (prev.has(k) || !terrain(s, false, k)) continue
        prev.set(k, n)
        queue.push(k)
      }
    }
    if (!prev.has(end)) throw Error(`No route in B${s.mission}/${s.level} to ${end}`)
    const leg: number[] = []
    for (let k = end; k !== start; k = prev.get(k) as number) leg.push(k)
    line.push(...leg.reverse())
  }
  s.roads.push(line)
}

// Keep the gate, its defenders and scripted convoy in the same local formation.
// Even offsets preserve odd-row hex adjacency, including at the quays.
export function openFront(m: number, level = 1, token = false): Field {
  if (!Number.isInteger(level) || level < 1 || level > frontLevels(m))
    throw Error('Unknown front or level')
  const s = deploy(m, level, token)
  const { width: w, height: h, terrain: old } = s
  const sea = old.includes('Sea') ? 2 : 0
  const fixed = level === 1 && (m === 10 || m === 24)
  const seed = 17 * m + level * 7
  const act = frontActOf(m)
  const west = fixed ? 0 : 3 + (seed % 2)
  const north = fixed ? 0 : sea ? 4 + 2 * (seed % 2) : 2 + 2 * (seed % 2)
  const width = w + (fixed ? 8 : 7 + ((m + level) % 3) + (level >= 6 ? 1 : 0))
  const land = h - sea + north + (m === 10 && fixed ? 5 : sea ? 0 : 2 + (seed % 3))
  const mid = west + (w - 1) / 2
  const at = (x: number, y: number) => x + y * width
  const remap = (n: number) => (n < 0 ? n : at((n % w) + west, Math.floor(n / w) + north))
  const row = (n: number) => Math.floor(n / width)
  const main = row(remap(s.home))
  s.width = width
  s.height = land + sea
  s.home = remap(s.home)
  s.target = remap(s.target)
  s.exit = remap(s.exit)
  s.cache = remap(s.cache)
  s.papers = s.papers.map(remap)
  s.targets = s.targets.map(remap)
  for (const p of [...s.units, ...s.structures]) p.at = remap(p.at)
  s.terrain = Array(width * s.height).fill('Plain')
  s.river = Array(s.height).fill(mid)
  const bend = seed % 4 < 2 ? 1 : -1
  // Follow connected hex edges above and below the old crossings.
  for (let y = north - 1; y >= 0; y--)
    s.river[y] = s.river[y + 1] + (y % 2 ? Math.min(0, bend) : Math.max(0, bend))
  for (let y = north + h - sea; y < land; y++)
    s.river[y] = s.river[y - 1] + (y % 2 ? Math.min(0, -bend) : Math.max(0, -bend))
  const outer = north >= 4 ? 1 : sea ? 0 : land - 2
  const ridge = act === 2 || act === 3 || act === 7
  for (let n = 0; n < s.terrain.length; n++) {
    const x = n % width,
      y = row(n)
    if (y >= land) {
      s.terrain[n] = 'Sea'
      continue
    }
    if (x === s.river[y]) {
      s.terrain[n] = y === outer ? 'Bridge' : 'River'
      continue
    }
    const patch =
      Math.sin((x + seed) * 1.12) + Math.cos((y - seed) * 1.38) + Math.sin((x - y + act) * 0.72)
    const g: Ground =
      patch > 1.9 && ridge ? 'Mountain' : patch > 1.2 ? 'Hill' : patch < -0.93 ? 'Forest' : 'Plain'
    s.terrain[n] = g
  }
  old.forEach((g, i) => {
    s.terrain[remap(i)] = g
  })
  // On the short coastal opening add a second crossing below the first ford.
  if (m === 24 && fixed) s.terrain[at(mid, 5)] = 'Bridge'
  // A low spur gives each flank a distinct approach. Keep a pass on either side.
  for (const x of [west - 1, west + w + 1]) {
    if (x < 1 || x >= width - 1) continue
    const y = 1 + ((seed + x * 3) % (land - 4))
    for (let k = 0; k < (ridge ? 3 : 2); k++) s.terrain[at(x, y + k)] = 'Mountain'
  }
  s.roads = []
  const free = (n: number) =>
    terrain(s, false, n) &&
    s.terrain[n] !== 'Bridge' &&
    !troop(s, n) &&
    !work(s, n) &&
    n !== s.exit &&
    n !== s.cache &&
    !s.papers.includes(n)
  function settle(x: number, y: number, name: string, side: Work['side'], kind: 'City' | 'Town') {
    const center = at(x, y)
    const n = s.terrain
      .map((_, i) => i)
      .filter((i) => free(i) && neighbors(s, i).some(free))
      .sort(
        (a, b) =>
          distance(s, a, center) - distance(s, b, center) ||
          Math.abs(row(a) - y) - Math.abs(row(b) - y),
      )[0]
    s.terrain[n] = 'Plain'
    const town = add(s, n, name, side, kind, kind === 'City' ? 150 : 85)
    town.income = kind === 'City' ? 10 : 8
    if (kind === 'City') town.train = 'land'
    return n
  }
  const flip = (m + Math.floor(level / 2)) % 2 === 0
  const high = 1 + ((m + 2 * level) % Math.max(1, north - 1)),
    low = land - 2 - (sea ? 0 : seed % 2)
  const near = settle(1, flip ? land - 2 : 1, 'West city', 'You', 'City')
  const far = settle(
    width - 2,
    flip ? 1 + (m % 3) : land - 2 - (level % 3),
    'East city',
    'Enemy',
    'City',
  )
  const upper = settle(
    s.river[high] - 3,
    high,
    ridge ? 'Teak town' : 'Rice town',
    'Neutral',
    'Town',
  )
  const lower = settle(s.river[low] - 2, low, sea ? 'Shore town' : 'Palm town', 'Neutral', 'Town')
  const market = settle(width - 3 - (seed % 3), flip ? low : high, 'Market', 'Neutral', 'Town')
  const bridges = s.terrain.flatMap((g, n) => (g === 'Bridge' ? [n] : []))
  const first = bridges[0],
    last = bridges[bridges.length - 1]
  const eastTop = flip ? far : market,
    eastBottom = flip ? market : far
  const destination =
    s.exit >= 0 && terrain(s, false, s.exit) && s.exit !== s.home ? s.exit : s.target
  road(s, s.home, at(mid, main), destination)
  if (destination !== s.target) road(s, destination, s.target)
  road(s, s.home, upper, first, eastTop, s.target)
  road(s, s.home, lower, last, eastBottom, s.target)
  if (seed % 3 === 0) {
    road(s, near, s.home)
    road(s, near, flip ? lower : upper)
  } else road(s, upper, near, lower)
  road(s, far, market)
  for (const b of s.structures.filter((b) => b.kind === 'Dock'))
    road(s, b.at, b.side === 'You' ? s.home : far)
  // Keep the short tutorials intact. On longer marches let the cavalry
  // begin at a staging city and approach from the second road.
  if (!fixed && !s.hold && m < 46 && level >= 3 && s.limit > 5) {
    const scouts = s.units.find((u) => u.role === 'Riders' && u.side === 'You' && !u.protected)
    if (scouts) scouts.at = near
  }
  if (m >= 46) {
    scenario(s, near, far, upper, lower, market, west)
  } else if (!fixed && !s.hold && s.limit > 3) {
    const extra = width >= 22 ? 3 : 2
    s.limit += extra
    if (s.food >= 0) s.food += extra
  }
  s.intent = plan(s)
  return s
}

function scenario(
  s: Field,
  westCity: number,
  eastCity: number,
  upper: number,
  lower: number,
  market: number,
  west: number,
) {
  const { mission: m, level: l, width: w, height: h } = s
  s.limit = 12 + l + Math.floor(w / 5)
  s.target = eastCity
  s.funds.You.gold = 90
  const rider = s.units.find((u) => u.role === 'Riders' && u.side === 'You')
  if (rider) rider.at = westCity
  spawn(s, 'Enemy', m % 2 ? 'Spears' : 'Archers', eastCity)
  if (s.hold) {
    s.targets = [westCity, l === 2 ? upper : lower, s.home]
    s.need = 2
    s.limit = 5 + l
    const post = work(s, s.targets[1])
    if (post) post.side = 'You'
    return
  }
  s.targets = [upper, lower, market]
  s.need = 2
  switch (m) {
    case 47:
    case 57:
      s.rule = 'treasury'
      s.targets = m === 47 ? [upper, market] : [market, eastCity]
      break
    case 48:
    case 51:
      s.rule = m === 48 ? 'fleet' : 'land'
      s.targets = []
      s.exit = (h - (m === 48 ? 2 : 3)) * w + w - 3
      s.terrain[s.exit] = m === 48 ? 'Sea' : 'Plain'
      if (m === 51) {
        for (const n of [s.exit - 1, s.exit + 1]) if (!work(s, n)) s.terrain[n] = 'Plain'
      }
      for (const i of [1, 2]) {
        const ship = spawn(
          s,
          'You',
          m === 48 ? 'Barge' : 'Boat',
          (h - 2) * w + west + i,
          m === 48 ? 'Salt barge' : 'Transport',
        )
        ship.protected = true
        if (m === 51) ship.cargo = 1
      }
      break
    case 49:
    case 55:
      s.papers = [upper, market]
      s.rule = m === 49 ? 'dispatch' : 'rescue'
      s.targets = m === 49 ? [] : [lower]
      s.exit = m === 49 ? s.home : -1
      s.need = 1
      break
    case 50:
    case 58:
      s.rule = 'siege'
      s.targets = m === 50 ? [eastCity] : [market, eastCity]
      s.need = s.targets.length
      break
    case 52:
    case 59:
      s.targets = m === 52 ? [westCity, eastCity, market] : [westCity, upper, market, eastCity]
      s.need = s.targets.length
      s.rounds = 2
      break
    case 53:
    case 56: {
      s.rule = m === 53 ? 'pass' : 'guns'
      s.exit = eastCity
      s.targets = []
      s.need = m === 53 ? 3 : 1
      const gun = s.units.find((u) => u.role === 'Guns' && u.side === 'You')
      if (gun && m === 56) gun.protected = true
      break
    }
    case 54:
      s.targets = [upper, lower]
      s.rounds = 2
      break
  }
}
