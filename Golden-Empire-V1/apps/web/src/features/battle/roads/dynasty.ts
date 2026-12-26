import { type Field, type Role, type Force, armed, where } from './model'
import { distance } from '../command/theater'
export interface Command {
  id: string
  king: string
  palette: string[]
  trained: Role[]
  elite: Role[]
  powers: Record<string, number>
  used: Record<string, number>
  discount: number
  defense: number
  sluices: number
  kingOut: boolean
  morale: number
  attack: number
  guard: number
  matchlock: number
  cannon: number
  drill: boolean
}
export const trainingPrice = (s: Field, role: Role, price: number) =>
  role === 'Infantry' && s.dynasty?.discount
    ? Math.round(price * (1 - s.dynasty.discount / 100))
    : price
const troops = (s: Field) => s.units.filter((u) => u.side === 'You' && armed(u))
function behind(s: Field) {
  return s.structures.some((b) => !b.barrier && (b.lostPost || (!b.hp && b.side === 'You')))
}
export function powers(s: Field) {
  const d = s.dynasty
  if (!d) return []
  const allies = troops(s)
  const enemy = s.units.filter((u) => u.side === 'Enemy' && armed(u)).length
  const powers: { id: string; label: string; effect: string; blocked: string }[] = []
  if (d.id === 'A02')
    powers.push({
      id: 'sluice',
      label: 'Build sluice',
      effect: 'Spend 30 field gold. One per round.',
      blocked:
        d.sluices >= 2
          ? 'Irrigation complete'
          : d.used.sluice === s.turn
            ? 'Crews busy until dawn'
            : s.funds.You.gold < 30
              ? 'Need 30 gold'
              : '',
    })
  for (const [id, n] of Object.entries(d.powers)) {
    const used = d.used[id]
    const cooldown = id === 'S-K1' || id === 'S-A2'
    const wait = used ? used + 3 - s.turn : 0
    let blocked =
      used && !cooldown
        ? 'Already used'
        : wait > 0
          ? `Ready in ${wait} rounds`
          : d.kingOut
            ? 'The king has withdrawn'
            : ''
    let label = '',
      effect = ''
    if (id === 'S-A2') {
      label = 'Royal Authority'
      effect = `+${n}% defense within one hex of your cities and towns this round. Three-round cooldown.`
    } else if (id === 'S-K1') {
      label = 'Rise from the Ashes'
      effect = `Restore ${n} morale to the two most shaken companies while a post is lost. Three-round cooldown.`
      if (
        !blocked &&
        (!behind(s) || allies.length < 2 || !allies.some((u) => (u.morale ?? 100) < 100))
      )
        blocked = 'Requires a lost post and two companies'
    } else if (id === 'S-K2') {
      label = 'People’s Army'
      effect = `Next infantry recruit costs ${n}% less. Once per battle.`
      if (!blocked && !s.structures.some((b) => b.train && b.side === 'You' && b.hp))
        blocked = 'No recruiting camp'
    } else {
      label = 'Unyielding Spirit'
      effect = `+${n}% defense for two rounds while outnumbered. Once per battle.`
      if (!blocked && allies.length >= enemy) blocked = 'Requires fewer companies than the enemy'
    }
    powers.push({ id, label, effect, blocked })
  }
  return powers
}
export function activate(s: Field, id: string) {
  const d = s.dynasty
  const p = powers(s).find((x) => x.id === id)
  if (!d || !p || p.blocked) return false
  if (id === 'sluice') {
    s.funds.You.gold -= 30
    d.sluices++
  }
  if (id === 'S-K1') {
    const shaken = troops(s)
      .sort((a, b) => (a.morale ?? 0) - (b.morale ?? 0))
      .slice(0, 2)
    for (const u of shaken) u.morale = Math.min(100, (u.morale ?? 0) + d.powers[id])
    s.log.push(`Rallied ${shaken.map((u) => where(s, u.at)).join(' and ')}`)
  }
  if (id === 'S-K2') d.discount = d.powers[id]
  if (id === 'S-K3') d.defense = s.turn + 1
  d.used[id] = s.turn
  s.log.push(`${p.label} · Round ${s.turn}`)
  return true
}
export function modify(s: Field, attacker: Force, victim: Force, damage: number) {
  const d = s.dynasty
  if (!d) return damage
  const u = attacker.side === 'You' ? attacker : victim
  const offense = attacker.side === 'You'
  let delta = d.elite.includes(u.role) ? 8 : !offense && d.trained.includes(u.role) ? 5 : 0
  if (offense) {
    if (u.id === s.commander) delta += d.attack
    if (u.role === 'Matchlocks') delta += d.matchlock
    if (d.drill && u.role === 'Infantry') delta += 4
    delta += Math.floor(((u.morale ?? 80) - 80) / 2)
  } else {
    if (u.id === s.commander) delta += d.guard
    if (
      d.defense >= s.turn &&
      troops(s).length < s.units.filter((v) => v.side === 'Enemy' && armed(v)).length
    )
      delta += d.powers['S-K3']
    if (
      d.used['S-A2'] === s.turn &&
      s.structures.some(
        (b) =>
          b.side === 'You' &&
          b.hp &&
          ['Town', 'City'].includes(b.kind) &&
          distance(s, u.at, b.at) <= 1,
      )
    )
      delta += d.powers['S-A2']
  }
  return damage * (1 + (Math.max(-30, Math.min(30, delta)) * (offense ? 1 : -1)) / 100)
}
export function captain(s: Field) {
  const id = s.dynasty?.id ?? ''
  return id[0] === 'A' && id >= 'A03'
    ? 'Kyansittha'
    : id[0] === 'K' && id >= 'K03'
      ? 'Hsinbyushin'
      : 'Village captain'
}
