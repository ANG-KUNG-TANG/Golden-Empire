import {
  type Field,
  type Force,
  where,
  held,
  work,
  troop,
  gold,
  armed,
  isSupply,
  afloat,
} from './model'

export function objective(s: Field) {
  if (s.story === 24)
    return (
      'Guard ' +
      where(s, s.targets[0]) +
      ' · Hold ' +
      where(s, s.targets[1]) +
      ' (' +
      held(s) +
      '/2)'
    )
  if (s.story === 25)
    return (
      'Guard ' +
      s.targets.map((n) => where(s, n)).join(' + ') +
      (s.cache >= 0 ? ` · Collect food at ${where(s, s.cache)}` : ' · Food supplied')
    )
  if (s.story === 28) return `Protect Nanda and ${where(s, s.home)} through round ${s.limit}`
  if (s.story === 27 && s.rule === 'pass')
    return `Withdraw ${s.delivered}/2 companies to ${where(s, s.home)} · Leave a rear guard`
  const flags = s.targets.map((n) => where(s, n)).join(' · ')
  const control = `Hold ${s.need}/${s.targets.length} at ${flags} (${held(s)} held)`
  const d = s.dynasty
  if (d?.id === 'A02') return `Hold ${flags} · Sluices ${d.sluices}/2 · Round 5`
  if (d?.id === 'K07')
    return `Withdraw to ${where(s, s.home)} · ${s.delivered}/3 · King ${d.kingOut ? 'safe' : 'in field'}`
  if (d?.id === 'K01')
    return `Guard refuge · Rally ${s.papers.map((n) => where(s, n)).join(' + ') || 'complete'}`
  if (d && s.rule === 'terms') return control + (s.terms ? ' · Terms sent' : ' · Offer terms')
  const go = where(s, s.exit)
  const delivery = `${s.delivered}/${s.need} to ${go}`
  switch (s.rule) {
    case 'escort':
      return `${s.mission === 20 ? `Hold ${flags} · Negotiators` : 'Escort carts'} ${delivery} through reply`
    case 'hold':
      return `${control} through round ${s.limit}`
    case 'rally':
      return `${control} through round 5 · Raise ${s.raised}/2`
    case 'land':
      return `Land infantry beside ${go} · ${s.delivered}/${s.need}`
    case 'fleet':
      return `Deliver barges · ${delivery}`
    case 'dispatch':
      return s.papers.length
        ? `Collect ${s.papers.map((n) => where(s, n)).join(' + ')} then return to ${go}`
        : `Bring a company back to ${go}`
    case 'terms':
      return `${control + (s.mission === 15 ? ` · Envoy to ${go}` : ' · Spare palace')} · Offer terms`
    case 'pass':
      return `March companies · ${delivery}`
    case 'guns':
      return `Escort the guns to ${go}`
    case 'rescue':
      return `${control} · ${s.papers.length ? `Rescue ${s.papers.map((n) => where(s, n)).join(' + ')}` : 'Both patrols safe'}`
    case 'treasury':
      return `${control} · 125 gold at dawn`
    case 'siege':
      return `${s.breached ? 'Perimeter open' : 'Breach a wall'} · ${control}`
    case 'link':
      return `${control} · Keep both allies alive`
    default:
      return control + (s.rounds > 1 ? ` · ${s.streak}/${s.rounds} rounds` : '')
  }
}
export const canOffer = (s: Field) =>
  s.rule === 'terms' &&
  !s.terms &&
  held(s) === s.targets.length &&
  (s.mission !== 15 || troop(s, s.exit)?.role === 'Envoy')
