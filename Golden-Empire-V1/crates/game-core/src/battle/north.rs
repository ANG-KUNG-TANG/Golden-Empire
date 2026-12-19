// Act III. No graphical state or wall clock enters the campaign journal.
use super::*;
#[derive(Clone, Serialize, Debug)]
pub(super) struct Region {
    owner: &'static str,
    ruler: &'static str,
    pub(super) relationship: &'static str,
    contested: bool,
    loyalty: u8,
    pub(super) stability: u8,
    pub(super) supply: u8,
}
impl Default for Region {
    fn default() -> Self {
        Self {
            owner: "Local court",
            ruler: "Council delegate",
            relationship: "Independent",
            contested: true,
            loyalty: 30,
            stability: 40,
            supply: 0,
        }
    }
}

#[derive(Clone, Serialize, Debug, Default)]
pub(super) struct North {
    pub(super) food: Option<u8>,
    pub(super) depot: bool,
    pub(super) breached: bool,
    pub(super) control: [i8; 2],
    pub(super) region: Region,
    pub(super) relief: bool,
    pub(super) oath: bool,
}

impl North {
    pub(super) fn council(&mut self, action: &Action, learned: bool) -> Check<bool> {
        let region = &mut self.region;
        match action {
            Action::Settle if region.contested => region.contested = false,
            Action::Terms { tribute } if region.relationship == "Independent" => {
                region.relationship = if *tribute { "Tributary" } else { "Allied" };
                region.stability += if *tribute { 15 } else { 10 };
                if !tribute {
                    region.loyalty += 10
                }
            }
            Action::Relief if !self.relief => {
                self.relief = true;
                region.stability += 10;
                region.loyalty += 5;
            }
            Action::Oath
                if learned
                    && !self.oath
                    && (self.relief
                        || region.relationship != "Independent"
                        || !region.contested) =>
            {
                self.oath = true;
                region.loyalty += 10;
            }
            Action::Ratify => {
                if region.contested {
                    return Err("Resolve the boundary dispute first");
                }
                if region.stability < 60 || region.relationship == "Independent" {
                    return Err("Choose terms and reach 60 stability");
                }
                return Ok(true);
            }
            _ => return Err("Council action unavailable"),
        }
        Ok(false)
    }
}

impl Battle {
    pub(super) fn can_breach(&self, u: &Unit) -> bool {
        self.mission == 10
            && !self.north.breached
            && !u.enemy
            && u.hp > 0
            && u.kind == "U02"
            && !u.attacked
            && distance(u.at, missions()[10].goals[1]) == 1
    }
    pub(super) fn update_control(&mut self) {
        if !matches!(self.mission, 10 | 11 | 13 | 18) {
            return;
        }
        for (i, at) in missions()[self.mission].goals.iter().enumerate() {
            if let Some(u) = self.units.iter().find(|u| u.at == *at && u.hp > 0) {
                self.north.control[i] = if u.enemy { -1 } else { 1 }
            } else if self.mission == 10 {
                self.north.control[i] = 0;
            }
        }
    }
    pub(super) fn resupply(&mut self, actor: &str, path: &[usize]) {
        if self.mission == 9 && actor == "cart" && !self.north.depot && path.contains(&12) {
            self.north.depot = true;
            if let Some(food) = &mut self.north.food {
                *food += 3
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn ratification_needs_authority_and_threshold() {
        let mut n = North::default();
        n.region.relationship = "Allied";
        n.region.stability = 60;
        assert!(n.council(&Action::Ratify, false).is_err());
        n.council(&Action::Settle, false).unwrap();
        n.region.stability = 59;
        assert!(n.council(&Action::Ratify, false).is_err());
        n.region.stability = 60;
        assert!(n.council(&Action::Ratify, false).unwrap());
    }
}
