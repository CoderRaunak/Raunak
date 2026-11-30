import type { RefObject } from 'react'
import type { DriveEngine, HudRefs } from '@/lib/truck/drive-engine'
import { CassetteDeck } from './cassette-deck'
import { FuelBox } from './fuel-box'
import { InstrumentCluster } from './instrument-cluster'
import { SteeringWheel } from './steering-wheel'
import { GaneshaIdol, PottedPlant, Sunglasses } from './ornaments'

export function Dashboard({
  hud,
  engineRef,
  onHonk,
  onGoToPump,
  night,
}: {
  hud: RefObject<HudRefs>
  engineRef: RefObject<DriveEngine | null>
  onHonk: () => void
  onGoToPump: () => void
  night: boolean
}) {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[30%]">
      <div className="dash-mat absolute inset-x-0 top-0 h-[20%] border-y-2 border-[#ffc93c] shadow-[0_-4px_12px_rgba(0,0,0,0.4)]">
        <div className="absolute inset-x-0 -bottom-2.5 flex justify-between overflow-hidden px-1" aria-hidden="true">
          {Array.from({ length: 60 }).map((_, i) => (
            <span
              key={i}
              className="block h-2.5 w-2 shrink-0"
              style={{
                background: ['#ffc93c', '#ff9933', '#10a39a'][i % 3],
                clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
              }}
            />
          ))}
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-[78%] left-[44%] h-[min(16vh,120px)] max-sm:left-[40%] max-sm:h-[10vh]">
        <GaneshaIdol className="h-full w-auto drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]" />
      </div>
      <div className="pointer-events-none absolute bottom-[78%] left-[24%] h-[min(5vh,40px)] max-sm:hidden">
        <Sunglasses className="h-full w-auto" />
      </div>
      <div className="pointer-events-none absolute bottom-[78%] right-[6%] h-[min(15vh,112px)] max-sm:right-[4%] max-sm:h-[9vh]">
        <PottedPlant className="h-full w-auto drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)]" />
      </div>

      <div className="dash-body absolute inset-x-0 bottom-0 top-[20%] flex flex-col items-start gap-1.5 px-2 pt-3 sm:px-4 sm:pt-4 md:flex-row md:gap-4">
        <div className="w-[min(58vw,320px)] shrink-0 md:w-[min(30vw,340px)]">
          <CassetteDeck night={night} />
        </div>
        <div className="pointer-events-auto flex items-stretch gap-2">
          <InstrumentCluster hud={hud} night={night} />
          <div className="hidden lg:block">
            <FuelBox hud={hud} night={night} onGoToPump={onGoToPump} />
          </div>
        </div>
      </div>

      <SteeringWheel hud={hud} engineRef={engineRef} onHonk={onHonk} />

      <div
        ref={(el) => {
          hud.current.gear = el
        }}
        data-gear="P"
        className="group absolute bottom-3 right-3 flex flex-col items-center gap-1 rounded-xl border border-zinc-600 bg-gradient-to-b from-zinc-800 to-black px-2.5 py-2 shadow-lg sm:bottom-4 sm:right-4"
        role="status"
        aria-label="Gear indicator"
      >
        <span className="font-mono text-[9px] tracking-widest text-zinc-400">GEAR</span>
        <div className="flex gap-1.5 font-mono text-lg font-bold leading-none sm:text-2xl">
          <span className="text-zinc-600 transition-colors group-data-[gear=D]:text-emerald-400 group-data-[gear=D]:[text-shadow:0_0_10px_rgba(52,211,153,0.9)]">
            D
          </span>
          <span className="text-zinc-600 transition-colors group-data-[gear=P]:text-red-400 group-data-[gear=P]:[text-shadow:0_0_10px_rgba(248,113,113,0.9)]">
            P
          </span>
        </div>
      </div>
    </div>
  )
}
