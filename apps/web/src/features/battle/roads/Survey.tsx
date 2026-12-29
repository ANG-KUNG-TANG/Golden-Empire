import type { Field } from './model'
import { cell, dims } from '../command/Motion'

const colors = {
  Plain: '#677548',
  Forest: '#374f38',
  Mountain: '#958876',
  Hill: '#858759',
  River: '#478891',
  Bridge: '#d8bc86',
  Sea: '#326478',
}
const sides = { You: '#6ecbfa', Enemy: '#f07453', Neutral: '#f6d394', Ally: '#7dd298' }

export function Survey({ field: s }: { field: Field }) {
  const [w, h] = dims(s)
  const point = (n: number) => {
    const { x, y } = cell(s, n)
    return `${x},${y}`
  }
  const count = (kind: string) => s.structures.filter((b) => b.kind === kind).length
  const markers = [...s.targets, ...s.papers, s.exit].filter((n) => n >= 0)
  return (
    <figure className="rd-survey">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label="Chapter map with roads, settlements and objectives"
      >
        {s.terrain.map((g, n) => (
          <path
            key={point(n)}
            transform={`translate(${point(n)})`}
            d="M0 -50L51 -25V25L0 50L-51 25V-25Z"
            fill={colors[g]}
          />
        ))}
        {s.roads.map((r) => (
          <polyline
            key={r.join('-')}
            points={r.map(point).join(' ')}
            stroke="#fbd599"
            strokeWidth={11}
            fill="none"
            strokeLinejoin="round"
          />
        ))}
        {s.structures.map((b) => (
          <g
            key={b.at}
            transform={`translate(${point(b.at)})`}
            stroke="#282018"
            strokeWidth={9}
            fill={sides[b.side]}
          >
            {b.kind === 'City' ? (
              <path d="M-43 35V-43H-24V-22H-10V-43H10V-22H24V-43H43V35Z" />
            ) : b.barrier ? (
              <rect x="-34" y="-12" width="68" height="24" />
            ) : (
              <circle r={b.kind === 'Town' ? 29 : 21} />
            )}
          </g>
        ))}
        {markers.map((n) => (
          <circle
            key={n}
            cx={cell(s, n).x}
            cy={cell(s, n).y}
            r="49"
            stroke="#ffef95"
            strokeWidth="13"
            fill="none"
          />
        ))}
      </svg>
      <figcaption>
        <strong>
          {s.width} × {s.height} hexes
        </strong>
        <span>
          {count('City')} cities · {count('Town')} towns
        </span>
        <span>{s.terrain.filter((t) => t === 'Bridge').length} bridges</span>
        <span>
          <i />
          Your posts
        </span>
        <span>
          <i />
          Enemy
        </span>
        <span>
          <i />
          Objective
        </span>
      </figcaption>
    </figure>
  )
}
