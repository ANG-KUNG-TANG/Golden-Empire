use serde::Deserialize;
use std::sync::OnceLock;

/// Only the rule-facing fields enter the engine. Presentation text stays in the catalog.
#[derive(Deserialize)]
pub(crate) struct Mission {
    pub id: String,
    #[serde(rename = "commanderId")]
    pub commander_id: String,
}

pub(crate) fn first_mission() -> &'static Mission {
    static MISSION: OnceLock<Mission> = OnceLock::new();
    MISSION.get_or_init(|| {
        serde_json::from_str(include_str!("../../../content/campaigns/B01.json"))
            .expect("B01 must pass content validation before shipping")
    })
}
