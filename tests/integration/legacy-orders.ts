import type { Order } from '../../apps/web/src/features/battle/roads/model'
import type { Event } from '../../apps/web/src/features/campaign/legacy/reign'
import { readFileSync } from 'node:fs'
const routes: Record<number, string> = JSON.parse(
  readFileSync('tests/integration/legacy-act-routes.json', 'utf8'),
)

function decode(token: string): Order {
  const [op, id, to] = token.split(':')
  if (op === 'E') return { op: 'end' }
  if (op === 'T' && to === 'Archers') return { op: 'train', base: Number(id), role: 'Archers' }
  if (op === 'M' || op === 'A')
    return { op: op === 'A' ? 'attack' : 'move', id: Number(id), to: Number(to) }
  throw Error(`Unknown route order ${token}`)
}
export function storyOrders(): Event[] {
  const events: Event[] = []
  for (const id of [24, 25, 26, 27, 28] as const) {
    if (id === 26) {
      events.push({ type: 'vote', vote: [1, 0, 0] })
      continue
    }
    events.push({ type: 'march', policy: 0 })
    for (const token of routes[id].split(' ')) events.push({ type: 'order', order: decode(token) })
    events.push({ type: 'accept' })
  }
  return events
}
