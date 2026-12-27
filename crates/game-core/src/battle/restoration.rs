// Campaign-local progress. Only accepted commands reach the journal.
// The same functions rebuild progress from pre-Act-II saves.
use super::*;
use std::collections::BTreeMap;

#[derive(Deserialize)]
struct Gear {
    id: String,
    slot: String,
    stat: String,
    bonus: u8,
    gate: usize,
    only: Option<String>,
}
#[derive(Deserialize)]
struct Recruit {
    id: String,
    price: i32,
    stats: [u8; 4],
}
#[derive(Deserialize)]
struct Catalog {
    gear: Vec<Gear>,
    recruits: Vec<Recruit>,
}
fn catalog() -> &'static Catalog {
    static DATA: OnceLock<Catalog> = OnceLock::new();
    DATA.get_or_init(|| {
        serde_json::from_str(include_str!(
            "../../../../content/campaigns/restoration.json"
        ))
        .expect("invalid restoration rules")
    })
}
pub(super) fn attributes(kind: &str) -> [u8; 4] {
    match kind {
        "Cart" => [0, 20, 2, 0],
        "Site" => [0, 12, 0, 0],
        _ => {
            catalog()
                .recruits
                .iter()
                .find(|r| r.id == kind)
                .expect("invalid deployment")
                .stats
        }
    }
}

