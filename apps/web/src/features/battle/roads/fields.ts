import { levels } from '../command/theater'
import {
  type Field,
  type Force,
  type Work,
  type Role,
  type Team,
  spawn,
  add,
  work,
  troop,
  chapters,
} from './model'
import { plan } from './strategy'

const names: Record<number, string[]> = {
  2: ['Ford'],
  3: ['Ferry town', 'Crossing'],
  4: ['West approach', 'King’s road', 'East approach'],
  5: ['Refuge'],
  6: ['Gatehouse'],
  8: ['Military quarter'],
  9: ['Palace', 'North hall', 'South hall'],
  11: ['Ava gate', 'Inner fort'],
  12: ['West pass', 'High pass'],
  15: ['Gatehouse'],
  17: ['Settlement'],
  19: ['Road depot', 'Royal depot'],
  20: ['Outer gate', 'Inner gate'],
  22: ['West camp', 'East camp'],
  23: ['Citadel'],
  26: ['West signal', 'River signal', 'East signal'],
  29: ['First beacon', 'Second beacon'],
  32: ['Granary', 'Upper granary'],
  33: ['Lookout', 'Ford'],
  35: ['North watch', 'South watch'],
  36: ['Wharf'],
  38: ['West bell', 'East bell'],
  39: ['Near camp', 'Far town'],
  40: ['Lookout', 'Ravine camp'],
  41: ['Lookout', 'River town'],
  42: ['Mine', 'Market town'],
  43: ['Pass', 'Staging camp'],
  44: ['West battery', 'East battery', 'Town'],
  45: ['Town', 'Home city'],
}
const budget = () => ({ gold: 60, wood: 0, energy: 0 })
export function openField(m: number, level = 1, token = false): Field {
  if (!chapters[m] || level < 1 || level > levels(m) || !Number.isInteger(level))
    throw Error('Unknown chapter or level')
  return deploy(m, level, token)
}

