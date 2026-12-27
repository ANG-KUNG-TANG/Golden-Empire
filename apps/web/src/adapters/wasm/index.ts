import { openBattle } from './battle'
import init, { Game } from './generated/game_wasm'

export type Action = 'SelectMission' | 'ClearMission'
export type Snapshot = Readonly<{ selectedMissionId: string | null }>
type GameEvent = Readonly<{
  id: string
  sequence: number
  type: 'MissionSelected' | 'MissionDeselected'
  actorId: string
  targetIds: string[]
  payload: Snapshot
}>
type Reply = { schemaVersion: 1; revision: number; snapshot: Snapshot } & (
  | { ok: true; events: readonly GameEvent[]; error: null }
  | { ok: false; events: []; error: { code: string; messageKey: string; details: string | null } }
)
function decode(raw: string): Reply {
  const value = JSON.parse(raw)
  if (
    value?.schemaVersion !== 1 ||
    !Number.isSafeInteger(value.revision) ||
    !value.snapshot ||
    typeof value.ok !== 'boolean' ||
    !Array.isArray(value.events)
  )
    throw new Error('Incompatible game engine')
  return value
}

// UI components never import Wasm bindings or assign revisions themselves.
export async function openGame() {
  await init()
  const engine = new Game()
  const battle = openBattle()
  return {
    read: () => decode(engine.view()),
    send: (revision: number, type: Action, missionId: string) =>
      decode(
        engine.dispatch(
          JSON.stringify({
            schemaVersion: 1,
            expectedRevision: revision,
            commandId: revision + 1,
            type,
            payload: { missionId },
          }),
        ),
      ),
    battle,
    dispose: () => {
      battle.dispose()
      engine.free()
    },
  }
}
export type Client = Awaited<ReturnType<typeof openGame>>
