import { play, dawn, canTrain, capture } from '../../apps/web/src/features/battle/roads/engine'
import { describe, expect, test } from 'vitest'
import {
  frontActs,
  frontBattles,
  frontLevels,
} from '../../apps/web/src/features/battle/roads/atlas'
import { openFront } from '../../apps/web/src/features/battle/roads/fronts'
import { neighbors } from '../../apps/web/src/features/battle/command/theater'
import {
  terrain,
  value,
  afloat,
  held,
  work,
  type Field,
} from '../../apps/web/src/features/battle/roads/model'
function flood(s: Field, start: number, sea = false) {
  const reached = new Set([start])
  for (const n of reached) for (const i of neighbors(s, n)) if (terrain(s, sea, i)) reached.add(i)
  return reached
}
describe('Wide fronts', () => {
  test('eight tactical acts of seven chapters each', () => {
    expect(frontActs.map((a) => a.ids.length)).toEqual(Array(8).fill(7))
    expect(new Set(frontBattles).size).toBe(56)
    expect(frontBattles.reduce((sum, m) => sum + frontLevels(m), 0)).toBe(351)
    expect(() => openFront(60)).toThrow()
    expect(() => openFront(59, 8)).toThrow()
  })
  for (const act of frontActs)
    test(`Connected crossings and objectives · Act ${act.roman}`, () => {
      for (const m of act.ids)
        for (let l = 1; l <= frontLevels(m); l++) {
          const s = openFront(m, l)
          const verify = (ok: boolean, detail: string) => {
            if (!ok) throw Error(`B${m}/${l}: ${detail}`)
          }
          verify(s.width >= 17 && s.width <= 26, 'width')
          verify(s.structures.filter((b) => b.kind === 'City' && b.train).length >= 2, 'cities')
          verify(s.structures.filter((b) => b.kind === 'Town').length >= 3, 'markets')
          verify(new Set(s.units.map((u) => u.at)).size === s.units.length, 'overlap')
          verify(
            new Set(s.structures.map((u) => u.at)).size === s.structures.length,
            'site overlap',
          )
          const reached = flood(s, s.home)
          for (const n of [
            ...s.targets,
            ...s.papers,
            s.cache,
            ...s.structures.filter((b) => !b.barrier).map((b) => b.at),
          ]) {
            if (n >= 0) verify(reached.has(n), `unreachable site ${n}`)
          }
          for (const u of s.units)
            verify(terrain(s, afloat(u), u.at) && !work(s, u.at)?.barrier, `bad deployment ${u.at}`)
          if (s.hold) verify(held(s) >= s.need, 'lost before start')
          if (s.exit >= 0) {
            if (s.rule === 'fleet' || s.rule === 'land') {
              for (const u of s.units.filter(
                (u) => u.side === 'You' && (u.role === 'Barge' || u.cargo),
              )) {
                const water = flood(s, u.at, true)
                verify(
                  water.has(s.exit) ||
                    (s.rule === 'land' && neighbors(s, s.exit).some((n) => water.has(n))),
                  'no sea access',
                )
              }
            } else verify(reached.has(s.exit), 'exit')
          }
          for (const r of s.roads)
            verify(
              r.every((n, i) => terrain(s, false, n) && (!i || neighbors(s, r[i - 1]).includes(n))),
              'road',
            )
          verify(s.terrain.filter((g) => g === 'Bridge').length >= 2, 'ford')
        }
    }, 30000)
})

describe('Market campaigns', () => {
  for (const [m, orders] of [
    [
      46,
      [
        [
          [1, 127],
          [2, 227],
          [3, 225],
          [4, 145],
          [5, 165],
        ],
        [
          [1, 87],
          [4, 126],
          [5, 106],
        ],
      ],
    ],
    [
      54,
      [
        [
          [1, 82],
          [2, 178],
          [3, 214],
          [4, 83],
          [5, 155],
          [6, 198],
        ],
        [
          [1, 63],
          [2, 215],
          [5, 100],
          [6, 197],
        ],
        [[5, 82]],
      ],
    ],
  ] as const) {
    test(`B${m} can win through separate roads after the required replies`, () => {
      let s = openFront(m)
      for (const moves of orders) {
        for (const [id, to] of moves) {
          const next = play(s, { op: 'move', id, to })
          expect(next.ok).toBe(true)
          s = next.state
        }
        expect(s.result).toBe('')
        s = play(s, { op: 'end' }).state
      }
      expect(s.result).toBe('Victory')
      expect(held(s)).toBeGreaterThanOrEqual(2)
    })
  }
  test('a captured city pays and trains from the following dawn', () => {
    const s = openFront(59)
    const city = s.structures.find((b) => b.kind === 'City' && b.side === 'Enemy')
    const u = s.units.find((v) => v.id === s.commander)
    if (!city || !u) throw Error('Missing city or commander')
    const before = value(s, 'You')
    s.units = s.units.filter((v) => v.at !== city.at)
    u.at = city.at
    capture(s, u)
    expect(canTrain(s, city, 'Infantry', 'You')).toBe(false)
    expect(value(s, 'You')).toBe(before + 10)
    dawn(s)
    expect(canTrain(s, city, 'Infantry', 'You')).toBe(true)
  })
})
