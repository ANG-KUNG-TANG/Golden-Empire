import { BattleSession } from './generated/game_wasm'
export type Region = {
  owner: string
  ruler: string
  relationship: 'Independent' | 'Tributary' | 'Allied'
  contested: boolean
  loyalty: number
  stability: number
  supply: number
}
export type Pacts = {
  turns: number[]
  tribute: boolean[]
  income: number[]
  loyalty: number[]
  streak: number
  audience: boolean
  oath: boolean
}
export type Court = {
  envoy: boolean | null
  stores: boolean | null
  compact: boolean | null
  oath: boolean
  rescued: boolean
  resistance: number
  linked: string[]
  cooldown: number
  drum: boolean
}
export type Realm = {
  supreme: string[]
  south: Court
  imperial: string[]
  lead: string
  chiang: boolean | null
  accords: Pacts | null
  masterwork: string[]
  archers: boolean
  passSupply: number
  region: Region | null
  siegeWorkshop: boolean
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
  | { type: 'Reply'; payload: { envoy: boolean } }
  | { type: 'Prepare'; payload: { stores: boolean } }
  | { type: 'Compact'; payload: { lenient: boolean } }
  | { type: 'Coordinate'; payload: { a: string; b: string } }
  | { type: 'Pact'; payload: { court: number; tribute: boolean } }
  | { type: 'RecruitEast'; payload: { region: string; kind: string } }
  | { type: 'Aid' }
  | { type: 'Breach'; payload: { actor: string } }
  | { type: 'Assign'; payload: { kind: 'U02' | 'U04' | 'U05' | 'U06' | 'U07'; confirm: boolean } }
  | { type: 'Terms'; payload: { tribute: boolean } }
  | { type: 'Settle' | 'Oath' | 'Relief' | 'Ratify' }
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
  reload: number
  siege: number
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
  court: Court
  pacts: Pacts
  north: {
    food: number | null
    depot: boolean
    breached: boolean
    control: number[]
    region: Region
    relief: boolean
    oath: boolean
  }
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
  joinedMove?: boolean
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
    {
      breach: boolean
      moves: { cost: number; path: number[] }[]
      attacks: { target: string; damage: number }[]
    }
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
  const send = (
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
    )
  return {
    read: (): BattleView => JSON.parse(session.view()),
    send,
    advanceAndAttack(revision: number, move: Extract<Order, { type: 'Move' }>, target: string) {
      const before = session.save()
      const first = send(revision, move)
      if (!first.ok || first.snapshot.battle?.result) return first
      const actor = move.payload.actor
      const second = send(first.revision, { type: 'Attack', payload: { actor, target } })
      if (!second.ok) {
        session.load(before)
        return second
      }
      return { ...second, events: [...first.events, ...second.events], joinedMove: true }
    },
    save: () => session.save(),
    load: (raw: string) => session.load(raw),
    dispose: () => session.free(),
  }
}
