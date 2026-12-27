import { useLayoutEffect, useRef, useState } from 'react'
import type { BattleView } from '../../adapters/wasm/battle'
import { cue } from './audio'
import { type Beat, sequence, impact } from './playback'

export type Pose = { beat?: Beat; progress: number }
export function useEffects(view: BattleView, reduced: boolean, speed: number, sound: boolean) {
  const seen = useRef(view)
  const pose = useRef<Pose>({ progress: 0 })
  const settings = useRef({ speed, sound })
  const [active, setActive] = useState<Beat>()
  const [struck, setStruck] = useState(false)
  const skip = useRef<() => void>(() => {})
  useLayoutEffect(() => {
    settings.current = { speed, sound }
  }, [speed, sound])

  useLayoutEffect(() => {
    const beats = reduced ? [] : sequence(seen.current, view)
    seen.current = view
    let frame = 0
    let timer = 0
    let last = performance.now()
    let index = -1
    let elapsed = 0
    let finished = false
    const stop = () => {
      finished = true
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', visibility)
      pose.current = { progress: 0 }
    }
    function finish() {
      if (finished) return
      stop()
      setActive(undefined)
      setStruck(false)
      const result = view.snapshot.battle?.result
      if (settings.current.sound && result) cue(result)
    }
    function advance() {
      const beat = beats[++index]
      if (!beat) return finish()
      pose.current = { beat, progress: 0 }
      setActive(beat)
      setStruck(false)
      elapsed = 0
      if (settings.current.sound && beat.type === 'move') cue('move')
    }
    function step(now: number) {
      if (finished || document.hidden) return
      const beat = beats[index]
      const dt = Math.max(0, Math.min(now - last, 80))
      last = now
      const previous = pose.current.progress
      elapsed += dt * settings.current.speed
      pose.current.progress = Math.min(elapsed / beat.duration, 1)
      if (settings.current.sound) {
        if (
          beat.type === 'move' &&
          Math.floor(elapsed / 170) > Math.floor((previous * beat.duration) / 170)
        )
          cue('move')
        const windup = impact - 0.14 * settings.current.speed
        if (beat.type === 'attack' && previous < windup && pose.current.progress >= windup)
          cue(beat.actor.kind === 'U08' ? 'cannon' : beat.actor.kind === 'U07' ? 'volley' : 'swing')
      }
      if (beat.type === 'attack' && previous < impact && pose.current.progress >= impact) {
        setStruck(true)
        if (settings.current.sound) cue('attack')
      }
      if (elapsed >= beat.duration) advance()
      if (!finished) frame = requestAnimationFrame(step)
    }
    function visibility() {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      if (!document.hidden && !finished) {
        last = performance.now()
        frame = requestAnimationFrame(step)
        timer = window.setTimeout(
          finish,
          2000 + beats.slice(index).reduce((t, b) => t + b.duration, 0),
        )
      }
    }
    if (!beats.length) {
      setActive(undefined)
      setStruck(false)
      return
    }
    skip.current = finish
    document.addEventListener('visibilitychange', visibility)
    advance()
    visibility()
    return stop
  }, [view, reduced])
  return { pose, active, struck, skip: () => skip.current() }
}
