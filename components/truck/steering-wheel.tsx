'use client'

import type { RefObject } from 'react'
import type { DriveEngine, HudRefs } from '@/lib/truck/drive-engine'
import { useSteerDrag } from './use-steer-drag'

function Hand({ x, y, flip }: { x: number; y: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) ${flip ? 'scale(-1 1)' : ''} rotate(-35)`}>
      <path d="M-34 30 Q-30 4 -8 -6 L8 -4 Q14 8 4 24 Z" fill="#a8683f" />
      <rect x="-40" y="22" width="22" height="12" rx="4" transform="rotate(-20 -29 28)" fill="#ffc93c" />
      <rect x="-40" y="26" width="22" height="3" transform="rotate(-20 -29 28)" fill="#c8102e" />
      <ellipse cx="2" cy="-6" rx="14" ry="11" fill="#b9774b" />
      {[-8, -2, 4, 10].map((dx) => (
        <rect key={dx} x={dx - 2.6} y={-18} width="5.4" height="14" rx="2.7" fill="#c98b5e" />
      ))}
      <ellipse cx="-10" cy="-2" rx="4" ry="8" fill="#c98b5e" transform="rotate(-30 -10 -2)" />
    </g>
  )
}

export function SteeringWheel({
  hud,
  engineRef,
  onHonk,
}: {
  hud: RefObject<HudRefs>
  engineRef: RefObject<DriveEngine | null>
  onHonk: () => void
}) {
  const drag = useSteerDrag(engineRef, 220)

  return (
    <div
      className="pointer-events-auto absolute bottom-0 left-[72%] aspect-square w-[min(66vw,46vh,420px)] -translate-x-1/2 translate-y-[40%] touch-none cursor-grab active:cursor-grabbing md:left-[68%]"
      {...drag}
      role="slider"
      aria-label="Steering wheel. Drag left or right to steer, or use A/D and arrow keys."
      aria-valuemin={-1}
      aria-valuemax={1}
      aria-valuenow={0}
      tabIndex={-1}
    >
      <div
        ref={(el) => {
          hud.current.wheel = el
        }}
        className="h-full w-full will-change-transform"
      >
        <svg viewBox="0 0 300 300" className="h-full w-full drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)]" aria-hidden="true">
          <defs>
            <radialGradient id="hub" cx="0.4" cy="0.35" r="0.7">
              <stop offset="0" stopColor="#3a3a44" />
              <stop offset="1" stopColor="#0d0d12" />
            </radialGradient>
            <pattern id="grip" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="18" height="18" fill="#c8102e" />
              <rect width="6" height="18" fill="#ffc93c" />
              <rect x="9" width="3" height="18" fill="#10a39a" />
            </pattern>
          </defs>
          <circle cx="150" cy="150" r="132" fill="none" stroke="#141418" strokeWidth="30" />
          <circle cx="150" cy="150" r="132" fill="none" stroke="url(#grip)" strokeWidth="22" />
          <circle cx="150" cy="150" r="143" fill="none" stroke="#ffc93c" strokeWidth="2" strokeDasharray="3 7" />
          <path d="M150 150 L30 170" stroke="#1d1d24" strokeWidth="26" strokeLinecap="round" />
          <path d="M150 150 L270 170" stroke="#1d1d24" strokeWidth="26" strokeLinecap="round" />
          <path d="M150 150 L150 270" stroke="#1d1d24" strokeWidth="26" strokeLinecap="round" />
          {Array.from({ length: 12 }).map((_, i) => {
            const a = (i / 12) * Math.PI * 2
            return (
              <circle
                key={i}
                cx={+(150 + Math.cos(a) * 118).toFixed(2)}
                cy={+(150 + Math.sin(a) * 118).toFixed(2)}
                r="3"
                fill={['#ff9933', '#ffffff', '#10a39a'][i % 3]}
              />
            )
          })}
          <Hand x={58} y={84} />
          <Hand x={242} y={84} flip />
        </svg>
      </div>
      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={onHonk}
        className="absolute left-1/2 top-1/2 flex size-[30%] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-[#ffc93c] bg-[radial-gradient(circle_at_40%_35%,#3a3a44,#0d0d12)] text-center shadow-[0_0_0_4px_#1d1d24,0_6px_16px_rgba(0,0,0,0.6)] transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        aria-label="Horn (H or Space)"
      >
        <span className="flex flex-col items-center leading-none">
          <span className="text-[10px] font-bold tracking-widest text-[#ffc93c] sm:text-xs">HORN</span>
          <span className="text-[8px] font-semibold text-zinc-300 sm:text-[10px]">OK PLEASE</span>
        </span>
      </button>
    </div>
  )
}
