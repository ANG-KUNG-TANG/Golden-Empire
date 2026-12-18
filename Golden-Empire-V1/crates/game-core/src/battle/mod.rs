mod board;
mod combat;
use board::{distance, routes};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::sync::OnceLock;

#[derive(Deserialize)]
struct Mission {
    terrain: Vec<String>,
    goals: Vec<usize>,
    protect: String,
    limit: u8,
    deployment: Vec<(String, String, usize)>,
}
fn missions() -> &'static [Mission] {
    static MAPS: OnceLock<Vec<Mission>> = OnceLock::new();
    MAPS.get_or_init(|| {
        serde_json::from_str(include_str!("../../../../content/campaigns/B01-board.json"))
            .expect("B01")
    })
}

#[derive(Clone, Serialize, Debug)]
pub struct Unit {
    id: String,
    kind: String,
    enemy: bool,
    at: usize,
    hp: u8,
    morale: u8,
    atk: u8,
    def: u8,
    speed: u8,
    range: i32,
    moved: bool,
    attacked: bool,
}
#[derive(Clone, Serialize, Debug)]
pub struct Battle {
    mission: usize,
    turn: u8,
    cooldown: u8,
    held: u8,
    units: Vec<Unit>,
    tutorial: bool,
    result: Option<&'static str>,
    reward: bool,
}
#[derive(Clone, Serialize, Debug)]
pub struct Campaign {
    cleared: usize,
    command: bool,
    stats: [u8; 6],
    weapon: Option<String>,
    battle: Option<Battle>,
}
impl Default for Campaign {
    fn default() -> Self {
        Self {
            cleared: 0,
            command: false,
            stats: [98, 92, 85, 97, 91, 95],
            weapon: None,
            battle: None,
        }
    }
}

