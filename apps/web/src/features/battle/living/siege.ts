import type { Studio } from './studio'
import type { Squad } from './motion'
import type { Theater } from '../command/theater'
import { water } from '../command/theater'
import type { Beat } from '../command/orders'
import { duration } from '../command/Motion'
import { barrage, impact } from './ballistics'
import { works } from './breach'

export function drawSiege(
  g: Studio,
  s: Theater,
  beat: Beat | undefined,
  elapsed: number,
  size: number,
  project: (n: number) => { x: number; y: number },
  source?: Squad,
) {
  const p = beat ? elapsed / duration(beat) : 0
  for (const b of s.structures) {
    if (b.hp && b.kind !== 'Wall') continue
    const here = beat?.work && beat.to === b.at
    const collapse = here && beat.kind === 'fall' ? p : 1
    const shake =
      here && beat.kind === 'hit' ? Math.max(0, 1 - Math.abs(p - impact - 0.04) * 18) : 0
    const pos = project(b.at)
    g.place(pos.x + size * shake * Math.sin(p * 150) * 2, pos.y + size * 5, size)
    works(g, b, collapse, shake)
    g.pop()
  }
  if (beat?.kind === 'hit' && source && (beat.weapon === 6 || beat.weapon === 7)) {
    barrage(g, source, project(beat.to), size, !!beat.work, water(s.terrain[beat.to]))
  }
}
