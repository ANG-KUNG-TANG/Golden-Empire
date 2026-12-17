import './assets.mjs'
import { catalog, validateCatalog } from './catalog.mjs'
validateCatalog(catalog)
console.log('Validated B01, CHR-B01, W01 and the three training kits.')
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [board] = JSON.parse(readFileSync('content/campaigns/B01-board.json'))
assert.equal(board.terrain.length, 6)
for (const row of board.terrain) assert.match(row, /^[.hrfowb]{9}$/)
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
