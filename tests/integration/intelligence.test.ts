import { expect, test } from 'vitest'
import {
  act,
  deployError,
  forecast,
  goal,
  hp,
  musterCost,
  pads,
  paths,
  range,
  response,
  victory,
  waveTurn,
} from '../../apps/web/src/features/battle/command/orders'
import { flank, planEnemy } from '../../apps/web/src/features/battle/command/intelligence'
import {
  battles,
  distance,
  levels,
  makeField,
  site,
  spawn,
  title,
} from '../../apps/web/src/features/battle/command/theater'

const tools = { forecast, response, hp, range }
function plain() {
  const s = makeField(39, 1)
  s.terrain.fill('Plain')
  s.units = []
  s.structures = s.structures.filter((b) => b.kind === 'City')
  s.targets = [s.target]
  return s
}
test('all tactical IDs have distinct titles, and the seven frontier battles have 49 levels', () => {
  expect(new Set(battles.map(title)).size).toBe(42)
  expect(battles.slice(-7).map(levels)).toEqual(Array(7).fill(7))
})
test('melee requires a real flanking partner and never counts the attacker at its old position', () => {
  const s = plain()
  const n = s.width * 4 + 6
  const red = spawn(s, 'Enemy', n, [0])
  const blue = spawn(s, 'You', n + 1, [0])
  const candidate = { ...blue, at: n - 1 }
  const solo = forecast(s, candidate, red)
  expect(flank(s, candidate, red)).toBe(false)
  blue.at = n - 1
  const other = spawn(s, 'Ally', n + 1, [1])
  expect(flank(s, blue, red)).toBe(true)
  expect(forecast(s, blue, red)).toBeGreaterThan(solo)
  expect(act(s, { op: 'attack', id: blue.id, to: n }).beats[0].value).toContain('Flank')
  other.at = n + 2
  expect(forecast(s, blue, red)).toBe(solo)
  other.at = n + 1
  s.adaptive = false
  expect(forecast(s, blue, red)).toBe(solo)
})
test('a wounded company leaves the road for a friendly settlement and heals at dawn', () => {
  const s = plain()
  const u = spawn(s, 'Enemy', s.target - 3, [0])
  u.slots[0].hp = 20
  spawn(s, 'You', s.home, [0])
  const out = act(s, { op: 'end' })
  const survivor = out.state.units.find((v) => v.id === u.id)
  expect(out.beats.some((b) => b.tactic === 'Regroup')).toBe(true)
  expect(distance(s, survivor?.at ?? 0, s.target)).toBeLessThanOrEqual(1)
  const next = act(out.state, { op: 'end' }).state
  expect(next.units.find((v) => v.id === u.id)?.slots[0].hp).toBe(32)
})
test('an enemy marksman can prioritize the previous target over an equal alternative', () => {
  const s = plain(),
    n = 4 * s.width + 7
  const marksman = spawn(s, 'Enemy', n, [2])
  const a = spawn(s, 'You', n - 2, [1]),
    b = spawn(s, 'You', n + 2, [1])
  expect(planEnemy(s, marksman, new Map(), [a, b], b.id, tools)?.target).toBe(b)
  expect(planEnemy(s, marksman, new Map(), [a, b], a.id, tools)?.target).toBe(a)
})
test('cavalry choose the exposed archer and a reachable flanking lane', () => {
  const s = plain(),
    n = 4 * s.width + 7
  const cavalry = spawn(s, 'Enemy', n, [3])
  const guard = spawn(s, 'You', n - 2, [1]),
    archer = spawn(s, 'You', n + 2, [2])
  spawn(s, 'Enemy', n + 3, [1])
  const legal = paths(s, cavalry)
  const plan = planEnemy(s, cavalry, legal, [guard, archer], undefined, tools)
  expect(plan?.target).toBe(archer)
  expect(plan?.reason).toBe('Flank')
  expect(legal.has(plan?.to ?? -1)).toBe(true)
})
test('a breached base cannot launch its scheduled wave', () => {
  const s = makeField(40, 1)
  s.turn = waveTurn(s)
  const base = site(s, s.target)
  if (!base) throw Error('Missing headquarters')
  const arrivals = () => act(s, { op: 'end' }).beats.filter((b) => b.value === 'Reinforcements')
  expect(arrivals().length).toBeGreaterThan(0)
  base.hp = 0
  expect(arrivals()).toHaveLength(0)
})
test('the quartermaster spends enemy energy and obeys the same healing cooldown', () => {
  const s = plain()
  spawn(s, 'You', s.home, [0])
  const u = spawn(s, 'Enemy', s.target - 3, [1], 1)
  u.slots[0].hp = 50
  const next = act(s, { op: 'end' }).state
  const officer = next.units.find((t) => t.id === u.id)
  expect(officer?.cool).toBe(3)
  expect(officer?.slots[0].hp).toBe(80)
  expect(next.funds.Enemy.energy).toBe(s.funds.Enemy.energy + 4 - 2)
  expect(next.funds.You.energy).toBe(s.funds.You.energy + 4)
})
test('camp and town discounts agree with the debit and do not change legacy prices', () => {
  const s = makeField(39, 1)
  for (const kind of ['Town', 'Camp']) {
    const b = s.structures.find((v) => v.kind === kind)
    if (!b) throw Error('Missing hub')
    b.side = 'You'
    const kinds = [0, 1, 2]
    const price = musterCost(s, b, kinds, -1)
    expect(price.gold).toBe(kind === 'Camp' ? 100 : 120)
    expect(price.wood).toBe(kind === 'Town' ? 15 : 25)
    expect(musterCost({ ...s, adaptive: false }, b, kinds, -1)).toEqual({
      gold: 120,
      wood: 25,
      energy: 3,
    })
    expect(deployError(s, b, kinds, -1)).toBe('')
    const result = act(s, { op: 'deploy', base: b.at, to: pads(s, b)[0], kinds, general: -1 })
    expect(result.state.funds.You.gold).toBe(s.funds.You.gold - price.gold)
    expect(result.state.funds.You.wood).toBe(s.funds.You.wood - price.wood)
  }
})
test('B42 needs the treasury and both sites, then recognizes income at dawn', () => {
  const s = makeField(42, 1)
  expect(goal(s)).toContain('125 gold')
  for (const n of s.targets) {
    const b = site(s, n)
    if (b) b.side = 'You'
  }
  s.units = s.units.filter((u) => u.side === 'You')
  s.funds.You.gold = 124
  victory(s)
  expect(s.result).toBe('')
  expect(act(s, { op: 'end' }).state.result).toBe('Victory')
  s.funds.You.gold = 125
  victory(s)
  expect(s.result).toBe('Victory')
})
