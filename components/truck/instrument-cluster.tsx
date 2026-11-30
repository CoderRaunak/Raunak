import type { RefObject } from 'react'
import { Fuel, Lightbulb } from 'lucide-react'
import type { HudRefs } from '@/lib/truck/drive-engine'

const TICKS = Array.from({ length: 15 }, (_, i) => i)

export function InstrumentCluster({ hud, night }: { hud: RefObject<HudRefs>; night: boolean }) {
  return (
    <div
      className={`flex items-center gap-2 rounded-2xl border border-zinc-700 bg-gradient-to-b from-zinc-900 to-black px-2 py-1.5 shadow-[inset_0_2px_10px_rgba(0,0,0,0.8)] sm:gap-3 sm:px-3 ${
        night ? 'dash-glow-night' : ''
      }`}
    >
      <svg viewBox="0 0 120 120" className="hidden size-20 sm:block lg:size-24" role="img" aria-label="Speedometer">
        <circle cx="60" cy="60" r="56" fill="#0b0b10" stroke="#3f3f46" strokeWidth="3" />
        {TICKS.map((i) => {
          const a = ((-120 + (i / 14) * 240 - 90) * Math.PI) / 180
          const major = i % 2 === 0
          const r1 = major ? 42 : 46
          return (
            <line
              key={i}
              x1={+(60 + Math.cos(a) * r1).toFixed(2)}
              y1={+(60 + Math.sin(a) * r1).toFixed(2)}
              x2={+(60 + Math.cos(a) * 51).toFixed(2)}
              y2={+(60 + Math.sin(a) * 51).toFixed(2)}
              stroke={i >= 12 ? '#ef4444' : night ? '#5eead4' : '#e4e4e7'}
              strokeWidth={major ? 2.4 : 1.2}
            />
          )
        })}
        {[0, 50, 100, 150, 200].map((v) => {
          const a = ((-120 + (v / 200) * 240 - 90) * Math.PI) / 180
          return (
            <text
              key={v}
              x={+(60 + Math.cos(a) * 33).toFixed(2)}
              y={+(60 + Math.sin(a) * 33 + 3).toFixed(2)}
              fontSize="9"
              textAnchor="middle"
              fill={night ? '#5eead4' : '#d4d4d8'}
              fontFamily="monospace"
            >
              {v}
            </text>
          )
        })}
        <g
          ref={(el) => {
            hud.current.needle = el
          }}
          transform="rotate(-120 60 60)"
        >
          <line x1="60" y1="64" x2="60" y2="14" stroke="#ff9933" strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cx="60" cy="60" r="6" fill="#c8102e" stroke="#ffc93c" strokeWidth="1.5" />
        <text x="60" y="92" fontSize="8" textAnchor="middle" fill="#a1a1aa" fontFamily="monospace">
          km/h
        </text>
      </svg>

      <div className="flex w-28 flex-col gap-1 sm:w-32">
        <div className="flex items-baseline gap-1 font-mono">
          <span
            ref={(el) => {
              hud.current.speed = el
            }}
            className={`text-2xl font-bold tabular-nums leading-none sm:text-3xl ${
              night ? 'text-teal-300 [text-shadow:0_0_8px_rgba(94,234,212,0.8)]' : 'text-saffron'
            }`}
            aria-live="off"
          >
            0
          </span>
          <span className="text-[10px] text-zinc-400">km/h</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-7 font-mono text-[9px] text-zinc-400">RPM</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
            <div
              ref={(el) => {
                hud.current.rpm = el
              }}
              className="h-full origin-left bg-gradient-to-r from-emerald-400 via-yellow-400 to-red-500"
              style={{ transform: 'scaleX(0.1)' }}
            />
          </div>
          <span
            ref={(el) => {
              hud.current.rpmText = el
            }}
            className="w-6 text-right font-mono text-[9px] tabular-nums text-zinc-300"
          >
            0.4
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Fuel className="size-3 text-zinc-400" aria-label="Fuel" />
          <span className="font-mono text-[9px] text-zinc-500">E</span>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
            <div
              ref={(el) => {
                hud.current.fuel = el
              }}
              className="h-full origin-left bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400"
              style={{ transform: 'scaleX(1)' }}
            />
          </div>
          <span className="font-mono text-[9px] text-zinc-500">F</span>
        </div>
        <div className="flex items-center gap-2">
          <Lightbulb
            className={`size-3 ${night ? 'text-sky-300 drop-shadow-[0_0_4px_rgba(125,211,252,0.9)]' : 'text-zinc-600'}`}
            aria-label={night ? 'Headlights on' : 'Headlights off'}
          />
          <span className={`font-mono text-[9px] ${night ? 'text-sky-300' : 'text-zinc-600'}`}>
            {night ? 'HEADLIGHTS ON' : 'DRL'}
          </span>
        </div>
      </div>
    </div>
  )
}
