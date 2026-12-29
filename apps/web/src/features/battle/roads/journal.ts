import { frontBattles as battles, frontLevels as levels } from './atlas'
import { code } from '../command/theater'
import { previewAct } from '../../../persistence/preferences'
import type { Field } from './model'
import { openFront } from './fronts'
import { bonusEligible } from './objectives'

export type Ledger = { completed: string[]; earned: number[]; spent: number[] }
export const key = (m: number, l: number) => `${code(m)}-${l}`
const scope = () => `golden-empires.roads.v1.${previewAct() ?? 'main'}.`
export function readLedger(): Ledger {
  try {
    const data = JSON.parse(localStorage.getItem(`${scope()}ledger`) ?? 'null')
    if (data && ['completed', 'earned', 'spent'].every((k) => Array.isArray(data[k]))) return data
  } catch {}
  return { completed: [], earned: [], spent: [] }
}
export const available = (l: Ledger, m: number) => l.earned.includes(m) && !l.spent.includes(m)
export function record(l: Ledger, s: Field) {
  const a = structuredClone(l)
  if (s.fence >= 0 && !a.spent.includes(s.mission)) a.spent.push(s.mission)
  if (s.result === 'Victory') {
    const id = key(s.mission, s.level)
    if (!a.completed.includes(id)) a.completed.push(id)
    const next = battles[battles.indexOf(s.mission) + 1]
    if (next && bonusEligible(s) && !a.earned.includes(next)) a.earned.push(next)
  }
  return a
}
export function store(s: Field, l: Ledger) {
  try {
    localStorage.setItem(scope() + key(s.mission, s.level), JSON.stringify(s))
    localStorage.setItem(scope() + code(s.mission), String(s.level))
    localStorage.setItem(`${scope()}ledger`, JSON.stringify(l))
    return true
  } catch {
    return false
  }
}
export function load(m: number, l?: number) {
  const book = readLedger()
  try {
    const id = l ?? Number(localStorage.getItem(scope() + code(m)))
    if (Number.isInteger(id) && id >= 1 && id <= levels(m)) {
      const s: Field = JSON.parse(localStorage.getItem(scope() + key(m, id)) ?? 'null')
      if (
        s?.mission === m &&
        s.level === id &&
        s.terrain.length === s.width * s.height &&
        s.intent &&
        s.units &&
        s.structures &&
        s.funds
      ) {
        if (s.fence < 0) s.token = available(book, m)
        return s
      }
    }
  } catch {}
  return openFront(m, l ?? 1, available(book, m))
}
