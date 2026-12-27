import { provinceStyle } from '../battle/terrainArt'
import { levels } from '../battle/command/theater'
import { Swords } from 'lucide-react'
import { useState } from 'react'
import {
  Layers3,
  ArrowRight,
  ChevronLeft,
  Coins,
  Boxes,
  Map as MapIcon,
  Lock,
  Castle,
  Shield,
  Users,
  ScrollText,
  Crown,
  Tent,
  Check,
  Anvil,
  Flag,
} from 'lucide-react'
import type { BattleView, Order } from '../../adapters/wasm/battle'
import { NorthernAtlas } from './NorthernAtlas'
import { EasternAtlas } from './EasternAtlas'
import { SouthAtlas } from './SouthAtlas'
import { previewAct, actThreePreview, actTwoPreview } from '../../persistence/preferences'
import { asset, battleId } from '../../catalog'
import { Dialog } from '../../state/ui/Dialog'
import { FormationPreview } from './FormationPreview'
import boards from '../../../../../content/campaigns/B01-board.json'
import catalog from '../../../../../content/campaigns/restoration.json'
import './restoration.css'

const stations = [
  [16, 32],
  [40, 18],
  [33, 55],
  [58, 74],
  [76, 40],
]
const tabs = [
  ['Campaign map', MapIcon],
  ['Commander', Crown],
  ['Equipment', Shield],
  ['Treasury', ScrollText],
  ['Barracks', Users],
  ['Workshop', Anvil],
] as const
export type Tab = (typeof tabs)[number][0]
type Proposal = { title: string; details: string; action: Order; gold?: number; materials?: number }
type Props = {
  legacy: () => void
  finished: number
  expand: (mission: number) => void
  chooseAct: () => void
  initialIndex?: number
  initialTab?: Tab
  snapshot: BattleView['snapshot']
  earlier: () => void
  begin: (i: number) => void
  order: (action: Order) => boolean
}

