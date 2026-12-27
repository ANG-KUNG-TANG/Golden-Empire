import { test, expect } from 'vitest'
import {
  advance,
  initial,
  replay,
  saveKey,
  type Event,
} from '../../apps/web/src/features/campaign/companions/realm'
import {
  chapter,
  routes,
  roster,
  type Realm,
  type Line,
  availableSkills,
  workshop,
  grade,
} from '../../apps/web/src/features/campaign/companions/registry'
import { muster } from '../../apps/web/src/features/campaign/companions/maps'
import { harvest, price } from '../../apps/web/src/features/campaign/companions/court'
import { play, purchases, capture } from '../../apps/web/src/features/battle/roads/engine'
import {
  type Order,
  stock,
  work,
  damage,
  kit,
} from '../../apps/web/src/features/battle/roads/model'
import { resolve } from '../../apps/web/src/features/battle/roads/objectives'
import { powers } from '../../apps/web/src/features/battle/roads/dynasty'
import log from './companion-routes.json'
const orders = log as Record<string, Order[]>
const actions: Record<string, number[]> = { A01: [2, 2, 3], A05: [1, 0, 3], A06: [0, 0, 2, 3] }
function step(s: Realm, e: Event) {
  const next = advance(s, e)
  if (!next) throw Error(`Rejected ${JSON.stringify(e)} at ${chapter(s)?.id}`)
  return next
}
function run(line: Line, skip = false, stop?: string) {
  let s = initial(line)
  const events: Event[] = []
  const act = (e: Event) => {
    s = step(s, e)
    events.push(e)
  }
  for (const m of routes[line]) {
    if (stop === m.id) break
    expect(chapter(s)).toEqual(m)
    if (m.optional && skip) {
      act({ type: 'skip' })
      continue
    }
    expect(advance(s, { type: 'accept' })).toBeNull()
    act({ type: 'start' })
    if (s.court) for (const index of actions[m.id]) act({ type: 'vote', index })
    else {
      for (const order of orders[m.id]) {
        act({ type: 'order', order })
        if (!s.field) throw Error('No field')
        if (order.op === 'end') {
          const roles = new Set([
            ...roster(m.id),
            ...(['K05', 'K06'].includes(m.id) ? ['Breach team'] : []),
          ])
          for (const u of s.field.units) expect(roles.has(u.role)).toBe(true)
          for (const b of s.field.structures)
            if (b.queue) expect(roles.has(b.queue.role)).toBe(true)
        }
      }
    }
    expect(s.court?.result ?? s.field?.result).toBe('Victory')
    expect(advance(s, { type: 'restart' })).toBeNull()
    act({ type: 'accept' })
    expect(advance(s, { type: 'accept' })).toBeNull()
  }
  return { state: s, events }
}
for (const [line, skip] of [
  ['A', false],
  ['K', false],
  ['A', true],
] as const) {
  test(`Finish and replay ${line} · optional skip ${skip}`, () => {
    const { state, events } = run(line, skip)
    expect(chapter(state)).toBeUndefined()
    expect(state.log.filter((r) => !r.skipped)).toHaveLength(line === 'K' ? 7 : skip ? 5 : 6)
    expect(workshop(state)).toBe(line === 'A' ? 4 : 5)
    expect(replay(line, JSON.stringify({ line, events, version: 1 })).state).toEqual(state)
    expect(advance(state, { type: 'start' })).toBeNull()
    expect(advance(state, { type: 'skip' })).toBeNull()
  }, 30000)
}
test('A04 can be left mid-battle and grants nothing when skipped', () => {
  const a = run('A', false, 'A04').state
  const skipped = step(step(a, { type: 'start' }), { type: 'skip' })
  expect(skipped.field).toBeUndefined()
  expect(skipped.gold).toBe(a.gold)
  expect(skipped.xp).toBe(a.xp)
  expect(chapter(skipped).id).toBe('A05')
  expect(availableSkills(skipped).map((k) => k.id)).toEqual(['S-A1', 'S-A2'])
})
test('Reject mismatched or invalid journals and forged rewards', () => {
  expect(saveKey('A')).not.toBe(saveKey('K'))
  for (const value of [
    { line: 'K', version: 1, events: [] },
    { line: 'A', version: 1, events: [{ type: 'skip' }] },
    { line: 'A', version: 1, events: [{ type: 'accept' }] },
    { line: 'A', version: 1, events: [{ type: 'start' }, { type: 'vote', index: -1 }] },
  ])
    expect(() => replay('A', JSON.stringify(value))).toThrow()
  expect(
    replay('A', JSON.stringify({ version: 1, line: 'A', events: [], gold: 9999 })).state.gold,
  ).toBe(0)
})
test('Every unit, yard and enemy purchase respects the era including U09', () => {
  for (const line of ['A', 'K'] as const)
    for (const [index, m] of routes[line].entries()) {
      if (m.mode === 'court') continue
      const s = muster({ ...initial(line), index })
      const allowed = [...roster(m.id), ...(['K05', 'K06'].includes(m.id) ? ['Breach team'] : [])]
      expect(allowed).not.toContain('Boat')
      expect(new Set(s.units.map((u) => u.at)).size).toBe(s.units.length)
      for (const u of s.units) expect(allowed).toContain(u.role)
      for (const b of s.structures) for (const role of stock(b)) expect(allowed).toContain(role)
      for (const { role } of purchases(s)) expect(allowed).toContain(role)
      if (line === 'A')
        for (const role of ['Matchlocks', 'Guns', 'Boat'] as const) {
          expect(allowed).not.toContain(role)
          expect(play(s, { op: 'train', role, base: s.home }).ok).toBe(false)
        }
    }
})
test('Sluices debit once per turn and an unbuilt irrigation network fails', () => {
  const s = muster({ ...initial('A'), index: 1 })
  const first = play(s, { op: 'power', skill: 'sluice' }).state
  expect(first.funds.You.gold).toBe(s.funds.You.gold - 30)
  expect(play(first, { op: 'power', skill: 'sluice' }).ok).toBe(false)
  s.turn = s.limit
  resolve(s, 0)
  expect(s.result).toBe('Defeat')
})
test('Council discounts apply only to one development. Harvest lasts three seasons.', () => {
  let s = step({ ...initial('A'), index: 5 }, { type: 'start' })
  s = step(step(s, { type: 'skill', id: 'S-A1' }), { type: 'skill', id: 'S-A3' })
  if (!s.court) throw Error()
  expect(price(s, s.court, 0)).toBe(34)
  expect(harvest(s, s.court)).toBe(17)
  expect(advance(s, { type: 'skill', id: 'S-A1' })).toBeNull()
  for (const index of [0, 0, 2]) s = step(s, { type: 'vote', index })
  if (!s.court) throw Error()
  expect(price(s, s.court, 0)).toBe(40)
  expect(harvest(s, s.court)).toBe(15)
})
test('Equipment, skill points, permanent training and promotions are gated', () => {
  const empty = initial('A')
  expect(advance(empty, { type: 'forge', id: 'W01' })).toBeNull()
  const earned = run('A', false, 'A04').state
  const next = step(earned, { type: 'forge', id: 'W01' })
  expect(next.gold).toBe(earned.gold - 80)
  expect(next.materials).toBe(earned.materials - 10)
  expect(advance(next, { type: 'forge', id: 'W01' })).toBeNull()
  expect(advance(next, { type: 'forge', id: 'W07' })).toBeNull()
  expect(advance(next, { type: 'improve', id: 'S-A1' })).toBeNull()
  const upgraded = step(step(next, { type: 'improve', id: 'S-A2' }), { type: 'train', index: 1 })
  const field = muster(upgraded)
  expect(field.dynasty?.powers['S-A2']).toBe(13)
  expect(field.dynasty?.attack).toBe(5)
  expect(advance({ ...upgraded, field }, { type: 'train', index: 1 })).toBeNull()
  expect(grade({ ...upgraded, survived: { Spears: 4 } }, 'Spears')).toBe('Veteran')
})
test('Recruit discount, morale and outnumbered defense affect real orders', () => {
  const field = muster({ ...initial('K'), index: 5 })
  const use = (skill: string) => ({ op: 'power', skill }) as const
  const discounted = play(field, use('S-K2')).state
  const paid = play(discounted, { op: 'train', base: field.home, role: 'Infantry' }).state
  expect(work(paid, paid.home)?.queue?.price).toBe(Math.round(kit.Infantry[1] * 0.85))
  expect(paid.dynasty?.discount).toBe(0)
  expect(play(paid, use('S-K2')).ok).toBe(false)
  expect(play(field, use('S-K1')).ok).toBe(false)
  const foe = field.units.find((u) => u.side === 'Enemy')
  if (!foe) throw Error('Enemy missing')
  capture(field, { ...foe, at: field.home })
  const rallied = play(field, use('S-K1')).state
  expect(rallied.units[0].morale).toBe((field.units[0].morale ?? 0) + 12)
  expect(powers(rallied).find((p) => p.id === 'S-K1')?.blocked).toBeTruthy()
  expect(play(field, use('S-K3')).ok).toBe(false)
  field.units = field.units.filter((u) => u.side === 'Enemy' || u.id === field.commander)
  const [king, attacker] = field.units
  const boosted = play(field, use('S-K3')).state
  expect(boosted.dynasty?.defense).toBe(2)
  expect(damage(boosted, attacker, king, king.at + 1)).toBeLessThan(
    damage(field, attacker, king, king.at + 1),
  )
})
test('No victory by taking the enemy camp or withdrawing troops without the king', () => {
  const f = muster({ ...initial('K'), index: 6 })
  f.delivered = 3
  f.turn = f.limit
  const b = work(f, f.target)
  if (b) b.side = 'You'
  resolve(f, 0)
  expect(f.result).toBe('Defeat')
})
test('Capturing an enemy camp cannot bypass the refuge or retreat roster', () => {
  for (const index of [0, 6]) {
    const s = muster({ ...initial('K'), index })
    capture(s, { ...s.units[0], at: s.target })
    s.turn++
    expect(play(s, { op: 'train', base: s.target, role: 'Militia' }).ok).toBe(false)
  }
})
test('Losing a protected village ends Dagon even when the objective is held', () => {
  const s = muster({ ...initial('K'), index: 3 })
  const town = work(s, s.targets[0])
  if (!town) throw Error('Missing village')
  town.side = 'Enemy'
  resolve(s, 0)
  expect(s.result).toBe('Defeat')
})
test('Content audit rejects foreign-era equipment, an early fleet and false chapter attribution', async () => {
  const { validateCompanions } = await import('../../scripts/companion-catalog.mjs')
  const { readFileSync } = await import('node:fs')
  const assets = new Map(
    JSON.parse(readFileSync('content/manifest.json', 'utf8')).assets.map(
      (r: { assetId: string }) => [r.assetId, r],
    ),
  )
  const source = JSON.parse(readFileSync('content/campaigns/companions.json', 'utf8'))
  expect(validateCompanions(source, assets)).toContain('K07')
  const fleet = structuredClone(source)
  fleet.units[8].push('K05')
  expect(() => validateCompanions(fleet, assets)).toThrow()
  const rifle = structuredClone(source)
  rifle.equipment[6][3] = 'A03'
  expect(() => validateCompanions(rifle, assets)).toThrow()
  const cast = structuredClone(source)
  cast.chapters[0].cast = 'Hsinbyushin · Supporting commander'
  expect(() => validateCompanions(cast, assets)).toThrow()
})
