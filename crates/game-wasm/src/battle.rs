use game_core::battle::{Command, Engine};
use serde_json::json;
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
#[derive(Default)]
pub struct BattleSession(Engine);

#[wasm_bindgen]
impl BattleSession {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self::default()
    }
    pub fn view(&self) -> String {
        self.0.view().to_string()
    }
    pub fn dispatch(&mut self, raw: &str) -> String {
        let result = if raw.len() > 4096 {
            Err("Command too large")
        } else {
            serde_json::from_str::<Command>(raw)
                .map_err(|_| "Invalid command")
                .and_then(|cmd| self.0.execute(cmd))
        };
        match result {
            Ok(view) => view.to_string(),
            Err(message) => json!({
                "ok":false, "revision":self.0.view()["revision"],
                "error":{"code":"REJECTED","messageKey":message}, "events":[]
            })
            .to_string(),
        }
    }
    pub fn save(&self) -> String {
        self.0.export()
    }
    pub fn load(&mut self, raw: &str) -> bool {
        let Ok(valid) = Engine::restore(raw) else {
            return false;
        };
        self.0 = valid;
        true
    }
}
