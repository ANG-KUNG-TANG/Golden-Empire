import { acts, actOf, era, extra, fieldType } from './chronicle'
import boards from '../../../../../../content/campaigns/B01-board.json'
import rivers from '../../../../../../content/campaigns/rivers.json'

export type Side = 'You' | 'Ally' | 'Enemy'
export type Ground = 'Plain' | 'Hill' | 'Mountain' | 'Forest' | 'River' | 'Sea' | 'Bridge'
export type Site = 'City' | 'Town' | 'Camp' | 'Fort' | 'Tower' | 'Wall' | 'Mine' | 'Timber' | 'Dock'
export const sites: Site[] = [
  'City',
  'Town',
  'Camp',
  'Fort',
  'Tower',
  'Wall',
  'Mine',
  'Timber',
  'Dock',
]
export type Structure = { at: number; kind: Site; side: Side | 'Neutral'; hp: number; max: number }
export type Company = {
  id: number
  side: Side
  at: number
  slots: { kind: number; hp: number; xp: number }[]
  general: number
  spent: number
  fired: boolean
  cool: number
  boost: boolean
}
export type Army = { gold: number; wood: number; energy: number }
export type Theater = {
  adaptive?: boolean
  regional?: boolean
  wide: boolean
  mission: number
  level: number
  width: number
  height: number
  terrain: Ground[]
  river: number[]
  structures: Structure[]
  units: Company[]
  nextId: number
  turn: number
  limit: number
  hold: boolean
  home: number
  target: number
  targets: number[]
  commander: number
  funds: Record<Side, Army>
  result: '' | 'Victory' | 'Defeat'
  reason: string
  log: string[]
}
export const generals = [
  {
    name: 'Min Htet',
    role: 'Vanguard',
    trait: 'Infantry and spears +20% attack',
    skill: 'Breakthrough',
    effect: '+35% attack this turn',
    kinds: [0, 1],
  },
  {
    name: 'U Thura',
    role: 'Quartermaster',
    trait: '+10 gold and +5 wood each dawn',
    skill: 'Resupply',
    effect: 'Heal each slot by 30 HP',
    kinds: [],
  },
  {
    name: 'Mya Hnin',
    role: 'Bow captain',
    trait: 'Archers and gunners +20% attack',
    skill: 'High ground',
    effect: '+1 range this turn',
    kinds: [2, 5],
  },
  {
    name: 'Nga Lin',
    role: 'River admiral',
    trait: 'Warships +20% attack',
    skill: 'Full sail',
    effect: '+3 movement this turn',
    kinds: [7],
  },
  {
    name: 'Bo Kyaw',
    role: 'Siege master',
    trait: 'Cannon +20% attack',
    skill: 'Breach',
    effect: 'Double structure damage this turn',
    kinds: [6],
  },
  {
    name: 'Yadanar',
    role: 'Horse captain',
    trait: 'Cavalry and elephants +20% attack',
    skill: 'Flank',
    effect: '+2 move and +20% attack this turn',
    kinds: [3, 4],
  },
]
export const arms = [
  {
    name: 'Swordsmen',
    power: 46,
    armor: 17,
    move: 3,
    range: 1,
    gold: 40,
    wood: 0,
    beats: [1, 2],
    note: 'Shielded assault infantry. Close with archers and break pike lines.',
  },
  {
    name: 'Spearmen',
    power: 42,
    armor: 21,
    move: 3,
    range: 1,
    gold: 35,
    wood: 10,
    beats: [3, 4],
    note: 'Brace at crossings. Long spears stop cavalry and elephants.',
  },
  {
    name: 'Archers',
    power: 35,
    armor: 5,
    move: 3,
    range: 3,
    gold: 45,
    wood: 15,
    beats: [1, 5],
    note: 'Fire from behind a shield line to avoid melee retaliation.',
  },
  {
    name: 'Cavalry',
    power: 54,
    armor: 12,
    move: 5,
    range: 1,
    gold: 65,
    wood: 5,
    beats: [2, 5, 6],
    note: 'Ride around the flank to break exposed missile companies.',
  },
  {
    name: 'Elephants',
    power: 69,
    armor: 28,
    move: 2,
    range: 1,
    gold: 85,
    wood: 15,
    beats: [0, 3],
    note: 'Crush infantry and horsemen. Avoid spears. Strong against gates.',
  },
  {
    name: 'Matchlocks',
    power: 49,
    armor: 6,
    move: 2,
    range: 3,
    gold: 60,
    wood: 15,
    beats: [0, 4],
    note: 'Armor piercing volleys. Available on the southern campaign from B19.',
  },
  {
    name: 'Cannon',
    power: 47,
    armor: 5,
    move: 2,
    range: 4,
    gold: 80,
    wood: 30,
    beats: [1],
    note: 'Double structure damage. Shell a tower from beyond its reach from B20.',
  },
  {
    name: 'Warships',
    power: 52,
    armor: 14,
    move: 5,
    range: 3,
    gold: 70,
    wood: 35,
    beats: [4, 6],
    note: 'Launch at a dock. Navigate rivers, bridges and sea. Bombard the shore.',
  },
]
export const available = (m: number, k: number) =>
  k >= 0 && k < arms.length && Number.isInteger(k) && era(m) >= [1, 1, 1, 1, 3, 19, 20, 1][k]
