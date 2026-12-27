import { asset } from '../../catalog'
import { coord, missions, type Scenario } from './planner'

const marks: Record<string, string>[] = [
  { B3: 'Cart', D2: '+3', E1: 'Bridge', E3: 'Bridge', I3: 'Exit' },
  { B3: 'Start', D3: 'Post', G3: 'Breach', H3: 'Fort', B5: 'Guard' },
  { C4: 'Start', D4: 'Post', E4: '3 MP', I4: 'Post', F2: 'Bow' },
]
function pos(n: number) {
  const row = Math.floor(n / 9)
  return [43 + 65 * (n % 9) + 32.5 * (row % 2), 44 + 56.3 * row]
}
const tileColor: Record<string, string> = {
  f: '#203c2faa',
  h: '#6d5a38aa',
  m: '#624e36ce',
  b: '#26798dce',
  w: '#105870da',
}
const hex = '0,-37.5 32.5,-18.75 32.5,18.75 0,37.5 -32.5,18.75 -32.5,-18.75'
export function RouteMap({
  scenario,
  path,
  blocked,
  lost,
  breach,
}: {
  scenario: Scenario
  path: number[]
  blocked: boolean
  lost: boolean
  breach: boolean
}) {
  const line = blocked ? '#ff926d' : '#ffdb7d'
  const labels = { ...marks[scenario] }
  if (scenario === 1 && breach) labels.H3 = 'Open'
  if (scenario === 2 && path[0] === 28) {
    labels.B4 = 'Start'
    delete labels.C4
  }
  const points = path.map((n) => pos(n).join(',')).join(' ')
  const cells = missions[scenario].terrain
    .join('')
    .split('')
    .map((tile, n) => ({
      tile,
      id: coord(n),
      hot: path.includes(n),
      position: `translate(${pos(n).join(' ')})`,
    }))
  return (
    <div
      className="route-art"
      style={{ backgroundImage: `linear-gradient(#19271770,#36291388),url(${asset('realm').url})` }}
    >
      <svg
        viewBox="0 0 640 370"
        role="img"
        aria-label={`${blocked ? 'Blocked' : 'Planned'} route · ${path.map(coord).join(' to ')}`}
      >
        {cells.map(({ tile, id, hot, position }) => (
          <g key={id} transform={position}>
            <polygon
              points={hex}
              stroke={hot ? line : '#ffe9b86b'}
              fill={hot ? '#88602bbd' : (tileColor[tile] ?? '#41492a60')}
            />
            {tile === 'f' && (
              <path
                d="M0 -18L-10 -2H-5L-14 9H-2V16H2V9H14L5 -2H10Z"
                fill="#193d31"
                stroke="#b2c38b"
              />
            )}
            {'hm'.includes(tile) && (
              <path d="M-21 10L-8 -10L-4 -4L4 -15L20 10Z" stroke="#e6d9b3" fill="#5a5440" />
            )}
            {'bw'.includes(tile) && (
              <path
                d="M-18 -5Q-9 -12 0 -5T18 -5M-18 5Q-9 -2 0 5T18 5"
                stroke="#9bdce1"
                fill="none"
              />
            )}
          </g>
        ))}
        <polyline
          points={points}
          fill="none"
          stroke="#392717"
          style={{ strokeWidth: 8 }}
          strokeLinejoin="round"
        />
        <polyline
          points={points}
          fill="none"
          stroke={line}
          strokeDasharray="7 4"
          style={{ strokeWidth: 4 }}
        />
        {cells.map(({ id, hot, position }) => {
          const name = labels[id]
          const bad =
            name === 'Bow' || (id === 'E4' && blocked) || (id === 'B5' && lost) || name === 'Fort'
          const fill = bad
            ? '#7d3327'
            : name === '+3' || name === 'Open'
              ? '#22533f'
              : ['Cart', 'Start'].includes(name)
                ? '#12464a'
                : '#2f2719'
          if (name)
            return (
              <g key={id} transform={position} textAnchor="middle" fontWeight="600">
                <rect x="-29" y="-21" width="58" height="42" rx="5" fill={fill} stroke="#ffe2a2" />
                <text fill="#ffd686" fontSize="15" y="-4">
                  {id}
                </text>
                <text fill="#fff7ed" fontSize="14" y="13">
                  {name}
                </text>
              </g>
            )
          if (!hot) return null
          return (
            <g key={id} transform={position}>
              <circle r="6" fill="#fff2b3" stroke="#392717" />
              <text
                y="24"
                textAnchor="middle"
                fontSize="15"
                fill="#fff9cf"
                stroke="#1e190d"
                paintOrder="stroke"
                style={{ strokeWidth: 4 }}
              >
                {id}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
