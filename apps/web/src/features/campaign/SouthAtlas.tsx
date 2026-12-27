import {
  ArrowRight,
  Castle,
  Check,
  ChevronLeft,
  Crown,
  Flag,
  Handshake,
  Lock,
  ShieldCheck,
  Ship,
  Signpost,
} from 'lucide-react'
import type { BattleView } from '../../adapters/wasm/battle'
import { asset, battleId } from '../../catalog'
import boards from '../../../../../content/campaigns/B01-board.json'
import './south.css'

const stops = [
  [
    14,
    30,
    Crown,
    'Maha Chakkraphat',
    'An envoy from Ayutthaya waits for a reply. Your words will affect resistance years from now.',
  ],
  [
    29,
    65,
    Signpost,
    'Nanda Bayin',
    'Take the northern crossing with infantry. Keep the cavalry near the ferry to draw off the guard.',
  ],
  [
    44,
    26,
    Handshake,
    'Maha Chakkraphat',
    'A submission leaves the local court in power. Fire the borrowed cannon from C3 to weaken the fort.',
  ],
  [
    57,
    65,
    Ship,
    'Mahin',
    'The agreement has broken. Guard D3 and escort the cart to H5. A rescue lowers resistance by 20.',
  ],
  [
    72,
    29,
    ShieldCheck,
    'Maha Thammaracha',
    'The spearmen at E3 hold the center. Support them with artillery. Their survival determines the alliance.',
  ],
  [
    86,
    65,
    Castle,
    'Maha Thammaracha',
    'Shield both districts from the flanks. Link your matchlocks and artillery before the opening volley.',
  ],
] as const

export function SouthAtlas({
  snapshot,
  index,
  select,
  begin,
}: {
  snapshot: BattleView['snapshot']
  index: number
  select: (n: number) => void
  begin: (n: number) => void
}) {
  const {
    battle,
    cleared,
    realm: { south },
  } = snapshot
  const active = battle?.result === null
  const n = active ? battle.mission : index
  const map = boards[index]
  const state =
    cleared === 23
      ? '1569 · Capital captured'
      : cleared >= 21 || battle?.mission === 20
        ? '1568 · Agreement broken'
        : cleared === 20
          ? '1564 · Tributary court'
          : 'Independent court'
  const [, , , speaker, advice] = stops[index - 17]
  return (
    <div className="atlas river-atlas">
      <section className="dispatch">
        <div
          className="court"
          style={{
            backgroundImage: `linear-gradient(transparent 24%,#161322),url(${asset(index === 17 ? 'ivory' : 'ayutthaya').url})`,
          }}
        >
          <span className="era">
            {battleId(index)} · {map.year}
          </span>
        </div>
        <div className="brief4">
          <h2>{map.title}</h2>
          <blockquote>“{map.opening}”</blockquote>
          <p>{map.brief}</p>
          <div className="reward4">
            <Flag size={14} /> {map.reward}
          </div>
          <button
            type="button"
            className="primary"
            disabled={active && n !== index}
            onClick={() => begin(index)}
          >
            {active ? (n === index ? 'Resume' : 'Finish') : index < cleared ? 'Replay' : 'Begin'}{' '}
            {battleId(n)} <ArrowRight />
          </button>
        </div>
      </section>
      <section className="parchment">
        <div
          className="province river-city"
          style={{
            backgroundImage: `linear-gradient(0deg,#1a0e2f66,transparent),url(${asset('ayutthaya').url})`,
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
            {stops.slice(1).map(([x, y], i) => {
              const d = `M${stops[i][0]} ${stops[i][1]} Q ${x - 7} ${y} ${x} ${y}`
              return (
                <g key={x}>
                  <path
                    d={d}
                    stroke="#211525af"
                    fill="none"
                    strokeWidth="6"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={d}
                    stroke={cleared >= 18 + i ? '#ffcf62' : '#ffe3ad'}
                    strokeWidth="2.5"
                    strokeDasharray={cleared >= 18 + i ? 'none' : '5 5'}
                    vectorEffect="non-scaling-stroke"
                    fill="none"
                  />
                </g>
              )
            })}
          </svg>
          {stops.map(([x, y, Icon], i) => {
            const m = i + 17,
              Mark = m > cleared ? Lock : m < cleared ? Check : Icon
            return (
              <button
                key={x}
                disabled={m > cleared}
                type="button"
                style={{ left: `${x}%`, top: `${y}%` }}
                aria-label={`${battleId(m)} ${boards[m].title}`}
                aria-pressed={index === m}
                className={m < cleared ? 'settled' : ''}
                onClick={() => select(m)}
              >
                <span>
                  <Mark />
                </span>
                <strong>
                  {battleId(m)}
                  <i> · {boards[m].place}</i>
                </strong>
              </button>
            )
          })}
        </div>
        <div className="province-notes">
          <div className="bar-north">
            <span className="era">{speaker}</span>
            <span>{cleared - 17} / 6</span>
          </div>
          <p>{advice}</p>
          <div className="river-outcome">
            <Castle size={16} />
            {state}
            {cleared >= 21 && (
              <span>
                {south.rescued ? 'Families evacuated' : 'Evacuation missed'} · {south.resistance}{' '}
                resistance
              </span>
            )}
          </div>
        </div>
        <div className="atlas-foot">
          <button type="button" disabled={active} onClick={() => select(16)}>
            <ChevronLeft />
            Act IV
          </button>
          <span>
            {cleared === 23
              ? south.drum
                ? 'Royal war drum earned'
                : 'Replay B23 for the drum'
              : 'Dramatized campaign'}
          </span>
        </div>
      </section>
    </div>
  )
}
