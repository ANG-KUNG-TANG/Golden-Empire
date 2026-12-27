import { readFileSync } from 'node:fs'
import { beforeAll, expect, test, vi } from 'vitest'
import { initSync } from '../../apps/web/src/adapters/wasm/generated/game_wasm'
import { openBattle, type Order } from '../../apps/web/src/adapters/wasm/battle'
import {
  enact,
  inherit,
  cap,
  rank,
  score,
  current,
  project,
  admin,
  legacy,
  replay,
  deploy,
  passes,
  type Reign,
  type Event,
} from '../../apps/web/src/features/campaign/legacy/reign'
import { work } from '../../apps/web/src/features/battle/roads/model'
import { resolve, arrive } from '../../apps/web/src/features/battle/roads/objectives'
import { storyOrders } from './legacy-orders'
const raw = readFileSync('scripts/b24-checkpoint.json', 'utf8')
beforeAll(() =>
  initSync({ module: readFileSync('apps/web/src/adapters/wasm/generated/game_wasm_bg.wasm') }),
)
function snapshot() {
  const game = openBattle()
  expect(game.load(raw)).toBe(true)
  const snap = game.read().snapshot
  game.dispose()
  return snap
}
function next(s: Reign, event: Event) {
  const after = enact(s, event)
  if (!after)
    throw Error(`Rejected at B${current(s)} round ${s.field?.turn}${JSON.stringify(event)}`)
  return after
}
test('a new campaign plays through 28, survives a late reload and pays each award once', () => {
  const game = openBattle()
  expect(() => inherit(game.read().snapshot)).toThrow()
  for (const order of JSON.parse(raw).history as Order[])
    expect(game.send(game.read().revision, order).ok).toBe(true)
  const original = game.read().snapshot
  game.dispose()
  expect(original.cleared).toBe(23)
  expect(original).toEqual(snapshot())
  const events: Event[] = []
  let s = inherit(original)
  let withdrawal = false
  for (const e of storyOrders()) {
    if (e.type === 'accept') expect(s.field?.result).toBe('Victory')
    const before = s
    s = next(s, e)
    events.push(e)
    if (before.field?.rule === 'flags' && s.field?.rule === 'pass') {
      expect(current(s)).toBe(27)
      expect(s.field.limit - before.field.turn).toBe(6)
      expect(s.field.delivered).toBe(0)
      expect(enact(s, { type: 'accept' })).toBeNull()
      const loaded = replay(snapshot(), JSON.parse(JSON.stringify(events)))
      expect(loaded).toEqual(s)
      s = loaded
      withdrawal = true
    }
    if (e.type === 'vote' || e.type === 'accept') {
      expect(s.ledger).toHaveLength(before.ledger.length + 1)
      expect(enact(s, e)).toBeNull()
      if (e.type === 'vote') {
        expect(rank(s)).toBe('Imperial Sovereign')
        expect(cap(s)).toBe(50)
      }
    }
  }
  expect(withdrawal).toBe(true)
  expect(s.ledger.map((x) => x.id)).toEqual([24, 25, 26, 27, 28])
  expect(s.gold).toBe(original.realm.gold + s.ledger.reduce((sum, r) => sum + r.gold, 0))
  expect(s.level).toBeGreaterThan(45)
  expect(legacy(s).total).toBe(89)
  expect(replay(snapshot(), events)).toEqual(s)
  expect(enact(s, { type: 'march', policy: 0 })).toBeNull()
}, 30000)
test('proposals, the seal and training affect the council. A failed vote spends nothing', () => {
  const events = storyOrders()
  const s = replay(
    snapshot(),
    events.slice(
      0,
      events.findIndex((e) => e.type === 'vote'),
    ),
  )
  expect(s.seal).toBe(true)
  expect(cap(s)).toBe(45)
  const bare = next(s, { type: 'seal' })
  expect(admin(s) - admin(bare)).toBe(4)
  expect(project(s, [1, 0, 0])[2] - project(bare, [1, 0, 0])[2]).toBe(4)
  const trained = next(s, { type: 'train', skill: 0 })
  expect(trained.training).toBe(s.training - 1)
  expect(project(trained, [1, 0, 0])[1]).toBe(project(s, [1, 0, 0])[1] + 1)
  expect(enact(s, { type: 'vote', vote: [0, 0, 0] })).toBeNull()
  expect(enact(s, { type: 'march', policy: 1 })).toBeNull()
  expect(s.ledger).toHaveLength(2)
  expect(passes(project(s, [1, 0, 0]))).toBe(true)
  const promoted = next({ ...s, level: 45, xp: 5000 }, { type: 'vote', vote: [1, 0, 0] })
  expect(promoted.level).toBe(50)
  expect(promoted.xp).toBeGreaterThan(0)
})
test('food, garrison protection, recruitment and defeat stay in the story slot', () => {
  const start = inherit(snapshot())
  expect(enact(start, { type: 'accept' })).toBeNull()
  expect(() => replay(snapshot(), [{ type: 'order', order: { op: 'end' } }])).toThrow()
  const f = deploy(start, 0),
    raised = deploy(start, 1)
  expect(raised.food).toBe(f.food - 2)
  expect(raised.funds.You.gold).toBe(f.funds.You.gold + 30)
  const camp = work(f, f.targets[0])
  if (!camp) throw Error('Missing camp')
  camp.hp = 0
  resolve(f, 0)
  expect(f.result).toBe('Defeat')
  expect(next({ ...start, field: f }, { type: 'restart' })).toEqual(
    next(start, { type: 'march', policy: 0 }),
  )
  const low = deploy(start, 0)
  low.food = 1
  resolve(low, 0)
  expect(low.reason).toBe('Supplies exhausted')
  const events = storyOrders()
  const g = replay(snapshot(), events.slice(0, events.findIndex((e) => e.type === 'accept') + 1))
  const ferry = deploy(g, 0)
  expect(ferry.limit).toBe(7)
  const scout = ferry.units.find((u) => u.side === 'You')
  if (!scout) throw Error('Missing scout')
  scout.at = ferry.cache
  arrive(ferry, scout)
  arrive(ferry, scout)
  expect(ferry.food).toBe(9)
  expect(deploy({ ...g, resistance: 65 }, 0).funds.Enemy.gold).toBe(
    deploy({ ...g, resistance: 0 }, 0).funds.Enemy.gold + 30,
  )
  const capital = replay(
    snapshot(),
    events.slice(0, events.findLastIndex((e) => e.type === 'march') + 1),
  ).field
  if (!capital) throw Error('Missing succession')
  expect(capital.units.find((u) => u.id === capital.commander)).toMatchObject({
    name: 'Nanda Bayin',
    protected: true,
  })
  capital.fallen = 'Nanda Bayin'
  resolve(capital, 0)
  expect(capital.result).toBe('Defeat')
})
test('the five legacy weights and ending cutoffs are stable', () => {
  expect(
    [0, 1, 2, 3, 4].map((i) => score([0, 1, 2, 3, 4].map((j) => (j === i ? 100 : 0))).total),
  ).toEqual([30, 25, 20, 15, 10])
  expect([49, 50, 79, 80].map((x) => score(Array(5).fill(x)).title)).toEqual([
    'Overextended legacy',
    'Fragile legacy',
    'Fragile legacy',
    'Stable legacy',
  ])
})

