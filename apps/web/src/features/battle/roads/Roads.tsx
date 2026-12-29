import { powers, trainingPrice, captain } from './dynasty'
import { useEffect, useState } from 'react'
import {
  BookOpen,
  Coins,
  ChevronLeft,
  Flag,
  Hammer,
  Map as Atlas,
  RotateCcw,
  ScrollText,
  SkipForward,
  Sun,
  Swords,
  Wheat,
  FastForward,
  ArrowRight,
  Shield,
} from 'lucide-react'
import { Dialog } from '../../../state/ui/Dialog'
import { CommanderPortrait, Landscape, Sprite } from '../command/Landscape'
import {
  frontActs as acts,
  frontActOf as actOf,
  frontBattles as battles,
  frontLevels as levels,
  frontChapters as chapters,
  frontThemes as themes,
} from './atlas'
import { Survey } from './Survey'
import { code, generals } from '../command/theater'
import { duration } from '../command/Motion'
import {
  type Order,
  type Cue,
  type Field,
  type Work,
  type Route,
  work,
  troop,
  where,
  armed,
  paths,
  aim,
  stock,
  kit,
  gold,
  value,
  speed,
  reach,
  hp,
} from './model'
import { openFront } from './fronts'
import { objective, markers, canOffer } from './objectives'
import { purchases, canTrain, play, fenceSites, dropZones } from './engine'
import { key, load, store, record, readLedger, available } from './journal'
import './roads.css'

type Panel =
  | 'Chapters'
  | 'Recruit'
  | 'Dispatches'
  | 'Restart'
  | 'Generals'
  | 'Powers'
  | 'Orders'
  | 'Report'
  | ''
