import type { Order } from '../../apps/web/src/features/battle/command/orders'
// Compact replay fixture. One token per order, using the same validation as a live turn.
export function decode(token: string): Order {
  const [letter, ...args] = token.split(':')
  const [id, to, general, ...kinds] = args.map(Number)
  switch (letter) {
    case 'D':
      return { op: 'deploy', base: id, to, general, kinds }
    case 'E':
      return { op: 'end' }
    case 'G':
      return { op: 'skill', id }
    case 'A':
      return { op: 'attack', id, to }
    case 'S':
      return { op: 'siege', id, to }
    case 'M':
      return { op: 'move', id, to }
    default:
      throw Error(`Unknown replay token ${token}`)
  }
}
