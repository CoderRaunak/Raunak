'use client'

import type { RefObject } from 'react'
import { Fuel, Navigation } from 'lucide-react'
import type { HudRefs } from '@/lib/truck/drive-engine'

export function FuelBox({
  hud,
  night,
  onGoToPump,
  compact = false,
}: {
  hud: RefObject<HudRefs>
  night: boolean
  onGoToPump?: () => void
  compact?: boolean
}) {
  if (compact) {
    return (
      <div className="glass fixed bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5 rounded-xl border border-amber-400/40 px-3 py-1.5 text-white shadow-lg">
        <Fuel className="size-4 text-amber-400" aria-hidden="true" />
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="font-bold text-amber-300">DIESEL</span>
          <span
            ref={(el) => {
              hud.current.fuelLitersCompact = el
            }}
            className="font-extrabold tabular-nums text-white"
          >
            240 L
          </span>
          <span
            ref={(el) => {
              hud.current.fuelPctCompact = el
            }}
            className="text-[11px] text-emerald-300 tabular-nums"
          >
            (100%)
          </span>
        </div>
        {onGoToPump && (
          <button
            type="button"
            onClick={onGoToPump}
            className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-black hover:brightness-110"
          >
            Pump
          </button>
        )}
      </div>
    )
  }

  return (
    <div
      className={`pointer-events-auto flex flex-col justify-between rounded-2xl border-2 border-amber-500/50 bg-gradient-to-b from-zinc-900 via-zinc-950 to-black px-2.5 py-1.5 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85),0_4px_12px_rgba(0,0,0,0.5)] ${
        night ? 'dash-glow-night' : ''
      }`}
      role="region"
      aria-label="Diesel fuel indicator box"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 font-mono text-[9px] font-extrabold uppercase tracking-wider text-amber-400">
          <Fuel className="size-3 text-amber-400" aria-hidden="true" /> DIESEL TANK
        </span>
        <span
          ref={(el) => {
            hud.current.fuelWarn = el
          }}
          data-low="false"
          className="rounded bg-red-600/20 px-1 py-0.2 font-mono text-[8px] font-extrabold tracking-wider text-zinc-500 data-[low=true]:animate-pulse data-[low=true]:bg-red-600 data-[low=true]:text-white"
        >
          LOW FUEL
        </span>
      </div>

      <div className="my-0.5 flex items-center gap-2">
        {/* Analog Semi-Circular Diesel Gauge */}
        <svg viewBox="0 0 100 58" className="h-10 w-16 shrink-0 sm:h-11 sm:w-20" role="img" aria-label="Analog diesel gauge">
          <path d="M 10 50 A 40 40 0 0 1 90 50" fill="none" stroke="#27272a" strokeWidth="7" strokeLinecap="round" />
          <path d="M 10 50 A 40 40 0 0 1 28 19" fill="none" stroke="#ef4444" strokeWidth="7" strokeLinecap="round" />
          <path d="M 32 16 A 40 40 0 0 1 90 50" fill="none" stroke="#10b981" strokeWidth="5" strokeLinecap="round" opacity="0.65" />
          {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
            const ang = ((-180 + t * 180) * Math.PI) / 180
            return (
              <line
                key={idx}
                x1={+(50 + Math.cos(ang) * 31).toFixed(1)}
                y1={+(50 + Math.sin(ang) * 31).toFixed(1)}
                x2={+(50 + Math.cos(ang) * 41).toFixed(1)}
                y2={+(50 + Math.sin(ang) * 41).toFixed(1)}
                stroke="#e4e4e7"
                strokeWidth="1.6"
              />
            )
          })}
          <text x="14" y="46" fontSize="9" fontWeight="bold" fill="#ef4444" fontFamily="monospace">
            E
          </text>
          <text x="46" y="25" fontSize="8" fill="#a1a1aa" fontFamily="monospace">
            1/2
          </text>
          <text x="80" y="46" fontSize="9" fontWeight="bold" fill="#34d399" fontFamily="monospace">
            F
          </text>
          <g
            ref={(el) => {
              hud.current.fuelNeedle = el
            }}
            transform="rotate(90 50 50)"
          >
            <line x1="50" y1="50" x2="50" y2="14" stroke="#f59e0b" strokeWidth="2.8" strokeLinecap="round" />
          </g>
          <circle cx="50" cy="50" r="5" fill="#f59e0b" stroke="#18181b" strokeWidth="1.5" />
        </svg>

        {/* Digital Liters & Range Readout */}
        <div className="flex flex-col font-mono leading-tight">
          <div className="flex items-baseline gap-1">
            <span
              ref={(el) => {
                hud.current.fuelLiters = el
              }}
              className="text-sm font-extrabold tabular-nums text-amber-300 sm:text-base"
            >
              240 L
            </span>
            <span
              ref={(el) => {
                hud.current.fuelPct = el
              }}
              className="text-[10px] font-bold tabular-nums text-emerald-400"
            >
              100%
            </span>
          </div>
          <span
            ref={(el) => {
              hud.current.fuelRange = el
            }}
            className="text-[9px] text-zinc-400 tabular-nums"
          >
            Range: ~480 km
          </span>
        </div>
      </div>

      {onGoToPump && (
        <button
          type="button"
          onClick={onGoToPump}
          className="mt-0.5 flex items-center justify-center gap-1 rounded-md bg-amber-500/20 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-amber-300 transition-colors hover:bg-amber-400 hover:text-black"
        >
          <Navigation className="size-2.5" aria-hidden="true" /> Drive to Diesel Pump
        </button>
      )}
    </div>
  )
}
