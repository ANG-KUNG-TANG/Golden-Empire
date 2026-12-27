use serde::{Deserialize, Serialize};

pub const SCHEMA_VERSION: u32 = 1;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Command {
    pub schema_version: u32,
    pub command_id: u32,
    pub expected_revision: u32,
    #[serde(rename = "type")]
    pub kind: Action,
    pub payload: Payload,
}

#[derive(Debug, Deserialize)]
pub enum Action {
    SelectMission,
    ClearMission,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Payload {
    pub mission_id: String,
}

#[derive(Clone, Copy, Serialize, Debug, PartialEq, Eq, Default)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    pub selected_mission_id: Option<&'static str>,
}

#[derive(Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Event {
    pub id: String,
    pub sequence: u32,
    #[serde(rename = "type")]
    pub kind: &'static str,
    pub actor_id: &'static str,
    pub target_ids: Vec<&'static str>,
    pub payload: Snapshot,
}

#[derive(Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Rejection {
    pub code: &'static str,
    pub message_key: &'static str,
    pub details: Option<&'static str>,
}

#[derive(Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct Response {
    pub ok: bool,
    pub schema_version: u32,
    pub revision: u32,
    pub snapshot: Snapshot,
    pub events: Vec<Event>,
    pub error: Option<Rejection>,
}
