'use client'

import type { RefObject } from 'react'
import { ChevronsUp, OctagonMinus } from 'lucide-react'
import type { DriveEngine } from '@/lib/truck/drive-engine'

export function TouchPedals({ engineRef }: { engineRef: RefObject<DriveEngine | null> }) {
  const bind = (key: 'gas' | 'brake') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      engineRef.current?.setKey(key, true)
    },
    onPointerUp: () => engineRef.current?.setKey(key, false),
    onPointerCancel: () => engineRef.current?.setKey(key, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  })

  return (
    <div className="absolute bottom-[calc(30%+0.75rem)] left-3 z-20 flex gap-2 md:hidden">
      <button
        type="button"
        {...bind('brake')}
        className="glass flex size-12 touch-none flex-col items-center justify-center rounded-xl text-[9px] font-bold active:bg-red-600/70"
        aria-label="Brake (hold)"
      >
        <OctagonMinus className="size-5 text-red-400" aria-hidden="true" />
        BRAKE
      </button>
      <button
        type="button"
        {...bind('gas')}
        className="glass flex size-12 touch-none flex-col items-center justify-center rounded-xl text-[9px] font-bold active:bg-emerald-600/70"
        aria-label="Accelerate (hold)"
      >
        <ChevronsUp className="size-5 text-emerald-400" aria-hidden="true" />
        RACE
      </button>
    </div>
  )
}
