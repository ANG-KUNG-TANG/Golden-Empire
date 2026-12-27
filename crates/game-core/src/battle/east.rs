// Agreement time runs only at the eastern council. Keep provisional income here
// until the first victory so retries, failed streaks and replays cannot mint gold.
use super::*;

#[derive(Default, Clone, Debug, Serialize)]
pub(super) struct Pacts {
    pub(super) turns: [u8; 2],
    pub(super) tribute: [bool; 2],
    pub(super) income: [i32; 2],
    pub(super) loyalty: [u8; 2],
    pub(super) streak: u8,
    audience: bool,
    oath: bool,
}
impl Pacts {
    pub(super) fn open(chiang: bool) -> Self {
        Self {
            turns: [2, 0],
            tribute: [chiang, false],
            loyalty: [if chiang { 40 } else { 50 }, 40],
            ..Self::default()
        }
    }
    pub(super) fn council(&mut self, action: &Action) -> Check<bool> {
        match action {
            Action::Pact { court, tribute } => {
                let i = *court as usize;
                if i > 1 || self.audience || self.turns[i] >= 4 {
                    return Err("Audience unavailable");
                }
                self.audience = true;
                self.turns[i] = 4;
                self.tribute[i] = *tribute;
                self.loyalty[i] = if *tribute { 40 } else { 50 } + if self.oath { 10 } else { 0 };
            }
            Action::Oath if self.audience && !self.oath => {
                self.oath = true;
                for loyalty in &mut self.loyalty {
                    *loyalty += 10
                }
            }
            Action::EndTurn => {
                self.audience = false;
                if self.turns.contains(&0) {
                    self.streak = 0;
                    self.income = [0; 2];
                } else {
                    self.streak += 1;
                    for i in 0..2 {
                        if self.tribute[i] {
                            self.income[i] += 25
                        }
                    }
                }
                for t in &mut self.turns {
                    *t = t.saturating_sub(1)
                }
                return Ok(self.streak == 3);
            }
            _ => return Err("Choose a court or end this turn"),
        }
        Ok(false)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn expiry_breaks_streak_and_voids_unearned_receipts() {
        let mut p = Pacts::open(true);
        let offer = Action::Pact {
            court: 1,
            tribute: true,
        };
        assert!(p.council(&Action::Oath).is_err());
        assert!(p
            .council(&Action::Pact {
                court: 2,
                tribute: true
            })
            .is_err());
        p.council(&offer).unwrap();
        assert!(p.council(&offer).is_err());
        p.council(&Action::Oath).unwrap();
        assert_eq!(p.loyalty, [50, 50]);
        assert!(p.council(&Action::Oath).is_err());
        for _ in 0..2 {
            assert!(!p.council(&Action::EndTurn).unwrap())
        }
        assert_eq!(p.income, [50, 50]);
        assert_eq!(p.turns, [0, 2]);
        assert!(!p.council(&Action::EndTurn).unwrap());
        assert_eq!((p.streak, p.income), (0, [0, 0]));
        p.council(&Action::Pact {
            court: 0,
            tribute: false,
        })
        .unwrap();
        p.council(&Action::EndTurn).unwrap();
        p.council(&offer).unwrap();
        p.council(&Action::EndTurn).unwrap();
        assert!(p.council(&Action::EndTurn).unwrap());
        assert_eq!(p.income, [0, 75]);
    }
}
