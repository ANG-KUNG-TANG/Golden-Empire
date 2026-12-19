import { ArrowRight, Crown, Users } from 'lucide-react'
import { asset, character } from '../../catalog'
import type { BattleView } from '../../adapters/wasm/battle'
import type { Tab } from '../campaign/Restoration'

const officers = [
  ['Tabinshwehti', 'Royal mentor', 'Act I story'],
  ['Minkhaung II', 'Fort defense at Ava', 'Proposed'],
  ['Thado Dhamma Yaza II', 'Infantry and escort', 'Proposed'],
  ['Nanda Bayin', 'Cavalry leadership', 'Proposed'],
  ['Binnya Dala', 'Diplomacy and support', 'Act IV adviser'],
  ['Maha Chakkraphat', 'Fortifications', 'Act V · Royal demand'],
  ['Mahin', 'Resistance', 'Act V · Political break'],
  ['Maha Thammaracha', 'Alliance', 'Act V · Allied camp'],
  ['Mekuti', 'Ruler of Lan Na', 'Act IV rival'],
]

export function Generals({
  snapshot,
  prepare,
  troops,
}: {
  snapshot: BattleView['snapshot']
  prepare: (tab: Tab) => void
  troops: () => void
}) {
  const { stats, realm: r, cleared } = snapshot
  return (
    <main className="folio">
      <div className="folio-heading">
        <div>
          <div className="eyebrow">
            <span className="ornament" />
            The royal court
          </div>
          <h1>Generals</h1>
        </div>
        <div className="guide-links">
          <button type="button" className="folio-link" onClick={troops}>
            <Users />
            Compare troops
          </button>
          {cleared >= 5 && (
            <button type="button" className="folio-link" onClick={() => prepare('Commander')}>
              <Crown />
              Commander training
              <ArrowRight />
            </button>
          )}
        </div>
      </div>
      <div className="general-grid">
        <section
          className="page-panel officer-art"
          style={{
            backgroundImage: `linear-gradient(180deg,#07101050,transparent 35%,#091314 98%),url(${asset('court').url})`,
          }}
        >
          <div className="eyebrow">
            <Crown />
            Active commander
          </div>
          <div>
            <h2>{character.name}</h2>
            <p>
              {r.rank} · Level {r.level} / {r.cap}
            </p>
            <p>
              Command ·{' '}
              {r.lead === 'U07'
                ? 'Matchlocks'
                : r.lead === 'U06'
                  ? 'War elephants'
                  : r.lead === 'U05'
                    ? 'Cavalry'
                    : r.archers
                      ? 'Archers'
                      : 'Infantry'}
            </p>
          </div>
        </section>
        <section className="page-panel officer-stats">
          <div className="book-line">
            <h2>Command</h2>
            <span>{r.xp} XP</span>
          </div>
          <dl className="stats">
            {Object.keys(character.attributes).map((key, i) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{stats[i]}</dd>
              </div>
            ))}
          </dl>
          <h3>Rally · Level {r.rally}</h3>
          <p>
            From B02, inspire allied soldiers within two hexes. Rally grants{' '}
            {r.rally === 1
              ? '10 morale.'
              : `10 morale in Act I and ${[10, 13, 15][r.rally - 1]} in later acts.`}
          </p>
          <h3>Grand Imperial Army · {cleared >= 22 ? 'Learned' : 'After B22'}</h3>
          <p>
            In Act V, link two different classes beside the commander for +8% attack this turn. The
            three-turn cooldown is independent of Rally.
          </p>
          <h3>Oath of Allegiance · {cleared >= 13 ? 'Learned' : 'After B13'}</h3>
          <p>
            In B16, use the Oath once after an audience to raise both courts’ loyalty by 10. On a
            B13 replay, use it after one decision to gain 10 loyalty without changing stability. In
            B18, swear the Oath after your reply to reduce resistance by 10.
          </p>
          {cleared >= 5 ? (
            <button type="button" className="folio-link" onClick={() => prepare('Equipment')}>
              Manage equipment <ArrowRight />
            </button>
          ) : (
            <p className="guide-reward">Finish B05 to open training and equipment.</p>
          )}
        </section>
        <section className="page-panel officer-list">
          <h2>Other officers</h2>
          {officers.map(([name, role, status]) => (
            <div key={name}>
              <h3>{status}</h3>
              <strong>{name}</strong>
              <p>{role}</p>
            </div>
          ))}
          <p>Only Bayinnaung can command troops in this campaign.</p>
        </section>
      </div>
    </main>
  )
}