export const water = (g: Ground) => g === 'River' || g === 'Sea'
export const isHub = (k: Site) => ['City', 'Camp', 'Town'].includes(k)
export const defensive = (k: Site) => ['Tower', 'Fort', 'Wall', 'City'].includes(k)
export const siteMax = (k: Site) => [140, 80, 65, 105, 75, 85, 45, 45, 60][sites.indexOf(k)]
export const radius = (k: Site) => (k === 'Tower' ? 3 : k === 'Fort' || k === 'City' ? 2 : 0)
export const title = (m: number) => extra[m] ?? boards[m - 1].title
export const code = (m: number) => `B${String(m).padStart(2, '0')}`
export const levels = (m: number) => (actOf(m) < 0 ? 0 : era(m) <= 8 ? 5 : era(m) <= 17 ? 6 : 7)
export const battles = acts.flatMap((a) => a.ids)
export const missions: Record<number, [keyof typeof rivers | 'Mekong', number, string, string]> = {
  39: [
    'Mekong',
    17.9,
    'River stores',
    'The baggage train is two days behind. Secure the near-bank camp and the town across the water so the carriers can cross.',
  ],
  40: [
    'Mekong',
    18.2,
    'Ravine watch',
    'A drummer on the ridge has heard a second column. Cover the city on defense and retake the signal post and camp on the counterattack.',
  ],
  41: [
    'Mekong',
    18.0,
    'Silent ferry',
    'The ferrymen have scattered. Recover the river town and its guard post before the garrison runs out of food.',
  ],
  42: [
    'Sittong',
    18.78,
    'Rice market',
    'The council has promised to pay the porters. Keep 125 gold in reserve while securing the mine and the market town.',
  ],
  43: [
    'Ayeyarwady',
    19.02,
    'Western pass',
    'The expedition has stalled. Silence the heights and open the camp for the returning column. No territory is annexed.',
  ],
  44: [
    'Irrawaddy Delta',
    16.43,
    'Tidal refuge',
    'The last transports are still at sea. Protect the evacuation on hold levels and take the shore batteries and town on the others.',
  ],
  45: [
    'Sittong',
    17.36,
    'Palace road',
    'The succession orders travel under seal. Reopen the road to court and keep the city standing through the final assault.',
  ],
  29: [
    'Sittong',
    18.62,
    'Reed ford',
    'Scouts have marked a crossing in the reeds. Send riders ahead while the archers cover the ford.',
  ],
  30: [
    'Irrawaddy Delta',
    16.54,
    'Salt quay',
    'The salt barges have missed the tide. Keep the quay standing while the crews unload.',
  ],
  31: [
    'Sittong',
    18.13,
    'Courier road',
    'Two riders carry rival orders. Hold the city until the royal seal arrives.',
  ],
  32: [
    'Ayeyarwady',
    18.78,
    'Rice stores',
    'The garrison has sealed the grain stores. Draw its guards to the bridge and breach the outer wall.',
  ],
  33: [
    'Mytinge',
    21.83,
    'Mist crossing',
    'A drumbeat carries across the water. Keep the column close until you find the enemy tower.',
  ],
  34: [
    'Chindwin',
    22.39,
    'Copper pass',
    'The miners have fled down the pass. Defend the road behind them against mounted raiders.',
  ],
  35: [
    'Salween',
    18.55,
    'Bamboo ridge',
    'Signal fires flank the high road. Hold the foothill settlement while the guides return.',
  ],
  36: [
    'Ping',
    18.49,
    'River wharf',
    'The enemy has chained the landing. Clear the river with warships and send troops around the palisade.',
  ],
  37: [
    'Chao Phraya',
    15.12,
    'Causeway',
    'The road narrows between flooded fields. Use matchlocks to cover the advance on the gate.',
  ],
  38: [
    'Chao Phraya',
    14.49,
    'Bell tower',
    'The bells call the reserve to the ramparts. Protect your cannon until it can open a breach.',
  ],
  24: [
    'Irrawaddy Delta',
    16.81,
    'Pegu approaches',
    'The tide is turning. Clear the landing and cover your infantry with a broadside from the river.',
  ],
  25: [
    'Chindwin',
    22.06,
    'Convoy crossing',
    'The convoy is strung out between two fords. Hold the city until the stragglers come in.',
  ],
  26: [
    'Ayeyarwady',
    21.9,
    'Ava curtain wall',
    'The sentries guard a chain of gates. Strike a single section and pour through the breach before dawn.',
  ],
  27: [
    'Salween',
    18.9,
    'Salween narrows',
    'A ridge cuts the road in two. Send a fast detachment around the southern approach.',
  ],
  28: [
    'Ping',
    18.62,
    'Ping landing',
    'The river pilots have marked a landing. Use the flotilla to screen the first companies ashore.',
  ],
  1: [
    'Sittong',
    18.88,
    'Toungoo',
    'A grain caravan waits on the east bank. Open a road through the gate before its escort runs out of food.',
  ],
  2: [
    'Sittong',
    19.1,
    'The twin banks',
    'Two companies have been separated by the monsoon. Secure the bridge where their banners can meet.',
  ],
  3: [
    'Irrawaddy Delta',
    16.7,
    'Delta road',
    'The tide is turning. Sail past the palisades and force the southern garrison inland.',
  ],
  4: [
    'Sittong',
    18.42,
    'Royal crossing',
    'The royal escort is exposed. Turn a narrow crossing into a shield for the king.',
  ],
  5: [
    'Sittong',
    18.3,
    'The refuge',
    'The crown has fallen. Keep the gates standing while the last households arrive.',
  ],
  6: [
    'Sittong',
    18.96,
    'Toungoo',
    'Return to the city of your youth. Open a road to the eastern court for the envoys.',
  ],
  7: [
    'Ayeyarwady',
    18.82,
    'Prome',
    'Grain barges are delayed at Prome. Secure the timber landing and reopen the river.',
  ],
  8: [
    'Irrawaddy Delta',
    17.42,
    'Hanthawaddy',
    'Pegu’s markets need safe roads. Break the outer defenses before marching on the capital.',
  ],
  9: [
    'Sittong',
    17.71,
    'The royal road',
    'The council will ride at dusk. Hold the royal road and restore the chain of messengers.',
  ],
  10: [
    'Chindwin',
    22.27,
    'Northern frontier',
    'A caravan has reached the Chindwin. Seize the river gate so its wagons can reach Ava.',
  ],
  11: [
    'Ayeyarwady',
    21.86,
    'Ava',
    'The old capital commands the river. Clear the watchtowers and take the walls from two sides.',
  ],
  12: [
    'Mytinge',
    21.62,
    'Shan passes',
    'Mountain lords guard the passes. Split the column and outflank the stone gate.',
  ],
  14: [
    'Salween',
    19.02,
    'Eastern pass',
    'A broken bridge has closed the eastern road. Take the other crossing before reinforcements arrive.',
  ],
  15: [
    'Ping',
    18.77,
    'Chiang Mai',
    'Cross the Ping and reach the outer gate. Keep the northern road open for a parley.',
  ],
  17: [
    'Salween',
    18.34,
    'Border villages',
    'Scouts report raiders on both banks. Stand with the village levies until relief arrives.',
  ],
  19: [
    'Chao Phraya',
    15.12,
    'River road',
    'The army needs two ports to feed its advance. Push downstream before the stores run dry.',
  ],
  20: [
    'Chao Phraya',
    14.44,
    'Outer gate',
    'Disarm the batteries and secure a route for the embassy. The court will remain in place.',
  ],
  21: [
    'Chao Phraya',
    14.63,
    'The ferry',
    'The agreement has broken. Hold the ferry long enough for the families to cross.',
  ],
  22: [
    'Chao Phraya',
    14.92,
    'Allied camp',
    'The allied banners are under pressure. Keep the road open and drive back the second wave.',
  ],
  23: [
    'Chao Phraya',
    14.35,
    'Ayutthaya',
    'Break the outer ring of defenses and seize the capital. The landing and the eastern gate are both at stake.',
  ],
}
export const stages = [
  'First landing',
  'Hold the ford',
  'The timber road',
  'High ground',
  'The outer ring',
  'The second tide',
  'Last stronghold',
]
export const chapter = (s: Theater) =>
  s.level === levels(s.mission) ? 'The final line' : stages[s.level - 1]
