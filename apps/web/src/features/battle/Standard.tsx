// A small gilded peacock stitched onto the act's field standard.
export function Standard() {
  return (
    <svg aria-hidden="true" className="court-seal" viewBox="0 0 80 106">
      <defs>
        <linearGradient id="goldleaf" x1=".12" y1="0" x2=".78" y2="1">
          <stop stopColor="#c6913d" />
          <stop offset=".32" stopColor="#fff1ae" />
          <stop offset=".53" stopColor="#b77c29" />
          <stop offset=".77" stopColor="#ffe598" />
          <stop offset="1" stopColor="#976129" />
        </linearGradient>
        <linearGradient id="royal-silk">
          <stop stopColor="#000" stopOpacity=".55" />
          <stop offset=".14" stopColor="#fff" stopOpacity=".09" />
          <stop offset=".48" stopColor="#000" stopOpacity=".14" />
          <stop offset=".8" stopColor="#fff" stopOpacity=".1" />
          <stop offset="1" stopColor="#000" stopOpacity=".47" />
        </linearGradient>
      </defs>
      <path
        d="M3 -5H77V85L40 103 3 85Z"
        fill="var(--silk)"
        stroke="url(#goldleaf)"
        strokeWidth="4"
      />
      <path d="M7 0V81L40 97 73 81V0" fill="url(#royal-silk)" stroke="#d7ae5e" strokeWidth="1" />
      <g stroke="#532c11" strokeWidth=".9" fill="url(#goldleaf)">
        {Array.from({ length: 13 }, (_, i) => (
          <g key={String(i)} transform={`rotate(${(i - 6) * 14.5} 40 59)`}>
            <path
              d="M40 61C38 41 31 21 40 18Q50 19 40 61Z"
              transform={`translate(0 ${Math.abs(i - 6) * 1.85})`}
            />
            <ellipse
              cx="40"
              cy={24 + Math.abs(i - 6) * 1.85}
              rx="2.3"
              ry="3.65"
              fill="#68471a"
              stroke="#f4d584"
            />
            <circle cx="40" cy={25 + Math.abs(i - 6) * 1.85} r="1.1" stroke="none" fill="#fff3ae" />
          </g>
        ))}
        <path d="M43 43Q48 45 48 53C50 62 60 68 60 69L46 68C40 78 23 70 26 58Q29 54 36 55Q40 53 38 46L33 45 36 43Q37 39 42 40L39 34 43 37 47 34 46 41Z" />
        <path d="M31 61Q34 55 43 58L48 66Q35 71 31 61Z" fill="#b97728" stroke="#ffe295" />
        <path d="M35 72L34 80H29 M42 71L44 80H39" fill="none" stroke="#e7bb60" strokeWidth="2" />
        <circle cx="40" cy="43.5" r=".9" fill="#1f120c" />
      </g>
    </svg>
  )
}
