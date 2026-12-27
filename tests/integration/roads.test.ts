import { it, expect, describe } from 'vitest'
import {
  battles,
  levels,
  neighbors,
  distance,
} from '../../apps/web/src/features/battle/command/theater'
import { openField } from '../../apps/web/src/features/battle/roads/fields'
import {
  type Field,
  type Role,
  type Order,
  type Work,
  work,
  paths,
  damage,
  armed,
  afloat,
  terrain,
  add,
  gold,
  pads,
  spawn,
  troop,
  cost,
  where,
} from '../../apps/web/src/features/battle/roads/model'
import {
  play,
  dawn,
  train,
  capture,
  canTrain,
  fenceSites,
} from '../../apps/web/src/features/battle/roads/engine'
import { resolve } from '../../apps/web/src/features/battle/roads/objectives'
import { compare, recruit } from '../../apps/web/src/features/battle/roads/strategy'
import { available, record } from '../../apps/web/src/features/battle/roads/journal'
import solutions from './roads-routes.json'

const routes: Record<string, string> = solutions
function decode(order: string): Order {
  const [op, a, b] = order.split(':')
  if (op === 'E') return { op: 'end' }
  if (op === 'P') return { op: 'terms' }
  if (op === 'T') return { op: 'train', base: Number(a), role: b.replace('_', ' ') as Role }
  return {
    op: op === 'M' ? 'move' : op === 'A' ? 'attack' : 'unload',
    id: Number(a),
    to: Number(b),
  }
}
function issue(s: Field, o: Order) {
  const r = play(s, o)
  if (!r.ok)
    throw Error(`0.7.8 B${s.mission} / ${s.level} round ${s.turn} rejected ${JSON.stringify(o)}`)
  return r.state
}
const site = (s: Field, n: number) => work(s, n) as Work
const matches = battles.flatMap((m) => Array.from({ length: levels(m) }, (_, i) => [m, i + 1]))
describe('The roads we leave behind', () => {
  it('can deploy both armies, travel both roads and break the opposing line on each opening', () => {
    expect(matches).toHaveLength(253)
    for (const [m, l] of matches) {
      const s = openField(m, l)
      const label = `B${m}/${l}`
      for (const u of s.units) expect(terrain(s, afloat(u), u.at), label).toBe(true)
      for (const route of s.roads) {
        expect(
          route
            .slice(1)
            .every((n, i) => neighbors(s, route[i]).includes(n) && terrain(s, false, n)),
          label,
        ).toBe(true)
      }
      for (const side of ['You', 'Enemy'] as const) {
        const base = site(s, side === 'You' ? s.home : s.target)
        expect(gold(s, side), label).toBe(60)
        expect(pads(s, base).length, label).toBeGreaterThan(0)
        expect(train(s, base, 'Infantry', side), label).toBe(true)
        expect(train(s, base, 'Infantry', side), label).toBe(false)
        const u = s.units.find((t) => t.side === side && armed(t) && !afloat(t))
        if (!u) throw Error(label)
        const march = paths(s, u, Infinity, false, true)
        const barrier = s.structures.find(
          (b) =>
            b.barrier &&
            b.side !== side &&
            neighbors(s, b.at).some((n) => (march.has(n) || n === u.at) && damage(s, u, b, n) > 0),
        )
        expect(barrier, label).toBeDefined()
      }
      const arrived = dawn(s)
      expect(
        arrived.map((u) => u.side),
        label,
      ).toEqual(['You', 'Enemy'])
      expect(
        arrived.every((u) => !u.spent && !u.fired),
        label,
      ).toBe(true)
    }
  }, 30000)
  it('wins all 253 standalone levels with legal orders and no reserve fence', () => {
    expect(Object.keys(routes)).toHaveLength(matches.length)
    for (const [m, l] of matches) {
      let s = openField(m, l)
      for (const cmd of routes[`${m}-${l}`].split(' ')) s = issue(s, decode(cmd))
      expect(s.result, `0.7.8 B${m}/${l} round ${s.turn} · ${s.reason}`).toBe('Victory')
      if (m === 10 && l === 1) {
        expect(s.food).toBe(0)
        expect(site(s, 23).hp).toBe(0)
        expect(s.cache).toBe(12)
      }
    }
  }, 120000)
  it('runs an exact B10 ford detour, cancels production at H2 and wins on the last food', () => {
    let s = openField(10)
    expect(s.terrain.map((g, n) => (g === 'Bridge' ? where(s, n) : '')).filter(Boolean)).toEqual([
      'E1',
      'E3',
    ])
    expect([s.home, s.cache, s.target, s.exit, s.limit, s.food]).toEqual([18, 12, 16, 26, 9, 6])
    expect([site(s, 23).hp, site(s, 29).hp, troop(s, 38)?.role, troop(s, 19)?.role]).toEqual([
      80,
      30,
      'Riders',
      'Cart',
    ])
    expect(recruit(s, s.target, s.intent)).toBe('Archers')
    for (const cmd of '6B2 4D1 1C1 3*C5 E 4F1 4*G2 6D2 3*C5 E 4*F2 3*C5 6E1 1D1 E 4G1 4*G2 6F1 3*G2 E 4H2 4*G2 3*F2 6H1 E 4*G2 6I2 E E E 6I3 E'.split(
      ' ',
    )) {
      if (cmd === 'E') s = issue(s, { op: 'end' })
      else {
        const to = (Number(cmd.at(-1)) - 1) * 9 + cmd.charCodeAt(cmd.length - 2) - 65
        s = issue(s, { op: cmd.includes('*') ? 'attack' : 'move', id: Number(cmd[0]), to })
        if (cmd === '6B2') expect(recruit(s, s.target, s.intent)).toBe('Riders')
        if (cmd === '6D2') expect([s.food, s.cache]).toEqual([8, -1])
        if (cmd === '4H2') expect([s.result, site(s, s.target).side]).toEqual(['', 'You'])
      }
    }
    expect([s.result, s.turn, s.food, site(s, 23).hp]).toEqual(['Victory', 9, 0, 80])
  })
  it('keeps blocked orders across a save and deploys at the first free dawn', () => {
    let s = issue(openField(10), { op: 'train', base: 18, role: 'Breach team' })
    expect(gold(s, 'You')).toBe(10)
    const slots = pads(s, site(s, s.home))
    for (const n of slots) spawn(s, 'You', 'Spears', n)
    s = JSON.parse(JSON.stringify(s))
    expect(dawn(s)).toHaveLength(0)
    expect(site(s, s.home).queue?.due).toBe(2)
    s.units = s.units.filter((u) => u.at !== slots[0])
    expect(dawn(s)[0].role).toBe('Breach team')
    expect(gold(s, 'You')).toBe(50)
  })
  it('refunds exactly once, and capture earns income at dawn only', () => {
    const s = openField(10),
      b = site(s, s.target)
    train(s, b, 'Riders', 'Enemy')
    const sailor = spawn(s, 'You', 'Boat', b.at)
    capture(s, sailor)
    expect(b.side).toBe('Enemy')
    sailor.role = 'Infantry'
    capture(s, sailor)
    capture(s, sailor)
    expect([gold(s, 'Enemy'), b.side, b.queue]).toEqual([60, 'You', undefined])
    expect(canTrain(s, b, 'Infantry', 'You')).toBe(false)
    dawn(s)
    expect([gold(s, 'Enemy'), gold(s, 'You'), canTrain(s, b, 'Infantry', 'You')]).toEqual([
      60,
      100,
      true,
    ])
  })
  it('does not occupy a bombarded town and enforces the move and fire budget', () => {
    let s = openField(10)
    const town = add(s, 5, 'Outpost', 'Enemy', 'Town', 50)
    const g = spawn(s, 'You', 'Guns', 6)
    s = issue(s, { op: 'attack', id: g.id, to: town.at })
    expect([site(s, 5).hp, site(s, 5).side]).toEqual([0, 'Enemy'])
    expect(play(s, { op: 'move', id: g.id, to: 5 }).ok).toBe(false)
    const u = spawn(s, 'You', 'Infantry', 4)
    s = issue(s, { op: 'move', id: u.id, to: 5 })
    expect(site(s, 5).side).toBe('You')
    expect(play(s, { op: 'move', id: u.id, to: 4 }).ok).toBe(false)
  })
  it('compares a long detour with a breach, and rubble costs two', () => {
    const s = openField(10)
    const u = spawn(s, 'You', 'Breach team', 22)
    const b = site(s, 23)
    expect(damage(s, u, b)).toBe(40)
    expect(paths(s, u).has(23)).toBe(false)
    const route = compare(s, u, 26)
    expect(route.breach).toBeLessThanOrEqual(route.detour)
    b.hp = 0
    expect(cost(s, 23)).toBe(2)
    expect(paths(s, u).get(23)?.cost).toBe(2)
    expect(distance(s, u.at, 23)).toBe(1)
  })
  it('gives protected deaths priority over simultaneous arrival and rejects starvation', () => {
    const s = openField(10)
    const cart = s.units.find((u) => u.role === 'Cart')
    if (!cart) throw Error('Missing cart')
    cart.at = s.exit
    s.fallen = 'Bayinnaung'
    s.turn = s.limit
    resolve(s, 20)
    expect(s.result).toBe('Defeat')
    const empty = openField(10)
    empty.food = 1
    expect(issue(empty, { op: 'end' }).reason).toBe('Supplies exhausted')
  })
  it('cannot farm reserve fences by replaying the same victory', () => {
    const s = openField(1)
    s.result = 'Victory'
    const reward = record({ earned: [], spent: [], completed: [] }, s)
    expect(record(reward, s)).toEqual(reward)
    expect(available(reward, 29)).toBe(true)
    const next = openField(29, 1, true)
    const spent = issue(next, { op: 'fence', to: fenceSites(next)[0] })
    expect(fenceSites(spent)).toHaveLength(0)
    expect(available(record(record(reward, spent), s), 29)).toBe(false)
  })

  it('requires a second lit signal on B26 and cannot win by waiting', () => {
    let s = openField(26)
    for (let i = 0; i < 2 && !s.result; i++) s = issue(s, { op: 'end' })
    expect(s.result).not.toBe('Victory')
  })
  it('keeps cinematic and quick orders identical, including the enemy budget', () => {
    const s = openField(10)
    const hit = play(s, { op: 'attack', id: 2, to: 23 }, true)
    expect(hit.beats.map((b) => b.kind)).toEqual(['march', 'hit'])
    expect(hit.state).toEqual(issue(s, { op: 'attack', id: 2, to: 23 }))
    const reply = play(hit.state, { op: 'end' }, true)
    expect(reply.state).toEqual(issue(hit.state, { op: 'end' }))
    expect(gold(reply.state, 'Enemy')).toBe(40)
    expect(site(reply.state, 29).hp).toBe(15)
    expect(reply.state.units.some((v) => v.side === 'Enemy' && v.role === 'Archers')).toBe(true)
  })
  it('resolves civilian destruction only after the full enemy reply', () => {
    const s = openField(8)
    const homes = s.structures.find((t) => t.preserve)
    if (!homes) throw Error('Missing homes')
    homes.hp = 1
    const guns = spawn(s, 'You', 'Guns', homes.at + 1)
    const r = issue(s, { op: 'attack', id: guns.id, to: homes.at })
    expect(r.result).toBe('')
    const after = issue(r, { op: 'end' })
    expect([after.result, after.reason]).toEqual(['Defeat', 'Homes lost'])
  })
})
