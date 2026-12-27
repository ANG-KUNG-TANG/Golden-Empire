// All campaign outcomes are derived by replaying accepted commands.
use super::*;
#[derive(Default, Clone, Debug, Serialize)]
pub(super) struct Court {
    pub(super) envoy: Option<bool>,
    pub(super) stores: Option<bool>,
    pub(super) compact: Option<bool>,
    pub(super) oath: bool,
    pub(super) rescued: bool,
    pub(super) resistance: u8,
    pub(super) linked: Vec<String>,
    pub(super) cooldown: u8,
    pub(super) drum: bool,
}
impl Court {
    // Rebuild B21 from the original choices, even after an evacuation or replay.
    pub(super) fn starting_resistance(&self) -> u8 {
        let base = if self.envoy == Some(true) { 50 } else { 65 };
        base - 10 * u8::from(self.oath) + 15 * u8::from(self.compact == Some(false))
    }
    pub(super) fn morale_bonus(&self, mission: usize) -> u8 {
        match mission {
            18 => {
                5 * u8::from(self.envoy == Some(false)) + 10 * u8::from(self.stores == Some(false))
            }
            20 if self.compact == Some(false) => 10,
            _ => 0,
        }
    }
    pub(super) fn debate(&mut self, action: &Action) -> Check<bool> {
        match action {
            Action::Reply { envoy } if self.envoy.is_none() => self.envoy = Some(*envoy),
            Action::Prepare { stores } if self.envoy.is_some() && self.stores.is_none() => {
                self.stores = Some(*stores)
            }
            Action::Oath if self.envoy.is_some() && !self.oath => self.oath = true,
            Action::Ratify if self.stores.is_some() => return Ok(true),
            _ => return Err("Hear the reply, prepare and seal the orders"),
        }
        Ok(false)
    }
}
impl Battle {
    pub(super) fn coordinate(&mut self, a: &str, b: &str) -> Check<()> {
        let center = self.units[self.friendly("bayin")?].at;
        let first = &self.units[self.friendly(a)?];
        let second = &self.units[self.friendly(b)?];
        if self.mission < 18
            || self.court.cooldown != 0
            || first.kind == second.kind
            || [first, second]
                .iter()
                .any(|u| u.attacked || u.reload > 0 || u.range == 0 || distance(center, u.at) != 1)
        {
            return Err("Choose two ready companies of different classes next to your commander");
        }
        self.court.linked = vec![a.into(), b.into()];
        self.court.cooldown = 3;
        Ok(())
    }
    pub(super) fn report(&mut self) {
        if self.mission == 20 {
            let held = self
                .units
                .iter()
                .any(|u| !u.enemy && u.hp > 0 && u.range > 0 && u.at == 21);
            self.court.resistance = if held {
                self.court.resistance.saturating_sub(10)
            } else {
                self.court.resistance + 10
            };
        }
        self.court.linked.clear();
        self.court.cooldown = self.court.cooldown.saturating_sub(1);
        for u in &mut self.units {
            u.reload = u.reload.saturating_sub(1);
        }
    }
    pub(super) fn districts_safe(&self) -> bool {
        self.friendly("ward").is_ok() && self.friendly("market").is_ok()
    }
}