function signed(n: number) {
  return n > 0 ? `+${n}` : String(n)
}
export function Restoration({
  legacy,
  finished,
  expand,
  snapshot,
  earlier,
  begin,
  order,
  chooseAct,
  initialIndex,
  initialTab,
}: Props) {
  const { cleared, battle, realm: r, stats } = snapshot
  const active = battle?.result === null
  const [index, select] = useState(
    initialIndex ??
      (active && battle.mission >= 4
        ? battle.mission
        : cleared === 9 && actTwoPreview() && battle?.mission === 8
          ? 8
          : cleared === 13 && actThreePreview() && battle?.mission === 12
            ? 12
            : cleared === 17 && previewAct() === 4 && battle?.mission === 16
              ? 16
              : Math.min(cleared, 22)),
  )
  const north = index >= 9
  const east = index >= 13
  const south = index >= 17
  const [tab, setTab] = useState<Tab>(initialTab ?? 'Campaign map')
  const [pending, ask] = useState<Proposal>()
  const [done, report] = useState('')
  const map = boards[index]
  const preparation = cleared >= 5 && !active
  const resume = active && battle.mission === index
  const won = index < cleared
  const buttons = (p: Proposal, label: string, disabled = false) => {
    const short =
      r.gold + (p.gold ?? 0) < 0
        ? 'Need gold'
        : r.materials + (p.materials ?? 0) < 0
          ? 'Need materials'
          : ''
    return (
      <button type="button" disabled={disabled || !preparation || !!short} onClick={() => ask(p)}>
        {short || label}
      </button>
    )
  }
  const cost = 50 + 10 * (r.level - 1)
  const gold = r.gold + (pending?.gold ?? 0),
    materials = r.materials + (pending?.materials ?? 0)
  const forge = tab === 'Workshop'
  return (
    <main className="restoration">
      <div className="restoration-head">
        <div>
          <div className="act-heading">
            <div className="era">
              {south
                ? 'Act V　/　1563–1569'
                : east
                  ? 'Act IV　/　1557–1563'
                  : north
                    ? 'Act III　/　1553–1557'
                    : 'Act II　/　1550–1552'}
            </div>
            {levels(index + 1) > 0 && (
              <button
                type="button"
                className="choose-act cr-story-link"
                onClick={() => expand(index + 1)}
              >
                <Swords />
                Battle levels · {levels(index + 1)}
              </button>
            )}
            <button type="button" className="choose-act" onClick={chooseAct}>
              <Layers3 />
              Choose act
            </button>
          </div>
          <h1>
            {south
              ? 'The War of the White Elephants'
              : east
                ? 'Beyond the Mountains'
                : north
                  ? 'The Northern Kingdoms'
                  : 'The Broken Crown'}
          </h1>
        </div>
        <div className="purse">
          <span>
            <Crown />
            {r.rank} · Lv {r.level}
          </span>
          <span>
            <Coins />
            {r.gold} gold
          </span>
          <span>
            <Boxes />
            {r.materials} materials
          </span>
        </div>
      </div>
      {cleared === 23 && south && tab === 'Campaign map' && (
        <button className="legacy-door" type="button" onClick={legacy}>
          <Crown />{' '}
          {finished === 5
            ? 'Read the royal chronicle'
            : finished
              ? 'Resume Act VI'
              : 'Continue to Act VI'}{' '}
          · {finished}/5 <ArrowRight />
        </button>
      )}
      <div className="realm-tabs">
        {tabs.map(([name, Icon]) => (
          <button
            type="button"
            key={name}
            onClick={() => {
              setTab(name)
              report('')
            }}
            aria-pressed={name === tab}
          >
            <Icon />
            {name}
          </button>
        ))}
      </div>
      {tab === 'Campaign map' ? (
        south ? (
          <SouthAtlas snapshot={snapshot} index={index} select={select} begin={begin} />
        ) : east ? (
          <EasternAtlas snapshot={snapshot} index={index} select={select} begin={begin} />
        ) : north ? (
          <NorthernAtlas snapshot={snapshot} index={index} select={select} begin={begin} />
        ) : (
          <div className="atlas">
            <section className="dispatch">
              <div
                className="court"
                style={{
                  backgroundImage: `linear-gradient(0deg,#101919,transparent 48%), url(${asset('court').url})`,
                }}
              >
                <span className="era">
                  {battleId(index)}　/　{map.year}
                </span>
              </div>
              <div className="brief4">
                <h2>{map.title}</h2>
                <blockquote>“{map.opening}”</blockquote>
                <p>{map.brief}</p>
                <div className="reward4">
                  <Flag />
                  {map.limit} turns　·　{map.reward}
                </div>
                <button
                  className="primary"
                  type="button"
                  disabled={active && !resume}
                  onClick={() => begin(index)}
                >
                  {resume
                    ? `Resume ${battleId(index)}`
                    : active
                      ? `Finish ${battleId(battle.mission)} first`
                      : won
                        ? `Replay ${battleId(index)}`
                        : `Begin ${battleId(index)}`}
                  <ArrowRight />
                </button>
              </div>
            </section>
            <div className="parchment">
              <div className="province" style={provinceStyle(1)}>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  {stations.slice(1).map(([x, y], i) => (
                    <line
                      key={x}
                      x1={stations[i][0]}
                      y1={stations[i][1]}
                      x2={x}
                      y2={y}
                      stroke={cleared >= 5 + i ? '#fff197' : '#392310'}
                      strokeOpacity=".95"
                      strokeDasharray="4 6"
                      strokeWidth="3"
                      vectorEffect="non-scaling-stroke"
                    />
                  ))}
                </svg>
                {stations.map(([x, y], i) => {
                  const n = i + 4
                  const Marker =
                    n > cleared
                      ? Lock
                      : n < cleared
                        ? Check
                        : i === 0
                          ? Tent
                          : i === 4
                            ? Crown
                            : Castle
                  return (
                    <button
                      key={x}
                      className={n < cleared ? 'settled' : ''}
                      type="button"
                      style={{ left: `${x}%`, top: `${y}%` }}
                      aria-pressed={index === n}
                      disabled={n > cleared}
                      onClick={() => select(n)}
                    >
                      <span>
                        <Marker />
                      </span>
                      <strong>
                        {battleId(n)} · {boards[n].place}
                      </strong>
                    </button>
                  )
                })}
              </div>
              <div className="atlas-foot">
                <button type="button" onClick={earlier} disabled={active && battle.mission >= 4}>
                  <ChevronLeft />
                  Act I
                </button>
                {cleared >= 9 && (
                  <button
                    type="button"
                    disabled={active}
                    onClick={() => select(Math.min(cleared, 12))}
                  >
                    Act III <ArrowRight />
                  </button>
                )}
                <span>
                  {r.council
                    ? 'Council appointed'
                    : `${Math.min(cleared - 4, 5)} / 5 missions complete`}
                </span>
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="court-room">
          <section className="regent">
            <div
              className="court"
              style={{
                backgroundImage: `linear-gradient(0deg,#101919,transparent 40%), url(${asset('court').url})`,
              }}
            />
            <div className="brief4">
              <div className="era">
                {r.rank}　·　Lv {r.level} / {r.cap}
              </div>
              <h2>Bayinnaung</h2>
              <p>
                {r.level === r.cap
                  ? `${r.xp} XP saved until promotion`
                  : `${r.xp} / ${cost} XP to next level`}
              </p>
              <progress max={cost} value={Math.min(cost, r.xp)} />
              <FormationPreview items={r.equipped} kind={r.lead} />
              <p>
                {[
                  'weapon',
                  'protection',
                  'banner',
                  ...(cleared >= 17 ? ['mount'] : []),
                  ...(cleared >= 20 ? ['armament'] : []),
                ]
                  .map((slot) => r.equipped[slot] || `No ${slot}`)
                  .join(' · ')}
              </p>
            </div>
          </section>
          <section className="registry">
            <div className="era">
              {south ? 'Act V' : east ? 'Act IV' : north ? 'Act III' : 'Act II'}　/　{tab}
            </div>
            <h2>
              {forge
                ? 'Royal workshop'
                : tab === 'Equipment'
                  ? 'Field equipment'
                  : tab === 'Commander'
                    ? 'Commander training'
                    : tab === 'Treasury'
                      ? 'Royal accounts'
                      : 'Reserve companies'}
            </h2>
            {!preparation && (
              <p className="callout">
                {active
                  ? 'Finish the current battle to change preparations.'
                  : 'Hold the refuge in B05 to open the treasury and train your commander.'}
              </p>
            )}
            {done && (
              <output key={r.ledger.length + done} className="glint">
                {done}
              </output>
            )}
            {tab === 'Commander' && (
              <>
                <p>
                  {r.training} training points · {r.skillPoints} skill points. Each level grants one
                  stat point. Every fifth level grants one skill point. Each point trained in
                  Diplomacy or Administration adds two starting stability in B09. Combat bonuses
                  increase at multiples of ten.
                </p>
                {['Command', 'Attack', 'Defense', 'Diplomacy', 'Administration', 'Resilience'].map(
                  (label, stat) => (
                    <div key={label} className="record">
                      <b>{label}</b>
                      <span>{stats[stat]} / 100</span>
                      {buttons(
                        {
                          title: `Train ${label}`,
                          details: `${stats[stat]} → ${stats[stat] + 1}. Spend one training point.`,
                          action: { type: 'Train', payload: { stat } },
                        },
                        'Train +1',
                        !r.training || stats[stat] >= 100,
                      )}
                    </div>
                  ),
                )}
                <div className="record">
                  <b>Rally · Lv {r.rally}</b>
                  <span>+{[10, 13, 15][r.rally - 1]} morale</span>
                  {buttons(
                    {
                      title: 'Improve Rally',
                      details:
                        'Raise the morale boost to +' +
                        [10, 13, 15][r.rally] +
                        ' for one skill point. Cooldown stays at three turns.',
                      action: { type: 'ImproveRally' },
                    },
                    r.rally >= 3 ? 'Maximum' : 'Improve',
                    !r.skillPoints || r.rally >= 3,
                  )}
                </div>
              </>
            )}
            {(forge || tab === 'Equipment') && (
              <>
                <p>
                  {forge
                    ? cleared < 9
                      ? 'Appoint the council in B09 to upgrade equipment.'
                      : 'Upgrade costs in gold and materials · Lv 2 at B09 (80 / 10), Lv 3 at B13 (160 / 20), Lv 4 at B17 (280 / 35), Lv 5 at B23 (450 / 55).'
                    : 'Equip one item per slot. Archers can lead in Acts III and IV. Cavalry can lead in Acts IV and V. Matchlocks can lead in Act V. W08 boosts attack against forts for one artillery crew. The reserve gets it only if no other artillery deploys. The elephant leads B17 only. In other battles infantry takes command and restricted gear stays in storage.'}
                </p>
                {forge && r.siegeWorkshop && (
                  <details className="siege-notes">
                    <summary>Ava siege workshop · Field manual</summary>
                    <p>
                      Infantry beside H3 can sacrifice their attack to breach the fort. The garrison
                      loses its 25% defense bonus (100 → 80). Defeat it, occupy both objectives and
                      keep the relief guard alive. Artillery arrives at B20.
                    </p>
                  </details>
                )}
                {!forge && cleared >= 10 && (
                  <>
                    <div className="assignment">
                      {(
                        [
                          ['U02', 'infantry', 10],
                          ['U04', 'archers', 10],
                          ['U05', 'cavalry', 14],
                          ['U06', 'elephants', 15],
                          ['U07', 'matchlocks', 18],
                        ] as const
                      ).map(([kind, label, gate]) => {
                        const equipped = catalog.gear
                          .filter(
                            (g) =>
                              g.id !== 'W08' &&
                              g.only &&
                              g.only !== kind &&
                              r.equipped[g.slot] === g.id,
                          )
                          .map((g) => g.id)
                        const title = `Command ${label}`
                        return (
                          <button
                            type="button"
                            key={kind}
                            aria-pressed={r.lead === kind}
                            disabled={!preparation || r.lead === kind || cleared < gate}
                            onClick={() =>
                              ask({
                                title,
                                details: `Move command to ${label}. Rally and eligible equipment follow. ${equipped.length ? `${equipped.join(', ')} will return to inventory.` : ''}`,
                                action: { type: 'Assign', payload: { kind, confirm: true } },
                              })
                            }
                          >
                            {cleared < gate ? `${label} · B${gate}` : title}
                          </button>
                        )
                      })}
                    </div>
                    <p>
                      Keep the crowned formation alive. Switching companies returns incompatible
                      items to inventory.
                    </p>
                  </>
                )}
                {catalog.gear.map((g) => {
                  const equipped = r.equipped[g.slot] === g.id
                  const unlocked = cleared >= g.gate && (g.id !== 'W12' || r.south.drum)
                  const raised = r.upgrades.includes(g.id)
                  const master = r.masterwork.includes(g.id)
                  const level = r.supreme.includes(g.id)
                    ? 5
                    : r.imperial.includes(g.id)
                      ? 4
                      : master
                        ? 3
                        : raised
                          ? 2
                          : 1
                  const current = Math.round(g.bonus * (1 + (level - 1) / 4))
                  const bonus = Math.round(g.bonus * (1 + level / 4))
                  const fee = [0, 80, 160, 280, 450][level],
                    mats = [0, 10, 20, 35, 55][level]
                  const needs = [0, 9, 13, 17, 23][level]
                  const restricted = g.id !== 'W08' && g.only && g.only !== r.lead
                  return (
                    <div className="record" key={g.id}>
                      <div>
                        <b>
                          {g.id} · {g.name}
                        </b>
                        <small>
                          {g.slot} · Lv {level}
                          {equipped ? ' · Equipped' : ''}
                        </small>
                      </div>
                      <span>
                        +{current}
                        {forge && level < 5 ? ` → +${bonus}` : ''}{' '}
                        {g.id === 'W08' ? 'vs fort' : g.stat}
                      </span>
                      {!unlocked ? (
                        <span>
                          {g.id === 'W12'
                            ? 'Save both districts in B23'
                            : `After ${battleId(g.gate - 1)}`}
                        </span>
                      ) : forge ? (
                        level === 5 || cleared < needs ? (
                          <span>
                            Lv {level} ✓
                            {level < 5
                              ? ` · Lv ${level + 1} after B${String(needs).padStart(2, '0')}`
                              : ''}
                          </span>
                        ) : (
                          buttons(
                            {
                              title: `Upgrade ${g.id}`,
                              details:
                                g.name +
                                ' · ' +
                                g.stat +
                                ' +' +
                                current +
                                ' → +' +
                                bonus +
                                `. Spend ${fee} gold and ${mats} materials.`,
                              gold: -fee,
                              materials: -mats,
                              action: { type: 'Upgrade', payload: { item: g.id } },
                            },
                            'Upgrade',
                            cleared < 9,
                          )
                        )
                      ) : restricted ? (
                        <span>
                          {g.only === 'U07'
                            ? 'Matchlocks'
                            : g.only === 'U06'
                              ? 'Elephants'
                              : g.only === 'U05'
                                ? 'Cavalry'
                                : 'Archers'}{' '}
                          only
                        </span>
                      ) : (
                        buttons(
                          {
                            title: (equipped ? 'Remove ' : 'Equip ') + g.id,
                            details:
                              g.slot +
                              ' · ' +
                              (r.equipped[g.slot] || 'Empty') +
                              ' → ' +
                              (equipped ? 'Empty' : g.id),
                            action: {
                              type: 'Equip',
                              payload: { slot: g.slot, item: equipped ? null : g.id },
                            },
                          },
                          equipped ? 'Remove' : 'Equip',
                        )
                      )}
                    </div>
                  )
                })}
              </>
            )}
            {tab === 'Treasury' && (
              <>
                <p>
                  {cleared >= 7
                    ? r.supplies
                      ? 'Prome supplies retained. '
                      : 'Prome supplies lost. '
                    : ''}
                  {cleared >= 8
                    ? `${r.districts} of 2 districts saved.`
                    : 'The market opens after B08.'}
                </p>
                {cleared >= 8 && (
                  <div className="record">
                    <b>Pegu market</b>
                    <span>10 materials → 35 gold</span>
                    {buttons(
                      {
                        title: 'Sell materials',
                        details: 'Sell 10 materials in Pegu for 35 gold.',
                        gold: 35,
                        materials: -10,
                        action: { type: 'Trade' },
                      },
                      'Sell',
                    )}
                  </div>
                )}
                <table>
                  <thead>
                    <tr>
                      <th>Ledger</th>
                      <th>Gold</th>
                      <th>Materials</th>
                      <th>XP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.ledger
                      .map((entry, i) => (
                        <tr key={`${entry.label}-${i}`}>
                          <td>{entry.label}</td>
                          <td>{signed(entry.gold)}</td>
                          <td>{signed(entry.materials)}</td>
                          <td>{signed(entry.xp)}</td>
                        </tr>
                      ))
                      .reverse()}
                  </tbody>
                </table>
              </>
            )}
            {tab === 'Barracks' && (
              <>
                <p>
                  {cleared < 9
                    ? 'The council authorizes recruitment after B09.'
                    : 'Recruit once per class. One reserve deploys at A3. Chiang Mai elephants cost 400 gold after B15 and deploy only in Act IV battles. B17 provides free elephants. Matchlock reserves deploy from B19 and artillery reserves from B21.'}
                </p>
                {catalog.recruits.map((u) => {
                  const owned = r.hired.includes(u.id),
                    selected = r.reserve === u.id
                  return (
                    <div key={u.id} className="record">
                      <div>
                        <b>
                          {u.name}
                          {u.region ? ` · ${u.region}` : ''}
                        </b>
                        <small>
                          ATK {u.stats[0]} · DEF {u.stats[1]} · Move {u.stats[2]} · Range{' '}
                          {u.stats[3]}
                        </small>
                      </div>
                      <span>{owned ? (selected ? 'Active' : 'Ready') : `${u.price} gold`}</span>
                      {owned ? (
                        buttons(
                          {
                            title: u.name,
                            details: selected
                              ? 'Leave the reserve behind.'
                              : 'Select this reserve for the next deployment.',
                            action: {
                              type: 'Reserve',
                              payload: { kind: selected ? null : u.id },
                            },
                          },
                          selected ? 'Stand down' : 'Deploy',
                        )
                      ) : u.id === 'U07' && cleared < 18 ? (
                        <span>After B18</span>
                      ) : u.id === 'U08' && cleared < 20 ? (
                        <span>After B20</span>
                      ) : u.region && cleared < 15 ? (
                        <span>After B15</span>
                      ) : (
                        buttons(
                          {
                            title: `Recruit ${u.name}`,
                            details:
                              'Spend ' +
                              u.price +
                              ' gold and deploy this company in the next battle.',
                            gold: -u.price,
                            action: u.region
                              ? { type: 'RecruitEast', payload: { region: u.region, kind: u.id } }
                              : { type: 'Recruit', payload: { kind: u.id } },
                          },
                          'Recruit',
                          cleared < 9,
                        )
                      )}
                    </div>
                  )
                })}
                <p>
                  Troops that survive two first victories become Veterans (★) and gain 5 morale and
                  5% defense. Elite requires four and Royal General after B13.
                </p>
              </>
            )}
          </section>
        </div>
      )}
      {pending && (
        <Dialog title="Confirm order" onClose={() => ask(undefined)}>
          <div className="era">Royal orders</div>
          <h2>{pending.title}</h2>
          <p>{pending.details}</p>
          {(pending.gold || pending.materials) && (
            <p>
              Gold {r.gold} → {gold}　·　Materials {r.materials} → {materials}
            </p>
          )}
          <div className="actions">
            <button
              className="primary"
              type="button"
              onClick={() => {
                if (order(pending.action)) report(`${pending.title} · Confirmed`)
                ask(undefined)
              }}
            >
              Confirm
            </button>
            <button className="secondary" type="button" onClick={() => ask(undefined)}>
              Cancel
            </button>
          </div>
        </Dialog>
      )}
    </main>
  )
}
