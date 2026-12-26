import './assets.mjs'
import { catalog, validateCatalog } from './catalog.mjs'
validateCatalog(catalog)

import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const boards = JSON.parse(readFileSync('content/campaigns/B01-board.json'))
assert.equal(boards.length, 23)
for (const [index, board] of boards.entries()) {
  if (index >= 9 && index < 12) {
    assert.equal(board.deployment.filter(([id]) => id === 'bow').length, 1)
    assert.equal(board.deployment.filter(([id]) => id === 'bayin').length, 1)
    assert.equal(board.food, [6, null, 5][index - 9])
  }
  if (index >= 13 && index < 17 && index !== 15) {
    for (const id of ['horse', 'bow', 'bayin'])
      assert.equal(board.deployment.filter(([key]) => key === id).length, 1)
    if (index === 16)
      assert.ok(board.deployment.some(([id, kind]) => id === 'tusk' && kind === 'U06'))
  }
  const tiles = board.terrain.join('')
  if (index >= 4) {
    assert.ok(board.year && board.place && board.opening && board.ending)
    assert.ok(!board.deployment.some(([id, , n]) => id === 'king' || n === 18))
    assert.ok(board.goals.every((n) => ['o', 't'].includes(tiles[n])))
  }
  assert.equal(board.terrain.length, 6)
  for (const row of board.terrain) assert.match(row, /^[.hrfowbmt]{9}$/)
  assert.deepEqual(
    board.goals,
    [
      [26],
      [],
      [22, 26],
      [21, 30],
      [20],
      [26],
      [25],
      [26],
      [11, 39, 24],
      [26],
      [21, 25],
      [30, 35],
      [],
      [21, 25],
      [24],
      [],
      [22],
      [],
      [21, 25],
      [24],
      [21, 43],
      [],
      [25],
    ][index],
  )
  assert.ok(board.limit > 0 && board.deployment.some(([id]) => id === board.protect))
  assert.equal(new Set(board.deployment.map((d) => d[2])).size, board.deployment.length)
  for (const [, kind, pos] of board.deployment)
    assert.ok(
      ['U01', 'U02', 'U03', 'U04', 'U05', 'U06', 'U07', 'U08', 'Cart', 'Site'].includes(kind) &&
        tiles[pos] &&
        tiles[pos] !== 'w',
    )
}
const board = boards[0]
for (const row of board.terrain) assert.match(row, /^[.hrfowbmt]{9}$/)
const tiles = board.terrain.join('')
assert.deepEqual(board.goals, [tiles.indexOf('o')])
assert.equal(board.goals[0], 26)
assert.equal(board.limit, 8)
assert.equal(board.protect, 'cart')
assert.deepEqual(board.deployment.map(([id]) => id).sort(), [
  'bayin',
  'cart',
  'guard',
  'raider',
  'scout',
])
const occupied = new Set()
for (const [id, kind, pos] of board.deployment) {
  assert.ok(
    Number.isInteger(pos) && pos >= 0 && pos < 54 && !occupied.has(pos) && tiles[pos] !== 'w',
  )
  assert.equal(kind, id === 'cart' ? 'Cart' : ['bayin', 'guard'].includes(id) ? 'U02' : 'U01')
  occupied.add(pos)
}

const realm = JSON.parse(readFileSync('content/campaigns/restoration.json'))
const ruler = JSON.parse(readFileSync('content/characters/CHR-R01.json'))
const manifest = JSON.parse(readFileSync('content/manifest.json'))
assert.ok(
  manifest.assets.some(
    (a) => a.assetId === ruler.assetId && a.relatedContentIds.includes(ruler.id),
  ),
)
assert.equal(ruler.classification, 'D')
assert.equal(boards[14].place, ruler.court)
const elephant = realm.recruits.find((u) => u.id === 'U06')
assert.equal(elephant.region, ruler.court)
assert.deepEqual(elephant.stats, [95, 85, 2, 1])
assert.equal(elephant.price, 400)
for (const [key, slot, gate, stat, kind] of [
  ['W05', 'weapon', 14, 'attack', 'U05'],
  ['W06', 'mount', 17, 'defense', 'U06'],
]) {
  const item = realm.gear.find((g) => g.id === key)
  assert.deepEqual(
    [item.slot, item.gate, item.stat, item.only, item.bonus],
    [slot, gate, stat, kind, 5],
  )
}
assert.equal(boards[13].food, 6)
assert.equal(boards[15].limit, 6)
assert.equal(boards[16].limit, 4)
for (const [site, at] of [
  ['ward', 12],
  ['market', 39],
]) {
  assert.ok(
    boards[16].deployment.some(([id, kind, n]) => id === site && kind === 'Site' && n === at),
  )
}
for (const [i, map] of boards.entries()) {
  for (const [, kind] of map.deployment) {
    if (kind === 'U07') assert.ok(i >= 18)
    if (kind === 'U08') assert.ok(i >= 19)
  }
  if (i >= 18)
    for (const key of ['shot', 'horse', 'bayin'])
      assert.equal(map.deployment.filter(([id]) => id === key).length, 1)
}
for (const [id, gate] of [
  ['W07', 18],
  ['W08', 20],
  ['W12', 23],
])
  assert.equal(realm.gear.find((g) => g.id === id).gate, gate)
console.log(
  'Validated 41 story missions, including 13 companion chapters, era restrictions and campaign gear.',
)
