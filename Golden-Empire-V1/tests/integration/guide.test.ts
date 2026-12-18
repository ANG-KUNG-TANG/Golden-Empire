import { describe, it, expect } from 'vitest'
import {
  checkKit,
  forecast,
  gear,
  troops,
  itinerary,
  missions,
  council,
} from '../../apps/web/src/features/guide/planner'

describe('Planning with the live maps', () => {
  it('uses legal adjacent hexes on every suggested route', () => {
    for (const scenario of [0, 1, 2] as const)
      for (const alt of [false, true])
        for (const spears of [false, true]) {
          const path = itinerary(scenario, alt, spears)
          const map = missions[scenario]
          const start = scenario === 0 ? 'cart' : scenario === 2 && spears ? 'spear' : 'bayin'
          expect(map.deployment.find(([id]) => id === start)?.[2]).toBe(path[0])
          expect(path).toEqual(expect.arrayContaining(map.goals))
          for (const [i, next] of path.entries()) {
            expect(map.terrain.join('')[next]).not.toBe('w')
            if (!i) continue
            const prev = path[i - 1]
            const x = (n: number) => (n % 9) + (Math.floor(n / 9) % 2) * 0.5
            const dy = Math.abs(Math.floor(prev / 9) - Math.floor(next / 9))
            expect(dy).toBeLessThanOrEqual(1)
            expect(Math.abs(x(next) - x(prev))).toBe(dy === 1 ? 0.5 : 1)
          }
        }
  })
  it('rewards a depot once and rejects zero rations on arrival', () => {
    expect(forecast(0, false, false, 0)).toEqual({ rounds: 4, depot: 0, food: 2, supplied: true })
    expect(forecast(0, false, false, 2)).toMatchObject({ food: 0, supplied: false })
    expect(forecast(0, true, false, 0)).toEqual({ rounds: 6, depot: 3, food: 3, supplied: true })
    expect(forecast(0, true, false, 3)?.supplied).toBe(false)
  })
  it('distinguishes the two movement budgets on the ridge and valley', () => {
    expect(forecast(2, false, false, 0)?.food).toBe(1)
    expect(forecast(2, false, true, 0)).toBeNull()
    expect(forecast(2, true, true, 0)?.rounds).toBe(4)
    expect(forecast(2, true, false, 0)?.rounds).toBe(3)
  })
  it('checks both agreement types and keeps Oath separate from stability', () => {
    expect(council(1, false, true, true).canRatify).toBe(false)
    expect(council(1, true, true, false)).toEqual({ stability: 60, loyalty: 45, canRatify: true })
    expect(council(2, true, true, true)).toEqual({ stability: 65, loyalty: 45, canRatify: true })
    expect(council(2, true, false, true).canRatify).toBe(false)
  })
  it('respects assignment, workshop and future equipment limits', () => {
    expect(gear).toHaveLength(12)
    expect(troops).toHaveLength(9)
    expect(checkKit(troops[1], gear[3], 1, 10).bonus).toBe(0)
    expect(checkKit(troops[3], gear[3], 1, 9).bonus).toBe(0)
    expect(checkKit(troops[3], gear[3], 1, 10).bonus).toBe(4)
    expect(checkKit(troops[1], gear[0], 2, 8).bonus).toBe(0)
    expect(checkKit(troops[1], gear[0], 2, 9).bonus).toBe(4)
    expect(checkKit(troops[3], gear[3], 3, 12).bonus).toBe(0)
    expect(checkKit(troops[3], gear[3], 3, 13).bonus).toBe(6)
    for (const u of troops)
      for (const g of gear) {
        if (g.gate > 13 || !['U02', 'U04'].includes(u.id))
          expect(checkKit(u, g, 1, 13).bonus).toBe(0)
      }
  })
})
