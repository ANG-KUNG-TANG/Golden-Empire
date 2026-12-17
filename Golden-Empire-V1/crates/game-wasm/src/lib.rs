//! The wire adapter owns parsing only. All decisions belong to game-core.
mod battle;
use game_core::{Command, Engine, Response};
use wasm_bindgen::prelude::*;

fn encode(response: Response) -> String {
    serde_json::to_string(&response).expect("the wire type contains only JSON values")
}

#[wasm_bindgen]
#[derive(Default)]
pub struct Game(Engine);

#[wasm_bindgen]
impl Game {
    #[wasm_bindgen(constructor)]
    pub fn new() -> Self {
        Self::default()
    }

    pub fn view(&self) -> String {
        encode(self.0.view())
    }

    pub fn dispatch(&mut self, raw: &str) -> String {
        if raw.len() > 4096 {
            return encode(self.0.reject("TOO_LARGE", "command.size"));
        }
        encode(match serde_json::from_str::<Command>(raw) {
            Ok(command) => self.0.execute(command),
            Err(_) => self.0.reject("INVALID_COMMAND", "command.shape"),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn malformed_input_does_not_change_state() {
        let mut game = Game::new();
        let initial = game.view();
        for input in ["{", "null", "{}", &"x".repeat(4097)] {
            let result: serde_json::Value = serde_json::from_str(&game.dispatch(input)).unwrap();
            assert_eq!(result["ok"], false);
            assert_eq!(initial, game.view());
        }
    }
}
