import { modify, type Command } from './dynasty'
import {
  type Theater,
  type Company,
  type Structure,
  location,
  distance,
  neighbors,
  water,
} from '../command/theater'
import type { Beat } from '../command/orders'
import text from '../../../../../../content/campaigns/roads.json'

export const chapters: Record<number, string[]> = text.battles
export const themes = text.acts
export type Team = 'You' | 'Enemy'
export type Role =
  | 'Militia'
  | 'Matchlocks'
  | 'Infantry'
  | 'Spears'
  | 'Archers'
  | 'Riders'
  | 'Breach team'
  | 'Guns'
  | 'Boat'
  | 'Cart'
  | 'Barge'
  | 'Envoy'
  | 'Elephant'
// sprite, price, movement, reach, unit damage, structural damage
export const kit: Record<Role, [number, number, number, number, number, number]> = {
  Militia: [0, 20, 3, 1, 31, 10],
  Matchlocks: [5, 55, 2, 3, 42, 14],
  Infantry: [0, 30, 3, 1, 42, 15],
  Spears: [1, 30, 3, 1, 38, 15],
  Archers: [2, 40, 3, 3, 31, 8],
  Riders: [3, 60, 5, 1, 46, 15],
  'Breach team': [0, 50, 3, 1, 34, 40],
  Guns: [6, 70, 2, 2, 48, 50],
  Boat: [7, 50, 4, 2, 37, 25],
  Cart: [0, 0, 2, 0, 0, 0],
  Barge: [7, 0, 3, 0, 0, 0],
  Envoy: [0, 0, 3, 0, 0, 0],
  Elephant: [4, 80, 3, 1, 60, 35],
}
export type Force = Company & {
  role: Role
  name: string
  morale?: number
  protected?: boolean
  cargo?: number
  cart?: boolean
}
export type Queue = { role: Role; price: number; owner: Team; due: number }
export type Work = Structure & {
  name: string
  barrier?: boolean
  preserve?: boolean
  income?: number
  train?: 'land' | 'sea'
  active: number
  ordered: number
  roster?: Role[]
  lostPost?: boolean
  queue?: Queue
}
export type Goal =
  | 'escort'
  | 'flags'
  | 'hold'
  | 'rally'
  | 'dispatch'
  | 'terms'
  | 'pass'
  | 'fleet'
  | 'land'
  | 'rescue'
  | 'treasury'
  | 'guns'
  | 'link'
  | 'siege'
export type Intent = {
  at: number
  strategy: string
  targetId?: number
  route: 'Breach' | 'Detour' | 'Advance'
  via?: number
  turn: number
}
export type Field = Omit<Theater, 'units' | 'structures'> & {
  units: Force[]
  structures: Work[]
  story?: 24 | 25 | 27 | 28
  dynasty?: Command
  resilience?: number
  losses?: number
  rule: Goal
  need: number
  streak: number
  rounds: number
  delivered: number
  exit: number
  food: number
  cache: number
  papers: number[]
  terms: boolean
  rescued: number[]
  intent: Intent
  roads: number[][]
  ready: boolean
  token: boolean
  fence: number
  raised: number
  fallen: string
  casualties: number
  breached: number
}
export type Order =
  | { op: 'power'; skill: string }
  | { op: 'move' | 'attack' | 'unload'; id: number; to: number }
  | { op: 'train'; base: number; role: Role }
  | { op: 'fence'; to: number }
  | { op: 'end' | 'terms' }
  | { op: 'general'; id: number; general: number }
export type Cue = Beat & { scene?: Field }
export const troop = (s: Field, n: number) => s.units.find((u) => u.at === n)
export const work = (s: Field, n: number) => s.structures.find((b) => b.at === n)
export const afloat = (u: Force) => kit[u.role][0] === 7
export const armed = (u: Force) => kit[u.role][4] > 0
export const owns = (s: Field, n: number, team: Team = 'You') => {
  const b = work(s, n)
  return b?.side === team && b.hp > 0
}
export const held = (s: Field) => s.targets.filter((n) => owns(s, n)).length
export const where = (s: Field, n: number) => location(s, n)
export const gold = (s: Field, team: Team) => s.funds[team].gold
export const value = (s: Field, team: Team) =>
  s.structures.reduce(
    (a, b) => a + (b.side === team && b.hp > 0 && b.active <= s.turn + 1 ? (b.income ?? 0) : 0),
    0,
  )
export const isSupply = (u: Force) => ['Cart', 'Barge', 'Envoy'].includes(u.role)
export const sides: Team[] = ['You', 'Enemy']
export const stock = (b: Work): Role[] =>
  b.roster ??
  (b.train === 'sea'
    ? ['Boat']
    : b.train === 'land'
      ? ['Infantry', 'Spears', 'Archers', 'Breach team', 'Riders', 'Guns', 'Elephant']
      : [])
