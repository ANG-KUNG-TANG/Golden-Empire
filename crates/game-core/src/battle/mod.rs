mod board;
mod combat;
mod east;
mod north;
mod restoration;
mod siam;
use restoration::Realm;
const BASE: [u8; 6] = [98, 92, 85, 97, 91, 95];
use board::{distance, routes};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::sync::OnceLock;

#[derive(Deserialize)]
struct Mission {
    food: Option<u8>,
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
    reload: u8,
    siege: u8,
    grade: &'static str,
    kit: Vec<String>,
}
#[derive(Clone, Serialize, Debug)]
pub struct Battle {
    court: siam::Court,
    north: north::North,
    pacts: east::Pacts,
    mission: usize,
    turn: u8,
    cooldown: u8,
    held: u8,
    rallied: bool,
    resolved: bool,
    stability: u8,
    restored: [bool; 2],
    units: Vec<Unit>,
    tutorial: bool,
    result: Option<&'static str>,
    reward: bool,
}
#[derive(Clone, Serialize, Debug)]
pub struct Campaign {
    cleared: usize,
    realm: Realm,
    command: bool,
    stats: [u8; 6],
    weapon: Option<String>,
    battle: Option<Battle>,
}
impl Default for Campaign {
    fn default() -> Self {
        Self {
            cleared: 0,
            realm: Realm::default(),
            command: false,
            stats: BASE,
            weapon: None,
            battle: None,
        }
    }
}

