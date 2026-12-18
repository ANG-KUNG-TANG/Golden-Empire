import {
  ArrowRight,
  Castle,
  Check,
  ChevronLeft,
  Lock,
  MountainSnow,
  Scale,
  Wheat,
} from 'lucide-react'
import type { BattleView } from '../../adapters/wasm/battle'
import { asset, battleId } from '../../catalog'
import boards from '../../../../../content/campaigns/B01-board.json'
import './north.css'
const posts = [
  { x: 18, y: 70, icon: Wheat },
  { x: 39, y: 40, icon: Castle },
  { x: 64, y: 22, icon: MountainSnow },
  { x: 79, y: 61, icon: Scale },
]
type Props = {
  index: number
  select: (i: number) => void
  begin: (i: number) => void
  snapshot: BattleView['snapshot']
}
export function NorthernAtlas({ index, select, begin, snapshot }: Props) {
  const { battle, cleared, realm } = snapshot
  const map = boards[index]
  const active = battle?.result === null
  const resume = active && battle.mission === index
  const region = realm.region
  const site = [
    cleared >= 10 ? 'Frontier supplied' : 'Escort the caravan',
    realm.siegeWorkshop ? 'Ava secured · Workshop open' : 'Fortified garrison',
    cleared >= 12 ? `Passes secured · ${realm.passSupply} food left` : 'Two unclaimed posts',
    region ? `${region.relationship} · Local rule` : 'Boundary contested',
  ][index - 9]
  return (
    <div className="atlas northern">
      <section className="dispatch">
        <div
          className="court"
          style={{
            backgroundImage: `linear-gradient(0deg,#101919,transparent 48%),url(${asset('court').url})`,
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
            {index === 12 ? <Scale /> : <Wheat />}
            {map.food ? `${map.food} food` : index === 12 ? 'Council' : `${map.limit} turns`} ·{' '}
            {map.reward}
          </div>
          <button
            type="button"
            className="primary"
            disabled={active && !resume}
            onClick={() => begin(index)}
          >
            {resume ? 'Resume' : active ? 'Finish' : index < cleared ? 'Replay' : 'Begin'}{' '}
            {battleId(active ? battle.mission : index)}
            <ArrowRight />
          </button>
        </div>
      </section>
      <div className="parchment">
        <div
          className="province highlands"
          style={{
            backgroundImage: `linear-gradient(140deg,#0b354a44,#424c1417),url(${asset('realm').url})`,
          }}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <pattern id="dispute" width="1.8" height="2" patternUnits="userSpaceOnUse">
                <path d="M0 2 L1.8 0" stroke="#773216" strokeWidth=".28" />
              </pattern>
            </defs>
            <path
              d="M61 8 Q79 13 84 24 L95 46 L90 73 L63 82 L57 53 L49 29 Z"
              fill={region ? '#25675042' : 'url(#dispute)'}
              stroke="#6e381a"
              strokeWidth=".35"
              strokeDasharray="1 1"
            />
            {posts.slice(1).map((p, i) => (
              <path
                key={p.x}
                d={`M${posts[i].x} ${posts[i].y} Q ${p.x - 13} ${p.y + 15} ${p.x} ${p.y}`}
                fill="none"
                stroke={cleared >= 10 + i ? '#fff1a5' : '#422613'}
                strokeDasharray="5 5"
                strokeWidth="3.5"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {posts.map((p, i) => {
            const n = i + 9
            const Marker = n > cleared ? Lock : n < cleared ? Check : p.icon
            return (
              <button
                type="button"
                key={n}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                aria-pressed={index === n}
                className={n < cleared ? 'settled' : ''}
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
        <div className="province-notes">
          <div className="bar-north">
            <span className="era">{site}</span>
            <span>{Math.min(4, cleared - 9)} / 4</span>
          </div>
          {index === 9 && (
            <p>
              Cart routes · E3 crossing takes 4 rounds. The E1 detour takes 6 and earns 3 food at
              D2. Allow for enemy delays.
            </p>
          )}
          {index === 10 && (
            <p>
              Fort H3 · 100 defense while intact, 80 after a breach. The relief guard at B5 is
              provided free.
            </p>
          )}
          {index === 11 && (
            <p>
              Ridge E4 costs 3 movement. Spearmen can take the valley past E3 instead. Watch for
              archers at F2.
            </p>
          )}
          {index === 12 && (
            <p>
              {region
                ? `First agreement · ${region.stability} stability · ${region.loyalty} loyalty · ${region.supply} food held at the passes. Replay decisions stay local.`
                : 'The hatched region is disputed. Settle the boundary without transferring control of the local court.'}
            </p>
          )}
        </div>
        <div className="atlas-foot">
          <button type="button" onClick={() => select(8)} disabled={active}>
            <ChevronLeft />
            Act II
          </button>
          {cleared >= 13 ? (
            <button type="button" disabled={active} onClick={() => select(Math.min(cleared, 16))}>
              Act IV <ArrowRight />
            </button>
          ) : (
            <span>Northern campaign</span>
          )}
        </div>
      </div>
    </div>
  )
}
