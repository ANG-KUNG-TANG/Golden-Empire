import { readFileSync } from 'node:fs'
import { beforeAll, expect, test } from 'vitest'
import { Game, initSync } from '../../apps/web/src/adapters/wasm/generated/game_wasm'
import { openGame } from '../../apps/web/src/adapters/wasm'
import { parsePreferences } from '../../apps/web/src/persistence/preferences'

beforeAll(() => {
  initSync({ module: readFileSync('apps/web/src/adapters/wasm/generated/game_wasm_bg.wasm') })
})

test('real Wasm round trip uses stable content IDs and emits each event once', async () => {
  const session = await openGame()
  try {
    expect(session.read()).toMatchObject({
      ok: true,
      revision: 0,
      events: [],
      snapshot: { selectedMissionId: null },
    })
    const reply = session.send(0, 'SelectMission', 'B01')
    expect(reply).toMatchObject({
      ok: true,
      revision: 1,
      snapshot: { selectedMissionId: 'B01' },
      events: [
        {
          id: '1-0',
          sequence: 0,
          actorId: 'CHR-B01',
          type: 'MissionSelected',
          targetIds: ['B01'],
          payload: { selectedMissionId: 'B01' },
        },
      ],
    })
    expect(session.read().events).toEqual([])
    expect(session.send(0, 'SelectMission', 'B01')).toMatchObject({
      ok: false,
      revision: 1,
      events: [],
      error: { code: 'STALE_REVISION' },
    })
    expect(session.send(1, 'ClearMission', 'B01')).toMatchObject({
      ok: true,
      revision: 2,
      snapshot: { selectedMissionId: null },
    })
  } finally {
    session.dispose()
  }
})
test('the adapter preserves the last snapshot after a request for B02', async () => {
  const session = await openGame()
  const start = session.read()
  expect(session.send(0, 'SelectMission', 'B02')).toMatchObject({
    ok: false,
    events: [],
    error: { code: 'UNKNOWN_MISSION' },
  })
  expect(session.read()).toEqual(start)
  session.dispose()
})

test('extra fields, malformed commands and unsupported actions fail atomically', () => {
  const g = new Game()
  const first = g.view()
  const request = {
    schemaVersion: 1,
    expectedRevision: 0,
    commandId: 1,
    type: 'SelectMission',
    payload: { missionId: 'B01' },
  }
  for (const input of [
    '{',
    '',
    'x'.repeat(4097),
    ...[
      { ...request, admin: true },
      { ...request, commandId: -1 },
      { ...request, type: 'StartBattle' },
      { ...request, payload: { missionId: 'B01', points: 10 } },
      { ...request, schemaVersion: 2 },
    ].map((v) => JSON.stringify(v)),
  ]) {
    expect(JSON.parse(g.dispatch(input))).toMatchObject({ ok: false, events: [], revision: 0 })
    expect(g.view()).toBe(first)
  }
  g.free()
})
test('invalid display preferences cannot disable the OS motion setting', () => {
  expect(parsePreferences({ reduced: 0, portrait: 'false' }, true)).toEqual({
    reduced: true,
    portrait: false,
  })
  expect(parsePreferences({ reduced: false, portrait: true }, true)).toEqual({
    reduced: false,
    portrait: true,
  })
})