test('the council remains solvable after both levy decisions even with low starting loyalty', () => {
  const events = storyOrders()
  const s = replay(
    snapshot(),
    events.slice(
      0,
      events.findIndex((e) => e.type === 'vote'),
    ),
  )
  // Lowest opening trust and stability, the maximum resistance penalty,
  // and no extra points spent on the two court stats.
  const levies = { ...s, funds: [100, 42, 40], stats: [97, 91, 95] }
  expect(passes(project(levies, [0, 0, 0]))).toBe(true)
  const renewed = next(levies, { type: 'vote', vote: [0, 0, 0] })
  expect(renewed.funds).toEqual([68, 68, 69])
  expect(deploy(renewed, 1).token).toBe(false)
  expect(deploy({ ...renewed, funds: [68, 70, 69] }, 0).token).toBe(true)
})

test('late workshop changes do not change saved court training and stale tabs cannot replace orders', async () => {
  const { restore, commit } = await import('../../apps/web/src/features/campaign/legacy/journal')
  const game = openBattle()
  expect(game.load(raw)).toBe(true)
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => data.set(k, v),
  })
  try {
    const original = game.read()
    const journal = restore(original.snapshot, game.save())
    const order: Event = { type: 'train', skill: 0 }
    const changed = next(journal.state, order)
    const saved = commit([order], journal.seed, journal.raw)
    expect(saved.issue).toBe('')
    expect(commit([], journal.seed, null).issue).toBe('conflict')
    const advanced = game.send(original.revision, { type: 'Train', payload: { stat: 4 } })
    expect(advanced.ok).toBe(true)
    const actual = restore(game.read().snapshot, game.save())
    expect(actual.issue).toBe('')
    expect(actual.state).toEqual(changed)
  } finally {
    vi.unstubAllGlobals()
    game.dispose()
  }
})
