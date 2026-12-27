import { doctrine, flank } from './intelligence'
import { landscapeStyle, provinceStyle } from '../terrainArt'
import { tacticalTargets, tapOrders, resolveOrders } from '../direct'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Castle,
  Check,
  ChevronLeft,
  ChevronRight,
  CopyCheck,
  Crown,
  Flag,
  Layers3,
  Lock,
  Map as MapIcon,
  Plus,
  RotateCcw,
  ScrollText,
  Shield,
  SkipForward,
  Sun,
  Swords,
  Tent,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Dialog } from '../../../state/ui/Dialog'
import { previewAct } from '../../../persistence/preferences'
import { cue } from '../audio'
import {
  type Theater,
  type Structure,
  type Company,
  makeField,
  arms,
  generals,
  at,
  site,
  isHub,
  radius,
  battles,
  title,
  missions,
  code,
  levels,
  chapter,
  location,
} from './theater'
import {
  type Order,
  type Beat,
  replay,
  paths,
  hp,
  goal,
  rank,
  speed,
  range,
  forecast,
  response,
  label,
  income,
  wave,
  waveTurn,
  reservesReady,
  reserve,
  hunt,
} from './orders'
import { Landscape, Sprite } from './Landscape'
import { Purse, Muster, Gallery } from './Muster'
import { WarTable } from './WarTable'
import { duration } from './Motion'
import { acts, actOf, conditions, fieldType, extra } from './chronicle'
import { Banners, Dispatch } from './Banners'
import './command.css'
import './siege.css'
import { Standard } from '../Standard'
import '../royal.css'
type Modal =
  | 'recruit'
  | 'generals'
  | 'levels'
  | 'restart'
  | 'reports'
  | 'orders'
  | 'armory'
  | 'diagram'
  | 'result'
  | 'bases'
  | null
