import { useState } from 'react'
import { ArrowRight, ChevronLeft, Coins, Crown, Plus, Swords, TreePine, X, Zap } from 'lucide-react'
import {
  type Army,
  type Theater,
  type Structure,
  arms,
  generals,
  available,
  location,
  at,
} from './theater'
import { type Order, costs, deployError, pads } from './orders'
import { Sprite } from './Landscape'
import './command.css'
export function Purse({ a }: { a: Army }) {
  return (
    <span className="cr-purse">
      <span title="Gold">
        <Coins />
        {a.gold}
      </span>
      <span title="Timber">
        <TreePine />
        {a.wood}
      </span>
      <span title="Energy">
        <Zap />
        {a.energy}
      </span>
    </span>
  )
}
function Strip({ k }: { k: number }) {
  const a = arms[k]
  return (
    <div className="cr-stats">
      {[
        ['Attack', a.power],
        ['Armor', a.armor],
        ['Range', a.range],
        ['Move', a.move],
      ].map(([n, v]) => (
        <div key={n}>
          <small>{n}</small>
          <b>{v}</b>
        </div>
      ))}
    </div>
  )
}
export function Muster({ s, b, deploy }: { s: Theater; b: Structure; deploy: (o: Order) => void }) {
  const navy = b.kind === 'Dock'
  const [kinds, select] = useState<number[]>([navy ? 7 : 0])
  const [leader, assign] = useState(-1)
  const [to, setTo] = useState(pads(s, b)[0])
  const [view, inspect] = useState(navy ? 7 : 0)
  const error = deployError(s, b, kinds, leader)
  const g = generals[leader]
  return (
    <div className="cr-muster">
      <div className="cr-kicker">
        {location(s, b.at)} · {b.kind} <Purse a={s.funds.You} />
      </div>
      <h2>{navy ? 'Launch a fleet' : 'Raise a legion'}</h2>
      <div className="cr-assembly">
        <div>
          <h3>
            Companies <small>Choose up to three</small>
          </h3>
          <div className="cr-units">
            {arms.map(
              (a, k) =>
                navy === (k === 7) && (
                  <button
                    key={a.name}
                    type="button"
                    aria-label={`Add ${a.name}`}
                    data-active={view === k}
                    disabled={!available(s.mission, k)}
                    onClick={() => {
                      inspect(k)
                      if (kinds.length < 3) select([...kinds, k])
                    }}
                    title={a.note}
                  >
                    <Sprite id={k} />
                    <span>
                      {a.name}
                      {available(s.mission, k) ? (
                        <Purse a={costs([k], -1)} />
                      ) : (
                        <small>From B{[0, 0, 0, 0, 3, 19, 20][k]}</small>
                      )}
                    </span>
                    {kinds.length < 3 && available(s.mission, k) && <Plus />}
                  </button>
                ),
            )}
          </div>
          <Strip k={view} />
          <p>{arms[view].note}</p>
        </div>
        <div>
          <h3>
            General <small>Optional · 20 gold, 1 energy</small>
          </h3>
          <div className="cr-leaders">
            {generals.map((v, i) => {
              const used = s.units.find((u) => u.side === 'You' && u.general === i)
              return (
                <button
                  key={v.name}
                  type="button"
                  title={v.trait}
                  aria-pressed={i === leader}
                  disabled={!!used}
                  onClick={() => assign(i === leader ? -1 : i)}
                >
                  <Sprite sheet="captains" id={i} />
                  <span>
                    {v.name}
                    <small>{used ? location(s, used.at) : v.role}</small>
                  </span>
                </button>
              )
            })}
          </div>
          <p>
            {g
              ? `${g.trait} · ${g.skill} · ${g.effect}`
              : 'Assign an officer for a passive bonus and a command skill. Each officer leads one legion.'}
          </p>
          <div className="cr-slots">
            {[0, 1, 2].map((i) => (
              <button
                key={i}
                type="button"
                aria-label={kinds[i] === undefined ? 'Empty slot' : `Remove ${arms[kinds[i]].name}`}
                disabled={kinds[i] === undefined}
                onClick={() => select(kinds.filter((_, j) => j !== i))}
              >
                {kinds[i] !== undefined ? (
                  <>
                    <Sprite id={kinds[i]} />
                    <X />
                  </>
                ) : (
                  <Plus />
                )}
              </button>
            ))}
          </div>
          <div className="cr-spawn">
            <small>Deploy at</small>
            {pads(s, b).map((n) => (
              <button key={n} type="button" aria-pressed={n === to} onClick={() => setTo(n)}>
                {location(s, n)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="cr-submit">
        <Purse a={costs(kinds, leader)} />
        <output>{error}</output>
        <button
          type="button"
          className="primary"
          disabled={!!error || to === undefined || !!at(s, to)}
          onClick={() => deploy({ op: 'deploy', base: b.at, to, kinds, general: leader })}
        >
          Deploy {to !== undefined ? location(s, to) : ''}
          <ArrowRight />
        </button>
      </div>
    </div>
  )
}
export function Gallery({ back }: { back: () => void }) {
  const [k, choose] = useState(0),
    [i, pick] = useState(0)
  const a = arms[k],
    g = generals[i]
  return (
    <div className="cr-gallery">
      <div className="cr-kicker">
        <button type="button" onClick={back}>
          <ChevronLeft />
          Back
        </button>
        Armory · Painted roster
      </div>
      <h2>Companies &amp; commanders</h2>
      <div className="cr-collection">
        <div className="cr-cards">
          {arms.map((v, j) => (
            <button type="button" key={v.name} onClick={() => choose(j)} aria-pressed={k === j}>
              <Sprite id={j} />
              {v.name}
            </button>
          ))}
        </div>
        <div className="cr-art">
          <Sprite id={k} />
        </div>
        <div className="cr-profile">
          <div className="cr-kicker">
            <Swords />
            Company {k + 1}
          </div>
          <h2>{a.name}</h2>
          <Strip k={k} />
          <p>{a.note}</p>
          <p>
            <strong>Strong against</strong>{' '}
            {a.beats.map((j) => arms[j].name.toLowerCase()).join(', ')}.
          </p>
          <div className="cr-officer">
            <Sprite id={i} sheet="captains" />
            <div>
              <small>{g.role}</small>
              <h3>{g.name}</h3>
              <p>{g.trait}</p>
            </div>
          </div>
          <p>
            <Crown size={16} /> {g.skill} · {g.effect}. Costs 2 energy, recharges in 3 turns.
          </p>
          <div className="cr-chiefs">
            {generals.map((v, j) => (
              <button
                key={v.name}
                type="button"
                aria-label={v.name}
                aria-pressed={i === j}
                onClick={() => pick(j)}
              >
                <Sprite id={j} sheet="captains" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
