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
