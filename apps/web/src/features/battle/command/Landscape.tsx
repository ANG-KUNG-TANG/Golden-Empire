import { useArmy, useFieldAnimation } from '../living/Army'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type CSSProperties,
} from 'react'
import { Minus, Plus, Scan, Crosshair, Flag, Crown } from 'lucide-react'
import { paint, landscapeStyle, regimentId, regiment } from '../terrainArt'
import { Watercourse } from './Watercourse'
import {
  type Theater,
  type Company,
  type Structure,
  arms,
  sites,
  site,
  location,
  at,
  water,
} from './theater'
import { cell, dims, xy, Effects, useManeuver, Damage } from './Motion'
import { fieldType, artRegion } from './chronicle'
import { type Beat, hp, label, forecast } from './orders'

export function CommanderPortrait({ s, u }: { s: Theater; u: Company }) {
  if ('dynasty' in s && s.dynasty && u.id === s.commander)
    return (
      <span
        aria-hidden="true"
        className="order-sprite captains"
        style={{
          backgroundImage: paint('dynasties'),
          backgroundSize: '640% auto',
          backgroundPosition:
            (s.dynasty as { id: string }).id[0] === 'A' ? '31.5% 18%' : '87.5% 18%',
          borderRadius: '50%',
        }}
      />
    )
  if ('story' in s && s.story && u.id === s.commander) {
    const heir = s.story === 28
    return (
      <span
        aria-hidden="true"
        className="order-sprite captains"
        style={{
          backgroundImage: paint('legacy'),
          backgroundPosition: heir ? '98% 4%' : '81% 27%',
          backgroundSize: heir ? '818% auto' : '630% auto',
          borderRadius: '50%',
        }}
      />
    )
  }
  return <Sprite id={u.general} sheet="captains" />
}
export function Sprite({
  sheet = 'companies',
  id,
  className = '',
}: {
  sheet?:
    | 'companies'
    | 'landforms'
    | 'captains'
    | 'citadels'
    | 'legends'
    | 'region-pieces'
    | 'regalia'
    | 'court-heroes'
  id: number
  className?: string
}) {
  if (sheet === 'companies')
    return (
      <span
        aria-hidden="true"
        className={`order-sprite companies vanguard ${className}`}
        style={regiment(regimentId(id))}
      />
    )
  const cols = sheet === 'region-pieces' ? 4 : sheet === 'landforms' || sheet === 'regalia' ? 2 : 3,
    rows = sheet === 'captains' || sheet === 'legends' || sheet === 'court-heroes' ? 2 : cols
  return (
    <span
      aria-hidden="true"
      className={`order-sprite ${sheet} ${className}`}
      style={{
        backgroundImage: paint(sheet),
        backgroundPosition:
          ((id % cols) * 100) / (cols - 1) +
          '% ' +
          (Math.floor(id / cols) * 100) / (rows - 1) +
          '%',
        backgroundSize: `${cols * 100}% ${rows * 100}%`,
      }}
    />
  )
}
const polygon = '0,-48.67 50,-24.33 50,24.33 0,48.67 -50,24.33 -50,-24.33'
function Lands({ s, route }: { s: Theater; route: number[] }) {
  const [w, h] = dims(s)
  return (
    <svg
      className="cr-terrain"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <filter id="vermilion" colorInterpolationFilters="sRGB">
          <feColorMatrix values="0 0 1 0 .16 0 .66 0 0 0 .54 0 0 0 0 -4 -4 8 0 0" result="red" />
          <feComposite in="red" in2="SourceGraphic" operator="in" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode />
          </feMerge>
        </filter>
      </defs>
      <g fill="none" stroke="#fff3ac" strokeWidth="1.65" opacity=".29">
        {s.terrain.map((_, n) => {
          const { x, y } = cell(s, n)
          return <polygon key={String(n)} points={polygon} transform={`translate(${x} ${y})`} />
        })}
      </g>
      {'roads' in s &&
        s.structures
          .filter((b) => b.kind === 'Wall')
          .map((b) => {
            const p = cell(s, b.at)
            const d = b.hp
              ? 'M-50,-24 L0,-48 L50,-24 L50,24'
              : 'M-50,-24 L0,-48 L50,-24 L50,24 L0,48 L-50,24 Z'
            return (
              <g className="barrier-outline" key={b.at} transform={`translate(${p.x} ${p.y})`}>
                <path d={d} fill="none" stroke="#392616" strokeWidth="12" />
                <path
                  d={d}
                  stroke={b.hp ? (b.max === 30 ? '#d29850' : '#ead7af') : '#f8bf54'}
                  strokeWidth="8"
                  strokeDasharray={b.hp ? '10 3' : '6 8'}
                  fill="none"
                />
              </g>
            )
          })}
      {s.wide &&
        !('roads' in s) &&
        s.structures.map((v) => {
          if (v.kind !== 'Wall' || !v.hp) return null
          const p = cell(s, v.at)
          const next = site(s, v.at + s.width)
          if (!next?.hp || next.kind !== 'Wall') return null
          const q = cell(s, next.at)
          return (
            <g key={String(v.at)}>
              <path d={`M${p.x} ${p.y} L${q.x} ${q.y}`} stroke="#4d3d28" strokeWidth="25" />
              <path
                d={`M${p.x} ${p.y - 11} L${q.x} ${q.y - 11}`}
                stroke="#ae9561"
                strokeWidth="20"
              />
              <path
                d={`M${p.x} ${p.y - 18} L${q.x} ${q.y - 18}`}
                stroke="#f0d9a0"
                strokeDasharray="9 3"
                strokeWidth="12"
              />
            </g>
          )
        })}
      {route.length > 1 && (
        <polyline
          fill="none"
          points={route
            .map((n) => {
              const p = cell(s, n)
              return `${p.x},${p.y}`
            })
            .join(' ')}
          stroke="#fff8a1"
          strokeDasharray="8 6"
          strokeWidth="5"
        />
      )}
    </svg>
  )
}
function Building({ s, b, shared }: { s: Theater; b: Structure; shared: boolean }) {
  const size =
    b.kind === 'City' ? 1.28 : b.kind === 'Town' ? 1.05 : b.kind === 'Tower' ? 0.88 : 0.85
  const objective = (s.targets.includes(b.at) && !s.hold) || (b.at === s.home && s.hold)
  return (
    <div
      className={
        'cr-site ' +
        b.kind +
        ' ' +
        b.side +
        (shared ? ' shared' : '') +
        (!b.hp ? ' broken' : '') +
        (objective ? ' objective' : '')
      }
      style={{ '--size': size } as CSSProperties}
    >
      {b.kind === 'City' && artRegion(s.mission) < 4 ? (
        <Sprite sheet="region-pieces" id={artRegion(s.mission) * 4 + 3} />
      ) : (
        <Sprite sheet="citadels" id={sites.indexOf(b.kind)} />
      )}
      <Damage s={s} n={b.at} />
      <span className="cr-pennant">
        <Flag fill="currentColor" />
      </span>
      <span className="cr-caption">
        {objective && <Crosshair />}
        {!b.hp ? (b.kind === 'Wall' ? 'Rubble' : 'Ruins') : 'name' in b ? String(b.name) : b.kind}
        {b.hp > 0 && <i style={{ width: `${(100 * b.hp) / b.max}%` }} />}
        {b.hp > 0 && b.hp < b.max && ` ${b.hp}`}
      </span>
    </div>
  )
}
function Formation({ u, s, beat }: { u: Company; s: Theater; beat?: Beat }) {
  const ref = useManeuver(u, s, beat)
  const kinds = u.slots.map((t) => t.kind)
  const signature = kinds.find((k) => [7, 4, 6, 3].includes(k)) ?? kinds[0]
  const cart = 'cart' in u && !!u.cart
  const heavy = cart || [7, 4, 6, 3].includes(signature)
  // Show large war mounts and ships, or three staggered individual soldiers.
  // The command bar retains a slot-by-slot breakdown for mixed formations.
  const line = heavy ? [signature] : [kinds[1] ?? signature, kinds[2] ?? signature, signature]
  const move = beat?.kind === 'march' && beat.from === u.at
  const garrison = !!site(s, u.at)
  return (
    <div
      ref={ref}
      data-company={u.id}
      className={`cr-troop ${u.side}${u.fired ? ' spent' : ''}${garrison ? ' garrison' : ''}${move ? ' moving' : ''}`}
    >
      <i className="cr-ground" />
      <div className="cr-figures">
        {line.map((kind, i) => {
          const id = cart ? 9 : regimentId(kind, u.general >= 0 && (heavy || i === 2))
          const size = heavy ? (kind === 7 ? 113 : 100) : i === 2 ? (u.general >= 0 ? 81 : 72) : 57
          const x = (heavy ? 50 : [28, 72, 50][i]) - size / 2
          const bottom = heavy ? (kind === 7 || kind === 6 ? 12 : 19) : i === 2 ? 18 : 31
          return (
            <div
              key={String(i)}
              className="fl-file"
              style={{
                left: `${x}%`,
                bottom: `${bottom}%`,
                width: `${size}%`,
                animationDelay: `${-i * 61}ms`,
              }}
            >
              <span
                aria-hidden="true"
                className="order-sprite regalia vanguard"
                data-piece={id}
                style={regiment(id)}
              />
            </div>
          )
        })}
      </div>
      {u.general >= 0 && (
        <div className="fl-bust">
          {u.side === 'Enemy' ? <Flag fill="currentColor" /> : <CommanderPortrait u={u} s={s} />}
          {u.side !== 'Enemy' && <Crown />}
        </div>
      )}
      <span className="cr-strength">
        <b>{hp(u)}</b>
        <i style={{ width: `${hp(u) / u.slots.length}%` }} />
      </span>
    </div>
  )
}
export function Landscape({
  s,
  selected,
  aim,
  routes,
  overlay,
  hover,
  approaches,
  choose,
  beat,
  busy,
  zoom,
  setZoom,
  focus,
  still,
}: {
  s: Theater
  selected: number
  aim: number
  routes: Map<number, { path: number[]; cost: number }>
  overlay?: (n: number) => ReactNode
  hover?: (n: number) => void
  approaches?: Map<number, number>
  choose: (n: number, preview: boolean) => void
  beat?: Beat
  busy: boolean
  zoom: number
  setZoom: (v: number) => void
  still: boolean
  focus: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [frame, resize] = useState([1100, 550])
  const [width, height] = dims(s)
  const full = frame[0] > 740 && frame[1] > 530
  const top = full ? Math.round(Math.min(158, Math.max(104, frame[1] * 0.14))) : 38
  const bottom = full ? Math.round(Math.min(124, Math.max(87, frame[1] * 0.115))) : 19
  const free = Math.max(1, frame[1] - top - bottom)
  const scale = Math.max(full ? 0.55 : 0.82, Math.min(frame[0] / width, free / height)) * zoom
  const pxw = Math.max(width * scale, frame[0]),
    pxh = Math.max(height * scale, free)
  const sx = pxw / width,
    sy = pxh / height
  const army = useArmy()
  useFieldAnimation({ studio: army.studio, s, beat, selected, pxw, pxh, still })
  const own = at(s, selected)
  const route = routes.get(aim)?.path ?? []
  const drag = useRef({ x: 0, y: 0, left: 0, top: 0, held: false, dragged: false })
  useLayoutEffect(() => {
    const box = ref.current
    if (!box) return
    const obs = new ResizeObserver(() => resize([box.clientWidth, box.clientHeight]))
    obs.observe(box)
    return () => obs.disconnect()
  }, [])
  // Start a wide chapter on the player's formation, including on phones.
  // Keep manual panning intact throughout the turn.
  const opened = useRef('')
  useLayoutEffect(() => {
    const el = ref.current
    const key = `${s.mission}/${s.level}/${s.width}/${frame[0]}/${frame[1]}`
    if (!el || !overlay || s.width < 17 || opened.current === key || el.clientWidth !== frame[0])
      return
    opened.current = key
    const p = cell(s, s.units.find((u) => u.id === s.commander)?.at ?? s.home)
    el.scrollTo({
      left: p.x * sx - frame[0] * 0.45,
      top: top + p.y * sy + parseFloat(getComputedStyle(el).paddingTop) - frame[1] * 0.52,
      behavior: 'instant',
    })
  }, [frame, s, sx, sy, top, overlay])
  const focusAt = beat?.to ?? focus
  useEffect(() => {
    if (focusAt < 0) return
    const p = cell(s, focusAt)
    const x = (p.x * pxw) / width,
      y = (p.y * pxh) / height
    const el = ref.current
    if (!el) return
    if (
      !beat ||
      x - el.scrollLeft < 40 ||
      x - el.scrollLeft > frame[0] - 40 ||
      y + top - el.scrollTop > frame[1] - bottom - 35 ||
      y - el.scrollTop < 20
    ) {
      // Keep both sides of the clash visible when following a zoomed battle.
      const a = beat ? cell(s, beat.from) : p
      const dx = x - (a.x * pxw) / width,
        dy = y - (a.y * pxh) / height
      const midX = beat && Math.abs(dx) < frame[0] - 140 ? x - dx / 2 : x
      const midY = beat && Math.abs(dy) < frame[1] - top - bottom - 70 ? y - dy / 2 : y
      el.scrollTo({
        left: midX - frame[0] / 2,
        top: top + midY - frame[1] / 2,
        behavior: 'instant',
      })
    }
  }, [frame, pxw, pxh, focusAt, s, width, height, beat, top, bottom])
  const idFor = (u: Company) =>
    'name' in u
      ? `${u.side} ${u.name} ${hp(u)} HP`
      : u.side +
        ' ' +
        label(u) +
        ' ' +
        u.slots.map((k) => arms[k.kind].name).join(' ') +
        ' ' +
        hp(u) +
        ' HP'
  return (
    <>
      <div
        ref={ref}
        className="cr-scroll"
        onPointerDown={(e) => {
          const el = e.currentTarget
          drag.current = {
            x: e.clientX,
            y: e.clientY,
            left: el.scrollLeft,
            top: el.scrollTop,
            held: e.pointerType === 'mouse',
            dragged: false,
          }
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d.held || !e.buttons) return
          const dx = d.x - e.clientX,
            dy = d.y - e.clientY
          if (Math.abs(dx) + Math.abs(dy) < 7) return
          e.currentTarget.setPointerCapture(e.pointerId)
          d.dragged = true
          e.currentTarget.scrollTo(d.left + dx, d.top + dy)
        }}
        onPointerUp={() => {
          drag.current.held = false
        }}
        onPointerCancel={() => {
          drag.current.held = false
        }}
      >
        <div
          className="royal-panorama"
          style={{
            ...landscapeStyle(s.mission),
            width: pxw,
            height: pxh + top + bottom,
            paddingTop: top,
          }}
        >
          <Watercourse s={s} above={top / sy} below={bottom / sy} />
          <div
            className="cr-map"
            data-region={fieldType(s.mission)}
            style={
              {
                width: pxw,
                height: pxh,
                '--hx': `${sx * 100}px`,
                '--hy': `${sy * 97.333}px`,
                '--tile': `${Math.min(sx * 1.03, sy * 1.22) * 100}px`,
              } as CSSProperties
            }
          >
            <Lands s={s} route={route} />
            <canvas
              ref={army.ref}
              data-active={!!army.studio}
              className="battle-army"
              data-action={beat?.kind ?? 'idle'}
            />
            {s.terrain.map((g, n) => {
              const u = at(s, n),
                b = site(s, n),
                p = xy(s, n)
              const direct = overlay
                ? approaches?.get(n) === selected
                : own?.side === 'You' &&
                  !own.fired &&
                  [u, b].some((t) => t && forecast(s, own, t) > 0)
              const from = overlay && routes.has(n) ? undefined : approaches?.get(n)
              const step = routes.has(n)
              const attack = !step && (direct || from !== undefined)
              const action =
                from === undefined
                  ? ''
                  : from === selected
                    ? ' · Attack'
                    : ` · Move to ${location(s, from)} and attack`
              const name =
                location(s, n) +
                ' · ' +
                g +
                (b ? ` · ${b.side} ${'name' in b ? b.name : b.kind} ${b.hp} HP` : '') +
                (u ? ` · ${idFor(u)}` : '')
              return (
                <div
                  key={location(s, n)}
                  className="cr-cell"
                  style={p}
                  data-variant={(n * 19 + s.mission) % 5}
                >
                  {['Mountain', 'Hill', 'Forest', 'Bridge'].includes(g) && (
                    <div
                      className={`cr-land ${g}${overlay && g === 'Bridge' && n < s.width ? ' rd-ford' : ''}${u ? ' occupied' : ''}`}
                    >
                      {artRegion(s.mission) < 4 && g !== 'Bridge' ? (
                        <Sprite
                          sheet="region-pieces"
                          id={
                            artRegion(s.mission) * 4 + (g === 'Mountain' ? 0 : g === 'Hill' ? 2 : 1)
                          }
                        />
                      ) : (
                        <Sprite
                          sheet="landforms"
                          id={g === 'Mountain' ? 0 : g === 'Hill' ? 2 : g === 'Bridge' ? 3 : 1}
                        />
                      )}
                    </div>
                  )}
                  {overlay?.(n)}
                  {step && <div className="cr-area" />}
                  {b && <Building s={s} b={b} shared={!!u} />}
                  {u && <Formation s={s} u={u} beat={army.studio ? undefined : beat} />}
                  {step && !b && !u && <i className="cr-dot" />}
                  {(attack || n === aim || n === selected) && (
                    <div
                      className={`cr-halo ${n === selected ? 'chosen' : attack ? 'attack' : 'destination'}`}
                    >
                      {attack && <Crosshair />}
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={name + action}
                    title={name + action}
                    data-strike={from === undefined ? undefined : direct ? 'attack' : 'approach'}
                    onPointerEnter={() => hover?.(n)}
                    onPointerLeave={() => hover?.(-1)}
                    onFocus={() => hover?.(n)}
                    data-hex={location(s, n)}
                    aria-pressed={n === selected}
                    onClick={(e) => {
                      if (!e.detail || !drag.current.dragged) choose(n, e.shiftKey)
                    }}
                  />
                </div>
              )
            })}
            {beat && (
              <Effects
                animated={!!army.studio}
                key={`${beat.kind}-${beat.from}-${beat.to}-${beat.value}`}
                s={s}
                beat={beat}
              />
            )}
          </div>
        </div>
      </div>
      <div className="cr-zoom">
        {army.button}
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom <= 0.5}
          onClick={() => setZoom(zoom - (zoom > 1.5 ? 0.5 : 0.25))}
        >
          <Minus />
        </button>
        <button
          type="button"
          aria-label="Center selection"
          onClick={() => {
            setZoom(1)
            const p = cell(s, selected < 0 ? Math.floor(s.terrain.length / 2) : selected)
            ref.current?.scrollTo(
              (p.x * pxw) / width - frame[0] / 2,
              top + (p.y * pxh) / height - frame[1] / 2,
            )
          }}
        >
          <Scan />
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={zoom >= 3.5}
          onClick={() => setZoom(Math.min(3.5, zoom + (zoom >= 1.5 ? 0.5 : 0.25)))}
        >
          <Plus />
        </button>
      </div>
      {(pxw > frame[0] + 10 || pxh > frame[1] + 10) && (
        <div className="cr-mini">
          {s.terrain.map((g, i) => {
            const b = site(s, i),
              u = at(s, i)
            return (
              <button
                key={location(s, i)}
                type="button"
                aria-label={`View ${location(s, i)}`}
                className={u?.side ?? b?.side ?? (water(g) ? 'River' : '')}
                style={{ ...xy(s, i), width: `${100 / s.width}%`, height: `${100 / s.height}%` }}
                onClick={() => {
                  const p = cell(s, i)
                  ref.current?.scrollTo(
                    (p.x * pxw) / width - frame[0] / 2,
                    top + (p.y * pxh) / height - frame[1] / 2,
                  )
                }}
              />
            )
          })}
        </div>
      )}
    </>
  )
}