export const location = (s: Theater, i: number) =>
  String.fromCharCode(65 + (i % s.width)) + (1 + Math.floor(i / s.width))
export const neighbors = (s: Theater, i: number) => {
  const x = i % s.width,
    y = Math.floor(i / s.width),
    d = y % 2
  return [
    [x - 1, y],
    [x + 1, y],
    [x - 1 + d, y - 1],
    [x + d, y - 1],
    [x - 1 + d, y + 1],
    [x + d, y + 1],
  ]
    .filter(([q, r]) => q >= 0 && q < s.width && r >= 0 && r < s.height)
    .map(([q, r]) => r * s.width + q)
}
export function distance(s: Theater, i: number, j: number) {
  const a = Math.floor(i / s.width),
    b = Math.floor(j / s.width)
  const dx = (i % s.width) - (j % s.width) - Math.floor(a / 2) + Math.floor(b / 2)
  return Math.max(Math.abs(dx), Math.abs(a - b), Math.abs(dx + a - b))
}
export const at = (s: Theater, i: number) => s.units.find((u) => u.at === i)
export const site = (s: Theater, i: number) => s.structures.find((b) => b.at === i)
export const opposed = (a: Side, b: Structure['side']) =>
  b !== 'Neutral' && (a === 'Enemy') !== (b === 'Enemy')