#[derive(Clone, Serialize, Debug)]
pub(super) struct Entry {
    label: String,
    gold: i32,
    materials: i32,
    xp: u32,
}
#[derive(Clone, Serialize, Debug)]
#[serde(rename_all = "camelCase")]
pub(super) struct Realm {
    gold: i32,
    materials: i32,
    xp: u32,
    level: u8,
    cap: u8,
    rank: &'static str,
    training: u8,
    skill_points: u8,
    rally: u8,
    trained: [u8; 6],
    pub(super) equipped: BTreeMap<String, String>,
    upgrades: Vec<String>,
    masterwork: Vec<String>,
    imperial: Vec<String>,
    supreme: Vec<String>,
    pub(super) south: siam::Court,
    pub(super) lead: String,
    pub(super) chiang: Option<bool>,
    accords: Option<east::Pacts>,
    pub(super) archers: bool,
    pub(super) pass_supply: u8,
    region: Option<north::Region>,
    siege_workshop: bool,
    hired: Vec<String>,
    pub(super) reserve: Option<String>,
    survivals: BTreeMap<String, u8>,
    ledger: Vec<Entry>,
    pub(super) supplies: bool,
    pub(super) districts: u8,
    pub(super) council: bool,
}
impl Default for Realm {
    fn default() -> Self {
        Self {
            gold: 0,
            materials: 0,
            xp: 0,
            level: 1,
            cap: 5,
            rank: "Field officer",
            training: 0,
            skill_points: 0,
            rally: 1,
            trained: [0; 6],
            equipped: BTreeMap::new(),
            upgrades: vec![],
            masterwork: vec![],
            imperial: vec![],
            supreme: vec![],
            south: siam::Court::default(),
            lead: "U02".into(),
            chiang: None,
            accords: None,
            archers: false,
            region: None,
            pass_supply: 0,
            siege_workshop: false,
            hired: vec![],
            reserve: None,
            survivals: BTreeMap::new(),
            ledger: vec![],
            supplies: false,
            districts: 0,
            council: false,
        }
    }
}
impl Realm {
    pub(super) fn rally_amount(&self) -> u8 {
        [10, 13, 15][self.rally as usize - 1]
    }
    fn post(&mut self, label: String, gold: i32, materials: i32, xp: u32) -> Check<()> {
        if self.gold + gold < 0 || self.materials + materials < 0 {
            return Err("Not enough gold or materials");
        }
        self.gold += gold;
        self.materials += materials;
        self.xp += xp;
        self.ledger.push(Entry {
            label,
            gold,
            materials,
            xp,
        });
        while self.level < self.cap {
            let cost = 50 + 10 * (self.level as u32 - 1);
            if self.xp < cost {
                break;
            }
            self.xp -= cost;
            self.level += 1;
            self.training += 1;
            if self.level % 5 == 0 {
                self.skill_points += 1;
            }
        }
        Ok(())
    }
    pub(super) fn award(&mut self, b: &Battle) -> Check<()> {
        let id = b.mission + 1;
        if id == 5 {
            self.rank = "Captain";
            self.cap = 10;
        }
        if id == 9 {
            self.rank = "Commander";
            self.cap = 20;
            self.council = true;
        }
        if id == 11 {
            self.siege_workshop = true;
        }
        if id == 12 {
            self.pass_supply = b.north.food.unwrap_or(0);
        }
        if id == 13 {
            self.rank = "Royal General";
            self.cap = 30;
            self.region = Some(b.north.region.clone());
        }
        if id == 15 {
            self.chiang = Some(b.pacts.tribute[0]);
        }
        if id == 16 {
            for (i, name) in ["Chiang Mai", "Keng Tung"].iter().enumerate() {
                let amount = b.pacts.income[i];
                self.post(format!("B16 · {name} · Tribute"), amount, 0, 0)?;
            }
            self.accords = Some(b.pacts.clone());
        }
        if id == 17 {
            self.rank = "Imperial Marshal";
            self.cap = 40;
        }
        for u in &b.units {
            if !u.enemy
                && u.hp > 0
                && !matches!(u.id.as_str(), "king" | "bayin" | "cart")
                && u.kind != "Site"
            {
                *self.survivals.entry(u.id.clone()).or_default() += 1;
            }
        }
        let mut optional = 0;
        match id {
            18 => {
                self.south = b.court.clone();
                self.south.resistance = self.south.starting_resistance();
            }
            20 => {
                self.south.compact = b.court.compact;
                self.south.resistance = self.south.starting_resistance();
            }
            21 => {
                self.south.rescued = b.court.rescued;
                self.south.resistance = b.court.resistance;
                optional = u32::from(b.court.rescued);
            }
            23 => {
                self.rank = "Supreme Commander";
                self.cap = 45;
                optional = b
                    .units
                    .iter()
                    .filter(|u| u.kind == "Site" && u.hp > 0)
                    .count() as u32;
            }
            _ => {}
        }
        if id == 7 {
            self.supplies = b.units.iter().any(|u| u.id == "cart" && u.hp >= 60);
            optional = u32::from(self.supplies);
        }
        if id == 8 {
            self.districts = b
                .units
                .iter()
                .filter(|u| u.kind == "Site" && u.hp > 0)
                .count() as u8;
            optional = self.districts as u32;
        }
        let finale = u32::from(id == 4 || id == 9 || id == 13 || id == 17 || id == 23);
        let xp = if id <= 4 {
            120
        } else if id <= 9 {
            240
        } else if id >= 18 {
            600
        } else if id >= 14 {
            480
        } else {
            360
        };
        self.post(
            format!("B{id:02} · First victory"),
            150 + (30 * optional + 100 * finale) as i32,
            20 + (5 * optional + 10 * finale) as i32,
            xp + 30 * optional + 100 * finale,
        )?;
        if id == 4 {
            self.post("Fall of the court".into(), -self.gold, -self.materials, 0)?;
        }
        Ok(())
    }
    fn gear(&self, id: &str, cleared: usize) -> Check<&'static Gear> {
        catalog()
            .gear
            .iter()
            .find(|g| g.id == id && g.gate <= cleared && (id != "W12" || self.south.drum))
            .ok_or("Item unavailable in this era")
    }
    pub(super) fn bonus(&self, stat: &str, kind: &str) -> u8 {
        catalog()
            .gear
            .iter()
            .filter(|g| {
                g.only.as_deref().map_or(true, |class| class == kind)
                    && g.stat == stat
                    && self.equipped.get(&g.slot) == Some(&g.id)
            })
            .map(|g| {
                if self.supreme.contains(&g.id) {
                    g.bonus * 2
                } else if self.imperial.contains(&g.id) {
                    (g.bonus * 7 + 2) / 4
                } else if self.masterwork.contains(&g.id) {
                    (g.bonus * 3 + 1) / 2
                } else if self.upgrades.contains(&g.id) {
                    (g.bonus * 5 + 2) / 4
                } else {
                    g.bonus
                }
            })
            .sum()
    }
    pub(super) fn prepare_unit(&self, u: &mut Unit) {
        if u.enemy || u.kind == "Site" || u.kind == "Cart" {
            return;
        }
        if u.id == "bayin" {
            u.atk += self.bonus("attack", &u.kind);
            u.def += self.bonus("defense", &u.kind);
            u.morale += self.bonus("morale", &u.kind);
            u.kit = self
                .equipped
                .values()
                .filter(|id| {
                    catalog().gear.iter().any(|g| {
                        g.id.as_str() == id.as_str() && g.only.as_ref().is_none_or(|k| *k == u.kind)
                    })
                })
                .cloned()
                .collect();
            return;
        }
        let survived = self.survivals.get(&u.id).copied().unwrap_or_default();
        // Elite replaces, rather than stacks with, the Veteran defense bonus.
        if survived >= 4 && self.cap >= 30 {
            u.grade = "Elite";
            u.atk = scaled(u.atk, 108);
            u.def = scaled(u.def, 108);
            u.morale += 5;
        } else if survived >= 2 {
            u.grade = "Veteran";
            u.def = scaled(u.def, 105);
            u.morale += 5;
        }
    }
    pub(super) fn prepare(
        &mut self,
        cleared: usize,
        action: &Action,
        stats: &mut [u8; 6],
    ) -> Check<()> {
        if cleared < 5 {
            return Err("Complete B05 to open the treasury");
        }
        match action {
            Action::Assign { kind, confirm } => {
                let gate = match kind.as_str() {
                    "U02" | "U04" => 10,
                    "U05" => 14,
                    "U06" => 15,
                    "U07" => 18,
                    _ => return Err("Unknown formation"),
                };
                if cleared < gate {
                    return Err("Command formation locked");
                }
                if self.lead == *kind {
                    return Err("Already commanding this formation");
                }
                for slot in ["weapon", "mount"] {
                    if let Some(id) = self.equipped.get(slot) {
                        if self
                            .gear(id, cleared)?
                            .only
                            .as_ref()
                            .is_some_and(|k| k != kind)
                        {
                            if !confirm {
                                return Err("Confirm removal of incompatible gear");
                            }
                            self.equipped.remove(slot);
                        }
                    }
                }
                self.archers = kind == "U04";
                self.lead = kind.clone();
            }
            Action::Equip { slot, item } => {
                if let Some(id) = item {
                    if self.gear(id, cleared)?.slot != *slot {
                        return Err("Incompatible equipment slot");
                    }
                    if id != "W08"
                        && self
                            .gear(id, cleared)?
                            .only
                            .as_ref()
                            .is_some_and(|k| *k != self.lead)
                    {
                        return Err("Assign the matching formation first");
                    }
                    self.equipped.insert(slot.clone(), id.clone());
                } else if self.equipped.remove(slot).is_none() {
                    return Err("Slot already empty");
                }
            }
            Action::Upgrade { item } => {
                if cleared < 9 {
                    return Err("Workshop requires B09");
                }
                self.gear(item, cleared)?;
                if self.supreme.contains(item) {
                    return Err("Already at level 5");
                }
                if self.imperial.contains(item) {
                    if cleared < 23 {
                        return Err("Level 5 requires B23");
                    }
                    self.post(format!("{item} · Level 5"), -450, -55, 0)?;
                    self.supreme.push(item.clone());
                } else if self.masterwork.contains(item) {
                    if cleared < 17 {
                        return Err("Level 4 requires B17");
                    }
                    self.post(format!("{item} · Level 4"), -280, -35, 0)?;
                    self.imperial.push(item.clone());
                } else if self.upgrades.contains(item) {
                    if cleared < 13 {
                        return Err("Level 3 requires B13");
                    }
                    self.post(format!("{item} · Level 3"), -160, -20, 0)?;
                    self.masterwork.push(item.clone());
                } else {
                    self.post(format!("{item} · Level 2"), -80, -10, 0)?;
                    self.upgrades.push(item.clone());
                }
            }
            Action::Train { stat } => {
                let index = *stat as usize;
                if self.training == 0 || index >= stats.len() || stats[index] >= 100 {
                    return Err("Training unavailable");
                }
                self.training -= 1;
                self.trained[index] += 1;
                stats[index] += 1;
            }
            Action::ImproveRally => {
                if self.rally >= 3 || self.skill_points == 0 {
                    return Err("No further skill training available");
                }
                self.skill_points -= 1;
                self.rally += 1;
            }
            Action::Recruit { kind } | Action::RecruitEast { kind, .. } => {
                match action {
                    Action::RecruitEast { region, .. }
                        if kind == "U06"
                            && region == "Chiang Mai"
                            && cleared >= 15
                            && self.chiang.is_some() => {}
                    Action::Recruit { .. }
                        if kind == "U07" && cleared < 18 || kind == "U08" && cleared < 20 =>
                    {
                        return Err("Specialist company locked")
                    }
                    Action::Recruit { .. } if kind != "U06" => {}
                    _ => return Err("Recruit elephants at Chiang Mai after B15"),
                }
                if cleared < 9 {
                    return Err("Recruitment requires B09");
                }
                let entry = catalog()
                    .recruits
                    .iter()
                    .find(|r| r.id == *kind)
                    .ok_or("Ineligible troop class")?;
                if self.hired.contains(kind) {
                    return Err("Company already recruited");
                }
                self.post(format!("Recruit {kind}"), -entry.price, 0, 0)?;
                self.hired.push(kind.clone());
                self.reserve = Some(kind.clone());
            }
            Action::Reserve { kind } => {
                if kind.as_ref().is_some_and(|k| !self.hired.contains(k)) {
                    return Err("Recruit this company first");
                }
                self.reserve = kind.clone();
            }
            Action::Trade => {
                if cleared < 8 {
                    return Err("Market requires B08");
                }
                self.post("Pegu market · Sell materials".into(), 35, -10, 0)?;
            }
            _ => return Err("Not a preparation order"),
        }
        Ok(())
    }
}
fn scaled(n: u8, percent: u16) -> u8 {
    ((n as u16 * percent + 50) / 100) as u8
}

