'use client'

import { useState, type RefObject } from 'react'
import {
  Camera,
  ChevronDown,
  Clock,
  CloudLightning,
  CloudRain,
  Gauge,
  Ghost,
  MapPin,
  Megaphone,
  Moon,
  RefreshCw,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react'
import type { HudRefs } from '@/lib/truck/drive-engine'
import {
  CITIES,
  GEARS,
  NPCS,
  PHASE_LABEL,
  POV_LABEL,
  POV_MODES,
  ROUTE_KM,
  SEASON_LABEL,
  type Gear,
  type Phase,
  type PovMode,
  type Season,
} from '@/lib/truck/data'

const ROUTE_PATH = 'M10 70 C 40 60, 40 30, 70 34 S 110 60, 130 40 S 160 10, 190 18'

const PHASE_ICONS: Record<Phase, typeof Sun> = { morning: Sunrise, afternoon: Sun, sunset: Sunset, night: Moon }
const SEASON_ICONS: Record<Season, typeof Sun> = { summer: Sun, monsoon: CloudRain, winter: Snowflake }

function Toggle({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={`flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-[10px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-marigold ${
        active ? 'bg-saffron text-black' : 'bg-white/10 text-white/80 hover:bg-white/20'
      }`}
    >
      {children}
    </button>
  )
}

export function HudPanel({
  hud,
  phase,
  phaseMode,
  season,
  seasonMode,
  pov,
  gear,
  timeSlider,
  rainOverride,
  fogOverride,
  stormOn,
  scaresOn,
  onPhase,
  onSeason,
  onPov,
  onGear,
  onTimeSlider,
  onRainOverride,
  onFogOverride,
  onToggleStorm,
  onToggleScares,
  onTestScare,
  onQuickStop,
  onGoToPump,
  onHonk,
}: {
  hud: RefObject<HudRefs>
  phase: Phase
  phaseMode: Phase | 'auto'
  season: Season
  seasonMode: Season | 'auto'
  pov: PovMode
  gear: Gear
  timeSlider: number | null
  rainOverride: number | null
  fogOverride: number | null
  stormOn: boolean
  scaresOn: boolean
  onPhase: (p: Phase | 'auto') => void
  onSeason: (s: Season | 'auto') => void
  onPov: (p: PovMode) => void
  onGear: (g: Gear) => void
  onTimeSlider: (v: number) => void
  onRainOverride: (v: number) => void
  onFogOverride: (v: number) => void
  onToggleStorm: () => void
  onToggleScares: () => void
  onTestScare: () => void
  onQuickStop: (i: number) => void
  onGoToPump: () => void
  onHonk: () => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <aside
      aria-label="Trip dashboard"
      className="glass absolute right-[9%] top-[calc(9%+3.25rem)] z-30 max-h-[calc(100dvh-11rem)] w-[min(16.5rem,calc(100vw-1.5rem))] overflow-y-auto rounded-xl p-2.5 text-white [scrollbar-width:none] max-md:right-2 max-md:top-[calc(9%+0.4rem)] max-md:w-auto"
    >
      <p className="mb-1.5 text-center text-xs font-bold leading-tight lg:hidden">
        Safar Lamba Hai... <span className="text-marigold">Music Saath Hai!</span>
      </p>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Gauge className="size-4 text-marigold" aria-hidden="true" />
          <div className="leading-none">
            <p className="text-[9px] font-bold uppercase tracking-widest text-white/60">Distance</p>
            <p className="font-mono text-sm font-bold tabular-nums">
              <span
                ref={(el) => {
                  hud.current.distance = el
                }}
              >
                0.00
              </span>{' '}
              <span className="text-[10px] text-white/60">km</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="size-4 text-marigold" aria-hidden="true" />
          <div className="leading-none">
            <p className="text-[9px] font-bold uppercase tracking-widest text-white/60">Time</p>
            <p
              ref={(el) => {
                hud.current.clock = el
              }}
              className="font-mono text-sm font-bold tabular-nums"
            >
              06:00
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onHonk}
          className="ml-auto flex size-8 items-center justify-center rounded-lg bg-truck-red text-white md:hidden"
          aria-label="Horn"
        >
          <Megaphone className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex size-8 items-center justify-center rounded-lg bg-white/10 md:hidden"
          aria-expanded={open}
          aria-controls="hud-extra"
          aria-label={open ? 'Hide map and controls' : 'Show map and controls'}
        >
          <ChevronDown className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </div>

      <div id="hud-extra" className={`${open ? 'block' : 'hidden'} md:block`}>
        {/* POV Camera Selector */}
        <div className="mt-2 flex items-center gap-1" role="group" aria-label="Camera view">
          <span className="flex w-11 items-center gap-0.5 text-[9px] font-bold uppercase tracking-wider text-white/60">
            <Camera className="size-3" /> POV
          </span>
          {POV_MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onPov(m)}
              className={`flex-1 rounded-md px-1.5 py-1 text-[9px] font-bold transition-colors ${
                pov === m ? 'bg-marigold text-black' : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              {POV_LABEL[m].replace(' POV', '').replace(' Cam', '')}
            </button>
          ))}
        </div>

        {/* Full Gearbox Selector */}
        <div className="mt-1.5 flex items-center gap-1" role="group" aria-label="Gearbox">
          <span className="w-11 text-[9px] font-bold uppercase tracking-wider text-white/60">Gear</span>
          <div className="grid flex-1 grid-cols-7 gap-0.5">
            {GEARS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onGear(g)}
                className={`rounded py-1 font-mono text-[10px] font-extrabold transition-colors ${
                  gear === g
                    ? g === 'R'
                      ? 'bg-red-500 text-white'
                      : 'bg-saffron text-black'
                    : 'bg-white/10 text-white/80 hover:bg-white/20'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-2 rounded-lg bg-black/40 p-1.5">
          <div className="flex items-center justify-between px-0.5 text-[9px] font-bold uppercase tracking-widest text-white/60">
            <span>Mini-Map • NH-19</span>
            <span>{ROUTE_KM} km loop</span>
          </div>
          <svg viewBox="0 0 200 84" className="h-auto w-full" role="img" aria-label="Mini-map of the route from Patna to Varanasi">
            <path d={ROUTE_PATH} stroke="#3f3f46" strokeWidth="9" fill="none" strokeLinecap="round" />
            <path
              ref={(el) => {
                hud.current.mapPath = el
              }}
              d={ROUTE_PATH}
              stroke="#ffc93c"
              strokeWidth="2"
              strokeDasharray="6 5"
              fill="none"
            />
            {[
              { x: 10, y: 70 },
              { x: 96, y: 44 },
              { x: 190, y: 18 },
            ].map((p, i) => (
              <g key={CITIES[i].name}>
                <circle cx={p.x} cy={p.y} r="4" fill="#10a39a" stroke="#fff" strokeWidth="1.5" />
                <text
                  x={p.x + (i === 2 ? -6 : 6)}
                  y={p.y + (i === 1 ? 14 : i === 2 ? 14 : -6)}
                  fill="#fff"
                  fontSize="10"
                  fontWeight="700"
                  textAnchor={i === 2 ? 'end' : 'start'}
                >
                  {CITIES[i].name}
                </text>
              </g>
            ))}
            <circle
              ref={(el) => {
                hud.current.mapDot = el
              }}
              cx="10"
              cy="70"
              r="5"
              fill="#ff9933"
              stroke="#fff"
              strokeWidth="2"
            />
          </svg>
        </div>

        <div className="mt-2 space-y-1.5">
          <div className="flex items-center gap-1" role="group" aria-label={`Time of day: ${PHASE_LABEL[phase]}`}>
            <span className="w-11 text-[9px] font-bold uppercase tracking-wider text-white/60">Sky</span>
            {(Object.keys(PHASE_ICONS) as Phase[]).map((p) => {
              const Icon = PHASE_ICONS[p]
              return (
                <Toggle key={p} active={phaseMode === p && timeSlider === null} label={PHASE_LABEL[p]} onClick={() => onPhase(p)}>
                  <Icon className={`size-3.5 ${phaseMode === 'auto' && phase === p ? 'text-marigold' : ''}`} />
                </Toggle>
              )
            })}
            <Toggle active={phaseMode === 'auto' && timeSlider === null} label="Auto day/night cycle" onClick={() => onPhase('auto')}>
              <RefreshCw className="size-3" aria-hidden="true" />
            </Toggle>
          </div>

          <label className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-white/65">
            <span className="w-11">24h</span>
            <input
              type="range"
              min={0}
              max={0.99}
              step={0.01}
              value={timeSlider ?? (phase === 'morning' ? 0.05 : phase === 'afternoon' ? 0.28 : phase === 'sunset' ? 0.52 : 0.78)}
              onChange={(e) => onTimeSlider(Number(e.target.value))}
              className="h-1 flex-1 cursor-pointer accent-marigold"
              aria-label="Exact time of day"
            />
          </label>

          <div className="flex items-center gap-1" role="group" aria-label={`Season: ${SEASON_LABEL[season]}`}>
            <span className="w-11 text-[9px] font-bold uppercase tracking-wider text-white/60">Season</span>
            {(Object.keys(SEASON_ICONS) as Season[]).map((s) => {
              const Icon = SEASON_ICONS[s]
              return (
                <Toggle key={s} active={seasonMode === s} label={SEASON_LABEL[s]} onClick={() => onSeason(s)}>
                  <Icon className={`size-3.5 ${seasonMode === 'auto' && season === s ? 'text-marigold' : ''}`} />
                </Toggle>
              )
            })}
            <Toggle active={seasonMode === 'auto'} label="Auto season cycle" onClick={() => onSeason('auto')}>
              <RefreshCw className="size-3" aria-hidden="true" />
            </Toggle>
          </div>

          <label className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-white/65">
            <span className="w-11">Rain</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={rainOverride ?? (season === 'monsoon' ? 1 : 0)}
              onChange={(e) => onRainOverride(Number(e.target.value))}
              className="h-1 flex-1 cursor-pointer accent-sky-400"
              aria-label="Rain intensity"
            />
          </label>

          <label className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-wider text-white/65">
            <span className="w-11">Fog</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={fogOverride ?? (season === 'winter' ? 1 : 0)}
              onChange={(e) => onFogOverride(Number(e.target.value))}
              className="h-1 flex-1 cursor-pointer accent-zinc-300"
              aria-label="Fog density"
            />
          </label>

          <div className="flex items-center gap-1 pt-0.5">
            <button
              type="button"
              onClick={onToggleStorm}
              className={`flex flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-bold ${
                stormOn ? 'bg-sky-400 text-black' : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              <CloudLightning className="size-3" /> Storm
            </button>
            <button
              type="button"
              onClick={onToggleScares}
              className={`flex flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10px] font-bold ${
                scaresOn ? 'bg-red-500/80 text-white' : 'bg-white/10 text-white/70 hover:bg-white/20'
              }`}
              title="Toggle random nighttime Indian ghost jump scares"
            >
              <Ghost className="size-3" /> {scaresOn ? 'Scares ON' : 'Scares OFF'}
            </button>
            <button
              type="button"
              onClick={onTestScare}
              className="rounded-md bg-white/10 px-2 py-1 text-[10px] font-bold text-red-300 hover:bg-red-500/30"
              title="Trigger a random Indian ghost jump scare now"
            >
              Boo!
            </button>
          </div>
        </div>

        <div className="mt-2 border-t border-white/10 pt-2">
          <p className="mb-1 flex items-center gap-1 text-[9px] font-bold uppercase tracking-widest text-white/60">
            <MapPin className="size-3" aria-hidden="true" /> Quick Stops (Manual Drive)
          </p>
          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={onGoToPump}
              className="flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/20 px-2 py-1 text-left text-[11px] font-extrabold text-amber-300 hover:bg-amber-400 hover:text-black focus-visible:outline-2 focus-visible:outline-marigold"
            >
              <span className="size-2 shrink-0 rounded-full bg-amber-400" />
              <span className="truncate">⛽ Diesel Pump</span>
            </button>
            {NPCS.map((n, i) => (
              <button
                key={n.id}
                type="button"
                onClick={() => onQuickStop(i)}
                className="flex items-center gap-1.5 rounded-md bg-white/10 px-2 py-1 text-left text-[11px] font-bold hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-marigold"
              >
                <span className="size-2 shrink-0 rounded-full" style={{ background: n.accent }} />
                <span className="truncate">{n.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  )
}
