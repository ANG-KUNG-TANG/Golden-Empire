import { useEffect, useRef } from 'react'
import { formation } from '../battle/miniatures'
export function FormationPreview({
  items,
  kind,
}: {
  items?: Record<string, string>
  kind: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current?.getContext('2d')
    if (!c) return
    c.setTransform(3.2, 0, 0, 3.2, 180, 192)
    c.clearRect(-60, -60, 120, 92)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    formation(
      c,
      items ? 'bayin' : 'reserve',
      false,
      {
        time: 1,
        walk: 0,
        stride: 0,
        attack: 0,
        hurt: 0,
        fall: 0,
        direction: 1,
        slope: 0,
        hp: 100,
        initialHp: 100,
        loss: 0,
      },
      kind,
      Object.values(items ?? {}),
    )
  }, [items, kind])
  return (
    <canvas
      width="360"
      height="270"
      ref={ref}
      aria-label={items ? 'Equipped formation' : 'Company formation'}
    />
  )
}
