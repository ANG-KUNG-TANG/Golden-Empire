export function Seal() {
  return (
    <svg aria-hidden="true" width="58" height="58" viewBox="-32 -32 64 64" fill="currentColor">
      {Array.from({ length: 16 }, (_, i) => i * 22.5).map((angle) => (
        <path
          key={angle}
          transform={`rotate(${angle})`}
          d={angle % 45 ? 'M-2 -17 Q0 -20 0 -24 Q1 -19 2 -17L0 -15Z' : 'M0 -30L3 -20L0 -16L-3 -20Z'}
        />
      ))}
      <g fill="none" stroke="currentColor">
        <circle r="15.5" />
        <circle r="12.7" strokeWidth="1.7" />
      </g>
      <path d="M0-12L1.5-4 4-3 2.6-2 7 0 4 1 10 4 6 5 10 7H-10L-6 5 -10 4 -4 1 -7 0 -2.6 -2 -4 -3 -1.5-4Z" />
    </svg>
  )
}
export function Crest() {
  return (
    <div className="brand">
      <Seal />
      <div>
        Golden Empires<small>Chronicles of Myanmar</small>
      </div>
    </div>
  )
}
