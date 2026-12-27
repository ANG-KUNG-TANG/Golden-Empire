import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'

const manifestPath = 'content/manifest.json'
const modelPrefix = '/assets/models/'
const battleArt = ['valley', 'terrain', 'escort', 'act-portraits']
const fieldArt = ['legends', 'companies', 'captains', 'landforms', 'citadels', 'marches']
const royalArt = ['foothills', 'kingdoms', 'floodlands', 'court-heroes', 'regalia']
const acts = [
  [1, 2, 3, 4],
  [5, 6, 7, 8, 9],
  [10, 11, 12],
  [14, 15, 17],
  [19, 20, 21, 22, 23],
]
const fieldUpgrade = ['provinces', 'region-pieces', 'battle-seasons', 'vanguard']
const inventory = [
  [
    'dynasties',
    '/assets/art/dynasties.webp',
    [
      'CHR-A01',
      'CHR-K01',
      'A01',
      'A02',
      'A03',
      'A04',
      'A05',
      'A06',
      'K01',
      'K02',
      'K03',
      'K04',
      'K05',
      'K06',
      'K07',
    ],
  ],
  [
    'legacy',
    '/assets/art/legacy.webp',
    ['CHR-B01', 'story-B24', 'story-B25', 'story-B26', 'story-B27', 'story-B28', 'W11'],
  ],
  ['frontier', '/assets/art/frontier.webp', ['B39', 'B40', 'B41', 'B42', 'B43', 'B44', 'B45']],
  ['mekong', '/assets/art/mekong.webp', ['B39', 'B40', 'B41', 'B42', 'B43', 'B44', 'B45']],
  ...fieldUpgrade.map((name) => [
    name,
    `/assets/art/${name}.webp`,
    acts
      .slice(0, name === 'vanguard' ? 5 : 4)
      .flat()
      .map((n) => `B${String(n).padStart(2, '0')}`),
  ]),
  ...royalArt.map((name, i) => [
    name,
    `/assets/art/${name}.webp`,
    (i === 0
      ? acts[0]
      : i === 1
        ? acts.slice(1, 3).flat()
        : i === 2
          ? acts.slice(3).flat()
          : acts.flat()
    ).map((n) => `B${String(n).padStart(2, '0')}`),
  ]),
  ...fieldArt.map((id) => [id, `/assets/art/${id}.webp`, ['B01', 'B10', 'B23']]),
  ['bastion', '/assets/art/bastion.webp', ['B19', 'B20', 'B21', 'B22', 'B23']],
  ['ayutthaya', '/assets/art/ayutthaya.webp', ['B19', 'B20', 'B21', 'B22', 'B23']],
  ['ivory', '/assets/art/ivory.webp', ['B18']],
  ['lan-na', '/assets/art/lan-na.webp', ['B14', 'B15', 'B16', 'B17', 'U06']],
  ['mekuti', '/assets/art/mekuti.webp', ['CHR-R01', 'B15', 'B16']],
  ...['court', 'realm', 'delta'].map((name) => [name, `/assets/art/${name}.webp`, ['CHR-B01']]),
  ...battleArt.map((name) => [name, `/assets/art/${name}.webp`, ['B01']]),
  ['toungoo-portrait', '/assets/art/toungoo.webp', ['CHR-B01']],
  ['act-one-road', '/assets/art/act-one.webp', ['B01']],
  ['rig-h-practice', `${modelPrefix}rig_h_practice_v001.glb`, ['U02', 'U03', 'U04']],
  ['w01-sword', `${modelPrefix}w01_sword_v001.glb`, ['W01', 'U02']],
  ['kit-spear', `${modelPrefix}kit_spear_v001.glb`, ['U03']],
  ['kit-bow', `${modelPrefix}kit_bow_v001.glb`, ['U04']],
]

