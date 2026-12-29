import { captain, activate, trainingPrice } from './dynasty'
import { distance, neighbors, generals } from '../command/theater'
import {
  type Field,
  type Order,
  type Work,
  type Team,
  type Role,
  type Force,
  type Cue,
  type Route,
  kit,
  armed,
  afloat,
  add,
  spawn,
  troop,
  work,
  stock,
  gold,
  sides,
  value,
  damage,
  hp,
  paths,
  aim,
  pads,
  where,
  terrain,
  reach,
  isSupply,
} from './model'
import { plan, steer, counter, recruit, compare } from './strategy'
import { resolve, arrive, canOffer } from './objectives'

export function canTrain(s: Field, b: Work, role: Role, side: Team) {
  return (
    b.side === side &&
    b.hp > 0 &&
    b.active <= s.turn &&
    b.ordered !== s.turn &&
    !b.queue &&
    stock(b).includes(role) &&
    gold(s, side) >= (side === 'You' ? trainingPrice(s, role, kit[role][1]) : kit[role][1])
  )
}
export function train(s: Field, b: Work, role: Role, side: Team) {
  if (!canTrain(s, b, role, side)) return false
  const price = side === 'You' ? trainingPrice(s, role, kit[role][1]) : kit[role][1]
  if (s.dynasty && side === 'You' && role === 'Infantry') s.dynasty.discount = 0
  s.funds[side].gold -= price
  b.queue = { role, price, due: s.turn + 1, owner: side }
  b.ordered = s.turn
  s.log.push(`${side} · ${where(s, b.at)} queued ${role} for ${price} gold · dawn ${b.queue.due}`)
  return true
}
// Preview the same finite shopping list used on the reply. Each site sees only
// the balance left after earlier purchases, even if several yards share a bank.
export function purchases(s: Field) {
  const orders: { base: Work; role: Role }[] = []
  const bases = s.structures.filter((b) => b.train && b.side === 'Enemy')
  const seaFirst =
    (s.mission === 23 && s.turn === 1) ||
    ([23, 24, 25, 28, 29, 30, 39, 44].includes(s.mission) &&
      !s.units.some((u) => u.side === 'Enemy' && afloat(u)))
  if (seaFirst) bases.reverse()
  if (s.mission === 17) {
    const pressure = (b: Work) =>
      s.units.reduce(
        (v, u) => v + (u.side === 'You' ? hp(u) / (1 + distance(s, b.at, u.at)) : 0),
        0,
      )
    bases.sort((a, b) => pressure(a) - pressure(b))
  }
  let balance = gold(s, 'Enemy')
  for (const base of bases) {
    if (base.train === 'sea' && !seaFirst && balance < 80) continue
    let role = recruit(s, base.at, s.intent)
    if (role === 'Breach team' && balance < 50 && s.turn === s.limit - 1) role = 'Infantry'
    if (s.dynasty) {
      const choice =
        stock(base).find((r) => r === role && kit[r][1] <= balance) ??
        stock(base).find((r) => kit[r][1] <= balance)
      if (!choice) continue
      role = choice
    }
    if (balance < kit[role][1] || !canTrain(s, base, role, 'Enemy')) continue
    balance -= kit[role][1]
    orders.push({ base, role })
    if (s.mission === 17) break
  }
  return orders
}
export function capture(s: Field, u: Force) {
  const b = work(s, u.at)
  if (!b || b.barrier || b.side === u.side || afloat(u) || !armed(u)) return
  if (b.queue) {
    s.funds[b.queue.owner].gold += b.queue.price
    s.log.push(`${b.queue.owner} refunded ${b.queue.price} gold`)
    b.queue = undefined
  }
  if (s.dynasty) {
    if (u.side === 'You') b.lostPost = false
    else if (b.side === 'You') b.lostPost = true
    if (u.side === 'You' && b.train && ['K01', 'K07'].includes(s.dynasty.id)) {
      // The refuge and withdrawal have no replacement troops, even from a captured camp.
      b.train = undefined
      b.roster = []
    }
  }
  b.side = u.side
  b.active = s.turn + 1
  b.hp = b.max
  s.log.push(`${u.side} captured ${b.name} at ${where(s, b.at)}`)
}
export function dawn(s: Field) {
  for (const team of sides) s.funds[team].gold += value(s, team)
  s.turn++
  for (const u of s.units) {
    u.spent = 0
    u.fired = false
  }
  const raised: Force[] = []
  for (const b of s.structures) {
    const q = b.queue
    if (!q || q.owner !== b.side || !b.hp || q.due > s.turn || b.active > s.turn) continue
    const n = pads(s, b)[0]
    if (n === undefined) continue
    const u = spawn(s, q.owner, q.role, n)
    raised.push(u)
    if (q.owner === 'You') s.raised++

    b.queue = undefined
    s.log.push(`Dawn ${s.turn} · ${u.side} ${u.role} deployed at ${where(s, n)}`)
  }
  return raised
}
export function dropZones(s: Field, u: Force) {
  if (!u.cargo || u.fired) return []
  return neighbors(s, u.at).filter(
    (n) =>
      terrain(s, false, n) &&
      s.terrain[n] !== 'Bridge' &&
      !troop(s, n) &&
      !work(s, n) &&
      (u.side === 'Enemy'
        ? n % s.width < s.river[Math.floor(n / s.width)]
        : s.rule === 'land' && distance(s, n, s.exit) <= 1),
  )
}
export const fenceSites = (s: Field) =>
  s.ready || !s.token || s.fence >= 0
    ? []
    : s.terrain.flatMap((g, n) =>
        g === 'Plain' &&
        !work(s, n) &&
        !troop(s, n) &&
        distance(s, n, s.home) <= 3 &&
        !s.roads.some((r) => r.includes(n)) &&
        n !== s.cache &&
        !s.papers.includes(n)
          ? [n]
          : [],
      )

