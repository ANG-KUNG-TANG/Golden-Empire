import { BattleSession } from './generated/game_wasm'
export type Realm = {
  gold: number
  materials: number
  xp: number
  level: number
  cap: number
  rank: string
  training: number
  skillPoints: number
  rally: number
  trained: number[]
  equipped: Record<string, string>
  upgrades: string[]
  hired: string[]
  reserve: string | null
  survivals: Record<string, number>
  ledger: { label: string; gold: number; materials: number; xp: number }[]
  supplies: boolean
  districts: number
  council: boolean
}
export type Order =
  | { type: 'Negotiate' | 'Appoint' | 'ImproveRally' | 'Trade' }
  | { type: 'Train'; payload: { stat: number } }
  | { type: 'Upgrade'; payload: { item: string } }
  | { type: 'Equip'; payload: { slot: string; item: string | null } }
  | { type: 'Recruit'; payload: { kind: string } }
  | { type: 'Reserve'; payload: { kind: string | null } }
  | { type: 'Start'; payload: { mission: string } }
  | { type: 'Move'; payload: { actor: string; to: number } }
  | { type: 'Attack'; payload: { actor: string; target: string } }
  | { type: 'Rally' | 'Leave' | 'Restart' | 'EndTurn' }
export type Unit = {
  id: string
  grade: string
  kit: string[]
  kind: string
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
  rallied: boolean
  resolved: boolean
  stability: number
  restored: boolean[]
  turn: number
  tutorial: boolean
  result: 'defeat' | 'victory' | null
  reward: boolean
  units: Unit[]
}
export type BattleView = {
  ok: true
  revision: number
  snapshot: {
    realm: Realm
    stats: number[]
    cleared: number
    battle: Battle | null
    weapon: string | null
    command: boolean
  }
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
