import { ChevronLeft, Scale, ScrollText, Crown, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import type { BattleView, Order } from '../../adapters/wasm/battle'
import { asset } from '../../catalog'
import { Dialog } from '../../state/ui/Dialog'
import './north.css'
type Props = {
  view: BattleView
  order: (action: Order) => boolean
  back: () => void
  reduced: boolean
  error: string
}
export function Council({ view, order, back, reduced, error }: Props) {
  const b = view.snapshot.battle
  const [reset, confirm] = useState(false)
  if (!b) return null
  const { region: r, relief, oath } = b.north
  const signed = r.relationship !== 'Independent'
  const learned = view.snapshot.cleared >= 13
  const ready = signed && !r.contested && r.stability >= 60
  const canOath = learned && !oath && (signed || relief || !r.contested)
  return (
    <main
      className={`diplomacy ${reduced ? 'quiet' : ''}`}
      style={{
        backgroundImage: `linear-gradient(90deg,#081313f5,#071314bd),url(${asset('court').url})`,
      }}
    >
      <div className="diplomacy-wrap">
        <div className="bar-north">
          <button type="button" className="secondary" onClick={back}>
            <ChevronLeft />
            Campaign
          </button>
          <div className="era">Act III　 /　 B13</div>
          <button type="button" className="secondary" onClick={() => confirm(true)}>
            Restart
          </button>
        </div>
        <h1>Oaths of Allegiance</h1>
        <p>Resolve the boundary dispute, choose terms and reach 60 stability.</p>
        <div className="council-layout">
          <section className="delegation">
            <div
              className="council-map"
              style={{
                backgroundImage: `linear-gradient(#0d170e24,#0c1a19b0),url(${asset('realm').url})`,
              }}
            >
              <div className={r.contested ? 'court-emblem contested' : 'court-emblem'}>
                <CastleSeal settled={!r.contested} />
                {r.relationship}
              </div>
            </div>
            <div className="delegation-copy">
              <div className="era">Shan passes · 1557</div>
              <h2>{r.ruler}</h2>
              <blockquote>
                “Let our court keep its authority. The families along the road need grain before the
                rains.”
              </blockquote>
              <p>
                {r.owner} · {r.contested ? 'Contested boundary' : 'Boundary settled'} · {r.supply}{' '}
                food in reserve
              </p>
              <div className="treaty-stats" aria-live="polite">
                <span>
                  Stability <b>{r.stability} / 60</b>
                </span>
                <span>
                  Loyalty <b>{r.loyalty}</b>
                </span>
              </div>
            </div>
          </section>
          <section className="resolutions">
            <h2>Council decisions</h2>
            <button type="button" disabled={!r.contested} onClick={() => order({ type: 'Settle' })}>
              <ShieldCheck />
              <span>
                {r.contested ? 'Settle the boundary' : 'Boundary recognized'}
                <small>The local ruler keeps authority.</small>
              </span>
            </button>
            <div className="era">
              {signed ? `Terms · ${r.relationship}` : 'Choose one agreement'}
            </div>
            <div className="terms">
              {[false, true].map((tribute) => (
                <button
                  key={String(tribute)}
                  type="button"
                  disabled={signed}
                  className={(tribute ? 'Tributary' : 'Allied') === r.relationship ? 'adopted' : ''}
                  onClick={() => order({ type: 'Terms', payload: { tribute } })}
                >
                  <span>
                    {tribute ? 'Tribute' : 'Alliance'}
                    <small>
                      {tribute ? '+15 stability · Tribute owed' : '+10 stability · +10 loyalty'}
                    </small>
                  </span>
                </button>
              ))}
            </div>
            <button type="button" disabled={relief} onClick={() => order({ type: 'Relief' })}>
              <ScrollText />
              <span>
                {relief ? 'Relief granted' : 'Authorize grain relief'}
                <small>+10 stability · +5 loyalty · Funded by the court</small>
              </span>
            </button>
            <button type="button" disabled={!canOath} onClick={() => order({ type: 'Oath' })}>
              <Crown />
              <span>
                {oath ? 'Oath witnessed' : 'S-B3 · Oath of Allegiance'}
                <small>
                  {!learned
                    ? 'Unlocks after first victory in B13'
                    : oath
                      ? 'Used this session · +10 loyalty'
                      : canOath
                        ? 'Add 10 loyalty once this mission'
                        : 'Make one council decision first'}
                </small>
              </span>
              {oath && <strong className="imprint">+10</strong>}
            </button>
            <output>
              {error ||
                (r.contested
                  ? 'The boundary is still contested.'
                  : !signed
                    ? 'Choose alliance or tribute.'
                    : !ready
                      ? 'Grant relief to reach 60 stability.'
                      : learned
                        ? 'Replay · Your first agreement will be preserved.'
                        : 'Ratification will record this agreement permanently.')}
            </output>
            <button
              type="button"
              className="primary"
              disabled={!ready}
              onClick={() => order({ type: 'Ratify' })}
            >
              <Scale />
              Ratify agreement
            </button>
          </section>
        </div>
      </div>
      {reset && (
        <Dialog title="Restart council" onClose={() => confirm(false)}>
          <h2>Reopen negotiations?</h2>
          <p>Discard this session’s decisions. Previously earned rewards stay with you.</p>
          <button
            className="primary"
            type="button"
            onClick={() => {
              order({ type: 'Restart' })
              confirm(false)
            }}
          >
            Confirm restart
          </button>
        </Dialog>
      )}
      {b.result && (
        <Dialog title="Council ratified" onClose={back}>
          <div className="era">B13 · Act III complete</div>
          <h2>Agreement ratified</h2>
          <p>
            {r.relationship} · Local rule · {r.stability} stability · {r.loyalty} loyalty
          </p>
          <p>
            {b.reward
              ? 'Royal General · Level cap 30 · S-B3 · Level 3 workshop. First victory grants 460 XP, 250 gold and 30 materials.'
              : 'Council replay complete. No additional rewards or changes to the original agreement.'}
          </p>
          <button type="button" className="primary" onClick={back}>
            Back to campaign
          </button>
          <button type="button" className="secondary" onClick={() => order({ type: 'Restart' })}>
            Replay council
          </button>
        </Dialog>
      )}
    </main>
  )
}
function CastleSeal({ settled }: { settled: boolean }) {
  return settled ? <ShieldCheck /> : <Scale />
}
