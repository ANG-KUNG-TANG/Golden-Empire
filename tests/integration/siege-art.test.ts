import { expect, test } from 'vitest'
import { openField } from '../../apps/web/src/features/battle/roads/fields'
import { play } from '../../apps/web/src/features/battle/roads/engine'
import { type Field, where, type Role } from '../../apps/web/src/features/battle/roads/model'
import { cell, duration } from '../../apps/web/src/features/battle/command/Motion'
import {
  flight,
  ignition,
  impact,
  trajectory,
} from '../../apps/web/src/features/battle/living/ballistics'
import { barrier, works } from '../../apps/web/src/features/battle/living/breach'
import { drawSiege } from '../../apps/web/src/features/battle/living/siege'
import { gunTube, longboat } from '../../apps/web/src/features/battle/living/shipyard'
import { tacticalSquad } from '../../apps/web/src/features/battle/living/motion'
import { drawSquad } from '../../apps/web/src/features/battle/living/ranks'
import type { Studio } from '../../apps/web/src/features/battle/living/studio'

function required<T>(value: T | undefined) {
  if (value === undefined) throw Error('Missing test fixture')
  return value
}
function record(draw: (g: Studio) => void) {
  let depth = 0
  const parts: unknown[][] = []
  const add = (...p: unknown[]) => {
    parts.push(p)
  }
  const joint = (...args: unknown[]) => {
    depth++
    add(...args)
  }
  draw({
    joint,
    place: joint,
    pop() {
      if (--depth < 0) throw Error('unmatched pop')
    },
    piece: add,
    rod: add,
    shadow: add,
  } as unknown as Studio)
  expect(depth).toBe(0)
  expect(parts.flat(2).every((x) => typeof x !== 'number' || Number.isFinite(x))).toBe(true)
  return parts
}
function unit(s: Field, role: Role) {
  const u = s.units.find((v) => v.side === 'You' && v.role === role)
  if (!u) throw Error(role)
  return u
}
test('the hull and gun have complete, outward-facing surfaces', () => {
  for (const shape of [longboat(), gunTube()]) {
    const normal = shape.getAttribute('normal')
    expect([...normal.array].every(Number.isFinite)).toBe(true)
    expect(shape.getIndex()?.count).toBe((normal.count - 2) * 6)
    expect(Math.max(...(shape.index?.array ?? []))).toBeLessThan(normal.count)
    shape.dispose()
  }
  expect(longboat().getAttribute('normal').getY(36)).toBeLessThan(-0.85)
})
test('B10 uses the ram and the gun in sequence, with deterministic ruins after a skip', () => {
  const s = openField(10)
  const gate = required(s.structures.find((b) => where(s, b.at) === 'F3'))
  const ram = unit(s, 'Breach team')
  const first = play(s, { op: 'attack', id: ram.id, to: gate.at }, true)
  expect(first.state.structures.find((b) => b.at === gate.at)?.hp).toBe(40)
  expect(tacticalSquad(s, ram, -1, 0, undefined, 0).equipment).toBe('ram')
  const second = play(first.state, { op: 'attack', id: unit(s, 'Guns').id, to: gate.at }, true)
  const hit = required(second.beats.find((b) => b.kind === 'hit'))
  const fall = required(second.beats.find((b) => b.kind === 'fall'))
  expect(hit.weapon).toBe(6)
  expect(fall.work).toBe('Wall')
  const scene = required(hit.scene)
  const before = structuredClone(scene)
  const source = tacticalSquad(scene, unit(scene, 'Guns'), -1, 0, hit, duration(hit) * 0.42)
  const shot = record((g) =>
    drawSiege(g, scene, hit, duration(hit) * 0.42, 1, (n) => cell(scene, n), source),
  )
  expect(shot.some((a) => a[0] === 'spark')).toBe(true)
  expect(scene).toEqual(before)
  const view = (n: number) =>
    record((g) =>
      drawSiege(g, required(fall.scene), fall, duration(fall) * n, 1, (i) => cell(scene, i)),
    )
  expect(view(0.36)).not.toEqual(view(1))
  expect(view(1)).toEqual(
    record((g) => drawSiege(g, second.state, undefined, 0, 1, (n) => cell(scene, n))),
  )
  expect(gate.hp).toBe(80)
})
test('B24 naval fire lands on the sea hex once, without changing the simulation', () => {
  const s = openField(24)
  const boat = unit(s, 'Boat')
  const t = required(s.units.find((u) => where(s, u.at) === 'J9'))
  const order = { op: 'attack' as const, id: boat.id, to: t.at }
  const { state, beats } = play(s, order, true)
  const hit = required(beats.find((b) => b.kind === 'hit'))
  expect(hit.weapon).toBe(7)
  expect(state).toEqual(play(s, order, false).state)
  const scene = required(hit.scene)
  const source = tacticalSquad(scene, unit(scene, 'Boat'), -1, 0, hit, impact * duration(hit))
  const parts = record((g) =>
    drawSiege(g, scene, hit, duration(hit) * impact, 1, (n) => cell(s, n), source),
  )
  expect(parts.some((a) => a[0] === 'spark' && a[1] === '#dbffff')).toBe(true)
  expect(state.units.find((u) => u.id === t.id)?.slots[0].hp).toBe(63)
})
test('B21 distinguishes supply barges from armed boats', () => {
  const s = openField(21)
  for (const role of ['Barge', 'Boat'] as const) {
    const item = tacticalSquad(s, unit(s, role), -1, 0, undefined, 0)
    const mesh = record((g) => drawSquad(g, item))
    expect(mesh.some((v) => v[0] === 'hull')).toBe(true)
    expect(mesh.some((v) => v[0] === 'ordnance')).toBe(role === 'Boat')
  }
})
test('each obstacle has a distinct collapse and no residual movement', () => {
  const field = openField(24)
  const types = new Set()
  for (const b of field.structures) {
    types.add(barrier(b))
    const broken = { ...b, hp: 0 }
    const phase = (t: number) => record((g) => works(g, broken, t))
    expect(phase(0.3)).not.toEqual(phase(1))
    expect(phase(1)).toEqual(phase(3))
  }
  expect(types).toEqual(new Set(['stone', 'gate', 'fence', 'settlement', 'boom']))
})
test('ballistic flight is clamped between ignition and impact', () => {
  expect(flight(0)).toBe(0)
  expect(flight(ignition)).toBe(0)
  expect(flight(impact)).toBe(1)
  expect(flight(1)).toBe(1)
  expect(trajectory(31, 9, 0.5, 30)).toBe(50)
  expect(trajectory(31, 9, 1, 30)).toBe(9)
})