// Shared opening formation. Wide chapters add their own geography and goals.
export function deploy(m: number, level: number, token: boolean): Field {
  const first = m === 10 && level === 1
  const naval = [21, 23, 24, 25, 27, 28, 29, 30, 36, 39, 41, 44, 46, 48, 49, 51, 52].includes(m)
  const width = first ? 9 : 11 + Math.floor(level / 3) * 2,
    r = first ? 2 : level >= 4 ? 4 : 3
  const height = r * 2 + 1 + (naval ? 2 : 0),
    end = width - 1,
    river = (width - 1) / 2
  const at = (x: number, y = r) => y * width + x
  const home = at(0),
    target = first
      ? at(7, 1)
      : at(end - 1, (m === 17 ? 1 : level % 2 ? -1 : 1) * (1 + Number(level % 3 === 0)) + r)
  const defend = level === 2 || level === 5 || (m === 45 && level === levels(m))
  const s: Field = {
    wide: true,
    mission: m,
    level,
    width,
    height,
    terrain: Array(width * height).fill('Plain'),
    river: Array(height).fill(river),
    structures: [],
    units: [],
    nextId: 1,
    turn: 1,
    limit: first ? 9 : 10 + level + Number(naval) * 2,
    hold: defend,
    home,
    target,
    targets: [],
    commander: -1,
    funds: { You: budget(), Enemy: budget(), Ally: budget() },
    result: '',
    reason: '',
    log: [],
    rule: 'flags',
    need: 1,
    streak: 0,
    rounds: 1,
    delivered: 0,
    exit: -1,
    food: -1,
    cache: -1,
    papers: [],
    terms: false,
    rescued: [],
    intent: { at: home, strategy: '', turn: 1, route: 'Advance' },
    roads: [],
    ready: false,
    token,
    fence: -1,
    raised: 0,
    fallen: '',
    casualties: 0,
    breached: 0,
  }
  const line = (n: number, fn: (i: number) => number) => Array.from({ length: n }, (_, i) => fn(i))
  const ford = first ? 0 : (level + m) % 2
  s.roads = [
    line(width, (i) => at(i)),
    [
      ...line(r - ford, (i) => at(0, r - i)),
      ...line(width, (i) => at(i, ford)),
      ...line(r - ford, (i) => at(end, ford + i + 1)),
    ],
  ]
  const clear = new Set(s.roads.flat())
  for (let n = 0; n < s.terrain.length; n++) {
    const y = Math.floor(n / width),
      x = n % width
    const seed = (x * 47 + y * 67 + m * 17 + level * 23 + x * y * 13) % 31
    if (y > 2 * r) s.terrain[n] = 'Sea'
    else if (x === river)
      s.terrain[n] = [ford, r, ...(level >= 3 ? [r + 2] : [])].includes(y) ? 'Bridge' : 'River'
    else if (!clear.has(n) && !first)
      s.terrain[n] =
        seed < 4 ? 'Hill' : seed < 10 ? 'Forest' : seed === 12 && y === 2 * r ? 'Mountain' : 'Plain'
  }
  function site(n: number, name: string, side: Work['side'], kind: Work['kind'] = 'Town', hp = 80) {
    if (s.terrain[n] !== 'Bridge' && !(kind === 'Wall' && ['Sea', 'River'].includes(s.terrain[n])))
      s.terrain[n] = 'Plain'
    return add(s, n, name, side, kind, hp)
  }
  function unit(n: number, side: Team, role: Role, name?: string, guard = false, g = -1): Force {
    if (troop(s, n) || work(s, n)?.barrier) throw Error(`Occupied spawn ${m} ${level} ${n}`)
    if (!['Boat', 'Barge'].includes(role) && s.terrain[n] !== 'Bridge') s.terrain[n] = 'Plain'
    const u = spawn(s, side, role, n, name, g)
    u.protected = guard
    return u
  }
  const friend = (x: number, y: number, k: Role, name?: string, protect = false, g = -1) =>
    unit(at(x, y), 'You', k, name, protect, g)
  const foe = (x: number, y: number, k: Role) => unit(at(x, y), 'Enemy', k)
  for (const [n, side] of [
    [home, 'You'],
    [target, 'Enemy'],
  ] as const)
    Object.assign(site(n, side === 'You' ? 'Camp' : 'Barracks', side, 'Camp', 120), {
      income: 20,
      train: 'land',
    })
  const fence = at(2, r + 1),
    gate = at(river + 1)
  site(
    fence,
    m === 31 ? 'Courier gate' : m === 26 ? 'Signal fence' : m === 21 ? 'Quay fence' : 'Fence',
    'You',
    'Wall',
    30,
  )
  site(gate, 'Gate', 'Enemy', 'Wall', 80)
  if (!first) {
    site(gate + width, 'Wall', 'Enemy', 'Wall', 120)
    site(gate - width, m === 23 ? 'Wall' : 'Fence', 'Enemy', 'Wall', m === 23 ? 120 : 30)
    site(at(2, r + 2), 'Wall', 'You', 'Wall', 120)
    site(at(1, r + 2), 'Depot', 'You', 'Mine').income = 10
    if (level >= 3) site(at(end - 2, r + 2), 'Depot', 'Neutral', 'Mine').income = 10
  }
  s.commander = friend(2, r, 'Infantry', 'Bayinnaung', m === 10, 0).id
  friend(3, r, 'Breach team')
  friend(1, r + 1, 'Archers', 'Archers', false, 2)
  friend(2, r - 1, 'Guns', 'Guns', m === 37, 4)
  if (!first) {
    friend(1, r - 1, 'Riders')
    if (level >= 3) friend(1, r - 2, 'Elephant')
    if (level >= 4) friend(0, r + 1, 'Archers')
    if ([21, 25, 30].includes(m)) friend(4, 2 * r + 2, 'Boat')
    if (m === 36) friend(3, r + 2, 'Infantry')
    friend(3, r + 1, 'Spears', m === 11 ? 'Reserve company' : 'Spears', m === 11)
    foe(
      end - 2,
      r,
      [8, 9, 36, 37, 44].includes(m) ? 'Archers' : m === 11 ? 'Spears' : 'Infantry',
    ).general = 0
    if (level > 2 || defend) foe(end - 2, r - 2, level % 2 ? 'Archers' : 'Breach team')
    if (level >= 5) foe(end, r + 1, 'Infantry')
  }
  if (first || [1, 5, 7, 10, 14, 19, 31, 34, 37, 40, 43].includes(m))
    foe(
      2,
      r + 2 + (first ? 0 : 1),
      m === 1 ? 'Spears' : [5, 14, 34, 40].includes(m) ? 'Breach team' : 'Riders',
    )
  else foe(end - 2, r + 1, [3, 12, 17, 33, 42].includes(m) ? 'Riders' : 'Breach team')
  if (naval) {
    for (const [x, side] of [
      [0, 'You'],
      [end, 'Enemy'],
    ] as const)
      site(at(x, 2 * r), 'Dock', side, 'Dock').train = 'sea'
    friend(3, 2 * r + 2, 'Boat')
    foe(m === 29 ? river - 1 : end - 1, m === 29 ? 2 * r + 1 : 2 * r + 2, 'Boat').cargo = [
      29, 39, 44,
    ].includes(m)
      ? 1
      : 0
    site(at(river, 2 * r + 1), 'Boom', m === 24 ? 'Enemy' : 'You', 'Wall', 30)
    if (m === 23) foe(end - 2, 2 * r + 1, 'Boat')
    if (m === 30) foe(river + 1, 2 * r, 'Guns')
  }
  // The patrols can be reinforced from either end of the valley.
  if (m === 17) site(at(end - 1, r - 1), 'Hill camp', 'Enemy', 'Camp').train = 'land'
  if ([12, 32, 42].includes(m))
    site(at(river - 1, r), m === 42 ? 'Mine fence' : 'Supply fence', 'You', 'Wall', 30)
  let spots = [at(river - 1, r - 1), at(end - 2, r + 1), at(end - 1)]
  if ([4, 5, 26, 35].includes(m) || defend) spots = [at(1, r - 2), at(3, r + 1), at(3, r - 2)]
  else if ([29, 38].includes(m)) spots = [at(3, r - 2), at(river - 1, r + 1)]
  else if ([2, 3, 33].includes(m))
    spots = m === 2 ? [at(river, ford)] : [at(end - 2, r - 1), at(river, ford)]
  else if ([6, 8, 15, 17, 23].includes(m)) spots = [at(end - 2)]
  else if (m === 36) spots = [at(end - 2, 2 * r)]
  else if (m === 44) spots = [at(river - 1, 2 * r), at(end - 2, 2 * r), at(end - 1)]
  else if (m === 45) spots = [at(end - 2, r - 1), at(end - 1)]
  if (m === 26 && !defend) spots = [at(1, r - 2), at(river - 1, r - 1), at(end - 2, r + 1)]
  if (m === 45 && defend && level === levels(m)) spots = [home]
  const goals = names[m] ?? []
  for (const [i, n] of spots.slice(0, goals.length).entries()) {
    if (n === home) {
      const h = work(s, home) as Work
      h.name = 'Home city'
      h.kind = 'City'
      s.targets.push(n)
      continue
    }
    const friendly = defend || [4, 5, 35].includes(m) || ([22, 26, 39].includes(m) && !i)
    const label = goals[i]
    const kind = /Mine|depot|Granary/i.test(label)
      ? 'Mine'
      : /post|watch|signal|bell|beacon|lookout|battery/i.test(label)
        ? 'Tower'
        : /city|citadel|palace/i.test(label)
          ? 'City'
          : 'Town'
    const b = site(
      n,
      label,
      friendly ? 'You' : n % width < river || [29, 38].includes(m) ? 'Neutral' : 'Enemy',
      kind,
      100,
    )
    if (kind === 'Mine') b.income = 10
    s.targets.push(n)
  }
  s.need = Math.max(1, s.targets.length)
  if ([1, 7, 10, 14, 34, 20].includes(m)) {
    s.rule = 'escort'
    s.exit = at(end)
    s.need = m === 14 ? 2 : 1
    friend(1, r, m === 20 ? 'Envoy' : 'Cart', m === 20 ? 'Negotiators' : 'Supply cart', true)
    if (m === 14) friend(0, r - 2, 'Cart', 'Second load', true)
  }
  if ([10, 12, 19].includes(m)) {
    s.food = first ? 6 : s.limit - 2
    s.cache = at(3, r - 1)
  }
  if ([21, 25, 30].includes(m)) {
    s.rule = 'fleet'
    s.need = m === 21 ? 3 : 2
    s.exit = at(end, 2 * r + 1)
    for (let i = 0; i < (m === 25 ? 2 : 3); i++)
      friend(
        i + 1,
        2 * r + 1,
        'Barge',
        m === 21 ? 'Families' : m === 25 ? 'Rice barge' : 'Salt boat',
        m !== 30,
      )
  }
  if ([24, 28].includes(m)) {
    s.rule = 'land'
    s.need = m === 24 ? 1 : 2
    s.exit = at(end - 2, 2 * r)
    for (let i = 0; i < s.need; i++) friend(i + 1, 2 * r + 1, 'Boat', 'Transport', true).cargo = 1
  }
  if (m === 2) friend(river - 1, ford, 'Spears', 'Isolated ally', true)
  if (m === 4) {
    friend(0, r - 1, 'Spears', 'Tabinshwehti', true)
    s.need = 2
    s.limit = 6
    s.rule = 'hold'
  }
  if (m === 5) {
    s.rule = 'rally'
    s.limit = 5
  }
  if (m === 31) {
    s.rule = 'dispatch'
    s.papers = [at(3, r - 2), at(end - 2, ford)]
    s.exit = home
  }
  if (m === 6 || m === 15) {
    s.rule = 'terms'
    s.exit = at(end)
    site(s.exit, m === 6 ? 'Palace' : 'Hall', 'Enemy', 'City', 120).preserve = true
    if (m === 15) friend(1, r, 'Envoy', 'Envoy', true)
  }
  if ([8, 23, 36].includes(m)) {
    for (const y of [r - 2, r + 2])
      site(
        at(m === 36 ? 4 : river + 1, y),
        m === 36 ? 'Workshop' : 'Homes',
        m === 36 ? 'You' : 'Enemy',
        'Town',
        120,
      ).preserve = true
    if (m === 23) s.rule = 'siege'
  }
  if (m === 9 || m === 26) {
    s.rounds = 2
    if (m === 26) s.need = 2
  }
  if (m === 27 || m === 37) {
    s.rule = m === 37 ? 'guns' : 'pass'
    s.exit = at(end)
    s.need = m === 37 ? 1 : 3
  }
  if (m === 35) {
    s.rule = 'hold'
    s.limit = 6
  }
  if (m === 17) {
    s.rule = 'rescue'
    s.papers = [at(river - 1, ford), at(end - 1, 2 * r)]
  }
  if (m === 22) {
    s.rule = 'link'
    friend(0, r - 1, 'Infantry', 'Western ally', true)
    friend(3, r - 2, 'Riders', 'Eastern ally', true)
  }
  if (m === 29 || m === 38) s.limit = m === 29 ? 2 : 3
  if (m === 42) s.rule = 'treasury'
  if (!first && level >= 3) s.roads.push(line(width, (i) => at(i, r + 2)))
  if (defend) {
    s.rule = 'hold'
    s.limit = 5 + level
    s.rounds = 1
    s.food = -1
    s.cache = -1
    s.exit = -1
    s.papers = []
    if (!s.targets.length) s.targets = [home]
    s.need = s.targets.length
    if (!goals.length) {
      const h = work(s, home) as Work
      h.name =
        m === 31 ? 'Seal camp' : m === 37 ? 'Gun park' : naval ? 'Harbor camp' : 'Supply camp'
    }
  }
  s.hold = s.rule === 'hold' || s.rule === 'rally'
  for (const n of s.papers) s.terrain[n] = 'Plain'
  s.intent = plan(s)
  return s
}
