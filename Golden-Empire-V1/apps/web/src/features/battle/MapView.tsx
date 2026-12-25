import { useArmy } from './living/Army'
import { landscapeStyle } from './terrainArt'
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Minus, Plus, Scan } from 'lucide-react'
import { asset } from '../../catalog'
import {
  center,
  enemyColors,
  coord,
  ground,
  maps,
  height,
  hexHeight,
  names,
  paintGround,
  paintUnits,
  pitch,
  width,
  type BattleArt,
  type Markers,
} from './field'
import { smooth } from './playback'
import type { Pose } from './useEffects'

type Camera = { scale: number; x: number; y: number }
type Props = Markers & {
  reduced: boolean
  pose: RefObject<Pose>
  approaches?: Map<number, number>
  onCell: (n: number, preview: boolean) => void
  focusCell?: { at: number }
}
const initial: Camera = { scale: 1, x: 0.235, y: 0.5 }
const limit = (v: number, span: number) => Math.min(span, Math.max(-span, v))

const offset = (pos: number, total: number, visible: number) =>
  limit((0.5 - pos) * total, Math.max(0, (total - visible) / 2))

// Map and input buttons share a single transform, including during camera moves.
export function MapView({ reduced, pose, onCell, focusCell, approaches, ...marks }: Props) {
  const viewport = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const { ref: armyLayer, studio, button } = useArmy()
  const groundLayer = useRef<HTMLCanvasElement>(null)
  const unitsLayer = useRef<HTMLCanvasElement>(null)
  const [camera, setCamera] = useState(initial)
  const [size, setSize] = useState({ w: 0, h: 0, dpr: 1 })
  const pointer = useRef<
    { x: number; y: number; camera: Camera; dragged: boolean; id: number } | undefined
  >(undefined)
  const moving = useRef(false)
  const atlas = useRef<HTMLImageElement | null>(null)
  const [loaded, ready] = useState(false)
  const [art, setArt] = useState<BattleArt>()
  useLayoutEffect(() => {
    let active = true
    const images = ['landforms', 'citadels', 'vanguard', 'region-pieces'].map((key) => {
      const image = new Image()
      image.src = asset(key).url
      return image
    })
    const [landforms, citadels, companies, regional] = images
    Promise.all(images.map((image) => image.decode()))
      .then(() => {
        if (active)
          setArt({
            landforms,
            citadels,
            companies,
            regional,
            opponents: enemyColors(companies),
          })
      })
      .catch(() => {
        /* The vector formations also work without the painted sheets. */
      })
    return () => {
      active = false
    }
  }, [])
  const mobile = size.w < size.h * 1.72
  const w = Math.max(size.w, size.h * 1.72),
    h = size.h
  const fit = size.w / w || 1
  const scale = camera.scale === 0 ? fit : camera.scale
  const pixelRatio = Math.min(3.25, Math.max(1.5, (size.dpr * scale * w) / width))
  const resolution = {
    width: Math.round(width * pixelRatio),
    height: Math.round(height * pixelRatio),
  }
  const active = marks.units.find((u) => u.id === marks.actor)
  const focus = center(marks.target ?? active?.at ?? 19)
  const dx = offset(camera.x, w * scale, size.w),
    dy = offset(camera.y, h * scale, size.h)

  useLayoutEffect(() => {
    const host = viewport.current
    if (!host) return
    const measure = () =>
      setSize({ w: host.clientWidth, h: host.clientHeight, dpr: window.devicePixelRatio })
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(host)
    const image = new Image()
    image.onload = () => {
      atlas.current = image
      ready(true)
    }
    image.src = asset('terrain').url
    return () => {
      resize.disconnect()
      image.onload = null
    }
  }, [])
  useLayoutEffect(() => {
    if (focusCell === undefined) return
    const point = center(focusCell.at)
    setCamera((old) => ({ ...old, x: point.x / width, y: point.y / height }))
  }, [focusCell])
  const { actor, target, options, units, busy, mission, north, linked } = marks
  const terrain = maps[mission].terrain.join('').split('')
  useLayoutEffect(() => {
    const base = groundLayer.current?.getContext('2d')
    const c = unitsLayer.current?.getContext('2d')
    const plane = world.current
    if (!base || !c || !plane) return
    const markers = { north, linked, mission, actor, target, options, units, busy }
    for (const ctx of [base, c])
      ctx.setTransform(ctx.canvas.width / width, 0, 0, ctx.canvas.height / height, 0, 0)
    paintGround(base, loaded && atlas.current ? atlas.current : new Image(), markers, art)
    let raf = 0,
      previous = 0
    function render(now: number) {
      if (!c || !plane) return
      const { beat, progress: p } = pose.current
      if (!previous || now - previous >= (beat ? 0 : 40)) {
        previous = now
        // Ease toward the contact point, leaving the player's chosen zoom intact.
        let x = dx,
          y = dy,
          z = scale
        if (beat) {
          const a = center(beat.actor.at)
          const b = center(
            beat.type === 'attack' ? beat.victim.at : beat.path[beat.path.length - 1],
          )
          const k = smooth(p / 0.28) - smooth((p - 0.71) / 0.29)
          const camScale =
            scale * (beat.type === 'attack' ? 1 + (scale > 1.5 ? 0.12 : 0.44) * k : 1)
          const follow = (beat.actor.enemy || beat.type === 'attack') && scale >= 1 ? k : 0
          x += (offset((a.x + b.x) / 2 / width, w * camScale, size.w) - x) * follow
          y += (offset((a.y + b.y) / 2 / height, h * camScale, size.h) - y) * follow
          z = camScale
        }
        plane.style.transform = `translate3d(${x}px,${y}px,0) scale(${z})`
        studio?.begin(width, height, pixelRatio)
        paintUnits(c, markers, pose.current, reduced ? 0 : now / 1000, art, studio)
        studio?.finish()
      }
      if (!reduced) raf = requestAnimationFrame(render)
    }
    render(performance.now())
    return () => cancelAnimationFrame(raf)
  }, [
    mission,
    north,
    linked,
    actor,
    target,
    options,
    units,
    busy,
    reduced,
    pose,
    loaded,
    studio,
    pixelRatio,
    art,
    scale,
    w,
    h,
    dx,
    dy,
    size,
  ])
  function zoom(value: number) {
    setCamera({ scale: Math.min(2.5, Math.max(0, value)), x: focus.x / width, y: focus.y / height })
  }
  function release() {
    pointer.current = undefined
  }
  return (
    <div
      className="map-window"
      ref={viewport}
      style={{
        ...landscapeStyle(mission + 1),
      }}
      onPointerDown={(e) => {
        moving.current = false
        if (
          e.button !== 0 ||
          !e.isPrimary ||
          marks.busy ||
          !world.current?.contains(e.target as Node)
        )
          return
        pointer.current = {
          x: e.clientX,
          y: e.clientY,
          id: e.pointerId,
          dragged: false,
          camera: { scale: camera.scale, x: 0.5 - dx / (w * scale), y: 0.5 - dy / (h * scale) },
        }
      }}
      onPointerMove={(e) => {
        const down = pointer.current
        if (!down || down.id !== e.pointerId || (!mobile && scale <= 1)) return
        const x = e.clientX - down.x,
          y = e.clientY - down.y
        if (!down.dragged && Math.hypot(x, y) < 5) return
        if (!down.dragged) e.currentTarget.setPointerCapture(e.pointerId)
        down.dragged = moving.current = true
        setCamera({
          ...down.camera,
          x: down.camera.x - x / (w * scale),
          y: down.camera.y - y / (h * scale),
        })
      }}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        className="world"
        ref={world}
        style={{
          width: w,
          height: h,
          left: (size.w - w) / 2,
          top: (size.h - h) / 2,
          ...landscapeStyle(mission + 1),
        }}
      >
        <canvas ref={groundLayer} {...resolution} />
        <canvas ref={armyLayer} data-active={!!studio} className="battle-army" />
        <canvas ref={unitsLayer} {...resolution} />
        <fieldset className="hexmap" aria-label="Battle map" aria-busy={busy}>
          {terrain.map((tile, n) => {
            const key = coord(n),
              { x, y } = center(n)
            const unit = !busy ? units.find((u) => u.at === n && u.hp > 0) : undefined
            const reachable = !busy && options?.moves.some((m) => m.path.at(-1) === n)
            const hostile = !busy && options?.attacks.some((a) => a.target === unit?.id)
            const step = !busy ? approaches?.get(n) : undefined
            const label = [
              key,
              mission === 9 && n === 12
                ? north.depot
                  ? 'Depot depleted'
                  : 'Depot plus three food'
                : tile === 't' && north.breached
                  ? 'Breached fort'
                  : ground[tile],
              unit && names[unit.id],
              unit?.reload ? 'Reloading' : '',
              unit && linked.includes(unit.id) ? 'Linked +8%' : '',
              unit && `${unit.hp} HP`,
              reachable && 'Move',
              hostile ? 'Attack' : step !== undefined ? `Move to ${coord(step)} and attack` : '',
            ]
              .filter(Boolean)
              .join(' ')
            return (
              <button
                key={key}
                type="button"
                disabled={busy}
                aria-label={label}
                title={label}
                className="hex"
                data-strike={step !== undefined ? (hostile ? 'attack' : 'approach') : undefined}
                style={{
                  left: `${((x - pitch / 2) / width) * 100}%`,
                  top: `${((y - hexHeight / 2) / height) * 100}%`,
                  width: `${(pitch / width) * 100}%`,
                  height: `${(hexHeight / height) * 100}%`,
                }}
                onFocus={(e) => {
                  if (e.currentTarget.matches(':focus-visible'))
                    setCamera((old) => ({ ...old, x: x / width, y: y / height }))
                }}
                onClick={(e) => {
                  if (!e.detail || !moving.current) onCell(n, e.shiftKey)
                }}
              />
            )
          })}
        </fieldset>
      </div>
      {mobile && scale > fit && !busy && (
        <button
          type="button"
          className="overview"
          aria-label="Pan to map position"
          title="Tap the map to pan"
          style={{
            ...landscapeStyle(mission + 1),
          }}
          onClick={(e) => {
            if (!e.detail) {
              zoom(0)
              return
            }
            const bounds = e.currentTarget.getBoundingClientRect()
            setCamera({
              scale,
              x: (e.clientX - bounds.x) / bounds.width,
              y: (e.clientY - bounds.y) / bounds.height,
            })
          }}
        >
          <svg viewBox="0 0 1000 450" aria-hidden="true">
            <rect
              x={(0.5 - (dx + size.w / 2) / (w * scale)) * width}
              y={(0.5 - (dy + size.h / 2) / (h * scale)) * height}
              width={(size.w / (w * scale)) * width}
              height={(size.h / (h * scale)) * height}
              stroke="#fff4c0"
              strokeWidth="13"
              fill="#fbecc633"
            />
            {maps[mission].goals.map((goal) => (
              <rect
                key={goal}
                x={center(goal).x - 27}
                y={center(goal).y - 27}
                width="54"
                height="54"
                fill="#ffcc42"
                stroke="#442500"
                strokeWidth="8"
              />
            ))}
            {units
              .filter((u) => u.hp)
              .map((u) => (
                <circle
                  key={u.id}
                  cx={center(u.at).x}
                  cy={center(u.at).y}
                  r="28"
                  fill={u.enemy ? '#fa331a' : '#20ccff'}
                  stroke="#fff4ce"
                  strokeWidth="7"
                />
              ))}
          </svg>
        </button>
      )}
      <div className="zoom">
        {button}
        <button
          type="button"
          aria-label="Zoom out"
          disabled={scale <= fit || busy}
          onClick={() => zoom(scale <= 1 ? 0 : scale - 0.5)}
        >
          <Minus />
        </button>
        <button type="button" aria-label="Fit map" disabled={busy} onClick={() => zoom(0)}>
          <Scan />
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={scale >= 2.5 || busy}
          onClick={() => zoom(scale < 1 ? 1 : scale + 0.5)}
        >
          <Plus />
        </button>
      </div>
    </div>
  )
}
