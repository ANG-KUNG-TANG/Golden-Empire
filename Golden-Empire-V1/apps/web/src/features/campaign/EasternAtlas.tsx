import {
  ArrowRight,
  Castle,
  Check,
  ChevronLeft,
  Flag,
  Handshake,
  Lock,
  Mountain,
  ShieldCheck,
} from 'lucide-react'
import type { BattleView } from '../../adapters/wasm/battle'
import { asset, battleId } from '../../catalog'
import boards from '../../../../../content/campaigns/B01-board.json'
import './east.css'

const stations = [
  { x: 12, y: 33, icon: Mountain },
  { x: 33, y: 60, icon: Castle },
  { x: 52, y: 27, icon: Handshake },
  { x: 70, y: 60, icon: ShieldCheck },
]
type Props = {
  index: number
  select: (n: number) => void
  begin: (n: number) => void
  snapshot: BattleView['snapshot']
}
export function EasternAtlas({ snapshot, index, select, begin }: Props) {
  const { cleared, battle, realm: r } = snapshot
  const active = battle?.result === null
  const resume = active && battle.mission === index
  const map = boards[index]
  const relationship = (t: boolean) => (t ? 'Tributary' : 'Allied')
  const chiang = r.accords
    ? relationship(r.accords.tribute[0])
    : r.chiang === null
      ? 'Independent'
      : relationship(r.chiang)
  const house = r.accords ? relationship(r.accords.tribute[1]) : 'Independent'
  const note = [
    'Send infantry to D3. Cavalry can ride south around the ridge and strike at H3. Each round consumes one ration.',
    'The gate guard holds G3. Bring archers within three hexes. Once the crowned company enters the gate, hear Mekuti’s offer.',
    'Chiang Mai starts with two turns left. Meet Keng Tung first, then renew Chiang Mai. A missed turn breaks the streak.',
    'Cover E3 immediately and keep the raiders away from D2 and D5. Direct the free elephant company from B4 toward E4.',
  ][index - 13]
  return (
    <div className="atlas eastern">
      <section className="dispatch">
        <div
          className="court"
          data-crop={index === 13 || index === 16}
          style={{
            backgroundImage: `linear-gradient(0deg,#101919,transparent 50%),url(${asset(index === 13 || index === 16 ? 'lan-na' : 'mekuti').url})`,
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
            <Flag />
            {map.food ? `${map.food} food` : `${map.limit} turns`} · {map.reward}
          </div>
          <button
            type="button"
            className="primary"
            disabled={active && !resume}
            onClick={() => begin(index)}
          >
            {resume ? 'Resume' : active ? 'Finish' : index < cleared ? 'Replay' : 'Begin'}{' '}
            {battleId(active ? battle.mission : index)} <ArrowRight />
          </button>
        </div>
      </section>
      <div className="parchment">
        <div
          className="province eastern-route"
          style={{
            backgroundImage: `linear-gradient(0deg,#0d251daa,transparent 58%,#0b2e3455),url(${asset('lan-na').url})`,
          }}
        >
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
            {stations.slice(1).map((station, i) => {
              const d = `M${stations[i].x} ${stations[i].y} Q ${station.x - 10} ${station.y + 3} ${station.x} ${station.y}`
              return (
                <g key={station.x}>
                  <path
                    d={d}
                    fill="none"
                    stroke="#231c13ae"
                    strokeWidth="6"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={cleared >= 14 + i ? '#83f5e0' : '#ffdc97'}
                    strokeWidth="3"
                    strokeDasharray={cleared >= 14 + i ? 'none' : '5 5'}
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              )
            })}
          </svg>
          {stations.map(({ x, y, icon }, i) => {
            const n = i + 13
            const Marker = n > cleared ? Lock : n < cleared ? Check : icon
            return (
              <button
                type="button"
                key={x}
                style={{ left: `${x}%`, top: `${y}%` }}
                aria-pressed={index === n}
                disabled={n > cleared}
                className={n < cleared ? 'settled' : ''}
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
            <span className="era">
              {cleared >= 17 ? 'Imperial Marshal' : 'Lan Na · Eastern route'}
            </span>
            <span>{Math.min(4, cleared - 13)} / 4</span>
          </div>
          <p>{note}</p>
          <div className="east-houses">
            <span>
              <Flag />
              Chiang Mai · {chiang}
            </span>
            <span>
              <Flag />
              Keng Tung · {house}
            </span>
          </div>
          {r.accords && (
            <p>
              First settlement · {r.accords.loyalty.join(' / ')} loyalty ·{' '}
              {r.accords.income[0] + r.accords.income[1]} gold in tribute · Both courts retain local
              rule.
            </p>
          )}
        </div>
        <div className="atlas-foot">
          <button type="button" disabled={active} onClick={() => select(12)}>
            <ChevronLeft />
            Act III
          </button>
          {cleared >= 17 ? (
            <button type="button" disabled={active} onClick={() => select(Math.min(cleared, 22))}>
              Act V <ArrowRight />
            </button>
          ) : (
            <span>Dramatized campaign</span>
          )}
        </div>
      </div>
    </div>
  )
}