async function describe([assetId, url, relatedContentIds]) {
  const data = readFileSync(`apps/web/public${url}`)
  const model = url.endsWith('.glb')
  const record = {
    assetId,
    url,
    relatedContentIds,
    revision: 1,
    owner: 'Art',
    era: ['court', 'realm', 'delta'].includes(assetId) ? 'The Broken Crown' : 'Toungoo prologue',
    sourceRefs: ['court', 'realm', 'delta'].includes(assetId)
      ? ['Original generated Act II art']
      : model
        ? ['assets/source/build_kits.py', 'GE-VIS-001 / 3D-02']
        : battleArt.includes(assetId)
          ? ['Original generated B01 concept art']
          : ['Act I workspace artwork'],
    license: model
      ? 'Original project blockout, MIT'
      : battleArt.includes(assetId)
        ? 'Project prototype art, rights review pending'
        : 'Existing project illustration, rights review pending',
    status: model ? 'blockout' : 'concept',
    bytes: data.length,
    fileHash: `sha256:${createHash('sha256').update(data).digest('hex')}`,
    fallbackId: model ? 'toungoo-portrait' : null,
  }
  if (assetId === 'dynasties') {
    record.era = 'Bagan and Konbaung'
    record.sourceRefs = ['Original generated diptych, 0.9.0 · imagined portraits and settings']
  }
  if (assetId === 'legacy') {
    record.era = 'Act VI'
    record.sourceRefs = [
      'Original generated illustration for The King’s Legacy, 0.8.0 · fictionalized court scene',
    ]
  }
  if (assetId === 'mekong' || assetId === 'frontier') {
    record.era = 'Act VI'
    record.sourceRefs = ['Original generated landscape for the tactical campaign, 0.7.7']
  }
  if (fieldUpgrade.includes(assetId)) {
    record.era = assetId === 'vanguard' ? 'Acts I–V' : 'Acts I–IV'
    record.sourceRefs = [
      'Original illustrated tactical maps, regional landmarks and troop miniatures for Golden Empires 0.7.4',
    ]
  }
  if (royalArt.includes(assetId)) {
    record.era = 'Acts I–V'
    record.sourceRefs = [
      'Original illustrated environments and portraits for Royal Fields, using the supplied battlefield concept as art direction',
    ]
  }
  if (fieldArt.includes(assetId)) {
    record.era = 'Field command'
    record.sourceRefs = ['Original artwork for the expanded battles']
  }
  if (['lan-na', 'mekuti'].includes(assetId)) {
    record.era = 'Beyond the Mountains'
    record.sourceRefs = ['Original generated Act IV concept art · dramatized']
  }
  if (['ivory', 'ayutthaya', 'bastion'].includes(assetId)) {
    record.era = 'The War of the White Elephants'
    record.sourceRefs = ['Original Act V illustration · dramatized']
  }
  if (!model) return record
  const result = await validator.validateBytes(new Uint8Array(data))
  assert.equal(
    result.issues.numErrors + result.issues.numWarnings,
    0,
    JSON.stringify(result.issues.messages),
  )
  const doc = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
  assert.ok(data.length <= 3000000)
  const rig = assetId === 'rig-h-practice'
  const sockets = doc.nodes.map((n) => n.name).filter((n) => n.startsWith('socket_'))
  const clips = (doc.animations ?? []).map((a) => ({
    id: a.name,
    duration: Math.max(...a.samplers.map((s) => doc.accessors[s.input].max[0])),
    loop: a.name === 'idle',
    blend: a.name === 'idle' ? 0.15 : 0.1,
    cues: a.name === 'idle' ? [] : [{ id: 'impact', time: 0.36 }],
  }))
  if (rig) {
    assert.equal(doc.skins?.length, 1)
    const boneNames = doc.skins[0].joints.map((i) => doc.nodes[i].name)
    for (const name of [
      'root',
      'pelvis',
      'spine',
      'chest',
      'neck',
      'head',
      ...['clavicle', 'upper_arm', 'lower_arm', 'hand', 'thigh', 'shin', 'foot', 'toe'].flatMap(
        (n) => [`${n}.L`, `${n}.R`],
      ),
    ])
      assert.ok(boneNames.includes(name), `${name} missing`)
    const hand = doc.nodes.find((n) => n.name === 'hand.R')
    assert.ok(
      hand.children.some((i) => doc.nodes[i].name === 'socket_weapon_r'),
      'weapon socket missing from hand.R',
    )
    assert.ok(clips.some((c) => c.id === 'idle' && c.duration >= 2 && c.duration <= 4))
    assert.ok(clips.some((c) => c.id === 'attack_melee' && c.duration >= 0.65 && c.duration <= 0.9))
  }
  return {
    ...record,
    skeletonId: rig ? 'RIG-H' : null,
    sockets,
    clips,
    lods: [0],
    triangles: doc.meshes
      .flatMap((m) => m.primitives)
      .reduce((sum, p) => sum + doc.accessors[p.indices].count / 3, 0),
    materialCount: doc.materials.length,
    materials: doc.materials.map((m) => m.name),
    textures: doc.textures?.length ?? 0,
  }
}
const assets = await Promise.all(inventory.map(describe))
const manifest = { schemaVersion: 1, assets }
if (process.argv.includes('--write'))
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
else
  assert.deepEqual(
    JSON.parse(readFileSync(manifestPath)),
    manifest,
    'Asset manifest is stale. Review the changed assets and run npm run manifest.',
  )
console.log(`Validated ${assets.length} assets and their hashes.`)
