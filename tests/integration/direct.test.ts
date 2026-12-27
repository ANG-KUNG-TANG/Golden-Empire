import { readFileSync } from 'node:fs'
import { beforeAll, test, expect } from 'vitest'
import { initSync } from '../../apps/web/src/adapters/wasm/generated/game_wasm'
import { openBattle } from '../../apps/web/src/adapters/wasm/battle'
import { sequence } from '../../apps/web/src/features/battle/playback'
import {
  storyTargets,
  tacticalTargets,
  tapOrders,
  resolveOrders,
} from '../../apps/web/src/features/battle/direct'
import { makeField, location, at } from '../../apps/web/src/features/battle/command/theater'
import { paths, replay } from '../../apps/web/src/features/battle/command/orders'
import wideRoutes from './wide-routes.json'
import { decode } from './field-orders'
beforeAll(() => {
  initSync({ module: readFileSync('apps/web/src/adapters/wasm/generated/game_wasm_bg.wasm') })
})
test('the story engine rolls back a failed follow-up and plays both legal actions in order', () => {
  const g = openBattle()
  try {
    g.send(0, { type: 'Start', payload: { mission: 'B01' } })
    const before = g.save()
    expect(
      g.advanceAndAttack(1, { type: 'Move', payload: { actor: 'bayin', to: 20 } }, 'scout').ok,
    ).toBe(false)
    expect(g.save()).toEqual(before)
    g.send(1, { type: 'EndTurn' })
    const snapshot = g.read(),
      units = snapshot.snapshot.battle?.units ?? []
    const hero = units.find((t) => t.id === 'bayin')
    if (!hero) throw Error('Missing commander')
    const options = snapshot.options?.bayin
    expect(storyTargets(hero, units, options).get(21)).toEqual(20)
    expect(storyTargets({ ...hero, reload: 1 }, units, options).size).toBe(0)
    const after = g.advanceAndAttack(
      2,
      { type: 'Move', payload: { actor: 'bayin', to: 20 } },
      'scout',
    )
    if (!after.ok) throw Error('Expected a legal attack')
    expect(sequence(snapshot, after).map((b) => b.type)).toEqual(['move', 'attack'])
    const save = g.save()
    g.load(save)
    expect(g.read().snapshot).toEqual(after.snapshot)
  } finally {
    g.dispose()
  }
})
test('one tap never wastes movement on an unreachable enemy or allows a second attack', () => {
  const s = makeField(4, 1)
  const u = s.units[0],
    plan = tacticalTargets(s, u)
  const enemy = s.units.find((t) => location(s, t.at) === 'G3')
  if (!enemy) throw Error('Expected eastern guard')
  const from = plan.get(enemy.at)
  if (from === undefined) throw Error('Expected reachable target')
  expect(paths(s, u).has(from)).toBe(true)
  expect(plan.has(s.target)).toBe(false)
  const action = tapOrders(s, u, enemy.at, from)
  const out = resolveOrders(s, action, true)
  expect(out.beats[0].kind).toBe('march')
  expect(out.beats[1].kind).toBe('hit')
  expect(tacticalTargets(out.state, at(out.state, from)).size).toBe(0)
  expect(replay(4, 1, out.orders)).toEqual(out.state)
  expect(tacticalTargets(s, { ...u, spent: 1 }).get(enemy.at)).toBeUndefined()
})
test('all prior wide battle journals still replay on their original maps', () => {
  expect(Object.keys(wideRoutes)).toHaveLength(146)
  for (const [key, line] of Object.entries(wideRoutes)) {
    const [m, l] = key.split('/').map(Number)
    expect(replay(m, l, line.split(' ').map(decode), false, 'wide').result, key).toBe('Victory')
  }
}, 30000)
