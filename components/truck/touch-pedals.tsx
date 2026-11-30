'use client'

import type { RefObject } from 'react'
import { ArrowLeft, ArrowRight, Camera, ChevronsUp, OctagonMinus } from 'lucide-react'
import type { DriveEngine } from '@/lib/truck/drive-engine'
import type { Gear, PovMode } from '@/lib/truck/data'

export function TouchPedals({
  engineRef,
  gear,
  pov,
  onShiftUp,
  onShiftDown,
  onCyclePov,
}: {
  engineRef: RefObject<DriveEngine | null>
  gear: Gear
  pov: PovMode
  onShiftUp: () => void
  onShiftDown: () => void
  onCyclePov: () => void
}) {
  const bind = (key: 'left' | 'right' | 'gas' | 'brake') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId)
      engineRef.current?.setKey(key, true)
    },
    onPointerUp: () => engineRef.current?.setKey(key, false),
    onPointerCancel: () => engineRef.current?.setKey(key, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  })

  const bottomOffset = pov === 'cabin' ? 'bottom-[calc(29%+0.5rem)]' : 'bottom-4'

  return (
    <>
      {/* Left side: Touch Steering */}
      <div className={`fixed ${bottomOffset} left-3 z-30 flex items-center gap-2 md:hidden`}>
        <button
          type="button"
          {...bind('left')}
          className="glass flex size-13 touch-none items-center justify-center rounded-2xl active:bg-saffron/70"
          aria-label="Steer left"
        >
          <ArrowLeft className="size-6 text-white" />
        </button>
        <button
          type="button"
          {...bind('right')}
          className="glass flex size-13 touch-none items-center justify-center rounded-2xl active:bg-saffron/70"
          aria-label="Steer right"
        >
          <ArrowRight className="size-6 text-white" />
        </button>
      </div>

      {/* Right side: Gearbox + POV + Brake/Gas */}
      <div className={`fixed ${bottomOffset} right-3 z-30 flex flex-col items-end gap-2 md:hidden`}>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCyclePov}
            className="glass flex h-9 items-center gap-1 rounded-xl px-2.5 text-[10px] font-bold text-marigold active:bg-white/20"
            aria-label="Switch camera view"
          >
            <Camera className="size-3.5" /> POV
          </button>
          <button
            type="button"
            onClick={onShiftDown}
            className="glass flex h-9 w-9 items-center justify-center rounded-xl text-xs font-extrabold text-white active:bg-white/20"
            aria-label="Shift gear down"
          >
            G-
          </button>
          <span className="glass flex h-9 min-w-9 items-center justify-center rounded-xl border border-saffron/60 px-2 font-mono text-xs font-extrabold text-saffron">
            {gear}
          </span>
          <button
            type="button"
            onClick={onShiftUp}
            className="glass flex h-9 w-9 items-center justify-center rounded-xl text-xs font-extrabold text-white active:bg-white/20"
            aria-label="Shift gear up"
          >
            G+
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            {...bind('brake')}
            className="glass flex size-13 touch-none flex-col items-center justify-center rounded-2xl text-[9px] font-bold active:bg-red-600/70"
            aria-label="Brake (hold)"
          >
            <OctagonMinus className="size-5 text-red-400" aria-hidden="true" />
            BRAKE
          </button>
          <button
            type="button"
            {...bind('gas')}
            className="glass flex size-13 touch-none flex-col items-center justify-center rounded-2xl text-[9px] font-bold active:bg-emerald-600/70"
            aria-label="Accelerate (hold)"
          >
            <ChevronsUp className="size-5 text-emerald-400" aria-hidden="true" />
            RACE
          </button>
        </div>
      </div>
    </>
  )
}
