import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { at, site, arms, type Theater, type Company } from './theater'
import type { Beat } from './orders'

export const cell = (s: Theater, i: number) => {
  const y = Math.floor(i / s.width)
  return { x: 80 + (i % s.width) * 100 + (y % 2) * 50, y: 112 + y * 73 }
}
export const dims = (s: Theater) => [s.width * 100 + 110, s.height * 73 + 115]
export const xy = (s: Theater, i: number) => {
  const p = cell(s, i),
    [w, h] = dims(s)
  return { left: `${(100 * p.x) / w}%`, top: `${(100 * p.y) / h}%` }
}
export const duration = (b: Beat) =>
  b.kind === 'march'
    ? Math.min(1480, 305 + (b.path?.length ?? 2) * 214)
    : b.kind === 'hit'
      ? 1060
      : b.kind === 'fall'
        ? b.work
          ? 850
          : 460
        : b.kind === 'deploy' || b.kind === 'assign'
          ? 830
          : b.kind === 'skill'
            ? 620
            : 390

// Screen-space translations follow the same weighted path as the simulation.
// The soldiers remain separate pieces in their ranks while the rear files catch up.
export function useManeuver(u: Company, s: Theater, beat?: Beat) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !beat) return
    const board = el.closest('.cr-map')
    if (!board) return
    const [w, h] = dims(s)
    const anchor = cell(s, u.at)
    const offset = (n: number, k = 1) => {
      const p = cell(s, n)
      return `translate(${(((p.x - anchor.x) * board.clientWidth) / w) * k}px,${(((p.y - anchor.y) * board.clientHeight) / h) * k}px)`
    }
    const from = beat.from === u.at,
      to = beat.to === u.at
    const ms = duration(beat)
    let anim: Animation | undefined
    if (from && beat.kind === 'march' && beat.path) {
      el.style.zIndex = '9'
      anim = el.animate(
        beat.path.map((n) => ({ transform: offset(n) })),
        { duration: ms - 35, easing: 'ease-in-out', fill: 'forwards' },
      )
    } else if (to && beat.kind === 'deploy') {
      anim = el.animate(
        [
          { transform: offset(beat.from), opacity: 0 },
          { opacity: 1, offset: 0.42 },
          { transform: offset(u.at), opacity: 1 },
        ],
        { duration: ms - 100, easing: 'ease-out' },
      )
    } else if (from && beat.kind === 'hit' && beat.weapon !== undefined) {
      const melee = arms[beat.weapon].range === 1
      anim = el.animate(
        [
          { transform: offset(u.at) },
          { transform: offset(beat.to, melee ? -0.09 : 0.016), offset: 0.22 },
          { transform: offset(beat.to, melee ? 0.56 : -0.042), offset: 0.53 },
          { transform: offset(u.at) },
        ],
        { duration: ms, easing: 'ease-in-out' },
      )
    } else if (to && beat.kind === 'hit' && !beat.work) {
      anim = el.animate(
        [{ transform: 'none' }, { transform: offset(beat.from, -0.04) }, { transform: 'none' }],
        { delay: 550, duration: 320 },
      )
    }
    return () => {
      el.style.zIndex = ''
      anim?.cancel()
    }
  }, [beat, u.at, s])
  return ref
}

