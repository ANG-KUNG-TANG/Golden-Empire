import './assets.mjs'
import { catalog, validateCatalog } from './catalog.mjs'
validateCatalog(catalog)
console.log('Validated B01, CHR-B01, W01 and the three training kits.')
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const boards = JSON.parse(readFileSync('content/campaigns/B01-board.json'))
assert.equal(boards.length, 13)
for (const [index, board] of boards.entries()) {
  if (index >= 9 && index < 12) {
    assert.equal(board.deployment.filter(([id]) => id === 'bow').length, 1)
    assert.equal(board.deployment.filter(([id]) => id === 'bayin').length, 1)
    assert.equal(board.food, [6, null, 5][index - 9])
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
    ][index],
  )
  assert.ok(board.limit > 0 && board.deployment.some(([id]) => id === board.protect))
  assert.equal(new Set(board.deployment.map((d) => d[2])).size, board.deployment.length)
  for (const [, kind, pos] of board.deployment)
    assert.ok(
      ['U01', 'U02', 'U03', 'U04', 'U05', 'Cart', 'Site'].includes(kind) &&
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