impl Battle {
    pub(super) fn restore_districts(&mut self) {
        if self.mission != 8 {
            return;
        }
        for (i, pos) in missions()[8].goals.iter().take(2).enumerate() {
            if !self.restored[i]
                && self
                    .units
                    .iter()
                    .any(|u| u.hp > 0 && !u.enemy && u.at == *pos)
            {
                self.restored[i] = true;
                self.stability += 20;
            }
        }
    }
    pub(super) fn can_resolve(&self) -> bool {
        let gate = missions()[self.mission].goals.last();
        self.units
            .iter()
            .any(|u| u.id == "bayin" && u.hp > 0 && Some(&u.at) == gate)
            && (self.mission == 5
                || self.mission == 14
                || (self.mission == 8 && self.stability >= 60))
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn level_three_cost_and_rounding() {
        let mut realm = Realm {
            gold: 159,
            materials: 20,
            upgrades: vec!["W01".into()],
            ..Default::default()
        };
        let action = Action::Upgrade { item: "W01".into() };
        let mut stats = BASE;
        assert!(realm.prepare(13, &action, &mut stats).is_err());
        assert_eq!(
            (realm.gold, realm.materials, realm.ledger.len()),
            (159, 20, 0)
        );
        realm.gold = 160;
        assert!(realm.prepare(12, &action, &mut stats).is_err());
        realm.prepare(13, &action, &mut stats).unwrap();
        assert_eq!((realm.gold, realm.materials), (0, 0));
        realm.equipped.insert("weapon".into(), "W01".into());
        assert_eq!(realm.bonus("attack", "U02"), 5);
        assert!(realm.prepare(13, &action, &mut stats).is_err());
    }
    #[test]
    fn elite_requires_both_gates_and_replaces_veteran_defense() {
        for (count, cap, grade, attack, defense) in [
            (3, 30, "Veteran", 65, 32),
            (4, 20, "Veteran", 65, 32),
            (4, 30, "Elite", 70, 32),
        ] {
            let mut state = Campaign {
                cleared: 13,
                ..Default::default()
            };
            state.realm.survivals.insert("bow".into(), count);
            state.realm.cap = cap;
            state.start(10).unwrap();
            let battle = state.battle.unwrap();
            let unit = battle.units.iter().find(|u| u.id == "bow").unwrap();
            assert_eq!(
                (unit.grade, unit.atk, unit.def, unit.morale),
                (grade, attack, defense, 85)
            )
        }
    }
}
