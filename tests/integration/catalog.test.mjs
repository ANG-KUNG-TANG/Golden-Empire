import { expect, test } from 'vitest'
import { catalog, validateCatalog } from '../../scripts/catalog.mjs'

test('the selected B01 baseline matches NAR-B01, SYS-01 and SYS-02', () => {
  validateCatalog(catalog)
  expect(catalog.character.attributes).toEqual({
    command: 98,
    attack: 92,
    defense: 85,
    diplomacy: 97,
    administration: 91,
    resilience: 95,
  })
  expect(catalog.mission.firstClear).toEqual({ unlock: 'Command', equipmentId: 'W01' })
  expect(catalog.kits.map((k) => [k.id, k.attack, k.defense, k.move, k.range, k.gold])).toEqual([
    ['U02', 55, 65, 3, 1, 100],
    ['U03', 60, 80, 2, 1, 120],
    ['U04', 65, 30, 3, 3, 140],
  ])
})
test.each([
  [
    'unknown commander',
    (c) => {
      c.mission.commanderId = 'CHR-B99'
    },
  ],
  [
    'invalid attribute',
    (c) => {
      c.character.attributes.command = 101
    },
  ],
  [
    'missing attribute',
    (c) => {
      delete c.character.attributes.attack
    },
  ],
  [
    'duplicate objective',
    (c) => {
      c.mission.objectives[1].id = 'escort'
    },
  ],
  [
    'duplicate kit',
    (c) => {
      c.kits[1].id = 'U02'
    },
  ],
  [
    'wrong first-clear gear',
    (c) => {
      c.mission.firstClear.equipmentId = 'W02'
    },
  ],
  [
    'unknown 3D asset',
    (c) => {
      c.kits[0].assetId = 'unregistered'
    },
  ],
])('catalog rejects %s', (_, mutate) => {
  const candidate = structuredClone(catalog)
  mutate(candidate)
  expect(() => validateCatalog(candidate)).toThrow()
})
