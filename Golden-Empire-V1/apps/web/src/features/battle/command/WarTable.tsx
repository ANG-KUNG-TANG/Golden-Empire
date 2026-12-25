import { useState, type CSSProperties } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Castle,
  ChevronLeft,
  Flag,
  ShieldCheck,
  Swords,
  Target,
  Waypoints,
} from 'lucide-react'
import './war-table.css'
const groups = ['Turn Loop', 'Combat Rules', 'Enemy AI', 'Objective Check']
const symbols = [Activity, Swords, Waypoints, Flag]
const tones = ['#ecca88', '#eca18c', '#82c9d8', '#aed7a1']
type Node = {
  id: string
  phase: number
  label: string
  rule: string
  input: string
  output: string
  why: string
  next: string[]
}
function nodes(hold: boolean): Node[] {
  return [
    {
      id: 'T1',
      phase: 0,
      label: 'Income & recovery',
      rule: 'Collect gold, wood and energy. Restore 12 HP per surviving company on or next to a friendly city, town or camp.',
      input: 'Held sites and nearby legions',
      output: 'Stockpiles, recovery, readiness',
      why: 'A captured town shortens the walk for wounded troops. A mine pays each turn you control it.',
      next: ['T2'],
    },
    {
      id: 'T2',
      phase: 0,
      label: 'Movement & control',
      rule: 'Refresh movement and attacks. Reduce cooldowns. Pay one point for plains or two for hills and forest. A hostile defensive zone ends a move.',
      input: 'Terrain, occupants and fort zones',
      output: 'Reachable hexes',
      why: 'Cross at a bridge with infantry. Sail under it with ships when the bridge hex is unoccupied.',
      next: ['T3', 'A1'],
    },
    {
      id: 'T3',
      phase: 0,
      label: 'Orders & recruiting',
      rule: 'Deploy up to three companies and one general per legion. Use a command skill, attack a target or occupy a breached city.',
      input: 'Ready units, controlled bases, energy',
      output: 'Issued orders or End turn',
      why: 'Moving first lets you attack afterward. Attacking first commits the legion for this turn.',
      next: ['C1', 'T4'],
    },
    {
      id: 'T4',
      phase: 0,
      label: 'Fort fire & handover',
      rule: 'Each intact city, tower or fort fires at one enemy within its radius. Pass control from player to ally to enemy.',
      input: 'Surviving defenses and nearby targets',
      output: 'Damage and next faction',
      why: 'A tower covers three hexes. A cannon can fire from four and avoid the reply.',
      next: ['T5'],
    },
    {
      id: 'T5',
      phase: 0,
      label: 'Check the front',
      rule: 'Test the city, troops, objective and clock. Continue with the next faction or open your next turn after the enemy.',
      input: 'Cities, remaining forces, round',
      output: 'Result or new phase',
      why: 'An immediate victory or loss stops later actions. The round clock advances only after enemy actions.',
      next: [hold ? 'D1' : 'S1', 'T1'],
    },
    {
      id: 'C1',
      phase: 1,
      label: 'Living companies',
      rule: 'Sum attack from the surviving slots that can reach this target. Scale by health and field experience.',
      input: 'Up to three living companies',
      output: 'Combined attack power',
      why: 'An archer can fire at three hexes but a swordsman in the same legion cannot contribute until adjacent.',
      next: ['C2'],
    },
    {
      id: 'C2',
      phase: 1,
      label: 'General & skill',
      rule: 'Apply the assigned general’s passive modifier and any active ability before resolving the matchup.',
      input: 'Leadership and active orders',
      output: 'Adjusted attack or range',
      why: 'Save two energy to time a breach or extend your range. A command skill takes three turns to refresh.',
      next: ['C3'],
    },
    {
      id: 'C3',
      phase: 1,
      label: 'Troop counters',
      rule: 'Check each firing company against the surviving defenders. Average the advantage or disadvantage over all defending slots.',
      input: 'Attacker and defender classes',
      output: 'Matchup multiplier',
      why: 'Spears blunt a cavalry charge. In new battles melee formations gain 15% when an ally is adjacent to the same target and two tiles from the attacker.',
      next: ['C4'],
    },
    {
      id: 'C4',
      phase: 1,
      label: 'Terrain & armor',
      rule: 'Apply armor, hill and forest protection, then shelter from an intact friendly structure. Direct siege fire uses the building’s own protection.',
      input: 'Ground, structure and target armor',
      output: 'Damage forecast',
      why: 'A hill reduces incoming troop damage by 22%. Taking the high road can be worth the extra movement.',
      next: ['C5'],
    },
    {
      id: 'C5',
      phase: 1,
      label: 'Damage & experience',
      rule: 'Remove HP from the front slot first or damage the selected building. Award experience to participating companies, with extra credit for removed slots.',
      input: 'Forecast and target layer',
      output: 'Broken slots, XP or ruins',
      why: 'A broken enemy town still needs an occupying legion. A slot earns 10% more power for every two XP up to 40%.',
      next: ['C6'],
    },
    {
      id: 'C6',
      phase: 1,
      label: 'Counterattack?',
      rule: 'If the defender survives and can reach the attacker, it returns fire once. Recalculate using its remaining companies. No chain reactions.',
      input: 'Survivors and distance',
      output: 'Return damage or safe withdrawal',
      why: 'The preview includes the reply. Attack outside enemy range or destroy the leading company before it can respond.',
      next: ['T3', 'T4'],
    },
    {
      id: 'A1',
      phase: 2,
      label: 'Scan for targets',
      rule: 'Evaluate every legal position and target. The same terrain costs, occupancy and control zones apply to allies and enemies.',
      input: 'Reachable tiles and attack ranges',
      output: 'A target exists, or none is in range',
      why: 'Leave a tempting target behind a tower to draw an attacking legion into overlapping fire.',
      next: ['A2', 'A3'],
    },
    {
      id: 'A2',
      phase: 2,
      label: 'No target · march',
      rule: 'Use a lowest-cost path toward a reachable attack position near a hostile legion or town. Stop at a blocking defense.',
      input: 'No strike available this turn',
      output: 'Advance toward the front',
      why: 'Closing the shortest bridge can funnel troops toward a second crossing. Wounded enemies can fall back to a nearby settlement to heal.',
      next: ['T4'],
    },
    {
      id: 'A3',
      phase: 2,
      label: 'Target · attack',
      rule: 'In new battles, ranged troops fire first. Enemies weigh cover, counterattacks, focus fire, capture opportunities and recovery at friendly settlements.',
      input: 'At least one reachable target',
      output: 'Chosen move and strike',
      why: 'A weak unit can attract several enemies. Keep it behind the line if it is carrying an officer.',
      next: ['C1'],
    },
    {
      id: 'S1',
      phase: 3,
      label: 'Offensive siege',
      rule: 'Capture each marked objective. In a hunt stage, routing the marked commander is another path to victory.',
      input: 'Target towns and marked general',
      output: 'Victory or check deadline',
      why: 'Break city HP to zero and move a land legion onto the ruins. A ship can bombard a city but cannot occupy it.',
      next: ['O1'],
    },
    {
      id: 'D1',
      phase: 3,
      label: 'Defensive hold',
      rule: 'Keep the home city standing until the end of the final enemy turn, or eliminate all attackers after the last wave arrives.',
      input: 'Home city and remaining waves',
      output: 'Victory or continue holding',
      why: 'Keep a mobile reserve for the incoming wave. The city falls as soon as its HP reaches zero.',
      next: ['O1'],
    },
    {
      id: 'O1',
      phase: 3,
      label: 'Resolve the round',
      rule: hold
        ? 'Lose immediately if the city falls or your army is routed. Survive the deadline with both intact to win.'
        : 'Lose if the home city falls, the army is routed, or the last round expires before you take the objectives.',
      input: 'Army, home city and time left',
      output: 'Victory, defeat or another turn',
      why: 'A round includes all three factions. Your last move may leave you exposed to enemy fire.',
      next: ['T1'],
    },
  ]
}
const conditions: Record<string, string> = {
  'T1-T2': 'Dawn',
  'T2-T3': 'Player',
  'T2-A1': 'Ally or enemy',
  'T3-C1': 'Attack',
  'T3-T4': 'End turn',
  'T4-T5': 'After fire',
  'T5-T1': 'Next faction',
  'T5-S1': 'Siege',
  'T5-D1': 'Hold',
  'C1-C2': 'Attackers in range',
  'C2-C3': 'After skill',
  'C3-C4': 'After matchup',
  'C4-C5': 'Final damage',
  'C5-C6': 'Check range',
  'C6-T3': 'Orders left',
  'C6-T4': 'Orders finished',
  'A1-A2': 'None in range',
  'A1-A3': 'Can strike',
  'A2-T4': 'After march',
  'A3-C1': 'Attack chosen',
  'S1-O1': 'Check captures',
  'D1-O1': 'Check defenses',
  'O1-T1': 'Still fighting',
}
export function WarTable({ back, defense = false }: { back?: () => void; defense?: boolean }) {
  const [hold, mode] = useState(defense)
  const [focus, filter] = useState(-1)
  const [active, select] = useState('T1')
  const [peek, hover] = useState('')
  const list = nodes(hold)
  const lookup = (id: string) => list.find((n) => n.id === id) as Node
  const n = lookup(peek || active)
  const go = (id: string) => {
    hover('')
    select(id)
    if (focus !== -1) filter(lookup(id).phase)
    requestAnimationFrame(() =>
      document.querySelector('.wt-inspect')?.scrollIntoView({ block: 'nearest' }),
    )
  }
  const prior = list.filter((v) => v.next.includes(n.id) && v.id !== (hold ? 'S1' : 'D1'))
  return (
    <main className="war-table">
      <div className="wt-inner">
        <div className="wt-top">
          <div>
            <div className="wt-tiny">
              {back && (
                <button type="button" onClick={back}>
                  <ChevronLeft />
                  Back
                </button>
              )}
              Golden Empires　/　Field guide
            </div>
            <h1>How a battle unfolds</h1>
          </div>
          <div className="wt-switch">
            {['Offensive Siege', 'Defensive Hold'].map((text, i) => {
              const Icon = i ? ShieldCheck : Castle
              return (
                <button
                  key={text}
                  type="button"
                  aria-pressed={Boolean(i) === hold}
                  onClick={() => {
                    mode(!!i)
                    filter(-1)
                    select(i ? 'D1' : 'S1')
                    hover('')
                  }}
                >
                  <Icon />
                  {text}
                </button>
              )
            })}
          </div>
        </div>
        <div className="wt-filters">
          {['All Systems', ...groups].map((text, i) => (
            <button
              key={text}
              type="button"
              aria-pressed={i - 1 === focus}
              onClick={() => {
                filter(i - 1)
                hover('')
                select(i ? ['T1', 'C1', 'A1', hold ? 'D1' : 'S1'][i - 1] : 'T1')
              }}
            >
              {text}
            </button>
          ))}
        </div>
        <div className="wt-phases">
          <strong>Player</strong>
          <ArrowRight />
          <span>Allied forces</span>
          <ArrowRight />
          <span>Enemy forces</span>
          <ArrowRight />
          <span>Next turn</span>
        </div>
        <div className="wt-clusters" key={String(hold) + focus}>
          {groups.map((group, j) => {
            const Icon = symbols[j]
            const set = list.filter((v) => v.phase === j)
            return (
              <section
                key={group}
                style={{ '--tone': tones[j] } as CSSProperties}
                className={focus !== -1 && focus !== j ? 'out' : ''}
              >
                <h2>
                  <Icon />
                  {group}
                </h2>
                {set.map((v, i) => {
                  const inactive = v.id === (hold ? 'S1' : 'D1')
                  const connected = n.next.includes(v.id) || v.next.includes(n.id)
                  return (
                    <div
                      className={`wt-unit ${inactive ? 'muted' : ''}${connected ? ' linked' : ''}`}
                      key={v.id}
                    >
                      {i > 0 && (
                        <span className="wt-wire">
                          {['A3', 'D1'].includes(v.id) ? 'or' : <ArrowDown />}
                        </span>
                      )}
                      <button
                        style={{ animationDelay: `${(i + j) * 90}ms` }}
                        type="button"
                        aria-pressed={active === v.id}
                        data-peek={n.id === v.id}
                        onPointerEnter={(e) => {
                          if (e.pointerType === 'mouse') hover(v.id)
                        }}
                        onPointerLeave={() => hover('')}
                        onFocus={() => hover(v.id)}
                        onBlur={() => hover('')}
                        onClick={() => {
                          if (inactive) mode(!hold)
                          go(v.id)
                        }}
                      >
                        <small>{v.id}</small>
                        {v.label}
                        {n.id === v.id && <Target />}
                      </button>
                    </div>
                  )
                })}
                <div className="wt-links">
                  {[['C1', 'A1'], ['T3', 'T4'], ['C1', 'T4'], ['T1']][j].map((id) => (
                    <button key={id} type="button" onClick={() => go(id)}>
                      <ArrowRight />
                      {id} · {lookup(id).label}
                    </button>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
        <article
          className="wt-inspect"
          aria-live="polite"
          style={{ '--tone': tones[n.phase] } as CSSProperties}
        >
          <div>
            <div className="wt-tiny">
              {n.id} / {groups[n.phase]}
            </div>
            <h2>{n.label}</h2>
            <p>{n.rule}</p>
          </div>
          <div>
            <div className="wt-tiny">Tactical value</div>
            <p>{n.why}</p>
            <p className="wt-io">
              {n.input} → {n.output}
            </p>
          </div>
          <div className="wt-edges">
            {[prior, n.next.map(lookup)].map((items, i) => (
              <div key={i ? 'to' : 'from'}>
                <small>{i ? 'Next' : 'From'}</small>
                {items.map((v) => (
                  <button
                    type="button"
                    key={v.id}
                    onClick={() => {
                      if (v.id === 'D1' || v.id === 'S1') mode(v.id === 'D1')
                      go(v.id)
                    }}
                  >
                    <span>
                      <b>{conditions[i ? `${n.id}-${v.id}` : `${v.id}-${n.id}`]}</b>　{v.id} ·{' '}
                      {v.label}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </article>
      </div>
    </main>
  )
}
