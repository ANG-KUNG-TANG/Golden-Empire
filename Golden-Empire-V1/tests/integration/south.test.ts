import { readFileSync } from 'node:fs'
import { beforeAll, expect, test } from 'vitest'
import { initSync } from '../../apps/web/src/adapters/wasm/generated/game_wasm'
import { openBattle, type Order } from '../../apps/web/src/adapters/wasm/battle'
const checkpoint = readFileSync('scripts/b18-checkpoint.json', 'utf8')
beforeAll(() => {
  initSync({ module: readFileSync('apps/web/src/adapters/wasm/generated/game_wasm_bg.wasm') })
})
const council = 'B18 reply:1 Oath supply:1 Ratify'
const river =
  'B19 r bayin:21 shot:20 horse:40 e bayin:23 bayin:scout shot:21 shot:raider horse:raider e bayin:25 horse:scout e'
const gate =
  'B20 r gun:warden horse:32 horse:raider bayin:21 shot:11 e shot:scout bayin:22 bayin:scout horse:warden e bayin:24 compact:1'
const ferry =
  'B21 r bayin:21 cart:39 shot:11 horse:41 horse:captain e shot:raider horse:captain e cart:41 e cart:43 e'
const alliance =
  'B22 r gun:scout ally:23 ally:scout bayin:21 shot:11 horse:32 horse:raider e horse:raider ally:25 ally:captain e ally:captain'
const capital =
  'B23 r link:shot:gun gun:21 gun:warden shot:11 bayin:20 horse:41 horse:captain e horse:captain gun:22 shot:21 shot:scout bayin:31 bayin:scout e gun:warden bayin:25'
