import { BattleSession } from './generated/game_wasm'
export type Order =
  | { type: 'Start'; payload: { mission: string } }
  | { type: 'Move'; payload: { actor: string; to: number } }
  | { type: 'Attack'; payload: { actor: string; target: string } }
  | { type: 'Rally' | 'Leave' | 'Restart' | 'EndTurn' }
export type Unit = {
  id: string
  at: number
  enemy: boolean
  hp: number
  range: number
  morale: number
  moved: boolean
  attacked: boolean
  speed: number
  atk: number
  def: number
}
export type Battle = {
  mission: number
  cooldown: number
  held: number
  turn: number
  tutorial: boolean
  result: 'defeat' | 'victory' | null
  reward: boolean
  units: Unit[]
}
export type BattleView = {
  ok: true
  revision: number
  snapshot: { cleared: number; battle: Battle | null; weapon: string | null; command: boolean }
  options: Record<
    string,
    { moves: { cost: number; path: number[] }[]; attacks: { target: string; damage: number }[] }
  > | null
  events: {
    id: string
    type: string
    actorId: string
    targetIds: string[]
    payload: number[] | number | boolean
  }[]
}
export function openBattle() {
  const session = new BattleSession()
  return {
    read: (): BattleView => JSON.parse(session.view()),
    send: (
      revision: number,
      order: Order,
    ): BattleView | { ok: false; error: { messageKey: string } } =>
      JSON.parse(
        session.dispatch(
          JSON.stringify({
            ...order,
            schemaVersion: 1,
            expectedRevision: revision,
            commandId: revision + 1,
          }),
        ),
      ),
    save: () => session.save(),
    load: (raw: string) => session.load(raw),
    dispose: () => session.free(),
  }
}
