import { readFileSync } from 'node:fs'
import { beforeAll, test, expect } from 'vitest'
import { initSync } from '../../apps/web/src/adapters/wasm/generated/game_wasm'
import { openBattle, type Order } from '../../apps/web/src/adapters/wasm/battle'
beforeAll(() => {
  initSync({ module: readFileSync('apps/web/src/adapters/wasm/generated/game_wasm_bg.wasm') })
})
const wins = [
  'bayin:22 cart:29 guard:30 e bayin:scout guard:raider cart:21 e bayin:scout guard:raider e bayin:scout guard:raider e bayin:13 cart:23 e cart:25 e cart:26',
  'r bow:raider e bow:raider guard:scout e bow:scout',
  'bayin:22 guard:21 bow:20 e bow:scout bayin:scout e bow:raider bayin:raider e bayin:25 guard:22 e bayin:26',
  'bayin:21 spear:30 e e',
]
function campaign() {
  const game = openBattle()
  const send = (action: Order) => game.send(game.read().revision, action)
  const run = (input: string) => {
    for (const cmd of input.split(' ')) {
      const [actor, t] = cmd.split(':')
      const result = send(
        cmd.startsWith('B')
          ? { type: 'Start', payload: { mission: cmd } }
          : cmd === 'e'
            ? { type: 'EndTurn' }
            : cmd === 'r'
              ? { type: 'Rally' }
              : cmd === 'Restart'
                ? { type: 'Restart' }
                : Number.isInteger(Number(t))
                  ? { type: 'Move', payload: { actor, to: Number(t) } }
                  : { type: 'Attack', payload: { actor, target: t } },
      )
      expect(result.ok, cmd).toBe(true)
    }
  }
  return { game, send, run, state: () => game.read().snapshot.battle }
}
test('Act I locks, timeout or protected loss, retry, first clears, reload and replays', () => {
  const { game, send, run, state } = campaign()
  for (const [i, route] of wins.entries()) {
    const id = `B0${i + 1}`
    expect(send({ type: 'Start', payload: { mission: `B0${i + 2}` } }).ok).toBe(false)
    run(id)
    for (let turn = 0; turn < 10 && !state()?.result; turn++) run('e')
    expect(state()?.result).toBe('defeat')
    run('Restart')
    expect(state()?.turn).toBe(1)
    run(route)
    expect(state()).toMatchObject({ reward: true, result: 'victory' })
    const snapshot = game.read()
    expect(snapshot.snapshot.cleared).toBe(i + 1)
    expect(game.load(game.save())).toBe(true)
    expect(game.read()).toEqual(snapshot)
    run(`Restart ${route}`)
    expect(state()).toMatchObject({ reward: false, result: 'victory' })
  }
  game.dispose()
})
test('Rally affects only nearby allies, recharges after three turns and cannot be spammed', () => {
  const { game, send, run, state } = campaign()
  run(`B01 ${wins[0]} B02 r`)
  expect(state()?.units.map((u) => u.morale)).toEqual([80, 90, 90, 80, 80])
  for (const n of [3, 2, 1]) {
    expect(state()?.cooldown).toBe(n)
    expect(send({ type: 'Rally' }).ok).toBe(false)
    run('e')
  }
  run('r')
  expect(state()?.cooldown).toBe(3)
  game.dispose()
})
test('water is impassable and a broken watch resets the defense counter', () => {
  const { game, run, state } = campaign()
  run(`B01 ${wins[0]} B02 ${wins[1]} B03`)
  const routes = game.read().options?.bayin.moves
  expect(routes?.find((m) => m.path.at(-1) === 22)?.cost).toBe(3)
  expect(routes?.every((m) => m.path.every((n) => n % 9 !== 4 || n === 22))).toBe(true)
  run(`${wins[2]} B04 bayin:21 spear:30 e`)
  expect(state()?.held).toBe(1)
  run('bayin:20 e')
  expect(state()?.held).toBe(0)
  game.dispose()
})