export function spawn(s: Theater, side: Side, pos: number, kinds: number[], general = -1) {
  const u: Company = {
    id: s.nextId++,
    at: pos,
    side,
    slots: kinds.map((kind) => ({ kind, hp: 100, xp: 0 })),
    general,
    spent: 0,
    fired: false,
    cool: 0,
    boost: false,
  }
  s.units.push(u)
  return u
}
// Resample a local stretch of a real river, keeping each pair of bridge approaches reachable.
function watercourse(m: number, l: number, h: number, w: number) {
  const [basin, lat] = missions[m]
  // Illustrative bends for the three eastern scenarios, not surveyed coordinates.
  if (basin === 'Mekong') {
    const phase = (m - 39) * 1.7 + l * 0.4
    const line: number[] = []
    for (let y = 0; y < h; y++) {
      const prev = line.at(-1) ?? Math.floor(w / 2)
      const aim = Math.round(w / 2 + 2.3 * Math.sin(phase + y * 0.49) - 0.5 * (y % 2))
      line.push(Math.min(prev + 1 - (y % 2), Math.max(prev - (y % 2), aim)))
    }
    return line
  }
  const points = rivers[basin]
  const k = points.reduce(
    (j, p, i) => (Math.abs(p[1] - lat) < Math.abs(points[j][1] - lat) ? i : j),
    0,
  )
  const length = h * 3
  const start = Math.max(
    0,
    Math.min(points.length - length - 1, k - Math.floor(length / 2) + l * 3 - 8),
  )
  const xs = Array.from({ length: h }, (_, y) => points[start + y * 3][0])
  const span = Math.max(...xs) - Math.min(...xs) || 1,
    mid = (Math.max(...xs) + Math.min(...xs)) / 2
  const line: number[] = []
  for (let y = 0; y < h; y++) {
    const prev = line[y - 1] ?? Math.floor(w / 2)
    const ideal = Math.round(w / 2 - 0.25 + (xs[y] - mid) * Math.min(4, w - 9) - (y % 2) * 0.5)
    const aimed = Math.round(
      w / 2 -
        0.25 +
        (ideal - (w / 2 - 0.25)) * 0.35 +
        ((xs[y] - mid) / span) * Math.min(4, w - 9) * 0.77 -
        (y % 2) * 0.5,
    )
    line.push(Math.min(w - 5, prev + 1 - (y % 2), Math.max(4, prev - (y % 2), aimed)))
  }
  return line
}
export function makeField(
  m: number,
  l: number,
  classic = false,
  edition: 'wide' | 'regional' | 'adaptive' = 'adaptive',
): Theater {
  if (!levels(m) || l < 1 || l > levels(m) || !Number.isInteger(l))
    throw Error('Unknown battle level')
  if (!classic || m > 23) {
    const field = wideField(m, l, edition !== 'wide' && actOf(m) < 4)
    field.adaptive = (!classic && edition === 'adaptive') || actOf(m) === 5
    return field
  }
  const w = 10 + l + Math.floor(m / 10),
    h = 7 + 2 * Math.floor((l - 1) / 3),
    r = Math.floor(h / 2),
    mid = r * w
  const river = watercourse(m, l, h, w)
  const hold =
    l === 2 ||
    (l === 4 && m % 2 === 0) ||
    ([4, 5, 17, 21, 22].includes(m) && (l === 1 || l === levels(m)))
  const army = () => ({ gold: 155 + l * 10, wood: 95, energy: 8 + Math.floor(l / 2) })
  const s: Theater = {
    wide: false,
    mission: m,
    level: l,
    width: w,
    height: h,
    terrain: Array(w * h).fill('Plain'),
    river,
    structures: [],
    units: [],
    nextId: 1,
    turn: 1,
    limit: hold ? 5 + Math.ceil(l / 2) + Math.floor(m / 12) : 9 + l + Math.floor(m / 8),
    hold,
    home: mid + 1,
    target: mid + w - 2,
    targets: [],
    commander: 0,
    funds: { You: army(), Enemy: army(), Ally: army() },
    result: '',
    reason: '',
    log: [],
  }
  const sea = [3, 8, 19, 23].includes(m)
  const seed = m * 137 + l * 199
  const rnd = (n: number) => {
    const x = Math.sin(n * 873 + seed) * 10007
    return x - Math.floor(x)
  }
  const alt = (m + l) % 2 ? r - 2 : r + 2
  for (let i = 0; i < w * h; i++) {
    const y = Math.floor(i / w),
      x = i % w,
      d = rnd(i),
      edge = y === 0 || y === h - 1
    if (sea && y === h - 1) s.terrain[i] = 'Sea'
    else if (x === river[y]) s.terrain[i] = y === r || y === alt ? 'Bridge' : 'River'
    else if (y !== r && y !== alt && d < (edge ? 0.63 : 0.095) && x !== 1 && x !== w - 2)
      s.terrain[i] = 'Mountain'
    else if (d > 0.82) s.terrain[i] = 'Forest'
    else if (d > 0.68) s.terrain[i] = 'Hill'
  }
  const add = (x: number, y: number, kind: Site, side: Structure['side']) => {
    const pos = x + w * y
    if (site(s, pos) || water(s.terrain[pos]) || s.terrain[pos] === 'Bridge')
      throw Error(`Bad structure placement ${m}/${l} ${pos}`)
    const max = siteMax(kind)
    s.structures.push({ at: pos, side, kind, hp: max, max })
    s.terrain[pos] = 'Plain'
    return pos
  }
  add(1, r, 'City', 'You')
  add(w - 2, r, 'City', 'Enemy')
  add(1, 1, 'Mine', 'You')
  add(1, h - 2, 'Timber', 'You')
  add(river[r - 1] - 1, r - 1, 'Dock', 'You')
  add(river[r - 1] + 1, r - 1, l >= 4 ? 'Fort' : 'Tower', 'Enemy')
  add(w - 2, 1, 'Mine', 'Enemy')
  add(w - 2, h - 2, 'Timber', 'Enemy')
  const town = add(river[r + 2] + 1, r + 2, 'Town', l >= 3 ? 'Enemy' : 'Neutral')
  add(river[r + 1] - 1, r + 1, 'Camp', 'Neutral')
  if (l >= 2) add(river[1] - 1, 1, 'Mine', 'Neutral')
  if (l >= 3) add(w - 3, r, 'Wall', 'Enemy')
  if (l >= 4) add(river[0] + 1, 0, 'Tower', 'Enemy')
  if (l >= 5) add(river[r + 1] + 1, r + 1, 'Camp', 'Enemy')
  s.targets = l >= 4 ? [town, s.target] : [s.target]
  function place(x: number, y: number, side: Side, kinds: number[], leader = -1) {
    let pos = x + y * w
    if (site(s, pos) || at(s, pos) || water(s.terrain[pos]) || s.terrain[pos] === 'Bridge') {
      const candidate = s.terrain
        .map((_, i) => i)
        .filter(
          (i) => !at(s, i) && !site(s, i) && !water(s.terrain[i]) && s.terrain[i] !== 'Bridge',
        )
        .sort((a, b) => distance(s, a, pos) - distance(s, b, pos))[0]
      pos = candidate
    }
    s.terrain[pos] = 'Plain'
    return spawn(s, side, pos, kinds, leader)
  }
  place(2, r, 'You', [0, 2], 0)
  place(2, r + 1, 'You', [3])
  if (l >= 2) place(2, r - 1, 'You', [1, 2])
  place(2, r + 2, 'Ally', [1])
  s.commander = place(w - 2, r - 1, 'Enemy', l >= 4 ? [0, 1, 2] : [0, 2], 1).id
  place(w - 3, r + 1, 'Enemy', [m >= 19 ? 5 : 1])
  if (l >= 2) place(w - 4, r, 'Enemy', [3])
  if (l >= 3) place(w - 3, 1, 'Enemy', [m >= 20 ? 6 : 2, 0])
  if (l >= 5) place(w - 4, r - 2, 'Enemy', [4, 1])
  // Three crossings start with cavalry already on the west bank.
  if (l === 2 && [7, 11, 21].includes(m)) place(3, r, 'Enemy', [3, 0])
  const float = (y: number) => river[y] + w * y
  spawn(s, 'You', float(r - 1), [7])
  spawn(s, 'Enemy', float(r + 1), [7])
  s.log.push(`${missions[m][2]} · ${chapter(s)}`)
  return s
}