const submission = [council, river, gate].join(' ')
const siege = [submission, ferry, alliance].join(' ')
const rifle: Order = { type: 'Equip', payload: { slot: 'weapon', item: 'W07' } }
const cannon: Order = { type: 'Equip', payload: { slot: 'armament', item: 'W08' } }
const drum: Order = { type: 'Equip', payload: { slot: 'banner', item: 'W12' } }
const matchlocks: Order = { type: 'Assign', payload: { kind: 'U07', confirm: true } }
const recruit = (kind: string): Order => ({ type: 'Recruit', payload: { kind } })
const upgrade: Order = { type: 'Upgrade', payload: { item: 'W08' } }
function parse(cmd: string): Order {
  const [actor, target, other] = cmd.split(':')
  if (actor === 'reply') return { type: 'Reply', payload: { envoy: target === '1' } }
  if (actor === 'supply') return { type: 'Prepare', payload: { stores: target === '1' } }
  if (actor === 'compact') return { type: 'Compact', payload: { lenient: target === '1' } }
  if (actor === 'link') return { type: 'Coordinate', payload: { a: target, b: other } }
  if (cmd === 'Ratify' || cmd === 'Oath' || cmd === 'Restart' || cmd === 'Leave')
    return { type: cmd }
  if (/^B\d+$/.test(cmd)) return { type: 'Start', payload: { mission: cmd } }
  if (cmd === 'e') return { type: 'EndTurn' }
  if (cmd === 'r') return { type: 'Rally' }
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

  const unit = (id: string) => battle()?.units.find((u) => u.id === id)
  const damage = (actor: string, target: string) =>
    game.read().options?.[actor].attacks.find((a) => a.target === target)?.damage
  return { game, realm, battle, run, deny, resume, unit, damage }
}
test('B18 requires both orders, preserves the first oath and keeps gunpowder out of earlier eras', () => {
  const { game, run, deny, battle, realm, resume, unit } = campaign()
  deny(parse('B19'))
  deny(recruit('U07'))
  deny(recruit('U08'))
  deny(matchlocks)
  deny(rifle)
  run('B18')
  for (const cmd of ['Ratify', 'Oath', 'supply:1', 'e']) deny(parse(cmd))
  run('reply:1 Oath')
  deny(parse('Oath'))
  deny(parse('reply:0'))
  resume()
  run('supply:1 Ratify')
  expect(realm().south).toMatchObject({ resistance: 40, envoy: true, stores: true, oath: true })
  const paid = realm().ledger
  run('Restart reply:0 supply:0 Ratify')
  expect(realm().ledger).toEqual(paid)
  expect(realm().south.resistance).toBe(40)
  deny(rifle)
  run(matchlocks)
  run('B19')
  const baseAttack = unit('bayin')?.atk
  run('Leave')
  run(rifle)
  run(recruit('U07'))
  deny(recruit('U08'))
  run('B17')
  expect(battle()?.units.some((u) => u.kind === 'U07')).toBe(false)
  run('Leave B19')
  expect(unit('bayin')).toMatchObject({
    kind: 'U07',
    kit: ['W07'],
    range: 3,
    atk: Number(baseAttack) + 6,
  })
  expect(unit('reserve')?.kind).toBe('U07')
  expect(battle()?.north.food).toBe(8)
  game.dispose()
})
test('B19 choosing morale over supplies can exhaust the army even when enemies are gone', () => {
  const { game, run, battle, unit } = campaign()
  run('B18 reply:0 supply:0 Ratify B19')
  expect(unit('bayin')?.morale).toBe(95)
  expect(battle()?.north.food).toBe(6)
  run(
    'r bayin:21 shot:20 horse:40 e bayin:23 bayin:scout shot:21 shot:raider horse:raider e horse:scout e e e e',
  )
  expect(battle()).toMatchObject({ result: 'defeat', north: { food: 0 } })
  expect(unit('bayin')?.hp).toBeGreaterThan(0)
  game.dispose()
})
test('B20 requires G3. Matchlocks and the loaned cannon both spend one turn reloading', () => {
  const { game, run, deny, resume, damage, unit } = campaign()
  run(`${council} ${river}`)
  deny(recruit('U08'))
  deny(cannon)
  run('B20')
  deny(parse('compact:1'))
  deny(parse('link:shot:gun'))
  expect(unit('gun')).toMatchObject({ range: 4, siege: 0 })
  expect(unit('shot')?.range).toBe(3)
  deny(parse('shot:warden'))
  const hit = damage('gun', 'warden')
  expect(hit).toBe(76)
  run('gun:warden')
  expect(unit('warden')?.hp).toBe(100 - Number(hit))
  expect(unit('gun')?.reload).toBe(2)
  run('e')
  expect(unit('gun')?.reload).toBe(1)
  deny(parse('gun:warden'))
  expect(damage('gun', 'warden')).toBeUndefined()
  expect(game.read().options?.gun.moves.length).toBeGreaterThan(0)
  run('shot:scout e')
  resume()
  deny(parse('shot:scout'))
  run('gun:warden e')
  expect(unit('shot')?.reload).toBe(0)
  expect(unit('warden')?.hp).toBe(0)
  game.dispose()
})
test('B21 resistance reaches 100 without a garrison. Replaying B20 cannot change the levy', () => {
  const { game, run, battle, realm, unit } = campaign()
  run(submission.replace('reply:1 Oath', 'reply:0').replace('compact:1', 'compact:0'))
  expect(game.read().snapshot.cleared).toBe(20)
  run(gate)
  expect(realm().south.compact).toBe(false)
  run('B21')
  expect(unit('bayin')?.morale).toBe(90)
  expect(battle()?.court.resistance).toBe(80)
  run('e e')
  expect(battle()).toMatchObject({ result: 'defeat', court: { resistance: 100 } })
  game.dispose()
})
test('B21 evacuation pays once, is optional, and replays preserve the original outcome', () => {
  for (const rescued of [true, false]) {
    const { game, run, battle, realm, resume } = campaign()
    run(submission)
    run(rescued ? ferry : ferry.replace(/cart:\d+ /g, ''))
    expect(battle()?.result).toBe('victory')
    expect(realm().ledger.at(-1)).toMatchObject(
      rescued ? { gold: 180, materials: 25, xp: 630 } : { gold: 150, materials: 20, xp: 600 },
    )
    const original = realm()
    expect(original.south.rescued).toBe(rescued)
    run('Restart')
    expect(battle()?.court.resistance).toBe(40)
    run(ferry.slice(4))
    expect(realm()).toEqual(original)
    resume()
    game.dispose()
  }
})
test('B22 fails on allied death. W08 changes only artillery damage on fort terrain', () => {
  const { game, run, battle, damage, unit } = campaign()
  run(`${submission} ${ferry} B22`)
  const open = damage('gun', 'scout')
  expect(open).toBeGreaterThan(0)
  run('e e')
  expect(unit('ally')?.hp).toBe(0)
  expect(battle()?.result).toBe('defeat')
  run('Leave B20')
  const fort = damage('gun', 'warden')
  run('Leave')
  run(cannon)
  run(recruit('U08'))
  run('B19')
  expect(unit('reserve')).toBeUndefined()
  run('Leave B20')
  expect(unit('gun')).toMatchObject({ siege: 7, kit: ['W08'] })
  // The +7 modifies power before the adjacent commander's formation bonus and rounding.
  const fortifiedHit = damage('gun', 'warden')
  expect(fortifiedHit).toBeGreaterThan(Number(fort))
  run('gun:warden')
  expect(unit('warden')?.hp).toBe(100 - Number(fortifiedHit))
  run('Leave B21')
  expect(unit('reserve')).toMatchObject({ kind: 'U08', siege: 7, kit: ['W08'] })
  run('Leave B22')
  expect(unit('gun')?.siege).toBe(7)
  expect(unit('reserve')).toMatchObject({ kind: 'U08', siege: 0, kit: [] })
  expect(damage('gun', 'scout')).toBe(open)
  game.dispose()
})
test('S-B2 requires different adjacent classes. The boost ends after one turn and cools separately from Rally', () => {
  const { game, run, deny, battle, damage, resume } = campaign()
  run(siege)
  run(recruit('U07'))
  run('B23')
  for (const pair of ['shot:reserve', 'shot:shot', 'shot:horse', 'bayin:shot', 'shot:warden'])
    deny(parse(`link:${pair}`))
  deny(parse('gun:warden'))
  run('gun:21')
  const base = damage('gun', 'warden')
  run('Restart link:shot:gun gun:21')
  expect(damage('gun', 'warden')).toBe(Number(base) + 8)
  expect(battle()?.cooldown).toBe(0)
  run('e')
  expect(battle()?.court).toMatchObject({ linked: [], cooldown: 2 })
  run('r')
  expect(battle()?.cooldown).toBe(3)
  resume()
  run('Restart r link:shot:gun horse:41 horse:captain e horse:captain e')
  deny(parse('link:shot:gun'))
  run('e')
  expect(battle()?.court.cooldown).toBe(0)
  run('link:shot:gun')
  expect(battle()?.court.cooldown).toBe(3)
  game.dispose()
})
test('B23 first clear awards rank and unlocks level five, two protected districts earn W12', () => {
  const { game, run, deny, battle, realm, resume, unit } = campaign()
  run(siege)
  deny(drum)
  for (let i = 0; i < 3; i++) run(upgrade)
  deny(upgrade)
  run(capital)
  expect(game.read().snapshot.cleared).toBe(23)
  expect(realm()).toMatchObject({ rank: 'Supreme Commander', cap: 45, south: { drum: true } })
  expect(realm().ledger.at(-1)).toMatchObject({ gold: 310, materials: 40, xp: 760 })
  expect(battle()?.court.drum).toBe(true)
  run(upgrade)
  expect(realm().ledger.at(-1)).toMatchObject({ gold: -450, materials: -55 })
  deny(upgrade)
  run(drum)
  run(cannon)
  run('Restart')
  expect(unit('gun')?.siege).toBe(14)
  expect(unit('bayin')?.morale).toBe(84)
  resume()
  game.dispose()
})
test('An unprotected district costs one bonus. A perfect replay earns only the missing drum, once', () => {
  const { game, run, deny, battle, realm } = campaign()
  run(
    siege +
      ' B23 r link:shot:gun gun:21 gun:warden e horse:23 horse:captain shot:captain bayin:20 e gun:warden horse:25',
  )
  expect(realm().ledger.at(-1)).toMatchObject({ gold: 280, materials: 35, xp: 730 })
  deny(drum)
  const paid = realm().ledger
  run(capital)
  expect(battle()?.court.drum).toBe(true)
  expect(realm().ledger).toEqual(paid)
  run(capital)
  expect(battle()?.court.drum).toBe(false)
  expect(realm().south.drum).toBe(true)
  expect(realm().ledger).toEqual(paid)
  game.dispose()
})
