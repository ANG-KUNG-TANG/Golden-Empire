import councilSeal from '../../../../../../content/equipment/W11.json'
import type { BattleView } from '../../../adapters/wasm/battle'
import { openField } from '../../battle/roads/fields'
import { type Order, type Field, work, held, owns } from '../../battle/roads/model'
import { play } from '../../battle/roads/engine'
import { actsix, minimum, reforms, weights } from './chapters'

type Snapshot = BattleView['snapshot']
export type Policy = 0 | 1
export type Vote = [Policy, Policy, Policy]
export type Event =
  | { type: 'march'; policy: Policy }
  | { type: 'vote'; vote: Vote }
  | { type: 'order'; order: Order }
  | { type: 'restart' | 'accept' | 'seal' }
  | { type: 'train'; skill: 0 | 1 | 2 }
export type RecordEntry = {
  id: number
  choice: string
  gold: number
  materials: number
  xp: number
  optional: string[]
  round: number
  losses: number
  resistance: number
}
export type Reign = {
  ledger: RecordEntry[]
  field?: Field
  policy: Policy
  seal: boolean
  resistance: number
  funds: number[]
  people: number
  stores: number
  accords: number
  army: number
  level: number
  xp: number
  training: number
  gold: number
  materials: number
  stats: number[]
}
export const bounded = (n: number) => Math.min(100, Math.max(0, n))
export const current = (s: Reign) => 24 + s.ledger.length
export const rank = (s: Reign) => (current(s) > 26 ? 'Imperial Sovereign' : 'Supreme Commander')
export const cap = (s: Reign) => (current(s) > 26 ? 50 : 45)
export const admin = (s: Reign) => bounded(s.stats[1] + (s.seal ? councilSeal.administration : 0))
export function inherit(snapshot: Snapshot): Reign {
  if (snapshot.cleared !== 23) throw Error('Complete the 1569 campaign first')
  const r = snapshot.realm,
    south = r.south
  return {
    ledger: [],
    policy: 0,
    seal: false,
    resistance: bounded(49 + Math.round(south.resistance / 5)),
    funds: [88, 48 + (south.envoy ? 5 : 0), 48 + (south.rescued ? 5 : 0)],
    people: 35 + (south.rescued ? 15 : 0) + (south.drum ? 10 : 0),
    stores: 40 + (south.stores ? 10 : 0),
    accords: 35 + (south.compact ? 10 : 0) + (south.oath ? 5 : 0),
    army: 100,
    level: r.level,
    xp: r.xp,
    training: r.training,
    gold: r.gold,
    materials: r.materials,
    stats: [snapshot.stats[3], snapshot.stats[4], snapshot.stats[5]],
  }
}
export function score(values: number[]) {
  const total = Math.round(weights.reduce((sum, w, i) => sum + w * bounded(values[i]), 0) / 100)
  return {
    total,
    title: total >= 80 ? 'Stable legacy' : total >= 50 ? 'Fragile legacy' : 'Overextended legacy',
  }
}
export function legacy(s: Reign) {
  const values = [s.funds[2], s.people, s.stores, s.accords, s.army].map(bounded)
  return { ...score(values), values }
}
export function project(s: Reign, choices: Vote) {
  const values = [s.funds[0], s.funds[1] + s.stats[0] - 97, s.funds[2] + admin(s) - 91]
  return values.map((v, i) =>
    bounded(reforms.reduce((a, r, j) => a + Number(r.options[choices[j]][i + 1]), v)),
  )
}
export const passes = (values: number[]) => minimum.every((target, i) => values[i] >= target)
export function deploy(s: Reign, choice: Policy) {
  const n = current(s)
  if (n !== 24 && n !== 25 && n !== 27 && n !== 28) throw Error('No field at this chapter')
  const field =
    n === 24
      ? openField(39)
      : n === 25
        ? openField(41, 2)
        : n === 27
          ? openField(43)
          : openField(45, 7)
  field.story = n
  field.resilience = Math.max(0, s.stats[2] - 95)
  field.losses = 0
  if (choice) field.funds.You.gold += 30
  if (n === 24 || n === 27) {
    field.food = field.limit - 1 + (choice ? 0 : 2)
    field.cache = 2 * field.width + 3
    field.terrain[field.cache] = 'Plain'
    if (n === 24) {
      const camp = work(field, field.targets[0])
      if (camp) camp.name = 'Rice camp'
    }
  }
  if (n === 25) {
    field.food = 6
    field.cache = 2 * field.width + 3
    field.terrain[field.cache] = 'Plain'
    field.funds.Enemy.gold += s.resistance >= 60 ? 30 : 0
  }
  if (n === 28) {
    field.limit = 8
    const heir = field.units.find((u) => u.id === field.commander)
    if (heir) {
      heir.name = 'Nanda Bayin'
      heir.protected = true
    }
  }
  if (n >= 27 && s.funds[1] >= 70) field.token = true
  return field
}
function award(s: Reign, optional: string[], choice: string) {
  const id = current(s),
    extra = Math.min(2, optional.length),
    final = Number(id === 28)
  const xp = 720 + 30 * extra + 100 * final,
    gold = 150 + 30 * extra + 100 * final,
    materials = 20 + 5 * extra + 10 * final
  s.ledger.push({
    id,
    choice,
    xp,
    gold,
    materials,
    optional,
    round: s.field?.turn ?? 0,
    losses: s.field?.losses ?? 0,
    resistance: s.resistance,
  })
  s.gold += gold
  s.materials += materials
  s.xp += xp
  while (s.level < cap(s) && s.xp >= 50 + 10 * (s.level - 1)) {
    s.xp -= 50 + 10 * (s.level - 1)
    s.level++
    s.training++
  }
  s.field = undefined
  s.policy = 0
}
function settle(s: Reign, f: Field) {
  const n = current(s),
    cooperative = s.policy === 0,
    losses = f.losses ?? 0,
    optional: string[] = []
  const early = f.turn <= f.limit - 2
  if (losses <= 1) optional.push('Preserve the army')
  if (early && n !== 25 && n !== 28) optional.push('Return ahead of time')
  s.army = bounded(s.army - losses * 5)
  if (n === 24 || n === 25) {
    s.resistance = bounded(s.resistance + (cooperative ? -18 : 16) + Math.min(10, losses * 2))
    s.funds[0] += cooperative ? -6 : 9
    s.funds[1] += cooperative ? 7 : -3
    s.funds[2] += cooperative ? 4 : -2
    s.accords += cooperative ? 16 : -10
    s.people += cooperative ? 10 : -8
    s.stores += cooperative ? 10 : 1
  }
  if (n === 25) {
    if (held(f) === 2 && f.targets.every((t) => work(f, t)?.hp === work(f, t)?.max)) {
      optional.push('Keep both settlements intact')
      s.people += 8
    }
    s.funds[2] -= Math.floor(s.resistance / 25)
    s.seal = true
  }
  if (n === 27) {
    s.people += cooperative ? 10 : -6
    s.army += cooperative ? 0 : 8
    s.stores += cooperative ? 12 : -5
  }
  if (n === 28) {
    if (owns(f, f.home) && work(f, f.home)?.hp === 120) optional.push('Keep the palace intact')
    s.funds[2] += cooperative ? 8 : -12
    s.accords += cooperative ? 12 : -8
    s.people += cooperative ? 5 : -6
    s.army += cooperative ? 0 : 5
  }
  s.funds = s.funds.map(bounded)
  award(s, optional, actsix[n - 24].choices[s.policy][0])
}
const valid = (v: number) => v === 0 || v === 1
// Only validated actions advance the journal. Result and rewards are never
// read from browser-supplied snapshots.
export function enact(s: Reign, e: Event): Reign | null {
  const n = current(s)
  if (n > 28) return null
  if (e.type === 'order') {
    if (
      !s.field ||
      !e.order ||
      !['move', 'attack', 'unload', 'train', 'general', 'fence', 'end', 'terms'].includes(
        e.order.op,
      )
    )
      return null
    const result = play(s.field, e.order)
    return result.ok ? { ...s, field: result.state } : null
  }
  const t = structuredClone(s)
  if (e.type === 'accept') {
    if (!t.field || t.field.result !== 'Victory') return null
    settle(t, t.field)
    return t
  }
  if (e.type === 'restart') {
    if (!t.field || t.field.result === 'Victory') return null
    t.field = deploy(t, t.policy)
    return t
  }
  if (t.field) return null
  if (
    e.type === 'train' &&
    [0, 1, 2].includes(e.skill) &&
    t.training > 0 &&
    t.stats[e.skill] < 100 &&
    (e.skill !== 1 || admin(t) < 100)
  ) {
    t.training--
    t.stats[e.skill]++
    return t
  }
  if (n === 26) {
    if (e.type === 'seal') {
      t.seal = !t.seal
      return t
    }
    if (e.type !== 'vote' || !Array.isArray(e.vote) || e.vote.length !== 3 || !e.vote.every(valid))
      return null
    const result = project(t, e.vote)
    if (!passes(result)) return null
    t.funds = result
    t.people += e.vote[0] === 0 ? 12 : -8
    t.stores += e.vote[2] === 0 ? 14 : -8
    t.accords += e.vote[1] === 0 ? 8 : -6
    t.resistance = bounded(t.resistance + (e.vote[1] === 0 ? -12 : 8))
    const bonus = []
    if (result[1] >= 70) bonus.push('Win the governors’ trust')
    if (result[2] >= 75) bonus.push('Stabilize the provinces')
    award(t, bonus, reforms.map((r, i) => r.options[e.vote[i]][0]).join(' · '))
    return t
  }
  if (e.type !== 'march' || !valid(e.policy)) return null
  t.policy = e.policy
  t.field = deploy(t, t.policy)
  return t
}
export function replay(snapshot: Snapshot, events: Event[]) {
  let s = inherit(snapshot)
  for (const e of events) {
    const next = enact(s, e)
    if (!next) throw Error('Invalid Act VI order')
    s = next
  }
  return s
}