// The relief routes share a measured river centreline. Protect the two roads
// and avoid placing buildings over navigable water, regardless of the bend.
function wideField(m: number, l: number, regional: boolean): Theater {
  // Only fresh battles use the new geography. Previous journals must keep their original coordinates.
  const frontier = actOf(m) === 5
  const province = regional ? actOf(m) : -1
  const delta = province === 1,
    highlands = province === 3
  const slope = (m + l) % 2 === 0 ? 1 : -1
  const region = fieldType(m)
  const sea = region === 'Estuary' || (delta && [7, 9].includes(m))
  const ridge = region === 'Mountain pass'
  const capital = region === 'Walled capital'
  const e = era(m)
  const w = 15 + l + (m % 3) + Number(l >= 5) * 2 + Number(capital)
  const h =
    9 + 2 * Math.floor((l - 1) / 3) + Number(sea) * 2 + Number(highlands || (frontier && ridge)) * 2
  const r = Math.floor((h - 1 - (sea ? 2 : 0)) / 2)
  const river = watercourse(m, l, h, w).map((x) =>
    Math.max(6, Math.min(w - 8, x + ((m + l) % 3) - 1)),
  )
  const hold =
    l === 2 ||
    (l === 4 && m % 2 === 0) ||
    (frontier && (([40, 44].includes(m) && [1, 5, 7].includes(l)) || (m === 45 && l === 7))) ||
    ([4, 5, 17, 21, 22, 25, 30, 31, 34, 35].includes(m) && (l === 1 || l === levels(m)))
  const army = () => ({ gold: 190 + l * 10, wood: 115, energy: 9 + Math.floor(l / 2) })
  const pos = (x: number, y: number) => x + y * w
  const road = r + slope * (highlands ? 3 : 2)
  const west = regional && !hold && m !== 10 ? r + (delta ? 2 : 1) * slope : r
  const east = regional ? r - slope * (highlands || province === 0 ? 2 : 1) : r
  const bank = h - 1 - (sea ? 2 : 0)
  const s: Theater = {
    regional,
    wide: true,
    mission: m,
    level: l,
    width: w,
    height: h,
    river,
    terrain: Array(w * h).fill('Plain'),
    structures: [],
    units: [],
    nextId: 1,
    turn: 1,
    limit: hold
      ? 6 + Math.floor(w / 5) + Number(ridge)
      : 6 + Math.ceil(w * 0.55) + l + Number(capital) + Number(ridge),
    hold,
    home: pos(1, west),
    target: pos(w - 2, east),
    targets: [],
    commander: 0,
    funds: { You: army(), Ally: army(), Enemy: army() },
    result: '',
    reason: '',
    log: [],
  }
  const stream = (y: number) => pos(river[y], y)
  for (let i = 0; i < w * h; i++) {
    const x = i % w,
      y = Math.floor(i / w)
    const n = Math.abs(Math.sin(873 * i + m * 113 + l * 214) * 32119) % 1
    const trail = y === road || y === r
    const ridgeLine = (x === 4 || x === w - 6) && Math.abs(y - r) > 1
    if (y > bank) s.terrain[i] = 'Sea'
    else if (x === river[y]) s.terrain[i] = trail ? 'Bridge' : 'River'
    else if (
      !trail &&
      (y === 0 || (!sea && y === bank) ? n < 0.45 : (ridge && ridgeLine && n < 0.76) || n < 0.042)
    )
      s.terrain[i] = 'Mountain'
    else if (!trail && n > 0.81) s.terrain[i] = 'Forest'
    else if (n > 0.66 && !trail) s.terrain[i] = 'Hill'
  }
  function build(x: number, y: number, kind: Site, side: Structure['side']) {
    const n = pos(x, y),
      max = siteMax(kind)
    if (site(s, n) || water(s.terrain[n]) || s.terrain[n] === 'Bridge')
      throw Error(`Invalid ${kind} ${m}/${l} at ${location(s, n)}`)
    s.terrain[n] = 'Plain'
    s.structures.push({ at: n, side, kind, hp: max, max })
    return n
  }
  if (regional) {
    // Forest belts at Toungoo, low rice dikes along the delta, sandstone
    // ridges around Ava and two steep passes in the eastern mountains.
    for (let y = 0; y <= bank; y++)
      for (let x = 0; x < w; x++) {
        const i = pos(x, y)
        if (x === river[y] || y === road || y === r) continue
        const band = (x + Math.floor(y / 2) + l + m) % 7
        if (province === 0 && band < 2) s.terrain[i] = 'Forest'
        if (delta && y > 0 && y < bank) {
          if (s.terrain[i] === 'Mountain') s.terrain[i] = 'Plain'
          if (band === 2 || band === 3) s.terrain[i] = 'Hill'
        }
        if (province === 2 && (x === 3 || x === w - 7) && Math.abs(y - r) > 1)
          s.terrain[i] = band % 3 === 0 ? 'Mountain' : 'Hill'
        if (highlands && (x === 4 || x === w - 6) && Math.abs(y - r) > 1)
          s.terrain[i] = band % 4 === 0 ? 'Hill' : 'Mountain'
        if ((x <= 3 || x >= w - 3) && Math.abs(y - r) < 3 && s.terrain[i] === 'Mountain')
          s.terrain[i] = 'Plain'
      }
  }
  build(1, west, 'City', 'You')
  build(w - 2, east, 'City', 'Enemy')
  for (const [x, faction] of [
    [1, 'You'],
    [w - 2, 'Enemy'],
  ] as const) {
    build(regional && faction === 'You' ? 2 : x, 1, 'Mine', faction)
    build(regional && faction === 'Enemy' ? x - 3 : x, bank - 1, 'Timber', faction)
  }
  // Leave one navigable berth behind the opening flotilla.
  build(river[r - 1] - 1, r - 1, 'Dock', 'You')
  const camp = build(river[r + 1] - 1, r + 1, 'Camp', 'Neutral')
  const mine = build(river[1] - 2, 1, 'Mine', 'Neutral')
  const town = build(
    river[r + 2] + 2,
    r + 2,
    'Town',
    l >= 3 || sea || capital ? 'Enemy' : 'Neutral',
  )
  const post = build(river[r - 1] + 2, r - 1, l >= 4 || capital ? 'Fort' : 'Tower', 'Enemy')
  if (l > 3) build(river[bank - 1] - 2, bank - 1, 'Timber', 'Neutral')
  const wall = w - 4
  const wing = capital || l >= 4 || m === 23 ? 2 : 1
  for (let dy = -wing; dy <= wing; dy++) build(wall, east + dy, 'Wall', 'Enemy')
  if (capital || l >= 5) build(wall + 1, east - wing, 'Tower', 'Enemy')
  if (l >= 5) build(wall + 1, east + wing, 'Wall', 'Enemy')
  if (hold) build(3, r - 1, 'Tower', 'You')
  s.targets = l >= 4 || m === 23 ? [town, s.target] : [s.target]
  if (frontier && !hold) {
    // Limited supply and withdrawal objectives. The enemy capital is only a goal on the palace road.
    if (m === 39) s.targets = [camp, town]
    if (m === 40 || m === 43) s.targets = [camp, post]
    if (m === 41 || m === 44) s.targets = [post, town]
    if (m === 42) s.targets = [mine, town]
    if (m === 45) s.targets = [town, s.target]
    if (m !== 45) s.limit -= 3
  }
  function place(x: number, y: number, side: Side, kinds: number[], officer = -1) {
    const origin = pos(x, y)
    const safe = (i: number) =>
      !at(s, i) && !site(s, i) && !water(s.terrain[i]) && s.terrain[i] !== 'Bridge'
    const n = safe(origin)
      ? origin
      : s.terrain
          .map((_, i) => i)
          .filter(safe)
          .sort((a, b) => distance(s, a, origin) - distance(s, b, origin))[0]
    s.terrain[n] = 'Plain'
    return spawn(s, side, n, kinds, officer)
  }
  place(3, r, 'You', [0, 2], 0)
  place(3, regional && !hold ? r - 2 * slope : r + 2, 'You', [3])
  place(4, regional && !hold ? r + 2 * slope : r - 2, 'You', [1, 2])
  place(5, r + 1, 'Ally', [1])
  if (e >= 3) place(5, r - 1, 'You', [4])
  if (e >= 20) place(4, r, 'You', [6])
  if (l >= 4) place(3, r + 1, 'You', [e >= 19 ? 5 : 0, 2])
  s.commander = place(wall - 1, east, 'Enemy', l >= 4 ? [0, 1, 2] : [0, 2], 1).id
  place(river[r] + 1, r, 'Enemy', [e >= 19 ? 5 : 1])
  place(wall - 2, r - 2, 'Enemy', [3])
  place(wall - 1, r + 2, 'Enemy', [e >= 3 ? 4 : 0, 1])
  if (l >= 3) place(wall + 1, r + 1, 'Enemy', [e >= 20 ? 6 : 2, 0])
  if (l >= 5) place(wall - 1, r - 3, 'Enemy', [3, 0])
  if (hold) {
    place(5, r, 'Enemy', [3, 0, 0])
    place(5, r + 2, 'Enemy', [0, 2])
    place(6, r - 2, 'Enemy', [1, 2])
  }
  spawn(s, 'You', stream(r - 1), [7])
  spawn(s, 'Enemy', stream(r + 1), [7])
  if (sea) {
    spawn(s, 'You', pos(river[bank] - 3, bank + 1), [7])
    if (l >= 4) spawn(s, 'You', pos(river[bank] + 1, bank + 2), [7, 7], 3)
    spawn(s, 'Enemy', pos(river[bank] + 3, bank + 1), [7])
    spawn(s, 'Enemy', pos(w - 3, bank + 2), [7])
  }
  s.log.push(`${missions[m][2]} · ${chapter(s)}`)
  return s
}
