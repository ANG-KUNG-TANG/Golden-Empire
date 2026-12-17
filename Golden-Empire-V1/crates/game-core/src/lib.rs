pub mod battle;
// P1 command boundary. This crate never imports Wasm, rendering or storage code.
mod content;
mod protocol;
use content::first_mission;
pub use protocol::*;

#[derive(Default)]
pub struct Engine {
    revision: u32,
    state: Snapshot,
}

impl Engine {
    pub fn view(&self) -> Response {
        Response {
            ok: true,
            schema_version: SCHEMA_VERSION,
            revision: self.revision,
            snapshot: self.state,
            events: vec![],
            error: None,
        }
    }

    pub fn reject(&self, code: &'static str, message_key: &'static str) -> Response {
        Response {
            ok: false,
            error: Some(Rejection {
                code,
                message_key,
                details: None,
            }),
            ..self.view()
        }
    }

    pub fn execute(&mut self, cmd: Command) -> Response {
        if cmd.schema_version != SCHEMA_VERSION {
            return self.reject("SCHEMA_VERSION", "command.version");
        }
        if cmd.expected_revision != self.revision {
            return self.reject("STALE_REVISION", "command.stale");
        }
        let Some(next) = self.revision.checked_add(1) else {
            return self.reject("REVISION_LIMIT", "command.limit");
        };
        if cmd.command_id != next {
            return self.reject("COMMAND_ID", "command.sequence");
        }
        let mission = first_mission();
        if cmd.payload.mission_id != mission.id {
            return self.reject("UNKNOWN_MISSION", "mission.unknown");
        }
        let (selected, kind) = match (cmd.kind, self.state.selected_mission_id) {
            (Action::SelectMission, None) => (Some(mission.id.as_str()), "MissionSelected"),
            (Action::ClearMission, Some(id)) if id == mission.id => (None, "MissionDeselected"),
            _ => return self.reject("INVALID_STATE", "mission.selection"),
        };
        // Commit only after all checks. Previewing a mission cannot grant a reward.
        self.state = Snapshot {
            selected_mission_id: selected,
        };
        self.revision = next;
        Response {
            events: vec![Event {
                id: format!("{next}-0"),
                sequence: 0,
                kind,
                actor_id: &mission.commander_id,
                target_ids: vec![&mission.id],
                payload: self.state,
            }],
            ..self.view()
        }
    }
}

#[cfg(test)]
mod tests;
