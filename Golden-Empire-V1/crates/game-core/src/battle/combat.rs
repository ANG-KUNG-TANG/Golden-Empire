use super::board::{tile, Route};
use super::*;

impl Battle {
    pub(super) fn advance(&mut self, i: usize, r: Route, events: &mut Events) {
        let u = &mut self.units[i];
        u.at = *r.path.last().unwrap();
        u.moved = true;
        events.push(json!({"type":"move","actorId":u.id,"targetIds":[],"payload":r.path}));
    }
    // Integer arithmetic. Only this function supplies both forecasts and actual damage.
    pub(super) fn damage(&self, i: usize, j: usize, stats: &[u8; 6]) -> Option<u8> {
        let a = &self.units[i];
        let t = &self.units[j];
        if a.hp == 0
            || t.hp == 0
            || a.enemy == t.enemy
            || a.attacked
            || a.reload > 0
            || (self.court.rescued && t.id == "cart")
            || distance(a.at, t.at) > a.range
        {
            return None;
        }
        let defense = match tile(&missions()[self.mission], t.at) {
            b'f' => 110,
            b't' if !self.north.breached => 125,
            b'o' => 115,
            _ => 100,
        };
        let formation = if !a.enemy
            && self
                .units
                .iter()
                .any(|u| u.id == "bayin" && u.hp > 0 && distance(a.at, u.at) == 1)
        {
            stats[0] as i32 / 10
        } else {
            0
        };
        let mut power = a.atk as i32;
        if tile(&missions()[self.mission], t.at) == b't' {
            power += a.siege as i32;
        }
        if self.court.linked.contains(&a.id) {
            power = (power * 108 + 50) / 100;
        }
        let attack = (power * (84 + a.morale as i32 / 5 + formation) + 50) / 100;
        let hit = attack - (t.def as i32 * defense + 150) / 300;
        Some((hit.clamp(10, 100) as u8).min(t.hp))
    }
    pub(super) fn strike(
        &mut self,
        i: usize,
        j: usize,
        stats: &[u8; 6],
        events: &mut Events,
    ) -> Check<()> {
        let amount = self.damage(i, j, stats).ok_or("Target unavailable")?;
        self.units[i].attacked = true;
        if matches!(self.units[i].kind.as_str(), "U07" | "U08") {
            self.units[i].reload = 2;
        }
        let a = self.units[i].id.clone();
        let t = &mut self.units[j];
        t.hp -= amount;
        let loss = match t.id.as_str() {
            "bayin" => 15 - stats[5] / 10,
            "king" => 7,
            _ => 15,
        };
        t.morale = t.morale.saturating_sub(loss);
        events.push(json!({"type":"attack","actorId":a,"targetIds":[t.id],"payload":amount}));
        Ok(())
    }
    pub(super) fn enemy_turn(&mut self, stats: &[u8; 6], events: &mut Events) -> Check<()> {
        for i in 0..self.units.len() {
            let actor = &self.units[i];
            if !actor.enemy || actor.hp == 0 {
                continue;
            }
            if self.lost() {
                break;
            }
            let map = &missions()[self.mission];
            let mut choices = routes(self, map, i);
            choices.push(Route {
                path: vec![actor.at],
                cost: 0,
            });
            // Prefer an attack this turn, then vulnerable targets and shorter routes.
            let best = choices
                .iter()
                .flat_map(|r| {
                    let dest = *r.path.last().unwrap();
                    self.units
                        .iter()
                        .enumerate()
                        .filter(|(_, t)| {
                            !t.enemy && t.hp > 0 && !(self.court.rescued && t.id == "cart")
                        })
                        .map(move |(j, t)| {
                            let gap = distance(dest, t.at) - actor.range;
                            ((gap.max(0), t.hp, r.cost, j, dest), r, j)
                        })
                })
                .min_by_key(|x| x.0);
            if let Some((_, route, j)) = best {
                if route.cost > 0 {
                    self.advance(i, route.clone(), events)
                }
                if self.damage(i, j, stats).is_some() {
                    self.strike(i, j, stats, events)?
                }
            }
        }
        Ok(())
    }
}
