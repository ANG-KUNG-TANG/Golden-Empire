import {
  ArrowRight,
  ChevronLeft,
  Coins,
  Crown,
  Flag,
  Handshake,
  RotateCcw,
  ScrollText,
} from 'lucide-react'
import { useState } from 'react'
import { asset } from '../../catalog'
import type { BattleView, Order } from '../../adapters/wasm/battle'
import { Dialog } from '../../state/ui/Dialog'
import boards from '../../../../../content/campaigns/B01-board.json'
import mekuti from '../../../../../content/characters/CHR-R01.json'

const courts = [
  {
    name: mekuti.court,
    delegate: mekuti.name,
    art: 'mekuti',
    quote: 'Our villages must be able to choose their own guards.',
  },
  {
    name: 'Keng Tung',
    delegate: 'Council of elders',
    art: 'lan-na',
    quote: 'Keep the high road open for traders before the rains.',
  },
]

export function EasternCouncil({
  view,
  order,
  back,
  error,
  reduced,
}: {
  view: BattleView
  order: (o: Order) => boolean
  back: () => void
  error: string
  reduced: boolean
}) {
  const [restart, confirm] = useState(false)
  const b = view.snapshot.battle
  if (!b) return null
  const p = b.pacts
  const total = p.income[0] + p.income[1]
  const win = b.result === 'victory'
  const map = boards[15]
  const replay = view.snapshot.cleared >= 16 && !b.reward
  return (
    <main
      className={`diplomacy eastern-council ${reduced ? 'quiet' : ''}`}
      style={{
        backgroundImage: `linear-gradient(125deg,#081616f7,#0c2421dd),url(${asset('lan-na').url})`,
      }}
    >
      <div className="diplomacy-wrap">
        <div className="bar-north">
          <button type="button" className="secondary" onClick={back}>
            <ChevronLeft />
            Campaign
          </button>
          <div className="era">B16 · Turn {b.turn} / 6</div>
          <button type="button" className="secondary" onClick={() => confirm(true)}>
            <RotateCcw />
            Restart
          </button>
        </div>
        <div className="compact-title">
          <div>
            <h1>{map.title}</h1>
            <p>{map.brief}</p>
          </div>
          <div className="pact-streak" aria-live="polite">
            <b>{p.streak} / 3 turns</b>
            <div>
              {[1, 2, 3].map((i) => (
                <i key={i} data-lit={p.streak >= i} />
              ))}
            </div>
          </div>
        </div>
        <div className="court-pair">
          {courts.map(({ name, delegate, art, quote }, i) => {
            const active = p.turns[i] > 0
            return (
              <section className="pact" key={name}>
                <div
                  className="pact-art"
                  style={{
                    backgroundImage: `linear-gradient(90deg,#071715f5,transparent 90%),url(${asset(art).url})`,
                  }}
                >
                  <div className="era">
                    <Flag /> {delegate}
                  </div>
                  <h2>{name}</h2>
                  <p>“{quote}”</p>
                </div>
                <div className="pact-body">
                  <div className="bar-north">
                    <strong key={p.turns[i]} className={active ? 'signed' : ''}>
                      {active ? (p.tribute[i] ? 'Tributary' : 'Allied') : 'Independent'} ·{' '}
                      {p.turns[i]} {p.turns[i] === 1 ? 'turn' : 'turns'} left
                    </strong>
                    <span>{p.loyalty[i]} loyalty</span>
                  </div>
                  <p>Local rule · {p.income[i]} gold pledged</p>
                  <div className="terms">
                    {[false, true].map((tribute) => (
                      <button
                        type="button"
                        key={String(tribute)}
                        disabled={p.audience || !!b.result}
                        aria-label={name + (tribute ? ' tribute' : ' alliance')}
                        onClick={() => order({ type: 'Pact', payload: { court: i, tribute } })}
                      >
                        {tribute ? <Coins /> : <Handshake />}
                        <span>
                          {tribute ? 'Tribute' : 'Alliance'}
                          <small>{tribute ? '40 loyalty · 25 gold/turn' : '50 loyalty'}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )
          })}
        </div>
        <div className="council-actions">
          <div aria-live="polite">
            <strong>
              <ScrollText />
              {total} gold · {replay ? 'Replay only' : 'Pending victory'}
            </strong>
            <p>
              {p.audience
                ? 'Audience used. End the turn to receive both reports.'
                : p.turns[1] === 0
                  ? 'Meet Keng Tung before ending the turn.'
                  : p.turns[0] <= 1
                    ? 'Renew Chiang Mai to keep the agreement active.'
                    : 'Both courts have terms. You may end the turn.'}
            </p>
          </div>
          <button
            type="button"
            className="secondary"
            disabled={p.oath || !p.audience || !!b.result}
            onClick={() => order({ type: 'Oath' })}
          >
            <Crown />
            {p.oath ? 'Oath witnessed' : 'Oath · +10 loyalty'}
          </button>
          <button
            type="button"
            className="primary"
            disabled={!!b.result}
            onClick={() => order({ type: 'EndTurn' })}
          >
            End turn <ArrowRight />
          </button>
        </div>
        <p className="council-fine">
          Each new pact lasts four turns. Use the Oath once after an audience to raise both courts’
          loyalty. A missed joint report cancels pending tribute. Only the first victory pays the
          ledger.
        </p>
        {error && <p role="alert">{error}</p>}
      </div>
      {restart && (
        <Dialog title="Restart council" onClose={() => confirm(false)}>
          <h2>Restart council?</h2>
          <p>Current negotiations and pending tribute will be reset.</p>
          <button
            className="primary"
            type="button"
            onClick={() => {
              confirm(false)
              order({ type: 'Restart' })
            }}
          >
            Confirm restart
          </button>
        </Dialog>
      )}
      {b.result && (
        <Dialog title={b.result} onClose={back}>
          <span className="eyebrow">B16 · Turn {b.turn}</span>
          <h2>{win ? 'Victory' : 'Defeat'}</h2>
          <p>
            {win
              ? map.ending
              : 'The courts did not agree for three consecutive turns. Meet Keng Tung first and renew Chiang Mai next.'}
          </p>
          {win && (
            <p>
              {b.reward
                ? `First victory · ${total} tribute gold, plus 150 gold, 20 materials and 480 XP. Regional standards unlocked.`
                : 'Replay complete. Your first agreement and ledger are unchanged.'}
            </p>
          )}
          <button type="button" className="primary" onClick={back}>
            Back to campaign
          </button>
          <button type="button" className="secondary" onClick={() => order({ type: 'Restart' })}>
            {win ? 'Replay council' : 'Retry council'}
          </button>
        </Dialog>
      )}
    </main>
  )
}
