import boards from '../../../../../content/campaigns/B01-board.json'
import catalog from '../../../../../content/campaigns/restoration.json'
import { battleId } from '../../catalog'

export const missions = boards.slice(9, 13)
export type Scenario = 0 | 1 | 2
export const coord = (n: number) => String.fromCharCode(65 + (n % 9)) + (1 + Math.floor(n / 9))
// Row-major indices on the live 9-by-6 boards. Spearmen begin one hex behind infantry.
export function itinerary(scenario: Scenario, alternate: boolean, spears: boolean) {
  if (scenario === 0)
    return alternate ? [19, 10, 11, 12, 4, 5, 14, 24, 25, 26] : [19, 20, 21, 22, 23, 24, 25, 26]
  if (scenario === 1) return [19, 20, 21, 22, 23, 24, 25]
  const pass = alternate ? [29, 30, 22, 23, 32, 33, 34, 35] : [29, 30, 31, 32, 33, 34, 35]
  return spears ? [28, ...pass] : pass
}
// A route estimate ignores fighting and occupied cells. It never sends orders to the game.
export function forecast(scenario: Scenario, alternate: boolean, spears: boolean, delays: number) {
  const path = itinerary(scenario, alternate, spears)
  const board = missions[scenario]
  const speed = scenario === 0 || spears ? 2 : 3
  let rounds = 1,
    left = speed
  for (const step of path.slice(1)) {
    const tile = board.terrain[Math.floor(step / 9)][step % 9]
    const cost = tile === 'm' ? 3 : 'bhf'.includes(tile) ? 2 : 1
    if (cost > speed || tile === 'w') return null
    if (left < cost) {
      rounds++
      left = speed
    }
    left -= cost
  }
  const depot = scenario === 0 && path.includes(12) ? 3 : 0
  const food = (board.food ?? 0) + depot - rounds - delays
  return { rounds, depot, food, supplied: food > 0 && rounds + delays <= board.limit }
}
export function council(terms: number, settled: boolean, relief: boolean, oath: boolean) {
  const stability = 40 + [0, 10, 15][terms] + (relief ? 10 : 0)
  const loyalty = 30 + (terms === 1 ? 10 : 0) + (relief ? 5 : 0) + (oath ? 10 : 0)
  return { stability, loyalty, canRatify: settled && terms !== 0 && stability >= 60 }
}

export const troops = [
  ...catalog.recruits,
  { id: 'U06', name: 'War elephants', stats: [95, 85, 2, 1], price: 400 },
  { id: 'U07', name: 'Matchlocks', stats: [85, 35, 2, 3], price: 250 },
  { id: 'U08', name: 'Artillery', stats: [100, 25, 1, 4], price: 450 },
  { id: 'U09', name: 'River fleet', stats: [65, 55, 4, 2], price: 250 },
]
export const gear = [
  ...catalog.gear,
  {
    id: 'W05',
    name: 'Cavalry blade',
    slot: 'weapon',
    stat: 'attack',
    bonus: 5,
    gate: 14,
    only: 'U05',
  },
  {
    id: 'W06',
    name: 'Elephant harness',
    slot: 'mount',
    stat: 'defense',
    bonus: 5,
    gate: 17,
    only: 'U06',
  },
  { id: 'W07', name: 'Matchlock', slot: 'weapon', stat: 'attack', bonus: 6, gate: 18, only: 'U07' },
  {
    id: 'W08',
    name: 'Siege cannon',
    slot: 'unit armament',
    stat: 'attack',
    bonus: 7,
    gate: 20,
    only: 'U08',
  },
  { id: 'W11', name: 'Council seal', slot: 'regalia', stat: 'administration', bonus: 4, gate: 25 },
  { id: 'W12', name: 'Royal war drum', slot: 'banner', stat: 'morale', bonus: 4, gate: 23 },
].sort((a, b) => a.id.localeCompare(b.id))

export function checkKit(
  unit: (typeof troops)[number],
  item: (typeof gear)[number],
  level: number,
  cleared: number,
) {
  const issues: string[] = []
  if (item.only && item.only !== unit.id)
    issues.push(`Requires ${troops.find((u) => u.id === item.only)?.name} (${item.only}).`)
  if (item.id === 'W08') issues.push('The cannon belongs to an artillery crew and targets forts.')
  if (!catalog.recruits.some((u) => u.id === unit.id)) issues.push('This company is planned.')
  else if (unit.id !== 'U02' && unit.id !== 'U04')
    issues.push('Bayinnaung can only lead infantry or archers.')
  else if (unit.id === 'U04' && cleared < 10) issues.push('Archer command opens after B10.')
  if (item.gate > 13) issues.push('This item is planned.')
  else if (cleared < item.gate) issues.push(`Earn this item in ${battleId(item.gate - 1)}.`)
  if (cleared < 5) issues.push('Equipment opens after B05.')
  if (level === 2 && cleared < 9) issues.push('Level 2 requires the workshop after B09.')
  if (level === 3 && cleared < 13) issues.push('Level 3 requires Royal General after B13.')
  const bonus = issues.length ? 0 : Math.round(item.bonus * [1, 1.25, 1.5][level - 1])
  const base = (
    { attack: unit.stats[0], defense: unit.stats[1], morale: 80 } as Record<string, number>
  )[item.stat]
  return { issues, bonus, base }
}