const key = (m: number) => `golden-empires.field.v1.${previewAct() ?? 'main'}.${m}`
function cleared(m: number) {
  try {
    return Math.min(
      levels(m),
      Math.max(0, Number.parseInt(localStorage.getItem(`${key(m)}.cleared`) || '0', 10) || 0),
    )
  } catch {
    return 0
  }
}
function read(m: number, l: number, fresh = false) {
  const blank = { state: makeField(m, l), orders: [] as Order[], warning: '' }
  if (fresh) return blank
  try {
    // New command journals never overwrite records made by the previous AI.
    const adaptive = localStorage.getItem(`${key(m)}.${l}.adaptive`)
    const previous = localStorage.getItem(`${key(m)}.${l}`)
    const current = localStorage.getItem(`${key(m)}.${l}.wide`)
    const regional = blank.state.regional ? localStorage.getItem(`${key(m)}.${l}.regional`) : null
    const raw = adaptive ?? regional ?? current ?? previous
    if (!raw) return blank
    const cmds = JSON.parse(raw)
    if (!Array.isArray(cmds) || cmds.length > 1800) throw Error()
    const classic =
      adaptive === null && regional === null && current === null && m <= 23 && cmds.length > 0
    const earlier =
      adaptive === null &&
      blank.state.regional &&
      regional === null &&
      current !== null &&
      cmds.length > 0
    const state = replay(
      m,
      l,
      cmds,
      classic,
      adaptive !== null ? 'adaptive' : earlier ? 'wide' : 'regional',
    )
    return {
      state,
      orders: cmds as Order[],
      warning: classic
        ? 'P7.1 save · Restart for the wide map.'
        : earlier
          ? 'Saved layout · Restart for the new geography.'
          : !state.adaptive
            ? 'Previous tactics · Restart this level to face the new AI.'
            : '',
    }
  } catch {
    return { ...blank, warning: 'Save unavailable. New orders will start a fresh record.' }
  }
}
const startLevel = (m: number) => Math.min(levels(m), cleared(m) + 1)
export function Command({
  mission,
  back,
  reduced,
  story,
}: {
  mission: number
  back: () => void
  reduced: boolean
  story?: (m: number) => void
}) {
  const [record, setRecord] = useState(() => read(mission, startLevel(mission)))
  const s = record.state,
    m = s.mission,
    l = s.level
  const [progress, setProgress] = useState(() =>
    Object.fromEntries(battles.map((b) => [b, cleared(b)])),
  )
  const [selected, select] = useState(s.units.find((u) => u.side === 'You')?.at ?? s.home)
  const [confirmOrders, ask] = useState(false)
  const [aim, point] = useState(-1)
  const [dialog, show] = useState<Modal>(s.result ? 'result' : null)
  const [base, setBase] = useState(s.home)
  const nextBattle = battles[battles.indexOf(m) + 1]
  const [looking, view] = useState(m)
  const [audio, sound] = useState(false)
  const [quick, fast] = useState(
    () => reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [zoom, scale] = useState(1)
  const [beats, play] = useState<Beat[]>([])
  const [notice, report] = useState(record.warning)
  const beat = beats[0],
    busy = !!beat
  const scene = beat?.scene ?? s
  const unit = at(s, selected),
    building = site(s, selected)
  const own = unit?.side === 'You' ? unit : undefined
  const target = at(s, aim),
    structure = site(s, aim)
  const moves = useMemo(
    () => (own ? paths(s, own) : new Map<number, { cost: number; path: number[] }>()),
    [s, own],
  )
  const approaches = useMemo(() => tacticalTargets(s, own, moves), [s, own, moves])
  const move = moves.get(aim)
  const main = site(s, base)
  const [lastLog, logged] = useState(false)
  const result = useCallback(() => {
    if (s.result) {
      show('result')
      if (audio) cue(s.result === 'Victory' ? 'victory' : 'defeat')
    }
  }, [s.result, audio])
  useEffect(() => {
    if (!beat) return
    if (audio)
      cue(
        beat.kind === 'hit'
          ? at(scene, beat.from)?.slots.some((k) => k.kind === 6 || k.kind === 7)
            ? 'cannon'
            : 'attack'
          : beat.kind === 'march'
            ? 'move'
            : 'turn',
      )
    const clock = window.setTimeout(() => {
      play((q) => q.slice(1))
      if (beats.length === 1) result()
    }, duration(beat))
    return () => window.clearTimeout(clock)
  }, [beat, audio, scene, result, beats.length])
  function commit(next: Theater, orders: Order[]) {
    setRecord({ state: next, orders, warning: '' })
    show(null)
    point(-1)
    report('')
    logged(false)
    const won = next.result === 'Victory'
    const best = Math.max(progress[next.mission], won ? next.level : 0)
    if (won) setProgress({ ...progress, [next.mission]: best })
    try {
      localStorage.setItem(
        `${key(next.mission)}.${next.level}${next.adaptive ? '.adaptive' : next.regional ? '.regional' : next.wide ? '.wide' : ''}`,
        JSON.stringify(orders),
      )
      if (won) localStorage.setItem(`${key(next.mission)}.cleared`, String(best))
    } catch {
      report('Autosave unavailable. Keep this tab open.')
    }
  }
  function open(n: number, level: number, fresh = false) {
    if (level > progress[n] + 1) return
    const next = read(n, level, fresh)
    if (fresh) commit(next.state, [])
    else {
      setRecord(next)
      report(next.warning)
    }
    view(n)
    select(next.state.units.find((u) => u.side === 'You')?.at ?? next.state.home)
    point(-1)
    setBase(next.state.home)
    scale(1)
    play([])
    show(next.state.result ? 'result' : null)
  }
  function issue(input: Order | Order[]) {
    if (busy || s.result) return
    try {
      const out = resolveOrders(s, Array.isArray(input) ? input : [input], !quick)
      const o = out.orders[out.orders.length - 1]
      if (!o) return
      commit(out.state, [...record.orders, ...out.orders])
      const next = out.state
      if (o.op === 'attack' || o.op === 'siege')
        select(
          next.units.find((t) => t.id === o.id)?.at ??
            next.units.find((t) => t.side === 'You')?.at ??
            next.home,
        )
      else if (o.op === 'move' || o.op === 'deploy') select(o.to)
      else if (o.op === 'assign')
        select(next.units.find((unit) => unit.id === o.id)?.at ?? selected)
      else if (o.op === 'end' || (own && !at(next, selected)))
        select(next.units.find((u) => u.side === 'You')?.at ?? next.home)
      if (!quick && out.beats.length) play(out.beats)
      else {
        if (audio)
          cue(o.op === 'attack' || o.op === 'siege' ? 'attack' : o.op === 'move' ? 'move' : 'turn')
        if (next.result) show('result')
      }
    } catch (err) {
      report(err instanceof Error ? err.message : 'Order unavailable.')
    }
  }
  function choose(n: number, preview = false) {
    if (busy) return
    if (audio) cue('select')
    report('')
    const u = at(s, n),
      b = site(s, n)
    if (s.result) {
      show('result')
      return
    }
    if (own && !confirmOrders && !preview) {
      const from = approaches.get(n)
      if (from !== undefined) {
        issue(tapOrders(s, own, n, from))
        return
      }
      if (moves.has(n)) {
        issue({ op: 'move', id: own.id, to: n })
        return
      }
      if (u?.side === 'Enemy' || (b?.side === 'Enemy' && b.hp > 0)) {
        point(-1)
        report(
          own.fired
            ? 'Already attacked. Choose another legion.'
            : 'Out of reach this turn. Move closer or choose another legion.',
        )
        return
      }
    }
    if (
      own &&
      (moves.has(n) || (!own.fired && [u, b].some((t) => t && forecast(s, own, t) > 0))) &&
      aim !== n
    )
      point(n)
    else {
      select(n)
      point(-1)
    }
  }
  function recruit(b: Structure) {
    setBase(b.at)
    show('recruit')
  }
  const bases = s.structures.filter(
    (b) => b.side === 'You' && b.hp && (isHub(b.kind) || b.kind === 'Dock'),
  )
  const canRaise = building && bases.includes(building)
  const backTo = () => show(s.result ? 'result' : null)
  const phase = beat
    ? beat.side === 'Ally'
      ? 'Allied forces'
      : beat.side === 'Enemy'
        ? 'Enemy forces'
        : beat.kind === 'income'
          ? 'Recovery'
          : 'Your orders'
    : s.result || 'Your turn'
  const controls = (t: Company | Structure) => {
    if (!own) return null
    const hit = forecast(s, own, t)
    if (!hit || own.fired) return null
    const counter = response(s, own, t)
    const soldier = 'slots' in t
    return (
      <button
        key={soldier ? 'force' : 'works'}
        className="cr-strike"
        type="button"
        onClick={() => issue({ op: soldier ? 'attack' : 'siege', id: own.id, to: aim })}
      >
        <Swords />
        <span>
          {soldier ? `Attack ${label(t)}` : `Siege ${t.kind}`} · {hit}
          {soldier && flank(s, own, t) ? ' · Flank +15%' : ''}
          <small>{counter ? `Return fire −${counter} HP` : 'No return fire'}</small>
        </span>
      </button>
    )
  }
  const cityCount = s.targets.filter((n) => site(s, n)?.side === 'You').length
  const officer = unit && generals[unit.general]
  const levy = income(s, 'You')
  const active = s.result && dialog === 'result'
  if (dialog === 'diagram') return <WarTable back={() => show('orders')} defense={s.hold} />
  return (
    <main data-court={actOf(m) + 1} className={`cr-shell${quick ? ' cr-reduced' : ''}`}>
      <div className="cr-head">
        <div className="royal-nameplate">
          <button
            type="button"
            className="cr-round"
            title="Campaign"
            aria-label="Back to campaign"
            onClick={back}
          >
            <Standard /> <ChevronLeft />
          </button>
          <button
            type="button"
            className="cr-heading"
            disabled={busy}
            onClick={() => {
              view(m)
              show('levels')
            }}
          >
            <span>
              <small>
                Act {acts[actOf(m)].roman} · {code(m)}　·　LEVEL {l} / {levels(m)}
              </small>
              <b>{title(m)}</b>
            </span>
            <Layers3 />
          </button>
        </div>
        <button
          type="button"
          className="cr-treasury"
          title="Resources and supply"
          onClick={() => show('reports')}
          disabled={busy}
        >
          <Purse a={s.funds.You} />
        </button>
        <div className="royal-clock">
          <div className="cr-time">
            <Sun />
            <span>
              <b>
                Turn {scene.turn} / {s.limit}
              </b>
              <small aria-live="polite">{phase}</small>
            </span>
          </div>
          <div className="cr-actions">
            <button
              type="button"
              className="cr-round cr-sound"
              aria-label={audio ? 'Mute' : 'Enable sound'}
              onClick={() => {
                if (!audio) cue('select')
                sound(!audio)
              }}
            >
              {audio ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              type="button"
              className="cr-round fl-generals"
              title="Deploy a general"
              aria-label="Deploy a general"
              disabled={busy}
              onClick={() => show('generals')}
            >
              <Crown />
            </button>
            <button
              type="button"
              className="cr-round cr-sound"
              title="Armory"
              aria-label="Armory"
              disabled={busy}
              onClick={() => show('armory')}
            >
              <Swords />
            </button>
            <button
              type="button"
              className="cr-round"
              title="Orders and rules"
              aria-label="Orders and rules"
              disabled={busy}
              onClick={() => show('orders')}
            >
              <BookOpen />
            </button>
          </div>
        </div>
      </div>
      <section className="cr-groundview" aria-label="Tactical map">
        <Landscape
          s={scene}
          selected={selected}
          aim={aim}
          routes={busy || s.result ? new Map() : moves}
          approaches={confirmOrders || busy ? undefined : approaches}
          choose={choose}
          busy={busy}
          beat={beat}
          zoom={zoom}
          setZoom={scale}
          focus={selected}
          still={quick}
        />
        <button
          type="button"
          onClick={() => show('orders')}
          disabled={busy}
          className="cr-objective"
        >
          {s.hold ? <Shield /> : <Flag />}
          <div>
            <small>
              {s.hold ? 'Defensive hold' : actOf(m) === 5 ? 'Secure the route' : 'Offensive siege'}{' '}
              · {chapter(s)}
            </small>
            <strong>
              {goal(s)}
              {!s.hold && s.targets.length > 1 ? `　${cityCount}/${s.targets.length}` : ''}
            </strong>
          </div>
          <ChevronRight />
        </button>
        <button
          type="button"
          aria-label="Battle levels"
          className="cr-ribbon"
          disabled={busy}
          onClick={() => {
            view(m)
            show('levels')
          }}
        >
          {Array.from({ length: levels(m) }, (_, j) => j + 1).map((step) => (
            <i key={step} className={l === step ? 'here' : progress[m] >= step ? 'won' : ''}>
              <b>{progress[m] >= step ? <Check size={12} /> : step}</b>
            </i>
          ))}
        </button>
        {notice && (
          <button className="cr-notice" type="button" onClick={() => report('')}>
            {notice} <X />
          </button>
        )}
      </section>
      <div className="cr-command">
        <div className="royal-unit">
          <button
            type="button"
            className="cr-id"
            disabled={busy}
            onClick={() => show('reports')}
            title="Inspect hex"
          >
            {officer ? (
              <Sprite sheet="court-heroes" id={unit.general} />
            ) : unit ? (
              <Sprite id={unit.slots[0].kind} />
            ) : building ? (
              <Sprite
                sheet="citadels"
                id={[
                  'City',
                  'Town',
                  'Camp',
                  'Fort',
                  'Tower',
                  'Wall',
                  'Mine',
                  'Timber',
                  'Dock',
                ].indexOf(building.kind)}
              />
            ) : (
              <MapIcon />
            )}
            <span>
              <small>
                {location(s, selected)} · {unit?.side ?? building?.side ?? 'Terrain'}
                {officer ? ` · ${officer.role}` : ''}
              </small>
              <b>{unit ? label(unit) : (building?.kind ?? s.terrain[selected])}</b>
              <small>
                {unit
                  ? hp(unit) +
                    ' HP · ' +
                    (unit.fired ? 'Committed' : unit.spent ? 'Moved' : `${speed(unit)} MP`) +
                    ' · R' +
                    range(unit, s)
                  : building
                    ? `${building.hp} / ${building.max} HP`
                    : waterText(s.terrain[selected])}
              </small>
            </span>
          </button>
          <div className="cr-lineup">
            {unit?.slots.map((k, i) => (
              <button
                key={`${i}-${k.kind}`}
                type="button"
                onClick={() => show('reports')}
                title={`${arms[k.kind].name} · ${k.hp} HP · ${k.xp} XP`}
              >
                <Sprite id={k.kind} />
                <i style={{ width: `${k.hp}%` }} />
              </button>
            ))}
          </div>
          <div className="cr-decision">
            {busy ? (
              <span>
                {beat.tactic && `${beat.tactic} · `}
                {beat.value}
              </span>
            ) : aim >= 0 && own ? (
              <>
                {move && (
                  <button
                    className="cr-go"
                    type="button"
                    onClick={() => issue({ op: 'move', id: own.id, to: aim })}
                  >
                    <ArrowRight />
                    <span>
                      {structure && structure.side !== 'You' ? 'Capture' : 'Move to'}{' '}
                      {location(s, aim)}
                      <small>
                        {s.terrain[aim]} · {move.cost} MP
                      </small>
                    </span>
                  </button>
                )}
                {target && controls(target)}
                {structure && controls(structure)}
                <button
                  type="button"
                  className="cr-round"
                  aria-label="Cancel order"
                  onClick={() => point(-1)}
                >
                  <X />
                </button>
              </>
            ) : own && officer ? (
              <button
                className="cr-tactic"
                type="button"
                title={officer.effect}
                onClick={() => issue({ op: 'skill', id: own.id })}
                disabled={!!own.cool || own.fired || s.funds.You.energy < 2}
              >
                <Crown />
                <span>
                  {officer.skill}
                  <small>
                    {own.boost
                      ? 'Active'
                      : own.cool
                        ? `Ready in ${own.cool}`
                        : own.fired
                          ? 'Next turn'
                          : `2 energy · ${officer.effect}`}
                  </small>
                </span>
              </button>
            ) : own && !own.fired ? (
              <button type="button" className="cr-tactic" onClick={() => show('generals')}>
                <Crown />
                <span>
                  Deploy general<small>20 gold · 1 energy</small>
                </span>
              </button>
            ) : (
              <span>
                {building && canRaise
                  ? `Recruit beside this ${building.kind.toLowerCase()}.`
                  : own?.fired
                    ? 'Select a fresh legion.'
                    : own
                      ? 'Choose a blue move or red target.'
                      : building && !building.hp
                        ? 'Move onto the ruins to capture.'
                        : 'Select a blue legion to issue orders.'}
              </span>
            )}
          </div>
        </div>
        <div className="cr-execute">
          {busy ? (
            <button
              type="button"
              className="primary"
              onClick={() => {
                play([])
                result()
              }}
            >
              <SkipForward />
              Skip
            </button>
          ) : s.result ? (
            <button type="button" className="primary" onClick={() => show('result')}>
              {s.result}
            </button>
          ) : (
            <>
              <button
                type="button"
                className="secondary"
                onClick={() => (canRaise ? recruit(building) : show('bases'))}
              >
                <Plus />
                Recruit
              </button>
              <button type="button" className="primary" onClick={() => issue({ op: 'end' })}>
                End turn <ArrowRight />
              </button>
            </>
          )}
        </div>
      </div>
      {dialog === 'generals' && (
        <Dialog title="Commanders" onClose={backTo}>
          <Banners s={s} hex={selected} order={issue} />
        </Dialog>
      )}
      {dialog === 'recruit' && main && (
        <Dialog title="Recruitment" onClose={backTo}>
          <Muster s={s} b={main} deploy={issue} />
        </Dialog>
      )}
      {dialog === 'bases' && (
        <Dialog title="Choose a base" onClose={backTo}>
          <div className="cr-kicker">Production</div>
          <h2>Choose a base</h2>
          <p>
            Raise troops at your city or launch ships at the dock. Occupy camps and towns to open
            more bases.
          </p>
          {bases.map((b) => (
            <button type="button" key={b.at} className="cr-choice" onClick={() => recruit(b)}>
              {b.kind === 'City' ? <Castle /> : <Tent />}
              {b.kind} · {location(s, b.at)}
              <small>
                {b.kind === 'Dock'
                  ? 'Warships'
                  : s.adaptive && b.kind === 'Camp'
                    ? 'Infantry discount'
                    : s.adaptive && b.kind === 'Town'
                      ? 'Timber discount'
                      : 'Land companies'}
              </small>
              <ArrowRight />
            </button>
          ))}
        </Dialog>
      )}
      {dialog === 'levels' && (
        <Dialog title="Battle levels" onClose={backTo}>
          <div className="cr-select">
            <div className="cr-kicker">
              <Layers3 />
              Campaign · {battles.length} battlefields ·{' '}
              {battles.reduce((total, id) => total + levels(id), 0)} levels
            </div>
            <div className="fl-acts">
              {acts.map((a, i) => (
                <button
                  key={a.roman}
                  type="button"
                  aria-pressed={actOf(looking) === i}
                  onClick={() => view(a.ids[0])}
                >
                  Act {a.roman}
                  <small>{a.title}</small>
                  <span className="act-tally">
                    {a.ids.filter((id) => progress[id] === levels(id)).length}/{a.ids.length}
                  </span>
                </button>
              ))}
            </div>
            {actOf(looking) === 5 ? (
              <div className="field-banner frontier-banner" style={landscapeStyle(looking)}>
                <h2>{title(looking)}</h2>
              </div>
            ) : actOf(looking) < 4 ? (
              <div
                className="field-banner"
                style={provinceStyle(
                  actOf(looking),
                  'linear-gradient(90deg,#0d1417d9,transparent)',
                )}
              >
                <h2>{title(looking)}</h2>
              </div>
            ) : (
              <h2>{title(looking)}</h2>
            )}
            <p>{missions[looking][3]}</p>
            <Dispatch mission={looking} />
            <div className="cr-picker">
              <div className="cr-list">
                {acts[actOf(looking)].ids.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={looking === id}
                    onClick={() => view(id)}
                  >
                    <small>{code(id)}</small>
                    {missions[id][2]}
                    <span>
                      {progress[id]}/{levels(id)}
                    </span>
                  </button>
                ))}
              </div>
              <div className="cr-stages">
                {Array.from({ length: levels(looking) }, (_, i) => {
                  const level = i + 1,
                    field = makeField(looking, level),
                    lock = progress[looking] < i
                  return (
                    <button
                      key={level}
                      type="button"
                      disabled={lock}
                      aria-pressed={looking === m && level === l}
                      onClick={() => open(looking, level)}
                    >
                      <b>{level}</b>
                      <span>
                        {chapter(field)}
                        <small>
                          {field.hold ? 'Hold' : actOf(looking) === 5 ? 'Secure' : 'Siege'} ·{' '}
                          {field.width} × {field.height} · {field.limit} turns ·{' '}
                          {conditions(looking, level).split(' · ')[0]}
                        </small>
                      </span>
                      {lock ? <Lock /> : progress[looking] >= level ? <Check /> : <ArrowRight />}
                    </button>
                  )
                })}
              </div>
            </div>
            <p>
              Each battle has its own level progress. Your story save, rewards and campaign choices
              stay separate.
            </p>
          </div>
        </Dialog>
      )}
      {dialog === 'restart' && (
        <Dialog title="Restart level" onClose={backTo}>
          <h2>Restart this level?</h2>
          <p>
            This replaces your current orders for {code(m)}, level {l}. Completed levels stay
            unlocked.
          </p>
          <button type="button" className="primary" onClick={() => open(m, l, true)}>
            Confirm restart
          </button>
        </Dialog>
      )}
      {dialog === 'orders' && (
        <Dialog title="Field orders" onClose={backTo}>
          <div className="cr-kicker">
            {code(m)} · {missions[m][2]} · {missions[m][0]}
          </div>
          <h2>{goal(s)}</h2>
          <p>{missions[m][3]}</p>
          <p>
            {fieldType(m)} · {s.width} × {s.height} hexes.{' '}
            {s.wide ? conditions(m, l) : 'Classic ranges.'}
          </p>
          <Dispatch mission={m} />
          <p>
            {s.hold
              ? 'Keep your city and at least one legion alive. Destroy the last wave or survive the final enemy turn.'
              : 'Occupy marked sites with land troops. Breach hostile defenses first. Neutral sites and mines can be taken directly.'}
            {hunt(s) ? ' You can also rout the enemy general.' : ''}
            {wave(s) && s.turn <= waveTurn(s)
              ? s.adaptive && !reservesReady(s)
                ? ' Enemy reserves cut off.'
                : ` Enemy reserves arrive on turn ${waveTurn(s)}.`
              : ''}
            {reserve(s) > 0 &&
              ` Treasury: ${s.funds.You.gold} / 125 gold. Keep both sites until you have enough.`}
          </p>
          {s.adaptive && (
            <aside className="intel-note">
              <div className="cr-kicker">
                <Shield />
                Scouts’ report
              </div>
              <p>{doctrine(m)}</p>
              <p>
                For +15% melee damage, attack beside an enemy with another friendly legion on a
                different side of that enemy, two hexes from you. Both armies can flank.
              </p>
              {wave(s) && s.turn <= waveTurn(s) && (
                <p>
                  Breach the enemy city at {location(s, s.target)} before their reserves arrive to
                  stop the wave.
                </p>
              )}
            </aside>
          )}

          <p>
            Choose a blue legion. Tap a marked enemy or building to approach and attack. A blue dot
            moves the legion immediately. If a garrison protects a building, the troops are targeted
            first. Hold Shift and click to preview a single step or choose a layer in range.
          </p>
          <label className="confirm-orders">
            <input
              type="checkbox"
              checked={confirmOrders}
              onChange={(e) => {
                ask(e.target.checked)
                point(-1)
              }}
            />
            Confirm each move and attack
          </label>
          <div className="cr-menu">
            <button type="button" onClick={() => show('generals')}>
              <Crown />
              Deploy a general
            </button>
            <button type="button" onClick={() => show('diagram')}>
              <BookOpen />
              Battle rules
            </button>
            <button type="button" onClick={() => show('armory')}>
              <Swords />
              Armory
            </button>
            <button type="button" onClick={() => show('reports')}>
              <ScrollText />
              Field log
            </button>
            <button type="button" onClick={() => show('levels')}>
              <Layers3 />
              Levels
            </button>
            <button
              type="button"
              onClick={() => {
                if (!audio) cue('select')
                sound(!audio)
              }}
            >
              {audio ? <Volume2 /> : <VolumeX />}Sound {audio ? 'on' : 'off'}
            </button>
            <button type="button" onClick={() => fast(!quick)}>
              <SkipForward />
              {quick ? 'Instant turns' : 'Full motion'}
            </button>
            <button type="button" onClick={() => show('restart')}>
              <RotateCcw />
              Restart
            </button>
            <button type="button" onClick={back}>
              <ChevronLeft />
              Campaign
            </button>
          </div>
        </Dialog>
      )}
      {dialog === 'armory' && (
        <Dialog title="Painted Armory" onClose={backTo}>
          <Gallery back={backTo} />
        </Dialog>
      )}
      {dialog === 'reports' && (
        <Dialog title="Field report" onClose={backTo}>
          <div className="cr-kicker">
            <ScrollText />
            Field report · {location(s, selected)}
          </div>
          <h2>
            {s.terrain[selected]}
            {building ? ` · ${building.kind}` : ''}
          </h2>
          <p>
            {waterText(s.terrain[selected])}{' '}
            {building &&
              building.side +
                ' · ' +
                building.hp +
                ' / ' +
                building.max +
                ' HP. ' +
                siteText(building)}
          </p>
          {unit && (
            <>
              <p>
                Range {range(unit, s)} · {s.wide ? conditions(m, l) : 'Classic'}
              </p>
              <Inspection u={unit} />
            </>
          )}
          <div className="cr-kicker">Next turn</div>
          <Purse a={levy} />
          <p>
            City, town or camp within one hex restores 12 HP per company. Income comes from mines,
            logging and settlements. Energy caps at 14.
          </p>
          <button type="button" className="cr-choice" onClick={() => logged(!lastLog)}>
            <CopyCheck />
            {lastLog ? 'Close' : 'Show'} recent orders
          </button>
          {lastLog && s.log.map((v, i) => <small key={i + v}>{v}</small>)}
        </Dialog>
      )}
      {active && (
        <Dialog title={s.result} onClose={back}>
          <div className="cr-kicker">
            {code(m)} · Level {l} · Turn {s.turn}
          </div>
          <h2>{s.result}</h2>
          <p>{s.reason}</p>
          {s.result === 'Victory' && l < levels(m) && (
            <button type="button" className="primary" onClick={() => open(m, l + 1)}>
              Next level · {l + 1}
              <ArrowRight />
            </button>
          )}
          {s.result === 'Victory' && l === levels(m) && (
            <>
              <p>
                All {l} levels secured. {missions[m][2]} is complete.
              </p>
              {actOf(m) === 5 && (
                <p>
                  {acts[5].ids.every((id) => progress[id] === levels(id))
                    ? 'Act VI complete. The carriers have crossed, the garrisons have provisions and the royal seal has reached the court.'
                    : `Act VI · ${acts[5].ids.filter((id) => progress[id] === levels(id)).length}/7 battles complete`}
                </p>
              )}
              {nextBattle && (
                <button
                  type="button"
                  className="cr-choice"
                  onClick={() =>
                    open(nextBattle, Math.min(progress[nextBattle] + 1, levels(nextBattle)))
                  }
                >
                  Next battle · {code(nextBattle)} · {title(nextBattle)}
                  <ArrowRight />
                </button>
              )}
              {story && !extra[m] && (
                <button type="button" className="primary" onClick={() => story(m)}>
                  Story objective
                  <ArrowRight />
                </button>
              )}
            </>
          )}
          <button type="button" className="cr-choice" onClick={() => open(m, l, true)}>
            <RotateCcw />
            {s.result === 'Victory' ? 'Replay level' : 'Try again'}
          </button>
          <button type="button" className="cr-choice" onClick={() => show('levels')}>
            <Layers3 />
            Battle levels
          </button>
          <button type="button" className="cr-choice" onClick={back}>
            <ChevronLeft />
            Campaign
          </button>
        </Dialog>
      )}
    </main>
  )
}
function siteText(b: Structure) {
  if (!b.hp) return 'Move a land legion here to rebuild and take control.'
  if (radius(b.kind))
    return `Defensive fire reaches ${radius(b.kind)} hexes. Adjacent movement stops.`
  if (b.kind === 'Wall') return 'Break through or ride around the wall.'
  if (b.kind === 'Mine') return 'Produces 25 gold per turn.'
  if (b.kind === 'Timber') return 'Produces 15 wood per turn.'
  return b.kind === 'Dock' ? 'Build warships here.' : 'Recovers and recruits land companies.'
}
function waterText(g: string) {
  switch (g) {
    case 'Mountain':
      return 'Impassable.'
    case 'Sea':
    case 'River':
      return 'Ships only.'
    case 'Forest':
      return '2 MP · 13% cover.'
    case 'Hill':
      return '2 MP · 22% cover.'
    case 'Bridge':
      return 'Land and ships cross here.'
    default:
      return '1 MP · Open ground.'
  }
}
function Inspection({ u }: { u: Company }) {
  const general = generals[u.general]
  return (
    <>
      <h3>
        {label(u)} · {hp(u)} HP
      </h3>
      {general && (
        <p>
          {general.trait}. {general.skill} · {general.effect}.
        </p>
      )}
      {u.slots.map((k, i) => (
        <div className="cr-row" key={`${k.kind}-${i}`}>
          <Sprite id={k.kind} />
          {arms[k.kind].name}
          <small>
            {k.hp} HP · {k.xp} XP · +{rank(k.xp) * 10}% power
          </small>
        </div>
      ))}
    </>
  )
}
