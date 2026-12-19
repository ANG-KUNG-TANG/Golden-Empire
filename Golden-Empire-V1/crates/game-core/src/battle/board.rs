// Pointy-top axial movement, stored row-major with odd rows shifted right.
use super::{Battle, Mission};
use serde::Serialize;
use std::{cmp::Reverse, collections::BinaryHeap};
pub const N: usize = 54;
fn axial(p: usize) -> (i32, i32) {
    let r = (p / 9) as i32;
    ((p % 9) as i32 - r / 2, r)
}
pub fn distance(a: usize, b: usize) -> i32 {
    let (x, y) = axial(a);
    let (u, v) = axial(b);
    ((x - u).abs() + (y - v).abs() + (x + y - u - v).abs()) / 2
}
pub fn tile(map: &Mission, p: usize) -> u8 {
    map.terrain[p / 9].as_bytes()[p % 9]
}

#[derive(Clone, Serialize, Debug)]
pub struct Route {
    pub path: Vec<usize>,
    pub cost: u8,
}
pub fn routes(b: &Battle, map: &Mission, actor: usize) -> Vec<Route> {
    let unit = &b.units[actor];
    if unit.moved || unit.attacked {
        return vec![];
    }
    let mut taken = [false; N];
    for u in &b.units {
        if u.hp > 0 {
            taken[u.at] = true
        }
    }
    let mut cost = [u8::MAX; N];
    let mut prev = [0; N];
    cost[unit.at] = 0;
    let mut queue = BinaryHeap::from([Reverse((0, unit.at))]);
    while let Some(Reverse((spent, p))) = queue.pop() {
        if cost[p] != spent {
            continue;
        }
        for dest in p.saturating_sub(10)..=(p + 10).min(N - 1) {
            if taken[dest] || distance(p, dest) != 1 {
                continue;
            }
            let next = spent
                + match tile(map, dest) {
                    b'w' => continue,
                    b'm' if matches!(unit.kind.as_str(), "U06" | "U08") => continue,
                    b'm' => 3,
                    b'b' | b'h' | b'f' => 2,
                    _ => 1,
                };
            if next <= unit.speed && next < cost[dest] {
                cost[dest] = next;
                prev[dest] = p;
                queue.push(Reverse((next, dest)));
            }
        }
    }
    (0..N)
        .filter(|&p| cost[p] > 0 && cost[p] != u8::MAX)
        .map(|mut p| {
            let mut path = vec![p];
            let cost = cost[p];
            while p != unit.at {
                p = prev[p];
                path.push(p)
            }
            path.reverse();
            Route { path, cost }
        })
        .collect()
}
