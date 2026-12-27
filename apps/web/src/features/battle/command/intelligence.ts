import {
  type Theater,
  type Structure,
  type Company,
  distance,
  isHub,
  radius,
  site,
  opposed,
  arms,
} from './theater'

type Target = Company | Structure
type Route = { cost: number; path: number[] }
type Tools = {
  forecast: (s: Theater, u: Company, t: Target) => number
  response: (s: Theater, u: Company, t: Target) => number
  hp: (u: Company) => number
  range: (u: Company, s: Theater) => number
}
export type Plan = {
  to: number
  target?: Target
  reason: string
}

// Adjacent partners two hexes apart occupy different faces of the target.
// Use the candidate position, not the attacker's old square, when previewing a move.
export function flank(s: Theater, u: Company, t: Company) {
  return (
    !!s.adaptive &&
    distance(s, u.at, t.at) === 1 &&
    u.slots.some((k) => arms[k.kind].range === 1) &&
    s.units.some(
      (v) =>
        v.id !== u.id &&
        !opposed(v.side, u.side) &&
        distance(s, v.at, t.at) === 1 &&
        distance(s, v.at, u.at) === 2,
    )
  )
}

export function doctrine(m: number) {
  if ([39, 42].includes(m))
    return 'Raiders contest the camp and mine. Leave a guard on captured stores.'
  if ([40, 44].includes(m))
    return 'Assault columns press the home city. Keep a reserve on the near bank.'
  if ([41, 43, 45].includes(m))
    return 'Guards prioritize lost objectives. Occupy breaches before they can regroup.'
  return 'Cavalry hunt exposed ranged troops. Wounded formations fall back to nearby settlements.'
}

// Rate legal positions only. Reevaluate after every friendly move and casualty.
// Stable iteration order is significant for saved order journals.
export function planEnemy(
  s: Theater,
  u: Company,
  routes: Map<number, Route>,
  targets: Target[],
  focus: number | undefined,
  tools: Tools,
): Plan | undefined {
  const { forecast, response, hp, range } = tools
  const options = [u.at, ...routes.keys()]
  const hubs = s.structures.filter((b) => b.side === 'Enemy' && b.hp && isHub(b.kind))
  const wounded = hp(u) <= 38 * u.slots.length
  const horse = u.slots.some((k) => k.kind === 3)
  const guards = [41, 43, 45].includes(s.mission)
  const assault = s.hold || [40, 44].includes(s.mission)
  const raider = [39, 42].includes(s.mission)
  const threats = s.structures.filter((b) => b.hp && opposed(u.side, b.side) && radius(b.kind) > 0)
  const foe = s.units.filter((v) => opposed(u.side, v.side))
  const reach = range(u, s)
  let best = -Infinity,
    plan: Plan | undefined
  function offer(score: number, to: number, reason: string, target?: Target) {
    if (score <= best) return
    best = score
    plan = { to, target, reason }
  }
  for (const n of options) {
    const actor = { ...u, at: n },
      b = site(s, n)
    const cover = s.terrain[n] === 'Hill' ? 10 : s.terrain[n] === 'Forest' ? 6 : 0
    const fire = threats.filter((v) => distance(s, n, v.at) <= radius(v.kind)).length
    const danger = foe.filter((v) => distance(s, n, v.at) <= range(v, s)).length
    const cost = routes.get(n)?.cost ?? 0
    const safety = cover - 14 * fire - 4 * danger - cost
    const objective = s.targets.includes(n)
    const purpose = objective && guards ? 38 : 0
    const healing = hubs.some((h) => distance(s, h.at, n) <= 1)
    const recovering = wounded && healing && s.turn < s.limit - 1
    if (recovering) offer(92 + safety * 2, n, 'Regroup')
    const vacant =
      b &&
      b.side !== 'Enemy' &&
      (!b.hp || b.side === 'Neutral' || ['Mine', 'Timber', 'Dock'].includes(b.kind))
    const seize = vacant ? (objective ? 130 + purpose : isHub(b.kind) ? 92 : raider ? 63 : 21) : 0
    if (seize) offer(seize + safety, n, objective ? 'Retake objective' : 'Seize supplies')
    for (const t of targets) {
      const gap = distance(s, n, t.at)
      if (gap > reach) continue
      const hit = forecast(s, actor, t)
      if (!hit) continue
      const ret = response(s, actor, t)
      const troop = 'slots' in t
      const finish = hit >= (troop ? hp(t) : t.hp)
      const rear = troop && horse && t.slots.some((k) => [2, 5, 6].includes(k.kind))
      const joined = troop && focus === t.id
      const cross = troop && flank(s, actor, t)
      const home = !troop && t.at === s.home
      let score = hit + 42 + safety + seize - ret * 0.9
      if (home) score += assault ? 104 : 64
      if (finish) score += home ? 1000 : 68
      if (rear) score += 32
      if (joined) score += 24
      if (cross) score += 25
      if (guards && s.targets.includes(t.at)) score += 38
      if (recovering) score += 55
      if (reach > 1) score += gap * 4
      if (ret >= hp(u) && !finish) score -= 95
      offer(
        score,
        n,
        home
          ? 'Storm the city'
          : cross
            ? 'Flank'
            : joined
              ? 'Focus fire'
              : rear
                ? 'Ride down'
                : recovering
                  ? 'Regroup and fire'
                  : 'Strike',
        t,
      )
    }
  }
  return plan
}
