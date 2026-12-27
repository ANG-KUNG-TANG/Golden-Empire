import { validateCompanions } from './companion-catalog.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import Ajv from 'ajv'

const read = (file) => JSON.parse(readFileSync(new URL(`../content/${file}`, import.meta.url)))
const validate = new Ajv({ allErrors: true }).compile(read('schemas/catalog.schema.json'))
export const catalog = {
  mission: read('campaigns/B01.json'),
  character: read('characters/CHR-B01.json'),
  equipment: read('equipment/W01.json'),
  kits: read('troops/kits.json'),
}
export function validateCatalog(data, manifest = read('manifest.json')) {
  if (!validate(data)) throw new Error(JSON.stringify(validate.errors))
  const { mission, character, equipment, kits } = data
  assert.equal(mission.commanderId, character.id)
  assert.equal(mission.firstClear.equipmentId, equipment.id)
  assert.equal(new Set(mission.objectives.map((o) => o.id)).size, 2, 'Objectives must be distinct')
  assert.equal(new Set(kits.map((k) => k.id)).size, kits.length, 'Duplicate kit')
  const byId = new Map(manifest.assets.map((a) => [a.assetId, a]))
  assert.equal(manifest.schemaVersion, 1)
  assert.equal(byId.size, manifest.assets.length, 'Duplicate asset')
  const ids = new Set([character, mission, equipment, ...kits].map((c) => c.id))
  ids.add(read('characters/CHR-R01.json').id)
  for (const unit of read('campaigns/restoration.json').recruits) ids.add(unit.id)
  read('campaigns/B01-board.json').forEach((_, i) => {
    ids.add(`B${String(i + 1).padStart(2, '0')}`)
  })
  for (const [id, title] of Object.entries(read('campaigns/tactical.json'))) {
    assert.ok(/^[1-9]\d$/.test(id) && title.trim(), 'Invalid tactical battle')
    assert.ok(!ids.has(`B${id}`), 'Tactical battle conflicts with story')
    ids.add(`B${id}`)
  }
  // Story and tactical numbers overlap in Act VI. Give the new story
  // chapters their own namespace so art cannot bind to a tactical level.
  const succession = read('campaigns/succession.json')
  assert.deepEqual(
    succession.map((c) => c.id),
    [24, 25, 26, 27, 28],
  )
  for (const mission of succession) {
    assert.ok(mission.name && mission.brief && mission.risk && mission.outcome)
    assert.equal(mission.choices.length, mission.id === 26 ? 0 : 2)
    ids.add(`story-B${mission.id}`)
  }
  const seal = read('equipment/W11.json')
  assert.equal(seal.source, 'B25')
  assert.equal(seal.administration, 4)
  ids.add(seal.id)
  for (const id of validateCompanions(read('campaigns/companions.json'), byId)) ids.add(id)
  for (const asset of manifest.assets) {
    if (asset.fallbackId) assert.ok(byId.has(asset.fallbackId), 'Missing fallback')
    for (const id of asset.relatedContentIds) assert.ok(ids.has(id), `Unknown content ${id}`)
  }
  assert.ok(byId.get('rig-h-practice')?.sockets.includes(equipment.socket), 'Missing socket')
  for (const item of [equipment, ...kits]) {
    assert.ok(
      byId.get(item.assetId)?.relatedContentIds.includes(item.id),
      `Broken asset reference ${item.id}`,
    )
  }
}
