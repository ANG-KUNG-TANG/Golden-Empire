import { sequence } from '../../apps/web/src/features/battle/playback'
import { readFileSync } from 'node:fs'
import { beforeAll, expect, test } from 'vitest'
import { initSync } from '../../apps/web/src/adapters/wasm/generated/game_wasm'
import { openBattle, type Order } from '../../apps/web/src/adapters/wasm/battle'
beforeAll(() => {
  initSync({ module: readFileSync('apps/web/src/adapters/wasm/generated/game_wasm_bg.wasm') })
})
function session() {
  const g = openBattle()
  const send = (a: Order) => {
    const r = g.send(g.read().revision, a)
    expect(r.ok).toBe(true)
    return r
  }
  send({ type: 'Start', payload: { mission: 'B01' } })
  return { g, send }
}
test('rejects illegal, stale and occupied moves atomically', () => {
  const { g } = session()
  const original = g.save()
  for (const [actor, to] of [
    ['scout', 13],
    ['bayin', 27],
    ['guard', 54],
    ['cart', 26],
  ] as const) {
    expect(g.send(1, { type: 'Move', payload: { actor, to } })).toMatchObject({
      ok: false,
      events: [],
    })
  }
  expect(g.send(0, { type: 'EndTurn' }).ok).toBe(false)
  expect(g.save()).toBe(original)
  g.dispose()
})
test('combat and movement replay deterministically and W01 is issued once', () => {
  const { g, send } = session()
  const move = (actor: string, to: number) => send({ type: 'Move', payload: { actor, to } })
  const end = () => send({ type: 'EndTurn' })
  for (let run = 0; run < 2; run++) {
    move('bayin', 22)
    move('cart', 29)
    move('guard', 30)
    end()
    for (let turn = 2; turn <= 4; turn++) {
      for (const [actor, target] of [
        ['bayin', 'scout'],
        ['guard', 'raider'],
      ]) {
        const expected = g.read().options?.[actor].attacks.find((a) => a.target === target)?.damage
        const r = send({ type: 'Attack', payload: { actor, target } })
        expect(r.events[0].payload).toBe(expected)
      }
      if (turn === 2) move('cart', 21)
      end()
    }
    move('bayin', 13)
    move('cart', 23)
    end()
    move('cart', 25)
    end()
    move('cart', 26)
    const v = g.read()
    expect(v.snapshot).toMatchObject({
      weapon: 'W01',
      command: true,
      battle: { result: 'victory', reward: run === 0 },
    })
    expect(g.load(g.save())).toBe(true)
    expect(g.read()).toEqual(v)
    expect(g.send(v.revision, { type: 'EndTurn' }).ok).toBe(false)
    send({ type: 'Restart' })
  }
  g.dispose()
})
test('malformed or incompatible save cannot overwrite a session', () => {
  const { g } = session()
  const before = g.read()
  for (const raw of ['{', g.save().replace('"seed":0', '"seed":1'), g.save().replace('B01', 'B02')])
    expect(g.load(raw)).toBe(false)
  expect(g.read()).toEqual(before)
  g.dispose()
})

test('each move and impact is sequenced once from the previous visible positions', () => {
  const { g, send } = session()
  send({ type: 'Move', payload: { actor: 'bayin', to: 22 } })
  const previous = g.read()
  const before = JSON.stringify(previous)
  const committed = send({ type: 'EndTurn' })
  if (!committed.ok) throw new Error('Battle order failed')
  const beats = sequence(previous, committed)
  expect(beats.map((b) => b.id)).toEqual(committed.events.map((e) => e.id))
  expect(beats.map((b) => b.type)).toEqual(['move', 'attack', 'move', 'attack'])
  for (const [i, beat] of beats.entries()) {
    expect(beat.before).toEqual(i ? beats[i - 1].after : previous.snapshot.battle?.units)
    if (beat.type === 'attack') {
      expect(beat.after.find((u) => u.id === beat.victim.id)?.hp).toEqual(
        beat.victim.hp - beat.damage,
      )
    }
  }
  const positions = (troops: NonNullable<typeof previous.snapshot.battle>['units'] | undefined) =>
    troops?.map(({ id, hp, at }) => ({ id, hp, at }))
  expect(positions(beats.at(-1)?.after)).toEqual(positions(committed.snapshot.battle?.units))
  expect(sequence(committed, committed)).toEqual([])
  expect(
    sequence(previous, { ...committed, events: [{ ...committed.events[0], actorId: 'invalid' }] }),
  ).toEqual([])
  expect(JSON.stringify(previous)).toEqual(before)
  expect(g.read().snapshot).toEqual(committed.snapshot)
  g.dispose()
})
