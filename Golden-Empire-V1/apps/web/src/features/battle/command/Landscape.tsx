import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Minus, Plus, Scan, Crosshair, Flag, Crown } from 'lucide-react'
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
import { cell, dims, xy, Effects, useManeuver, Damage } from './Motion'
import { fieldType } from './chronicle'
import { type Beat, hp, label, forecast } from './orders'

// The standalone build embeds the art. Share one object URL per atlas across
// hundreds of hexes instead of copying an entire data URI into every style.
const paints = new Map<string, string>()
function paint(sheet: string) {
  const cached = paints.get(sheet)
  if (cached) return cached
  let { url } = asset(sheet)
  const prefix = 'data:image/webp;base64,'
  if (url.startsWith(prefix)) {
    const binary = atob(url.slice(prefix.length))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
    url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }))
  }
  const background = `url(${url})`
  paints.set(sheet, background)
  return background
}

export function Sprite({
  sheet = 'companies',
  id,
  className = '',
}: {
  sheet?: 'companies' | 'landforms' | 'captains' | 'citadels' | 'legends'
  id: number
  className?: string
}) {
  const cols = sheet === 'landforms' ? 2 : 3,
    rows = sheet === 'captains' || sheet === 'legends' ? 2 : cols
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
        <pattern id="fl-tile" width="18" height="12" patternUnits="userSpaceOnUse">
          <rect width="18" height="12" fill="#b9ad89" />
          <path d="M0 0H18 M0 6H18 M3 0V6 M12 6V12" stroke="#716549" strokeWidth="1" fill="none" />
        </pattern>
        <linearGradient id="fl-sea" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#65b8b5" />
          <stop offset=".23" stopColor="#2c879b" />
          <stop offset="1" stopColor="#174971" />
        </linearGradient>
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
      {s.structures
        .filter((v) => v.kind === 'City' || v.kind === 'Town')
        .map((t) => {
          const p = cell(s, t.at)
          const ring = t.at === s.target && s.wide
          return (
            <g key={String(t.at)} transform={`translate(${p.x} ${p.y})`}>
              <ellipse
                rx={ring ? 235 : 89}
                ry={ring ? 151 : 59}
                cx={ring ? -62 : 0}
                fill="#ad935f"
                opacity=".36"
              />
              <path
                d={
                  ring
                    ? 'M-194 -146 L50 -146 L97 -75 L92 116 L-44 157 L-183 135 Z'
                    : 'M-79 0L-37 -47L50 -41L77 10L37 47L-42 49Z'
                }
                fill="url(#fl-tile)"
                stroke="#e8cb8a"
                strokeWidth="4"
                opacity=".66"
              />
            </g>
          )
        })}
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
                stroke={i === 5 ? 'url(#fl-sea)' : c}
                d={`M-70 ${h - 62} q${w * 0.16} -26 ${w * 0.35} -8 t${w * 0.35} -8 t${w * 0.45} 12`}
                strokeWidth={[168, 164, 154, 149, 146, 137, 137][i] + (s.wide ? 141 : 0)}
              />
            )}
          </g>
        ))}
      </g>
      <g fill="none" stroke="#fff5cb" strokeWidth="1.1" opacity=".105">
        {s.terrain.map((_, n) => {
          const { x, y } = cell(s, n)
          return <polygon key={String(n)} points={polygon} transform={`translate(${x} ${y})`} />
        })}
      </g>
      {s.wide &&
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
      <Sprite sheet="citadels" id={sites.indexOf(b.kind)} />
      <Damage s={s} n={b.at} />
      <span className="cr-pennant">
        <Flag fill="currentColor" />
      </span>
      <span className="cr-caption">
        {objective && <Crosshair />}
        {!b.hp ? 'Ruins' : b.kind}
        {b.hp > 0 && <i style={{ width: `${(100 * b.hp) / b.max}%` }} />}
        {b.hp > 0 && b.hp < b.max && ` ${b.hp}`}
      </span>
    </div>
  )
}
function Formation({ u, s, beat }: { u: Company; s: Theater; beat?: Beat }) {
  const ref = useManeuver(u, s, beat)
  const navy = u.slots[0].kind === 7
  const heavy = u.slots.some((k) => [3, 4, 6].includes(k.kind))
  const width = navy ? 1 : heavy ? 2 : 3
  const rows = navy
    ? u.slots.length
    : heavy
      ? u.slots.length >= 2
        ? 2
        : 1
      : u.slots.length === 3
        ? 3
        : 2
  const spacing = navy ? 0 : heavy ? 39 : 27
  const size = navy ? (rows === 1 ? 102 : 76) : heavy ? (rows > 1 ? 54 : 64) : rows === 3 ? 35 : 42
  const index = Array.from({ length: rows * width }, (_, i) => i)
  const move = beat?.kind === 'march' && beat.from === u.at
  const garrison = !!site(s, u.at)
  return (
    <div
      ref={ref}
      className={`cr-troop ${u.side}${u.fired ? ' spent' : ''}${garrison ? ' garrison' : ''}${move ? ' moving' : ''}`}
    >
      <i className="cr-ground" />
      <div className="cr-figures">
        {index.map((i) => {
          const row = Math.floor(i / width),
            col = i % width
          const k = u.slots[heavy ? i % u.slots.length : row % u.slots.length]
          const x =
            50 +
            (col - (width - 1) / 2) * spacing +
            (row - (rows - 1) / 2) * (navy ? 21 : 6) -
            size / 2
          const y = 51 + size * 0.45 + (row - (rows - 1) / 2) * (rows > 2 ? 17 : 26)
          return (
            <div
              key={String(i)}
              className="fl-file"
              style={{
                left: `${x}%`,
                bottom: `${100 - y}%`,
                width: `${size}%`,
                animationDelay: `${-i * 61}ms`,
              }}
            >
              <Sprite id={k.kind} />
            </div>
          )
        })}
      </div>
      {u.general >= 0 && (
        <div className="fl-bust">
          <Sprite id={u.general} sheet="captains" />
          <Crown />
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
  const scale =
    Math.max(frame[0] < 800 ? 0.79 : 0.64, Math.min(frame[0] / width, frame[1] / height)) * zoom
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
          data-region={fieldType(s.mission)}
          style={
            {
              width: pxw,
              height: pxh,
              backgroundImage: paint('marches'),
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
                {u && <Formation s={s} u={u} beat={beat} />}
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
          {beat && (
            <Effects key={`${beat.kind}-${beat.from}-${beat.to}-${beat.value}`} s={s} beat={beat} />
          )}
        </div>
      </div>
      <div className="cr-zoom">
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom <= 0.5}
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
