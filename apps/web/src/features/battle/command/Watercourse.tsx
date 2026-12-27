import { useLayoutEffect, useRef } from 'react'
import { waterway, pathRoad } from '../terrainArt'
import { cell, dims } from './Motion'
import type { Theater } from './theater'

// The river and tracks are static during play, independent of the camera
// and the positions and ownership of the moving formations.
export function Watercourse({ s, above, below }: { s: Theater; above: number; below: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [w, h] = dims(s)
  const a = Math.round(above),
    b = Math.round(below)
  const row = cell(s, s.home).y,
    { x: farX, y: farY } = cell(s, s.target)
  const sea = s.terrain.at(-1) === 'Sea' ? cell(s, s.terrain.indexOf('Sea')).y - 37 : 0
  const cols = s.width
  const dock = s.structures.find((t) => t.kind === 'Dock')?.at ?? s.home
  const town = s.structures.find((t) => t.kind === 'Town')?.at ?? s.target
  const bridges = s.terrain.flatMap((t, i) => (t === 'Bridge' ? [i] : [])).join(',')
  const supplies = s.structures
    .filter((t) => (t.kind === 'Mine' || t.kind === 'Timber') && t.side !== 'Neutral')
    .map((t) => t.at)
    .join(',')
  const tracks = 'roads' in s ? JSON.stringify(s.roads) : ''
  const river = s.river.join(',')
  const { mission, home, level } = s
  useLayoutEffect(() => {
    const canvas = ref.current
    const c = canvas?.getContext('2d')
    if (!c || !canvas) return
    c.setTransform(canvas.width / w, 0, 0, canvas.height / (h + a + b), 0, 0)
    c.clearRect(0, 0, w, h + a + b)
    c.translate(0, a)
    const spot = (n: number) => ({
      x: 80 + 100 * (n % cols) + (Math.floor(n / cols) % 2) * 50,
      y: 112 + 73 * Math.floor(n / cols),
    })
    const start = spot(home),
      road = { x: farX, y: farY }
    const roads = bridges.split(',').filter(Boolean).map(Number).map(spot)
    const seed = mission * 14 + level
    if (tracks) {
      const routes: number[][] = JSON.parse(tracks)
      for (const [i, r] of routes.entries()) pathRoad(c, r.map(spot), seed + i, i ? 8 : 13)
    } else {
      for (const p of roads) {
        const dy = p.y - row
        pathRoad(
          c,
          [
            start,
            { x: (p.x + start.x) * 0.5, y: p.y + (dy ? Math.sign(dy) * 21 : -12) },
            p,
            { x: (road.x + p.x) * 0.5, y: p.y + (dy ? 18 : -9) },
            road,
          ],
          seed + (dy ? 10 : 1),
          dy ? 9 : 14,
        )
      }
      pathRoad(c, [{ x: -12, y: row + 15 }, start, spot(dock)], seed + 6, 8)
      pathRoad(
        c,
        [spot(town), { x: road.x - 168, y: row + 122 }, road, { x: w + 10, y: row - 32 }],
        seed + 7,
        8,
      )
      for (const site of supplies.split(',').filter(Boolean).map(Number).map(spot)) {
        const end = site.x < w / 2 ? start : road
        pathRoad(
          c,
          [
            end,
            { x: (site.x + end.x) * 0.5 + (site.x < w / 2 ? 22 : -22), y: (site.y + end.y) / 2 },
            site,
          ],
          seed + site.x,
          6,
        )
      }
    }
    const route = river.split(',').map((x, i) => spot(i * cols + Number(x)))
    const points = route.map(({ x, y }, i) => {
      const neighbors = (route[i - 1]?.x ?? x) + (route[i + 1]?.x ?? x) - 2 * x
      return { x: x + Math.max(-19, Math.min(19, neighbors * 0.21)), y }
    })
    waterway(c, points, w, -a, h + b, mission, sea || undefined)
  }, [
    a,
    b,
    w,
    h,
    row,
    cols,
    farX,
    farY,
    home,
    mission,
    level,
    river,
    bridges,
    dock,
    town,
    sea,
    tracks,
    supplies,
  ])
  return (
    <canvas
      ref={ref}
      aria-label="River and road network"
      className="royal-waters"
      width={Math.round(w * 1.25)}
      height={Math.round((h + a + b) * 1.25)}
    />
  )
}
