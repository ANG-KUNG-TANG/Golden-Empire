import { asset } from '../../catalog'
import { companyIcon } from '../battle/terrainArt'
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
    // Keep the original vector stand-in until the illustrated unit is ready.
    const sheet = new Image()
    sheet.onload = () => {
      const piece = companyIcon(kind, !!items)
      const d = sheet.naturalWidth / 4
      c.resetTransform()
      c.clearRect(0, 0, 360, 270)
      c.shadowColor = '#191304a8'
      c.shadowBlur = 12
      c.shadowOffsetY = 7
      c.drawImage(sheet, d * (piece % 4), d * Math.floor(piece / 4), d, d, 50, 3, 260, 260)
    }
    sheet.src = asset('vanguard').url
    return () => {
      sheet.onload = null
    }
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
