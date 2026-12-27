import { flank, planEnemy } from './intelligence'
import { weather } from './chronicle'
import {
  type Theater,
  type Company,
  type Structure,
  type Side,
  type Army,
  arms,
  generals,
  at,
  site,
  opposed,
  neighbors,
  distance,
  isHub,
  radius,
  location,
  available,
  water,
  defensive,
  spawn,
  makeField,
} from './theater'

export type Order =
  | { op: 'move' | 'attack' | 'siege'; id: number; to: number }
  | { op: 'skill'; id: number }
  | { op: 'assign'; id: number; general: number }
  | { op: 'deploy'; base: number; to: number; kinds: number[]; general: number }
  | { op: 'end' }
export type Beat = {
  kind: 'march' | 'hit' | 'banner' | 'fall' | 'skill' | 'income' | 'deploy' | 'assign'
  from: number
  to: number
  value: string
  side: Side
  weapon?: number
  work?: Structure['kind']
  path?: number[]
  tactic?: string
  scene?: Theater
}
class Timeline extends Array<Beat> {}
function announce(s: Theater, beats: Beat[], b: Beat) {
  if (beats instanceof Timeline) b.scene = structuredClone(s)
  beats.push(b)
}
export const hp = (u: Company) => u.slots.reduce((sum, k) => sum + k.hp, 0)
export const rank = (xp: number) => Math.min(4, Math.floor(xp / 2))
export const ship = (u: Company) => u.slots[0].kind === 7
export const speed = (u: Company) =>
  Math.min(...u.slots.map((k) => arms[k.kind].move)) +
  (u.boost ? (u.general === 3 ? 3 : u.general === 5 ? 2 : 0) : 0)
export function weaponRange(s: Theater, k: number) {
  const base = arms[k].range
  if (!s.wide || base === 1) return base
  const sky = weather(s.mission, s.level)
  return base + Number(k === 7 && sky === 'Open water') - Number(sky === 'Monsoon')
}
const reach = (s: Theater, u: Company, k: number) =>
  weaponRange(s, k) + Number(u.boost && u.general === 2)
export const range = (u: Company, s: Theater) =>
  Math.max(...u.slots.map((k) => reach(s, u, k.kind)))
export const label = (u: Company) =>
  u.general >= 0 ? generals[u.general].name : arms[u.slots[0].kind].name
export const income = (s: Theater, side: Side) => {
  const sum = { gold: 15, wood: 6, energy: 3 }
  for (const b of s.structures)
    if (b.side === side && b.hp) {
      if (b.kind === 'Mine') sum.gold += 25
      if (b.kind === 'Timber') sum.wood += 15
      if (isHub(b.kind)) sum.energy++
    }
  if (s.units.some((u) => u.side === side && u.general === 1)) {
    sum.gold += 10
    sum.wood += 5
  }
  return sum
}
export const reserve = (s: Theater) => (s.mission === 42 && !s.hold ? 125 : 0)
export const goal = (s: Theater) =>
  s.hold
    ? `Defend ${location(s, s.home)} through turn ${s.limit}`
    : 'Capture ' +
      s.targets.map((n) => location(s, n)).join(' + ') +
      (hunt(s) ? ' or rout their general' : '') +
      (reserve(s) ? ' · Keep 125 gold' : '')
