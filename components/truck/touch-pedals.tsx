'use client'

import { useEffect, useState, type RefObject } from 'react'
import { ArrowLeft, ArrowRight, Camera, ChevronsUp, Megaphone, OctagonMinus } from 'lucide-react'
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
  const [showTouch, setShowTouch] = useState(false)
  const [isLandscapeShort, setIsLandscapeShort] = useState(false)

  useEffect(() => {
    const check = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0
      const smallScreen = window.innerWidth < 1024 || window.innerHeight < 540
      setShowTouch(coarse || hasTouch || smallScreen)
      setIsLandscapeShort(window.innerWidth > window.innerHeight && window.innerHeight < 540)
    }
    check()
    window.addEventListener('resize', check)
    window.addEventListener('orientationchange', check)
    return () => {
      window.removeEventListener('resize', check)
      window.removeEventListener('orientationchange', check)
    }
  }, [])

  if (!showTouch) return null

  const bind = (key: 'left' | 'right' | 'gas' | 'brake') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      engineRef.current?.setKey(key, true)
    },
    onPointerUp: () => engineRef.current?.setKey(key, false),
    onPointerCancel: () => engineRef.current?.setKey(key, false),
    onLostPointerCapture: () => engineRef.current?.setKey(key, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  })

  // In mobile landscape (short height), anchor cleanly near bottom corners so thumb controls never block the road
  const bottomClass = isLandscapeShort
    ? 'bottom-2.5'
    : pov === 'cabin'
      ? 'bottom-[calc(30%+0.5rem)]'
      : 'bottom-4'

  const btnSize = isLandscapeShort ? 'size-11' : 'size-13'

  return (
    <>
      {/* Left Thumb Zone: Steering + Quick Horn */}
      <div className={`fixed ${bottomClass} left-3 z-40 flex select-none items-end gap-2`}>
        <button
          type="button"
          {...bind('left')}
          className={`glass flex ${btnSize} touch-none items-center justify-center rounded-2xl border border-white/20 active:scale-95 active:bg-saffron/80`}
          aria-label="Steer left"
        >
          <ArrowLeft className="size-6 text-white" />
        </button>
        <button
          type="button"
          {...bind('right')}
          className={`glass flex ${btnSize} touch-none items-center justify-center rounded-2xl border border-white/20 active:scale-95 active:bg-saffron/80`}
          aria-label="Steer right"
        >
          <ArrowRight className="size-6 text-white" />
        </button>
        <button
          type="button"
          onClick={() => engineRef.current?.honk()}
          className="glass flex size-10 touch-none items-center justify-center rounded-xl border border-red-400/40 bg-red-600/70 text-white active:scale-95"
          aria-label="Honk horn"
        >
          <Megaphone className="size-4" />
        </button>
      </div>

      {/* Right Thumb Zone: POV + Gearbox + Brake/Reverse & Race */}
      <div className={`fixed ${bottomClass} right-3 z-40 flex select-none flex-col items-end gap-1.5`}>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onCyclePov}
            className="glass flex h-8 items-center gap-1 rounded-xl border border-white/15 px-2 text-[10px] font-bold text-marigold active:bg-white/20"
            aria-label="Switch camera view"
          >
            <Camera className="size-3.5" /> POV
          </button>
          <button
            type="button"
            onClick={onShiftDown}
            className="glass flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 text-[11px] font-extrabold text-white active:bg-white/20"
            aria-label="Shift gear down"
          >
            G-
          </button>
          <span
            className={`glass flex h-8 min-w-8 items-center justify-center rounded-xl border px-1.5 font-mono text-xs font-extrabold ${
              gear === 'R' ? 'border-red-400 text-red-400' : 'border-saffron/70 text-saffron'
            }`}
          >
            {gear}
          </span>
          <button
            type="button"
            onClick={onShiftUp}
            className="glass flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 text-[11px] font-extrabold text-white active:bg-white/20"
            aria-label="Shift gear up"
          >
            G+
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            {...bind('brake')}
            className={`glass flex ${btnSize} touch-none flex-col items-center justify-center rounded-2xl border border-red-400/30 text-[9px] font-bold active:scale-95 active:bg-red-600/80`}
            aria-label="Brake or Reverse (hold)"
          >
            <OctagonMinus className="size-5 text-red-400" aria-hidden="true" />
            BACK
          </button>
          <button
            type="button"
            {...bind('gas')}
            className={`glass flex ${btnSize} touch-none flex-col items-center justify-center rounded-2xl border border-emerald-400/30 text-[9px] font-bold active:scale-95 active:bg-emerald-600/80`}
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