export function arrive(s: Field, u: Force) {
  if (u.side !== 'You') return
  if (s.cache === u.at && (u.role === 'Cart' || s.mission !== 10)) {
    s.food += 3
    s.cache = -1
    s.log.push('Supply cache recovered · +3 food')
  }
  if (!afloat(u) && armed(u) && s.papers.includes(u.at)) {
    s.papers = s.papers.filter((n) => n !== u.at)
    s.rescued.push(u.at)
  }
  if (s.rule === 'dispatch' && u.at === s.home && !s.papers.length && armed(u) && !afloat(u))
    s.delivered = 1
}
function heldCamp(s: Field) {
  const b = work(s, s.targets[0])
  return b?.side === 'You' && b.hp > 0
}
function finish(s: Field, win: boolean, why: string) {
  s.result = win ? 'Victory' : 'Defeat'
  s.reason = why
  s.log.push(why)
}
// Resolve only after every opponent has acted. Treasury is evaluated at the coming dawn.
export function resolve(s: Field, nextGold: number) {
  if (s.food >= 0) s.food = Math.max(0, s.food - 1)
  const exit = troop(s, s.exit)
  if (
    exit?.side === 'You' &&
    ((s.rule === 'escort' && isSupply(exit)) ||
      (s.rule === 'pass' && armed(exit) && !afloat(exit)) ||
      (s.rule === 'fleet' && exit.role === 'Barge') ||
      (s.rule === 'guns' && exit.role === 'Guns'))
  ) {
    if (s.dynasty?.id === 'K07' && exit.id === s.commander) s.dynasty.kingOut = true
    s.delivered++
    if (s.delivered < s.need || s.rule === 'pass') s.units = s.units.filter((u) => u.id !== exit.id)
    s.log.push(`${exit.name} reached ${where(s, s.exit)}`)
  }
  const lost = s.structures.find(
    (b) => b.preserve && (!b.hp || (s.mission === 36 && b.side !== 'You')),
  )
  if (s.story === 24 && !heldCamp(s)) return finish(s, false, 'The supply camp was lost.')
  if (s.dynasty && s.structures.some((b) => b.preserve && b.side !== 'You'))
    return finish(s, false, 'A protected settlement fell.')
  if (s.fallen || lost) return finish(s, false, `${s.fallen || lost?.name} lost`)
  if (!s.units.some((u) => u.side === 'You' && armed(u)))
    return finish(s, false, 'No fighting company remains')
  if (s.rule === 'fleet' && s.units.filter((u) => u.role === 'Barge').length + s.delivered < s.need)
    return finish(s, false, 'Too few barges remain')
  const control = held(s) >= Math.min(s.need, s.targets.length)
  s.streak = control ? s.streak + 1 : 0
  if (s.hold && !control) return finish(s, false, 'The line fell before relief')
  let win = control && s.streak >= s.rounds
  switch (s.rule) {
    case 'hold':
      win = control && s.turn >= s.limit
      break
    case 'rally':
      win = control && s.turn >= s.limit && s.raised >= 2
      break
    case 'terms':
      win = control && s.terms && (s.mission !== 15 || troop(s, s.exit)?.role === 'Envoy')
      break
    case 'dispatch':
      win = s.delivered > 0
      break
    case 'rescue':
      win = control && !s.papers.length
      break
    case 'treasury':
      win = control && gold(s, 'You') + nextGold >= 125
      break
    case 'siege':
      win = control && s.breached > 0
      break
    case 'escort':
      win = s.delivered >= s.need && held(s) === s.targets.length
      break
    case 'pass':
    case 'guns':
    case 'fleet':
    case 'land':
      win = s.delivered >= s.need
      break
  }
  if (s.rule === 'escort' && s.mission === 20) win = win && exit?.role === 'Envoy'
  if (s.dynasty?.id === 'A02') win = win && s.dynasty.sluices === 2
  if (s.dynasty?.id === 'K07') win = win && s.dynasty.kingOut
  if (s.food === 0 && !(s.rule === 'escort' && win)) return finish(s, false, 'Supplies exhausted')
  if (s.story === 27 && s.rule === 'flags' && win) {
    s.rule = 'pass'
    s.targets = []
    s.exit = s.home
    s.need = 2
    s.limit = s.turn + 6
    s.food = -1
    s.cache = -1
    s.log.push('The pass is open. Withdraw two companies to the home camp in six rounds.')
    return
  }
  if (win) {
    if (s.rule === 'treasury') s.funds.You.gold += nextGold
    return finish(
      s,
      true,
      s.dynasty?.id === 'K07'
        ? 'The king reached the pass.'
        : s.hold
          ? 'The relief column arrived.'
          : 'The objective survived the enemy reply.',
    )
  }
  if (s.turn >= s.limit) finish(s, false, 'The last round ended before the objective was secured.')
}
export const bonusEligible = (s: Field) =>
  s.result === 'Victory' &&
  (s.structures.some((b) => b.preserve) ||
    [1, 7, 10, 12, 14, 19, 21, 25, 30, 32, 34].includes(s.mission)) &&
  s.casualties === 0
export const markers = (s: Field, n: number) =>
  n === s.exit
    ? s.rule === 'land'
      ? 'Quay'
      : s.rule === 'terms'
        ? 'Court'
        : 'Exit'
    : n === s.cache
      ? '+3 food'
      : s.papers.includes(n)
        ? s.rule === 'dispatch'
          ? 'Seal'
          : s.dynasty?.id === 'K01'
            ? 'Families'
            : 'Patrol'
        : work(s, n)?.queue
          ? 'Training'
          : ''
