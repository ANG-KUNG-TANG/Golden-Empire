import { type Council, type Realm, chapter, magnitude } from './registry'
export const measures = ['Food', 'Stability', 'Support']
export const plans = [
  { name: 'Irrigate terraces', price: 40, gains: [16, 4, 2] },
  { name: 'Endow a school', price: 45, gains: [-5, 16, 8] },
  { name: 'Hold an audience', price: 20, gains: [-6, 3, 18] },
  { name: 'Open village stores', price: 10, gains: [-15, 12, 12] },
  { name: 'Collect the levy', price: -25, gains: [8, -12, -9] },
]
export function council(s: Realm): Council {
  const n = s.index
  return {
    round: 1,
    budget: n === 0 ? 55 : n === 4 ? 95 : 110,
    values: n === 0 ? [32, 40, 31] : n === 4 ? [22, 41, 33] : [30, 45, 34],
    built: [],
    harvest: 0,
    discount: false,
    used: [],
    result: '',
  }
}
export const price = (s: Realm, c: Council, i: number) => {
  const p = plans[i].price
  return c.discount && i < 2 ? Math.round(p * (1 - magnitude('S-A3', s.arts['S-A3']) / 100)) : p
}
export function harvest(s: Realm, c: Council) {
  const base = 10 + (s.index >= 4 ? 5 : 0) + s.stats[4] - 98
  return Math.round(base * (c.harvest ? 1 + magnitude('S-A1', s.arts['S-A1']) / 100 : 1))
}
export function vote(s: Realm, c: Council, i: number) {
  const m = chapter(s)
  if (!Number.isInteger(i) || !plans[i] || c.result || price(s, c, i) > c.budget || !m.targets)
    return false
  const v = c.values.map((value, k) => value + plans[i].gains[k])
  if (v.some((x) => x < 0)) return false
  c.budget -= price(s, c, i)
  if (i < 2) c.discount = false
  v[0] += harvest(s, c)
  c.harvest = Math.max(0, c.harvest - 1)
  c.built.push(i)
  c.values = v.map((x) => Math.min(100, x))
  const developed =
    m.id === 'A05'
      ? c.built.includes(1)
      : m.id === 'A06'
        ? c.built.filter((x) => x < 2).length >= 2
        : true
  if (developed && m.targets.every((x, k) => c.values[k] >= x)) c.result = 'Victory'
  else if (c.round >= m.limit) c.result = 'Defeat'
  else c.round++
  return true
}