export const hunt = (s: Theater) => !s.hold && s.mission < 39 && [3, 6].includes(s.level)
export const wave = (s: Theater) => s.hold || s.level >= 3
export const waveTurn = (s: Theater) => (s.hold ? 3 : 4)
export function victory(s: Theater, end = false) {
  if (s.result) return
  const done = (win: boolean, reason: string) => {
    s.result = win ? 'Victory' : 'Defeat'
    s.reason = reason
  }
  const home = site(s, s.home)
  if (!home?.hp || home.side !== 'You') return done(false, 'The home city fell.')
  if (!s.units.some((u) => u.side === 'You')) return done(false, 'Your last legion was routed.')
  if (!s.hold) {
    if (
      s.funds.You.gold >= reserve(s) &&
      s.targets.every((i) => {
        const b = site(s, i)
        return b?.hp && !opposed('You', b.side) && b.side !== 'Neutral'
      })
    )
      return done(
        true,
        s.mission >= 39 ? 'The route is secure.' : 'The designated towns are under your banner.',
      )
    if (hunt(s) && !s.units.some((u) => u.id === s.commander))
      return done(true, 'The opposing commander has been routed.')
  } else if (
    (s.turn > waveTurn(s) || (end && s.turn === waveTurn(s))) &&
    !s.units.some((u) => u.side === 'Enemy')
  )
    return done(true, 'The last wave has broken.')
  if (end && s.turn >= s.limit)
    done(
      s.hold,
      s.hold
        ? 'The relief column has reached the city.'
        : 'The last turn ended before the objectives were taken.',
    )
}
function safe(t: boolean, note: string): asserts t {
  if (!t) throw Error(note)
}
export function canStand(s: Theater, u: Company, i: number) {
  const g = s.terrain[i]
  return !!g && g !== 'Mountain' && (g === 'Bridge' || ship(u) === water(g))
}
const inZone = (s: Theater, u: Company, n: number) =>
  s.structures.some(
    (b) => b.hp && opposed(u.side, b.side) && defensive(b.kind) && distance(s, n, b.at) === 1,
  )
