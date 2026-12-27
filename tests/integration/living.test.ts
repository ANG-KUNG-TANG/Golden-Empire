import { test, expect } from 'vitest'
import { makeField, location } from '../../apps/web/src/features/battle/command/theater'
import { duration } from '../../apps/web/src/features/battle/command/Motion'
import { marchAt, tacticalSquad } from '../../apps/web/src/features/battle/living/motion'
import {
  resolveOrders,
  tacticalTargets,
  tapOrders,
} from '../../apps/web/src/features/battle/direct'
import { drawSquad } from '../../apps/web/src/features/battle/living/ranks'
import type { Studio } from '../../apps/web/src/features/battle/living/studio'
test('marching passes through each bend with exact start and finish and no slide at rest', () => {
  const tile = (n: number) => ({ x: n * 100, y: n * 42 })
  for (const [p, n] of [
    [0, 0],
    [0.5, 2],
    [1, 5],
  ]) {
    const state = marchAt([0, 2, 5], p, tile, -0.55)
    expect(state.x).toBe(tile(n).x)
    expect(state.y).toBe(tile(n).y)
    expect(state.walk).toBe(p === 0.5 ? 1 : 0)
  }
})
test('all nine rig types animate joints, balance their transform stacks and leave the field untouched', () => {
  const s = makeField(4, 1)
  const before = structuredClone(s)
  const unit = s.units[0]
  const target = s.units.find((t) => location(s, t.at) === 'G3')
  if (!target) throw Error('missing target')
  const from = tacticalTargets(s, unit).get(target.at)
  if (from === undefined) throw Error('no approach')
  const [move, hit] = resolveOrders(s, tapOrders(s, unit, target.at, from), true).beats
  for (const kind of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
    const samples = [0, 0.28, 0.54].map((t) => {
      const item = tacticalSquad(s, unit, unit.at, 1, move, duration(move) * t)
      item.kinds = [kind]
      let depth = 0
      const parts: unknown[] = []
      const record = (...args: unknown[]) => {
        parts.push(args)
      }
      const model = {
        piece: record,
        rod: record,
        shadow: record,
        joint(...args: unknown[]) {
          depth++
          record(...args)
        },
        place() {
          depth++
        },
        pop() {
          depth--
          if (depth < 0) throw Error('unmatched joint')
        },
      }
      drawSquad(model as unknown as Studio, item)
      expect(depth).toBe(0)
      expect(parts.length).toBeGreaterThan(25)
      expect(JSON.stringify(parts)).not.toContain('null')
      return JSON.stringify(parts)
    })
    expect(new Set(samples).size).toEqual(3)
  }
  expect(hit.kind).toBe('hit')
  expect(
    tacticalSquad(s, target, unit.at, 1, hit, duration(hit) * 0.6).motion.hurt,
  ).toBeGreaterThan(0.9)
  expect(s).toEqual(before)
})

test('sculpted sections have finite normals, valid triangles and outward-facing surfaces', async () => {
  const { forms } = await import('../../apps/web/src/features/battle/living/forms')
  for (const make of Object.values(forms)) {
    const shape = make()
    const points = shape.getAttribute('position')
    const normals = shape.getAttribute('normal')
    const triangles = shape.getIndex()
    if (!triangles) throw Error('Unindexed form')
    expect(triangles.count % 3).toBe(0)
    expect(Math.max(...triangles.array)).toBeLessThan(points.count)
    expect([...points.array, ...normals.array].every(Number.isFinite)).toBe(true)
    const ring = Array.from({ length: points.count }, (_, i) => i).find(
      (i) => points.getY(i) > points.getY(0),
    )
    if (!ring) throw Error('Missing cross-section')
    expect(normals.getX(ring)).toBeGreaterThan(0)
    shape.dispose()
  }
})
