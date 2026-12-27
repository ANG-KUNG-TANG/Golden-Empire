import { useState } from 'react'
import { ArrowRight, BookOpen, RotateCcw, Tent, LockKeyhole, Coins } from 'lucide-react'
import { asset, battleId } from '../../catalog'
import type { BattleView } from '../../adapters/wasm/battle'
import type { Tab } from '../campaign/Restoration'
import { FormationPreview } from '../campaign/FormationPreview'
import { Figures } from './FieldGuide'
import { troops, gear, checkKit } from './planner'

const roles = [
  [
    'Outpost guard',
    'Leave militia at a captured outpost so heavier troops can advance. Watch for cavalry on open ground.',
  ],
  [
    'Front line',
    'Hold the river crossing or breach H3 at Ava. Infantry can cross the ridge at E4 in one move.',
  ],
  [
    'Defensive screen',
    'Shield archers from cavalry. Slow movement makes the valley your route through the Shan passes.',
  ],
  [
    'Ranged support',
    'Cover the crossing from behind infantry. The composite bow works when Bayinnaung leads this formation.',
  ],
  [
    'Rapid response',
    'Intercept raiders and reach exposed archers. Stay clear of a line of spearmen.',
  ],
  [
    'Heavy assault',
    'Recruit at Chiang Mai after B15. Elephants cannot cross mountains. Lead the free B17 company to use the harness on a replay.',
  ],
  [
    'Gunpowder infantry',
    'Available after B18. Range three. Move while reloading and fire again on the following turn.',
  ],
  [
    'Siege crew',
    'Protect the crew while it targets a fort. W08 boosts attack against forts only. Reload for one turn after firing.',
  ],
  [
    'River operations',
    'A proposed company for river routes. Its deployment rules are still under review.',
  ],
]
const example = { unit: 'U04', item: 'W04', cleared: 10, level: 1 }
export function Troops({
  snapshot,
  prepare,
  guide,
}: {
  snapshot: BattleView['snapshot']
  prepare: (tab: Tab) => void
  guide: () => void
}) {
  const [sample, change] = useState(example)
  const unit = troops.find((u) => u.id === sample.unit) ?? troops[0]
  const index = troops.indexOf(unit)
  const planned = index >= 8
  const item = gear.find((g) => g.id === sample.item) ?? gear[0]
  const { realm, cleared } = snapshot
  const { issues, bonus, base } = checkKit(unit, item, sample.level, sample.cleared)
  const status = planned
    ? 'Planned'
    : realm.reserve === unit.id
      ? 'Deployed'
      : realm.hired.includes(unit.id)
        ? 'Recruited'
        : unit.id === 'U07' && cleared < 18
          ? 'Recruit after B18'
          : unit.id === 'U08' && cleared < 20
            ? 'Recruit after B20'
            : unit.id === 'U06' && cleared < 15
              ? 'Recruit after B15'
              : cleared >= 9
                ? 'Available'
                : 'Recruit after B09'
  function useSave() {
    const equipped = realm.equipped.mount ?? realm.equipped.weapon ?? 'W01'
    change({
      unit: realm.lead,
      item: equipped,
      cleared,
      level: realm.supreme.includes(equipped)
        ? 5
        : realm.imperial.includes(equipped)
          ? 4
          : realm.masterwork.includes(equipped)
            ? 3
            : realm.upgrades.includes(equipped)
              ? 2
              : 1,
    })
  }
  return (
    <main className="folio">
      <div className="folio-heading">
        <div>
          <div className="eyebrow">
            <span className="ornament" />8 campaign classes · 1 planned
          </div>
          <h1>Troops</h1>
        </div>
        <div className="guide-links">
          <button type="button" className="folio-link" onClick={guide}>
            <BookOpen />
            Field tactics
          </button>
          {cleared >= 9 && (
            <button type="button" className="folio-link" onClick={() => prepare('Barracks')}>
              <Tent />
              Open barracks
              <ArrowRight />
            </button>
          )}
        </div>
      </div>
      <div className="troop-grid">
        <div className="page-panel companies">
          {troops.map((u, i) => (
            <button
              key={u.id}
              type="button"
              aria-pressed={unit.id === u.id}
              onClick={() => change({ ...sample, unit: u.id })}
            >
              <small>{u.id}</small>
              {u.name}
              {i >= 6 ? <LockKeyhole aria-label="Planned" /> : null}
            </button>
          ))}
        </div>
        <section className="page-panel unit-sheet">
          <div
            className="company-art"
            style={{
              backgroundImage: `linear-gradient(180deg,#0d1415a1,transparent 40%,#121b19d9),url(${asset(planned ? 'realm' : index >= 6 ? 'ayutthaya' : 'delta').url})`,
            }}
          >
            <div className="eyebrow">{status}</div>
            {planned ? <LockKeyhole /> : <FormationPreview kind={unit.id} />}
          </div>
          <div className="company-record">
            <div className="book-line">
              <h2>{unit.name}</h2>
              <span>
                <Coins />
                {unit.price}
              </span>
            </div>
            <Figures
              entries={[
                ['Attack', unit.stats[0]],
                ['Defense', unit.stats[1]],
                ['Move', unit.stats[2]],
                ['Range', unit.stats[3]],
              ]}
            />
            <h3>{roles[index][0]}</h3>
            <p>{roles[index][1]}</p>
          </div>
        </section>
        <section className="page-panel controls">
          <div className="book-line">
            <h2>Gear check</h2>
            <button className="folio-link" type="button" onClick={() => change(example)}>
              <RotateCcw />
              Reset
            </button>
          </div>
          <p>
            Test one item on a formation. Changes here never spend gold or equip your commander.
          </p>
          <label>
            Item
            <select value={item.id} onChange={(e) => change({ ...sample, item: e.target.value })}>
              {gear.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.id} · {g.name}
                  {g.gate > 23 ? ' (planned)' : ''}
                </option>
              ))}
            </select>
          </label>
          <div className="pair">
            <label>
              Cleared through
              <select
                value={sample.cleared}
                onChange={(e) => change({ ...sample, cleared: Number(e.target.value) })}
              >
                {Array.from({ length: 24 }, (_, n) => (
                  <option key={battleId(n)} value={n}>
                    {n ? battleId(n - 1) : 'None'}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Item level
              <select
                value={sample.level}
                onChange={(e) => change({ ...sample, level: Number(e.target.value) })}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    Level {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="guide-reward">
            {item.slot} · {item.id === 'W12' ? 'Both districts · ' : ''}
            {battleId(item.gate - 1)} · +{item.bonus} {item.stat} at Lv 1
          </div>
          <output className="guide-feedback" data-warning={issues.length > 0}>
            {issues.length
              ? issues.join(' ')
              : `Compatible with ${unit.name.toLowerCase()}. +${bonus} ${item.stat}.`}
          </output>
          {base !== undefined && (
            <Figures
              entries={[
                [`Base ${item.stat}`, base],
                ['Item', `+${bonus}`],
                ['Combined', base + bonus],
              ]}
            />
          )}
          {sample.level > 1 && (
            <p>
              {sample.level === 2
                ? 'Level 1 → 2 costs 80 gold and 10 materials.'
                : sample.level === 3
                  ? 'Level 2 → 3 costs 160 gold and 20 materials.'
                  : sample.level === 4
                    ? 'Level 3 → 4 costs 280 gold and 35 materials.'
                    : 'Level 4 → 5 costs 450 gold and 55 materials.'}
            </p>
          )}
          <div className="book-line">
            <button type="button" className="folio-link" onClick={useSave}>
              Use campaign values
            </button>
            {cleared >= 5 && (
              <button type="button" className="folio-link" onClick={() => prepare('Equipment')}>
                Equipment <ArrowRight />
              </button>
            )}
          </div>
        </section>
      </div>
      <p className="folio-caption">
        Base values exclude training and rank bonuses. Bayinnaung can lead archers in Act III after
        B10. Each equipment slot holds one item.
      </p>
    </main>
  )
}
