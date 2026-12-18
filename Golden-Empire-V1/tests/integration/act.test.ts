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
              : cmd === 'Restart' || cmd === 'Negotiate' || cmd === 'Appoint'
                ? { type: cmd }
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

const restorationRoutes = [
  'B05 r e bow:scout bayin:scout e bow:raider bayin:raider e bow:flank bayin:flank e e',
  'B06 r guard:22 bayin:21 bow:12 e bow:scout guard:scout e bow:captain bayin:14 e bayin:26 Negotiate',
  'B07 r spear:31 bayin:12 e spear:24 bayin:10 e spear:25',
  'B08 r bow:23 horse:5 e horse:26',
  'B09 r horse:11 spear:39 bayin:20 e horse:captain bayin:captain spear:raider e bayin:22 e bayin:24 Appoint',
]
function restoration(count = 0) {
  const client = campaign()
  const { game, run, send } = client
  expect(game.load(readFileSync('scripts/b05-checkpoint.json', 'utf8'))).toBe(true)
  const snapshot = () => game.read().snapshot
  const balance = () => snapshot().realm
  const deny = (action: Order) => {
    const previous = game.save()
    expect(send(action).ok).toBe(false)
    expect(game.save()).toBe(previous)
  }
  for (const route of restorationRoutes.slice(0, count)) run(route)
  return { ...client, deny, snapshot, balance }
}
test('Act II migrates a P3 journal, gates each mission, retries and grants each settlement once', () => {
  const { game, deny, run, state, balance, snapshot } = restoration()
  expect(snapshot().cleared).toBe(4)
  expect(balance()).toMatchObject({ gold: 0, materials: 0, xp: 320, cap: 5, level: 5 })
  deny({ type: 'Train', payload: { stat: 1 } })
  for (const [i, route] of restorationRoutes.entries()) {
    const before = balance()
    deny({ type: 'Start', payload: { mission: `B0${i + 6}` } })
    const [mission, ...actions] = route.split(' ')
    run(mission)
    expect(state()?.units.some((u) => u.id === 'king')).toBe(false)
    deny({ type: 'Trade' })
    deny({ type: 'Negotiate' })
    deny({ type: 'Appoint' })
    deny({ type: 'Train', payload: { stat: 2 } })
    for (let turn = 0; turn < 10 && !state()?.result; turn++) run('e')
    expect(state()?.result).toBe('defeat')
    expect(balance()).toEqual(before)
    const moves = actions.join(' ')
    run(`Restart ${moves}`)
    expect(state()).toMatchObject({ result: 'victory', reward: true })
    expect(balance().gold - before.gold).toBe([150, 150, 180, 210, 250][i])
    expect(balance().cap).toBe(i === 4 ? 20 : 10)
    const after = snapshot()
    expect(game.load(game.save())).toBe(true)
    expect(snapshot()).toEqual(after)
    run(`Restart ${moves}`)
    expect(state()).toMatchObject({ result: 'victory', reward: false })
    expect(balance()).toEqual(after.realm)
  }
  expect(balance()).toMatchObject({
    council: true,
    rank: 'Commander',
    level: 16,
    xp: 170,
    gold: 940,
    materials: 125,
    supplies: true,
    districts: 2,
  })
  game.dispose()
})
test('Act II stat and skill caps, gear gates, slot replacement, and reload', () => {
  const { game, deny, send, snapshot, balance, run, state } = restoration(1)
  const equip = (item: string, slot = 'weapon'): Order => ({
    type: 'Equip',
    payload: { slot, item },
  })
  deny(equip('W03', 'protection'))
  deny(equip('W09'))
  deny(equip('W01', 'defense'))
  deny({ type: 'Upgrade', payload: { item: 'W01' } })
  deny({ type: 'Recruit', payload: { kind: 'U01' } })
  deny({ type: 'Trade' })
  for (const item of ['W01', 'W02']) expect(send(equip(item)).ok).toBe(true)
  expect(send(equip('W09', 'banner')).ok).toBe(true)
  expect(balance().equipped).toEqual({ weapon: 'W02', banner: 'W09' })
  for (let i = 0; i < 2; i++) expect(send({ type: 'Train', payload: { stat: 0 } }).ok).toBe(true)
  deny({ type: 'Train', payload: { stat: 0 } })
  expect(snapshot().stats[0]).toBe(100)
  expect(send({ type: 'ImproveRally' }).ok).toBe(true)
  expect(balance().rally).toBe(2)
  expect(send({ type: 'ImproveRally' }).ok).toBe(true)
  deny({ type: 'ImproveRally' })
  expect(game.load(game.save())).toBe(true)
  run('B06 r')
  expect(state()?.units[0]).toMatchObject({ def: 76, morale: 83 })
  expect(state()?.units[1]).toMatchObject({ grade: 'Veteran', morale: 100 })
  deny(equip('W01'))
  game.dispose()
})
test('Workshop, market and reserve charges are atomic, survive reload and affect deployment', () => {
  const { game, deny, send, balance, run, state } = restoration(5)
  deny({ type: 'Recruit', payload: { kind: 'U06' } })
  deny({ type: 'Reserve', payload: { kind: 'U04' } })
  for (const item of ['W01', 'W02', 'W03', 'W09']) {
    expect(send({ type: 'Upgrade', payload: { item } }).ok).toBe(true)
    deny({ type: 'Upgrade', payload: { item } })
  }
  expect(send({ type: 'Equip', payload: { item: 'W01', slot: 'weapon' } }).ok).toBe(true)
  for (const kind of ['U01', 'U02', 'U03', 'U04']) {
    expect(send({ type: 'Recruit', payload: { kind } }).ok).toBe(true)
    deny({ type: 'Recruit', payload: { kind } })
  }
  expect(balance().gold).toBe(200)
  deny({ type: 'Recruit', payload: { kind: 'U05' } })
  expect(send({ type: 'Trade' }).ok).toBe(true)
  expect(send({ type: 'Recruit', payload: { kind: 'U05' } }).ok).toBe(true)
  expect(balance()).toMatchObject({ gold: 15, materials: 75, reserve: 'U05' })
  for (let i = 0; i < 7; i++) expect(send({ type: 'Trade' }).ok).toBe(true)
  expect(balance().materials).toBe(5)
  deny({ type: 'Trade' })
  deny({ type: 'Upgrade', payload: { item: 'W10' } })
  expect(game.load(game.save())).toBe(true)
  expect(send({ type: 'Reserve', payload: { kind: 'U04' } }).ok).toBe(true)
  run('B09')
  expect(state()?.units[0]).toMatchObject({ atk: 68, kit: ['W01'] })
  expect(state()?.units.at(-1)).toMatchObject({ id: 'reserve', at: 18, kind: 'U04', range: 3 })
  expect(state()?.units.some((u) => u.grade === 'Elite')).toBe(false)
  game.dispose()
})
