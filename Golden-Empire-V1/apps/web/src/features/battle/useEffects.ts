import { useLayoutEffect, useRef } from 'react'
import type { BattleView } from '../../adapters/wasm/battle'

// Animate copies above the clipped hexes. Rust has already resolved the order.
export function useEffects(view: BattleView, skip: boolean) {
  const board = useRef<HTMLDivElement>(null)
  const seen = useRef(view.revision)
  useLayoutEffect(() => {
    const root = board.current
    if (!root || seen.current === view.revision) return
    seen.current = view.revision
    if (skip) return
    const nodes = Array.from(root.querySelectorAll<HTMLElement>('.hex'))
    const cleanups: (() => void)[] = []
    let delay = 0
    for (const event of view.events) {
      const moving = Array.isArray(event.payload)
      if (!moving && event.type !== 'attack') continue
      const unit = view.snapshot.battle?.units.find(
        (u) => u.id === (moving ? event.actorId : event.targetIds[0]),
      )
      if (!unit) continue
      const cell = nodes[unit.at]
      const piece = cell.querySelector<HTMLElement>('.piece')
      const layer = document.createElement('div')
      layer.className = 'battle-fx'
      layer.style.left = cell.style.left
      layer.style.top = cell.style.top
      let frames: Keyframe[]
      if (Array.isArray(event.payload) && piece) {
        layer.classList.toggle('foe', unit.enemy)
        layer.append(piece.cloneNode(true))
        piece.style.visibility = 'hidden'
        frames = event.payload.map((n) => ({
          transform: `translate(${nodes[n].offsetLeft - cell.offsetLeft}px,${nodes[n].offsetTop - cell.offsetTop}px)`,
        }))
      } else {
        layer.textContent = `−${event.payload}`
        frames = [
          { opacity: 0 },
          { opacity: 1, transform: 'translateY(-20%)' },
          { opacity: 0, transform: 'translateY(-80%)' },
        ]
      }
      root.append(layer)
      const animation = layer.animate(frames, {
        duration: 350,
        delay,
        fill: 'both',
        easing: 'ease-out',
      })
      const clear = () => {
        layer.remove()
        if (moving && piece) piece.style.visibility = ''
      }
      animation.onfinish = clear
      cleanups.push(() => {
        animation.cancel()
        clear()
      })
      delay += 180
    }
    return () => {
      for (const cleanup of cleanups) cleanup()
    }
  }, [view, skip])
  return board
}
