import { readFileSync } from 'node:fs'
import { beforeAll, expect, test } from 'vitest'
import { initSync } from '../../apps/web/src/adapters/wasm/generated/game_wasm'
import { openBattle, type Order } from '../../apps/web/src/adapters/wasm/battle'
import { checkKit, gear, troops } from '../../apps/web/src/features/guide/planner'
const checkpoint = readFileSync('scripts/b14-checkpoint.json', 'utf8')
beforeAll(() => {
  initSync({ module: readFileSync('apps/web/src/adapters/wasm/generated/game_wasm_bg.wasm') })
})
const pass = 'B14 r bayin:21 bow:12 horse:32 horse:raider e bow:raider horse:25 e'
const chiang =
  pass +
  ' B15 r bayin:21 bow:11 bow:scout horse:31 e bow:scout horse:raider bayin:23 bayin:warden e bow:22 bow:warden bayin:warden horse:raider e bayin:24'
const council = `${chiang} alliance B16`
const border = `${council} pact:1 e pact:0 e e B17`
const relief =
  'r bayin:22 Aid bow:21 horse:41 horse:scout tusk:30 e bayin:scout bow:raider horse:captain tusk:31 e bow:raider tusk:captain e e'
const recruit: Order = { type: 'RecruitEast', payload: { kind: 'U06', region: 'Chiang Mai' } }
const mount: Order = { type: 'Equip', payload: { slot: 'mount', item: 'W06' } }
const cavalry: Order = { type: 'Assign', payload: { kind: 'U05', confirm: true } }
const elephant: Order = { type: 'Assign', payload: { kind: 'U06', confirm: true } }
function parse(cmd: string): Order {
  const [actor, target] = cmd.split(':')
  if (/^B\d+$/.test(cmd)) return { type: 'Start', payload: { mission: cmd } }
  if (cmd === 'e') return { type: 'EndTurn' }
  if (cmd === 'r') return { type: 'Rally' }
  if (cmd === 'tribute' || cmd === 'alliance')
    return { type: 'Terms', payload: { tribute: cmd === 'tribute' } }
  if (actor === 'pact' || actor === 'tax')
    return { type: 'Pact', payload: { court: Number(target), tribute: actor === 'tax' } }
  if (cmd === 'Oath' || cmd === 'Aid' || cmd === 'Restart' || cmd === 'Leave') return { type: cmd }
  if (Number.isInteger(Number(target)))
    return { type: 'Move', payload: { actor, to: Number(target) } }
  return { type: 'Attack', payload: { actor, target } }
}
function campaign() {
  const game = openBattle()
  expect(game.load(checkpoint)).toBe(true)
  const snapshot = () => game.read().snapshot
  const realm = () => snapshot().realm
  const battle = () => snapshot().battle
  const send = (cmd: Order) => game.send(game.read().revision, cmd)
  const run = (line: string | Order) => {
    for (const action of typeof line === 'string' ? line.split(' ').map(parse) : [line]) {
      const result = send(action)
      expect(result.ok, JSON.stringify(action)).toBe(true)
    }
  }
  const deny = (cmd: Order) => {
    const before = game.save()
    expect(send(cmd).ok).toBe(false)
    expect(game.save()).toBe(before)
  }
  const resume = () => {
    const other = openBattle()
    expect(other.load(game.save())).toBe(true)
    expect(other.read()).toEqual(game.read())
    other.dispose()
  }
  return { game, realm, battle, run, deny, resume }
}
test('B14 outposts persist, the ridge blocks the direct march and early terms fail', () => {
  const { game, run, deny, battle, resume } = campaign()
  deny(parse('B15'))
  deny(cavalry)
  run('B14')
  deny(parse('bayin:22'))
  run('bayin:21 e')
  expect(battle()?.north).toMatchObject({ control: [1, 0], food: 5 })
  run('bayin:20')
  expect(battle()?.north.control).toEqual([1, 0])
  resume()
  run(`Leave ${pass} B15`)
  deny(parse('alliance'))
  deny({ type: 'Aid' })
  game.dispose()
})
test('Chiang Mai gates local recruitment, mounted leadership and the cavalry blade', () => {
  const { game, run, deny, realm, battle, resume } = campaign()
  deny(recruit)
  run(pass)
  deny(recruit)
  const blade: Order = { type: 'Equip', payload: { slot: 'weapon', item: 'W05' } }
  deny(blade)
  run(cavalry)
  run(blade)
  deny({ type: 'Assign', payload: { kind: 'U02', confirm: false } })
  run('B15')
  expect(battle()?.units.find((u) => u.id === 'bayin')).toMatchObject({ kind: 'U05', kit: ['W05'] })
  run('Leave')
  run({ type: 'Assign', payload: { kind: 'U02', confirm: true } })
  expect(realm().equipped.weapon).toBeUndefined()
  run(`${chiang.slice(pass.length + 1)} tribute`)
  deny({ type: 'Recruit', payload: { kind: 'U06' } })
  deny({ type: 'RecruitEast', payload: { kind: 'U06', region: 'Ava' } })
  deny({ type: 'RecruitEast', payload: { kind: 'U05', region: 'Chiang Mai' } })
  const gold = realm().gold
  run(recruit)
  expect(realm()).toMatchObject({ reserve: 'U06', gold: gold - 400 })
  deny(recruit)
  run('B10')
  expect(battle()?.units.some((u) => u.kind === 'U06')).toBe(false)
  run('Leave B14')
  expect(battle()?.units.find((u) => u.id === 'reserve')).toMatchObject({ at: 18, kind: 'U06' })
  run('bayin:21 reserve:20 e')
  expect(game.read().options?.reserve.moves.flatMap((m) => m.path)).not.toContain(22)
  run('Leave B16')
  expect(battle()?.pacts.tribute).toEqual([true, false])
  resume()
  game.dispose()
})
test('B16 counts paired reports, carries the oath, and posts each receipt only on first victory', () => {
  const { game, run, deny, realm, battle, resume } = campaign()
  run(council)
  const initial = realm().gold
  deny(parse('Oath'))
  deny(parse('tax:2'))
  run('tax:1 Oath')
  deny(parse('tax:0'))
  run('e pact:0')
  deny(parse('Oath'))
  expect(battle()?.pacts.loyalty).toEqual([60, 50])
  resume()
  run('e')
  expect(battle()?.pacts).toMatchObject({ streak: 2, income: [0, 50] })
  expect(realm().gold).toBe(initial)
  run('e')
  expect(battle()).toMatchObject({ reward: true, result: 'victory' })
  expect(
    realm()
      .ledger.filter((row) => row.label.includes('B16') && row.label.includes('Tribute'))
      .map((row) => row.gold),
  ).toEqual([0, 75])
  expect(realm().gold).toBe(initial + 225)
  const earned = realm()
  run('Restart tax:1 e tax:0 e e')
  expect(battle()?.reward).toBe(false)
  expect(realm()).toEqual(earned)
  resume()
  game.dispose()
})
test('A lapse voids all pending tribute. Timeout pays nothing and restart restores the B15 agreement', () => {
  const { game, run, battle, realm, resume } = campaign()
  run(council)
  const before = realm()
  run('tax:1 e e')
  expect(battle()?.pacts.turns).toEqual([0, 2])
  run('e')
  expect(battle()?.pacts).toMatchObject({ streak: 0, income: [0, 0] })
  resume()
  run('e e e')
  expect(battle()?.result).toBe('defeat')
  expect(realm()).toEqual(before)
  run('Restart')
  expect(battle()?.pacts).toMatchObject({ turns: [2, 0], streak: 0, income: [0, 0] })
  game.dispose()
})
test('B17 requires relief, protects both villages and unlocks a compatible Lv4 harness', () => {
  const { game, run, deny, realm, battle, resume } = campaign()
  run(border)
  deny(parse('Aid'))
  run('bayin:22 Aid')
  deny(parse('Aid'))
  run(`Restart ${relief.replace('Aid ', '')}`)
  expect(battle()?.result).toBe('defeat')
  const upgrade: Order = { type: 'Upgrade', payload: { item: 'W05' } }
  run(upgrade)
  run(upgrade)
  deny(upgrade)
  deny(mount)
  run(`Restart ${relief}`)
  expect(battle()).toMatchObject({ result: 'victory', reward: true })
  expect(realm()).toMatchObject({ rank: 'Imperial Marshal', cap: 40 })
  deny(mount)
  run(elephant)
  run(mount)
  const harness: Order = { type: 'Upgrade', payload: { item: 'W06' } }
  run(harness)
  run(harness)
  const before = realm()
  run(harness)
  expect(realm()).toMatchObject({
    imperial: ['W06'],
    gold: before.gold - 280,
    materials: before.materials - 35,
  })
  deny(harness)
  const stats = game.read().snapshot.stats
  run('B17')
  expect(battle()?.units.find((u) => u.id === 'bayin')).toMatchObject({
    kind: 'U06',
    def: 85 + Math.floor(stats[2] / 10) + 9,
    kit: ['W06'],
  })
  run('Leave B14')
  expect(battle()?.units.find((u) => u.id === 'bayin')).toMatchObject({ kind: 'U02', kit: [] })
  resume()
  game.dispose()
})
test('Field Guide agrees with mounted equipment and workshop unlocks', () => {
  expect(checkKit(troops[4], gear[4], 1, 14).bonus).toBe(5)
  expect(checkKit(troops[4], gear[5], 4, 17).bonus).toBe(0)
  expect(checkKit(troops[5], gear[5], 4, 16).bonus).toBe(0)
  expect(checkKit(troops[5], gear[5], 4, 17).bonus).toBe(9)
})