#[derive(Clone, Serialize, Deserialize, Debug)]
#[serde(tag = "type", content = "payload", deny_unknown_fields)]
pub enum Action {
    Start { mission: String },
    Leave,
    Restart,
    EndTurn,
    Rally,
    Move { actor: String, to: usize },
    Attack { actor: String, target: String },
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Command {
    schema_version: u8,
    command_id: u32,
    expected_revision: u32,
    #[serde(flatten)]
    pub action: Action,
}
type Check<T> = Result<T, &'static str>;
type Events = Vec<Value>;

impl Campaign {
    fn start(&mut self, m: usize) -> Check<()> {
        if m >= missions().len() || m > self.cleared || m >= missions().len() {
            return Err("Mission locked");
        }
        let units = missions()[m]
            .deployment
            .iter()
            .map(|(id, kind, at)| {
                let enemy = !matches!(
                    id.as_str(),
                    "bayin" | "cart" | "guard" | "spear" | "bow" | "king"
                );
                let (mut atk, mut def, speed, range) = match kind.as_str() {
                    "U01" => (35, 35, 3, 1),
                    "U02" => (55, 65, 3, 1),
                    "U03" => (60, 80, 2, 1),
                    "U04" => (65, 30, 3, 3),
                    "Cart" => (0, 20, 2, 0),
                    _ => unreachable!(),
                };
                if id == "bayin" {
                    atk += self.stats[1] / 10;
                    def += self.stats[2] / 10;
                }
                Unit {
                    id: id.clone(),
                    kind: kind.clone(),
                    enemy,
                    at: *at,
                    hp: 100,
                    morale: 80,
                    atk,
                    def,
                    speed: if id == "king" { 0 } else { speed },
                    range: if id == "king" { 0 } else { range },
                    moved: false,
                    attacked: false,
                }
            })
            .collect();
        self.battle = Some(Battle {
            mission: m,
            turn: 1,
            cooldown: 0,
            held: 0,
            units,
            tutorial: false,
            result: None,
            reward: false,
        });
        Ok(())
    }
    fn apply(&mut self, action: &Action) -> Check<Events> {
        let mut events = vec![];
        match action {
            Action::Start { mission } => {
                let index = missions()
                    .iter()
                    .enumerate()
                    .position(|(i, _)| mission == &format!("B{:02}", i + 1))
                    .ok_or("Unknown mission")?;
                if self.battle.as_ref().is_some_and(|b| b.result.is_none()) {
                    return Err("Finish or leave the current mission");
                }
                self.start(index)?
            }
            Action::Leave if self.battle.is_some() => self.battle = None,
            Action::Restart => self.start(self.battle.as_ref().ok_or("No battle")?.mission)?,
            _ => {
                let b = self.battle.as_mut().ok_or("No battle")?;
                if b.result.is_some() {
                    return Err("Battle over");
                }
                let map = &missions()[b.mission];
                match action {
                    Action::Move { actor, to } => {
                        let i = b.friendly(actor)?;
                        let route = routes(b, map, i)
                            .into_iter()
                            .find(|r| r.path.last() == Some(to))
                            .ok_or("Choose a reachable hex")?;
                        b.advance(i, route, &mut events);
                        if actor == "bayin" {
                            b.tutorial = true
                        }
                    }
                    Action::Attack { actor, target } => {
                        let i = b.friendly(actor)?;
                        let j = b
                            .units
                            .iter()
                            .position(|u| &u.id == target)
                            .ok_or("Unknown target")?;
                        b.strike(i, j, &self.stats, &mut events)?;
                    }
                    Action::Rally => {
                        if b.mission == 0 || b.cooldown > 0 {
                            return Err("Rally unavailable");
                        }
                        let origin = b.units[b.friendly("bayin")?].at;
                        let mut targets = Vec::new();
                        for ally in &mut b.units {
                            if !ally.enemy
                                && ally.id != "bayin"
                                && ally.hp > 0
                                && ally.morale < 100
                                && distance(origin, ally.at) <= 2
                            {
                                ally.morale = (ally.morale + 10).min(100);
                                targets.push(ally.id.clone());
                            }
                        }
                        if targets.is_empty() {
                            return Err("No allies in range");
                        }
                        b.cooldown = 3;
                        events.push(json!({"type":"rally","actorId":"bayin","targetIds":targets,"payload":10}));
                    }
                    Action::EndTurn => {
                        b.enemy_turn(&self.stats, &mut events)?;
                        b.cooldown = b.cooldown.saturating_sub(1);
                        if b.mission == 3 {
                            b.held = if b.occupies_goals() { b.held + 1 } else { 0 };
                        }
                    }
                    _ => return Err("Unavailable during a battle"),
                }
                let end = matches!(action, Action::EndTurn);
                if b.lost() {
                    b.result = Some("defeat")
                } else if b.won() {
                    b.result = Some("victory");
                    if self.cleared == b.mission {
                        self.cleared += 1;
                        if self.cleared == 1 {
                            self.weapon = Some("W01".into())
                        }
                        self.command = true;
                        b.reward = true;
                    }
                } else if end {
                    if b.turn == map.limit {
                        b.result = Some("defeat")
                    } else {
                        b.turn += 1;

                        for u in &mut b.units {
                            u.moved = false;
                            u.attacked = false
                        }
                    }
                }
            }
        }
        Ok(events)
    }
}

impl Battle {
    fn friendly(&self, id: &str) -> Check<usize> {
        self.units
            .iter()
            .position(|u| u.id == id && !u.enemy && u.hp > 0)
            .ok_or("Select a friendly unit")
    }
    fn lost(&self) -> bool {
        self.friendly("bayin").is_err() || self.friendly(&missions()[self.mission].protect).is_err()
    }
    fn occupies_goals(&self) -> bool {
        missions()[self.mission].goals.iter().all(|n| {
            self.units
                .iter()
                .any(|u| !u.enemy && u.hp > 0 && u.at == *n)
        })
    }
    fn won(&self) -> bool {
        match self.mission {
            0 => {
                self.tutorial
                    && self
                        .units
                        .iter()
                        .any(|u| u.id == "cart" && u.at == missions()[0].goals[0])
            }
            1 => self.units.iter().all(|u| !u.enemy || u.hp == 0),
            2 => self.occupies_goals(),
            3 => self.held >= 2,
            _ => false,
        }
    }
    fn options(&self, stats: &[u8; 6]) -> Value {
        let mut options = json!({});
        if self.result.is_some() {
            return options;
        }
        for (i, u) in self
            .units
            .iter()
            .enumerate()
            .filter(|(_, u)| u.hp > 0 && !u.enemy)
        {
            let attacks: Vec<_> = (0..self.units.len())
                .filter_map(|j| {
                    self.damage(i, j, stats)
                        .map(|amount| json!({"target":self.units[j].id,"damage":amount}))
                })
                .collect();
            options[&u.id] =
                json!({"moves":routes(self,&missions()[self.mission],i),"attacks":attacks});
        }
        options
    }
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct Save {
    schema_version: u8,
    content_version: u8,
    seed: u32,
    revision: u32,
    history: Vec<Action>,
}
#[derive(Default)]
pub struct Engine {
    state: Campaign,
    history: Vec<Action>,
}
impl Engine {
    pub fn view(&self) -> Value {
        json!({"ok":true,"revision":self.history.len(),"snapshot":self.state,"events":[],
         "options":self.state.battle.as_ref().map(|b|b.options(&self.state.stats))})
    }
    pub fn execute(&mut self, command: Command) -> Check<Value> {
        let next = self.history.len() as u32 + 1;
        if command.schema_version != 1
            || command.expected_revision != next - 1
            || command.command_id != next
        {
            return Err("Stale or duplicate command");
        }
        if next > 8192 {
            return Err("Campaign save is full");
        }
        let mut draft = self.state.clone();
        let mut events = draft.apply(&command.action)?;
        for (index, e) in events.iter_mut().enumerate() {
            e["id"] = json!(format!("{next}-{index}"));
            e["sequence"] = json!(index)
        }
        self.state = draft;
        self.history.push(command.action);
        if let Some(b) = &self.state.battle {
            if let Some(result) = b.result {
                let index = events.len();
                events.push(json!({"id":format!("{next}-{index}"),"sequence":index,"type":result,"actorId":"bayin","targetIds":[],"payload":b.reward}));
            }
        }
        let mut view = self.view();
        view["events"] = json!(events);
        Ok(view)
    }
    pub fn export(&self) -> String {
        serde_json::to_string(&Save {
            schema_version: 1,
            content_version: 1,
            seed: 0,
            revision: self.history.len() as u32,
            history: self.history.clone(),
        })
        .unwrap()
    }
    pub fn restore(raw: &str) -> Check<Self> {
        if raw.len() > 1_048_576 {
            return Err("Oversized save");
        }
        let save: Save = serde_json::from_str(raw).map_err(|_| "Unreadable save")?;
        if save.schema_version != 1
            || save.content_version != 1
            || save.seed != 0
            || save.history.len() > 8192
            || save.history.len() != save.revision as usize
        {
            return Err("Incompatible save");
        }
        let mut state = Campaign::default();
        for item in &save.history {
            state.apply(item)?;
        }
        Ok(Self {
            state,
            history: save.history,
        })
    }
}
