import { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Castle,
  Check,
  ChevronLeft,
  Coins,
  Crown,
  Flag,
  Landmark,
  LockKeyhole,
  ScrollText,
  Shield,
  Ship,
  Swords,
  Volume2,
  VolumeX,
  Wheat,
} from 'lucide-react'
import type { BattleView } from '../../../adapters/wasm/battle'
import { asset } from '../../../catalog'
import { campaignURL, previewAct } from '../../../persistence/preferences'
import { Seal } from '../../../state/ui/Crest'
import { Dialog } from '../../../state/ui/Dialog'
import { cue } from '../../battle/audio'
import { Roads } from '../../battle/roads/Roads'
import { actsix, factors, measures, minimum, reforms, weights } from './chapters'
import {
  admin,
  cap,
  current,
  enact,
  inherit,
  legacy,
  passes,
  project,
  rank,
  replay,
  type Event,
  type Policy,
  type Reign,
  type Vote,
} from './reign'
import { commit, restore } from './journal'
import './legacy.css'

const icons = [Ship, Castle, Landmark, Flag, Crown]
const panels = [
  'Prepare mission',
  'Imperial council',
  'Royal chronicle',
  'Commander',
  'Historical notes',
  'Mission complete',
  'New preview',
] as const
type Panel = (typeof panels)[number] | ''
const options: Policy[] = [0, 1]
function Regalia() {
  return (
    <span
      aria-hidden="true"
      className="lg-regalia"
      style={{ backgroundImage: `url("${asset('legacy').url}")` }}
    />
  )
}
function Breakdown({ state: s }: { state: Reign }) {
  const { total, title, values } = legacy(s)
  return (
    <div className="lg-score">
      <h3>
        {title} · {total}/100
      </h3>
      {factors.map((name, i) => (
        <div key={name}>
          <span>
            {name} <small>× {weights[i]}%</small>
          </span>
          <meter min={0} max={100} value={values[i]} />
          <b>{values[i]}</b>
        </div>
      ))}
      <p>
        Stable at 80 or higher, fragile from 50 to 79, overextended below 50. The assessment
        describes your succession in this story.
      </p>
    </div>
  )
}
function Council({ state: s, send }: { state: Reign; send: (e: Event) => void }) {
  const [choices, set] = useState<Vote>([0, 0, 0])
  const [rejected, reject] = useState(false)
  const predicted = project(s, choices)
  return (
    <>
      <p>
        Pass a budget, settle disputes and reopen the trade routes. Meet all three thresholds in the
        same vote.
      </p>
      <div className="lg-metrics">
        {measures.map((key, i) => (
          <span key={key} data-low={predicted[i] < minimum[i]}>
            {key}
            <b>
              {predicted[i]} / {minimum[i]}
            </b>
          </span>
        ))}
      </div>
      {reforms.map((r, i) => (
        <div key={r.label} className="lg-proposal">
          <small>{r.label}</small>
          <div className="lg-pair">
            {options.map((v) => {
              const [title, ...changes] = r.options[v]
              return (
                <button
                  key={title}
                  type="button"
                  aria-pressed={choices[i] === v}
                  onClick={() => {
                    const next: Vote = [...choices]
                    next[i] = v
                    set(next)
                    reject(false)
                  }}
                >
                  {title}
                  <small>
                    {changes
                      .map((amt, k) => `${measures[k]} ${amt > 0 ? '+' : ''}${amt}`)
                      .join(' · ')}
                  </small>
                </button>
              )
            })}
          </div>
        </div>
      ))}
      <button
        type="button"
        className="lg-toggle"
        aria-pressed={s.seal}
        onClick={() => {
          send({ type: 'seal' })
          reject(false)
        }}
      >
        <Regalia />
        W11 · Council seal · +4 administration · {s.seal ? 'Equipped' : 'Equip'}
      </button>
      {rejected && (
        <p role="alert">
          Vote failed. Revise{' '}
          {measures
            .filter((_, i) => predicted[i] < minimum[i])
            .join(' and ')
            .toLowerCase()}{' '}
          and submit again.
        </p>
      )}
      <button
        type="button"
        className="lg-primary"
        onClick={() => (passes(predicted) ? send({ type: 'vote', vote: choices }) : reject(true))}
      >
        Call the vote <Landmark />
      </button>
    </>
  )
}
export function Legacy({
  snapshot,
  save,
  reduced,
  mark,
  close,
}: {
  save: string
  snapshot: BattleView['snapshot']
  reduced: boolean
  mark: (n: number) => void
  close: () => void
}) {
  const [run, setRun] = useState(() => restore(snapshot, save))
  const [panel, open] = useState<Panel>('')
  const [sound, toggle] = useState(false)
  const [choice, select] = useState<Policy>(0)
  const [practice, setPractice] = useState<Reign | null>(null)
  const [playing, enter] = useState(() => !!run.state.field)
  const s = practice ?? run.state,
    n = current(s),
    complete = n === 29
  const chapter = actsix[Math.min(n - 24, 4)]
  const preview = previewAct()
  const last = s.ledger.at(-1)
  const score = legacy(s)
  function put(state: Reign, events: Event[]) {
    const written = commit(events, run.seed, run.raw)
    setRun({ ...run, state, events, ...written })
    mark(state.ledger.length)
    return !written.issue
  }
  function send(e: Event, next = enact(s, e)) {
    if (run.issue === 'invalid') return false
    if (!next) return false
    if (practice) {
      setPractice(next)
      return true
    }
    const saved = put(next, [...run.events, e])
    if (e.type === 'accept' || e.type === 'vote') {
      enter(false)
      select(0)
      open(next.ledger.length === 5 ? 'Royal chronicle' : 'Mission complete')
      if (sound) cue(next.ledger.length === 5 ? 'victory' : 'drums')
    }
    if (e.type === 'march') {
      open('')
      enter(true)
      if (sound) cue('turn')
    }
    return saved
  }
  function leaveBattle() {
    enter(false)
    setPractice(null)
  }
  if (playing && s.field)
    return (
      <Roads
        mission={s.field.mission}
        reduced={reduced}
        guide={leaveBattle}
        back={leaveBattle}
        story={{
          practice: !!practice,
          field: s.field,
          title: chapter.name,
          brief: `${chapter.brief} ${chapter.risk}`,
          // Roads has already resolved this order for animation. Reloads
          // always reconstruct the field from the validated event stream.
          save: (order, field) => send({ type: 'order', order }, { ...s, field }),
          restart: () => {
            const fresh = enact(s, { type: 'restart' })
            if (!fresh?.field) throw Error('Invalid restart')
            send({ type: 'restart' }, fresh)
            return fresh.field
          },
          accept: () => {
            if (practice) leaveBattle()
            else send({ type: 'accept' })
          },
        }}
      />
    )
  function prepare() {
    if (complete) open('Royal chronicle')
    else if (s.field) enter(true)
    else open(n === 26 ? 'Imperial council' : 'Prepare mission')
  }
  function review(id: number) {
    let at = 0
    for (let i = 0; i < run.events.length; i++) {
      const e = run.events[i]
      if (e.type === 'march' && at + 24 === id) {
        const state = replay(run.snapshot, run.events.slice(0, i + 1))
        setPractice(state)
        open('')
        enter(true)
        return
      }
      if (e.type === 'accept' || e.type === 'vote') at++
    }
  }
  const headline = complete ? score.title : chapter.name
  return (
    <main className="lg-page" style={{ backgroundImage: `url("${asset('legacy').url}")` }}>
      <header className="lg-top">
        <button type="button" className="lg-home" onClick={close}>
          <ChevronLeft />
          <Seal />
          <span>
            Golden Empires<small>Chronicles of Myanmar</small>
          </span>
        </button>
        <div className="lg-nav">
          <button type="button" onClick={() => open('Commander')} aria-label="Commander">
            <Crown />
            <span>{rank(s)}</span> Lv {s.level}
          </button>
          <button
            type="button"
            aria-label="Royal chronicle"
            onClick={() => open('Royal chronicle')}
          >
            <BookOpen />
            <span>Chronicle</span>
          </button>
          <button
            type="button"
            aria-label="Historical notes"
            onClick={() => open('Historical notes')}
          >
            <ScrollText />
          </button>
          <button
            type="button"
            aria-label="Sound effects"
            aria-pressed={sound}
            onClick={() => {
              if (!sound) cue('select')
              toggle(!sound)
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
        </div>
      </header>
      <section className="lg-center">
        <div className="lg-copy">
          <div className="lg-context">
            Act VI <i /> The burden of empire
          </div>
          <h1>{headline}</h1>
          <div className="lg-locus">
            {complete
              ? 'B01 – B28  ·  Campaign complete'
              : `B${n}  /  ${chapter.place}  /  ${chapter.year}`}
          </div>
          <blockquote>
            {complete
              ? '“Let the next king inherit more than the memory of my victories.”'
              : `“${chapter.speech}”`}
            <cite>{complete ? 'Bayinnaung' : chapter.voice} · Dramatization</cite>
          </blockquote>
          <p>
            {complete
              ? 'Nanda Bayin has received the seal. Read how your choices shaped the court he inherited.'
              : chapter.brief}
          </p>
          <div className="lg-actions">
            <button
              type="button"
              className="lg-primary"
              onClick={prepare}
              disabled={run.issue === 'invalid'}
            >
              {complete
                ? 'Read epilogue'
                : s.field
                  ? `Resume B${n}`
                  : n === 26
                    ? 'Convene council'
                    : `Prepare B${n}`}{' '}
              <ArrowRight />
            </button>
            {complete ? (
              <button type="button" className="lg-text" onClick={() => open('Historical notes')}>
                Historical notes
              </button>
            ) : (
              <span>
                <Shield size={17} />
                Resistance · {s.resistance}%
              </span>
            )}
          </div>
          {preview && (
            <div className="lg-preview">
              Act {preview === 6 ? 'VI' : preview} preview · separate save{' '}
              <a href={campaignURL('main')}>Main campaign</a>
              {preview === 6 && (
                <button type="button" onClick={() => open('New preview')}>
                  Reset preview
                </button>
              )}
            </div>
          )}
          {run.issue && (
            <p role="alert">
              {run.issue === 'storage'
                ? 'Session only. Browser storage is unavailable.'
                : run.issue === 'invalid'
                  ? 'The saved orders could not be replayed. The original save is untouched.'
                  : 'This save changed in another tab. Reload to use the latest orders.'}
            </p>
          )}
        </div>
      </section>
      <footer className="lg-path">
        <div>
          <b>Royal campaign</b>
          <span>{23 + s.ledger.length} / 28 missions</span>
        </div>
        <nav aria-label="Story missions">
          {actsix.map((c, i) => {
            const Icon = c.id < n ? Check : c.id > n ? LockKeyhole : icons[i]
            return (
              <button
                type="button"
                key={c.id}
                disabled={c.id > n || run.issue === 'invalid'}
                aria-current={c.id === n ? 'step' : undefined}
                onClick={() => (c.id === n ? prepare() : open('Royal chronicle'))}
              >
                <span>
                  <Icon />
                </span>
                <div>
                  <small>B{c.id}</small>
                  {['Lan Xang', 'Resistance', 'Council', 'Withdrawal', 'Succession'][i]}
                </div>
              </button>
            )
          })}
        </nav>
      </footer>
      {panel && (
        <Dialog title={panel} onClose={() => open('')}>
          <div className="lg-modal">
            <div className="lg-context">
              Act VI · {panel === 'Mission complete' ? `B${last?.id}` : '1569–1581'}
            </div>
            <h2>
              {panel === 'Prepare mission'
                ? chapter.name
                : panel === 'Royal chronicle' && complete
                  ? 'The king’s legacy'
                  : panel}
            </h2>
            {panel === 'Prepare mission' && (
              <>
                <p>{chapter.brief}</p>
                <p className="lg-danger">{chapter.risk}</p>
                <div className="lg-options">
                  {options.map((k) => (
                    <button
                      type="button"
                      key={k}
                      aria-pressed={choice === k}
                      onClick={() => select(k)}
                    >
                      {k ? <Swords /> : <Wheat />}
                      <span>
                        {chapter.choices[k][0]}
                        <small>{chapter.choices[k][1]}</small>
                      </span>
                    </button>
                  ))}
                </div>
                <p>Reward · {chapter.prize}</p>
                <small>
                  Bonus goals · Lose at most one company and{' '}
                  {n === 25
                    ? 'keep both settlements undamaged'
                    : n === 28
                      ? 'keep the palace undamaged'
                      : 'finish at least two rounds early'}
                  .
                </small>
                {n === 25 && s.resistance >= 60 && (
                  <p className="lg-danger">High resistance gives the enemy 30 extra gold.</p>
                )}
                <button
                  type="button"
                  className="lg-primary"
                  onClick={() => send({ type: 'march', policy: choice })}
                >
                  Begin B{n} <ArrowRight />
                </button>
              </>
            )}
            {panel === 'Imperial council' && <Council state={s} send={send} />}
            {panel === 'Commander' && (
              <>
                <h3>Bayinnaung · {rank(s)}</h3>
                <p>
                  Level {s.level} / {cap(s)} · {s.xp} XP banked · {s.training} training points
                </p>
                <p>
                  <Coins size={16} /> {s.gold} gold · {s.materials} materials · Campaign reserves
                </p>
                {([0, 1, 2] as const).map((i) => (
                  <div className="lg-stat" key={i}>
                    <div>
                      {['Diplomacy', 'Administration', 'Resilience'][i]} ·{' '}
                      {i === 1 ? admin(s) : s.stats[i]}
                      <small>
                        {
                          [
                            'Council loyalty',
                            'Council stability',
                            'Damage reduction for the field commander',
                          ][i]
                        }
                      </small>
                    </div>
                    <button
                      type="button"
                      disabled={
                        run.issue === 'invalid' ||
                        !!s.field ||
                        complete ||
                        !s.training ||
                        s.stats[i] >= 100 ||
                        (i === 1 && admin(s) === 100)
                      }
                      onClick={() => send({ type: 'train', skill: i })}
                    >
                      Train +1
                    </button>
                  </div>
                ))}
                {n > 25 ? (
                  <button
                    type="button"
                    className="lg-toggle"
                    disabled={!!s.field || complete || n !== 26}
                    onClick={() => send({ type: 'seal' })}
                  >
                    <Regalia />
                    W11 · Council seal · {s.seal ? 'Equipped' : 'Unequipped'} · +4 administration
                  </button>
                ) : (
                  <p>Complete B25 to earn W11, the council seal.</p>
                )}
                <p>
                  Act VI training and rewards stay with this court. Battle gold is a separate field
                  budget.
                </p>
              </>
            )}
            {panel === 'Mission complete' && last && (
              <>
                <h3>{actsix[last.id - 24].name}</h3>
                <p>{actsix[last.id - 24].outcome}</p>
                <p>
                  {last.choice} · {actsix[last.id - 24].prize}
                </p>
                <p>
                  +{last.xp} XP · +{last.gold} gold · +{last.materials} materials
                </p>
                <button type="button" className="lg-primary" onClick={() => open('')}>
                  Continue to B{n} <ArrowRight />
                </button>
              </>
            )}
            {panel === 'Royal chronicle' && (
              <>
                {complete && (
                  <>
                    <p>
                      {actsix[4].outcome}{' '}
                      {score.total >= 80
                        ? 'The governors send their oaths before the rains. The storehouses can feed another season.'
                        : score.total >= 50
                          ? 'The ministers agree to serve. Farther upriver, villages wait for proof that the new king will honor his promises.'
                          : 'The new king inherits empty stations and urgent petitions. His messengers must rebuild the roads before they can collect tribute.'}
                    </p>
                    <Breakdown state={s} />
                    <h3>Historical epilogue</h3>
                    <p>
                      Bayinnaung died in 1581. Nanda Bayin succeeded him. The empire later
                      fragmented. The legacy rating measures a fictional handover and leaves that
                      history unchanged.
                    </p>
                  </>
                )}
                <p>
                  Lan Xang · Contested · {s.resistance}% resistance
                  <br />
                  Arakan · {n > 27 ? 'Expedition withdrawn' : 'Independent'}
                </p>
                {s.ledger.length === 0 && (
                  <p>The first 23 missions are complete. Your Act VI decisions will appear here.</p>
                )}
                {s.ledger.map((item) => (
                  <article key={item.id}>
                    <h3>
                      B{item.id} · {actsix[item.id - 24].name}
                    </h3>
                    <p>
                      {item.choice}. {actsix[item.id - 24].outcome}
                    </p>
                    <small>
                      +{item.gold} gold · +{item.materials} materials · +{item.xp} XP ·{' '}
                      {item.resistance}% resistance
                    </small>
                    {item.optional.length > 0 && <p>{item.optional.join(' · ')}</p>}
                    {item.id !== 26 && (
                      <button type="button" className="lg-text" onClick={() => review(item.id)}>
                        Practice B{item.id} · no rewards
                      </button>
                    )}
                  </article>
                ))}
              </>
            )}
            {panel === 'Historical notes' && (
              <>
                <p>
                  Lan Xang resisted Toungoo campaigns under Setthathirath. Holding towns and rivers
                  did not mean lasting control of the countryside.
                </p>
                <p>
                  In 1581 Nanda Bayin succeeded his father. The empire subsequently lost much of the
                  territory Bayinnaung had brought under his rule.
                </p>
                <p>
                  Dialogue, mission dates within the period, battlefield layouts, council debates,
                  the seal’s appearance and the succession ratings are dramatized.
                </p>
                <a
                  href="https://www.ebsco.com/research-starters/history/burmese-laotian-wars/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Carl L. Bankston · Burmese-Laotian Wars
                </a>
                <a
                  href="https://ndl.ethernet.edu.et/bitstream/123456789/54155/1/61.pdf.pdf#page=142"
                  target="_blank"
                  rel="noreferrer"
                >
                  Historical Dictionary of Burma (Myanmar) · Bayinnaung
                </a>
              </>
            )}
            {panel === 'New preview' && preview === 6 && (
              <>
                <p>
                  Erase this Act VI preview’s orders and start again at B24? Your main campaign and
                  tactical levels stay unchanged.
                </p>
                <button
                  type="button"
                  className="lg-primary"
                  onClick={() => {
                    put(inherit(snapshot), [])
                    select(0)
                    open('')
                  }}
                >
                  Reset Act VI preview
                </button>
              </>
            )}
          </div>
        </Dialog>
      )}
    </main>
  )
}