function enter(s: Theater, u: Company, n: number) {
  if (!canStand(s, u, n) || at(s, n)) return false
  const b = site(s, n)
  return !(b?.hp && opposed(u.side, b.side) && !['Mine', 'Timber', 'Dock'].includes(b.kind))
}
function terrainCost(s: Theater, n: number) {
  return s.terrain[n] === 'Forest' || s.terrain[n] === 'Hill' ? 2 : 1
}
// Dijkstra across offset hexes. A hostile control zone ends this move, even with points left.
export function paths(s: Theater, u: Company, long = false) {
  const result = new Map<number, { cost: number; path: number[] }>()
  if (!long && (u.spent || u.fired)) return result
  const limit = long ? Infinity : speed(u)
  const pending = [u.at]
  result.set(u.at, { cost: 0, path: [u.at] })
  while (pending.length) {
    pending.sort((a, b) => (result.get(b)?.cost ?? 0) - (result.get(a)?.cost ?? 0))
    const cur = pending.pop() as number
    const state = result.get(cur)
    if (!state || (!long && cur !== u.at && inZone(s, u, cur))) continue
    for (const n of neighbors(s, cur)) {
      if (!enter(s, u, n)) continue
      const cost = state.cost + terrainCost(s, n)
      if (cost > limit || cost >= (result.get(n)?.cost ?? Infinity)) continue
      result.set(n, { cost, path: [...state.path, n] })
      if (!pending.includes(n)) pending.push(n)
    }
  }
  result.delete(u.at)
  return result
}
function march(s: Theater, u: Company, to: number, path: number[], beats: Beat[]) {
  announce(s, beats, { kind: 'march', from: u.at, to, path, value: label(u), side: u.side })
  u.at = to
  u.spent = 1
  const b = site(s, to)
  if (b && b.side !== u.side && (b.side === 'Neutral' || opposed(u.side, b.side))) {
    b.side = u.side === 'Ally' ? 'You' : u.side
    b.hp = Math.max(b.hp, Math.ceil(b.max / 2))
    announce(s, beats, { kind: 'banner', from: to, to, value: `${b.kind} taken`, side: u.side })
  }
  victory(s)
}
const isUnit = (x: Structure | Company): x is Company => 'slots' in x
export function forecast(s: Theater, u: Company, t: Company | Structure) {
  const gap = distance(s, u.at, t.at)
  if (!opposed(u.side, t.side) || !gap || gap > range(u, s) || (!isUnit(t) && !t.hp)) return 0
  let power = 0
  for (const slot of u.slots) {
    if (reach(s, u, slot.kind) < gap) continue
    const a = arms[slot.kind],
      g = generals[u.general]
    let p = a.power * (1 + rank(slot.xp) * 0.1) * (0.65 + slot.hp * 0.0035)
    if (g?.kinds.includes(slot.kind)) p *= 1.2
    if (u.boost)
      p *= u.general === 0 ? 1.35 : u.general === 5 ? 1.2 : u.general === 4 && !isUnit(t) ? 2 : 1
    if (isUnit(t)) {
      const counter = t.slots.reduce(
        (v, k) =>
          v + Number(a.beats.includes(k.kind)) - Number(arms[k.kind].beats.includes(slot.kind)),
        0,
      )
      p *= 1 + (0.24 * counter) / t.slots.length
    } else if (slot.kind === 6) p *= 2
    else if (slot.kind === 4) p *= 1.35
    power += p
  }
  const b = site(s, t.at)
  if (isUnit(t)) {
    if (flank(s, u, t)) power *= 1.15
    const armor = t.slots.reduce((v, k) => v + arms[k.kind].armor, 0) / t.slots.length
    power *= 1 - armor / 100
    const land = s.terrain[t.at]
    power *= land === 'Hill' ? 0.78 : land === 'Forest' ? 0.87 : 1
    if (b?.hp && b.side === t.side) power *= defensive(b.kind) ? 0.7 : 0.85
  } else if (defensive(t.kind)) power *= 0.85
  return Math.min(Math.round(power), isUnit(t) ? hp(t) : t.hp)
}
function wound(u: Company, value: number) {
  let rest = value
  for (const k of u.slots) {
    const hit = Math.min(k.hp, rest)
    k.hp -= hit
    rest -= hit
  }
  u.slots = u.slots.filter((k) => k.hp > 0)
}
export function response(s: Theater, u: Company, t: Company | Structure) {
  const hit = forecast(s, u, t)
  if (!hit) return 0
  if (!isUnit(t))
    return t.hp > hit && radius(t.kind) >= distance(s, t.at, u.at) ? Math.min(hp(u), 22) : 0
  const copy = structuredClone(t)
  wound(copy, hit)
  return copy.slots.length ? Math.round(forecast(s, copy, u) * 0.65) : 0
}
function hurt(
  s: Theater,
  t: Company | Structure,
  n: number,
  from: number,
  side: Side,
  beats: Beat[],
  flanked = false,
) {
  const source = at(s, from)
  const gap = distance(s, from, t.at)
  const weapon =
    source?.side === side
      ? source.slots.find((slot) => reach(s, source, slot.kind) >= gap)?.kind
      : undefined
  announce(s, beats, {
    kind: 'hit',
    weapon,
    work: isUnit(t) ? undefined : t.kind,
    from,
    to: t.at,
    value: `−${n}${flanked ? ' · Flank' : ''}`,
    side,
  })
  if (isUnit(t)) {
    wound(t, n)
    if (t.slots.length) return
    s.units = s.units.filter((u) => u !== t)
  } else {
    t.hp -= n
    if (t.hp > 0) return
  }
  announce(s, beats, {
    kind: 'fall',
    work: isUnit(t) ? undefined : t.kind,
    from: t.at,
    to: t.at,
    value: isUnit(t) ? 'Routed' : 'Breached',
    side,
  })
}
function strike(s: Theater, u: Company, t: Company | Structure, beats: Beat[]) {
  const flanked = isUnit(t) && flank(s, u, t)
  const n = forecast(s, u, t),
    counter = response(s, u, t)
  safe(n > 0 && !u.fired, 'Choose a live enemy in range.')
  u.fired = true
  const count = isUnit(t) ? t.slots.length : 1
  hurt(s, t, n, u.at, u.side, beats, flanked)
  const removed = count - (isUnit(t) ? t.slots.length : Number(t.hp > 0))
  for (const k of u.slots) if (distance(s, u.at, t.at) <= reach(s, u, k.kind)) k.xp += 1 + removed
  if (counter) hurt(s, u, counter, t.at, t.side as Side, beats)
  victory(s)
}
export function costs(kinds: number[], general: number): Army {
  return {
    gold: kinds.reduce((v, k) => v + arms[k].gold, 0) + (general >= 0 ? 20 : 0),
    wood: kinds.reduce((v, k) => v + arms[k].wood, 0),
    energy: kinds.length + Number(general >= 0),
  }
}
export function musterCost(s: Theater, b: Structure, kinds: number[], general: number) {
  const price = costs(kinds, general)
  if (s.adaptive) {
    if (b.kind === 'Camp') price.gold -= 10 * kinds.filter((k) => k === 0 || k === 1).length
    if (b.kind === 'Town') price.wood -= kinds.reduce((n, k) => n + Math.min(5, arms[k].wood), 0)
  }
  return price
}
export const pads = (s: Theater, b: Structure) =>
  neighbors(s, b.at).filter((n) => {
    const g = s.terrain[n]
    return (
      !at(s, n) &&
      !site(s, n) &&
      g !== 'Mountain' &&
      g !== 'Bridge' &&
      water(g) === (b.kind === 'Dock')
    )
  })
