import { useRef, type PointerEvent, type RefObject } from 'react'
import type { DriveEngine } from '@/lib/truck/drive-engine'

export function useSteerDrag(engineRef: RefObject<DriveEngine | null>, range: number) {
  const start = useRef<{ x: number; steer: number; id: number } | null>(null)

  const end = (e: PointerEvent<Element>) => {
    if (start.current?.id !== e.pointerId) return
    start.current = null
    engineRef.current?.setDrag(null)
  }

  return {
    onPointerDown: (e: PointerEvent<Element>) => {
      const engine = engineRef.current
      if (!engine || !engine.inputEnabled) return
      ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
      start.current = { x: e.clientX, steer: engine.getSteer(), id: e.pointerId }
      engine.setDrag(start.current.steer)
    },
    onPointerMove: (e: PointerEvent<Element>) => {
      const s = start.current
      if (!s || s.id !== e.pointerId) return
      engineRef.current?.setDrag(s.steer + (e.clientX - s.x) / range)
    },
    onPointerUp: end,
    onPointerCancel: end,
  }
}
