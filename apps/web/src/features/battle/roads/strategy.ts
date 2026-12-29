import { distance } from '../command/theater'
import {
  type Field,
  type Force,
  type Intent,
  type Role,
  type Route,
  work,
  troop,
  speed,
  reach,
  kit,
  paths,
  owns,
  afloat,
  isSupply,
  held,
  gold,
} from './model'

function cheapest(s: Field, u: Force, at: number, blocked: boolean) {
  const map = paths(s, { ...u, spent: 0, fired: false }, Infinity, blocked, true)
  map.set(u.at, { path: [u.at], cost: 0 })
  const range = troop(s, at) || work(s, at)?.barrier ? reach(u) : 0
  let best: Route | undefined
  for (const [n, route] of map) {
    if (distance(s, n, at) > range) continue
    if (!best || route.cost < best.cost) best = route
  }
  return best
}
// Estimate elapsed rounds, including the movement lost on each demolition turn.
export function compare(s: Field, u: Force, at: number) {
  const direct = cheapest(s, u, at, true),
    around = cheapest(s, u, at, false)
  const detour = around ? Math.ceil(around.cost / speed(u)) : Infinity
  const breach = direct ? Math.ceil(direct.cost / speed(u)) : Infinity
  const via = direct?.path.find((n) => {
    const b = work(s, n)
    return b?.barrier && b.hp && b.side === 'You'
  })
  return {
    detour,
    breach,
    via,
    route:
      breach < detour
        ? ('Breach' as const)
        : around && around.cost > distance(s, u.at, at) + 1
          ? ('Detour' as const)
          : ('Advance' as const),
    path: (breach < detour ? direct : around)?.path,
  }
}
const nearest = (s: Field, points: number[], p: number) =>
  points.slice().sort((a, b) => distance(s, a, p) - distance(s, b, p))[0]
const guard = (s: Field, n: number) =>
  s.units.filter((u) => u.side === 'You' && distance(s, u.at, n) <= 2).length
