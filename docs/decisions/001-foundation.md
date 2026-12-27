# ADR 001 · The B01 browser foundation

**Status** · Implemented for prototype review on 17 December 2026. Source modules GE-VIS-001 TEC-01–03, 3D-02, MGT-01 and GE-DEV-001 P1.

## A click through the application

1. The campaign component invokes the selection callback in `App.tsx`. React owns navigation, open dialogs, display preferences and camera controls.
2. The adapter builds a command from the last committed revision. Only the adapter imports generated bindings. Each session starts at revision zero.
3. `game-wasm` accepts a JSON string up to 4,096 bytes. Serde rejects malformed input, unexpected fields, missing fields and unknown actions.
4. `game-core` checks version, expected revision, next command ID, mission ID and allowed transition before changing state. Rust reads the same B01 record as the UI through `include_str!`.
5. The adapter returns the new snapshot and its events. React renders the briefing when a mission is selected. A read returns the latest snapshot with no events. The renderer has no ability to grant rewards.

### Example request

```json
{
  "schemaVersion": 1,
  "commandId": 1,
  "expectedRevision": 0,
  "type": "SelectMission",
  "payload": { "missionId": "B01" }
}
```

### Accepted response

```json
{
  "ok": true,
  "schemaVersion": 1,
  "revision": 1,
  "snapshot": { "selectedMissionId": "B01" },
  "events": [
    {
      "id": "1-0",
      "sequence": 0,
      "type": "MissionSelected",
      "actorId": "CHR-B01",
      "targetIds": ["B01"],
      "payload": { "selectedMissionId": "B01" }
    }
  ],
  "error": null
}
```

A matching `ClearMission` with revision 1 and command ID 2 returns a null selection and emits `MissionDeselected`. Replaying the example after the first commit returns `STALE_REVISION`, the unchanged revision and snapshot, an empty events array and an error containing a stable code, message key and optional details. A rejected request consumes no sequence number. No phase-one command can start a battle, alter equipment or award an item.

## Rendering and content

The Vite app reads JSON files through `catalog.ts`. JSON Schema covers the authored fields. The content check validates relationships, including the gear socket and fallback. Catalog records use stable IDs. File names may change as assets are revised. An ID change needs a reference review, test update and migration decision.

The armory lazily loads React Three Fiber and the GLBs. One skinned, faceless practice rig supports all three kit previews. W01, the practice spear and the bow share a grip origin on `socket_weapon_r` under `hand.R`. The exported assets use meters and positive Y up. The source scene uses Blender Z up. The exporter performs the axis conversion. The sockets use the rest orientation of their parent chain and the equipment uses no per-frame offsets. There are four materials on the figure, no texture files and one detail level. This is a feasibility asset.

The sword clip runs only after explicit input. The mixer returns to idle on completion. Reduced motion disables the automatic and attack clips and uses demand rendering. Disposing a viewer aborts pending downloads and releases geometry, materials, skeletons and mixer bindings. Missing assets, lost context and missing WebGL2 use the campaign illustration. A retry recreates the viewer. If WebAssembly fails, the app offers a reload.

## Storage and evolution

The P1 store contains two display booleans. If IndexedDB is blocked, controls remain available for the session. Reloading resets selection. Before P2 persists progress, define a separate record with schema version, content version, committed revision, seed and campaign data. Validate on import, migrate known older versions and keep the previous good save when validation fails. Save only after a stable commit. Keep camera state, mixers, rendering handles and partial animations out of saves.

For P2, add board and movement modules under `crates/game-core/src`, then a battle feature under `apps/web/src/features`. Extend the command enum, adapter, rules tests and browser scenarios together. A future event queue should deduplicate by event ID and never dispatch a second reward. Keep the production build static while the design remains single-player.