export function play(before: Field, order: Order, animate = false) {
  const s = structuredClone(before),
    beats: Cue[] = []
  const invalid = () => ({ state: before, beats: [] as Cue[], ok: false })
  if (s.result) return invalid()
  function emit(cue: Cue) {
    if (animate) beats.push({ ...cue, scene: structuredClone(s) })
  }
  function deploy(u: Force) {
    emit({
      kind: 'deploy',
      from: u.at,
      to: u.at,
      side: u.side,
      value: u.name,
      weapon: kit[u.role][0],
    })
  }
  function unload(u: Force, to: number) {
    if (!dropZones(s, u).includes(to)) return false
    u.cargo = 0
    u.fired = true
    u.protected = false
    const newcomer = spawn(
      s,
      u.side === 'Enemy' ? 'Enemy' : 'You',
      u.side === 'Enemy' && s.mission === 29 ? 'Archers' : 'Infantry',
      to,
    )
    newcomer.fired = true
    if (u.side === 'You') s.delivered++
    deploy(newcomer)
    return true
  }
  function move(u: Force, to: number, route?: Route) {
    if (!route || u.fired || u.spent) return false
    emit({
      kind: 'march',
      from: u.at,
      to,
      path: route.path,
      value: u.name,
      side: u.side,
      weapon: kit[u.role][0],
    })
    u.at = to
    u.spent = route.cost
    capture(s, u)
    arrive(s, u)
    return true
  }
  function strike(u: Force, to: number) {
    const t = troop(s, to) ?? work(s, to)
    if (!t) return false
    const power = damage(s, u, t)
    if (!power) return false
    u.fired = true
    emit({
      kind: 'hit',
      from: u.at,
      to,
      value: `−${power}`,
      side: u.side,
      weapon: kit[u.role][0],
      work: 'kind' in t ? t.kind : undefined,
    })
    const alive = Math.max(0, ('slots' in t ? hp(t) : t.hp) - power)
    if ('slots' in t) {
      t.slots[0].hp = alive
      if (t.morale !== undefined) t.morale = Math.max(0, t.morale - 10)
    } else t.hp = alive
    s.log.push(`${u.side} ${u.role} hit ${t.name} at ${where(s, to)} · −${power}`)
    if (!alive) {
      emit({
        kind: 'fall',
        from: to,
        to,
        side: u.side,
        value: 'slots' in t ? 'Routed' : 'Breached',
        work: 'kind' in t ? t.kind : undefined,
      })
      if ('slots' in t) {
        if ((s.story || s.dynasty) && t.side === 'You') s.losses = (s.losses ?? 0) + 1
        if (t.protected && !s.fallen) s.fallen = t.name
        if (t.side === 'You' && isSupply(t)) s.casualties++
        s.units = s.units.filter((v) => v.id !== t.id)
      } else if (t.preserve) s.fallen = t.name
      else if (t.barrier && t.side === 'Enemy' && t.name !== 'Boom') s.breached++
    }
    return true
  }
  function enemy() {
    let intent = s.intent
    for (const { base, role } of purchases(s)) train(s, base, role, 'Enemy')
    const line = s.units.filter((u) => u.side === 'Enemy')
    for (const u of line) {
      const goal = counter(s, u, intent)
      const ways = paths(s, u),
        shots = aim(s, u, ways)
      const via = compare(s, u, goal).via
      const rank = (n: number) => {
        const target = troop(s, n),
          b = work(s, n)
        return (
          (n === goal ? 150 : 0) +
          (n === via ? 100 : 0) +
          (target ? 55 + (100 - hp(target)) / 3 : 0) +
          (b?.barrier ? 12 : 0) -
          distance(s, n, goal) * 5
        )
      }
      const shot = [...shots.keys()].sort((a, b) => rank(b) - rank(a))[0]
      const captureGoal =
        work(s, goal) &&
        ways.has(goal) &&
        !afloat(u) &&
        !work(s, goal)?.barrier &&
        !troop(s, goal) &&
        work(s, goal)?.side !== 'Enemy'
      const point = shots.get(shot)
      const destination = captureGoal
        ? goal
        : (point ??
          (distance(s, u.at, goal) <= reach(u) && troop(s, goal) ? u.at : steer(s, u, goal, ways)))
      if (destination !== u.at && destination >= 0) move(u, destination, ways.get(destination))
      const landing = dropZones(s, u)[0]
      if (landing !== undefined) unload(u, landing)
      else {
        const victims = [...s.units, ...s.structures]
          .filter((t) => damage(s, u, t) > 0)
          .sort((a, b) => rank(b.at) - rank(a.at))
        if (victims.length) strike(u, victims[0].at)
      }
      intent = plan(s)
    }
    resolve(s, value(s, 'You'))
    if (!s.result) {
      for (const u of dawn(s)) deploy(u)
      s.intent = plan(s)
    }
  }
  switch (order.op) {
    case 'power':
      if (!activate(s, order.skill)) return invalid()
      break
    case 'end':
      enemy()
      break
    case 'fence': {
      if (!fenceSites(s).includes(order.to)) return invalid()
      add(s, order.to, 'Reserve fence', 'You', 'Wall', 30)
      s.fence = order.to
      break
    }
    case 'terms':
      if (!canOffer(s)) return invalid()
      s.terms = true
      break
    case 'train': {
      const b = work(s, order.base)
      if (!b || !train(s, b, order.role, 'You')) return invalid()
      break
    }
    default: {
      const u = s.units.find((v) => v.id === order.id && v.side === 'You')
      if (!u || u.fired) return invalid()
      if (order.op === 'general') {
        if (s.dynasty && order.general !== 1) return invalid()
        if (
          u.general >= 0 ||
          !armed(u) ||
          u.spent ||
          !generals[order.general] ||
          s.units.some((v) => v.side === 'You' && v.general === order.general)
        )
          return invalid()
        u.general = order.general
        emit({
          kind: 'assign',
          side: 'You',
          from: u.at,
          to: u.at,
          value: s.dynasty ? captain(s) : generals[u.general].name,
        })
      } else if (order.op === 'unload') {
        if (!unload(u, order.to)) return invalid()
      } else {
        const ways = paths(s, u)
        if (order.op === 'move') {
          if (!move(u, order.to, ways.get(order.to))) return invalid()
        } else {
          if (order.op !== 'attack') return invalid()
          const from = aim(s, u, ways).get(order.to)
          if (
            from === undefined ||
            (from !== u.at && !move(u, from, ways.get(from))) ||
            !strike(u, order.to)
          )
            return invalid()
        }
      }
    }
  }
  if (
    order.op !== 'end' &&
    (s.mission === 10 ||
      (s.exit >= 0 && s.units.some((u) => u.side === 'You' && u.at === s.exit)) ||
      s.breached !== before.breached ||
      s.structures.some(
        (b, i) => b.side !== before.structures[i]?.side || (!b.hp && before.structures[i]?.hp),
      ))
  )
    s.intent = plan(s)
  if (order.op !== 'fence') s.ready = true
  s.log = s.log.slice(-80)
  return { state: s, beats, ok: true }
}
