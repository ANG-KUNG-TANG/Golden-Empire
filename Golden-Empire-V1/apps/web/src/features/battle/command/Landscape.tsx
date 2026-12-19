import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Minus, Plus, Scan, Crosshair, Flag, CornerDownLeft, Crown } from 'lucide-react'
import { asset } from '../../../catalog'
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
import { type Beat, hp, label, forecast } from './orders'

export function Sprite({
  sheet = 'companies',
  id,
  className = '',
}: {
  sheet?: 'companies' | 'landforms' | 'captains' | 'citadels'
  id: number
  className?: string
}) {
  const cols = sheet === 'landforms' ? 2 : 3,
    rows = sheet === 'captains' ? 2 : cols
  return (
    <span
      aria-hidden="true"
      className={`order-sprite ${sheet} ${className}`}
      style={{
        backgroundImage: `url(${asset(sheet).url})`,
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
const cell = (s: Theater, i: number) => {
  const y = Math.floor(i / s.width)
  return { x: 80 + (i % s.width) * 100 + (y % 2) * 50, y: 112 + y * 73 }
}
export const dims = (s: Theater) => [s.width * 100 + 110, s.height * 73 + 115]
const xy = (s: Theater, i: number) => {
  const { x, y } = cell(s, i),
    [w, h] = dims(s)
  return { left: `${(100 * x) / w}%`, top: `${(100 * y) / h}%` }
}
const polygon = '0,-48 50,-24 50,24 0,48 -50,24 -50,-24'
function Lands({ s, route }: { s: Theater; route: number[] }) {
  const [w, h] = dims(s)
  const river = s.river.map((c, i) => cell(s, c + i * s.width))
  const channel = river
    .map((p, i) => {
      const q = river[i + 1] ?? { x: p.x + 25, y: h + 130 }
      return `Q${p.x} ${p.y} ${(p.x + q.x) / 2} ${(p.y + q.y) / 2}`
    })
    .join(' ')
  const waterpath = `M${river[0].x - 44} -80 ${channel} v120`
  const dy = cell(s, s.home).y
  const dock = s.structures.find((b) => b.kind === 'Dock') as Structure
  const port = cell(s, dock.at)
  const village = cell(s, (s.structures.find((b) => b.kind === 'Town') as Structure).at)
  const road =
    'M0 ' +
    (dy - 14) +
    ' Q' +
    w / 5 +
    ' ' +
    (dy + 30) +
    ' ' +
    w / 2 +
    ' ' +
    dy +
    ' T' +
    w +
    ' ' +
    dy +
    ' M ' +
    port.x +
    ' ' +
    port.y +
    ' Q' +
    w / 5 +
    ' ' +
    (dy + 10) +
    ' ' +
    w / 10 +
    ' ' +
    (dy - 13) +
    ' M ' +
    village.x +
    ' ' +
    village.y +
    ' Q' +
    w * 0.85 +
    ' ' +
    (dy + 110) +
    ' ' +
    w * 0.89 +
    ' ' +
    dy
  const sea = s.terrain.at(-1) === 'Sea'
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
        <linearGradient id="cr-water" x1="0" y1="0" x2="0.7" y2="1">
          <stop stopColor="#235d73" />
          <stop offset=".42" stopColor="#20939b" />
          <stop offset="1" stopColor="#093c5c" />
        </linearGradient>
        <pattern id="cr-ripples" width="89" height="43" patternUnits="userSpaceOnUse">
          <path
            d="M2 4q12 -4 29 0t28 0 M47 15q8 -3 21 -1m-42 7h14m6 10q12 -2 17 0 M0 37h11"
            fill="none"
            stroke="#e0fddc"
            strokeWidth="1.5"
            opacity=".42"
          />
        </pattern>
        <filter id="cr-bank" x="-80%" y="-20%" width="260%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" result="noise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="10"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
      <path d={road} stroke="#835225" opacity=".28" strokeWidth="17" fill="none" />
      <path
        d={road}
        stroke="#f5d499"
        opacity=".6"
        strokeWidth="11"
        fill="none"
        strokeDasharray="18 1 4 1"
      />
      <g fill="none" strokeLinecap="round" filter="url(#cr-bank)">
        {[
          '#3a461c',
          '#7b8050',
          '#dfbe7b',
          '#ecedbd',
          '#62c8be',
          'url(#cr-water)',
          'url(#cr-ripples)',
        ].map((c, i) => (
          <g key={c} stroke={c}>
            <path d={waterpath} strokeWidth={[109, 105, 97, 90, 85, 78, 78][i]} />
            {sea && (
              <path
                d={`M-70 ${h - 62} l${w + 140} -14`}
                strokeWidth={[168, 164, 154, 149, 146, 137, 137][i]}
              />
            )}
          </g>
        ))}
      </g>
      <g fill="none" stroke="#fff5cb" strokeWidth="1.1" opacity=".30">
        {s.terrain.map((_, n) => {
          const { x, y } = cell(s, n)
          return <polygon key={String(n)} points={polygon} transform={`translate(${x} ${y})`} />
        })}
      </g>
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
        b.side +
        (shared ? ' shared' : '') +
        (!b.hp ? ' broken' : '') +
        (objective ? ' objective' : '')
      }
      style={{ '--size': size } as CSSProperties}
    >
      <Sprite sheet="citadels" id={sites.indexOf(b.kind)} />
      <span className="cr-pennant">
        <Flag fill="currentColor" />
      </span>
      <span className="cr-caption">
        {objective && <Crosshair />}
        {!b.hp ? 'Ruins' : b.kind}
        {b.hp > 0 && b.hp < b.max && ` ${b.hp}`}
      </span>
    </div>
  )
}
function Formation({ u, s }: { u: Company; s: Theater }) {
  return (
    <div
      className={`cr-troop ${u.side}${u.fired ? ' spent' : ''}${site(s, u.at) ? ' garrison' : ''}`}
    >
      <i className="cr-ground" />
      <div className={`cr-figures count-${u.slots.length}`}>
        {u.slots.map((k, j) => (
          <Sprite key={`${String(k.kind)}-${j}`} id={k.kind} />
        ))}
      </div>
      <span className="cr-strength">
        {u.general >= 0 && <Crown />}
        {hp(u)}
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
  choose,
  beat,
  busy,
  zoom,
  setZoom,
  focus,
}: {
  s: Theater
  selected: number
  aim: number
  routes: Map<number, { path: number[]; cost: number }>
  choose: (n: number) => void
  beat?: Beat
  busy: boolean
  zoom: number
  setZoom: (v: number) => void
  focus: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [frame, resize] = useState([1100, 550])
  const [width, height] = dims(s)
  const scale = Math.max(0.69, Math.min(frame[0] / width, frame[1] / height)) * zoom
  const pxw = Math.max(width * scale, frame[0]),
    pxh = Math.max(height * scale, frame[1])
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
      y - el.scrollTop > frame[1] - 35 ||
      y - el.scrollTop < 65
    )
      el.scrollTo({ left: x - frame[0] / 2, top: y - frame[1] / 2, behavior: 'instant' })
  }, [frame, pxw, pxh, focusAt, s, width, height, beat])
  const idFor = (u: Company) =>
    u.side +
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
          className="cr-map"
          style={
            {
              width: pxw,
              height: pxh,
              backgroundImage: `url(${asset('marches').url})`,
              '--tile': `${Math.min(pxw / width, pxh / height) * 100}px`,
            } as CSSProperties
          }
        >
          <Lands s={s} route={route} />
          {s.terrain.map((g, n) => {
            const u = at(s, n),
              b = site(s, n),
              p = xy(s, n)
            const attack =
              own?.side === 'You' && !own.fired && [u, b].some((t) => t && forecast(s, own, t) > 0)
            const step = routes.has(n)
            const name =
              location(s, n) +
              ' · ' +
              g +
              (b ? ` · ${b.side} ${b.kind} ${b.hp} HP` : '') +
              (u ? ` · ${idFor(u)}` : '')
            return (
              <div key={location(s, n)} className="cr-cell" style={p}>
                {['Mountain', 'Hill', 'Forest', 'Bridge'].includes(g) && (
                  <div className={`cr-land ${g}`}>
                    <Sprite
                      sheet="landforms"
                      id={g === 'Mountain' ? 0 : g === 'Hill' ? 2 : g === 'Bridge' ? 3 : 1}
                    />
                  </div>
                )}
                {step && <div className="cr-area" />}
                {b && <Building s={s} b={b} shared={!!u} />}
                {u && <Formation s={s} u={u} />}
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
                  aria-label={name}
                  title={name}
                  data-hex={location(s, n)}
                  aria-pressed={n === selected}
                  onClick={(e) => {
                    if (!e.detail || !drag.current.dragged) choose(n)
                  }}
                />
              </div>
            )
          })}
          {beat && <Effects s={s} beat={beat} />}
        </div>
      </div>
      <div className="cr-zoom">
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom <= 0.75}
          onClick={() => setZoom(zoom - 0.25)}
        >
          <Minus />
        </button>
        <button
          type="button"
          aria-label="Center selection"
          onClick={() => {
            setZoom(1)
            const p = cell(s, selected)
            ref.current?.scrollTo(
              (p.x * pxw) / width - frame[0] / 2,
              (p.y * pxh) / height - frame[1] / 2,
            )
          }}
        >
          <Scan />
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={zoom >= 2}
          onClick={() => setZoom(zoom + 0.25)}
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
                    (p.y * pxh) / height - frame[1] / 2,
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
function Effects({ s, beat }: { s: Theater; beat: Beat }) {
  const p = cell(s, beat.from),
    q = cell(s, beat.to),
    [w, h] = dims(s)
  const projectile =
    'M' +
    p.x +
    ' ' +
    p.y +
    ' Q' +
    (p.x + q.x) / 2 +
    ' ' +
    (Math.min(p.y, q.y) - 65) +
    ' ' +
    q.x +
    ' ' +
    q.y
  const line = beat.path
    ?.map((n) => {
      const t = cell(s, n)
      return `${t.x} ${t.y}`
    })
    .join(' L')
  const target = xy(s, beat.to)
  const path = line ? `M${line}` : projectile
  return (
    <div className="cr-effects" key={`${beat.value + beat.from}-${beat.to}`}>
      <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
        {(line || beat.kind === 'hit') && (
          <>
            <path
              d={path}
              fill="none"
              stroke="#ffecae"
              strokeDasharray="6 6"
              opacity=".9"
              strokeWidth="3"
            />
            <circle r="9" fill="#ffe6a8" stroke="#69300d" strokeWidth="2">
              <animateMotion dur=".24s" path={path} fill="freeze" />
            </circle>
          </>
        )}
      </svg>
      <strong style={target} className={beat.kind}>
        {beat.kind === 'march' && <CornerDownLeft />}
        {beat.value}
      </strong>
      {beat.kind === 'hit' && (
        <div style={target} className="cr-sparks">
          {Array.from({ length: 14 }, (_, i) => (
            <i key={String(i)} style={{ '--angle': `${i * 26}deg` } as CSSProperties} />
          ))}
        </div>
      )}
    </div>
  )
}