export function deployError(s: Theater, b: Structure, kinds: number[], general: number) {
  if (b.side !== 'You' || !b.hp || !(isHub(b.kind) || b.kind === 'Dock'))
    return 'Choose one of your towns, camps or docks.'
  if (!kinds.length || kinds.length > 3) return 'Choose one to three companies.'
  if (kinds.some((k) => !available(s.mission, k) || (b.kind === 'Dock') !== (k === 7)))
    return 'These troops cannot deploy here.'
  if (
    general < -1 ||
    !Number.isInteger(general) ||
    general >= generals.length ||
    (general >= 0 && s.units.some((u) => u.side === 'You' && u.general === general))
  )
    return 'That officer already commands a legion.'
  const price = musterCost(s, b, kinds, general)
  for (const key of ['gold', 'wood', 'energy'] as const)
    if (s.funds.You[key] < price[key]) return `Need ${price[key] - s.funds.You[key]} more ${key}.`
  return pads(s, b).length ? '' : 'Clear an adjacent deployment hex.'
}
function deploy(s: Theater, o: Extract<Order, { op: 'deploy' }>, beats: Beat[]) {
  const b = site(s, o.base)
  safe(!!b, 'Select your base.')
  const error = deployError(s, b, o.kinds, o.general)
  safe(!error, error)
  safe(pads(s, b).includes(o.to), 'Choose an open muster hex.')
  const cost = musterCost(s, b, o.kinds, o.general)
  for (const key of ['gold', 'wood', 'energy'] as const) s.funds.You[key] -= cost[key]
  const u = spawn(s, 'You', o.to, o.kinds, o.general)
  announce(s, beats, {
    kind: 'deploy',
    from: o.base,
    to: o.to,
    side: u.side,
    value: `${label(u)} ready`,
  })
}
function ability(s: Theater, u: Company, beats: Beat[]) {
  const g = generals[u.general]
  safe(
    !!g && !u.cool && !u.fired && s.funds[u.side].energy >= 2,
    'Skill unavailable. Check energy and cooldown.',
  )
  s.funds[u.side].energy -= 2
  u.cool = 3
  u.boost = true
  if (u.general === 1) for (const k of u.slots) k.hp = Math.min(100, k.hp + 30)
  announce(s, beats, { kind: 'skill', from: u.at, to: u.at, side: u.side, value: g.skill })
}
function dawn(s: Theater, side: Side, beats: Beat[]) {
  const a = s.funds[side],
    gain = income(s, side)
  a.gold += gain.gold
  a.wood += gain.wood
  a.energy = Math.min(14, a.energy + gain.energy)
  let healed = 0
  for (const u of s.units)
    if (u.side === side) {
      if (
        s.structures.some(
          (b) =>
            b.hp &&
            b.side !== 'Neutral' &&
            !opposed(side, b.side) &&
            isHub(b.kind) &&
            distance(s, u.at, b.at) <= 1,
        )
      ) {
        for (const k of u.slots) {
          healed += Math.min(12, 100 - k.hp)
          k.hp = Math.min(100, k.hp + 12)
        }
      }
      u.cool = Math.max(0, u.cool - 1)
      u.fired = false
      u.spent = 0
      u.boost = false
    }
  if (side === 'You')
    announce(s, beats, {
      kind: 'income',
      from: s.home,
      to: s.home,
      side,
      value: `+${gain.gold} gold · +${gain.wood} wood${healed ? ` · +${healed} HP` : ''}`,
    })
}
function defenses(s: Theater, side: Side, beats: Beat[]) {
  for (const b of s.structures) {
    if (s.result || b.side !== side || !b.hp || !radius(b.kind)) continue
    const target = s.units
      .filter((u) => opposed(side, u.side) && distance(s, u.at, b.at) <= radius(b.kind))
      .sort((a, b) => hp(a) - hp(b))[0]
    if (target) {
      hurt(s, target, Math.min(hp(target), 18), b.at, side, beats)
      victory(s)
    }
  }
}
function advance(s: Theater, u: Company, beats: Beat[], focus?: number): number | undefined {
  const targets: (Company | Structure)[] = [
    ...s.units,
    ...s.structures.filter(
      (b) => b.hp && ['City', 'Town', 'Fort', 'Tower', 'Wall', 'Camp'].includes(b.kind),
    ),
  ].filter((t) => opposed(u.side, t.side))
  const routes = paths(s, u)
  if (s.adaptive && u.side === 'Enemy') {
    const plan = planEnemy(s, u, routes, targets, focus, { forecast, response, hp, range })
    if (plan) {
      const start = beats.length
      const route = routes.get(plan.to)
      if (route) march(s, u, plan.to, route.path, beats)
      if (!s.result && plan.target) {
        strike(s, u, plan.target, beats)
        if (beats[start]) beats[start].tactic = plan.reason
        return isUnit(plan.target) ? plan.target.id : undefined
      }
      if (beats[start]) beats[start].tactic = plan.reason
      return
    }
  }
  const options = [u.at, ...routes.keys()]
  const priority = (t: Company | Structure) =>
    isUnit(t) ? hp(t) - (t.general >= 0 ? 25 : 0) : t.kind === 'City' ? -100 : t.hp - 32
  // Prefer a strike this turn. Break ties by damage, then by movement cost.
  const hits = options
    .flatMap((n) =>
      targets
        .filter((t) => distance(s, n, t.at) <= range(u, s))
        .map((t) => ({
          n,
          t,
          score: priority(t) - forecast(s, { ...u, at: n }, t) * 0.3 + (routes.get(n)?.cost ?? 0),
        })),
    )
    .sort((a, b) => a.score - b.score)
  const capture = options.find((n) => {
    const b = site(s, n)
    return b && opposed(u.side, b.side) && !b.hp && isHub(b.kind)
  })
  let dest = capture ?? hits[0]?.n
  if (dest === undefined) {
    const long = paths(s, u, true)
    let best = Infinity
    for (const [n, path] of long) {
      for (const t of targets) {
        const gap = Math.max(0, distance(s, n, t.at) - range(u, s))
        const score = gap * 1000 + path.cost + (isUnit(t) ? 0.6 : 0)
        if (score >= best) continue
        best = score
        dest = u.at
        for (const v of path.path.slice(1)) {
          if (!routes.has(v)) break
          dest = v
          if (inZone(s, u, v)) break
        }
      }
    }
  }
  if (dest !== undefined && dest !== u.at) {
    const route = routes.get(dest)
    if (route) march(s, u, dest, route.path, beats)
  }
  if (s.result) return
  const attack = targets
    .filter((t) => forecast(s, u, t) > 0)
    .sort((a, b) => priority(a) - priority(b))[0]
  if (attack) strike(s, u, attack, beats)
}
export function reservesReady(s: Theater) {
  const base = site(s, s.target)
  return base?.side === 'Enemy' && base.hp > 0
}
function turn(s: Theater, beats: Beat[]) {
  defenses(s, 'You', beats)
  for (const side of ['Ally', 'Enemy'] as const) {
    if (s.result) return
    dawn(s, side, beats)
    if (
      side === 'Enemy' &&
      wave(s) &&
      s.turn === waveTurn(s) &&
      (!s.adaptive || reservesReady(s))
    ) {
      const places = neighbors(s, s.target).filter(
        (n) => !at(s, n) && !site(s, n) && !water(s.terrain[n]) && s.terrain[n] !== 'Mountain',
      )
      for (const n of places.slice(0, s.level >= 4 ? 2 : 1)) {
        spawn(s, 'Enemy', n, [3, s.level >= 5 ? 4 : 0])
        announce(s, beats, { kind: 'banner', from: n, to: n, value: 'Reinforcements', side })
      }
    }
    const line = s.units.filter((u) => u.side === side)
    let focus: number | undefined
    if (side === 'Enemy' && s.adaptive) {
      // The quartermaster uses his own energy, skill and cooldown, only when damaged.
      const officer = line.find(
        (u) => u.general === 1 && !u.cool && u.slots.some((k) => k.hp <= 70),
      )
      if (officer && s.funds.Enemy.energy >= 2) ability(s, officer, beats)
      line.sort((a, b) => range(b, s) - range(a, s) || a.id - b.id)
    }
    for (const u of line) {
      if (s.result) break
      if (s.units.includes(u)) focus = advance(s, u, beats, focus) ?? focus
    }
    defenses(s, side, beats)
  }
  victory(s, true)
  if (!s.result) {
    s.turn++
    dawn(s, 'You', beats)
    if (reserve(s)) victory(s)
  }
}
export function act(state: Theater, order: Order, animate = false) {
  safe(!state.result, 'This engagement is over.')
  const s = structuredClone(state),
    beats: Beat[] = animate ? new Timeline() : []
  if (order.op === 'deploy') deploy(s, order, beats)
  else if (order.op === 'end') turn(s, beats)
  else {
    const u = s.units.find((a) => a.id === order.id && a.side === 'You')
    safe(!!u, 'Choose your own legion.')
    if (order.op === 'assign') {
      const id = order.general
      safe(
        Number.isInteger(id) &&
          id >= 0 &&
          id < generals.length &&
          !s.units.some((v) => v.side === 'You' && v.general === id),
        'Choose an available general.',
      )
      safe(u.general < 0 && !u.fired, 'Choose an uncommanded legion before it attacks.')
      safe(
        s.funds.You.gold >= 20 && s.funds.You.energy >= 1,
        'An appointment costs 20 gold and 1 energy.',
      )
      s.funds.You.gold -= 20
      s.funds.You.energy--
      u.general = id
      announce(s, beats, {
        kind: 'assign',
        side: u.side,
        from: u.at,
        to: u.at,
        value: generals[id].name,
      })
    } else if (order.op === 'skill') ability(s, u, beats)
    else if (order.op === 'move') {
      const p = paths(s, u).get(order.to)
      safe(!!p, 'Move to an open, reachable hex.')
      march(s, u, order.to, p.path, beats)
    } else {
      safe(order.op === 'attack' || order.op === 'siege', 'Unknown order.')
      const t = order.op === 'attack' ? at(s, order.to) : site(s, order.to)
      safe(!!t, 'No target on that layer.')
      strike(s, u, t, beats)
    }
  }
  s.log = [
    ...beats
      .map(
        (b) => `${b.side} · ${location(s, b.to)} · ${b.tactic ? `${b.tactic} · ` : ''}${b.value}`,
      )
      .reverse(),
    ...s.log,
  ].slice(0, 40)
  return { state: s, beats }
}
export function replay(
  mission: number,
  level: number,
  commands: Order[],
  classic = false,
  edition: 'wide' | 'regional' | 'adaptive' = 'adaptive',
) {
  return commands.reduce((s, o) => act(s, o).state, makeField(mission, level, classic, edition))
}