function queue(s: Field, b: Work) {
  const q = b.queue
  if (!q && b.side === 'Enemy' && b.train && b.hp) {
    const role = purchases(s).find((o) => o.base.at === b.at)?.role
    if (role) return `Plans ${role} · ${kit[role][1]} gold · Dawn ${s.turn + 1}`
  }
  return q
    ? `${q.role} · ${q.price} gold · ${q.due <= s.turn ? 'Waiting for space' : `Dawn ${q.due}`}`
    : !b.hp
      ? 'Ruined'
      : b.active > s.turn
        ? 'Opens next dawn'
        : 'Queue empty'
}
export function Roads({
  mission,
  story,
  reduced,
  back,
  guide,
}: {
  mission: number
  story?: {
    practice: boolean
    field: Field
    title: string
    brief: string
    save: (order: Order, field: Field) => boolean
    restart: () => Field
    accept: () => void
  }
  reduced: boolean
  back: () => void
  guide: (n: number) => void
}) {
  const [s, set] = useState(() => story?.field ?? load(mission))
  useEffect(() => {
    if (story) return
    try {
      const url = new URL(location.href)
      url.searchParams.set('field', code(mission))
      history.replaceState(null, '', url)
    } catch {}
  }, [mission, story])
  const [book, update] = useState(readLedger)
  const [sel, select] = useState(-1),
    [hover, point] = useState(-1)
  const [panel, show] = useState<Panel>(s.result ? 'Report' : '')
  const [draft, pick] = useState(s.mission),
    [stage, level] = useState(s.level)
  const [zoom, scale] = useState(1),
    [tape, animate] = useState<Cue[]>([])
  const [fast, skip] = useState(reduced)
  const [mode, chooseMode] = useState<'normal' | 'land' | 'fence' | 'siege'>('normal')
  const [saved, save] = useState(true)
  const beat = tape[0],
    scene = beat?.scene ?? s
  const m = s.mission,
    a = acts[actOf(m)],
    next = battles[battles.indexOf(m) + 1]
  const u = troop(s, sel),
    b = work(s, sel),
    ours = u?.side === 'You'
  const training = s.structures.filter((v) => v.train && v.side === 'You')
  const [station, visit] = useState(-1)
  const base = training.find((v) => v.at === station) ?? training[0]
  const moves = ours ? paths(s, u) : new Map<number, Route>()
  const shots = ours ? aim(s, u, moves) : new Map<number, number>()
  const options = mode === 'land' && u ? dropZones(s, u) : mode === 'fence' ? fenceSites(s) : []
  const routes = mode === 'normal' ? moves : new Map(options.map((n) => [n, { path: [], cost: 0 }]))
  const signal = scene.intent
  useEffect(() => {
    if (!beat) return
    const timer = setTimeout(() => animate((t) => t.slice(1)), duration(beat))
    return () => clearTimeout(timer)
  }, [beat])
  function reset() {
    select(-1)
    point(-1)
    chooseMode('normal')
    show('')
  }
  function start(n: number, l: number, fresh = false) {
    if (story) {
      reset()
      set(story.restart())
      scale(1)
      return
    }
    const field = fresh
      ? openFront(n, l, available(book, n) || (s.mission === n && s.level === l && s.token))
      : load(n, l)
    reset()
    set(field)
    scale(1)
    pick(n)
    level(l)
    if (field.result) show('Report')
    save(store(field, book))
    try {
      const url = new URL(location.href)
      url.searchParams.set('field', code(n))
      history.replaceState(null, '', url)
    } catch {}
  }
  function issue(o: Order) {
    if (beat) return
    const { state, beats, ok } = play(s, o, !fast)
    if (!ok) return
    if (story) save(story.save(o, state))
    else {
      const revised = record(book, state)
      update(revised)
      save(store(state, revised))
    }
    set(state)
    animate(beats)
    reset()
    if ('id' in o) select(state.units.find((v) => v.id === o.id)?.at ?? -1)
    if (o.op === 'train') select(o.base)
    if (state.result) show('Report')
  }
  function choose(n: number, inspect: boolean) {
    if (!inspect) {
      if (mode === 'fence' && options.includes(n)) return issue({ op: 'fence', to: n })
      if (ours) {
        if (mode === 'land' && options.includes(n)) return issue({ op: 'unload', id: u.id, to: n })
        if (routes.has(n) && mode === 'normal') return issue({ op: 'move', id: u.id, to: n })
        if (shots.has(n) && mode !== 'land' && mode !== 'fence')
          return issue({ op: 'attack', id: u.id, to: n })
      }
    }
    chooseMode('normal')
    select(sel === n ? -1 : n)
  }
  function chapter(n = m) {
    if (story) {
      show('Orders')
      return
    }
    pick(n)
    level(n === m ? s.level : 1)
    show('Chapters')
  }
  const example = panel === 'Chapters' ? load(draft, stage) : s
  const info =
    sel < 0
      ? (story?.title ?? chapters[m][0])
      : `${where(s, sel)} · ${u?.name ?? b?.name ?? (markers(s, sel) || s.terrain[sel])}`
  const yieldText = b?.income && b.hp ? ` · +${b.income} gold/round` : ''
  const detail =
    mode === 'fence'
      ? 'Place your free fence on a lit hex'
      : mode === 'land'
        ? 'Choose a lit beach'
        : mode === 'siege'
          ? 'Strike a structure instead of occupying it'
          : b?.train
            ? `${b.side} · ${b.hp} HP${yieldText} · ${queue(s, b)}`
            : u
              ? `${u.side} · ${u.general >= 0 && u.id !== s.commander && ours ? `${s.dynasty ? captain(s) : generals[u.general].name} · ` : ''}${u.role} · ${hp(u)} HP${u.morale !== undefined ? ` · ${u.morale} morale` : ''} · ${u.fired ? 'Committed' : `${u.spent ? 0 : speed(u)} move · ${reach(u)} range`}`
              : b
                ? `${b.side} · ${b.hp}/${b.max} HP${yieldText}${b.preserve ? ' · Protect' : b.barrier && !b.hp ? ' · Costs 2 move' : ''}`
                : sel >= 0 && sel === s.cache
                  ? s.mission === 10
                    ? 'Collect once with your cart'
                    : 'Stop a ground company here for +3 food'
                  : sel < 0
                    ? 'Select a company, then its destination or target.'
                    : 'Select a company to issue orders.'
  return (
    <main
      className="cr-shell roads"
      data-court={actOf(m) + 1}
      data-grid={sel >= 0 || mode !== 'normal'}
      data-build="0.9.0"
    >
      <section className="cr-groundview" aria-label="Battlefield">
        <Landscape
          s={scene}
          selected={beat ? -1 : sel}
          aim={beat ? -1 : (shots.get(hover) ?? hover)}
          routes={beat ? new Map() : routes}
          approaches={beat || mode === 'land' || mode === 'fence' ? new Map() : shots}
          choose={choose}
          hover={point}
          beat={beat}
          busy={!!beat}
          zoom={zoom}
          setZoom={scale}
          still={reduced}
          focus={-1}
          overlay={(n) => {
            const mark = markers(scene, n),
              site = work(scene, n),
              company = troop(scene, n)
            return (
              <>
                {site?.barrier && !site.hp && <span className="rd-rubble" />}
                {company?.protected && (
                  <span className="rd-guard" title="Protected">
                    <Shield size={13} fill="currentColor" />
                  </span>
                )}
                {scene.mission === 10 &&
                  scene.level === 1 &&
                  (n === 4 || n === 2 * scene.width + 4) &&
                  !company && (
                    <span className="rd-cross">{n === 4 ? 'E1 · Ford' : 'E3 · Bridge'}</span>
                  )}
                {mark && (
                  <span className={`rd-mark ${mark === 'Training' ? 'hammer' : ''}`}>
                    {mark === 'Training' ? <Hammer size={18} /> : mark}
                  </span>
                )}
                {site && scene.targets.includes(n) && (
                  <span className="rd-target">
                    <Flag size={15} fill="currentColor" />
                    {where(scene, n)}
                  </span>
                )}
                {n === signal.at && (
                  <span className="rd-enemy">
                    <Swords size={15} />
                  </span>
                )}
              </>
            )
          }}
        />
      </section>
      <div className="rd-top">
        <div className="rd-name rd-wood">
          <button
            type="button"
            aria-label="Campaign"
            onClick={() => {
              try {
                const url = new URL(location.href)
                url.searchParams.delete('field')
                history.replaceState(null, '', url)
              } catch {}
              back()
            }}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            onClick={() => chapter()}
            disabled={!!beat}
            title={story ? 'Mission orders' : 'Choose a chapter and level'}
          >
            <Atlas />
            <span>
              <small>
                {s.dynasty
                  ? `${s.dynasty.id} · ${s.dynasty.king}`
                  : story
                    ? 'Act VI · ' +
                      (story.practice ? 'Practice' : 'Story') +
                      ' · ' +
                      code(s.story ?? m)
                    : `Act ${a.roman} · ${code(m)} · Level ${s.level}/${levels(m)}`}
              </small>
              {story?.title ?? chapters[m][0]}
            </span>
          </button>
        </div>
        <div className="rd-right rd-wood">
          <span>
            <Coins />
            {gold(scene, 'You')} <small>+{value(scene, 'You')}</small>
          </span>
          {scene.food >= 0 && (
            <span>
              <Wheat />
              {scene.food}
            </span>
          )}
          <span>
            <Sun />
            Round {scene.turn}/{s.limit}
          </span>
          <button
            type="button"
            aria-label="Quick resolution"
            aria-pressed={fast}
            onClick={() => skip(!fast)}
          >
            <FastForward />
          </button>
          <button
            type="button"
            aria-label="Battle log"
            disabled={!!beat}
            onClick={() => show('Dispatches')}
          >
            <ScrollText />
          </button>
          <button
            type="button"
            aria-label="Restart battle"
            disabled={!!beat || !!(story && s.result === 'Victory')}
            onClick={() => show('Restart')}
          >
            <RotateCcw />
          </button>
        </div>
      </div>
      <div className="rd-strip">
        <button type="button" onClick={() => show('Orders')} disabled={!!beat}>
          <Flag size={16} />
          {objective(scene)}
        </button>
        <span>
          <Swords size={16} /> {signal.strategy} · {where(scene, signal.at)} · {signal.route}
        </span>
        {!saved && <span>Storage unavailable · session only</span>}
      </div>
      <div className="rd-bottom">
        <div className="rd-wood rd-card" aria-live="polite">
          {u && u.general >= 0 && ours ? (
            <CommanderPortrait u={u} s={s} />
          ) : u && !u.cart ? (
            <Sprite id={kit[u.role][0]} />
          ) : (
            <Shield />
          )}
          <div>
            <strong>{beat ? `${beat.side} · ${beat.value}` : info}</strong>
            <small>{beat ? `${beat.kind} · ${where(scene, beat.to)}` : detail}</small>
          </div>
        </div>
        <div className="rd-wood rd-actions">
          {beat ? (
            <button type="button" onClick={() => animate([])}>
              <SkipForward /> Skip
            </button>
          ) : (
            <>
              {mode !== 'normal' ? (
                <button type="button" onClick={() => chooseMode('normal')}>
                  Cancel
                </button>
              ) : (
                <>
                  {!s.result && powers(s).length > 0 && (
                    <button type="button" onClick={() => show('Powers')}>
                      {s.dynasty?.id === 'A02' ? 'Irrigation' : 'Skills'}
                    </button>
                  )}
                  {fenceSites(s).length > 0 && (
                    <button type="button" onClick={() => chooseMode('fence')}>
                      Free fence
                    </button>
                  )}
                  {ours && armed(u) && !u.fired && u.general < 0 && !u.spent && (
                    <button type="button" onClick={() => show('Generals')}>
                      General
                    </button>
                  )}
                  {ours && dropZones(s, u).length > 0 && (
                    <button type="button" onClick={() => chooseMode('land')}>
                      Unload
                    </button>
                  )}
                  {ours && [...shots.keys()].some((n) => moves.has(n)) && (
                    <button type="button" onClick={() => chooseMode('siege')}>
                      Bombard
                    </button>
                  )}
                  {canOffer(s) && (
                    <button type="button" onClick={() => issue({ op: 'terms' })}>
                      Offer terms
                    </button>
                  )}
                  {(!s.dynasty || training.length > 0) && (
                    <button
                      type="button"
                      disabled={!training.length}
                      onClick={() => {
                        visit(sel)
                        show('Recruit')
                      }}
                    >
                      + Recruit
                    </button>
                  )}
                </>
              )}
              {s.result ? (
                <button type="button" className="rd-gold" onClick={() => show('Report')}>
                  {s.result}
                </button>
              ) : (
                <button type="button" className="rd-gold" onClick={() => issue({ op: 'end' })}>
                  End turn <ArrowRight size={18} />
                </button>
              )}
            </>
          )}
        </div>
      </div>
      {panel && !beat && (
        <Dialog title={panel} onClose={() => show('')}>
          <div className="rd-panel">
            <small>
              Golden Empires · {s.dynasty?.id ?? code(s.story ?? m)} · Round {s.turn}
            </small>
            <h2>
              {panel === 'Report' ? s.result : panel === 'Chapters' ? 'Campaign atlas' : panel}
            </h2>
            {panel === 'Chapters' && (
              <>
                <div className="rd-row">
                  {acts.map((act, i) => (
                    <button
                      type="button"
                      key={act.roman}
                      aria-pressed={actOf(draft) === i}
                      onClick={() => chapter(act.ids[0])}
                    >
                      Act {act.roman}
                    </button>
                  ))}
                </div>
                <p>
                  <strong>{acts[actOf(draft)].title}</strong> · {themes[actOf(draft)]}
                </p>
                <div className="rd-atlas">
                  <div>
                    <div className="rd-list">
                      {acts[actOf(draft)].ids.map((id) => (
                        <button
                          type="button"
                          key={id}
                          aria-pressed={draft === id}
                          onClick={() => chapter(id)}
                        >
                          {code(id)} · {chapters[id][0]}
                        </button>
                      ))}
                    </div>
                    <div className="rd-row">
                      {Array.from({ length: levels(draft) }, (_, i) => i + 1).map((l) => (
                        <button
                          key={l}
                          type="button"
                          aria-pressed={stage === l}
                          onClick={() => level(l)}
                        >
                          Lv {l}
                          {book.completed.includes(key(draft, l)) ? ' ✓' : ''}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Survey field={example} />
                    {example.width < 17 && (
                      <p>Saved map · Restart this level to switch to the wide battlefield.</p>
                    )}
                    <p>
                      {example.hold
                        ? 'Guard your positions and protected companies until relief.'
                        : chapters[draft][1]}
                    </p>
                    <p>
                      {objective(example)} · {example.limit} rounds
                    </p>
                    <button type="button" className="rd-gold" onClick={() => start(draft, stage)}>
                      Open {code(draft)} · Level {stage}
                    </button>
                  </div>
                </div>
              </>
            )}
            {panel === 'Powers' && (
              <div className="rd-list">
                {powers(s).map((p) => (
                  <button
                    type="button"
                    key={p.id}
                    disabled={!!p.blocked}
                    onClick={() => issue({ op: 'power', skill: p.id })}
                  >
                    <span>
                      {p.label}
                      <small>{p.effect}</small>
                      {p.blocked && <small>{p.blocked}</small>}
                    </span>
                  </button>
                ))}
              </div>
            )}
            {panel === 'Recruit' && base && (
              <>
                <div className="rd-row">
                  {training.map((t) => (
                    <button
                      key={t.at}
                      type="button"
                      aria-pressed={base.at === t.at}
                      onClick={() => visit(t.at)}
                    >
                      {t.name} · {where(s, t.at)}
                    </button>
                  ))}
                </div>
                <p>
                  {gold(s, 'You')} gold · {queue(s, base)}
                </p>
                <div className="rd-list">
                  {stock(base).map((role) => (
                    <button
                      type="button"
                      key={role}
                      disabled={!canTrain(s, base, role, 'You')}
                      onClick={() => issue({ op: 'train', base: base.at, role })}
                    >
                      <Sprite id={kit[role][0]} />
                      <span>
                        {role} · {trainingPrice(s, role, kit[role][1])} gold
                        <small>
                          {kit[role][2]} move · {kit[role][3]} range · {kit[role][5]} siege
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
                <p>
                  One order per site. Arrives at dawn {s.turn + 1} if a neighboring hex is open.
                  Capture refunds the original owner.
                </p>
              </>
            )}
            {panel === 'Generals' && ours && (
              <>
                <p>
                  {s.dynasty ? (
                    'Assign one supporting officer before moving for +7 damage against troops.'
                  ) : (
                    <>
                      Officers add 7 damage against troops. Mya Hnin extends archer range by one.
                      Nga Lin adds one movement on water and Yadanar adds one for riders. Assign
                      once before moving.
                    </>
                  )}
                </p>
                <div className="rd-list">
                  {generals.map((g, i) =>
                    s.dynasty && i !== 1 ? null : (
                      <button
                        key={s.dynasty ? captain(s) : g.name}
                        type="button"
                        disabled={s.units.some((v) => v.side === 'You' && v.general === i)}
                        onClick={() => issue({ op: 'general', general: i, id: u.id })}
                      >
                        <Sprite sheet="captains" id={i} />
                        {s.dynasty ? captain(s) : g.name}
                      </button>
                    ),
                  )}
                </div>
              </>
            )}
            {panel === 'Restart' && (
              <>
                <p>
                  Restore the opening positions, treasury and defenses for this level? This replaces
                  the current round.
                  {!story && s.width < 17 && ' Your new battle will use the wide map.'}
                </p>
                <button type="button" className="rd-gold" onClick={() => start(m, s.level, true)}>
                  Restart level
                </button>
              </>
            )}
            {panel === 'Dispatches' && (
              <>
                <p>Enemy treasury · {gold(s, 'Enemy')} gold</p>
                {s.structures
                  .filter((t) => t.train)
                  .map((t) => (
                    <p key={t.at}>
                      {t.side} · {where(s, t.at)} · {queue(s, t)}
                    </p>
                  ))}
                <hr />
                {s.log
                  .slice()
                  .reverse()
                  .map((line, i) => (
                    <small key={String(s.log.length - i)}>{line}</small>
                  ))}
                <button type="button" onClick={() => show('Orders')}>
                  Orders and rules
                </button>
              </>
            )}
            {panel === 'Orders' && (
              <>
                <h3>{objective(s)}</h3>
                <p>
                  {story?.brief ??
                    (s.hold ? 'Keep the marked positions until relief.' : chapters[m][1])}
                </p>
                {m === 10 && s.level === 1 && (
                  <p>
                    Keep Bayinnaung and the cart alive. Cross E3 and breach F3, or collect three
                    food at D2 and turn north to E1. Each reply costs one food. Zero is enough only
                    at I3.
                  </p>
                )}
                <p>
                  Protected assets ·{' '}
                  {[
                    ...s.units.filter((t) => t.protected).map((t) => t.name),
                    ...s.structures.filter((t) => t.preserve).map((t) => t.name),
                  ].join(', ') || 'Keep one fighting company alive'}
                </p>
                <p>
                  Tap blue to move or red to approach and strike. Shift-click inspects a target.
                  March armed ground troops onto empty sites to capture them. Bombard damages the
                  site instead. A broken wall costs two movement.
                </p>
                <p>
                  Capture towns for income and recruit at cities, camps and docks from the next
                  dawn. A hammer marks training. Select the enemy barracks to see its queue. Crossed
                  swords mark the intended assault. Every mission resolves after the enemy reply.
                </p>
                {story ? (
                  <button type="button" onClick={back}>
                    Return to court
                  </button>
                ) : (
                  <div className="rd-row">
                    <button type="button" onClick={() => chapter()}>
                      Chapters
                    </button>
                    <button type="button" onClick={() => guide(m)}>
                      <BookOpen size={16} /> Field guide
                    </button>
                    {m < 46 && <a href={`?classic=1&field=${code(m)}`}>P7.7 battles</a>}
                  </div>
                )}
              </>
            )}
            {panel === 'Report' && (
              <>
                <p>{s.reason}</p>
                {story ? (
                  <div className="rd-row">
                    {s.result === 'Victory' ? (
                      <button type="button" className="rd-gold" onClick={story.accept}>
                        {story.practice ? 'Finish practice' : 'Record victory'}
                      </button>
                    ) : (
                      <button type="button" onClick={() => start(m, s.level, true)}>
                        Retry mission
                      </button>
                    )}
                    <button type="button" onClick={back}>
                      Return to court
                    </button>
                  </div>
                ) : (
                  <>
                    {' '}
                    {available(book, next) && <p>A reserve fence awaits at {code(next)}.</p>}
                    <div className="rd-row">
                      {s.result === 'Victory' && (s.level < levels(m) || next) && (
                        <button
                          type="button"
                          className="rd-gold"
                          onClick={() =>
                            s.level < levels(m) ? start(m, s.level + 1) : start(next, 1)
                          }
                        >
                          Continue
                        </button>
                      )}
                      <button type="button" onClick={() => start(m, s.level, true)}>
                        Replay
                      </button>
                      <button type="button" onClick={() => chapter()}>
                        Chapters
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </Dialog>
      )}
    </main>
  )
}
