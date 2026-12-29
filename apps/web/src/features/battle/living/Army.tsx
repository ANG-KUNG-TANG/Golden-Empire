import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Studio } from './studio'
import { drawSquad } from './ranks'
import { drawSiege } from './siege'
import { tacticalSquad, type Squad } from './motion'
import { cell, dims } from '../command/Motion'
import type { Theater } from '../command/theater'
import type { Beat } from '../command/orders'
import './army.css'

const key = 'golden-empires.units.3d'
function initial() {
  try {
    return localStorage.getItem(key) !== 'off'
  } catch {
    return true
  }
}
export function useArmy() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [enabled, enable] = useState(initial)
  const [failed, fail] = useState(false)
  const [studio, set] = useState<Studio>()
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !enabled) return
    let current: Studio | undefined
    let active = true
    const fallback = () => {
      if (active) {
        fail(true)
        set(undefined)
      }
    }
    canvas.addEventListener('webglcontextlost', fallback)
    import('./studio')
      .then(({ Studio }) => {
        if (!active) return
        const gl = canvas.getContext('webgl2', {
          alpha: true,
          antialias: true,
          powerPreference: 'low-power',
        })
        if (!gl || gl.isContextLost()) {
          fallback()
          return
        }
        current = new Studio(canvas, gl)
        set(current)
      })
      .catch(fallback)
    return () => {
      active = false
      canvas.removeEventListener('webglcontextlost', fallback)
      current?.dispose()
    }
  }, [enabled])
  const toggle = () => {
    if (enabled) set(undefined)
    try {
      localStorage.setItem(key, enabled ? 'off' : 'on')
    } catch {
      /* session only */
    }
    enable(!enabled)
  }
  const button = (
    <button
      type="button"
      className="formation-mode"
      title={
        failed
          ? '3D unavailable · Painted units'
          : enabled
            ? 'Use painted units'
            : 'Use animated 3D troops'
      }
      aria-label="3D troops"
      aria-pressed={!!studio}
      disabled={failed}
      onClick={toggle}
    >
      {failed ? '2D' : '3D'}
    </button>
  )
  return { ref, studio, button }
}

type Props = {
  studio?: Studio
  s: Theater
  beat?: Beat
  selected: number
  pxw: number
  pxh: number
  still: boolean
}
export function useFieldAnimation({ studio, s, beat, selected, pxw, pxh, still }: Props) {
  const timeline = useRef<{ beat?: Beat; start: number }>({ start: 0 })
  useLayoutEffect(() => {
    if (timeline.current.beat !== beat) timeline.current = { beat, start: performance.now() }
    if (!studio) return
    const { canvas } = studio
    const board = canvas.parentElement
    const scroll = canvas.closest('.cr-scroll')
    if (!board || !scroll) return
    // The camera is a window over the board. Zooming and panning should not
    // allocate a new texture as large as the entire battlefield.
    const ww = Math.min(pxw, scroll.clientWidth + 132),
      wh = Math.min(pxh, scroll.clientHeight + 132)
    canvas.style.width = `${ww}px`
    canvas.style.height = `${wh}px`
    let left = 0,
      top = 0
    const update = () => {
      const map = board.getBoundingClientRect(),
        box = scroll.getBoundingClientRect()
      left = Math.max(0, Math.min(pxw - ww, box.left - map.left - 66))
      top = Math.max(0, Math.min(pxh - wh, box.top - map.top - 66))
      canvas.style.transform = `translate3d(${left}px,${top}px,0)`
    }
    update()
    const [w, h] = dims(s)
    const size = Math.min((pxw / w) * 1.03, (pxh / h) * 1.22)
    // The portrait and strength badge follow the very same interpolated
    // coordinates as the mesh, including on a multi-step charge.
    const badges = new Map<number, HTMLElement>()
    if (beat)
      for (const u of s.units) {
        if (u.at !== beat.from && u.at !== beat.to) continue
        const badge = board.querySelector<HTMLElement>(`[data-company="${u.id}"]`)
        if (badge) badges.set(u.id, badge)
      }
    let frame = 0,
      last = -Infinity
    const render = (now: number) => {
      if (now - last >= (beat ? 15 : 40)) {
        last = now
        studio.begin(ww, wh, Math.max(1.18, window.devicePixelRatio), size < 1.45)
        let source: Squad | undefined
        for (const u of s.units) {
          const item = tacticalSquad(
            s,
            u,
            selected,
            still ? 0 : now / 1000,
            beat,
            now - timeline.current.start,
          )
          const badge = badges.get(u.id)
          if (badge) {
            const a = cell(s, u.at)
            badge.style.transform = `translate3d(${((item.x - a.x) * pxw) / w}px,${((item.y - a.y) * pxh) / h}px,0)`
            badge.style.zIndex = '8'
          }
          item.x = (item.x * pxw) / w - left
          item.y = (item.y * pxh) / h - top + size * (item.size < 0.9 ? 7 : 19)
          item.size *= size
          if (beat?.from === u.at && beat.kind === 'hit' && item.firing !== undefined) source = item
          const margin = 85 * size
          if (item.x < -margin || item.x > ww + margin || item.y < -margin || item.y > wh + margin)
            continue
          drawSquad(studio, item)
        }
        drawSiege(
          studio,
          s,
          beat,
          now - timeline.current.start,
          size,
          (n) => {
            const pos = cell(s, n)
            return { x: (pos.x * pxw) / w - left, y: (pos.y * pxh) / h - top }
          },
          source,
        )
        studio.finish()
      }
      if (!still || beat) frame = requestAnimationFrame(render)
    }
    const pan = () => {
      update()
      last = -Infinity
      cancelAnimationFrame(frame)
      render(performance.now())
    }
    render(performance.now())
    scroll.addEventListener('scroll', pan)
    return () => {
      for (const badge of badges.values()) {
        badge.style.transform = ''
        badge.style.zIndex = ''
      }
      scroll.removeEventListener('scroll', pan)
      cancelAnimationFrame(frame)
    }
  }, [studio, s, beat, selected, pxw, pxh, still])
}
