import { describe, expect, it } from 'vitest'
import {
  at,
  battles,
  levels,
  makeField,
  site,
  water,
  location,
} from '../../apps/web/src/features/battle/command/theater'
import {
  act,
  canStand,
  deployError,
  forecast,
  hp,
  income,
  pads,
  replay,
  response,
  ship,
  victory,
  weaponRange,
} from '../../apps/web/src/features/battle/command/orders'
import legacy from './legacy-routes.json'
import { acts } from '../../apps/web/src/features/battle/command/chronicle'
import previous from './field-routes.json'
import solutions from './adaptive-routes.json'
import { decode } from './field-orders'
describe('field command', () => {
  it('preserves all 204 tactical journals from P7.6', () => {
    expect(Object.keys(previous)).toHaveLength(204)
    for (const [key, line] of Object.entries(previous)) {
      const [m, l] = key.split('/').map(Number)
      expect(replay(m, l, line.split(' ').map(decode), false, 'regional').result, key).toBe(
        'Victory',
      )
    }
  }, 60000)
  it('has a checked winning line on every level across the 42 tactical battles', () => {
    const routes: Record<string, string> = solutions
    expect(battles).toHaveLength(42)
    expect([13, 16, 18].map(levels)).toEqual([0, 0, 0])
    let total = 0
    for (const mission of battles) {
      let last = 0
      for (let level = 1; level <= levels(mission); level++) {
        const key = `${mission}/${level}`
        const s = makeField(mission, level)
        expect(s.width * s.height).toBeGreaterThan(last)
        last = s.width * s.height
        expect(new Set(s.structures.map((b) => b.at)).size, key).toBe(s.structures.length)
        expect(new Set(s.units.map((u) => u.at)).size, key).toBe(s.units.length)
        expect(
          s.units.every((u) => canStand(s, u, u.at)),
          key,
        ).toBe(true)
        if (s.hold) {
          let idle = s
          while (!idle.result && idle.turn <= idle.limit) idle = act(idle, { op: 'end' }).state
          expect(idle.result, key).toBe('Defeat')
        }
        const final = replay(mission, level, routes[key].split(' ').map(decode))
        expect(final.result, key).toBe('Victory')
        expect(final.turn).toBeLessThanOrEqual(final.limit)
        total++
      }
    }
    expect(total).toBe(253)
  }, 90000)
  it('enforces recruitment limits, treasury deductions, shipyards and officer uniqueness', () => {
    const s = makeField(10, 1)
    const base = site(s, s.home)
    if (!base) throw Error('Missing city')
    const to = pads(s, base)[0]
    expect(deployError(s, base, [7], -1)).toBeTruthy()
    expect(deployError(s, base, [0, 1, 2, 3], -1)).toBeTruthy()
    expect(deployError(s, base, [0], 0)).toBeTruthy()
    expect(deployError(s, base, [4, 4, 4], -1)).toContain('gold')
    const r = act(s, { op: 'deploy', base: s.home, to, kinds: [0, 2], general: 2 }).state
    expect(at(r, to)?.general).toBe(2)
    expect(r.funds.You).toEqual({ gold: 95, wood: 100, energy: 6 })
    expect(s.funds.You.gold).toBe(200)
    expect(income(r, 'You').gold).toBe(40)
    expect(deployError(r, base, [0], 2)).toBeTruthy()
  })
  it('keeps vessels on water, lets both types use bridges and forecasts return fire', () => {
    const s = makeField(10, 1)
    const [blue, red] = ['I4', 'J6'].map((id) => s.units.find((u) => location(s, u.at) === id))
    const land = s.units.find((u) => !ship(u))
    if (!blue || !red || !land) throw Error('Missing river forces')
    expect(canStand(s, blue, s.home)).toBe(false)
    expect(canStand(s, land, s.terrain.findIndex(water))).toBe(false)
    for (const u of [blue, land]) {
      expect(canStand(s, u, s.terrain.indexOf('Bridge'))).toBe(true)
      expect(canStand(s, u, s.terrain.indexOf('Mountain'))).toBe(false)
    }
    const hit = forecast(s, blue, red),
      ret = response(s, blue, red)
    expect(hit).toBeGreaterThan(0)
    expect(ret).toBeGreaterThan(0)
    const order = { op: 'attack', id: blue.id, to: red.at } as const
    const { state } = act(s, order)
    const a = at(state, blue.at),
      b = at(state, red.at)
    if (!a || !b) throw Error('Unexpected rout')
    expect(hp(a)).toBe(hp(blue) - ret)
    expect(hp(b)).toBe(hp(red) - hit)
    expect(a.slots[0].xp).toBe(1)
    expect(() => act(state, order)).toThrow()
  })
  it('distinguishes defensive survival, missed sieges and loss of the home city', () => {
    for (const l of [1, 2]) {
      const s = makeField(10, l)
      s.turn = s.limit
      victory(s, true)
      expect(s.result).toBe(l === 2 ? 'Victory' : 'Defeat')
    }
    const s = makeField(10, 2)
    const b = site(s, s.home)
    if (b) b.hp = 0
    victory(s)
    expect(s.result).toBe('Defeat')
  })
  it('separates garrison and fort damage, including a shot outside reply range', () => {
    const s = makeField(23, 1)
    const fort = site(s, s.target)
    const gun = s.units.find((u) => u.side === 'You')
    const guard = s.units.find((u) => u.side === 'Enemy')
    if (!fort || !gun || !guard) throw Error('Expected city and opposing armies')
    guard.at = s.target
    gun.at = s.target - 4
    gun.slots = [{ kind: 6, hp: 100, xp: 0 }]
    const siege = act(s, { op: 'siege', id: gun.id, to: s.target }).state
    expect(site(siege, s.target)?.hp).toBeLessThan(fort.max)
    expect(at(siege, s.target)?.slots).toEqual(guard.slots)
    expect(response(s, gun, fort)).toBe(0)
    const duel = act(s, { op: 'attack', id: gun.id, to: guard.at }).state
    expect(site(duel, s.target)?.hp).toBe(fort.max)
    expect(at(duel, s.target)?.slots[0].hp).toBeLessThan(100)
  })
  it('charges command energy once and applies dawn healing with a cooldown', () => {
    const s = makeField(10, 1)
    const unit = s.units.find((u) => u.side === 'You' && u.general === 0)
    if (!unit) throw Error('No vanguard')
    unit.at = s.home + 1
    unit.slots[0].hp = 60
    const skill = { op: 'skill', id: unit.id } as const
    const empowered = act(s, skill).state
    expect(empowered.funds.You.energy).toBe(s.funds.You.energy - 2)
    expect(() => act(empowered, skill)).toThrow()
    const result = act(empowered, { op: 'end' }, true)
    const next = at(result.state, unit.at)
    expect(next?.cool).toBe(2)
    expect(next?.slots[0].hp).toBe(72)
    expect(result.beats.at(-1)?.kind).toBe('income')
    expect(result.beats.every((beat) => !!beat.scene)).toBe(true)
    expect(result.state).toEqual(act(empowered, { op: 'end' }).state)
  })

  it('replays all 117 original journal formats on their original terrain', () => {
    expect(Object.keys(legacy)).toHaveLength(117)
    for (const [k, r] of Object.entries(legacy)) {
      const [m, l] = k.split('/').map(Number)
      expect(replay(m, l, r.split(' ').map(decode), true).result, k).toBe('Victory')
    }
  }, 30000)
  it('covers all six acts and adjusts artillery and naval ranges to conditions', () => {
    expect(acts.map((a) => a.ids.length)).toEqual([7, 7, 7, 7, 7, 7])
    expect(new Set(acts.flatMap((a) => a.ids))).toEqual(new Set(battles))
    expect(weaponRange(makeField(23, 1), 7)).toBe(4)
    expect(weaponRange(makeField(23, 4), 7)).toBe(2)
    expect(weaponRange(makeField(23, 4), 6)).toBe(3)
  })
  it('assigns a commander to an existing legion and rejects duplicate appointments', () => {
    const s = makeField(23, 1)
    const units = s.units.filter((u) => u.side === 'You' && u.general < 0)
    const order = { op: 'assign', id: units[0].id, general: 5 } as const
    const next = act(s, order, true)
    expect(next.state.funds.You).toEqual({ gold: 180, wood: 115, energy: 8 })
    expect(next.beats[0].kind).toBe('assign')
    expect(at(next.state, units[0].at)?.general).toBe(5)
    expect(() => act(next.state, { ...order, id: units[1].id })).toThrow()
    expect(() => act(next.state, { ...order, general: 2 })).toThrow()
  })
})