export function Effects({ s, beat, animated }: { s: Theater; beat: Beat; animated?: boolean }) {
  const a = cell(s, beat.from),
    b = cell(s, beat.to),
    [w, h] = dims(s)
  const target = xy(s, beat.to)
  const path = beat.path
    ?.map((n, i) => {
      const p = cell(s, n)
      return `${i ? 'L' : 'M'}${p.x} ${p.y}`
    })
    .join(' ')
  const hit = beat.kind === 'hit',
    fall = beat.kind === 'fall'
  const melee = hit && beat.weapon !== undefined && arms[beat.weapon].range === 1
  const shell = beat.weapon === 6 || beat.weapon === 7
  const heavy = animated && hit && shell
  const bow = beat.weapon === 2 || beat.weapon === undefined
  const high = bow ? 53 : shell ? 35 : 3
  const volley = Array.from({ length: bow ? 5 : shell ? 2 : 3 }, (_, i) => i)
  const fire = fall && beat.work
  const company = at(s, beat.from)
  const ship = company?.slots[0].kind === 7
  const ramming = animated && company && 'role' in company && company.role === 'Breach team'
  return (
    <div className="cr-effects" aria-hidden="true">
      <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
        {hit && (
          <g transform={`translate(${b.x} ${b.y})`}>
            <ellipse
              rx="42"
              ry="27"
              fill="none"
              stroke="#fff1a8"
              strokeWidth="3"
              strokeDasharray="23 9"
            >
              <animate attributeName="rx" from="59" to="33" dur=".28s" fill="freeze" />
              <animate attributeName="ry" from="40" to="22" dur=".28s" fill="freeze" />
              <animate attributeName="opacity" from="1" to="0" dur=".38s" fill="freeze" />
            </ellipse>
          </g>
        )}
        {path && (
          <g>
            <path
              d={path}
              fill="none"
              stroke="#fff2ad"
              strokeWidth="3"
              strokeDasharray="6 6"
              opacity=".8"
            />
            {Array.from({ length: 7 }, (_, i) => i).map((i) => (
              <circle key={String(i)} r={5 + i} fill={ship ? '#c1f5ff' : '#eac192'} opacity=".42">
                <animateMotion
                  path={path}
                  begin={`${i * 26}ms`}
                  dur={`${duration(beat) - 95}ms`}
                  fill="freeze"
                />
                <animate
                  attributeName="opacity"
                  from=".42"
                  to="0"
                  dur={`${duration(beat)}ms`}
                  fill="freeze"
                />
              </circle>
            ))}
          </g>
        )}
        {hit &&
          !melee &&
          !heavy &&
          volley.map((i) => {
            const dy = (i - (volley.length - 1) / 2) * 7
            const course = `M${a.x} ${a.y + dy - 13} Q${(a.x + b.x) / 2 + dy} ${(a.y + b.y) / 2 - high * 2 + dy} ${b.x + dy * 0.83} ${b.y - dy}`
            return (
              <g key={course}>
                <path
                  className="fl-trail"
                  style={{ animationDelay: `${285 + i * 14}ms` }}
                  d={course}
                  fill="none"
                  stroke={bow ? '#fff0bc' : '#ffb555'}
                  strokeWidth={shell ? 4 : 2}
                  pathLength="1"
                />
                <g opacity="0">
                  <animateMotion
                    path={course}
                    dur=".275s"
                    begin={`${285 + i * 14}ms`}
                    rotate="auto"
                    fill="freeze"
                  />
                  <animate
                    attributeName="opacity"
                    values="0;1;1;0"
                    keyTimes="0;0.04;0.94;1"
                    dur=".275s"
                    begin={`${285 + i * 14}ms`}
                  />
                  {bow ? (
                    <path
                      d="M-20 0H1M-5 -3L2 0 -5 3"
                      stroke="#41301b"
                      strokeWidth="2.4"
                      fill="#48301c"
                    />
                  ) : (
                    <circle r={shell ? 5 : 2.5} fill="#271811" stroke="#ffda71" strokeWidth="2" />
                  )}
                </g>
              </g>
            )
          })}
        {melee && !ramming && (
          <g className="fl-slash" transform={`translate(${b.x} ${b.y})`}>
            <path
              d="M-40 -38Q-22 2 38 25Q-10 -2 -40 -38 M35 -40Q19 0 -31 21Q2 5 35 -40"
              fill="#fff6b9"
              stroke="#ffffef"
              strokeWidth="3"
            />
          </g>
        )}
        {(hit || fall) && !heavy && !(animated && fire) && (
          <g transform={`translate(${b.x} ${b.y})`}>
            <circle r="6" fill="none" stroke="#ffe99a" strokeWidth="4" opacity="0">
              <animate
                attributeName="r"
                from="4"
                to={fire ? 76 : 44}
                begin={hit ? '.56s' : '0s'}
                dur=".27s"
              />
              <animate
                attributeName="opacity"
                values="0;1;0"
                begin={hit ? '.56s' : '0s'}
                dur=".27s"
              />
            </circle>
            {Array.from({ length: fire ? 24 : 12 }, (_, i) => i).map((i) => {
              const d = 2.4 * i,
                v = (fire ? 48 : 24) * (1 + (i % 4) * 0.32)
              const dx = Math.cos(d) * v,
                dy = Math.sin(d) * v * 0.5
              const course = `M0 0Q${dx * 0.52} ${dy - v * 1.8} ${dx} ${dy + 18}`
              return (
                <g key={course} opacity="0">
                  <animateMotion
                    path={course}
                    rotate="auto"
                    begin={hit ? '.55s' : '.02s'}
                    dur={fire ? '.72s' : '.28s'}
                  />
                  <animate
                    attributeName="opacity"
                    values="0;1;1;0"
                    begin={hit ? '.55s' : '.02s'}
                    dur={fire ? '.72s' : '.28s'}
                  />
                  <rect
                    width={fire ? 10 : 6}
                    height={fire ? 7 : 2}
                    fill={fire ? ['#563a23', '#9e7454', '#e3aa69', '#ff9a1d'][i % 4] : '#ffe07e'}
                  />
                </g>
              )
            })}
          </g>
        )}
      </svg>
      {(hit || fire) && !heavy && !(animated && fire) && (
        <div className={`fl-blast ${fire ? 'fl-collapse' : ''}`} style={target} />
      )}
      {['deploy', 'assign', 'skill', 'banner'].includes(beat.kind) && (
        <div className="fl-rally" style={target} />
      )}
      {hit && !heavy && !bow && !melee && <div className="fl-gun" style={xy(s, beat.from)} />}
      <strong
        style={{ ...target, '--life': `${duration(beat)}ms` } as CSSProperties}
        className={beat.kind}
      >
        {beat.value}
      </strong>
    </div>
  )
}

export function Damage({ s, n }: { s: Theater; n: number }) {
  const b = site(s, n)
  if (!b || b.hp > b.max * 0.52) return null
  return (
    <div className={b.hp ? 'fl-smoke' : 'fl-smoke fl-fire'} aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  )
}
