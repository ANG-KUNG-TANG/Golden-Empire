import data from '../../../../../../content/campaigns/companions.json'
import type { Field, Role } from '../../battle/roads/model'
export const { kings, chapters, characters, colors } = data
export type Line = keyof typeof kings
export const routes = {
  A: chapters.filter((m) => m.id.startsWith('A')),
  K: chapters.filter((m) => m.id.startsWith('K')),
}
export const skills = data.skills
  .filter(([id]) => !String(id).startsWith('S-B'))
  .map(([id, title, gate, base]) => ({
    id: String(id),
    title: String(title),
    gate: String(gate),
    base: Number(base),
  }))
export function unlocked(gate: string, id: string) {
  return !!gate && gate[0] === id[0] && gate <= id
}
export const roster = (id: string) =>
  data.units
    .filter(([, , ...gates]) => gates.some((g) => unlocked(g, id)))
    .map(([, role]) => role as Role)
export const gear = data.equipment.map(([id, name, , a, k, b]) => ({
  id: String(id),
  name: String(name),
  gate: String(a || k),
  base: Number(b),
}))
export const scaling = (base: number, tier: number) => Math.round(base * (1 + (tier - 1) / 4))
export function magnitude(id: string, tier = 1) {
  const n = skills.find((x) => x.id === id)
  return Math.min(20, scaling(n?.base ?? 0, tier))
}
export type Realm = {
  line: Line
  index: number
  log: { id: string; skipped: boolean; round: number; bonus: number; losses: number }[]
  xp: number
  level: number
  gold: number
  materials: number
  skillPoints: number
  training: number
  stats: number[]
  upgrades: Record<string, number>
  arts: Record<string, number>
  survived: Partial<Record<Role, number>>
  spear: boolean
  field?: Field
  court?: Council
}
export type Council = {
  round: number
  budget: number
  values: number[]
  built: number[]
  harvest: number
  discount: boolean
  used: string[]
  result: '' | 'Victory' | 'Defeat'
}
export const chapter = (s: Realm) => routes[s.line][s.index]
export const cleared = (s: Realm, id: string) => s.log.some((r) => r.id === id && !r.skipped)
export const workshop = (s: Realm) =>
  1 +
  (s.line === 'A' ? ['A03', 'A05', 'A06'] : ['K03', 'K04', 'K05', 'K06']).filter((id) =>
    cleared(s, id),
  ).length
export const rank = (s: Realm) =>
  ['Village captain', 'Commander', 'Royal general', 'Marshal', 'Sovereign'][workshop(s) - 1]
export const grade = (s: Realm, role: Role) => {
  const count = s.survived[role] ?? 0
  return count >= 4 && workshop(s) >= 3 ? 'Elite' : count >= 2 ? 'Veteran' : 'Recruit'
}
export const cost = [
  [80, 10],
  [160, 20],
  [280, 35],
  [450, 55],
]
export const earned = (s: Realm, g: string) =>
  !!g && s.line === g[0] && (cleared(s, g) || g.endsWith('01'))
export const availableSkills = (s: Realm) =>
  skills.filter((k) => unlocked(k.gate, chapter(s)?.id ?? `${s.line}99`))
export function bonus(s: Realm, id: string) {
  const item = gear.find((g) => g.id === id)
  return item && earned(s, item.gate) ? scaling(item.base, s.upgrades[id] ?? 1) : 0
}
