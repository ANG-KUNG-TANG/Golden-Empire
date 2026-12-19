import { ArrowRight, ChevronLeft, ScrollText, Check, Crown, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import type { BattleView, Order } from '../../adapters/wasm/battle'
import { asset } from '../../catalog'
import { Dialog } from '../../state/ui/Dialog'
import boards from '../../../../../content/campaigns/B01-board.json'
import './south.css'
export function Demand({
  view,
  order,
  back,
  error,
}: {
  view: BattleView
  order: (o: Order) => boolean
  back: () => void
  error: string
}) {
  const [reset, setReset] = useState(false)
  const b = view.snapshot.battle
  if (!b) return null
  const { envoy, stores, oath } = b.court
  const reply = envoy === null,
    ready = stores !== null
  const map = boards[17]
  return (
    <main
      className="demand"
      style={{
        backgroundImage: `linear-gradient(90deg,#110f19fa,#1b1021d9 34%,#18101a20 77%),linear-gradient(0deg,#130d1ef5,transparent 47%),url(${asset('ivory').url})`,
      }}
    >
      <div className="bar-north">
        <button type="button" className="secondary" onClick={back}>
          <ChevronLeft />
          Campaign
        </button>
        <span className="era">B18 · 1563</span>
        <button type="button" className="secondary" onClick={() => setReset(true)}>
          <RotateCcw />
          Restart
        </button>
      </div>
      <section className="demand-body">
        <div className="era">
          <ScrollText size={17} />
          Act V · Council of the white elephants
        </div>
        <h1>{map.title}</h1>
        <blockquote>“{map.opening}”</blockquote>
        <p>
          Maha Chakkraphat refuses to send the royal white elephants. His envoy asks whether the
          demand is a gift between equals or a test of sovereignty.
        </p>
        <div className="petition" aria-live="polite">
          <h2>
            {reply
              ? 'I · Answer the envoy'
              : ready
                ? 'III · Seal your decision'
                : 'II · Prepare the march'}
          </h2>
          {reply ? (
            <div className="court-choice">
              <button
                type="button"
                onClick={() => order({ type: 'Reply', payload: { envoy: true } })}
              >
                Send an envoy<small>Offer a hearing · 50 resistance</small>
              </button>
              <button
                type="button"
                onClick={() => order({ type: 'Reply', payload: { envoy: false } })}
              >
                Press the demand<small>+5 morale in B19 · 65 resistance</small>
              </button>
            </div>
          ) : (
            <>
              <p>
                <Check size={15} />
                {envoy ? 'An envoy will carry the answer.' : 'The demand stands.'}{' '}
                {ready
                  ? stores
                    ? 'Two extra rations reserved.'
                    : 'The captains will rally the column.'
                  : 'Nanda Bayin asks what the column will need at the river.'}
              </p>
              {!ready && (
                <div className="court-choice">
                  <button
                    type="button"
                    onClick={() => order({ type: 'Prepare', payload: { stores: true } })}
                  >
                    Stock the boats<small>8 food on the river road</small>
                  </button>
                  <button
                    type="button"
                    onClick={() => order({ type: 'Prepare', payload: { stores: false } })}
                  >
                    Muster the ranks<small>6 food · +10 starting morale</small>
                  </button>
                </div>
              )}
              <div className="demand-pledge">
                <button
                  type="button"
                  disabled={oath || !!b.result}
                  className="secondary"
                  onClick={() => order({ type: 'Oath' })}
                >
                  <Crown />
                  {oath ? 'Oath witnessed' : 'Oath · +10 loyalty'}
                </button>
                <span>{(envoy ? 50 : 65) - (oath ? 10 : 0)} resistance before terms</span>
              </div>
            </>
          )}
        </div>
        <button
          type="button"
          className="primary"
          disabled={!ready || !!b.result}
          onClick={() => order({ type: 'Ratify' })}
        >
          Seal the orders <ArrowRight />
        </button>
        <small>First victory · W07 matchlock and regional recruitment</small>
        {error && <p role="alert">{error}</p>}
      </section>
      {reset && (
        <Dialog title="Restart council" onClose={() => setReset(false)}>
          <h2>Reopen the debate?</h2>
          <p>This clears the current reply and preparations.</p>
          <button
            type="button"
            className="primary"
            onClick={() => {
              setReset(false)
              order({ type: 'Restart' })
            }}
          >
            Confirm restart
          </button>
        </Dialog>
      )}
      {b.result && (
        <Dialog title="Victory" onClose={back}>
          <span className="era">B18 · 1563</span>
          <h2>Victory</h2>
          <p>{map.ending}</p>
          <p>
            {b.reward
              ? 'First victory · W07 matchlock · 150 gold · 20 materials · 600 XP'
              : 'Replay complete. Your first orders still govern the campaign.'}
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
