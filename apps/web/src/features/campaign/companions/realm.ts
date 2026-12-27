import { play } from '../../battle/roads/engine'
import type { Order } from '../../battle/roads/model'
import { council, vote } from './court'
import { muster } from './maps'
import {
  type Realm,
  type Line,
  kings,
  chapter,
  gear,
  cost,
  earned,
  workshop,
  availableSkills,
  routes,
} from './registry'
export type Event =
  | { type: 'start' | 'restart' | 'skip' | 'accept' | 'swap' }
  | { type: 'vote' | 'train'; index: number }
  | { type: 'order'; order: Order }
  | { type: 'skill' | 'improve' | 'forge'; id: string }
export function initial(line: Line): Realm {
  return {
    line,
    index: 0,
    log: [],
    xp: 0,
    level: 1,
    gold: 0,
    materials: 0,
    training: 0,
    skillPoints: 0,
    stats: [...kings[line].attributes],
    upgrades: {},
    arts: {},
    survived: {},
    spear: false,
  }
}
export const nextLevel = (s: Realm) => 50 + 10 * (s.level - 1)
export function award(n: number, bonus: number, final: boolean) {
  return {
    xp: 120 * n + 30 * bonus + (final ? 100 : 0),
    gold: 150 + 30 * bonus + (final ? 100 : 0),
    materials: 20 + 5 * bonus + (final ? 10 : 0),
  }
}
// Return null on an illegal action. Replays never trust client-supplied balances or board snapshots.
export function advance(before: Realm, e: Event): Realm | null {
  const m = chapter(before),
    active = !!(before.field || before.court)
  if (e.type === 'order') {
    if (!before.field || !e.order) return null
    const result = play(before.field, e.order)
    return result.ok ? { ...before, field: result.state } : null
  }
  const s = structuredClone(before)
  if (e.type === 'start' || e.type === 'restart') {
    if (
      !m ||
      active !== (e.type === 'restart') ||
      s.field?.result === 'Victory' ||
      s.court?.result === 'Victory'
    )
      return null
    if (m.mode === 'court') s.court = council(s)
    else s.field = muster(s)
  } else if (e.type === 'vote') {
    if (!s.court || !vote(s, s.court, e.index)) return null
  } else if (e.type === 'skill') {
    const c = s.court
    if (!c || c.result || c.used.includes(e.id) || !availableSkills(s).some((k) => k.id === e.id))
      return null
    if (e.id === 'S-A1') c.harvest = 3
    else if (e.id === 'S-A3') c.discount = true
    else return null
    c.used.push(e.id)
  } else if (e.type === 'skip' || e.type === 'accept') {
    const skip = e.type === 'skip'
    if (!m || (skip ? !m.optional : s.field?.result !== 'Victory' && s.court?.result !== 'Victory'))
      return null
    const round = s.field?.turn ?? s.court?.round ?? 0
    const losses = s.field?.losses ?? 0
    const bonus = skip
      ? 0
      : Number(round < m.limit) + Number(s.court ? s.court.budget >= 10 : !losses)
    s.log.push({ id: m.id, skipped: skip, bonus, round, losses })
    s.index++
    if (!skip) {
      const r = award(s.index, bonus, s.index === routes[s.line].length)
      s.xp += r.xp
      s.gold += r.gold
      s.materials += r.materials
      while (s.xp >= nextLevel(s)) {
        s.xp -= nextLevel(s)
        s.level++
        s.training++
        if (s.level % 5 === 0) s.skillPoints++
      }
      if (s.field) {
        const survivors = new Set(s.field.units.filter((u) => u.side === 'You').map((u) => u.role))
        for (const role of survivors) s.survived[role] = (s.survived[role] ?? 0) + 1
      }
    }
    delete s.field
    delete s.court
  } else if (active) return null
  else if (e.type === 'train') {
    if (
      (e.index === 4 && s.line !== 'A') ||
      ![1, 2, 4].includes(e.index) ||
      !s.training ||
      s.stats[e.index] >= 100
    )
      return null
    s.stats[e.index]++
    s.training--
  } else if (e.type === 'improve') {
    const tier = s.arts[e.id] ?? 1
    if (!s.skillPoints || tier >= 3 || !availableSkills(s).some((k) => k.id === e.id)) return null
    s.arts[e.id] = tier + 1
    s.skillPoints--
  } else if (e.type === 'forge') {
    const tier = s.upgrades[e.id] ?? 1,
      item = gear.find((g) => g.id === e.id)
    if (!item || !earned(s, item.gate) || tier >= workshop(s)) return null
    const [g, t] = cost[tier - 1]
    if (s.gold < g || s.materials < t) return null
    s.gold -= g
    s.materials -= t
    s.upgrades[e.id] = tier + 1
  } else if (e.type === 'swap') {
    if (!earned(s, 'A03')) return null
    s.spear = !s.spear
  } else return null
  return s
}
export const saveKey = (line: Line) => `golden-empires.companions.v1.${line}`
export function replay(line: Line, raw: string) {
  const data = JSON.parse(raw)
  if (data?.version !== 1 || data.line !== line || !Array.isArray(data.events))
    throw Error('Unrecognized journal')
  const events: Event[] = data.events
  let state = initial(line)
  for (const e of events) {
    const next = advance(state, e)
    if (!next) throw Error('Invalid campaign action')
    state = next
  }
  return { state, events }
}
export function read(line: Line) {
  const empty = {
    state: initial(line),
    events: [] as Event[],
    raw: null as string | null,
    corrupt: false,
    temporary: false,
  }
  let raw: string | null
  try {
    raw = localStorage.getItem(saveKey(line))
  } catch {
    return { ...empty, temporary: true }
  }
  if (raw === null) return empty
  try {
    return { ...empty, ...replay(line, raw), raw }
  } catch {
    return { ...empty, corrupt: true, raw }
  }
}