export function plan(s: Field): Intent {
  const m = s.mission
  const convoy = s.units.filter((u) => u.side === 'You' && (isSupply(u) || u.cargo))
  const prizes = s.targets.filter((n) => owns(s, n))
  const weak = [...prizes].sort(
    (a, b) => guard(s, a) - guard(s, b) || distance(s, a, s.target) - distance(s, b, s.target),
  )[0]
  const asset = convoy.sort((a, b) => distance(s, a.at, s.exit) - distance(s, b.at, s.exit))[0]
  let at = weak ?? s.targets[(s.turn + s.level) % s.targets.length] ?? s.home
  let strategy = s.hold ? 'Storm the weakest post' : 'Contest the crossing'
  if (weak !== undefined && held(s) >= s.need && !s.hold) {
    at = weak
    strategy = 'Retake the objective'
  } else if (asset && s.exit >= 0 && distance(s, asset.at, s.exit) <= 2) {
    at = asset.at
    strategy = 'Stop delivery'
  } else if (m === 10) {
    const row = Math.floor(s.home / s.width)
    const north = asset && asset.at < s.width * row
    const crossings = s.terrain.flatMap((g, n) => (g === 'Bridge' ? [n] : []))
    const bridge = row * s.width + s.river[row]
    at = north ? (crossings.filter((n) => n < row * s.width).at(-1) ?? bridge) : bridge
    strategy = north ? 'Riders to the ford' : 'Cover the bridge'
    if (s.turn >= 3 && asset) {
      at = asset.at
      strategy = 'Cut off the cart'
    }
  } else if ([7, 19, 42].includes(m)) {
    at = s.structures.find((b) => b.kind === 'Mine' && b.side === 'You')?.at ?? at
    strategy = 'Raid the depot'
  } else if ([6, 15].includes(m)) {
    at = s.targets[0]
    strategy = 'Retake the courtyard'
  } else if (m === 31 && s.papers.length) {
    at = s.papers.at(-1) as number
    strategy = 'Intercept dispatches'
  } else if (m === 21 || m === 24) {
    at = s.structures.find((b) => b.side === 'You' && b.train === 'sea')?.at ?? at
    strategy = 'Seize the dock'
  } else if (m === 37) {
    at = s.units.find((u) => u.role === 'Guns' && u.side === 'You')?.at ?? s.home
    strategy = 'Encircle the guns'
  } else if (asset) {
    at = asset.at
    strategy = 'Intercept convoy'
  } else if (m === 38 && prizes.length) {
    at = prizes[0]
    strategy = 'Silence the first bell'
  } else if ([4, 26, 35, 41].includes(m) && weak !== undefined) {
    at = weak
    strategy = 'Raid the weakest post'
  } else if (m === 36) {
    at = s.structures.find((b) => b.preserve && b.side === 'You')?.at ?? at
    strategy = 'Isolate the workshops'
  } else if (m === 5) {
    at = s.targets[0]
    strategy = 'Break the enclosure'
  } else if (m === 3) {
    at = s.targets[1] ?? at
    strategy = 'Strike the bridgehead'
  } else if (m === 2) {
    at = s.targets[0]
    strategy = 'Divide the allied line'
  } else if (m === 11) {
    strategy = 'Screen the inner fort'
  } else if (m === 17) {
    strategy = 'Encircle the patrols'
    at = s.papers.at(-1) ?? at
  } else if (m === 23) {
    strategy = 'Defend the citadel'
  } else if (m === 27) {
    strategy = 'Flank the ferry'
    at = s.exit >= 0 ? s.exit : at
  } else if (m === 29) {
    strategy = 'Land behind the stakes'
  } else if (m === 33) {
    strategy = 'Reopen the lookout trail'
  } else if (m === 43) {
    strategy = 'Pursue the withdrawal'
  } else if (m === 45) {
    strategy = 'Break the city line'
  } else if (m === 22 || m === 40) {
    at = s.home
    strategy = 'Cut the rear road'
  }
  if (m >= 46 && !s.hold && weak === undefined) {
    if (s.rule === 'dispatch' || s.rule === 'rescue') {
      at = s.papers.at(-1) ?? s.exit
      if (at < 0) at = s.targets[0]
      strategy = s.papers.length ? 'Intercept the scouts' : 'Block the return'
    } else if (s.rule === 'guns' || s.rule === 'pass') {
      at = s.exit
      strategy = 'Seal the pass'
    } else if (s.rule === 'land') {
      at = s.exit
      strategy = 'Defend the quay'
    } else if (s.rule === 'fleet' && asset) {
      at = asset.at
      strategy = 'Intercept the barges'
    }
  }
  if (s.hold && weak !== undefined) {
    at = weak
    strategy = 'Storm the weakest post'
  }
  const enemies = s.units.filter((u) => u.side === 'Enemy' && !afloat(u))
  const point = nearest(
    s,
    enemies.map((u) => u.at),
    at,
  )
  const lead = troop(s, point)
  const route = lead ? compare(s, lead, at) : undefined
  return {
    at,
    strategy,
    turn: s.turn,
    route: route?.route ?? 'Advance',
    via: route?.via,
    targetId: troop(s, at)?.side === 'You' ? troop(s, at)?.id : undefined,
  }
}
export function counter(s: Field, u: Force, intent: Intent) {
  const m = s.mission
  const screen = s.structures.filter((b) => b.side === 'You' && b.barrier && b.hp)
  const boom = screen.find((b) => b.name === 'Boom')
  if (intent.strategy === 'Stop delivery' && !afloat(u)) return intent.at
  if (boom && ((afloat(u) && [25, 27, 28, 44].includes(m)) || (m === 30 && u.role === 'Guns')))
    return boom.at
  if (afloat(u) && u.cargo && [29, 39, 44].includes(m))
    return (s.height - 3) * s.width + (s.home % s.width) + 3
  if (afloat(u))
    return (
      nearest(
        s,
        s.units.filter((v) => v.side === 'You' && afloat(v)).map((v) => v.at),
        u.at,
      ) ?? intent.at
    )
  if (
    s.turn <= 2 &&
    [1, 5, 10, 14, 31, 34, 40, 43].includes(m) &&
    u.at % s.width <= (s.home % s.width) + 3
  ) {
    const b = screen.find((b) => b.max === 30 && b.name !== 'Boom')
    if (b) return b.at
  }
  if (m === 10 && u.role === 'Riders' && u.at % s.width <= (s.home % s.width) + 3) return s.home
  if (
    [12, 32, 42].includes(m) &&
    screen.length &&
    u.role !== 'Archers' &&
    !s.hold &&
    held(s) < s.need
  ) {
    const fieldworks = screen.find((b) => b.name === 'Mine fence' || b.name === 'Supply fence')
    if (fieldworks) return fieldworks.at
  }
  // A detachment can claim unguarded trade towns while the main army presses the objective.
  if (
    s.width >= 17 &&
    !s.hold &&
    s.limit > 5 &&
    s.turn <= 4 &&
    u.id % 3 === 0 &&
    intent.strategy !== 'Stop delivery'
  ) {
    const markets = s.structures
      .filter((b) => b.kind === 'Town' && b.income && b.side !== 'Enemy' && !troop(s, b.at))
      .map((b) => b.at)
    const town = nearest(s, markets, u.at)
    if (town !== undefined && distance(s, u.at, town) <= 6) return town
  }
  if (
    s.level > 1 &&
    u.id % 3 === 0 &&
    u.at % s.width > s.river[Math.floor(u.at / s.width)] &&
    s.turn < 4
  )
    return s.terrain.indexOf('Bridge')
  return intent.at
}
export function recruit(s: Field, base: number, intent: Intent): Role {
  if (work(s, base)?.train === 'sea') return 'Boat'
  if (s.mission === 10 && s.level === 1 && s.turn === 1)
    return s.units.some((u) => u.role === 'Cart' && u.at < 2 * s.width) ? 'Riders' : 'Archers'
  const test: Force = {
    id: 0,
    at: base,
    side: 'Enemy',
    role: 'Breach team',
    name: 'Sappers',
    general: -1,
    spent: 0,
    fired: false,
    cool: 0,
    boost: false,
    slots: [{ kind: 0, hp: 100, xp: 0 }],
  }
  if (
    (s.mission === 45 && s.level === 7 && (s.turn === 1 || s.turn === s.limit - 2)) ||
    compare(s, test, intent.at).route === 'Breach'
  )
    return 'Breach team'
  if (s.units.some((u) => u.side === 'You' && u.role === 'Riders' && distance(s, u.at, base) <= 6))
    return 'Spears'
  if (s.mission === 45 && s.level === 7 && s.turn === s.limit - 3) return 'Breach team'
  if ([8, 26, 37].includes(s.mission) && gold(s, 'Enemy') >= kit.Archers[1]) return 'Archers'
  return 'Infantry'
}
export function steer(s: Field, u: Force, goal: number, moves: Map<number, Route>) {
  const trace = compare(s, u, goal)
  let best = -1,
    score = Infinity
  for (const [n, r] of moves) {
    const pos = trace.path?.indexOf(n) ?? -1
    const rank = distance(s, n, goal) * 3 + r.cost * 0.1 - (pos >= 0 ? 10 + pos : 0)
    if (rank < score) {
      best = n
      score = rank
    }
  }
  return best
}
