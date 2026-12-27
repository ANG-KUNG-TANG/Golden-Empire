import Ajv from 'ajv'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const validate = new Ajv({ allErrors: true }).compile(
  JSON.parse(readFileSync('content/schemas/companions.schema.json')),
)
const ids = (key, n) => Array.from({ length: n }, (_, i) => key + String(i + 1).padStart(2, '0'))
const story = [...ids('A', 6), ...ids('K', 7)]
const main = ids('B', 28)
export function validateCompanions(data, assets) {
  if (!validate(data)) throw Error(JSON.stringify(validate.errors))
  const { chapters, kings, characters, units, equipment, skills, colors } = data
  assert.deepEqual(
    chapters.map((m) => m.id),
    story,
  )
  assert.deepEqual(
    chapters.filter((m) => m.optional).map((m) => m.id),
    ['A04'],
  )
  assert.deepEqual(
    chapters.map((m) => m.mode),
    'court hold flags terms court court rescue rally flags flags siege terms pass'.split(' '),
  )
  for (const m of chapters) assert.equal(!!m.targets, m.mode === 'court')
  for (const line of ['A', 'K']) {
    const king = kings[line]
    assert.equal(king.slug, line === 'A' ? 'bagan' : 'konbaung')
    assert.equal(king.faction.toLowerCase(), king.slug)
    assert.equal(king.name, characters.find(([key]) => key === `CHR-${line}01`)[1])
  }
  const art = assets.get('dynasties')
  assert.match(art.fileHash, /^sha256:[0-9a-f]{64}$/)
  for (const ref of [...story, 'CHR-A01', 'CHR-K01'])
    assert.ok(art.relatedContentIds.includes(ref), `Missing illustration link ${ref}`)
  assert.deepEqual(
    characters.map((r) => r[0]),
    [...ids('CHR-B', 6), ...ids('CHR-R', 5), ...ids('CHR-A', 3), ...ids('CHR-K', 4)],
  )
  for (const [id, name, a, b] of characters) {
    const line = id[4] === 'R' ? 'B' : id[4]
    assert.ok(
      typeof name === 'string' &&
        name.trim() &&
        a[0] === line &&
        b[0] === line &&
        a <= b &&
        [a, b].every((g) => [...story, ...main].includes(g)),
      id,
    )
  }
  for (const m of chapters.filter((m) => !m.cast.endsWith('Fictional'))) {
    assert.ok(
      characters.some(([, name, a, b]) => m.cast.startsWith(`${name} ·`) && m.id >= a && m.id <= b),
      `Character outside era ${m.id}`,
    )
  }
  assert.deepEqual(
    units.map((r) => r[0]),
    ids('U', 9),
  )
  assert.deepEqual(
    units.map((r) => r[1]),
    [
      'Militia',
      'Infantry',
      'Spears',
      'Archers',
      'Riders',
      'Elephant',
      'Matchlocks',
      'Guns',
      'Boat',
    ],
  )
  assert.deepEqual(
    units.map((r) => r.slice(2)),
    [
      ['K01'],
      ['A01', 'K02'],
      ['A02', 'K02'],
      ['A03', 'K02'],
      ['A03', 'K03'],
      ['A03', 'K05'],
      ['K04'],
      ['K05'],
      [],
    ],
    'Unexpected troop unlock, including U09',
  )
  assert.deepEqual(
    equipment.map((r) => r[0]),
    ids('W', 12),
  )
  assert.deepEqual(
    equipment.map((r) => r[2]),
    'B01 B03 B06 B10 B14 B17 B18 B20 B04 B08 B25 B23'.split(' '),
  )
  assert.deepEqual(
    equipment.map((r) => r.slice(3, 5).join('/')),
    ['A01/K01', 'A03/', 'A02/', '/', '/', '/', '/K04', '/K05', 'A01/K01', '/', '/', '/'],
  )
  assert.deepEqual(
    skills.map(([id, , gate]) => [id, gate]),
    ['B02', 'B22', 'B13', 'A05', 'A03', 'A06', 'K02', 'K03', 'K06'].map((gate, i) => [
      `S-${gate[0]}${1 + (i % 3)}`,
      gate,
    ]),
  )
  for (const row of [...skills, ...equipment])
    assert.ok(
      typeof row[1] === 'string' && row[1].trim() && Number.isInteger(row.at(-1)) && row.at(-1) > 0,
    )
  assert.equal(new Set(Object.values(colors).map((a) => a[0])).size, 8)
  return [...story, ...characters.map((row) => row[0])]
}
