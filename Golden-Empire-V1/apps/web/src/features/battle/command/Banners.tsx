import { useState } from 'react'
import { ArrowRight, Crown, BookOpen, ExternalLink, Swords } from 'lucide-react'
import { acts, actOf, sources } from './chronicle'
import { type Theater, location, arms, generals } from './theater'
import { type Order, range } from './orders'
import { Sprite } from './Landscape'

export function Dispatch({ mission }: { mission: number }) {
  const act = acts[actOf(mission)],
    source = sources[act.source]
  return (
    <details className="fl-record">
      <summary>
        <BookOpen />
        Historical record · {act.date}
      </summary>
      <p>{act.history}</p>
      <a target="_blank" rel="noreferrer" href={source.href}>
        {source.label} <ExternalLink size={14} />
        <small>{source.detail}</small>
      </a>
      <small>The officers, engagements and map objectives are dramatized for play.</small>
    </details>
  )
}

export function Cards({
  s,
  selected,
  onPick,
  optional = false,
}: {
  s: Theater
  selected: number
  onPick: (i: number) => void
  optional?: boolean
}) {
  return (
    <div className="cr-leaders fl-cards">
      {generals.map((v, i) => {
        const used = s.units.find((u) => u.side === 'You' && u.general === i)
        return (
          <button
            key={v.name}
            type="button"
            title={v.trait}
            aria-pressed={i === selected}
            disabled={!!used}
            onClick={() => onPick(optional && i === selected ? -1 : i)}
          >
            <Sprite sheet="legends" id={i} />
            <span className="fl-name">
              {v.name}
              <small>{used ? `Serving · ${location(s, used.at)}` : v.role}</small>
            </span>
            {i === selected && <Crown />}
          </button>
        )
      })}
    </div>
  )
}
export function Banners({ s, hex, order }: { s: Theater; hex: number; order: (o: Order) => void }) {
  const units = s.units.filter((u) => u.side === 'You' && u.general < 0 && !u.fired)
  const [id, pick] = useState(units.find((u) => u.at === hex)?.id ?? units[0]?.id)
  const unit = units.find((v) => v.id === id)
  const free = (i: number) => !s.units.some((u) => u.side === 'You' && u.general === i)
  const preferred = generals.findIndex(
    (g, i) => free(i) && unit?.slots.some((slot) => g.kinds.includes(slot.kind)),
  )
  const [leader, assign] = useState(
    preferred >= 0 ? preferred : generals.findIndex((_, i) => free(i)),
  )
  const captain = generals[leader]
  const cost = s.funds.You.gold < 20 || s.funds.You.energy < 1
  return (
    <div className="fl-banners">
      <div className="cr-kicker">
        <Crown />
        Field command · {s.funds.You.gold} gold · {s.funds.You.energy} energy
      </div>
      <h2>Deploy a general</h2>
      <div className="fl-bench">
        <section>
          <h3>
            <Swords />
            Ready legions
          </h3>
          <div className="fl-units">
            {units.map((u) => (
              <button
                type="button"
                key={u.id}
                aria-pressed={u.id === id}
                onClick={() => pick(u.id)}
              >
                <Sprite id={u.slots[0].kind} />
                <span>
                  {location(s, u.at)} · {arms[u.slots[0].kind].name}
                  <small>
                    {u.slots.length} / 3 slots　·　Range {range(u, s)}
                  </small>
                </span>
              </button>
            ))}
          </div>
          {!units.length && <p>No free legion. Recruit troops or wait for the next turn.</p>}
          {captain ? (
            <>
              <h3>{captain.name}</h3>
              <p>{captain.trait}</p>
              <p>
                <b>{captain.skill}</b> · {captain.effect}
              </p>
              {unit && (
                <small>
                  {!captain.kinds.length
                    ? 'Supplies every legion'
                    : unit.slots.some((k) => captain.kinds.includes(k.kind))
                      ? 'Troop bonus active'
                      : 'Skill available · troop bonus inactive'}
                </small>
              )}
            </>
          ) : (
            <p>All six generals are serving.</p>
          )}
        </section>
        <Cards s={s} selected={leader} onPick={assign} />
      </div>
      <div className="cr-submit">
        <span>{cost ? 'Insufficient resources · ' : ''}20 gold · 1 energy</span>
        <button
          className="primary"
          disabled={cost || !unit || !captain}
          type="button"
          onClick={() => order({ op: 'assign', id, general: leader })}
        >
          Deploy{unit ? ` at ${location(s, unit.at)}` : ''}
          <ArrowRight />
        </button>
      </div>
    </div>
  )
}
