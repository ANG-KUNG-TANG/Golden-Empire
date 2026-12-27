use super::*;

fn select() -> Command {
    Command {
        schema_version: 1,
        command_id: 1,
        expected_revision: 0,
        kind: Action::SelectMission,
        payload: Payload {
            mission_id: "B01".into(),
        },
    }
}

#[test]
fn commits_once_and_emits_a_stable_event() {
    let mut game = Engine::default();
    let result = game.execute(select());
    assert_eq!(result.snapshot.selected_mission_id, Some("B01"));
    assert_eq!(result.events.len(), 1);
    assert_eq!(result.events[0].id, "1-0");
    assert_eq!(result.events[0].actor_id, "CHR-B01");
    assert_eq!(result.revision, 1);
    let before = game.view();
    let duplicate = game.execute(select());
    assert_eq!(duplicate.error.unwrap().code, "STALE_REVISION");
    assert!(duplicate.events.is_empty());
    assert_eq!(before, game.view());
}

#[test]
fn rejects_without_mutation() {
    let mut game = Engine::default();
    let initial = game.view();
    for (cmd, code) in [
        (
            Command {
                schema_version: 2,
                ..select()
            },
            "SCHEMA_VERSION",
        ),
        (
            Command {
                command_id: 4,
                ..select()
            },
            "COMMAND_ID",
        ),
        (
            Command {
                expected_revision: 1,
                ..select()
            },
            "STALE_REVISION",
        ),
        (
            Command {
                kind: Action::ClearMission,
                ..select()
            },
            "INVALID_STATE",
        ),
        (
            Command {
                payload: Payload {
                    mission_id: "B02".into(),
                },
                ..select()
            },
            "UNKNOWN_MISSION",
        ),
    ] {
        let response = game.execute(cmd);
        assert!(!response.ok);
        assert_eq!(response.error.unwrap().code, code);
        assert!(response.events.is_empty());
        assert_eq!(initial, game.view());
    }
    assert!(game.execute(select()).ok);
    let before = game.view();
    let result = game.execute(Command {
        command_id: 2,
        expected_revision: 1,
        ..select()
    });
    assert!(!result.ok);
    assert_eq!(game.view(), before);
}

#[test]
fn deterministic_replay_returns_to_campaign() {
    let replay = || {
        let mut game = Engine::default();
        [
            game.execute(select()),
            game.execute(Command {
                command_id: 2,
                expected_revision: 1,
                kind: Action::ClearMission,
                ..select()
            }),
        ]
    };
    let steps = replay();
    assert_eq!(steps, replay());
    assert_eq!(steps[1].revision, 2);
    assert_eq!(steps[1].snapshot, Snapshot::default());
    assert_eq!(steps[1].events[0].kind, "MissionDeselected");
}

#[test]
fn revision_cannot_overflow() {
    let mut engine = Engine {
        revision: u32::MAX,
        ..Default::default()
    };
    let result = engine.execute(Command {
        expected_revision: u32::MAX,
        ..select()
    });
    assert_eq!(result.error.unwrap().code, "REVISION_LIMIT");
    assert_eq!(engine.revision, u32::MAX);
}
