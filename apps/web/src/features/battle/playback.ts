import type { BattleView, Unit } from '../../adapters/wasm/battle'

export const impact = 0.45
export const clamp = (value: number) => Math.min(1, Math.max(0, value))
export function smooth(t: number) {
  const k = clamp(t)
  return k * k * (3 - 2 * k)
}

export type Beat = {
  id: string
  before: Unit[]
  after: Unit[]
  actor: Unit
  duration: number
} & ({ type: 'move'; path: number[] } | { type: 'attack'; victim: Unit; damage: number })

// Each pose has a private copy of the visible state. Never dispatch a command
// from playback. Discard the entire sequence if an event cannot be reconstructed.
export function sequence(previous: BattleView, next: BattleView): Beat[] {
  const beats: Beat[] = []
  let before = previous.snapshot.battle?.units
  if (!before || next.revision !== previous.revision + (next.joinedMove ? 2 : 1)) return []
  for (const { id, type, actorId, targetIds, payload } of next.events) {
    if (type !== 'move' && type !== 'attack') continue
    const actor = before.find((u) => u.id === actorId && u.hp > 0)
    if (!actor) return []
    if (
      type === 'move' &&
      Array.isArray(payload) &&
      payload[0] === actor.at &&
      payload.length > 1
    ) {
      const to = payload[payload.length - 1]
      const after: Unit[] = before.map((u) => (u === actor ? { ...u, at: to, moved: true } : u))
      beats.push({
        id,
        type,
        before,
        after,
        actor,
        path: payload,
        duration:
          actor.kind === 'U06'
            ? 150 + (payload.length - 1) * 540
            : Math.min(1200, (payload.length - 1) * 300 + 100),
      })
      before = after
    } else if (type === 'attack' && typeof payload === 'number') {
      const victim = before.find((u) => u.id === targetIds[0] && u.hp > 0)
      if (!victim) return []
      const after: Unit[] = before.map((u) =>
        u === victim
          ? { ...u, hp: Math.max(0, u.hp - payload) }
          : u === actor
            ? { ...u, attacked: true }
            : u,
      )
      beats.push({ id, type, before, after, actor, victim, damage: payload, duration: 1250 })
      before = after
    } else return []
  }
  return beats
}