#[derive(Clone, Serialize, Deserialize, Debug)]
#[serde(tag = "type", content = "payload", deny_unknown_fields)]
pub enum Action {
    Reply { envoy: bool },
    Prepare { stores: bool },
    Compact { lenient: bool },
    Coordinate { a: String, b: String },
    Start { mission: String },
    Leave,
    Restart,
    EndTurn,
    Rally,
    Breach { actor: String },
    Assign { kind: String, confirm: bool },
    Pact { court: u8, tribute: bool },
    RecruitEast { kind: String, region: String },
    Aid,
    Settle,
    Terms { tribute: bool },
    Relief,
    Oath,
    Ratify,
    Negotiate,
    Appoint,
    Equip { slot: String, item: Option<String> },
    Upgrade { item: String },
    Train { stat: u8 },
    ImproveRally,
    Recruit { kind: String },
    Reserve { kind: Option<String> },
    Trade,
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
        if m >= missions().len() || m > self.cleared {
            return Err("Mission locked");
        }
        let mut deployment = missions()[m].deployment.clone();
        let south = (18..=22).contains(&m);
        let east = matches!(m, 13 | 14 | 16);
        if (9..12).contains(&m) || east || south {
            // Assign one existing company. A missing mounted unit falls back to infantry.
            let captain = match self.realm.lead.as_str() {
                "U04" if !south => Some("bow"),
                "U07" if south => Some("shot"),
                "U05" if east || south => Some("horse"),
                "U06" if m == 16 => Some("tusk"),
                _ => None,
            };
            if let Some(captain) = captain {
                for (id, _, _) in &mut deployment {
                    if id == "bayin" {
                        *id = "guard".into()
                    } else if id == captain {
                        *id = "bayin".into()
                    }
                }
            }
        }
        if (4..12).contains(&m) || east || south {
            if let Some(kind) = &self.realm.reserve {
                if match kind.as_str() {
                    "U06" => east,
                    "U07" => south,
                    "U08" => m >= 20,
                    _ => true,
                } {
                    deployment.push(("reserve".into(), kind.clone(), 18));
                }
            }
        }
        let stats = if m < 4 { BASE } else { self.stats };
        // One W08. Scenario companies are deployed before the optional reserve.
        let mut cannon = self.realm.bonus("siege", "U08");
        let units = deployment
            .into_iter()
            .map(|(id, kind, at)| {
                let enemy = !matches!(
                    id.as_str(),
                    "bayin"
                        | "cart"
                        | "guard"
                        | "spear"
                        | "bow"
                        | "king"
                        | "horse"
                        | "tusk"
                        | "shot"
                        | "gun"
                        | "ally"
                        | "refuge"
                        | "ward"
                        | "market"
                        | "reserve"
                        | "watch"
                );
                let [mut atk, mut def, speed, range] = restoration::attributes(&kind);
                if id == "bayin" {
                    atk += stats[1] / 10;
                    def += stats[2] / 10;
                }
                let mut unit = Unit {
                    enemy,
                    at,
                    hp: 100,
                    morale: 80,
                    atk,
                    reload: 0,
                    siege: 0,
                    def: if matches!(m, 16 | 22) && kind == "Site" {
                        45
                    } else {
                        def
                    },
                    speed: if matches!(id.as_str(), "king" | "garrison" | "marksmen" | "warden") {
                        0
                    } else {
                        speed
                    },
                    range: if id == "king" { 0 } else { range as i32 },
                    moved: false,
                    attacked: false,
                    grade: "Recruit",
                    kit: vec![],
                    id,
                    kind: kind.clone(),
                };
                if m >= 4 {
                    self.realm.prepare_unit(&mut unit);
                    if m >= 19 && !unit.enemy && unit.kind == "U08" && cannon > 0 {
                        unit.siege = std::mem::take(&mut cannon);
                        unit.kit.push("W08".into());
                    }
                    if !unit.enemy && unit.range > 0 {
                        unit.morale = (unit.morale + self.realm.south.morale_bonus(m)).min(100);
                    }
                }
                unit
            })
            .collect();
        let mut north = north::North {
            food: missions()[m].food,
            ..Default::default()
        };
        north.region.supply = self.realm.pass_supply;
        if m == 10 {
            north.control[1] = -1;
        }
        if m == 18 && self.realm.south.stores == Some(true) {
            north.food = Some(8)
        }
        let mut court = siam::Court::default();
        if m == 20 {
            court.resistance = self.realm.south.starting_resistance();
        }
        self.battle = Some(Battle {
            court,
            north,
            pacts: if m == 15 {
                east::Pacts::open(self.realm.chiang.unwrap_or(false))
            } else {
                east::Pacts::default()
            },
            mission: m,
            turn: 1,
            cooldown: 0,
            held: 0,
            rallied: false,
            resolved: false,
            stability: if m == 12 {
                40
            } else if m == 8 {
                20 + 2 * (stats[3] - BASE[3] + stats[4] - BASE[4])
            } else {
                0
            },
            restored: [false; 2],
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
            Action::Assign { .. }
            | Action::Equip { .. }
            | Action::Upgrade { .. }
            | Action::Train { .. }
            | Action::ImproveRally
            | Action::Recruit { .. }
            | Action::RecruitEast { .. }
            | Action::Reserve { .. }
            | Action::Trade => {
                if self.battle.as_ref().is_some_and(|b| b.result.is_none()) {
                    return Err("Finish the battle before preparing");
                }
                self.realm.prepare(self.cleared, action, &mut self.stats)?;
            }
            Action::Leave if self.battle.is_some() => self.battle = None,
            Action::Restart => self.start(self.battle.as_ref().ok_or("No battle")?.mission)?,
            _ => {
                let b = self.battle.as_mut().ok_or("No battle")?;
                if b.result.is_some() {
                    return Err("Battle over");
                }
                let map = &missions()[b.mission];
                let stats = if b.mission < 4 { &BASE } else { &self.stats };
                if b.mission == 17 {
                    b.resolved = b.court.debate(action)?;
                } else if b.mission == 15 {
                    b.resolved = b.pacts.council(action)?;
                } else if b.mission == 12 {
                    b.resolved = b.north.council(action, self.cleared >= 13)?;
                    b.stability = b.north.region.stability;
                } else {
                    match action {
                        Action::Compact { lenient } if b.mission == 19 && b.occupies_goals() => {
                            b.court.compact = Some(*lenient);
                            b.resolved = true;
                        }
                        Action::Coordinate { a, b: other } if self.cleared >= 22 => {
                            b.coordinate(a, other)?
                        }
                        Action::Breach { actor } => {
                            let i = b.friendly(actor)?;
                            if !b.can_breach(&b.units[i]) {
                                return Err("Move available infantry next to H3");
                            }
                            b.units[i].attacked = true;
                            b.north.breached = true;
                        }
                        Action::Move { actor, to } => {
                            let i = b.friendly(actor)?;
                            let route = routes(b, map, i)
                                .into_iter()
                                .find(|r| r.path.last() == Some(to))
                                .ok_or("Choose a reachable hex")?;
                            b.resupply(actor, &route.path);
                            b.advance(i, route, &mut events);
                            if b.mission == 20 && actor == "cart" && *to == 43 {
                                b.court.rescued = true;
                                b.units[i].speed = 0;
                                b.court.resistance = b.court.resistance.saturating_sub(20);
                            }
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
                            b.strike(i, j, stats, &mut events)?;
                        }
                        Action::Rally => {
                            if b.mission == 0 || b.cooldown > 0 {
                                return Err("Rally unavailable");
                            }
                            let amount = if b.mission < 4 {
                                10
                            } else {
                                self.realm.rally_amount()
                            };
                            let origin = b.units[b.friendly("bayin")?].at;
                            let mut targets = Vec::new();
                            for ally in &mut b.units {
                                if !ally.enemy
                                    && ally.id != "bayin"
                                    && ally.kind != "Site"
                                    && ally.kind != "Cart"
                                    && ally.hp > 0
                                    && ally.morale < 100
                                    && distance(origin, ally.at) <= 2
                                {
                                    ally.morale = (ally.morale + amount).min(100);
                                    targets.push(ally.id.clone());
                                }
                            }
                            if targets.is_empty() {
                                return Err("No allies in range");
                            }
                            b.cooldown = 3;
                            b.rallied = true;
                            events.push(json!({"type":"rally","actorId":"bayin","targetIds":targets,"payload":amount}));
                        }
                        Action::Terms { tribute } if b.mission == 14 && b.can_resolve() => {
                            b.pacts.tribute[0] = *tribute;
                            b.resolved = true;
                        }
                        Action::Aid if b.mission == 16 && b.occupies_goals() && !b.resolved => {
                            b.resolved = true;
                            for u in &mut b.units {
                                if u.kind == "Site" {
                                    u.hp = (u.hp + 25).min(100)
                                }
                            }
                        }
                        Action::Negotiate if b.mission == 5 && b.can_resolve() => {
                            b.resolved = true;
                        }
                        Action::Appoint if b.mission == 8 && b.can_resolve() => {
                            b.resolved = true;
                        }
                        Action::EndTurn => {
                            b.enemy_turn(stats, &mut events)?;
                            b.report();
                            if !b.lost() {
                                if let Some(food) = &mut b.north.food {
                                    *food = food.saturating_sub(1);
                                }
                            }
                            b.cooldown = b.cooldown.saturating_sub(1);
                            if b.mission == 3 {
                                b.held = if b.occupies_goals() { b.held + 1 } else { 0 };
                            }
                        }
                        _ => return Err("Unavailable during a battle"),
                    }
                }
                b.update_control();
                b.restore_districts();
                let end = matches!(action, Action::EndTurn);
                if b.lost() || b.north.food == Some(0) {
                    b.result = Some("defeat")
                } else if b.won(end) {
                    b.result = Some("victory");
                    if self.cleared == b.mission {
                        self.realm.award(b)?;
                        self.cleared += 1;
                        if self.cleared == 1 {
                            self.weapon = Some("W01".into())
                        }
                        self.command = true;
                        b.reward = true;
                    }
                    if b.mission == 22 && b.districts_safe() && !self.realm.south.drum {
                        self.realm.south.drum = true;
                        b.court.drum = true;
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
        self.court.resistance >= 100
            || self.friendly("bayin").is_err()
            || self.friendly(&missions()[self.mission].protect).is_err()
            || (self.mission == 16 && self.friendly("market").is_err())
    }
    fn occupies_goals(&self) -> bool {
        missions()[self.mission].goals.iter().all(|n| {
            self.units
                .iter()
                .any(|u| !u.enemy && u.hp > 0 && u.at == *n)
        })
    }
    fn won(&self, end: bool) -> bool {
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
            4 => end && self.turn >= 5 && self.rallied,
            5 | 8 | 12 | 14 | 15 | 17 | 19 => self.resolved,
            16 => self.resolved && end && self.turn >= 4,
            9 => {
                end && self
                    .units
                    .iter()
                    .any(|u| u.id == "cart" && u.at == 26 && u.hp > 0)
            }
            20 => {
                end && self.turn >= 4
                    && self
                        .units
                        .iter()
                        .any(|u| !u.enemy && u.range > 0 && u.hp > 0 && u.at == 21)
            }
            21 => self.units.iter().all(|u| !u.enemy || u.hp == 0),
            22 => self.occupies_goals(),
            10 | 11 | 13 | 18 => end && self.north.control == [1, 1],
            6 | 7 => self.units.iter().any(|u| {
                !u.enemy
                    && u.range > 0
                    && u.hp > 0
                    && missions()[self.mission].goals.contains(&u.at)
            }),
            _ => false,
        }
    }
    fn options(&self, stats: &[u8; 6]) -> Value {
        let mut options = json!({});
        if self.result.is_some() || matches!(self.mission, 12 | 15 | 17) {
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
            options[&u.id] = json!({"breach":self.can_breach(u),"moves":routes(self,&missions()[self.mission],i),"attacks":attacks});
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
         "options":self.state.battle.as_ref().map(|b|b.options(if b.mission<4{&BASE}else{&self.state.stats}))})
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

        if let Some(b) = &self.state.battle {
            if let Some(result) = b.result.filter(|_| {
                !matches!(
                    command.action,
                    Action::Assign { .. }
                        | Action::Equip { .. }
                        | Action::Upgrade { .. }
                        | Action::Train { .. }
                        | Action::ImproveRally
                        | Action::Recruit { .. }
                        | Action::RecruitEast { .. }
                        | Action::Reserve { .. }
                        | Action::Trade
                )
            }) {
                let index = events.len();
                events.push(json!({"id":format!("{next}-{index}"),"sequence":index,"type":result,"actorId":"bayin","targetIds":[],"payload":b.reward}));
            }
        }
        self.history.push(command.action);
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
