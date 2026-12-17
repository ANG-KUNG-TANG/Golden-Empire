import { useEffects } from './useEffects'
import { useState } from 'react'
import {
  ChevronLeft,
  Flag,
  Shield,
  ShoppingCart,
  Swords,
  Crown,
  Trees,
  Mountain,
  Volume2,
  VolumeX,
  RotateCcw,
} from 'lucide-react'
import maps from '../../../../../content/campaigns/B01-board.json'
import type { Battle, BattleView, Order } from '../../adapters/wasm/battle'
import { Dialog } from '../../state/ui/Dialog'
import { cue } from './audio'
import './board.css'
const map = maps[0]
const names: Record<string, string> = {
  bayin: 'Bayinnaung',
  guard: 'Infantry',
  cart: 'Supply cart',
  scout: 'Scouts',
  raider: 'Raiders',
}
const terrain: Record<string, string> = {
  '.': 'Plain',
  r: 'Road',
  o: 'Gate',
  f: 'Forest',
  h: 'Hill',
}
function coord(n: number) {
  return String.fromCharCode(65 + (n % 9)) + (1 + Math.floor(n / 9))
}
type Props = {
  view: BattleView
  battle: Battle
  order: (action: Order) => boolean
  back: () => void
  reduced: boolean
  error: string
}
export function Battlefield({ view, battle: b, order, back, reduced, error }: Props) {
  const [actor, select] = useState('bayin')
  const [target, aim] = useState<number>()
  const [restart, confirm] = useState(false)
  const [sound, mute] = useState(false)
  const [skip, setSkip] = useState(false)
  const board = useEffects(view, reduced || skip)
  const unit = b.units.find((u) => u.id === actor && u.hp > 0)
  const at = (n?: number) => b.units.find((u) => u.at === n && u.hp > 0)
  const options = view.options?.[actor]
  const move = options?.moves.find((m) => m.path.at(-1) === target)
  const hit = options?.attacks.find((a) => a.target === at(target)?.id)
  function issue(action: Order) {
    if (!order(action)) return
    if (sound) cue(action.type === 'Attack' ? 'attack' : action.type === 'Move' ? 'move' : 'turn')
    aim(undefined)
    if (action.type === 'Restart') select('bayin')
  }
  function replay() {
    issue({ type: 'Restart' })
    confirm(false)
  }
  const goal = map.goals[0]
  const destination = target === undefined ? '' : coord(target)
  return (
    <main className={`field ${skip || reduced ? 'still' : ''}`}>
      <div className="orders">
        <button type="button" onClick={back}>
          <ChevronLeft />
          Campaign
        </button>
        <b>B01 · A Commander Rises</b>
        <button
          type="button"
          aria-label={sound ? 'Mute' : 'Enable sound'}
          onClick={() => mute(!sound)}
        >
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
        {!reduced && (
          <button type="button" aria-pressed={skip} onClick={() => setSkip(!skip)}>
            {skip ? 'Effects off' : 'Effects on'}
          </button>
        )}
        <button type="button" onClick={() => confirm(true)}>
          <RotateCcw />
          Restart
        </button>
      </div>
      <div className="war">
        <section className="front">
          <div className="turn">
            <h2>Supply escort</h2>
            <strong>
              Turn {b.turn} / {map.limit}
            </strong>
          </div>
          <p>
            {b.tutorial ? 'Commander moved ✓' : 'Move Bayinnaung once.'} Escort the cart to the gold
            flag at {coord(goal)}. Protect both.
          </p>
          <div ref={board} className="hexmap">
            {map.terrain
              .join('')
              .split('')
              .map((tile, i) => {
                const u = at(i),
                  row = Math.floor(i / 9),
                  key = coord(i)
                const reachable = options?.moves.some((m) => m.path.at(-1) === i)
                const hostile = options?.attacks.some((a) => a.target === u?.id)
                const Icon = u
                  ? u.enemy
                    ? Swords
                    : u.id === 'cart'
                      ? ShoppingCart
                      : u.id === 'bayin'
                        ? Crown
                        : Shield
                  : i === goal
                    ? Flag
                    : tile === 'f'
                      ? Trees
                      : tile === 'h'
                        ? Mountain
                        : null
                const flash = view.events.find(
                  (e) =>
                    (e.type === 'attack' && e.targetIds.includes(u?.id ?? '')) ||
                    (e.type === 'move' && e.actorId === u?.id),
                )
                return (
                  <button
                    type="button"
                    key={key}
                    aria-label={[
                      key,
                      terrain[tile],
                      u && names[u.id],
                      u?.hp,
                      reachable && 'Move',
                      hostile && 'Attack',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    className={[
                      'hex',
                      terrain[tile],
                      u?.enemy ? 'foe' : '',
                      reachable ? 'reach' : '',
                      hostile ? 'hostile' : '',
                      u?.id === actor ? 'active' : '',
                      move?.path.includes(i) ? 'route' : '',
                      target === i ? 'aim' : '',
                    ].join(' ')}
                    style={{
                      left: `${(((i % 9) + (row % 2) * 0.5) * 100) / 9.5}%`,
                      top: `${((row * 3) / 19) * 100}%`,
                    }}
                    onClick={() => {
                      if (u && !u.enemy) {
                        select(u.id)
                        aim(undefined)
                      } else aim(i)
                    }}
                  >
                    <small>{key}</small>
                    {u && Icon ? (
                      <span className="piece" key={flash?.id || u.id} data-fx={flash?.type}>
                        <Icon />
                        <b>{u.hp}</b>
                      </span>
                    ) : Icon ? (
                      <Icon />
                    ) : null}
                    {reachable && <i />}
                    {hostile && <strong>!</strong>}
                  </button>
                )
              })}
          </div>
          <div className="legend">
            ● Reachable　 ⚔ Enemy　 ◆ Gold gate　 ·　 Forest & hills cost 2
          </div>
        </section>
        <aside>
          <div className="eyebrow">Your column</div>
          {b.units
            .filter((u) => !u.enemy)
            .map((u) => (
              <button
                type="button"
                key={u.id}
                className="soldier"
                disabled={!u.hp}
                aria-pressed={actor === u.id}
                onClick={() => {
                  select(u.id)
                  aim(undefined)
                }}
              >
                <span>
                  {names[u.id]}
                  <small>
                    {!u.hp
                      ? 'Fallen'
                      : u.attacked
                        ? 'Done'
                        : u.moved
                          ? u.range === 0
                            ? 'Done'
                            : 'Moved'
                          : 'Ready'}
                  </small>
                </span>
                {u.hp} HP
              </button>
            ))}
          <div className="decision">
            {unit && (
              <small>
                ATK {unit.atk}　 DEF {unit.def}　 Move {unit.speed}　 Morale {unit.morale}
              </small>
            )}
            {move ? (
              <>
                <p>
                  {move.path.map(coord).join(' → ')} · Cost {move.cost}
                </p>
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
                <p>
                  {names[hit.target]} · {at(target)?.hp} HP
                </p>
                <button
                  type="button"
                  className="primary"
                  onClick={() => issue({ type: 'Attack', payload: { actor, target: hit.target } })}
                >
                  Attack · {hit.damage} damage
                </button>
              </>
            ) : (
              <p>
                {target !== undefined
                  ? destination +
                    ' · ' +
                    (at(target)
                      ? `${names[at(target)?.id ?? '']} is out of reach.`
                      : 'No legal move here.')
                  : !unit
                    ? 'Select another unit.'
                    : unit.attacked || (unit.moved && unit.range === 0)
                      ? 'Choose another unit or end turn.'
                      : unit.moved
                        ? 'Attack an adjacent enemy or select another unit.'
                        : 'Choose a dotted hex to move or an enemy marked ! to attack.'}
              </p>
            )}
            {target !== undefined && (
              <button type="button" className="cancel" onClick={() => aim(undefined)}>
                Cancel
              </button>
            )}
          </div>
          <button type="button" className="secondary" onClick={() => issue({ type: 'EndTurn' })}>
            End turn
          </button>
          {error && <p role="alert">{error}</p>}
          <div className="log" aria-live="polite">
            {view.events.map((e) => (
              <p key={e.id}>
                {names[e.actorId]}{' '}
                {Array.isArray(e.payload)
                  ? `moved to ${coord(e.payload[e.payload.length - 1])}`
                  : e.type === 'attack'
                    ? `hit ${names[e.targetIds[0]]} for ${e.payload}`
                    : e.type}
              </p>
            ))}
          </div>
        </aside>
      </div>
      {restart && (
        <Dialog title="Restart mission" onClose={() => confirm(false)}>
          <h2>Restart mission?</h2>
          <p>This resets the battle. Earned rewards stay with you.</p>
          <button type="button" className="primary" onClick={replay}>
            Confirm restart
          </button>
        </Dialog>
      )}
      {b.result && (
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