export function spawn(
  s: Field,
  side: Team,
  role: Role,
  n: number,
  name: string = role,
  general = -1,
): Force {
  const u: Force = {
    id: s.nextId++,
    at: n,
    side,
    role,
    name,
    general,
    cart: role === 'Cart',
    slots: [{ kind: kit[role][0], hp: 100, xp: 0 }],
    spent: 0,
    fired: false,
    cool: 0,
    boost: false,
  }
  if (s.dynasty && side === 'You')
    u.morale = 75 + s.dynasty.morale + (s.dynasty.trained.includes(role) ? 5 : 0)
  s.units.push(u)
  return u
}
export function add(
  s: Field,
  n: number,
  name: string,
  side: Work['side'],
  kind: Work['kind'],
  hp = 80,
): Work {
  if (work(s, n) || n < 0 || n >= s.terrain.length)
    throw Error(`Site conflict ${s.mission}/${s.level} ${name} ${n}`)
  const b: Work = {
    at: n,
    side,
    kind,
    name,
    hp,
    max: hp,
    active: 1,
    ordered: 0,
    barrier: kind === 'Wall',
  }
  s.structures.push(b)
  return b
}
export const hp = (u: Force) => u.slots[0].hp
export const speed = (u: Force) =>
  kit[u.role][2] +
  Number((u.general === 5 && u.role === 'Riders') || (u.general === 3 && afloat(u)))
export const reach = (u: Force) => kit[u.role][3] + Number(u.general === 2 && u.role === 'Archers')
export const cost = (s: Field, n: number) => {
  const b = work(s, n)
  return (b?.barrier && !b.hp) || ['Forest', 'Hill'].includes(s.terrain[n]) ? 2 : 1
}
export function terrain(s: Field, sea: boolean, n: number) {
  const g = s.terrain[n]
  return !!g && g !== 'Mountain' && (g === 'Bridge' || sea === water(g))
}
export function pads(s: Field, b: Work) {
  return neighbors(s, b.at).filter(
    (n) =>
      !troop(s, n) &&
      terrain(s, b.train === 'sea', n) &&
      !(work(s, n)?.barrier && work(s, n)?.hp) &&
      !work(s, n)?.train,
  )
}
export function damage(s: Field, u: Force, t: Force | Work, from = u.at) {
  const gap = distance(s, from, t.at)
  if (!gap || gap > reach(u) || u.fired || !armed(u) || u.side === t.side) return 0
  if (!('slots' in t)) {
    if (t.side === 'Neutral' || !t.hp || troop(s, t.at)) return 0
    return (
      kit[u.role][5] +
      (s.dynasty &&
      u.role === 'Guns' &&
      u.side === 'You' &&
      ['Wall', 'Fort', 'Tower'].includes(t.kind)
        ? s.dynasty.cannon
        : 0)
    )
  }
  const k = kit[u.role]
  let dmg = k[4]
  if (u.role === 'Spears' && ['Riders', 'Elephant'].includes(t.role)) dmg += 30
  if (u.role === 'Riders' && ['Archers', 'Guns'].includes(t.role)) dmg += 22
  if (u.general >= 0) dmg += 7
  if (s.resilience && t.id === s.commander) dmg -= s.resilience
  if (
    gap === 1 &&
    s.units.some(
      (v) =>
        v.side === u.side &&
        armed(v) &&
        v.id !== u.id &&
        distance(s, v.at, t.at) === 1 &&
        distance(s, v.at, from) === 2,
    )
  )
    dmg *= 1.15
  if (s.dynasty) dmg = modify(s, u, t, dmg)
  if (s.terrain[t.at] === 'Hill' || s.terrain[t.at] === 'Forest') dmg *= 0.8
  if (owns(s, t.at, t.side === 'Enemy' ? 'Enemy' : 'You')) dmg *= 0.85
  return Math.round(dmg)
}
export type Route = { path: number[]; cost: number }
export function paths(s: Field, u: Force, limit = speed(u), breach = false, ignoreUnits = false) {
  const map = new Map<number, Route>()
  if (u.spent || u.fired) return map
  const sea = afloat(u)
  const todo = [u.at]
  map.set(u.at, { path: [u.at], cost: 0 })
  while (todo.length) {
    const n = todo.shift() as number,
      pre = map.get(n) as Route
    for (const to of neighbors(s, n)) {
      if (!terrain(s, sea, to) || (!ignoreUnits && troop(s, to))) continue
      const b = work(s, to)
      const closed = b?.barrier && b.hp > 0
      if (closed && (!breach || b.side === u.side || !kit[u.role][5])) continue
      const price =
        pre.cost + (closed ? 2 + Math.ceil(b.hp / kit[u.role][5]) * speed(u) : cost(s, to))
      if (price > limit || price >= (map.get(to)?.cost ?? Infinity)) continue
      map.set(to, { path: [...pre.path, to], cost: price })
      todo.push(to)
    }
  }
  map.delete(u.at)
  return map
}
export function aim(s: Field, u: Force, routes = paths(s, u)) {
  const out = new Map<number, number>()
  if (!armed(u) || u.fired) return out
  for (const t of [...s.units, ...s.structures]) {
    if (t.side === u.side || t.side === 'Neutral') continue
    let best = Infinity
    for (const pos of [u.at, ...routes.keys()]) {
      if (!damage(s, u, t, pos)) continue
      const price = routes.get(pos)?.cost ?? 0
      if (price < best) {
        best = price
        out.set(t.at, pos)
      }
    }
  }
  return out
}
