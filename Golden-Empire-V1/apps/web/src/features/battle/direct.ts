import type { BattleView, Unit } from '../../adapters/wasm/battle'
import { at, opposed, type Company, type Theater } from './command/theater'
import { act, forecast, paths, type Order, type Beat } from './command/orders'

type Route = { path: number[]; cost: number }
type Options = NonNullable<BattleView['options']>[string]

// Rank only legal destinations supplied by the appropriate battle engine.
// A shot from the current tile always wins. Equal costs prefer fewer steps.
function firstReach(origin: number, routes: Route[], valid: (hex: number) => boolean) {
  if (valid(origin)) return origin
  let best: Route | undefined
  for (const route of routes) {
    if (
      best &&
      (best.cost < route.cost ||
        (best.cost === route.cost && best.path.length <= route.path.length))
    )
      continue
    const n = route.path.at(-1)
    if (n !== undefined && valid(n)) best = route
  }
  return best?.path.at(-1)
}

function distance(a: number, b: number) {
  const r = Math.floor(a / 9),
    t = Math.floor(b / 9)
  const x = (a % 9) - Math.floor(r / 2) - ((b % 9) - Math.floor(t / 2))
  return Math.max(Math.abs(x), Math.abs(r - t), Math.abs(x + r - t))
}

export function storyTargets(u: Unit | undefined, units: Unit[], options?: Options) {
  const result = new Map<number, number>()
  if (!options || !u || u.enemy || !u.hp || !u.range || u.reload || u.attacked) return result
  for (const t of units) {
    if (!t.enemy || !t.hp) continue
    const here = options.attacks.some((a) => a.target === t.id)
    const from = firstReach(u.at, options.moves, (n) =>
      n === u.at ? here : distance(n, t.at) <= u.range,
    )
    if (from !== undefined) result.set(t.at, from)
  }
  return result
}

export function tacticalTargets(
  s: Theater,
  u?: Company,
  routes = u ? paths(s, u) : new Map<number, Route>(),
) {
  const result = new Map<number, number>()
  if (!u || u.side !== 'You' || u.fired || s.result) return result
  const available = Array.from(routes.values())
  // Occupy exposed supply sites with a move. Fight defenders first on shared tiles.
  for (const t of [...s.units, ...s.structures]) {
    if (!opposed(u.side, t.side) || result.has(t.at) || ('max' in t && (!t.hp || routes.has(t.at))))
      continue
    const from = firstReach(u.at, available, (n) => forecast(s, { ...u, at: n }, t) > 0)
    if (from !== undefined) result.set(t.at, from)
  }
  return result
}

export function tapOrders(s: Theater, u: Company, to: number, from: number): Order[] {
  const target = at(s, to)
  const hit = target && opposed(u.side, target.side)
  const series: Order[] = []
  if (from !== u.at) series.push({ op: 'move', id: u.id, to: from })
  series.push({ op: hit ? 'attack' : 'siege', id: u.id, to })
  return series
}

// Resolve everything on cloned state. Only the finished batch reaches the UI and save journal.
export function resolveOrders(s: Theater, series: Order[], animate = false) {
  const beats: Beat[] = [],
    orders: Order[] = []
  let state = s
  for (const order of series) {
    const next = act(state, order, animate)
    state = next.state
    orders.push(order)
    beats.push(...next.beats)
    if (state.result) break
  }
  return { state, orders, beats }
}
