import { regiment, companyIcon } from './terrainArt'
import { storyTargets } from './direct'
import { actOf } from './command/chronicle'
import { Standard } from './Standard'
import { useState } from 'react'
import {
  ChevronLeft,
  Flag,
  Shield,
  Swords,
  Crown,
  Volume2,
  VolumeX,
  RotateCcw,
  ScrollText,
  SkipForward,
  Footprints,
  Heart,
  X,
  ChevronsRight,
  CircleHelp,
  Sun,
  CornerDownRight,
} from 'lucide-react'
import type { Battle, BattleView, Order } from '../../adapters/wasm/battle'
import { asset, battleId } from '../../catalog'
import mekuti from '../../../../../content/characters/CHR-R01.json'
import { Dialog } from '../../state/ui/Dialog'
import { cue } from './audio'
import { useEffects } from './useEffects'
import { coord, ground, maps, names, center } from './field'
import { MapView } from './MapView'
import './board.css'

type Props = {
  expand: () => void
  view: BattleView
  battle: Battle
  order: (action: Order, attackAfter?: string) => boolean
  back: () => void
  reduced: boolean
  error: string
}

function describe(e: BattleView['events'][number]) {
  const actor = names[e.actorId]
  if (Array.isArray(e.payload))
    return `${actor} moved to ${coord(e.payload[e.payload.length - 1])}.`
  if (e.type === 'attack') return `${actor} hit ${names[e.targetIds[0]]} for ${e.payload} damage.`
  if (e.type === 'rally') return `Rallied ${e.targetIds.map((id) => names[id]).join(', ')}.`
  return e.type === 'victory' ? 'Mission complete.' : 'Mission failed.'
}

