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
import { asset } from '../../catalog'
import { Dialog } from '../../state/ui/Dialog'
import { cue } from './audio'
import { useEffects } from './useEffects'
import { coord, goal, ground, map, names, terrain } from './field'
import { MapView } from './MapView'
import './board.css'

type Props = {
  view: BattleView
  battle: Battle
  order: (action: Order) => boolean
  back: () => void
  reduced: boolean
  error: string
}

function describe(e: BattleView['events'][number]) {
  const actor = names[e.actorId]
  if (Array.isArray(e.payload))
    return `${actor} moved to ${coord(e.payload[e.payload.length - 1])}.`
  if (e.type === 'attack') return `${actor} hit ${names[e.targetIds[0]]} for ${e.payload} damage.`
  return e.type === 'victory' ? 'The cart reached the gate.' : 'Your escort fell.'
}

export function Battlefield({ view, battle: b, order, back, reduced, error }: Props) {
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
  const move = options?.moves.find((m) => m.path.at(-1) === target)
  const hit = options?.attacks.find((a) => a.target === at(target)?.id)
  const enemy = at(target)
  const destination = target === undefined ? '' : coord(target)
  const previousTurn = active?.actor.enemy && !b.result
  const portrait = asset('escort').url
  function issue(action: Order) {
    if (busy || !order(action)) return
    if (sound && (action.type === 'EndTurn' || reduced))
      cue(action.type === 'Attack' ? 'attack' : action.type === 'Move' ? 'move' : 'turn')
    aim(undefined)
    focusOn(undefined)
    if (action.type === 'Restart') {
      select('bayin')
      focusOn({ at: 19 })
    }
  }
  function replay() {
    issue({ type: 'Restart' })
    confirm(false)
  }
  function choose(n: number, center = false) {
    if (busy) return
    const ally = at(n)
    if (ally && !ally.enemy) {
      select(ally.id)
      aim(undefined)
    } else aim(n)
    if (sound) cue('select')
    focusOn(center ? { at: n } : undefined)
  }
  const hint =
    target !== undefined
      ? destination +
        ' · ' +
        ground[terrain[target]] +
        ' · ' +
        (enemy ? `${names[enemy.id]} is out of reach.` : 'No legal move here.')
      : !unit
        ? 'Choose a surviving unit.'
        : options?.attacks.length
          ? 'Choose a red target to preview your attack.'
          : !options?.moves.length
            ? 'Select another unit or end your turn.'
            : !b.tutorial && actor === 'bayin'
              ? 'Choose a blue dot to move your commander.'
              : 'Choose a blue dot to preview the route.'
  return (
    <main className={`field ${reduced ? 'still' : ''}`} data-action={active?.type ?? 'idle'}>
      <div className="orders">
        <div className="mission-title">
          <button
            type="button"
            className="round-tool"
            aria-label="Campaign"
            title="Back to campaign"
            onClick={back}
          >
            <ChevronLeft />
          </button>
          <div>
            <small>Act I　·　Battle 01</small>
            <h1>A Commander Rises</h1>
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
          actor={actor}
          target={target}
          units={b.units}
          options={options}
          busy={busy}
          focusCell={focus}
          reduced={reduced}
          pose={pose}
          onCell={choose}
        />
        <button
          type="button"
          className="objective"
          aria-label="Mission objectives"
          disabled={busy}
          onClick={() => setInfo(true)}
        >
          <Flag /> Escort the cart to I3 <CircleHelp />
        </button>
        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <div className="battle-bar">
        <div className="roster">
          {['bayin', 'guard', 'cart'].map((id) => {
            const u = visible.find((item) => item.id === id)
            if (!u) return null
            const done =
              !busy && !view.options?.[id]?.moves.length && !view.options?.[id]?.attacks.length
            const label = `${names[id]} · ${u.hp} HP${u.hp === 0 ? ' · Fallen' : done ? ' · Done' : ''}`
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
                <span className="portrait" style={{ backgroundImage: `url(${portrait})` }} />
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
                {names[unit.id]}{' '}
                <span>
                  <Heart />
                  {unit.hp}
                </span>
              </div>
              <div className="figures">
                <span title="Attack">
                  <Swords /> {unit.atk}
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
                  Cost {move.cost} · {ground[terrain[move.path[move.path.length - 1]]]}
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
                <span style={{ backgroundImage: `url(${portrait})` }} />
                <div>
                  <small>{names[hit.target]}</small>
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
              <small>{!b.tutorial ? 'Move Bayinnaung once' : 'Supply escort'}</small>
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
        {busy ? (
          <button type="button" className="end-turn" onClick={skip}>
            Skip <SkipForward />
          </button>
        ) : (
          <button
            type="button"
            className="end-turn"
            disabled={!!b.result}
            onClick={() => issue({ type: 'EndTurn' })}
          >
            End turn <ChevronsRight />
          </button>
        )}
      </div>
      <div className="battle-sr" aria-live="polite">
        {!busy && view.events.map(describe).join(' ')}
      </div>
      {info && (
        <Dialog title="Battle guide" onClose={() => setInfo(false)}>
          <div className="eyebrow">Battle 01 · {map.limit} turns</div>
          <h2>Supply escort</h2>
          <p>
            {b.tutorial ? 'Commander moved.' : 'Move Bayinnaung once.'} Bring the supply cart to the
            gold flag at {coord(goal)}. Keep both the cart and commander alive.
          </p>
          <p>
            Choose a blue unit, then a blue dot. Check the route and confirm. Forests and hills cost
            two movement points. Roads and plains cost one.
          </p>
          <p>
            Strike a red target next to your soldiers before ending your turn. The cart cannot
            attack. Stay near the commander for stronger attacks.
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
          <button type="button" className="primary" onClick={replay}>
            Confirm restart
          </button>
        </Dialog>
      )}
      {b.result && !busy && (
        <Dialog title={b.result} onClose={back}>
          <div className="eyebrow">B01 · Turn {b.turn}</div>
          <h2>{b.result === 'victory' ? 'Victory' : 'Defeat'}</h2>
          <p>
            {b.result === 'victory'
              ? 'The supply column reached Toungoo.'
              : b.units.some((u) => !u.hp && ['cart', 'bayin'].includes(u.id))
                ? 'The commander or supply cart fell.'
                : 'Time ran out before both objectives were complete.'}
          </p>
          {b.result === 'victory' && (
            <p>
              {b.reward
                ? 'First victory · Command and W01 unlocked.'
                : 'Replay complete · Rewards already earned.'}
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
