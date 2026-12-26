import { useState, useRef } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  Coins,
  Crown,
  Hammer,
  Landmark,
  ScrollText,
  Shield,
  Swords,
} from 'lucide-react'
import { Dialog } from '../../../state/ui/Dialog'
import { paint } from '../../battle/terrainArt'
import { Roads } from '../../battle/roads/Roads'
import {
  type Line,
  type Realm,
  kings,
  routes,
  chapter,
  gear,
  earned,
  workshop,
  cost,
  bonus,
  availableSkills,
  rank,
  grade,
  magnitude,
} from './registry'
import { type Event, initial, read, advance, saveKey, award, nextLevel } from './realm'
import { plans, measures, price, harvest } from './court'
import './companions.css'
type Dispatch = (e: Event) => void
const labels = ['Leadership', 'Attack', 'Defense', 'Strategy', 'Administration', 'Morale']
const effects: Record<string, string> = {
  W01: '% royal attack',
  W02: '% royal defense',
  W03: '% royal defense',
  W07: '% matchlock attack',
  W08: ' siege damage',
  W09: ' starting morale',
}
function Treasury({ s, send }: { s: Realm; send: Dispatch }) {
  const busy = !!(s.field || s.court)
  return (
    <div className="cp-sheet">
      <small>
        {rank(s)} · Level {s.level} · {s.xp}/{nextLevel(s)} XP
      </small>
      <h2>{kings[s.line].name}</h2>
      <p>
        {s.gold} gold · {s.materials} materials · Workshop {workshop(s)}
      </p>
      {busy && <p>Finish the chapter to spend rewards or switch equipment.</p>}
      <h3>Training · {s.training} points</h3>
      {[1, 2, ...(s.line === 'A' ? [4] : [])].map((i) => (
        <button
          type="button"
          key={i}
          disabled={busy || !s.training || s.stats[i] >= 100}
          onClick={() => send({ type: 'train', index: i })}
        >
          {labels[i]} · {s.stats[i]} <span>+1</span>
        </button>
      ))}
      <h3>Royal skills · {s.skillPoints} points</h3>
      {!availableSkills(s).length && <p>First skill at {s.line === 'A' ? 'A03' : 'K02'}.</p>}
      {availableSkills(s).map((k) => {
        const tier = s.arts[k.id] ?? 1
        return (
          <button
            type="button"
            key={k.id}
            disabled={busy || tier >= 3 || !s.skillPoints}
            onClick={() => send({ type: 'improve', id: k.id })}
          >
            {k.title} · {magnitude(k.id, tier)}
            {k.id === 'S-K1' ? ' morale' : '%'}{' '}
            <span>
              Tier {tier}
              {tier < 3 ? ' +' : ''}
            </span>
          </button>
        )
      })}
      <h3>Equipment</h3>
      {gear
        .filter((g) => g.gate[0] === s.line)
        .map((g) => {
          const tier = s.upgrades[g.id] ?? 1,
            [a, b] = cost[tier - 1] ?? [0, 0],
            can = earned(s, g.gate)
          return (
            <button
              type="button"
              key={g.id}
              disabled={busy || !can || tier >= workshop(s) || s.gold < a || s.materials < b}
              onClick={() => send({ type: 'forge', id: g.id })}
            >
              <span>
                {g.name} {can && `· ${tier}`}
                <small>{can ? `+${bonus(s, g.id)}${effects[g.id]}` : `After ${g.gate}`}</small>
              </span>
              {can &&
                (tier >= workshop(s)
                  ? 'At workshop limit'
                  : `Upgrade · ${a} gold / ${b} materials`)}
            </button>
          )
        })}
      {earned(s, 'A03') && (
        <button type="button" disabled={busy} onClick={() => send({ type: 'swap' })}>
          {s.spear ? 'Spear equipped · Switch to sword' : 'Sword equipped · Switch to spear'}
        </button>
      )}
      <h3>Surviving companies</h3>
      <p>
        Survive two battles for Veteran rank. Four battles and workshop level three earn Elite rank.
      </p>
      {Object.entries(s.survived).map(([role, n]) => (
        <p key={role}>
          {role} · {n} · {grade(s, role as keyof Realm['survived'])}
        </p>
      ))}
    </div>
  )
}
function Court({ s, send }: { s: Realm; send: Dispatch }) {
  const c = s.court,
    m = chapter(s)
  if (!c || !m.targets) return null
  return (
    <div className="cp-court">
      <small>
        Season {c.round} / {m.limit}　 ·　 Treasury {c.budget}　 ·　 Harvest +{harvest(s, c)}
      </small>
      <div className="cp-measures">
        {measures.map((label, i) => (
          <div key={label}>
            {label}{' '}
            <strong>
              {c.values[i]} / {m.targets?.[i]}
            </strong>
            <meter min={0} max={100} value={c.values[i]} aria-label={label} />
          </div>
        ))}
      </div>
      {s.index > 0 && (
        <p>
          {s.index === 4
            ? `School ${c.built.includes(1) ? 'funded' : 'needed'}`
            : `Developments ${c.built.filter((i) => i < 2).length}/2`}{' '}
          · One action per season. The harvest follows each action.
        </p>
      )}
      {c.result ? (
        <>
          <h2>{c.result}</h2>
          <p>
            {c.result === 'Victory'
              ? m.effect
              : 'The court ran out of time. Try a different sequence of decisions.'}
          </p>
          <button
            type="button"
            className="cp-gold"
            onClick={() => send({ type: c.result === 'Victory' ? 'accept' : 'restart' })}
          >
            {c.result === 'Victory' ? 'Record victory' : 'Retry council'}
            <ArrowRight />
          </button>
        </>
      ) : (
        <>
          {availableSkills(s)
            .filter((k) => k.id !== 'S-A2')
            .map((k) => (
              <button
                key={k.id}
                type="button"
                className="cp-art"
                disabled={c.used.includes(k.id)}
                onClick={() => send({ type: 'skill', id: k.id })}
              >
                <Crown />
                {k.title} · {magnitude(k.id, s.arts[k.id])}%{' '}
                {k.id === 'S-A1' ? 'extra harvest for 3 seasons' : 'off next development'}
                {c.used.includes(k.id) && ' · Used'}
              </button>
            ))}
          {plans.map((p, i) => (
            <button
              type="button"
              className="cp-choice"
              key={p.name}
              disabled={price(s, c, i) > c.budget || p.gains.some((g, j) => g + c.values[j] < 0)}
              onClick={() => send({ type: 'vote', index: i })}
            >
              <span>
                {p.name}
                <small>
                  {p.gains.map((g, j) => `${measures[j]} ${g > 0 ? '+' : ''}${g}`).join('  ·  ')}
                </small>
              </span>
              <strong>
                <Coins />
                {-price(s, c, i) > 0 ? '+' : ''}
                {-price(s, c, i)}
              </strong>
            </button>
          ))}
        </>
      )}
    </div>
  )
}
function RecordBook({ s }: { s: Realm }) {
  return (
    <div className="cp-sheet">
      <small>{kings[s.line].period} · Campaign record</small>
      <h2>{kings[s.line].title}</h2>
      {routes[s.line].map((m, i) => {
        const r = s.log[i],
          w = r && award(i + 1, r.bonus, i === routes[s.line].length - 1)
        return (
          <div key={m.id}>
            <h3>
              {m.id} · {m.name}
              {m.optional ? ' · Optional' : ''}
            </h3>
            <p>
              {m.place} · {m.year} · {m.cast}
            </p>
            {r ? (
              r.skipped ? (
                <p>Skipped by choice. No reward.</p>
              ) : (
                <>
                  <p>{m.effect}</p>
                  <small>
                    +{w.xp} XP · {w.gold} gold · {w.materials} materials
                  </small>
                </>
              )
            ) : (
              <p>{i === s.index ? m.goal : 'Upcoming chapter'}</p>
            )}
          </div>
        )
      })}
      <h3>Historical notes</h3>
      <p>
        These scenarios dramatize court decisions and battles. Portraits, troop positions and
        outcomes are artistic interpretations.
      </p>
      {s.line === 'A' ? (
        <p>
          The conquest of Thaton is disputed. The exchange in A04 is fictional.{' '}
          <a
            href="https://so09.tci-thaijo.org/index.php/jibs/article/download/5666/4124/34335#page=10"
            target="_blank"
            rel="noreferrer"
          >
            Read the historical discussion ↗
          </a>
        </p>
      ) : (
        <p>
          The Syriam mission follows an overland force. No naval company is playable.{' '}
          <a
            href="https://eprints.soas.ac.uk/29116/1/10731211.pdf#page=198"
            target="_blank"
            rel="noreferrer"
          >
            Read the campaign study ↗
          </a>
        </p>
      )}
      <p>
        <a
          href="https://ndl.ethernet.edu.et/bitstream/123456789/54155/1/61.pdf.pdf#page=96"
          target="_blank"
          rel="noreferrer"
        >
          Historical Dictionary of Burma (Myanmar) ↗
        </a>
      </p>
    </div>
  )
}
function Reign({ line, reduced }: { line: Line; reduced: boolean }) {
  const [book, set] = useState(() => read(line)),
    ref = useRef(book)
  const [live, enter] = useState(false),
    [panel, show] = useState(''),
    [conflict, warn] = useState(false)
  const s = book.state,
    k = kings[line],
    m = chapter(s),
    past = s.log.at(-1),
    active = !!(s.court || s.field)
  function store(next: typeof book) {
    const old = ref.current
    if (!old.temporary) {
      try {
        if (localStorage.getItem(saveKey(line)) !== old.raw) {
          warn(true)
          return false
        }
        const raw = JSON.stringify({ version: 1, line, events: next.events })
        localStorage.setItem(saveKey(line), raw)
        next.raw = raw
      } catch {
        next.temporary = true
      }
    }
    ref.current = next
    set(next)
    return !next.temporary
  }
  function send(e: Event) {
    const b = ref.current
    const state = advance(b.state, e)
    if (!state) return false
    const saved = store({ ...b, state, events: [...b.events, e] })
    if (e.type === 'accept' || e.type === 'skip' || (e.type === 'restart' && state.court))
      enter(false)
    return saved
  }
  if (conflict)
    return (
      <main className="cp cp-error">
        <h2>Campaign updated in another tab</h2>
        <p>The newer save is safe. Reload it to continue.</p>
        <button type="button" className="cp-gold" onClick={() => location.reload()}>
          Reload
        </button>
      </main>
    )
  if (live && s.field && m)
    return (
      <Roads
        mission={s.field.mission}
        reduced={reduced}
        back={() => enter(false)}
        guide={() => enter(false)}
        story={{
          field: s.field,
          title: m.name,
          brief: m.goal,
          practice: false,
          save: (order) => send({ type: 'order', order }),
          accept: () => send({ type: 'accept' }),
          restart: () => {
            send({ type: 'restart' })
            return ref.current.state.field ?? (s.field as NonNullable<Realm['field']>)
          },
        }}
      />
    )
  return (
    <main className={`cp cp-reign cp-${line}`}>
      <div className="cp-backdrop" style={{ backgroundImage: paint('dynasties') }} />
      <div className="cp-bar">
        <a href="?campaign=companions">
          <ChevronLeft /> Campaigns
        </a>
        <div>
          <button type="button" onClick={() => show('Royal treasury')}>
            <Shield /> Treasury
          </button>
          <button type="button" onClick={() => show('Chronicle')}>
            <BookOpen /> Chronicle
          </button>
        </div>
      </div>
      <div className="cp-page">
        <div className="cp-progress">
          {routes[line].map((v, i) => (
            <span key={v.id} title={v.name} aria-current={s.index === i ? 'step' : undefined}>
              {s.log[i] ? s.log[i].skipped ? '–' : <Check /> : i + 1}
            </span>
          ))}
        </div>
        {book.temporary && (
          <output>Storage unavailable. Progress lasts until you leave this page.</output>
        )}
        {book.corrupt ? (
          <>
            <h1>Unreadable save</h1>
            <p>Your journal has been kept intact. Reset only if you want to erase this campaign.</p>
          </>
        ) : m ? (
          <>
            <small>
              {m.id} · {m.place} · {m.year}
              {m.optional ? ' · Optional' : ''}
            </small>
            <h1>{m.name}</h1>
            {!(live && s.court) && <p>{m.brief}</p>}
            <div className="cp-goal">
              <ScrollText />
              {m.goal}
            </div>
            {live && s.court ? (
              <>
                <Court s={s} send={send} />
                <button type="button" className="cp-sub" onClick={() => enter(false)}>
                  Return to briefing
                </button>
              </>
            ) : (
              <>
                <div className="cp-row">
                  <button
                    className="cp-gold"
                    type="button"
                    onClick={() => {
                      if (!active) send({ type: 'start' })
                      enter(true)
                    }}
                  >
                    {m.mode === 'court' ? <Landmark /> : <Swords />}
                    {active ? 'Resume' : m.mode === 'court' ? 'Convene council' : 'Enter battle'}
                    <ArrowRight />
                  </button>
                  {m.optional && (
                    <button type="button" onClick={() => show('Skip chapter')}>
                      Skip chapter
                    </button>
                  )}
                  <span>
                    {m.limit} {m.mode === 'court' ? 'seasons' : 'rounds'}
                  </span>
                </div>
                <p className="cp-cast">{m.cast}</p>
                {past && (
                  <p className="cp-past">
                    {past.skipped
                      ? 'Thaton was omitted from this record.'
                      : routes[line][s.index - 1].effect}
                  </p>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <small>Reign complete · {s.log.filter((r) => !r.skipped).length} chapters won</small>
            <h1>{k.title}</h1>
            <p>{k.ending}</p>
            <button type="button" className="cp-gold" onClick={() => show('Chronicle')}>
              View chronicle <BookOpen />
            </button>
          </>
        )}
      </div>
      <div className="cp-foot">
        <span>
          <Crown />
          {k.name} · Lv {s.level}
        </span>
        <span>
          <Coins /> {s.gold}
          <Hammer />
          {s.materials}
        </span>
        <button type="button" onClick={() => show('Reset campaign')}>
          Reset campaign
        </button>
      </div>
      {panel && (
        <Dialog title={panel} onClose={() => show('')}>
          {panel === 'Royal treasury' ? (
            <Treasury s={s} send={send} />
          ) : panel === 'Chronicle' ? (
            <RecordBook s={s} />
          ) : (
            <div className="cp-sheet">
              <h2>{panel}?</h2>
              <p>
                {panel === 'Skip chapter'
                  ? 'Continue to A05 without a reward. This decision is permanent for this run.'
                  : `Erase only the ${k.faction} journal, including all progress and rewards.`}
              </p>
              <button type="button" onClick={() => show('')}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (panel === 'Skip chapter') send({ type: 'skip' })
                  else {
                    store({ ...book, events: [], corrupt: false, state: initial(line) })
                    enter(false)
                  }
                  show('')
                }}
              >
                Confirm {panel === 'Skip chapter' ? 'skip' : 'reset'}
              </button>
            </div>
          )}
        </Dialog>
      )}
    </main>
  )
}
export function Companions({ page, reduced }: { page: string; reduced: boolean }) {
  if (page !== 'companions') return <Reign line={page === 'bagan' ? 'A' : 'K'} reduced={reduced} />
  return (
    <main className="cp cp-atlas">
      <div className="cp-bar">
        <a href="?campaign=main">
          <ChevronLeft /> Main campaign
        </a>
        <small>Golden Empires　 /　 V1 · 0.9</small>
      </div>
      <div className="cp-intro">
        <small>Chronicles of Myanmar</small>
        <h1>Companion campaigns</h1>
      </div>
      <div className="cp-pair">
        {(['A', 'K'] as const).map((line) => {
          const k = kings[line],
            b = read(line)
          return (
            <a key={line} className={`cp-cover cp-${line}`} href={`?campaign=${k.slug}`}>
              <div className="cp-artwork" style={{ backgroundImage: paint('dynasties') }} />
              <div className="cp-caption">
                <small>
                  {k.faction}　·　{k.period}
                </small>
                <h2>{k.name}</h2>
                <p>{k.intro}</p>
                <div>
                  <span>
                    {b.corrupt
                      ? 'Check save'
                      : b.state.index === routes[line].length
                        ? 'View legacy'
                        : b.events.length
                          ? 'Continue'
                          : 'Begin campaign'}{' '}
                    <ArrowRight />
                  </span>{' '}
                  {routes[line].length} chapters
                </div>
              </div>
            </a>
          )
        })}
      </div>
      <p>Each campaign has its own save, treasury and commander.</p>
    </main>
  )
}
