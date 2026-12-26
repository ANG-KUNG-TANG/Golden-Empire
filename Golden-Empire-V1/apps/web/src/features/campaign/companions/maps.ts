import {
  type Realm,
  chapter,
  kings,
  bonus,
  grade,
  availableSkills,
  magnitude,
  roster,
  cleared,
  colors,
} from './registry'
import { type Role, type Goal, spawn, add, work } from '../../battle/roads/model'
import { openField } from '../../battle/roads/fields'
import { plan } from '../../battle/roads/strategy'
// Use the terrain generator alone. Starting units, objectives, command and
// training yards all belong to this era, including those on the opposing side.
const maps: Record<string, [number, number]> = {
  A02: [4, 2],
  A03: [3, 3],
  A04: [14, 4],
  K01: [1, 1],
  K02: [4, 2],
  K03: [12, 3],
  K04: [19, 4],
  K05: [20, 5],
  K06: [22, 6],
  K07: [43, 4],
}
export function muster(s: Realm) {
  const m = chapter(s),
    id = m.id,
    [terrain, level] = maps[id]
  const f = openField(terrain, level)
  const w = f.width,
    h = f.height,
    r = (h - 1) / 2,
    x = (w - 1) / 2
  const at = (i: number, j = r) => i + w * j
  const clear = (n: number) => {
    if (f.terrain[n] !== 'Bridge') f.terrain[n] = 'Plain'
    return n
  }
  const names = roster(id)
  const troops: Role[] = [
    ...names,
    ...(id === 'K05' || id === 'K06' ? ['Breach team' as const] : []),
  ]
  const palette = s.line === 'A' ? colors.Bagan : colors.Konbaung
  const elite = troops.filter((t) => grade(s, t) === 'Elite')
  const trained = troops.filter((t) => grade(s, t) !== 'Recruit')
  const powers = Object.fromEntries(
    availableSkills(s)
      .filter((t) => !['S-A1', 'S-A3'].includes(t.id))
      .map((t) => [t.id, magnitude(t.id, s.arts[t.id])]),
  )
  f.dynasty = {
    id,
    king: kings[s.line].name,
    palette,
    trained,
    elite,
    powers,
    used: {},
    discount: 0,
    defense: 0,
    sluices: 0,
    kingOut: false,
    morale: bonus(s, 'W09'),
    attack: s.stats[1] - kings[s.line].attributes[1] + (s.spear ? 0 : bonus(s, 'W01')),
    guard:
      s.stats[2] - kings[s.line].attributes[2] + bonus(s, 'W03') + (s.spear ? bonus(s, 'W02') : 0),
    matchlock: id === 'K04' ? 6 : bonus(s, 'W07'),
    cannon: id === 'K05' ? 7 : bonus(s, 'W08'),
    drill: cleared(s, 'K03'),
  }
  Object.assign(f, {
    structures: [],
    units: [],
    turn: 1,
    limit: m.limit,
    log: [],
    nextId: 1,
    targets: [],
    need: 1,
    rounds: id === 'K03' || id === 'K04' ? 2 : 1,
    rule: m.mode as Goal,
    hold: ['hold', 'rally'].includes(m.mode),
    papers: [],
    rescued: [],
    losses: 0,
    food: -1,
    cache: -1,
    exit: -1,
    token: false,
    delivered: 0,
    breached: 0,
    terms: false,
  })
  f.funds.You.gold = 85 + (cleared(s, 'K04') ? 15 : 0)
  f.funds.Enemy.gold = id === 'K07' ? 65 : 35
  const entry = at(0),
    fort = at(w - 1)
  f.home = entry
  f.target = fort
  const home = add(f, clear(entry), kings[s.line].seat, 'You', 'City', 150)
  const enemy = add(f, clear(fort), 'Garrison', 'Enemy', 'Camp', 120)
  if (id !== 'K01' && id !== 'K07')
    Object.assign(home, { income: 25, train: 'land', roster: troops })
  Object.assign(enemy, { income: id === 'K07' ? 40 : 17, train: 'land', roster: troops })
  if (id === 'K01') home.name = 'Refuge'
  if (id === 'K02') home.name = 'Council hall'
  if (id === 'K07') {
    home.name = 'West pass'
    enemy.name = 'Pursuit camp'
  }
  function mark(n: number, name: string, side: 'You' | 'Enemy' | 'Neutral', protect = false) {
    const b = work(f, n) ?? add(f, clear(n), name, side, 'Town', 100)
    b.preserve = protect
    f.targets.push(n)
  }
  const posts: Record<string, () => void> = {
    A02() {
      mark(at(3, 1), 'Weir', 'You')
      mark(at(2, h - 2), 'Granary', 'You')
    },
    A03() {
      mark(at(x - 1, 1), 'North ferry', 'Neutral')
      mark(at(w - 3, r + 1), 'River town', 'Enemy')
    },
    A04() {
      mark(at(3, r - 2), 'Sanctuary', 'You', true)
      mark(at(w - 4, r + 2), 'Meeting hall', 'Neutral')
    },
    K01() {
      mark(entry, 'Refuge', 'You', true)
      f.papers = [clear(at(4, 0)), clear(at(4, h - 1))]
    },
    K02() {
      mark(entry, 'Council hall', 'You')
      mark(at(3, r + 1), 'Stockade', 'You')
    },
    K03() {
      mark(at(3, h - 2), 'Supply depot', 'Neutral')
      mark(at(w - 3, r - 1), 'Ava', 'Enemy')
    },
    K04() {
      mark(at(3, r + 2), 'Riverside quarter', 'You', true)
      mark(at(w - 3, r - 2), 'Dagon', 'Enemy')
    },
    K05() {
      mark(at(w - 3), 'Syriam', 'Enemy')
    },
    K06() {
      mark(at(x - 1, r - 2), 'Market', 'Neutral')
      mark(at(w - 3, r + 1), 'Pegu', 'Enemy')
    },
    K07() {
      f.exit = entry
      f.need = 3
    },
  }
  posts[id]()
  if (f.targets.length) f.need = f.targets.length
  for (const offset of id === 'K05' ? [-2, -1, 0, 1, 2] : id === 'K06' ? [-1, 0, 1] : [0]) {
    const n = at(x + 1, r + offset)
    if (!work(f, n) && !f.hold && id !== 'K07' && id !== 'K01')
      add(f, clear(n), offset ? 'Wall' : 'Gate', 'Enemy', 'Wall', id === 'K05' ? 85 : 45)
  }
  if (f.hold || id === 'K01') add(f, clear(at(4, r - 1)), 'Palisade', 'You', 'Wall', 65)
  if (!work(f, at(1, h - 2))) add(f, clear(at(1, h - 2)), 'Stores', 'You', 'Mine').income = 10
  const put = (a: number, b: number, role: Role, foe = false) =>
    spawn(f, foe ? 'Enemy' : 'You', role, clear(at(a, b)))
  const king = put(id === 'K07' ? x + 2 : 2, r, id === 'K01' ? 'Militia' : 'Infantry')
  king.name = kings[s.line].name
  king.general = 0
  king.protected = true
  f.commander = king.id
  if (id === 'K07') {
    put(x + 1, 1, 'Riders')
    put(x + 1, r + 2, 'Infantry')
    put(x + 1, r - 1, 'Archers')
    put(x + 3, r + 1, 'Matchlocks')
    put(x + 2, 1, 'Spears')
  } else {
    put(1, r + 1, id === 'K01' ? 'Militia' : 'Spears')
    put(1, r - 1, names.includes('Archers') ? 'Archers' : id === 'K01' ? 'Militia' : 'Infantry')
    put(3, r, names.includes('Riders') ? 'Riders' : id === 'K01' ? 'Militia' : 'Infantry')
    if (names.includes('Archers')) put(2, r - 2, 'Archers')
    if (names.includes('Matchlocks')) put(2, r + 1, 'Matchlocks')
    if (names.includes('Guns')) put(1, r, 'Guns')
    if (id === 'A03' || id === 'K06') put(0, r - 1, 'Elephant')
  }
  put(
    w - 2,
    r - 1,
    names.includes('Archers') ? 'Archers' : id === 'K01' ? 'Militia' : 'Infantry',
    true,
  )
  put(w - 2, r + 1, names.includes('Riders') ? 'Riders' : id === 'K01' ? 'Militia' : 'Spears', true)
  if (id === 'K07' || id === 'K06' || id === 'K05') put(w - 2, r, 'Matchlocks', true)
  if (f.hold || id === 'K01') put(x + 1, r, id === 'K01' ? 'Militia' : 'Spears', true)
  f.intent = plan(f)
  return f
}
