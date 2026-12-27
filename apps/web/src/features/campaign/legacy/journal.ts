import { openBattle, type BattleView } from '../../../adapters/wasm/battle'
import { previewAct } from '../../../persistence/preferences'
import { type Event, inherit, replay } from './reign'

type Snapshot = BattleView['snapshot']
const storageKey = () => `golden-empires.succession.v1.${previewAct() ?? 'main'}`
// Freeze the court at the first Act VI order. Later visits to the Act V
// workshop cannot change the result of replaying an earlier council vote.
function court(seed: string, save: string) {
  if (typeof seed !== 'string') throw Error('Missing campaign')
  const history = JSON.parse(seed).history
  if (
    !Array.isArray(history) ||
    JSON.stringify(JSON.parse(save).history.slice(0, history.length)) !== JSON.stringify(history)
  )
    throw Error('Different campaign')
  const game = openBattle()
  try {
    if (!game.load(seed)) throw Error('Invalid campaign')
    return game.read().snapshot
  } finally {
    game.dispose()
  }
}
export function restore(snapshot: Snapshot, save: string) {
  const empty = {
    state: inherit(snapshot),
    snapshot,
    seed: save,
    events: [] as Event[],
    raw: null as string | null,
    issue: '',
  }
  let raw: string | null = null
  try {
    raw = localStorage.getItem(storageKey())
  } catch {
    return { ...empty, issue: 'storage' }
  }
  if (raw === null) return empty
  try {
    const { version, events, seed } = JSON.parse(raw)
    if (version !== 1 || !Array.isArray(events)) throw Error('Missing orders')
    const original = court(seed, save)
    return {
      state: replay(original, events),
      snapshot: original,
      seed: seed as string,
      events: events as Event[],
      raw,
      issue: '',
    }
  } catch {
    return { ...empty, raw, issue: 'invalid' }
  }
}
export function commit(events: Event[], seed: string, expected: string | null) {
  const raw = JSON.stringify({ version: 1, seed, events })
  try {
    if (localStorage.getItem(storageKey()) !== expected) return { raw: expected, issue: 'conflict' }
    localStorage.setItem(storageKey(), raw)
    return { raw, issue: '' }
  } catch {
    return { raw: expected, issue: 'storage' }
  }
}