export function Battlefield({ expand, view, battle: b, order, back, reduced, error }: Props) {
  const map = maps[b.mission],
    terrain = map.terrain.join('').split('')
  const commander = b.units.find((u) => u.id === 'bayin')
  const actTwo = b.mission >= 4
  const rally = actTwo ? [10, 13, 15][view.snapshot.realm.rally - 1] : 10
  const last = view.snapshot.realm.ledger.at(-1)
  const food = b.north.food
  const occupied = b.north.control.filter((x) => x === 1).length
  const [audience, hear] = useState(false)
  const [rationWarning, warn] = useState(false)
  const [links, link] = useState(false)
  const [terms, debate] = useState(false)
  const adjacent = b.units.filter((u) => {
    if (
      !commander ||
      u.enemy ||
      !u.hp ||
      u.range === 0 ||
      u.attacked ||
      u.reload ||
      u.id === 'bayin'
    )
      return false
    const p = center(commander.at),
      q = center(u.at)
    return Math.abs(p.y - q.y) < 60 && Math.abs(p.x - q.x) + (p.y === q.y ? 0 : 50) <= 100
  })
  const pairs = adjacent.flatMap((a, i) =>
    adjacent
      .slice(i + 1)
      .filter((v) => v.kind !== a.kind)
      .map((v) => [a, v]),
  )
  const sites = b.units.filter((u) => u.kind === 'Site' && u.hp).length
  const progress =
    b.mission === 22
      ? `${sites}/2 safe · Fort +25%`
      : b.mission === 21
        ? `${b.units.filter((u) => u.enemy && u.hp).length} foes`
        : b.mission === 20
          ? `${b.court.resistance}% resistance · ${b.court.rescued ? 'Safe' : b.units.some((u) => u.id === 'cart' && u.hp) ? 'Cart → H5' : 'Cart lost'}`
          : b.mission === 19
            ? 'Fort +25%'
            : b.mission === 18
              ? `${occupied}/2 · ${food} food`
              : b.mission === 16
                ? b.resolved
                  ? 'Relief sent'
                  : 'Aid needed'
                : b.mission === 13
                  ? `${occupied}/2 · ${food} food`
                  : b.mission === 9
                    ? `${food} food`
                    : b.mission === 10
                      ? `${occupied}/2 · ${b.north.breached ? 'Breached' : 'Fort +25%'}`
                      : b.mission === 11
                        ? `${occupied}/2 · ${food} food`
                        : b.mission === 4
                          ? (b.rallied ? 'Rallied' : 'Rally needed') +
                            ' · ' +
                            (b.units.find((u) => u.id === 'refuge')?.hp ?? 0) +
                            ' HP'
                          : b.mission === 6
                            ? `Cart ${b.units.find((u) => u.id === 'cart')?.hp ?? 0}/60`
                            : b.mission === 7
                              ? `${b.units.filter((u) => u.kind === 'Site' && u.hp).length}/2 safe`
                              : b.mission === 8
                                ? `${b.stability}/60`
                                : ''
  const canRally =
    commander &&
    b.units.some((u) => {
      const a = center(commander.at),
        d = center(u.at)
      return (
        u.hp > 0 &&
        !u.enemy &&
        u.kind !== 'Site' &&
        u.kind !== 'Cart' &&
        u.id !== 'bayin' &&
        u.morale < 100 &&
        Math.abs(a.y - d.y) <= 117 &&
        Math.abs(a.x - d.x) / 100 + Math.abs(a.y - d.y) / 117 <= 2
      )
    })
  const [confirmOrders, ask] = useState(false)
  const [actor, select] = useState('bayin')
  const [target, aim] = useState<number>()
  const [restart, confirm] = useState(false)
  const [sound, setSound] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [info, setInfo] = useState(false)
  const [focus, focusOn] = useState<{ at: number }>()
  const { pose, active, struck, skip } = useEffects(view, reduced, speed, sound)
  const busy = !!active
  const visible = active ? (struck ? active.after : active.before) : b.units
  const unit = visible.find((u) => u.id === actor && u.hp > 0)
  const at = (n?: number) => b.units.find((u) => u.at === n && u.hp > 0)
  const options = view.options?.[actor]
  const targets = storyTargets(unit, b.units, options)
  const move = options?.moves.find((m) => m.path.at(-1) === target)
  const depot = actor === 'cart' && b.mission === 9 && !b.north.depot && move?.path.includes(12)
  const hit = options?.attacks.find((a) => a.target === at(target)?.id)
  const enemy = at(target)
  const destination = target === undefined ? '' : coord(target)
  const previousTurn = active?.actor.enemy && !b.result

  function issue(action: Order, attackAfter?: string) {
    if (busy || !order(action, attackAfter)) return
    if (sound && action.type !== 'Rally' && (action.type === 'EndTurn' || reduced))
      cue(action.type === 'Attack' ? 'attack' : action.type === 'Move' ? 'move' : 'turn')
    if (sound && action.type === 'Coordinate') cue('drums')
    if (sound && action.type === 'Rally') cue('turn')
    aim(undefined)
    focusOn(undefined)
    if (action.type === 'Restart') {
      select('bayin')
      const deployment = map.deployment.find(
        ([id]) =>
          id ===
          (commander?.kind === 'U07'
            ? 'shot'
            : commander?.kind === 'U06'
              ? 'tusk'
              : commander?.kind === 'U05'
                ? 'horse'
                : commander?.kind === 'U04'
                  ? 'bow'
                  : 'bayin'),
      )
      if (deployment) focusOn({ at: Number(deployment[2]) })
    }
  }
  function replay() {
    issue({ type: 'Restart' })
    confirm(false)
  }
  function choose(n: number, center = false, preview = false) {
    if (busy) return
    const ally = at(n)
    if (ally?.id === 'king' || ally?.kind === 'Site') {
      focusOn({ at: n })
      setInfo(true)
      return
    }
    if (ally && !ally.enemy) {
      select(ally.id)
      aim(undefined)
    } else if (!confirmOrders && !preview && !b.result) {
      const from = targets.get(n)
      if (ally?.enemy && unit && from !== undefined) {
        if (from === unit.at) issue({ type: 'Attack', payload: { actor, target: ally.id } })
        else issue({ type: 'Move', payload: { actor, to: from } }, ally.id)
        return
      }
      if (!ally && options?.moves.some((m) => m.path.at(-1) === n)) {
        issue({ type: 'Move', payload: { actor, to: n } })
        return
      }
      aim(n)
    } else aim(n)
    if (sound) cue('select')
    focusOn(center ? { at: n } : undefined)
  }
  const hint =
    unit?.reload === 2
      ? 'Fired this turn · Reloading next turn.'
      : unit?.reload === 1
        ? 'Reloading · Move now, fire again next turn.'
        : unit?.id === 'cart' && b.mission === 20
          ? b.court.rescued
            ? 'Families safe at the ferry.'
            : 'Move the cart to H5 to evacuate the families.'
          : target !== undefined
            ? destination +
              ' · ' +
              ground[terrain[target]] +
              ' · ' +
              (enemy ? `${names[enemy.id]} is out of reach.` : 'No legal move here.')
            : !unit
              ? 'Choose a surviving unit.'
              : !confirmOrders && targets.size
                ? 'Tap a red target to move into range and attack.'
                : options?.attacks.length
                  ? 'Choose a red target to preview your attack.'
                  : !options?.moves.length
                    ? 'Select another unit or end your turn.'
                    : !b.mission && !b.tutorial && actor === 'bayin'
                      ? 'Choose a blue dot to move your commander.'
                      : confirmOrders
                        ? 'Choose a blue dot to preview the route.'
                        : 'Tap a blue dot to move.'
  return (
    <main
      data-court={actOf(b.mission + 1) + 1}
      className={`field ${reduced ? 'still' : ''}`}
      data-action={active?.type ?? 'idle'}
    >
      <div className="orders">
        <div className="mission-title">
          <button
            type="button"
            className="round-tool"
            aria-label="Campaign"
            title="Back to campaign"
            onClick={back}
          >
            <Standard />
            <ChevronLeft />
          </button>
          <div>
            <small>
              {b.mission >= 17
                ? 'Act V'
                : b.mission >= 13
                  ? 'Act IV'
                  : b.mission >= 9
                    ? 'Act III'
                    : actTwo
                      ? 'Act II'
                      : 'Act I'}
              　·　Battle {battleId(b.mission).slice(1)}
            </small>
            <h1>{map.title}</h1>
          </div>
        </div>
        <div className={`turn ${active?.actor.enemy ? 'enemy-phase' : ''}`}>
          <span className="sunmark">
            <Sun />
          </span>
          <div>
            <strong>
              Turn {previousTurn ? b.turn - 1 : b.turn} / {map.limit}
            </strong>
            <small>
              {active?.actor.enemy ? 'Enemy turn' : b.result && !busy ? 'Battle over' : 'Your turn'}
            </small>
          </div>
        </div>
        <div className="battle-tools">
          <button
            type="button"
            disabled={busy}
            onClick={expand}
            title="Battle levels"
            aria-label="Battle levels"
          >
            <Swords />
          </button>
          <button
            type="button"
            aria-label="Battle guide and log"
            title="Battle guide and log"
            disabled={busy}
            onClick={() => setInfo(true)}
          >
            <ScrollText />
          </button>
          <button
            type="button"
            aria-label={sound ? 'Mute' : 'Enable sound'}
            title={sound ? 'Mute' : 'Enable sound'}
            onClick={() => {
              if (!sound) cue('select')
              setSound(!sound)
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          {!reduced && (
            <button
              type="button"
              className="pace"
              aria-label="Battle speed"
              title="Battle speed"
              onClick={() => setSpeed(speed === 1 ? 2 : 1)}
            >
              {speed}×
            </button>
          )}
          <button
            type="button"
            aria-label="Restart"
            title="Restart"
            disabled={busy}
            onClick={() => confirm(true)}
          >
            <RotateCcw />
          </button>
        </div>
      </div>
      <div className="theatre">
        <MapView
          north={b.north}
          linked={b.court.linked}
          mission={b.mission}
          actor={actor}
          target={target}
          units={b.units}
          options={options}
          busy={busy}
          focusCell={focus}
          reduced={reduced}
          pose={pose}
          approaches={confirmOrders ? undefined : targets}
          onCell={(n, preview) => choose(n, false, preview)}
        />
        <button
          type="button"
          className={food !== null && food <= 2 ? 'objective low-food' : 'objective'}
          aria-label="Mission objectives"
          disabled={busy}
          onClick={() => setInfo(true)}
        >
          <Flag />{' '}
          {b.mission === 4
            ? `C3 · ${progress}`
            : map.objective + (progress ? ` · ${progress}` : '')}
          {b.mission === 3 ? ` · ${b.held}/2` : ''} <CircleHelp />
        </button>
        {b.mission > 0 && (
          <button
            className="rally"
            type="button"
            title={`Victor of Ten Directions · +${rally} morale within two hexes`}
            disabled={busy || !!b.cooldown || !canRally}
            onClick={() => issue({ type: 'Rally' })}
          >
            <Flag />
            {b.cooldown
              ? `Rally · ${b.cooldown} turns`
              : canRally
                ? `Rally +${rally}`
                : 'No ally in range'}
          </button>
        )}
        {!busy &&
          !b.result &&
          ((b.mission === 5 && commander?.at === 26) ||
            (b.mission === 8 && commander?.at === 24 && b.stability >= 60)) && (
            <button
              type="button"
              className="primary decree"
              onClick={() => issue({ type: b.mission === 5 ? 'Negotiate' : 'Appoint' })}
            >
              <Crown />
              {b.mission === 5 ? 'Negotiate surrender' : 'Appoint council'}
            </button>
          )}
        {b.mission >= 18 && view.snapshot.cleared >= 22 && (
          <button
            type="button"
            className="rally coordinate"
            disabled={busy || !!b.result || !!b.court.cooldown}
            onClick={() => link(true)}
          >
            <Crown size={14} />
            {b.court.cooldown ? `Link · ${b.court.cooldown} turns` : 'Link troops'}
          </button>
        )}
        {!busy &&
          !b.result &&
          b.mission === 19 &&
          b.units.some((u) => !u.enemy && u.hp && u.at === 24) && (
            <button type="button" className="primary decree" onClick={() => debate(true)}>
              Hear the terms
            </button>
          )}
        {!busy && !b.result && b.mission === 14 && commander?.at === 24 && (
          <button type="button" className="primary decree" onClick={() => hear(true)}>
            <Crown />
            Meet Mekuti
          </button>
        )}
        {!busy &&
          !b.result &&
          b.mission === 16 &&
          !b.resolved &&
          b.units.some((u) => !u.enemy && u.hp && u.at === 22) && (
            <button className="primary decree" type="button" onClick={() => issue({ type: 'Aid' })}>
              Send relief · +25 HP
            </button>
          )}
        {!busy && !b.result && options?.breach && target === undefined && (
          <button
            className="primary decree"
            type="button"
            onClick={() => issue({ type: 'Breach', payload: { actor } })}
          >
            <Shield />
            Breach H3 · Use attack
          </button>
        )}
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="battle-bar">
        <div
          className={
            b.units.some((u) => u.id === 'reserve') || b.mission >= 16
              ? 'roster deployed'
              : 'roster'
          }
        >
          {(b.mission
            ? visible
                .filter((u) => !u.enemy && u.id !== 'king' && u.kind !== 'Site')
                .map((u) => u.id)
            : ['bayin', 'guard', 'cart']
          ).map((id) => {
            const u = visible.find((item) => item.id === id)
            if (!u) return null
            const done =
              !busy &&
              !view.options?.[id]?.moves.length &&
              !view.options?.[id]?.attacks.length &&
              !view.options?.[id]?.breach
            const label = `${id === 'reserve' ? `Reserve ${u.kind}` : names[id]} · ${u.hp} HP${u.hp === 0 ? ' · Fallen' : done ? ' · Done' : ''}`
            return (
              <button
                type="button"
                key={id}
                className={`soldier ${id} ${done ? 'spent' : ''}`}
                aria-pressed={id === actor}
                aria-label={label}
                title={label}
                disabled={!u.hp || busy}
                onClick={() => choose(u.at, true)}
              >
                <span
                  className="portrait regiment"
                  style={regiment(companyIcon(u.kind, id === 'bayin'))}
                />
                <span className="strength">
                  <i style={{ width: `${u.hp}%` }} />
                </span>
                {id === 'bayin' && <Crown />}
              </button>
            )
          })}
        </div>
        <div className="unit-data">
          {unit ? (
            <>
              <div className="unit-title">
                {unit.id === 'reserve' ? unit.kind : names[unit.id]}
                {unit.grade === 'Elite' ? ' ★★' : unit.grade === 'Veteran' ? ' ★' : ''}{' '}
                <span>
                  <Heart />
                  {unit.hp}
                </span>
              </div>
              <div className="figures">
                <span title="Attack">
                  <Swords /> {unit.atk}
                  {b.court.linked.includes(unit.id) ? ' +8%' : ''}
                </span>
                <span title="Defense">
                  <Shield /> {unit.def}
                </span>
                <span title="Movement">
                  <Footprints /> {unit.speed}
                </span>
                <span title="Morale">
                  <Flag /> {unit.morale}
                </span>
              </div>
            </>
          ) : (
            <div className="unit-title">Unit fallen</div>
          )}
        </div>
        <div className="decision" aria-live="polite">
          {active ? (
            <div className="resolution">
              <small>{active.actor.enemy ? 'Enemy action' : 'In progress'}</small>
              <p>
                {names[active.actor.id]}{' '}
                {active.type === 'move'
                  ? `→ ${coord(active.path[active.path.length - 1])}`
                  : `vs. ${names[active.victim.id]}`}
              </p>
            </div>
          ) : move ? (
            <>
              <div>
                <small>
                  Cost {move.cost} ·{' '}
                  {depot ? '+3 food' : ground[terrain[move.path[move.path.length - 1]]]}
                  {food !== null &&
                    actor === 'cart' &&
                    ` · ${food + (depot ? 3 : 0) - 1} after turn`}
                </small>
                <p>{move.path.map(coord).join(' → ')}</p>
              </div>
              <button
                type="button"
                className="primary"
                onClick={() =>
                  issue({ type: 'Move', payload: { actor, to: move.path[move.path.length - 1] } })
                }
              >
                Move to {destination}
              </button>
            </>
          ) : hit ? (
            <>
              <div className="forecast">
                <span style={regiment(companyIcon(enemy?.kind ?? 'U01'))} />
                <div>
                  <small>
                    {names[hit.target]}
                    {unit?.siege && enemy && terrain[enemy.at] === 't'
                      ? ` · +${unit.siege} vs fort`
                      : ''}
                  </small>
                  <p>{enemy?.hp} HP</p>
                </div>
              </div>
              <button
                type="button"
                className="primary strike"
                onClick={() => issue({ type: 'Attack', payload: { actor, target: hit.target } })}
              >
                Attack · {hit.damage} damage
              </button>
            </>
          ) : (
            <div className="guidance">
              <small>
                {unit?.kind === 'U07' || unit?.kind === 'U08'
                  ? `${unit.kind === 'U08' ? 'Artillery' : 'Matchlocks'} · Range ${unit.range}${unit.siege ? ` · +${unit.siege} vs fort` : ''}`
                  : b.mission
                    ? map.objective
                    : !b.tutorial
                      ? 'Move Bayinnaung once'
                      : 'Supply escort'}
              </small>
              <p>{hint}</p>
            </div>
          )}
          {target !== undefined && !busy && (
            <button
              type="button"
              className="cancel"
              aria-label="Cancel"
              onClick={() => aim(undefined)}
            >
              <X />
            </button>
          )}
        </div>
        {/* A press held through the last animation frame must never release
            onto the next turn's action. Give each control its own DOM node. */}
        {busy ? (
          <button key="skip" type="button" className="end-turn" onClick={skip}>
            Skip <SkipForward />
          </button>
        ) : (
          <button
            type="button"
            key="end-turn"
            className="end-turn"
            disabled={!!b.result}
            onClick={() => (food === 1 ? warn(true) : issue({ type: 'EndTurn' }))}
          >
            End turn <ChevronsRight />
          </button>
        )}
      </div>
      <div className="battle-sr" aria-live="polite">
        {!busy && view.events.map(describe).join(' ')}
      </div>
      {rationWarning && (
        <Dialog title="Last ration" onClose={() => warn(false)}>
          <h2>Last ration</h2>
          <p>
            Ending the turn uses your last food and loses the mission, even on the objective.{' '}
            {b.mission === 9 && !b.north.depot
              ? 'Take the cart to D2 if you can.'
              : 'Restart to try a faster route.'}
          </p>
          <button type="button" className="primary" onClick={() => warn(false)}>
            Keep planning
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              warn(false)
              issue({ type: 'EndTurn' })
            }}
          >
            End turn anyway
          </button>
        </Dialog>
      )}
      {audience && (
        <Dialog title="Chiang Mai negotiations" onClose={() => hear(false)}>
          <div
            className="envoy"
            style={{
              backgroundImage: `linear-gradient(0deg,#081413dd,transparent 60%),url(${asset(mekuti.assetId).url})`,
            }}
          >
            <h2>{mekuti.name}</h2>
          </div>
          <div className="eyebrow">{mekuti.role} · Dramatized</div>
          <blockquote>“{mekuti.dialogue}”</blockquote>
          <p>
            Both offers preserve local rule and open recruitment. The first treaty carries into B16
            for two turns. Only your first victory records terms.
          </p>
          {[false, true].map((tribute) => (
            <button
              className="secondary"
              type="button"
              key={String(tribute)}
              onClick={() => {
                hear(false)
                issue({ type: 'Terms', payload: { tribute } })
              }}
            >
              {tribute ? 'Tribute · 25 gold per turn' : 'Alliance · 10 more loyalty'}
            </button>
          ))}
        </Dialog>
      )}
      {terms && (
        <Dialog title="The first submission" onClose={() => debate(false)}>
          <span className="eyebrow">1564 · Maha Chakkraphat</span>
          <h2>Tributary terms</h2>
          <p>
            “We will send tribute. Leave the granaries with their keepers.” The court remains in
            power. Your terms affect resistance in B21.
          </p>
          {[true, false].map((lenient) => (
            <button
              key={String(lenient)}
              type="button"
              className={lenient ? 'primary' : 'secondary'}
              onClick={() => {
                debate(false)
                issue({ type: 'Compact', payload: { lenient } })
              }}
            >
              {lenient ? 'Protect the granaries' : 'Demand a levy · +10 morale, +15 resistance'}
            </button>
          ))}
        </Dialog>
      )}
      {links && (
        <Dialog title="Grand Imperial Army" onClose={() => link(false)}>
          <span className="eyebrow">S-B2 · Three-turn cooldown</span>
          <h2>Grand Imperial Army</h2>
          <p>
            Link two different classes beside the commander for +8% attack this turn. Choose units
            that have not fired and are ready. Rally has its own cooldown.
          </p>
          {pairs.length === 0 && (
            <p>Move two ready companies to adjacent hexes around your commander.</p>
          )}
          {pairs.map(([a, b]) => (
            <button
              type="button"
              className="secondary"
              key={a.id + b.id}
              onClick={() => {
                link(false)
                issue({ type: 'Coordinate', payload: { a: a.id, b: b.id } })
              }}
            >
              {names[a.id]} {coord(a.at)} + {names[b.id]} {coord(b.at)}
            </button>
          ))}
        </Dialog>
      )}
      {info && (
        <Dialog title="Battle guide" onClose={() => setInfo(false)}>
          <div className="eyebrow">
            Battle {battleId(b.mission).slice(1)} · {map.limit} turns
          </div>
          <h2>{map.title}</h2>
          {b.mission === 3 && (
            <div className="mentor">
              <span style={{ backgroundImage: `url(${asset('act-portraits').url})` }} />
              Tabinshwehti · {b.units.find((u) => u.id === 'king')?.hp} HP
            </div>
          )}
          <p>{map.brief}</p>
          <p>
            Choose a unit. Tap a blue dot to move or a red target to approach and attack. Hold Shift
            while clicking to preview a single step.
          </p>
          <label className="confirm-orders">
            <input
              type="checkbox"
              checked={confirmOrders}
              onChange={(e) => {
                ask(e.target.checked)
                aim(undefined)
              }}
            />
            Confirm each move and attack
          </label>
          <button type="button" className="secondary" onClick={expand}>
            <Swords />
            Play battle levels
          </button>
          {b.mission >= 18 && (
            <p>
              Matchlocks have range 3. Artillery has range 4. Both can move while reloading but must
              skip one turn of fire. W08 applies only against a fort.
            </p>
          )}
          {b.mission === 20 && (
            <p>
              A cart at H5 is safe and lowers resistance by 20. Civilian rescue is optional. Occupy
              D3 with a fighting company.
            </p>
          )}
          {b.mission === 22 && (
            <p>
              Open Link troops before attacking. Two different classes next to your commander can
              gain +8% attack for this turn. Protect both D2 and D5 for W12.
            </p>
          )}
          {b.mission === 16 && (
            <p>
              Move to E3 early to draw the raiders away. Send relief once to restore up to 25 HP at
              both villages.
            </p>
          )}
          {b.mission === 9 && (
            <p>
              Depot D2 · {b.north.depot ? 'Depleted' : '3 food available'}. Food must stay above
              zero after the enemy turn.
            </p>
          )}
          {b.mission === 10 && (
            <p>
              Relief guard · {b.units.find((u) => u.id === 'watch')?.hp} HP. H3 garrison defense ·{' '}
              {b.north.breached ? 80 : 100}. Select infantry beside H3 to breach.
            </p>
          )}
          {b.mission === 11 && <p>Ridge tiles cost 3 movement. Spearmen must use the valley.</p>}
          {b.mission >= 9 && (
            <p>
              Command ·{' '}
              {commander?.kind === 'U07'
                ? 'Matchlocks'
                : commander?.kind === 'U06'
                  ? 'Elephants'
                  : commander?.kind === 'U05'
                    ? 'Cavalry'
                    : commander?.kind === 'U04'
                      ? 'Archers'
                      : 'Infantry'}
              . A single star marks Veterans and two stars mark Elites.
            </p>
          )}
          {actTwo && (
            <p>
              {progress}{' '}
              {b.mission === 8 &&
                ' · ' +
                  ['C2', 'D5']
                    .map((name, i) => name + (b.restored[i] ? ' ✓' : ' open'))
                    .join(' · ')}{' '}
              {b.units.filter((u) => u.kind === 'Site').map((u) => ` · ${names[u.id]} ${u.hp} HP`)}
            </p>
          )}
          {b.mission > 0 && (
            <p>
              Victor of Ten Directions grants {rally} morale to other allies within two hexes, up to
              100. Rally recharges after three turns. Archers have range three.
            </p>
          )}
          <p>
            Choose a blue unit, then tap a blue dot to move. Forests and hills cost two movement
            points. Roads and plains cost one.
          </p>
          <p>
            Tap a marked enemy to attack. Attacking ends that unit’s actions for the turn. Stay near
            the commander for stronger attacks.
          </p>
          <p>
            Use + to zoom, drag the map to pan and tap a portrait to find your troops. The numbers
            below each name show attack, defense, movement and morale.
          </p>
          <div className="eyebrow">
            <CornerDownRight />
            Last order
          </div>
          {view.events.length ? (
            view.events.map((e) => <p key={e.id}>{describe(e)}</p>)
          ) : (
            <p>Awaiting orders.</p>
          )}
          <button type="button" className="primary" onClick={() => setInfo(false)}>
            Return to battle
          </button>
        </Dialog>
      )}
      {restart && (
        <Dialog title="Restart mission" onClose={() => confirm(false)}>
          <h2>Restart mission?</h2>
          <p>This resets the battle. Earned rewards stay with you.</p>
          {b.reward && actTwo && last && (
            <p>
              +{last.gold} gold · +{last.materials} materials · +{last.xp} XP
            </p>
          )}
          <button type="button" className="primary" onClick={replay}>
            Confirm restart
          </button>
        </Dialog>
      )}
      {b.result && !busy && (
        <Dialog title={b.result} onClose={back}>
          <div className="eyebrow">
            {battleId(b.mission)} · Turn {b.turn}
          </div>
          <h2>{b.result === 'victory' ? 'Victory' : 'Defeat'}</h2>
          <p>
            {b.result === 'victory'
              ? map.ending +
                (b.mission === 14
                  ? b.pacts.tribute[0]
                    ? ' Terms · Tribute.'
                    : ' Terms · Alliance.'
                  : '')
              : b.court.resistance >= 100
                ? 'Resistance reached 100. Keep a fighting company at D3.'
                : b.units.some(
                      (u) =>
                        !u.hp &&
                        ([map.protect, 'bayin'].includes(u.id) ||
                          (b.mission === 16 && u.kind === 'Site')),
                    )
                  ? 'A protected unit fell.'
                  : food === 0
                    ? 'Your army ran out of food. Finish the last enemy turn with at least one ration.'
                    : 'Time ran out before the objectives were complete.'}
          </p>
          {b.result === 'victory' && b.mission === 20 && (
            <p>
              {b.court.rescued
                ? 'The last families reached the ferry.'
                : 'The ferry left without the families.'}{' '}
              Resistance · {b.court.resistance}
            </p>
          )}
          {b.result === 'victory' && b.mission === 22 && (
            <p>
              {sites} of 2 districts safe.{' '}
              {b.court.drum
                ? 'W12 royal war drum earned.'
                : view.snapshot.realm.south.drum
                  ? 'Royal war drum already earned.'
                  : 'Save both districts on a replay to earn W12.'}
            </p>
          )}
          {b.result === 'victory' && (
            <p>
              {b.reward
                ? `First victory · ${map.reward.split(' · Optional')[0]}`
                : 'Replay complete · First victory rewards already paid.'}
            </p>
          )}
          {b.reward && actTwo && last && (
            <p>
              +{last.gold} gold · +{last.materials} materials · +{last.xp} XP
            </p>
          )}
          <button type="button" className="primary" onClick={replay}>
            {b.result === 'victory' ? 'Replay' : 'Retry'}
          </button>
          <button type="button" className="secondary" onClick={back}>
            Back to campaign
          </button>
        </Dialog>
      )}
    </main>
  )
}
